# moradilaw.com — Moradi Law Group, APC

Website for Moradi Law Group, APC (Workers' Compensation · Personal Injury · Defense of the Uninsured Employer).
GitHub Pages builds it automatically with Jekyll whenever `main` changes. There's nothing to install.

## Where things live

| To change… | Edit |
|---|---|
| Phone, address, hours, State Bar info, Google links | `_config.yml` |
| Menu, form text, footer text (English & Spanish) | `_data/i18n.yml` |
| Saved Google reviews (shown when live reviews are off) | `_data/reviews.yml` |
| Cities on the home page / Areas We Serve page | `_data/areas.yml` |
| Home page | `index.html` · Spanish: `es/index.html` |
| Practice-area pages (one per file) | `_practice/*.md` |
| Header / footer / contact form | `_includes/header.html`, `footer.html`, `lead-form.html` |
| Styles / scripts | `assets/css/site.css`, `assets/js/site.js` |

## Optional features (off until configured in `_config.yml`)

- **Google Analytics 4**: set `ga4_id`. Phone taps (`click_to_call`) and form submissions
  (`generate_lead`) are tracked automatically; mark `generate_lead` as a key event in GA4.
- **Live Google reviews**: set `google_maps_api_key` (Maps JavaScript API + Places API (New) enabled,
  restricted to `*.moradilaw.com/*`). Optionally set `google_place_id`. Until then, the saved reviews show.

## Preview locally

```bash
gem install jekyll && jekyll serve
```
