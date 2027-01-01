# happy-new-year

Perpetual, TV-optimized New Year countdown web app designed for GitHub Pages (zero build step, native ES modules, offline PWA support).

## Features
- **Minimal Auto-Hiding Controls:** Only **Settings** and **Share** remain visible on the main screen, fading out automatically after 3.5 seconds of inactivity.
- **Instant-Apply Settings Modal:** Language, timezone, theme, fireworks quality (`low` / `medium` / `high`), 12h/24h format, sound, 10s demo, and fullscreen apply immediately without a save button.
- **Share Button (`Share`):** Builds a shareable URL containing your current `lang`, `tz`, `theme`, `format`, and `quality` settings. Uses the native Web Share API on mobile devices and falls back to clipboard copy on desktop.
- **High-Quality, TV-Safe Fireworks Engine:** Pre-rendered radial glow sprites, translucent `source-over` trails, batched velocity streaks, and 4 burst styles (*Chrysanthemum*, *Willow*, *Double Ring*, *Palm*).
- **Perpetual Logic & 6 Themes:** Celebrates all day on **January 1st**, counts down to next year from **January 2nd**, and includes `gold`, `venezuela`, `neon`, `emerald`, `crimson`, and `aurora`.

## URL Parameters
```text
?tz=America/Caracas&lang=es&format=12&theme=venezuela&quality=medium&kiosk=1
```

## Local Preview
```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000`.
