/* SAVE FILE ZERO — Core Shared Module (Save v2, Poki SDK v2, Mobile Landscape, Analog Joystick, Fullscreen, Pause, Stars, Fragments, Achievements) */
(function () {
  'use strict';

  const SAVE_KEY = 'sfz_save_v2';
  const LEVEL_TARGETS = {
    1: 35, 2: 40, 3: 45, 4: 50,
    5: 50, 6: 55, 7: 60, 8: 55, 9: 75,
    10: 60, 11: 65, 12: 70, 13: 65, 14: 80,
    15: 70, 16: 75, 17: 85, 18: 90, 19: 95,
    20: 85
  };

  const FRAGMENTS = {
    1: [712, 455], 2: [240, 415], 3: [728, 340], 4: [730, 310],
    5: [720, 330], 6: [740, 350], 7: [700, 340], 8: [750, 360], 9: [720, 320],
    10: [720, 340], 11: [720, 330], 12: [720, 340], 13: [720, 330], 14: [720, 330],
    15: [630, 500], 16: [365, 315], 17: [675, 275], 18: [730, 350],
    19: [680, 275], 20: [395, 395]
  };

  const ACHIEVEMENTS = [
    { id: 'first_conn', title: 'First Connection', desc: 'Complete Level 1: The First Connection' },
    { id: 'ch1', title: 'Awakening Complete', desc: 'Complete Chapter 1 (Levels 1–4)' },
    { id: 'ch2', title: 'Split Mastered', desc: 'Complete Chapter 2 (Levels 5–9)' },
    { id: 'ch3', title: 'Machinery Overridden', desc: 'Complete Chapter 3 (Levels 10–14)' },
    { id: 'ch4', title: 'Pursuit Escaped', desc: 'Complete Chapter 4 (Levels 15–19)' },
    { id: 'ch5', title: 'Corrupted Memory', desc: 'Complete Level 20: Corrupted Memory' },
    { id: 'frag_5', title: 'Archive Seeker', desc: 'Collect 5 Data Fragments across any levels' },
    { id: 'frag_all', title: 'Memory Restorer', desc: 'Collect all 20 Data Fragments' },
    { id: 'star_30', title: 'Echo Synchronized', desc: 'Earn at least 30 Stars' },
    { id: 'master', title: 'Master of Time', desc: 'Complete all 20 levels' }
  ];

  // ---------- VERSIONED SAVE SYSTEM ----------
  let storageAvailable = true;
  function defaultSave() {
    return {
      version: 2,
      char: null,
      name: 'New User',
      unlocked: 1,
      completed: {},
      achievements: {},
      settings: { sound: true, tilt: true, tutorialDone: false }
    };
  }

  function safeGet(k) {
    try { return window.localStorage.getItem(k); } catch (e) { storageAvailable = false; return null; }
  }
  function safeSet(k, v) {
    try { window.localStorage.setItem(k, v); return true; } catch (e) { storageAvailable = false; return false; }
  }

  let memSave = null;
  function loadSave() {
    if (memSave) return memSave;
    const base = defaultSave();
    const raw = safeGet(SAVE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          base.char = (parsed.char === 'boy' || parsed.char === 'girl') ? parsed.char : null;
          base.name = (typeof parsed.name === 'string' && parsed.name.trim()) ? parsed.name.trim().slice(0, 20) : 'New User';
          base.unlocked = Math.max(1, Math.min(20, Number(parsed.unlocked) || 1));
          if (parsed.completed && typeof parsed.completed === 'object') base.completed = parsed.completed;
          if (parsed.achievements && typeof parsed.achievements === 'object') base.achievements = parsed.achievements;
          if (parsed.settings && typeof parsed.settings === 'object') {
            base.settings.sound = parsed.settings.sound !== false;
            base.settings.tilt = parsed.settings.tilt !== false;
            base.settings.tutorialDone = !!parsed.settings.tutorialDone;
          }
          memSave = base;
          return memSave;
        }
      } catch (e) {}
    }
    try {
      const oldChar = safeGet('sfz_char');
      if (oldChar === 'boy' || oldChar === 'girl') base.char = oldChar;
      const oldName = safeGet('sfz_name');
      if (oldName && oldName.trim()) base.name = oldName.trim().slice(0, 20);
      if (safeGet('sfz_snd') === '0') base.settings.sound = false;
      if (safeGet('sfz_tilt') === '0') base.settings.tilt = false;
      const oldDone = safeGet('sfz_done');
      if (oldDone) {
        const d = JSON.parse(oldDone);
        if (d && typeof d === 'object') {
          for (let n = 1; n <= 20; n++) {
            if (d[n]) {
              base.completed[n] = { stars: 3, bestTime: null, fragment: false, noRestart: false };
              if (n + 1 > base.unlocked && n < 20) base.unlocked = n + 1;
            }
          }
        }
      }
    } catch (e) {}
    memSave = base;
    persistSave();
    return memSave;
  }

  function persistSave() {
    if (!memSave) return;
    if (memSave.char) safeSet('sfz_char', memSave.char);
    safeSet('sfz_name', memSave.name);
    safeSet('sfz_snd', memSave.settings.sound ? '1' : '0');
    safeSet('sfz_tilt', memSave.settings.tilt ? '1' : '0');
    const legacyDone = {};
    for (const k of Object.keys(memSave.completed)) legacyDone[k] = true;
    safeSet('sfz_done', JSON.stringify(legacyDone));
    safeSet(SAVE_KEY, JSON.stringify(memSave));
  }

  function resetProgress() {
    const s = loadSave();
    s.unlocked = 1;
    s.completed = {};
    s.achievements = {};
    s.settings.tutorialDone = false;
    persistSave();
  }

  function evaluateAchievements() {
    const s = loadSave();
    const c = s.completed;
    const doneCount = Object.keys(c).filter(k => c[k]).length;
    const fragCount = Object.keys(c).filter(k => c[k] && c[k].fragment).length;
    const starCount = Object.keys(c).reduce((acc, k) => acc + ((c[k] && c[k].stars) || 0), 0);
    const checks = {
      first_conn: !!c[1],
      ch1: [1, 2, 3, 4].every(n => !!c[n]),
      ch2: [5, 6, 7, 8, 9].every(n => !!c[n]),
      ch3: [10, 11, 12, 13, 14].every(n => !!c[n]),
      ch4: [15, 16, 17, 18, 19].every(n => !!c[n]),
      ch5: !!c[20],
      frag_5: fragCount >= 5,
      frag_all: fragCount >= 20,
      star_30: starCount >= 30,
      master: doneCount >= 20
    };
    const newlyUnlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (checks[a.id] && !s.achievements[a.id]) {
        s.achievements[a.id] = true;
        newlyUnlocked.push(a);
      }
    }
    if (newlyUnlocked.length) persistSave();
    return newlyUnlocked;
  }

  // ---------- POKI SDK WRAPPER ----------
  let pokiReady = false;
  let pokiGameplayActive = false;
  let adMuted = false;

  const poki = {
    init() {
      return new Promise(resolve => {
        if (window.PokiSDK && typeof window.PokiSDK.init === 'function') {
          window.PokiSDK.init().then(() => { pokiReady = true; resolve(true); })
            .catch(() => { pokiReady = false; resolve(false); });
        } else {
          resolve(false);
        }
      });
    },
    loadingFinished() {
      try { if (window.PokiSDK && typeof window.PokiSDK.gameLoadingFinished === 'function') window.PokiSDK.gameLoadingFinished(); } catch (e) {}
    },
    gameplayStart() {
      if (pokiGameplayActive) return;
      pokiGameplayActive = true;
      try { if (window.PokiSDK && typeof window.PokiSDK.gameplayStart === 'function') window.PokiSDK.gameplayStart(); } catch (e) {}
    },
    gameplayStop() {
      if (!pokiGameplayActive) return;
      pokiGameplayActive = false;
      try { if (window.PokiSDK && typeof window.PokiSDK.gameplayStop === 'function') window.PokiSDK.gameplayStop(); } catch (e) {}
    },
    commercialBreak(cb) {
      this.gameplayStop();
      adMuted = true;
      if (window.PokiSDK && typeof window.PokiSDK.commercialBreak === 'function') {
        try {
          window.PokiSDK.commercialBreak(() => { adMuted = true; })
            .then(() => { adMuted = false; if (cb) cb(); })
            .catch(() => { adMuted = false; if (cb) cb(); });
          return;
        } catch (e) {}
      }
      adMuted = false;
      if (cb) cb();
    },
    isAvailable() { return pokiReady; },
    isAdMuted() { return adMuted; }
  };

  // ---------- TOAST & SESSION BANNER ----------
  function showAchievementToast(ach) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;top:14px;right:14px;z-index:9999;background:rgba(10,16,48,.96);border:2px solid #5dff86;border-radius:10px;padding:10px 16px;color:#fff;font-family:"Segoe UI",system-ui,sans-serif;box-shadow:0 0 28px rgba(93,255,134,.45);transform:translateX(120%);transition:transform .28s ease;max-width:280px;';
    el.innerHTML = `<div style="font-size:10px;letter-spacing:.16em;color:#5dff86;font-weight:800">🏆 ACHIEVEMENT UNLOCKED</div><div style="font-size:14px;font-weight:800;margin-top:2px">${ach.title}</div><div style="font-size:11px;color:#cfe0ff;margin-top:2px">${ach.desc}</div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.transform = 'translateX(0)'; });
    setTimeout(() => {
      el.style.transform = 'translateX(120%)';
      setTimeout(() => el.remove(), 320);
    }, 3800);
  }

  function showStorageBannerIfNeeded() {
    loadSave();
    if (storageAvailable) return;
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:9998;background:rgba(24,14,48,.92);border:1px solid #ff9a4d;border-radius:6px;padding:4px 12px;color:#ffd8b0;font-size:11px;font-family:"Segoe UI",system-ui,sans-serif;pointer-events:none;';
    b.textContent = 'Session Mode: Browser storage is disabled — progress will not persist after closing.';
    document.body.appendChild(b);
  }

  // ---------- DIRECT INPUT BINDING (JOYSTICK + TOUCH + KEYBOARD) ----------
  let boundKeys = null;
  let boundPressed = null;

  function bindInput(keysObj, pressedObj) {
    boundKeys = keysObj;
    boundPressed = pressedObj;
  }

  function setHoldInput(key, down) {
    if (boundKeys) boundKeys[key] = !!down;
    try {
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, bubbles: true, cancelable: true }));
    } catch (e) {}
  }

  function triggerPressInput(key) {
    if (boundPressed) boundPressed[key] = true;
    if (boundKeys) boundKeys[key] = true;
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    } catch (e) {}
  }

  function releasePressInput(key) {
    if (boundKeys) boundKeys[key] = false;
    try {
      window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }));
    } catch (e) {}
  }

  // ---------- FULLSCREEN, ORIENTATION & RESPONSIVE 16:9 SCALING ----------
  function isTouchDevice() {
    try {
      return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia('(pointer: coarse)').matches;
    } catch (e) { return false; }
  }

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function tryLockLandscape() {
    try {
      if (window.screen && screen.orientation && typeof screen.orientation.lock === 'function') {
        const p = screen.orientation.lock('landscape');
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch (e) {}
  }

  const IN_SHELL = (() => { try { return window.parent && window.parent !== window; } catch (e) { return false; } })();

  function toggleFullscreen() {
    if (IN_SHELL) {
      try { window.parent.postMessage({ type: 'sfz-toggle-fs' }, '*'); } catch (e) {}
      return;
    }
    const el = document.documentElement;
    if (isFullscreen()) {
      try {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (e) {}
    } else {
      try {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) {
          const p = req.call(el, { navigationUI: 'hide' });
          if (p && typeof p.then === 'function') p.then(tryLockLandscape).catch(() => {});
          else tryLockLandscape();
        }
      } catch (e) {}
    }
  }

  function getViewportSize() {
    const vv = window.visualViewport;
    return {
      w: vv ? vv.width : window.innerWidth,
      h: vv ? vv.height : window.innerHeight
    };
  }

  const ORIENT_KEY = 'sfz_orient_done';
  let memOrientDone = false;
  function isOrientDone() {
    if (memOrientDone) return true;
    try {
      if (window.sessionStorage && window.sessionStorage.getItem(ORIENT_KEY) === '1') {
        memOrientDone = true;
        return true;
      }
    } catch (e) {}
    return false;
  }
  function markOrientDone() {
    memOrientDone = true;
    try {
      if (document.documentElement) document.documentElement.classList.add('sfz-orient-done');
    } catch (e) {}
    try {
      if (window.sessionStorage) window.sessionStorage.setItem(ORIENT_KEY, '1');
    } catch (e) {}
  }
  if (isOrientDone()) {
    try { if (document.documentElement) document.documentElement.classList.add('sfz-orient-done'); } catch (e) {}
  }

  let viewportController = null;
  function installResponsiveViewport(opts) {
    const touch = isTouchDevice();
    const onOrientationPause = opts && opts.onOrientationPause;
    const isGameplay = !!(opts && opts.isGameplay);

    if (viewportController) {
      if (onOrientationPause) viewportController.setPauseCb(onOrientationPause);
      viewportController.updateLayout();
      return viewportController;
    }

    let pauseCb = onOrientationPause || null;

    const style = document.createElement('style');
    style.textContent = `
      html,body{margin:0!important;padding:0!important;width:100vw!important;height:100dvh!important;overflow:hidden!important;background:#04061a;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
      body{display:flex;align-items:center;justify-content:center}
      #wrap{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;perspective:1500px;perspective-origin:50% 40%}
      #stage{max-width:100vw;max-height:100dvh;border-radius:${touch ? '0' : '6px'}}
      ${touch && isGameplay ? '#cap{display:none!important}' : ''}
      #sfz-rotate{position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at 50% 35%,rgba(55,100,255,.18),transparent 60%),#04061a;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#e6e0ff;padding:24px;box-sizing:border-box;overflow:hidden;font-family:"Segoe UI",system-ui,sans-serif}
      #sfz-rotate.show{display:flex!important}
      @media (orientation:portrait) and (max-width:900px) and (pointer:coarse){
        html:not(.sfz-orient-done) #sfz-rotate{display:flex!important}
      }
      .sfz-phone{width:56px;height:90px;border:3px solid #37e7ff;border-radius:12px;position:relative;margin-bottom:20px;box-shadow:0 0 24px rgba(55,231,255,.5);animation:sfzRot 1.8s ease-in-out infinite}
      .sfz-phone:after{content:'';position:absolute;bottom:7px;left:50%;transform:translateX(-50%);width:12px;height:3px;background:#37e7ff;border-radius:2px}
      @keyframes sfzRot{0%,20%{transform:rotate(0deg)}60%,100%{transform:rotate(-90deg)}}
      .sfz-rot-btn{margin-top:18px;padding:12px 24px;border:2px solid #37e7ff;border-radius:8px;background:rgba(30,100,190,.48);color:#fff;font-size:14px;font-weight:800;letter-spacing:.12em;cursor:pointer;box-shadow:0 0 18px rgba(55,231,255,.3)}
    `;
    document.head.appendChild(style);

    let rotOv = null;
    if (!IN_SHELL) {
      rotOv = document.createElement('div');
      rotOv.id = 'sfz-rotate';
      rotOv.innerHTML = `
        <div class="sfz-phone"></div>
        <div style="font-size:21px;font-weight:900;letter-spacing:.16em;color:#fff;margin-bottom:8px;text-shadow:0 0 14px #37e7ff">ROTATE YOUR DEVICE</div>
        <div style="font-size:13px;color:#b8c8ff;max-width:300px;line-height:1.5;letter-spacing:.06em">SAVE FILE ZERO IS BEST PLAYED IN LANDSCAPE.</div>
        <button class="sfz-rot-btn" id="sfz-rot-fs">⛶ FULLSCREEN &amp; ROTATE</button>
      `;
      document.body.appendChild(rotOv);
      document.getElementById('sfz-rot-fs').onclick = () => {
        const doneSetup = () => {
          const { w, h } = getViewportSize();
          if (w >= h) {
            markOrientDone();
            rotOv.classList.remove('show');
            if (pauseCb) pauseCb(false);
            updateLayout();
          }
        };
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!isFullscreen() && req) {
          try {
            const p = req.call(el, { navigationUI: 'hide' });
            if (p && typeof p.then === 'function') {
              p.then(() => { tryLockLandscape(); setTimeout(doneSetup, 150); }).catch(() => { tryLockLandscape(); doneSetup(); });
            } else { tryLockLandscape(); doneSetup(); }
          } catch (e) { tryLockLandscape(); doneSetup(); }
        } else {
          tryLockLandscape();
          doneSetup();
        }
      };
    }

    if (IN_SHELL) {
      document.addEventListener('click', e => {
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (a && a.getAttribute('href').includes('index.html')) {
          e.preventDefault();
          try { window.parent.postMessage({ type: 'sfz-hub' }, '*'); } catch (_) {}
        }
      });
    }

    function updateLayout() {
      const { w, h } = getViewportSize();
      const rawPortrait = (touch || w <= 900) && h > w;
      if (!rawPortrait) markOrientDone();
      const showPrompt = !IN_SHELL && rawPortrait && !isOrientDone();
      if (rotOv) rotOv.classList.toggle('show', showPrompt);
      if (pauseCb) pauseCb(showPrompt);

      const stage = document.getElementById('stage');
      if (stage) {
        if (!isGameplay && (touch || w <= 960)) {
          stage.style.width = Math.floor(w) + 'px';
          stage.style.height = Math.floor(h) + 'px';
          stage.style.aspectRatio = 'auto';
        } else {
          const capEl = document.getElementById('cap');
          const capH = (!touch && capEl && getComputedStyle(capEl).display !== 'none') ? 30 : 0;
          const availW = Math.max(100, w - (touch ? 0 : 20));
          const availH = Math.max(100, h - capH - (touch ? 0 : 12));
          const targetW = Math.min(availW, availH * (16 / 9));
          const targetH = targetW * (9 / 16);
          stage.style.width = Math.floor(targetW) + 'px';
          stage.style.height = Math.floor(targetH) + 'px';
          stage.style.aspectRatio = '16 / 9';
        }
      }
    }

    window.addEventListener('resize', updateLayout);
    window.addEventListener('orientationchange', () => setTimeout(updateLayout, 120));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', updateLayout);
    document.addEventListener('fullscreenchange', updateLayout);
    document.addEventListener('webkitfullscreenchange', updateLayout);
    if (window.screen && screen.orientation && screen.orientation.addEventListener) {
      screen.orientation.addEventListener('change', updateLayout);
    }
    updateLayout();

    viewportController = {
      updateLayout,
      setPauseCb: (cb) => { pauseCb = cb; },
      isPortrait: () => (touch || getViewportSize().w <= 900) && getViewportSize().h > getViewportSize().w
    };
    return viewportController;
  }

  // ---------- LEVEL UI: ANALOG JOYSTICK, JUMP/INTERACT, PAUSE, RESTART, FULLSCREEN ----------
  function installLevelUI(opts) {
    const levelNum = opts.levelNum;
    const onRestart = opts.onRestart;
    let manualPaused = false;
    let orientPaused = false;
    const isPaused = () => manualPaused || orientPaused;

    const style = document.createElement('style');
    style.textContent = `
      #sfz-top-bar{position:fixed;top:max(8px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:35;display:flex;gap:7px;align-items:center}
      .sfz-icon-btn{width:38px;height:38px;border-radius:9px;border:1.5px solid rgba(110,160,255,.55);background:rgba(8,14,42,.78);color:#bfe9ff;font-size:16px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px);transition:.15s;touch-action:manipulation}
      .sfz-icon-btn:hover,.sfz-icon-btn:active{border-color:#37e7ff;color:#fff;background:rgba(30,80,170,.68);box-shadow:0 0 14px rgba(55,231,255,.45)}
      #sfz-touch{position:fixed;inset:0;pointer-events:none;z-index:30;display:none;justify-content:space-between;align-items:flex-end;padding:12px max(18px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left))}
      #sfz-touch.show{display:flex}
      .sfz-joy{position:relative;width:116px;height:116px;border-radius:50%;border:2px solid rgba(55,231,255,.5);background:radial-gradient(circle,rgba(20,40,95,.35) 0%,rgba(8,14,42,.68) 100%);box-shadow:0 0 22px rgba(55,231,255,.22),inset 0 0 16px rgba(55,231,255,.16);pointer-events:auto;touch-action:none}
      .sfz-joy:before,.sfz-joy:after{content:'';position:absolute;top:50%;transform:translateY(-50%);font-size:12px;color:rgba(140,225,255,.45);font-weight:800;pointer-events:none}
      .sfz-joy:before{content:'◀';left:10px}.sfz-joy:after{content:'▶';right:10px}
      .sfz-knob{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;border:2px solid #7fd8ff;background:radial-gradient(circle at 35% 35%,rgba(130,235,255,.9),rgba(30,110,210,.75));box-shadow:0 0 16px rgba(55,231,255,.65);transition:transform .08s ease-out;pointer-events:none}
      .sfz-joy.drag .sfz-knob{transition:none;box-shadow:0 0 24px rgba(55,231,255,.95)}
      .sfz-act-pad{display:flex;gap:14px;pointer-events:auto;align-items:flex-end}
      .sfz-cbtn{border-radius:50%;border:2px solid rgba(80,210,255,.65);background:radial-gradient(circle at 35% 30%,rgba(35,80,175,.68),rgba(8,14,44,.75));color:#e6f8ff;font-weight:800;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;box-shadow:0 4px 18px rgba(0,0,0,.45),0 0 16px rgba(55,231,255,.22);transition:transform .08s}
      .sfz-cbtn.jump{width:72px;height:72px;font-size:24px}
      .sfz-cbtn.inter{width:54px;height:54px;font-size:16px;border-color:rgba(170,125,255,.75);box-shadow:0 4px 18px rgba(0,0,0,.45),0 0 14px rgba(170,125,255,.25)}
      .sfz-cbtn.act{background:rgba(55,210,255,.55);border-color:#fff;transform:scale(.92)}
      #sfz-mob-hint{position:fixed;bottom:max(6px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:28;font-size:10.5px;letter-spacing:.08em;color:rgba(190,225,255,.78);background:rgba(6,10,32,.65);padding:3px 10px;border-radius:10px;pointer-events:none;display:none;white-space:nowrap}
      #sfz-touch.show ~ #sfz-mob-hint{display:block}
      #sfz-pause{position:absolute;inset:0;z-index:40;background:rgba(4,6,24,.9);display:none;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center}
      #sfz-pause.open{display:flex}
      #sfz-pause h2{font-size:26px;letter-spacing:.22em;margin:0 0 12px;text-shadow:0 0 18px #37e7ff}
      .sfz-pbtns{display:flex;flex-direction:column;gap:8px;width:220px}
      .sfz-pbtn{padding:10px 16px;border:1.5px solid #4fd2ff;border-radius:8px;background:rgba(22,42,102,.55);color:#fff;font-size:13px;font-weight:700;letter-spacing:.14em;cursor:pointer;text-decoration:none;text-align:center}
      .sfz-pbtn:hover{background:rgba(45,105,205,.7);box-shadow:0 0 16px rgba(55,231,255,.35)}
    `;
    document.head.appendChild(style);

    const stage = document.getElementById('stage') || document.body;

    const topBar = document.createElement('div');
    topBar.id = 'sfz-top-bar';
    topBar.innerHTML = `<button class="sfz-icon-btn" id="sfz-btn-fs" title="Fullscreen">⛶</button><button class="sfz-icon-btn" id="sfz-btn-rst" title="Restart Level (R)">↺</button><button class="sfz-icon-btn" id="sfz-btn-pause" title="Pause (Esc / P)">⏸</button>`;
    document.body.appendChild(topBar);

    const pauseOv = document.createElement('div');
    pauseOv.id = 'sfz-pause';
    const s = loadSave();
    pauseOv.innerHTML = `
      <h2>PAUSED</h2>
      <div style="font-size:12px;letter-spacing:.14em;color:#8fe8ff;margin-bottom:14px">LEVEL ${levelNum} · TARGET TIME ${LEVEL_TARGETS[levelNum] || 60}s</div>
      <div class="sfz-pbtns">
        <button class="sfz-pbtn" id="sfz-p-resume">▶ RESUME</button>
        <button class="sfz-pbtn" id="sfz-p-restart">↺ RESTART LEVEL</button>
        <button class="sfz-pbtn" id="sfz-p-snd">SOUND: ${s.settings.sound ? 'ON' : 'OFF'}</button>
        <a class="sfz-pbtn" href="../index.html#levels">LEVEL SELECT</a>
      </div>
    `;
    stage.appendChild(pauseOv);

    function syncPauseState() {
      pauseOv.classList.toggle('open', manualPaused);
      if (isPaused()) poki.gameplayStop(); else poki.gameplayStart();
    }

    function setPaused(val) {
      manualPaused = !!val;
      syncPauseState();
    }

    document.getElementById('sfz-btn-fs').onclick = toggleFullscreen;
    document.getElementById('sfz-btn-pause').onclick = () => setPaused(!manualPaused);
    document.getElementById('sfz-p-resume').onclick = () => setPaused(false);
    document.getElementById('sfz-btn-rst').onclick = () => { if (!isPaused() && onRestart) onRestart(); };
    document.getElementById('sfz-p-restart').onclick = () => { setPaused(false); if (onRestart) onRestart(); };
    document.getElementById('sfz-p-snd').onclick = function () {
      const sv = loadSave();
      sv.settings.sound = !sv.settings.sound;
      persistSave();
      this.textContent = 'SOUND: ' + (sv.settings.sound ? 'ON' : 'OFF');
    };

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        const doneEl = document.getElementById('done');
        if (doneEl && doneEl.style.display === 'flex') return;
        setPaused(!manualPaused);
      }
    });

    // Virtual Analog Joystick + Circular Jump & Interact Buttons
    const touchRoot = document.createElement('div');
    touchRoot.id = 'sfz-touch';
    if (isTouchDevice()) touchRoot.classList.add('show');
    touchRoot.innerHTML = `
      <div class="sfz-joy" id="sfz-joy"><div class="sfz-knob" id="sfz-knob"></div></div>
      <div class="sfz-act-pad">
        <div class="sfz-cbtn inter" id="sfz-btn-e" data-k="e">E</div>
        <div class="sfz-cbtn jump" id="sfz-btn-j" data-k=" ">▲</div>
      </div>
    `;
    document.body.appendChild(touchRoot);

    const mobHint = document.createElement('div');
    mobHint.id = 'sfz-mob-hint';
    mobHint.textContent = 'Move: Joystick · Jump: ▲ · Interact: E';
    document.body.appendChild(mobHint);

    window.addEventListener('touchstart', () => touchRoot.classList.add('show'), { once: true, passive: true });

    // Analog Joystick Logic
    const joy = document.getElementById('sfz-joy');
    const knob = document.getElementById('sfz-knob');
    let joyPointer = null;
    let joyDir = 0; // -1, 0, +1
    const MAX_R = 34;
    const DEAD = 0.18;

    function updateJoystick(clientX, clientY) {
      const rect = joy.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_R && dist > 0) {
        dx = (dx / dist) * MAX_R;
        dy = (dy / dist) * MAX_R;
      }
      knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

      const normX = dx / MAX_R;
      const newDir = normX < -DEAD ? -1 : (normX > DEAD ? 1 : 0);
      if (newDir !== joyDir) {
        if (joyDir === -1) setHoldInput('a', false);
        if (joyDir === 1) setHoldInput('d', false);
        joyDir = newDir;
        if (joyDir === -1) setHoldInput('a', true);
        if (joyDir === 1) setHoldInput('d', true);
      }
    }

    function resetJoystick() {
      joyPointer = null;
      joy.classList.remove('drag');
      knob.style.transform = 'translate3d(0,0,0)';
      if (joyDir === -1) setHoldInput('a', false);
      if (joyDir === 1) setHoldInput('d', false);
      joyDir = 0;
    }

    joy.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (joyPointer !== null) return;
      joyPointer = e.pointerId;
      joy.classList.add('drag');
      try { joy.setPointerCapture(e.pointerId); } catch (_) {}
      updateJoystick(e.clientX, e.clientY);
    }, { passive: false });

    joy.addEventListener('pointermove', e => {
      if (e.pointerId !== joyPointer) return;
      e.preventDefault();
      updateJoystick(e.clientX, e.clientY);
    }, { passive: false });

    const endJoy = e => {
      if (e.pointerId !== joyPointer) return;
      e.preventDefault();
      resetJoystick();
    };
    joy.addEventListener('pointerup', endJoy, { passive: false });
    joy.addEventListener('pointercancel', endJoy, { passive: false });
    joy.addEventListener('lostpointercapture', endJoy, { passive: false });

    // Jump & Interact Circular Buttons (independent multi-touch)
    touchRoot.querySelectorAll('.sfz-cbtn').forEach(btn => {
      const k = btn.dataset.k;
      const ptrs = new Set();
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        ptrs.add(e.pointerId);
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        btn.classList.add('act');
        triggerPressInput(k);
      }, { passive: false });
      const rel = e => {
        e.preventDefault();
        ptrs.delete(e.pointerId);
        if (ptrs.size === 0) {
          btn.classList.remove('act');
          releasePressInput(k);
        }
      };
      btn.addEventListener('pointerup', rel, { passive: false });
      btn.addEventListener('pointercancel', rel, { passive: false });
      btn.addEventListener('lostpointercapture', rel, { passive: false });
    });

    window.addEventListener('blur', () => {
      resetJoystick();
      ['a', 'd', 'e', ' '].forEach(k => releasePressInput(k));
      touchRoot.querySelectorAll('.sfz-cbtn.act').forEach(b => b.classList.remove('act'));
    });

    installResponsiveViewport({
      isGameplay: true,
      onOrientationPause: (isPort) => {
        if (orientPaused !== isPort) {
          orientPaused = isPort;
          if (isPort) resetJoystick();
          syncPauseState();
        }
      }
    });

    return { isPaused, setPaused, resetJoystick };
  }

  window.SFZ = {
    LEVEL_TARGETS,
    FRAGMENTS,
    ACHIEVEMENTS,
    loadSave,
    persistSave,
    resetProgress,
    evaluateAchievements,
    poki,
    showAchievementToast,
    showStorageBannerIfNeeded,
    bindInput,
    isTouchDevice,
    isFullscreen,
    toggleFullscreen,
    installResponsiveViewport,
    installLevelUI
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showStorageBannerIfNeeded);
  } else {
    showStorageBannerIfNeeded();
  }
})();
