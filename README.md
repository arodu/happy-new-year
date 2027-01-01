# happy-new-year

Perpetual, TV-optimized New Year countdown web app designed for GitHub Pages (zero build step, native ES modules, offline PWA support).

## Features
- **High-Quality, TV-Safe Fireworks Engine:**
  - Pre-rendered radial glow sprites (`drawImage`) instead of expensive per-frame `shadowBlur` or additive blending.
  - Silky trails using translucent `source-over` fade fills instead of heavy `destination-out`.
  - Velocity line streaks batched by color with no history arrays.
  - Multiple burst styles: *Chrysanthemum*, *Willow*, *Double Ring*, and *Palm*.
  - **Quality selector (`low` / `medium` / `high`):** Saved in `localStorage` and configurable via `?quality=`.
- **Share Button (`Share`):** Builds a shareable URL containing your current `lang`, `tz`, `theme`, `format`, and `quality` settings. Uses the native Web Share API on mobile devices and falls back to clipboard copy on desktop.
- **Perpetual Logic:** Displays the **Happy New Year** celebration with fireworks all day on **January 1st**. Starting **January 2nd**, it automatically counts down to January 1st of the next year in the selected timezone.
- **6 Visual Themes:** `gold`, `venezuela`, `neon`, `emerald`, `crimson`, and `aurora`.
- **Multi-language (i18n):** Auto-detects browser language with English (`en`) fallback. Includes `en`, `es`, `pt`, `fr`, `it`, and `de`.
- **Smart TV Optimized:** `Wake Lock API`, paused `requestAnimationFrame` when idle, and optional `?kiosk=1` mode.
- **Offline PWA:** Includes `manifest.webmanifest` and `sw.js` using relative paths (`./`).

## URL Parameters
```text
?tz=America/Caracas&lang=es&format=12&theme=venezuela&quality=medium&kiosk=1
```
Supported parameters: `tz`, `lang`, `format` (`12`|`24`), `theme` (`gold`|`venezuela`|`neon`|`emerald`|`crimson`|`aurora`), `quality` (`low`|`medium`|`high`), `kiosk=1`, and `demo=1`.

## Keyboard Shortcuts
- `F` or `Space`: Toggle fullscreen
- `S`: Toggle sound
- `T`: Start / exit the **10s Demo**

## Local Preview
```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000`.
