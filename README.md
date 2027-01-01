# happy-new-year

Perpetual, TV-optimized New Year countdown web app designed for GitHub Pages (zero build step, native ES modules, offline PWA support).

## Features
- **Share Button (`Share`):** Builds a shareable URL containing your current `lang`, `tz`, `theme`, and `format` settings. Uses the native Web Share API on mobile devices and falls back to clipboard copy on desktop.
- **Perpetual Logic:** Displays the **Happy New Year** celebration with fireworks all day on **January 1st**. Starting **January 2nd**, it automatically counts down to January 1st of the next year in the selected timezone.
- **6 Visual Themes:** `gold` (Classic Gold), `venezuela` (Venezuela Tricolor), `neon` (Subtle Neon), `emerald` (Emerald Gala), `crimson` (Velvet Crimson), and `aurora` (Arctic Aurora).
- **Multi-language (i18n):** Auto-detects browser language with English (`en`) fallback. Includes `en`, `es`, `pt`, `fr`, `it`, and `de`.
- **Timezone & Clock Format:** Uses browser timezone by default with a selector persisted in `localStorage`. Supports 12h (default) and 24h formats.
- **Smart TV Optimized:** Fixed `DPR = 1`, direct `clearRect`, `fillRect` particles capped at `150`, max `2` rockets, static stars, lightweight audio, paused `requestAnimationFrame` when idle, and `Wake Lock API`.
- **Offline PWA:** Includes `manifest.webmanifest` and `sw.js` using relative paths (`./`).

## URL Parameters
Configure the app directly from a TV bookmark without using the remote:
```text
?tz=America/Caracas&lang=es&format=12&theme=venezuela&kiosk=1
```
Supported parameters: `tz`, `lang`, `format` (`12`|`24`), `theme` (`gold`|`venezuela`|`neon`|`emerald`|`crimson`|`aurora`), `kiosk=1`, and `demo=1`.

## Keyboard Shortcuts
- `F` or `Space`: Toggle fullscreen
- `S`: Toggle sound
- `T`: Start / exit the **10s Demo**

## Local Preview
Because the app uses native ES modules (`type="module"`), serve it over HTTP rather than opening `file://`:
```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000`.
