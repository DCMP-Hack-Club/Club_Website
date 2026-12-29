# Hack Club @ DCM Presidency — website

A single-page site for the Hack Club chapter at DCM Presidency School, Ludhiana.
Vanilla HTML / CSS / JS — no build step, no frameworks, no external JS libraries.

## Open it

Double-click **`index.html`** (works straight from `file://`).

> First paint shows a short loader, then the pinned hero story. Everything else is normal scroll.

## What's inside

| Section | Scroll effect |
|---|---|
| Hero (`#hero`) | 4-chapter pinned story (460svh) over a live WebGL "flowing ink" shader, with a waving Hack Club flag (custom cloth shader) that reacts to scroll + mouse |
| Ticker | Red rotated marquee, scroll-reactive |
| About (`#about`) | Bento stat tiles with count-up, spotlight hover, DCM homebase card |
| What we do (`#do`) | Desktop: pinned horizontal scroll through 6 cards. Mobile/tablet: native swipe row with snap |
| Journey (`#journey`) | Sticky stacked cards that scale + dim as the next one slides over |
| Why we build (`#why`) | Scroll-lit manifesto — words brighten as you scroll through the pin |
| Projects (`#projects`) | 6 roadmap build cards with 3D tilt + parallax icon |
| FAQ (`#faq`) | Accessible accordion |
| Join (`#join`) | Pitch form → opens the visitor's mail app addressed to the club |
| Footer | Address, links, giant wordmark |

Extras: custom cursor + magnetic buttons, grain overlay, scroll progress bar, scrollspy nav, fullscreen mobile menu, toast, `prefers-reduced-motion` support, no-WebGL fallback (static flag + CSS gradient), `<noscript>` fallback.

## Files

```
dcm-hackclub/
├─ index.html            markup
├─ style.css             all styles (responsive breakpoints at 1060 / 960 / 640px)
├─ app.js                all behaviour
└─ assets/
   ├─ PhantomSans-*.woff2    Hack Club brand font (local)
   ├─ hc-flag-red.svg        Hack Club flag (official)
   ├─ hc-flag-white.svg      Hack Club flag, white (join panel + loader)
   ├─ flag-data.js           base64 of hc-flag-red.svg, used as the WebGL flag texture
   ├─ dcmp-crest.png         DCM Presidency crest (640×494)
   └─ dcmp-wordmark.png      DCM Presidency wordmark (1400×343)
```

## Things you'll probably want to change

- **Club email** — search `info@dcmpresidency.org` in `index.html` (form note + footer) and in `app.js` (the `mailto:` builder inside the `#join-form` submit handler). It currently points to the school office; swap in a club-specific address if you have one.
- **Meeting day / room** — the FAQ answer "When and where do you meet?" lives in `index.html` (`#faq`). Right now it says weekly after school in the innovation / IT lab. Put the real day and time there.
- **Logos** — replace `assets/dcmp-crest.png` and `assets/dcmp-wordmark.png` with your own PNGs (transparent background). The crest is shown on a cream tile in the header, homebase card and footer; the wordmark is used on the homebase card.
- **Flag texture** — if you swap `assets/hc-flag-red.svg`, regenerate `assets/flag-data.js`:
  ```powershell
  $b = [Convert]::ToBase64String([IO.File]::ReadAllBytes("assets\hc-flag-red.svg"))
  "window.__HC_FLAG_SVG__='data:image/svg+xml;base64,$b';" | Set-Content "assets\flag-data.js" -Encoding ASCII
  ```
- **Projects** — the six builds (StudyLoop, CanteenQ, EcoBin, Transit, Folio, Arcade) are a sample roadmap. Edit the `.proj` cards in `index.html`; each has an inline SVG cover.
- **Colours** — CSS custom properties at the top of `style.css` (`--red: #ec3750` is Hack Club red).

## Deploying

It's fully static. Drag the `dcm-hackclub` folder into Netlify Drop, or push it to GitHub and turn on Pages (root = `/`). No config needed.

## Notes

- Fonts: Phantom Sans is bundled locally. Instrument Serif and JetBrains Mono load from Google Fonts; offline they fall back to system serif / monospace gracefully.
- The WebGL background renders at reduced resolution (40% width, capped) on purpose for performance; the flag canvas is DPR-aware (max 2×).
- Tested in Chrome at 1440×900, 768×1024 and 390×844, plus no-WebGL and reduced-motion modes.
