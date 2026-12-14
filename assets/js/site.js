/* Moradi Law Group — site behaviour */
(function () {
  'use strict';
  var MLG = window.MLG || {};

  /* ── Analytics helper (no-op until GA4 is configured) ── */
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  /* ── "Free Case Review" links on pages without a form go to the home page form ── */
  if (!document.getElementById('free-review')) {
    document.querySelectorAll('a[href="#free-review"]').forEach(function (a) {
      a.setAttribute('href', (MLG.home || '/') + '#free-review');
    });
  }

  /* ── Mobile menu ── */
  var menu = document.getElementById('mobileMenu');
  var burger = document.querySelector('.hamburger');
  function openMenu() {
    menu.classList.add('open');
    menu.setAttribute('aria-hidden', 'false');
    if (burger) burger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    menu.classList.remove('open');
    menu.setAttribute('aria-hidden', 'true');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  if (menu && burger) {
    burger.addEventListener('click', openMenu);
    menu.querySelector('.mobile-close').addEventListener('click', closeMenu);
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ── Languages: English/Spanish are real pages; Armenian uses Google Translate ── */
  function clearTranslateCookie() {
    var host = location.hostname.replace(/^www\./, '');
    ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/' + d;
    });
  }
  function loadGoogleTranslate() {
    window.googleTranslateElementInit = function () {
      new google.translate.TranslateElement({
        pageLanguage: MLG.lang || 'en',
        includedLanguages: 'en,es,hy,fa',
        autoDisplay: false
      }, 'google_translate_element');
    };
    var s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    document.head.appendChild(s);
  }
  var tMatch = document.cookie.match(/googtrans=\/[a-z]+\/(hy|fa)/);
  var translated = !!tMatch;
  if (translated) {
    loadGoogleTranslate();
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lang') === tMatch[1]);
    });
  }
  document.querySelectorAll('[data-lang]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      var code = el.getAttribute('data-lang');
      track('language_switch', { language: code });
      if (code === 'en' || code === 'es') {
        if (translated) clearTranslateCookie(); // follow the link normally
        return;
      }
      e.preventDefault();
      document.cookie = 'googtrans=/' + (MLG.lang || 'en') + '/' + code + '; path=/';
      location.reload();
    });
  });

  /* ── Header shadow on scroll ── */
  var header = document.getElementById('header');
  if (header) {
    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 50);
    }, { passive: true });
  }

  /* ── Scroll-reveal ── */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.practice-card, .review-card, .stat-item, .loc-item').forEach(function (el, i) {
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }

  /* ── Track phone taps ── */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) track('click_to_call', { link_location: a.className || 'link' });
  });

  /* ── Phone number auto-formatter ── */
  document.querySelectorAll('input[type="tel"]').forEach(function (input) {
    input.addEventListener('input', function () {
      var d = input.value.replace(/\D/g, '');
      if (d.length === 11 && d[0] === '1') d = d.slice(1);
      d = d.slice(0, 10);
      var f = d;
      if (d.length > 6) f = '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
      else if (d.length > 3) f = '(' + d.slice(0, 3) + ') ' + d.slice(3);
      else if (d.length > 0) f = '(' + d;
      input.value = f;
    });
  });

  /* ── Lead forms → Formspree → thank-you page ── */
  document.querySelectorAll('form.lead-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      var original = btn.textContent;
      btn.textContent = form.getAttribute('data-sending') || 'Sending…';
      btn.disabled = true;

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      }).then(function (res) {
        if (!res.ok) throw new Error('Form error ' + res.status);
        track('generate_lead', { form_location: form.getAttribute('data-location') });
        try { sessionStorage.setItem('mlg_lead', '1'); } catch (err) {}
        window.location.href = form.getAttribute('data-thanks') || '/thank-you/';
      }).catch(function (err) {
        console.error(err);
        btn.textContent = original;
        btn.disabled = false;
        alert(form.getAttribute('data-error'));
      });
    });
  });

  /* ── Live Google reviews (only when an API key is configured) ── */
  var list = document.querySelector('[data-reviews]');
  if (list && MLG.mapsKey) {
    var CACHE_KEY = 'mlg_reviews_v1';
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY)); } catch (err) {}
    if (cached && Date.now() - cached.t < 3600000) {
      renderReviews(cached.d);
    } else {
      window.mlgInitReviews = function () {
        fetchReviews().then(function (data) {
          if (!data) return;
          try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: data })); } catch (err) {}
          renderReviews(data);
        }).catch(function (err) { console.warn('Live reviews unavailable:', err); });
      };
      var s = document.createElement('script');
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(MLG.mapsKey) +
        '&v=weekly&loading=async&callback=mlgInitReviews';
      s.async = true;
      document.head.appendChild(s);
    }
  }

  function fetchReviews() {
    return google.maps.importLibrary('places').then(function (lib) {
      var Place = lib.Place;
      var getPlace = MLG.placeId
        ? Promise.resolve(new Place({ id: MLG.placeId }))
        : Place.searchByText({ textQuery: MLG.placeQuery, fields: ['id'], maxResultCount: 1 })
            .then(function (r) { return r.places && r.places[0]; });
      return getPlace.then(function (place) {
        if (!place) return null;
        return place.fetchFields({ fields: ['rating', 'userRatingCount', 'reviews', 'googleMapsURI'] })
          .then(function () {
            return {
              rating: place.rating,
              count: place.userRatingCount,
              url: place.googleMapsURI,
              reviews: (place.reviews || []).map(function (r) {
                return {
                  rating: r.rating,
                  text: r.text || '',
                  author: r.authorAttribution ? r.authorAttribution.displayName : '',
                  authorUrl: r.authorAttribution ? r.authorAttribution.uri : '',
                  when: r.relativePublishTimeDescription || ''
                };
              })
            };
          });
      });
    });
  }

  function renderReviews(data) {
    var es = MLG.lang === 'es';
    if (data.rating) {
      document.querySelectorAll('[data-live-rating]').forEach(function (el) { el.textContent = data.rating.toFixed(1); });
    }
    if (data.count) {
      document.querySelectorAll('[data-live-count]').forEach(function (el) {
        el.textContent = data.count + (es ? ' reseñas en Google' : ' Google reviews');
      });
    }
    var good = (data.reviews || []).filter(function (r) { return r.rating >= 4 && r.text; }).slice(0, 4);
    if (!good.length) return;
    list.innerHTML = '';
    good.forEach(function (r) {
      var card = document.createElement('div');
      card.className = 'review-card revealed';
      var stars = document.createElement('div');
      stars.className = 'review-stars';
      stars.textContent = '★★★★★'.slice(0, Math.round(r.rating));
      stars.setAttribute('aria-label', r.rating + ' out of 5 stars');
      var p = document.createElement('p');
      p.className = 'review-text';
      var txt = r.text.length > 360 ? r.text.slice(0, 340).replace(/\s+\S*$/, '') + '…' : r.text;
      p.textContent = '"' + txt + '"';
      var foot = document.createElement('div');
      foot.className = 'review-footer';
      var author = document.createElement(r.authorUrl ? 'a' : 'div');
      author.className = 'review-author';
      author.textContent = r.author;
      if (r.authorUrl) { author.href = r.authorUrl; author.target = '_blank'; author.rel = 'noopener noreferrer'; }
      var src = document.createElement('div');
      src.className = 'review-source';
      src.textContent = (r.when ? r.when + ' · ' : '') + 'Google';
      foot.appendChild(author);
      foot.appendChild(src);
      card.appendChild(stars);
      card.appendChild(p);
      card.appendChild(foot);
      list.appendChild(card);
    });
    var attr = document.createElement('a');
    attr.className = 'review-attribution';
    attr.href = data.url || '#';
    attr.target = '_blank';
    attr.rel = 'noopener noreferrer';
    attr.textContent = es ? 'Reseñas de Google · Ver todas →' : 'Reviews from Google · See all →';
    list.appendChild(attr);
  }
})();
