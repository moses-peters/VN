# Villa Niccolai · Shopify theme

The Villa Niccolai shop as a Shopify theme, built on Shopify's Horizon theme (4.5.0, see
`LICENSE.md`). Connect this repo in Shopify admin: **Online Store → Themes → Add theme →
Connect from GitHub**, then pick `moses-peters/VN` and the `main` branch.

## What is Villa Niccolai's own

| File | What it is |
| --- | --- |
| `assets/villa-niccolai.css` | The look: monochrome, grey tiles behind products, square corners, small uppercase labels |
| `config/settings_data.json` | Global settings: Inter, uppercase buttons, no rounded corners, palette |
| `blocks/vn-availability.liquid` | "Disponibile" or "Trova un pezzo simile" on cards and product pages (never one-of-one wording) |
| `sections/vn-story.liquid` | Image + editorial text with three facts ("Una stoffa, una borsa") |
| `sections/vn-intro.liquid` | Page intro with up to four steps |
| `sections/vn-signup.liquid` | Gold Circle sign-up: Shopify customer tagged `cerchio-d-oro` |
| `sections/vn-enquiry.liquid` | Find-your-piece / made-for-you request (Shopify contact form) |
| `templates/page.la-nostra-storia.json` | Our story |
| `templates/page.trova-il-tuo-pezzo.json` | Find your piece |
| `templates/page.cerchio-d-oro.json` | Gold Circle |

Storefront languages: Italian (`it.json`) and English (`en.default.json`). Copy in the templates is
Italian; translate it with Shopify's Translate & Adapt app.

## After connecting

1. Create three pages (Online Store → Pages) and pick their template: *La nostra storia*
   (`la-nostra-storia`), *Trova il tuo pezzo* (`trova-il-tuo-pezzo`), *Il Cerchio d'Oro*
   (`cerchio-d-oro`). Keep those handles, the home page links to them.
2. In the theme editor, set the home hero image and the story image (or pick a product for it).
3. Build the main menu and footer menu in Online Store → Navigation.

Shopify writes theme-editor changes back to this repo, so pull before editing by hand.
