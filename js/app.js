import { TRANSLATIONS, detectBrowserLang } from './i18n.js';
import { SoundEngine } from './audio.js';
import { FireworksEngine, VALID_QUALITIES } from './fireworks.js';

const TZ_STORAGE_KEY = 'ny_countdown_timezone_v1';
const LANG_STORAGE_KEY = 'ny_countdown_lang_v1';
const FORMAT_STORAGE_KEY = 'ny_countdown_format_v1';
const THEME_STORAGE_KEY = 'ny_countdown_theme_v1';
const QUALITY_STORAGE_KEY = 'ny_countdown_quality_v1';
const VALID_THEMES = ['gold', 'venezuela', 'neon', 'emerald', 'crimson', 'aurora'];

function isValidTimeZone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

document.addEventListener('DOMContentLoaded', () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramTz = params.get('tz');
    const paramLang = params.get('lang');
    const paramFormat = params.get('format');
    const paramTheme = params.get('theme');
    const paramQuality = params.get('quality');
    const isKiosk = params.get('kiosk') === '1' || params.get('kiosk') === 'true';
    const autoDemo = params.get('demo') === '1' || params.get('demo') === 'true';

    if (isKiosk) document.body.classList.add('kiosk-mode');

    // DOM
    const tzLabelEl = document.getElementById('tzLabel');
    const langSelectEl = document.getElementById('langSelect');
    const tzSelectEl = document.getElementById('tzSelect');
    const themeSelectEl = document.getElementById('themeSelect');
    const qualitySelectEl = document.getElementById('qualitySelect');
    const lblLangEl = document.getElementById('lblLang');
    const lblTzEl = document.getElementById('lblTz');
    const lblThemeEl = document.getElementById('lblTheme');
    const lblQualityEl = document.getElementById('lblQuality');
    const modalTitleEl = document.getElementById('modalTitle');
    const settingsModal = document.getElementById('settingsModal');
    const btnSettings = document.getElementById('btnSettings');
    const btnCloseModal = document.getElementById('btnCloseModal');
    const btnFormat = document.getElementById('btnFormat');
    const btnShare = document.getElementById('btnShare');
    const btnExitDemo = document.getElementById('btnExitDemo');
    const liveClockEl = document.getElementById('liveClock');
    const liveDateEl = document.getElementById('liveDate');
    const eyebrowTextEl = document.getElementById('eyebrowText');
    const targetTitleEl = document.getElementById('targetTitle');
    const lblDaysEl = document.getElementById('lblDays');
    const lblHoursEl = document.getElementById('lblHours');
    const lblMinutesEl = document.getElementById('lblMinutes');
    const lblSecondsEl = document.getElementById('lblSeconds');
    const cdDaysEl = document.getElementById('cdDays');
    const cdHoursEl = document.getElementById('cdHours');
    const cdMinutesEl = document.getElementById('cdMinutes');
    const cdSecondsEl = document.getElementById('cdSeconds');
    const countdownSection = document.getElementById('countdownSection');
    const finalOverlay = document.getElementById('finalOverlay');
    const finalNumberEl = document.getElementById('finalNumber');
    const celebrationOverlay = document.getElementById('celebrationOverlay');
    const celSubEl = document.getElementById('celSub');
    const celTitleEl = document.getElementById('celTitle');
    const celWishEl = document.getElementById('celWish');
    const celebrationYearEl = document.getElementById('celebrationYear');
    const controlsBar = document.getElementById('controlsBar');
    const btnDemo = document.getElementById('btnDemo');
    const btnSound = document.getElementById('btnSound');
    const btnFullscreen = document.getElementById('btnFullscreen');

    // Engines
    const sound = new SoundEngine();
    const fireworks = new FireworksEngine(
      document.getElementById('starsCanvas'),
      document.getElementById('fxCanvas'),
      () => sound.playExplosion()
    );

    // State
    const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
    let currentLang = (paramLang && TRANSLATIONS[paramLang])
      ? paramLang
      : (savedLang && TRANSLATIONS[savedLang])
        ? savedLang
        : detectBrowserLang();

    const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const savedTz = localStorage.getItem(TZ_STORAGE_KEY);
    let currentTz = (paramTz && isValidTimeZone(paramTz))
      ? paramTz
      : (savedTz && isValidTimeZone(savedTz))
        ? savedTz
        : browserTz;

    const savedFormat = localStorage.getItem(FORMAT_STORAGE_KEY);
    let use12Hour = paramFormat === '24' ? false : paramFormat === '12' ? true : savedFormat !== '24';

    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    let currentTheme = (paramTheme && VALID_THEMES.includes(paramTheme))
      ? paramTheme
      : (savedTheme && VALID_THEMES.includes(savedTheme))
        ? savedTheme
        : 'gold';

    const savedQuality = localStorage.getItem(QUALITY_STORAGE_KEY);
    let currentQuality = (paramQuality && VALID_QUALITIES.includes(paramQuality))
      ? paramQuality
      : (savedQuality && VALID_QUALITIES.includes(savedQuality))
        ? savedQuality
        : 'medium';

    let isDemoActive = false;
    let demoEndMs = 0;
    let demoYear = new Date().getFullYear() + 1;
    let celebrating = false;
    let lastFinalSecond = null;
    let hideControlsTimer = null;
    let shareResetTimer = null;
    let isModalOpen = false;

    let clockFormatter, dateFormatter, partsFormatter;

    // Populate Language Select
    Object.entries(TRANSLATIONS).forEach(([code, data]) => {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = data.name;
      langSelectEl.appendChild(opt);
    });
    langSelectEl.value = currentLang;

    const COMMON_TZS = [
      { id: browserTz, isAuto: true },
      { id: 'America/Caracas', label: 'Venezuela (America/Caracas)' },
      { id: 'America/Bogota', label: 'Colombia / Peru / Ecuador' },
      { id: 'America/Mexico_City', label: 'Mexico (CDMX)' },
      { id: 'America/Santiago', label: 'Chile (Santiago)' },
      { id: 'America/Argentina/Buenos_Aires', label: 'Argentina (Buenos Aires)' },
      { id: 'America/New_York', label: 'US East (New York / Miami)' },
      { id: 'America/Los_Angeles', label: 'US Pacific (Los Angeles)' },
      { id: 'Europe/Madrid', label: 'Spain (Madrid)' },
      { id: 'Europe/London', label: 'United Kingdom (London)' },
      { id: 'UTC', label: 'UTC' }
    ];

    function populateTimezoneSelect() {
      const t = TRANSLATIONS[currentLang];
      tzSelectEl.innerHTML = '';
      const seen = new Set();
      COMMON_TZS.forEach((tz) => {
        if (seen.has(tz.id)) return;
        seen.add(tz.id);
        const opt = document.createElement('option');
        opt.value = tz.id;
        opt.textContent = tz.isAuto ? `${t.autoTz} (${tz.id})` : tz.label;
        tzSelectEl.appendChild(opt);
      });
      if (!seen.has(currentTz)) {
        const customOpt = document.createElement('option');
        customOpt.value = currentTz;
        customOpt.textContent = currentTz;
        tzSelectEl.appendChild(customOpt);
      }
      tzSelectEl.value = currentTz;
    }

    function populateThemeSelect() {
      const t = TRANSLATIONS[currentLang];
      themeSelectEl.innerHTML = '';
      [
        { id: 'gold', label: t.themeGold },
        { id: 'venezuela', label: t.themeVenezuela },
        { id: 'neon', label: t.themeNeon },
        { id: 'emerald', label: t.themeEmerald },
        { id: 'crimson', label: t.themeCrimson },
        { id: 'aurora', label: t.themeAurora }
      ].forEach((th) => {
        const opt = document.createElement('option');
        opt.value = th.id;
        opt.textContent = th.label;
        themeSelectEl.appendChild(opt);
      });
      themeSelectEl.value = currentTheme;
    }

    function populateQualitySelect() {
      const t = TRANSLATIONS[currentLang];
      qualitySelectEl.innerHTML = '';
      [
        { id: 'low', label: t.qualityLow },
        { id: 'medium', label: t.qualityMedium },
        { id: 'high', label: t.qualityHigh }
      ].forEach((q) => {
        const opt = document.createElement('option');
        opt.value = q.id;
        opt.textContent = q.label;
        qualitySelectEl.appendChild(opt);
      });
      qualitySelectEl.value = currentQuality;
    }

    function buildFormatters(tz) {
      const locale = TRANSLATIONS[currentLang].locale;
      clockFormatter = new Intl.DateTimeFormat(locale, {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: use12Hour
      });
      dateFormatter = new Intl.DateTimeFormat(locale, {
        timeZone: tz,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      partsFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      tzLabelEl.textContent = tz.replace(/_/g, ' ');
    }

    function applyTheme(theme) {
      currentTheme = VALID_THEMES.includes(theme) ? theme : 'gold';
      document.body.setAttribute('data-theme', currentTheme);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--bg-deep').trim());
      }
      fireworks.setTheme(currentTheme);
    }

    function applyQuality(quality) {
      currentQuality = VALID_QUALITIES.includes(quality) ? quality : 'medium';
      fireworks.setQuality(currentQuality);
      qualitySelectEl.value = currentQuality;
    }

    function applyTranslations() {
      const t = TRANSLATIONS[currentLang];
      document.documentElement.lang = currentLang;
      document.title = t.pageTitle;
      eyebrowTextEl.textContent = t.countdown;
      lblDaysEl.textContent = t.days;
      lblHoursEl.textContent = t.hours;
      lblMinutesEl.textContent = t.minutes;
      lblSecondsEl.textContent = t.seconds;
      celSubEl.textContent = t.celebrationSub;
      celTitleEl.textContent = t.celebrationTitle;
      celWishEl.textContent = t.celebrationWish;
      btnSettings.textContent = t.settings;
      modalTitleEl.textContent = t.settings;
      btnCloseModal.setAttribute('aria-label', t.closeModal);
      lblLangEl.textContent = t.lblLang;
      lblTzEl.textContent = t.lblTz;
      lblThemeEl.textContent = t.lblTheme;
      lblQualityEl.textContent = t.lblQuality;
      btnFormat.textContent = use12Hour ? '12H' : '24H';
      btnShare.textContent = t.share;
      btnShare.title = t.share;
      btnDemo.textContent = isDemoActive ? t.demoStop : t.demoStart;
      btnDemo.title = `${t.shortcutPrefix}: T`;
      btnExitDemo.textContent = t.demoStop;
      btnExitDemo.title = `${t.shortcutPrefix}: T`;
      btnSound.textContent = sound.enabled ? t.soundOn : t.soundOff;
      btnSound.title = `${t.shortcutPrefix}: S`;
      btnFullscreen.textContent = t.fullscreen;
      btnFullscreen.title = `${t.shortcutPrefix}: F / Space`;
      populateTimezoneSelect();
      populateThemeSelect();
      populateQualitySelect();
      buildFormatters(currentTz);
    }

    function getZonedParts(date) {
      const map = {};
      partsFormatter.formatToParts(date).forEach((p) => {
        if (p.type !== 'literal') map[p.type] = parseInt(p.value, 10);
      });
      if (map.hour === 24) map.hour = 0;
      return map;
    }

    function getMidnightUtcMs(targetYear) {
      const guessUtc = Date.UTC(targetYear, 0, 1, 0, 0, 0);
      const p = getZonedParts(new Date(guessUtc));
      const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
      return guessUtc - (asUtc - guessUtc);
    }

    function buildShareUrl() {
      const url = new URL(window.location.href);
      url.search = '';
      url.searchParams.set('lang', currentLang);
      url.searchParams.set('tz', currentTz);
      url.searchParams.set('theme', currentTheme);
      url.searchParams.set('format', use12Hour ? '12' : '24');
      url.searchParams.set('quality', currentQuality);
      return url.toString();
    }

    async function copyToClipboard(text) {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    }

    async function handleShare() {
      const t = TRANSLATIONS[currentLang];
      const shareUrl = buildShareUrl();

      if (navigator.share) {
        try {
          await navigator.share({
            title: t.shareTitle,
            url: shareUrl
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      try {
        await copyToClipboard(shareUrl);
        btnShare.textContent = t.shareCopied;
        btnShare.classList.add('active');
        clearTimeout(shareResetTimer);
        shareResetTimer = setTimeout(() => {
          btnShare.textContent = TRANSLATIONS[currentLang].share;
          btnShare.classList.remove('active');
        }, 2000);
      } catch {
        window.prompt(t.share, shareUrl);
      }
    }

    function openModal() {
      isModalOpen = true;
      clearTimeout(hideControlsTimer);
      controlsBar.classList.add('hidden');
      settingsModal.hidden = false;
      btnSettings.classList.add('active');
    }

    function closeModal() {
      isModalOpen = false;
      settingsModal.hidden = true;
      btnSettings.classList.remove('active');
      showControls();
    }

    function enterCelebration(yearToShow) {
      celebrationYearEl.textContent = yearToShow;
      if (celebrating) return;
      celebrating = true;
      finalOverlay.classList.remove('active');
      countdownSection.classList.add('hidden-stage');
      celebrationOverlay.classList.add('active');
      fireworks.start();
    }

    function exitCelebration() {
      if (!celebrating) return;
      celebrating = false;
      fireworks.stop();
      celebrationOverlay.classList.remove('active');
      countdownSection.classList.remove('hidden-stage');
    }

    function toggleDemo() {
      const t = TRANSLATIONS[currentLang];
      if (isModalOpen) closeModal();
      sound.ensureContext();
      if (isDemoActive) {
        isDemoActive = false;
        lastFinalSecond = null;
        btnDemo.textContent = t.demoStart;
        btnDemo.classList.remove('active');
        btnExitDemo.hidden = true;
        exitCelebration();
        updateClockAndCountdown();
        return;
      }
      const parts = getZonedParts(new Date());
      demoYear = (parts.month === 1 && parts.day === 1) ? parts.year : parts.year + 1;
      exitCelebration();
      isDemoActive = true;
      lastFinalSecond = null;
      demoEndMs = Date.now() + 10050;
      btnDemo.textContent = t.demoStop;
      btnDemo.classList.add('active');
      btnExitDemo.hidden = false;
    }

    function updateClockAndCountdown() {
      const t = TRANSLATIONS[currentLang];
      const nowDate = new Date();
      const nowMs = nowDate.getTime();
      const parts = getZonedParts(nowDate);

      liveClockEl.textContent = clockFormatter.format(nowDate).toUpperCase();
      const dStr = dateFormatter.format(nowDate);
      liveDateEl.textContent = dStr.charAt(0).toUpperCase() + dStr.slice(1);

      if (isDemoActive) {
        const diff = demoEndMs - nowMs;
        if (diff <= 0) {
          enterCelebration(demoYear);
          return;
        }
        const totalSeconds = Math.ceil(diff / 1000);
        countdownSection.classList.add('hidden-stage');
        finalOverlay.classList.add('active');
        if (lastFinalSecond !== totalSeconds && totalSeconds >= 1) {
          lastFinalSecond = totalSeconds;
          finalNumberEl.textContent = totalSeconds;
          sound.playChime(totalSeconds);
        }
        return;
      }

      if (parts.month === 1 && parts.day === 1) {
        enterCelebration(parts.year);
        return;
      }

      exitCelebration();
      const nextYear = parts.year + 1;
      targetTitleEl.textContent = `${t.newYear} ${nextYear}`;

      const diff = getMidnightUtcMs(nextYear) - nowMs;
      if (diff <= 0) {
        enterCelebration(nextYear);
        return;
      }

      const totalSeconds = Math.ceil(diff / 1000);
      cdDaysEl.textContent = pad2(Math.floor(diff / 86400000));
      cdHoursEl.textContent = pad2(Math.floor((diff % 86400000) / 3600000));
      cdMinutesEl.textContent = pad2(Math.floor((diff % 3600000) / 60000));
      cdSecondsEl.textContent = pad2(Math.floor((diff % 60000) / 1000));

      if (totalSeconds <= 10 && totalSeconds >= 1) {
        countdownSection.classList.add('hidden-stage');
        finalOverlay.classList.add('active');
        if (lastFinalSecond !== totalSeconds) {
          lastFinalSecond = totalSeconds;
          finalNumberEl.textContent = totalSeconds;
          sound.playChime(totalSeconds);
        }
      } else {
        lastFinalSecond = null;
        finalOverlay.classList.remove('active');
        countdownSection.classList.remove('hidden-stage');
      }
    }

    // Wake Lock API
    let wakeLockSentinel = null;
    async function requestWakeLock() {
      if (!('wakeLock' in navigator)) return;
      try {
        if (document.visibilityState === 'visible') {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
          wakeLockSentinel.addEventListener('release', () => {
            wakeLockSentinel = null;
          });
        }
      } catch {
        // Silently ignore if blocked by browser policy
      }
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && !wakeLockSentinel) requestWakeLock();
    });
    requestWakeLock();

    // Events
    function showControls() {
      if (isKiosk || isModalOpen) return;
      controlsBar.classList.remove('hidden');
      clearTimeout(hideControlsTimer);
      hideControlsTimer = setTimeout(() => {
        if (!isModalOpen) controlsBar.classList.add('hidden');
      }, 3500);
    }

    function toggleSound() {
      const t = TRANSLATIONS[currentLang];
      sound.enabled = !sound.enabled;
      btnSound.textContent = sound.enabled ? t.soundOn : t.soundOff;
      if (sound.enabled) sound.ensureContext();
    }

    function toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    }

    btnSettings.addEventListener('click', openModal);
    btnCloseModal.addEventListener('click', closeModal);
    settingsModal.addEventListener('click', (e) => {
      if (e.target === settingsModal) closeModal();
    });

    langSelectEl.addEventListener('change', (e) => {
      currentLang = e.target.value;
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
      applyTranslations();
      updateClockAndCountdown();
    });

    tzSelectEl.addEventListener('change', (e) => {
      currentTz = e.target.value;
      localStorage.setItem(TZ_STORAGE_KEY, currentTz);
      buildFormatters(currentTz);
      if (!isDemoActive) exitCelebration();
      updateClockAndCountdown();
    });

    themeSelectEl.addEventListener('change', (e) => {
      localStorage.setItem(THEME_STORAGE_KEY, e.target.value);
      applyTheme(e.target.value);
    });

    qualitySelectEl.addEventListener('change', (e) => {
      localStorage.setItem(QUALITY_STORAGE_KEY, e.target.value);
      applyQuality(e.target.value);
    });

    btnFormat.addEventListener('click', () => {
      use12Hour = !use12Hour;
      localStorage.setItem(FORMAT_STORAGE_KEY, use12Hour ? '12' : '24');
      btnFormat.textContent = use12Hour ? '12H' : '24H';
      buildFormatters(currentTz);
      updateClockAndCountdown();
    });

    btnShare.addEventListener('click', () => { handleShare(); showControls(); });
    btnDemo.addEventListener('click', toggleDemo);
    btnExitDemo.addEventListener('click', toggleDemo);
    btnSound.addEventListener('click', toggleSound);
    btnFullscreen.addEventListener('click', toggleFullscreen);

    if (!isKiosk) {
      window.addEventListener('mousemove', showControls, { passive: true });
      window.addEventListener('touchstart', showControls, { passive: true });
    }

    document.addEventListener('keydown', (e) => {
      if (isKiosk) return;
      if (e.key === 'Escape' && isModalOpen) {
        closeModal();
        return;
      }
      if (isModalOpen) return;
      if (e.key === 'f' || e.key === 'F' || e.code === 'Space') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 's' || e.key === 'S') {
        toggleSound();
      } else if (e.key === 't' || e.key === 'T') {
        toggleDemo();
      }
      showControls();
    });

    // Service Worker (relative path for GitHub Pages)
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }

    applyTheme(currentTheme);
    applyTranslations();
    applyQuality(currentQuality);
    updateClockAndCountdown();
    setInterval(updateClockAndCountdown, 250);
    if (autoDemo) toggleDemo();
    showControls();
  } catch (err) {
    console.error('Initialization error:', err);
  }
});
