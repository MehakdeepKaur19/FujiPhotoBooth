# Fujicolor Photobooth Refactor

## Files
- `index.html` — same single-page app structure, now wired to external CSS/JS files
- `styles.css` — extracted styling plus small photobooth-specific additions
- `js/config.js` — camera metadata and photobooth layout constants
- `js/utils.js` — DOM helpers, debounce, timestamp formatting, downloads
- `js/presets.js` — Fuji-style color processing logic
- `js/effects.js` — grain, vignette, halation, print texture helpers
- `js/photobooth.js` — 3-frame vertical strip renderer with vintage footer stamp
- `js/app.js` — upload, preview, split view, controls, and download flow

## What changed
- The processed preview now renders as a **3-photo vertical photobooth strip**.
- Downloads now export the strip with a **vintage print frame** and **camera/time footer**.
- The code is split into smaller files to make it easier to maintain.
