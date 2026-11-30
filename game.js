(() => {
  'use strict';

  // =========================================================================
  // CANVAS & DOM REFERENCES
  // =========================================================================
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimapCanvas');
  const miniCtx = miniCanvas.getContext('2d');
  const compassCanvas = document.getElementById('compassCanvas');
  const compassCtx = compassCanvas.getContext('2d');
  const cutsceneCanvas = document.getElementById('cutsceneCanvas');
  const csCtx = cutsceneCanvas ? cutsceneCanvas.getContext('2d') : null;

  // Offscreen fast perspective floor & river buffer
  const FLOOR_W = 320;
  const FLOOR_H = 180;
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = FLOOR_W;
  floorCanvas.height = FLOOR_H;
  const floorCtx = floorCanvas.getContext('2d');
  const floorImg = floorCtx.createImageData(FLOOR_W, FLOOR_H);
  const floorData = floorImg.data;

  const ui = {
    hud: document.getElementById('hud'),
    crosshair: document.getElementById('crosshair'),
    hitmarker: document.getElementById('hitmarker'),
    damageFlash: document.getElementById('damage-flash'),
    waterOverlay: document.getElementById('water-overlay'),
    grassOverlay: document.getElementById('grass-overlay'),
    pointerHint: document.getElementById('pointer-hint'),
    feedLog: document.getElementById('feed-log'),
    titleScreen: document.getElementById('title-screen'),
    cardsModal: document.getElementById('cards-modal'),
    cardsGrid: document.getElementById('cards-grid'),
    cardsCount: document.getElementById('cards-count'),
    activeWeaponCard: document.getElementById('active-weapon-card'),
    activeWeaponCardWrap: document.getElementById('active-weapon-card-wrap'),
    shopModal: document.getElementById('shop-modal'),
    pauseModal: document.getElementById('pause-modal'),
    endModal: document.getElementById('end-modal'),
    cutsceneOverlay: document.getElementById('cutscene-overlay'),
    csBadge: document.getElementById('cs-badge'),
    csLocation: document.getElementById('cs-location'),
    csTitle: document.getElementById('cs-title'),
    csText: document.getElementById('cs-text'),
    csDots: document.getElementById('cs-dots'),
    btnSkipCs: document.getElementById('btn-skip-cs'),
    btnNextCs: document.getElementById('btn-next-cs'),
    routeStory: document.getElementById('route-story'),
    routeBeijing: document.getElementById('route-beijing'),
    routeYalu: document.getElementById('route-yalu'),
    routeTumen: document.getElementById('route-tumen'),
    routeDmz: document.getElementById('route-dmz'),
    routeVillage: document.getElementById('route-village'),
    zoneBadge: document.getElementById('zone-badge'),
    zoneName: document.getElementById('zone-name'),
    dateBadge: document.getElementById('date-badge'),
    clockBadge: document.getElementById('clock-badge'),
    wantedBar: document.getElementById('wanted-bar'),
    wantedStars: document.querySelectorAll('#wanted-stars .w-star'),
    hpBar: document.getElementById('hp-bar'),
    hpText: document.getElementById('hp-text'),
    staBar: document.getElementById('sta-bar'),
    staText: document.getElementById('sta-text'),
    supplyPill: document.getElementById('supply-pill'),
    supplyVal: document.getElementById('supply-val'),
    moneyVal: document.getElementById('money-val'),
    medkitVal: document.getElementById('medkit-val'),
    lightPill: document.getElementById('light-pill'),
    lightText: document.getElementById('light-text'),
    stealthPill: document.getElementById('stealth-pill'),
    stealthText: document.getElementById('stealth-text'),
    objectiveText: document.getElementById('objective-text'),
    hideProgressBox: document.getElementById('hide-progress-box'),
    hideStatusText: document.getElementById('hide-status-text'),
    hidePct: document.getElementById('hide-pct'),
    hideBar: document.getElementById('hide-bar'),
    nohitBanner: document.getElementById('nohit-banner'),
    nohitText: document.getElementById('nohit-text'),
    alarmBanner: document.getElementById('alarm-banner'),
    alarmTimer: document.getElementById('alarm-timer'),
    distText: document.getElementById('dist-text'),
    allyCount: document.getElementById('ally-count'),
    allyList: document.getElementById('ally-list'),
    interactPrompt: document.getElementById('interact-prompt'),
    interactLabel: document.getElementById('interact-label'),
    slotFists: document.getElementById('slot-fists'),
    weaponSlots: Array.from(document.querySelectorAll('.weapon-slot')),
    ammoEls: [
      null,
      document.getElementById('ammo-1'), document.getElementById('ammo-2'),
      document.getElementById('ammo-3'), document.getElementById('ammo-4'),
      document.getElementById('ammo-5'), document.getElementById('ammo-6'),
      document.getElementById('ammo-7'), document.getElementById('ammo-8'),
      document.getElementById('ammo-9'), document.getElementById('ammo-10'),
      document.getElementById('ammo-11'),
    ],
    zoneBanner: document.getElementById('zone-banner'),
    zbSub: document.getElementById('zb-sub'),
    zbTitle: document.getElementById('zb-title'),
    zbDesc: document.getElementById('zb-desc'),
    shopMoney: document.getElementById('shop-money'),
    shopItems: document.getElementById('shop-items'),
    endBadge: document.getElementById('end-badge'),
    endTitle: document.getElementById('end-title'),
    endSubtitle: document.getElementById('end-subtitle'),
    summaryGrid: document.getElementById('summary-grid'),
    btnStart: document.getElementById('btn-start'),
    btnCards: document.getElementById('btn-cards'),
    btnCloseCards: document.getElementById('btn-close-cards'),
    btnShop: document.getElementById('btn-shop'),
    btnCloseShop: document.getElementById('btn-close-shop'),
    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartPause: document.getElementById('btn-restart-pause'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnSwitchRiver: document.getElementById('btn-switch-river'),
  };

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // =========================================================================
  // PROCEDURAL WEB AUDIO ENGINE
  // =========================================================================
  const SFX = {
    ctx: null,
    muted: false,
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(freq, type, duration, vol = 0.12, slideTo = null, delay = 0) {
      const c = this.ensure();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration);
    },
    noise(duration, vol = 0.12, filterFreq = 1200) {
      const c = this.ensure();
      if (!c) return;
      const bufSize = Math.floor(c.sampleRate * duration);
      const buf = c.createBuffer(1, bufSize, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start();
    },
    step() { this.noise(0.04, 0.045, 550); },
    woodStep() { this.tone(160, 'triangle', 0.04, 0.06, 90); },
    rustle() { this.noise(0.11, 0.065, 2200); },
    splash() { this.noise(0.14, 0.085, 650); this.tone(180, 'sine', 0.1, 0.04, 90); },
    mine() { this.noise(0.45, 0.3, 280); this.tone(110, 'sawtooth', 0.4, 0.2, 30); },
    whiz() { this.tone(1200, 'sine', 0.14, 0.06, 360); },
    knife() { this.noise(0.09, 0.14, 2400); this.tone(540, 'triangle', 0.08, 0.09, 170); },
    punch() { this.noise(0.07, 0.16, 480); this.tone(170, 'triangle', 0.08, 0.14, 62); },
    makarov() { this.noise(0.08, 0.17, 1300); this.tone(280, 'sawtooth', 0.07, 0.12, 85); },
    silenced() { this.noise(0.05, 0.10, 2100); this.tone(440, 'sine', 0.06, 0.08, 120); },
    deagle() { this.noise(0.16, 0.28, 720); this.tone(150, 'sawtooth', 0.15, 0.2, 42); },
    smg() { this.noise(0.06, 0.16, 1450); this.tone(240, 'square', 0.05, 0.09, 95); },
    uzi() { this.noise(0.045, 0.14, 1850); this.tone(310, 'square', 0.04, 0.08, 120); },
    rifle() { this.noise(0.11, 0.22, 920); this.tone(175, 'sawtooth', 0.09, 0.14, 55); },
    lmg() { this.noise(0.12, 0.25, 760); this.tone(145, 'sawtooth', 0.1, 0.16, 48); },
    shotgun() { this.noise(0.22, 0.30, 520); this.tone(110, 'sawtooth', 0.18, 0.2, 38); this.tone(420, 'square', 0.06, 0.05, 220, 0.26); this.tone(520, 'square', 0.06, 0.05, 340, 0.36); },
    sniper() { this.noise(0.18, 0.28, 1600); this.tone(220, 'sawtooth', 0.16, 0.18, 45); },
    crossbow() { this.tone(320, 'triangle', 0.09, 0.12, 115); this.noise(0.06, 0.09, 2600); },
    shellClink() { this.tone(rand(2600, 3400), 'sine', 0.045, 0.035, 1900, 0.22); },
    magOut() {
      this.tone(420, 'square', 0.04, 0.07, 210, 0);
      this.noise(0.08, 0.09, 1400);
      this.tone(190, 'triangle', 0.07, 0.08, 110, 0.05);
    },
    magIn() {
      this.noise(0.06, 0.11, 950);
      this.tone(240, 'triangle', 0.06, 0.11, 460, 0);
      this.tone(680, 'square', 0.045, 0.08, 380, 0.055);
    },
    boltRack() {
      this.noise(0.06, 0.10, 2100);
      this.tone(360, 'square', 0.05, 0.07, 540, 0);
      this.tone(580, 'square', 0.055, 0.09, 260, 0.11);
      this.noise(0.05, 0.09, 1750);
    },
    shellLoad() {
      this.noise(0.045, 0.08, 1200);
      this.tone(310, 'triangle', 0.05, 0.09, 560, 0.02);
      this.tone(720, 'square', 0.03, 0.06, 480, 0.06);
    },
    bowCrank() {
      this.tone(210, 'sawtooth', 0.14, 0.06, 390, 0);
      this.tone(460, 'square', 0.035, 0.07, 620, 0.14);
      this.tone(680, 'square', 0.04, 0.07, 520, 0.24);
    },
    dryFire() { this.tone(1150, 'square', 0.022, 0.07, 740, 0); },
    smoke() { this.noise(0.55, 0.16, 680); },
    click() { this.tone(950, 'square', 0.03, 0.05, 600); },
    cash() { this.tone(880, 'sine', 0.09, 0.11, null, 0); this.tone(1320, 'sine', 0.14, 0.12, null, 0.06); },
    weaponGet() {
      this.tone(330, 'triangle', 0.08, 0.12, null, 0);
      this.tone(494, 'triangle', 0.09, 0.12, null, 0.06);
      this.tone(659, 'triangle', 0.12, 0.13, null, 0.12);
      this.tone(988, 'triangle', 0.18, 0.14, null, 0.18);
    },
    pickup() {
      this.tone(440, 'triangle', 0.08, 0.1, null, 0);
      this.tone(660, 'triangle', 0.09, 0.1, null, 0.06);
      this.tone(880, 'triangle', 0.14, 0.1, null, 0.12);
    },
    ally() {
      this.tone(523, 'triangle', 0.12, 0.12, null, 0);
      this.tone(659, 'triangle', 0.12, 0.12, null, 0.09);
      this.tone(784, 'triangle', 0.22, 0.14, null, 0.18);
    },
    bribe() { this.tone(620, 'sine', 0.08, 0.1, 780, 0); this.tone(920, 'sine', 0.14, 0.1, 1120, 0.08); },
    hit() { this.tone(150, 'square', 0.08, 0.13, 55); },
    hurt() { this.noise(0.14, 0.22, 420); this.tone(110, 'sawtooth', 0.16, 0.15, 48); },
    heal() { this.tone(520, 'sine', 0.14, 0.1, 780, 0); this.tone(780, 'sine', 0.2, 0.1, 1040, 0.1); },
    siren() {
      this.tone(380, 'sawtooth', 0.55, 0.11, 690, 0);
      this.tone(690, 'sawtooth', 0.55, 0.11, 360, 0.55);
    },
    alarm() { this.tone(660, 'sawtooth', 0.2, 0.09, 440, 0); this.tone(440, 'sawtooth', 0.2, 0.09, 660, 0.22); },
    whistle() { this.tone(2200, 'sine', 0.14, 0.10, 2650, 0); this.tone(2550, 'sine', 0.18, 0.10, 1950, 0.14); },
    bark() { this.noise(0.09, 0.15, 650); this.tone(260, 'sawtooth', 0.1, 0.12, 130); },
    disarm() { this.tone(720, 'sine', 0.07, 0.09, 980, 0); this.tone(1120, 'sine', 0.09, 0.09, 1400, 0.07); },
    chestOpen() {
      this.tone(240, 'triangle', 0.12, 0.11, 340, 0);
      this.tone(587, 'sine', 0.12, 0.11, null, 0.08);
      this.tone(880, 'sine', 0.14, 0.12, null, 0.16);
      this.tone(1174, 'triangle', 0.22, 0.12, null, 0.24);
    },
    thud() { this.noise(0.11, 0.14, 240); this.tone(85, 'sine', 0.12, 0.12, 36); },
    gate() { this.tone(175, 'sawtooth', 0.25, 0.12, 330, 0); this.tone(360, 'triangle', 0.25, 0.12, 540, 0.15); },
    victory() { [523, 659, 784, 1046].forEach((n, i) => this.tone(n, 'triangle', 0.28, 0.14, null, i * 0.12)); },
    gameover() { [330, 293, 246, 196].forEach((n, i) => this.tone(n, 'sawtooth', 0.26, 0.1, null, i * 0.14)); },
    dramaticHit() {
      this.noise(0.28, 0.34, 480);
      this.tone(140, 'sawtooth', 0.35, 0.24, 34, 0);
      this.tone(72, 'sine', 0.45, 0.22, 32, 0.18);
    },
    sirenFlash() {
      this.tone(740, 'sawtooth', 0.24, 0.11, 1040, 0);
      this.tone(1040, 'sawtooth', 0.24, 0.11, 740, 0.25);
      this.tone(740, 'sawtooth', 0.24, 0.11, 1040, 0.50);
    },
    trainHorn() {
      this.tone(185, 'sawtooth', 0.95, 0.13, 178, 0);
      this.tone(233, 'sawtooth', 0.95, 0.11, 224, 0);
      this.tone(277, 'triangle', 0.85, 0.09, 268, 0.04);
      this.noise(0.65, 0.08, 700);
    },
    jetEngine() {
      this.noise(1.15, 0.16, 620);
      this.tone(110, 'sawtooth', 1.0, 0.10, 320, 0);
      this.tone(220, 'triangle', 0.95, 0.08, 520, 0.1);
    },
    wind() {
      this.noise(0.85, 0.10, 420);
    },
  };

  // =========================================================================
  // MATH & COLOR HELPERS
  // =========================================================================
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  const rand = (a, b) => a + Math.random() * (b - a);
  const normAngle = (a) => {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  };
  function lerpRGB(c1, c2, t) {
    return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
  }

  // =========================================================================
  // PROCEDURAL 3D TEXTURES & BILLBOARD SPRITES
  // =========================================================================
  const TEX_SIZE = 64;
  const WALL_TEX = {};
  const SPRITES = {};

  // =========================================================================
  // 360° REAL PHOTOGRAPHIC ALPINE MOUNTAIN SKYBOX FOR YALU & TUMEN RIVERS!
  // Seamlessly stitches all 4 snowy mountain photos into a 360° panoramic wrap.
  // =========================================================================
  const RIVER_SKYBOX = document.createElement('canvas');
  RIVER_SKYBOX.width = 2400;
  RIVER_SKYBOX.height = 540;
  let riverSkyboxReady = false;

  function loadRiverSkybox() {
    const sources = [
      { src: 'assets/river_bg_1.jpg', cropBottom: 0.82 }, // Mount Paektu snow caldera (clean crop)
      { src: 'assets/river_bg_2.png', cropBottom: 0.90 }, // Jagged icy peaks over dark water
      { src: 'assets/river_bg_3.png', cropBottom: 0.94 }, // Glacial white alpine summits
      { src: 'assets/river_bg_4.png', cropBottom: 0.94 }, // Sunlit snow-covered ridge
    ];
    const imgs = new Array(sources.length).fill(null);
    let done = 0;

    const rebuildPanorama = () => {
      const valid = imgs.map((img, i) => img ? { img, crop: sources[i].cropBottom } : null).filter(Boolean);
      if (valid.length === 0) return;
      const pW = RIVER_SKYBOX.width, pH = RIVER_SKYBOX.height;
      const g = RIVER_SKYBOX.getContext('2d');
      g.clearRect(0, 0, pW, pH);
      const count = valid.length;
      const step = pW / count;
      const overlap = 90;
      const tileW = Math.ceil(step + overlap);

      const tile = document.createElement('canvas');
      tile.width = tileW; tile.height = pH;
      const tg = tile.getContext('2d');

      // Base solid pass so there are never translucent gaps
      for (let i = 0; i < count; i++) {
        const { img, crop } = valid[i];
        const sw = img.naturalWidth || img.width;
        const sh = Math.floor((img.naturalHeight || img.height) * crop);
        g.drawImage(img, 0, 0, sw, sh, Math.floor(i * step), 0, Math.ceil(step) + 2, pH);
      }

      // Soft-feathered overlapping crossfade pass across every seam (including 360° wrap!)
      for (let i = 0; i < count; i++) {
        const { img, crop } = valid[i];
        const sw = img.naturalWidth || img.width;
        const sh = Math.floor((img.naturalHeight || img.height) * crop);
        tg.globalCompositeOperation = 'source-over';
        tg.clearRect(0, 0, tileW, pH);
        tg.drawImage(img, 0, 0, sw, sh, 0, 0, tileW, pH);
        tg.globalCompositeOperation = 'destination-in';
        const fade = tg.createLinearGradient(0, 0, tileW, 0);
        const fFrac = clamp(overlap / tileW, 0.05, 0.25);
        fade.addColorStop(0, 'rgba(0,0,0,0)');
        fade.addColorStop(fFrac, 'rgba(0,0,0,1)');
        fade.addColorStop(1 - fFrac, 'rgba(0,0,0,1)');
        fade.addColorStop(1, 'rgba(0,0,0,0)');
        tg.fillStyle = fade;
        tg.fillRect(0, 0, tileW, pH);

        const drawX = Math.floor(i * step - overlap * 0.5);
        g.drawImage(tile, drawX, 0);
        if (drawX < 0) g.drawImage(tile, drawX + pW, 0);
        if (drawX + tileW > pW) g.drawImage(tile, drawX - pW, 0);
      }

      // Feather top 14% smoothly into sky gradient so upward vertical freelook is seamless!
      g.globalCompositeOperation = 'destination-in';
      const vFade = g.createLinearGradient(0, 0, 0, pH);
      vFade.addColorStop(0, 'rgba(0,0,0,0)');
      vFade.addColorStop(0.15, 'rgba(0,0,0,1)');
      vFade.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = vFade;
      g.fillRect(0, 0, pW, pH);
      g.globalCompositeOperation = 'source-over';
      riverSkyboxReady = true;
    };

    sources.forEach((item, idx) => {
      const img = new Image();
      img.onload = () => { imgs[idx] = img; done++; rebuildPanorama(); };
      img.onerror = () => { done++; };
      img.src = item.src;
    });
  }
  loadRiverSkybox();

  function makeCanvas(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    drawFn(g, w, h);
    return c;
  }

  function addSurfaceGrain(g, w, h, strength = 14) {
    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const n = (Math.random() - 0.5) * strength;
      d[i] = clamp(d[i] + n, 0, 255);
      d[i + 1] = clamp(d[i + 1] + n, 0, 255);
      d[i + 2] = clamp(d[i + 2] + n, 0, 255);
    }
    g.putImageData(img, 0, 0);
  }

  function buildTextures() {
    // 1_day: Sunlit Enterable Village House Wall (plaster, dark timber beams, glass window)
    WALL_TEX['1_day'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#ccc3b2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#6e543d';
      g.fillRect(0, 0, w, 9);
      g.fillRect(0, 56, w, 8);
      g.fillRect(0, 0, 5, h);
      g.fillRect(w - 5, 0, 5, h);
      g.fillStyle = '#384b61';
      g.fillRect(0, 0, w, 6);
      g.fillStyle = 'rgba(110, 95, 78, 0.16)';
      for (let y = 14; y < 52; y += 10) g.fillRect(6, y, w - 12, 2);
      g.fillStyle = '#4a392a';
      g.fillRect(19, 18, 26, 22);
      g.fillStyle = '#7395b3';
      g.fillRect(22, 21, 9, 8); g.fillRect(33, 21, 9, 8);
      g.fillRect(22, 31, 9, 6); g.fillRect(33, 31, 9, 6);
    });

    // 1_night: Nighttime House Wall (warm glowing windows)
    WALL_TEX['1_night'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#364354';
      g.fillRect(0, 0, w, h);
      for (let y = 8; y < h; y += 8) {
        g.fillStyle = y % 16 === 0 ? '#2b3646' : '#3d4c61';
        g.fillRect(0, y, w, 7);
        g.fillStyle = '#1f2835';
        g.fillRect(0, y + 7, w, 1);
      }
      g.fillStyle = '#dce8f5'; g.fillRect(0, 0, w, 6);
      g.fillStyle = '#1c2430'; g.fillRect(19, 18, 26, 22);
      g.fillStyle = '#f5be58';
      g.fillRect(22, 21, 9, 8); g.fillRect(33, 21, 9, 8);
      g.fillRect(22, 31, 9, 6); g.fillRect(33, 31, 9, 6);
    });

    // 2: Camp 14 Electrified Perimeter Fence & Concrete Wall
    WALL_TEX[2] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#3b424c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#303640'; g.fillRect(0, 0, w, 30);
      g.fillStyle = '#474f5c'; g.fillRect(1, 1, 30, 28); g.fillRect(33, 33, 30, 28);
      g.strokeStyle = '#1f242c'; g.lineWidth = 2;
      g.strokeRect(0, 0, 32, 32); g.strokeRect(32, 32, 32, 32);
      // High-voltage horizontal electric fence wires + barbed crest
      g.fillStyle = '#181d24'; g.fillRect(0, 0, w, 14);
      g.strokeStyle = '#a8b6c7'; g.lineWidth = 1.4;
      g.beginPath();
      for (let x = 0; x < w; x += 8) { g.moveTo(x, 2); g.lineTo(x + 6, 8); g.moveTo(x + 6, 2); g.lineTo(x, 8); }
      g.moveTo(0, 12); g.lineTo(w, 12);
      g.moveTo(0, 22); g.lineTo(w, 22);
      g.stroke();
      // High-voltage yellow warning placard
      g.fillStyle = '#f5c542'; g.fillRect(22, 36, 20, 14);
      g.strokeStyle = '#14171c'; g.lineWidth = 1.5; g.strokeRect(22, 36, 20, 14);
      g.fillStyle = '#14171c'; g.font = '900 10px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('⚡', 32, 47);
    });

    // 3: River Cliff / Bridge Piling / Craggy Boulder
    WALL_TEX[3] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#3b454f'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 12) {
        g.fillStyle = y > 40 ? '#233845' : (y % 24 === 0 ? '#495461' : '#39424d');
        g.fillRect(0, y, w, 11);
        g.fillStyle = '#1f262e'; g.fillRect(0, y + 11, w, 1);
      }
      g.fillStyle = '#cfe0f0'; g.fillRect(0, 0, w, 5);
    });

    // 4: Locked Checkpoint / Trail Gate
    WALL_TEX[4] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#21181c'; g.fillRect(0, 0, w, h);
      for (let x = 4; x < w; x += 10) { g.fillStyle = '#6a7482'; g.fillRect(x, 0, 4, h); }
      g.fillStyle = '#661d27'; g.fillRect(0, 24, w, 16);
      g.strokeStyle = '#ff5263'; g.lineWidth = 2; g.strokeRect(2, 25, w - 4, 14);
      g.fillStyle = '#ff4d5a'; g.beginPath(); g.arc(w / 2, 32, 5, 0, Math.PI * 2); g.fill();
    });

    // 5: Freedom / Extraction Portal
    WALL_TEX[5] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#134730'); grad.addColorStop(0.5, '#258057'); grad.addColorStop(1, '#103624');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#5ef2a5'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
      g.strokeStyle = '#d4ffe8'; g.lineWidth = 4;
      for (let y = 18; y <= 46; y += 14) {
        g.beginPath(); g.moveTo(18, y + 6); g.lineTo(32, y - 4); g.lineTo(46, y + 6); g.stroke();
      }
    });

    // 7: Timber Cabin / Mountain Wood Wall (for Tumen Mountain Hamlet!)
    WALL_TEX['7_day'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#7c5536'; g.fillRect(0, 0, w, h);
      for (let y = 6; y < h; y += 8) {
        g.fillStyle = y % 16 === 0 ? '#6e4a2e' : '#8a603e';
        g.fillRect(0, y, w, 7);
        g.fillStyle = '#472e1b'; g.fillRect(0, y + 7, w, 1);
      }
      g.fillStyle = '#e6f0fa'; g.fillRect(0, 0, w, 6);
      g.fillStyle = '#382415'; g.fillRect(20, 20, 24, 20);
      g.fillStyle = '#85a9c7'; g.fillRect(23, 23, 18, 14);
    });
    WALL_TEX['7_night'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#3d2a1c'; g.fillRect(0, 0, w, h);
      for (let y = 6; y < h; y += 8) {
        g.fillStyle = y % 16 === 0 ? '#332216' : '#473121';
        g.fillRect(0, y, w, 7);
        g.fillStyle = '#21150d'; g.fillRect(0, y + 7, w, 1);
      }
      g.fillStyle = '#cadbef'; g.fillRect(0, 0, w, 6);
      g.fillStyle = '#24160c'; g.fillRect(20, 20, 24, 20);
      g.fillStyle = '#f5b849'; g.fillRect(23, 23, 18, 14);
    });

    // 8: Military Sandbagged Trench Revetment Wall with Timber Stakes & Razor Wire!
    WALL_TEX[8] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      // Muddy earthen trench base
      g.fillStyle = '#3b2e22'; g.fillRect(0, 0, w, h);
      // Stacked burlap sandbag rows
      for (let row = 0; row < 5; row++) {
        const y = 14 + row * 10;
        const off = (row % 2) * 10;
        for (let x = -10 + off; x < w; x += 21) {
          g.fillStyle = row % 2 === 0 ? '#786850' : '#6b5c46';
          g.fillRect(x, y, 19, 8.5);
          g.fillStyle = '#918065'; g.fillRect(x + 2, y + 1, 14, 2);
          g.strokeStyle = '#261e16'; g.lineWidth = 1.2; g.strokeRect(x, y, 19, 8.5);
        }
      }
      // Vertical timber revetment posts
      g.fillStyle = '#47311e';
      g.fillRect(6, 12, 5, h - 12);
      g.fillRect(w - 11, 12, 5, h - 12);
      // Coiled steel razor wire along top parapet
      g.strokeStyle = '#a8b8c9'; g.lineWidth = 1.4;
      for (let x = 4; x < w; x += 12) {
        g.beginPath(); g.arc(x + 4, 8, 6, 0, Math.PI * 2); g.stroke();
      }
      // Dark wet mud splash at bottom
      g.fillStyle = 'rgba(20, 14, 10, 0.55)'; g.fillRect(0, h - 10, w, 10);
    });

    // 9: Safe Shelter Wall
    WALL_TEX[9] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#3b4a5e'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#243242'; g.fillRect(8, 8, w - 16, h - 8);
      g.strokeStyle = '#4dd2ff'; g.lineWidth = 2; g.strokeRect(10, 10, w - 20, h - 14);
      g.fillStyle = '#7ee8ff'; g.font = '800 10px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('HIDE', w / 2, 28);
    });

    // CHINA / BEIJING AUTHENTIC ARCHITECTURAL WALL TEXTURES!
    // 10 (china_house): Grey Beijing Hutong Siheyuan Brick + Crimson Pillars + Red Silk Lanterns!
    WALL_TEX['china_house'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      // Grey hutong courtyard bricks
      g.fillStyle = '#6e7378'; g.fillRect(0, 0, w, h);
      for (let y = 14; y < h; y += 8) {
        const off = ((y / 8) % 2) * 8;
        for (let x = -8 + off; x < w; x += 16) {
          g.fillStyle = ((x + y) % 3 === 0) ? '#61666b' : '#787e85';
          g.fillRect(x, y, 15, 7);
          g.strokeStyle = '#3f4347'; g.lineWidth = 0.8; g.strokeRect(x, y, 15, 7);
        }
      }
      // Dark upturned slate-tile Chinese roof eaves along top
      g.fillStyle = '#232930'; g.fillRect(0, 0, w, 12);
      g.fillStyle = '#d4a238'; g.fillRect(0, 12, w, 2.5);
      // Crimson lacquered pillars on left & right edges
      g.fillStyle = '#9e1c22'; g.fillRect(0, 14, 7, h - 14); g.fillRect(w - 7, 14, 7, h - 14);
      // Warm glowing Chinese lattice window in center
      g.fillStyle = '#5e1418'; g.fillRect(18, 22, 28, 24);
      g.fillStyle = '#ffe394'; g.fillRect(21, 25, 22, 18);
      g.strokeStyle = '#6e161a'; g.lineWidth = 1.6;
      g.strokeRect(21, 25, 22, 18);
      g.beginPath(); g.moveTo(32, 25); g.lineTo(32, 43); g.moveTo(21, 34); g.lineTo(43, 34); g.stroke();
      // Hanging glowing Red Silk Lantern!
      g.fillStyle = '#e6222c'; g.beginPath(); g.ellipse(12, 23, 4.5, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd166'; g.fillRect(10, 16, 4, 2); g.fillRect(10, 29, 4, 2);
    });

    // 11 (china_wall): Imperial Crimson-Red Beijing Courtyard Wall with Golden Glazed Roof Tiles!
    WALL_TEX['china_wall'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#992026'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#b0282f'; g.fillRect(0, 14, w, h - 22);
      // Glazed imperial gold roof coping along top
      g.fillStyle = '#d9a432'; g.fillRect(0, 0, w, 10);
      g.fillStyle = '#f5cb5c';
      for (let x = 2; x < w; x += 8) g.fillRect(x, 2, 5, 6);
      g.fillStyle = '#244a3a'; g.fillRect(0, 10, w, 4);
      // Carved stone plinth along bottom
      g.fillStyle = '#8b9299'; g.fillRect(0, h - 10, w, 10);
      g.strokeStyle = '#5c6269'; g.lineWidth = 1; g.strokeRect(0, h - 10, w, 10);
    });

    // 12 (china_shop): Beijing Market Shopfront with Red/Gold Banner & Awning!
    WALL_TEX['china_shop'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#524943'; g.fillRect(0, 0, w, h);
      // Striped red & gold market awning
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = (x / 8) % 2 === 0 ? '#c9242d' : '#f2c14e';
        g.fillRect(x, 0, 8, 16);
      }
      // Illuminated red signboard with golden border
      g.fillStyle = '#8c141c'; g.fillRect(8, 20, w - 16, 16);
      g.strokeStyle = '#ffd166'; g.lineWidth = 1.8; g.strokeRect(8, 20, w - 16, 16);
      g.fillStyle = '#ffe58f'; g.font = '900 10px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('北京 MARKET', w / 2, 32);
      // Warm shop counter window
      g.fillStyle = '#ffd880'; g.fillRect(12, 40, w - 24, 18);
      g.strokeStyle = '#3b2416'; g.lineWidth = 2; g.strokeRect(12, 40, w - 24, 18);
    });

    // LAOS AUTHENTIC ARCHITECTURAL WALL TEXTURES!
    // (laos_house): Woven Bamboo Panels + Dark Teak Stilts + Palm-Thatch Overhang!
    WALL_TEX['laos_house'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      // Warm woven bamboo mat wall
      g.fillStyle = '#b08952'; g.fillRect(0, 0, w, h);
      for (let y = 12; y < h - 12; y += 4) {
        g.fillStyle = (y / 4) % 2 === 0 ? '#9e7743' : '#bd965e';
        g.fillRect(0, y, w, 3);
      }
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = 'rgba(70, 46, 20, 0.22)'; g.fillRect(x, 12, 2, h - 24);
      }
      // Palm-thatch eaves along top
      g.fillStyle = '#6e5832'; g.fillRect(0, 0, w, 13);
      g.fillStyle = '#876d3f';
      for (let x = 0; x < w; x += 6) g.fillRect(x, 8, 4, 6);
      // Dark teak corner stilt beams & raised floor sill
      g.fillStyle = '#472c18';
      g.fillRect(0, 12, 6, h - 12); g.fillRect(w - 6, 12, 6, h - 12);
      g.fillRect(0, h - 14, w, 5);
      g.fillStyle = '#291a0e'; g.fillRect(0, h - 9, w, 9); // Shadow beneath stilt floor!
      // Wooden shuttered Lao window
      g.fillStyle = '#5c381c'; g.fillRect(20, 20, 24, 20);
      g.fillStyle = '#261b12'; g.fillRect(24, 23, 16, 14);
    });

    // (laos_temple): Whitewashed Lao Wat Buddhist Temple Wall with Gold-Leaf Trim & Burgundy Eaves!
    WALL_TEX['laos_temple'] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      // Bright sun-baked white stucco
      g.fillStyle = '#e8e2d5'; g.fillRect(0, 0, w, h);
      // Burgundy & gold Lao multi-tier roof trim along top
      g.fillStyle = '#7d1c24'; g.fillRect(0, 0, w, 11);
      g.fillStyle = '#f2c14e'; g.fillRect(0, 10, w, 3.5);
      // Ornate golden temple motif pillars & diamond medallions
      g.fillStyle = '#d9a432';
      g.fillRect(3, 14, 5, h - 20); g.fillRect(w - 8, 14, 5, h - 20);
      g.beginPath(); g.moveTo(w / 2, 22); g.lineTo(w / 2 + 10, 34); g.lineTo(w / 2, 46); g.lineTo(w / 2 - 10, 34); g.closePath(); g.fill();
      g.strokeStyle = '#8c222a'; g.lineWidth = 1.6; g.stroke();
      // Terracotta base plinth
      g.fillStyle = '#8c4b32'; g.fillRect(0, h - 8, w, 8);
    });

    // 10: CAMP 14 INDOCTRINATION SCHOOLHOUSE WALL (Pale institutional brick, tall classroom windows & red banner!)
    WALL_TEX[10] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#c8beaa'; g.fillRect(0, 0, w, h);
      // Slate roof fascia + faded red school header banner
      g.fillStyle = '#36414f'; g.fillRect(0, 0, w, 8);
      g.fillStyle = '#99262d'; g.fillRect(4, 9, w - 8, 8);
      g.fillStyle = '#f2d379'; g.fillRect(10, 12, w - 20, 2);
      // Subtle brick courses
      g.fillStyle = 'rgba(110, 96, 80, 0.16)';
      for (let y = 20; y < 52; y += 8) g.fillRect(0, y, w, 1.5);
      // Tall multi-pane schoolroom window
      g.fillStyle = '#4a3a2d'; g.fillRect(12, 20, 40, 26);
      g.fillStyle = '#7ea3bf';
      g.fillRect(15, 23, 10, 9); g.fillRect(27, 23, 10, 9); g.fillRect(39, 23, 10, 9);
      g.fillRect(15, 34, 10, 9); g.fillRect(27, 34, 10, 9); g.fillRect(39, 34, 10, 9);
      // Concrete sill & dark wainscoting plinth
      g.fillStyle = '#7a756b'; g.fillRect(10, 46, 44, 3);
      g.fillStyle = '#5c554c'; g.fillRect(0, 52, w, 12);
    });

    // 11: INTERROGATION & TORTURE BLOCK WALL (Grim stained concrete, barred steel grate, iron shackles & warning stripe!)
    WALL_TEX[11] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#4a4e54'; g.fillRect(0, 0, w, h);
      // Heavy concrete block seams
      g.strokeStyle = '#2b2e33'; g.lineWidth = 1.5;
      for (let y = 0; y < h; y += 16) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        const off = (y % 32 === 0) ? 0 : 16;
        for (let x = off; x < w; x += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); }
      }
      // Dark crimson warning band
      g.fillStyle = '#6e1920'; g.fillRect(0, 44, w, 6);
      // Barred prison cell vent window
      g.fillStyle = '#14171c'; g.fillRect(18, 12, 28, 16);
      g.fillStyle = '#6a727d';
      for (let bx = 21; bx <= 43; bx += 5) g.fillRect(bx, 12, 2, 16);
      // Iron wall ring & hanging chain silhouette
      g.strokeStyle = '#1d2026'; g.lineWidth = 2;
      g.beginPath(); g.arc(10, 34, 3.5, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(10, 38); g.lineTo(10, 54); g.stroke();
      g.beginPath(); g.arc(54, 34, 3.5, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(54, 38); g.lineTo(54, 54); g.stroke();
      // Grim dark blood/rust smudge
      g.fillStyle = 'rgba(92, 14, 18, 0.36)';
      g.fillRect(24, 32, 12, 10); g.fillRect(28, 40, 4, 14);
    });

    // 12: PRISON LABOR FARM BARN WALL (Weathered red-brown wooden planks, X-braced timber & hayloft!)
    WALL_TEX[12] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#6e3a28'; g.fillRect(0, 0, w, h);
      // Vertical weathered barn planks
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = (x & 8) ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,180,0.06)';
        g.fillRect(x, 0, 7, h);
        g.fillStyle = '#3b1e14'; g.fillRect(x + 7, 0, 1, h);
      }
      // Dark timber roof trim & cross-braced barn framing
      g.fillStyle = '#3d281a';
      g.fillRect(0, 0, w, 7); g.fillRect(0, 56, w, 8);
      g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h);
      // Hayloft shutter window with golden straw peek
      g.fillStyle = '#291a11'; g.fillRect(20, 14, 24, 18);
      g.fillStyle = '#cfa34e'; g.fillRect(22, 26, 20, 5);
      g.strokeStyle = '#4a3220'; g.lineWidth = 2; g.strokeRect(20, 14, 24, 18);
    });

    // 13: KAECHON MOUNTAIN CLIFF ROCK (Rugged stratified granite, alpine moss & snow-dusted ledges!)
    WALL_TEX[13] = makeCanvas(TEX_SIZE, TEX_SIZE, (g, w, h) => {
      g.fillStyle = '#565d66'; g.fillRect(0, 0, w, h);
      // Angular rock strata facets
      g.fillStyle = '#6c7480';
      g.beginPath(); g.moveTo(0, 14); g.lineTo(24, 6); g.lineTo(44, 18); g.lineTo(64, 10); g.lineTo(64, 34); g.lineTo(36, 42); g.lineTo(0, 30); g.closePath(); g.fill();
      g.fillStyle = '#41474f';
      g.beginPath(); g.moveTo(0, 32); g.lineTo(28, 40); g.lineTo(52, 28); g.lineTo(64, 36); g.lineTo(64, 64); g.lineTo(0, 64); g.closePath(); g.fill();
      // Jagged crevice shadows
      g.strokeStyle = '#24282e'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(10, 0); g.lineTo(18, 22); g.lineTo(8, 44); g.lineTo(20, 64); g.stroke();
      g.beginPath(); g.moveTo(42, 0); g.lineTo(36, 28); g.lineTo(48, 52); g.lineTo(44, 64); g.stroke();
      // Snow-dusted upper crag ledges & alpine moss at lower base
      g.fillStyle = 'rgba(235, 244, 255, 0.78)';
      g.fillRect(0, 0, w, 6);
      g.beginPath(); g.moveTo(0, 6); g.lineTo(14, 13); g.lineTo(28, 8); g.lineTo(46, 15); g.lineTo(64, 7); g.lineTo(64, 0); g.lineTo(0, 0); g.closePath(); g.fill();
      g.fillStyle = 'rgba(54, 82, 48, 0.45)';
      g.fillRect(0, 52, w, 12);
    });

    // GTA 6 NEXT-GEN PBR 128x128 WALL TEXTURE ENHANCER:
    // Automatically upscales every wall texture to 128x128 with realistic weathering,
    // rainwater grime streaks, micro-cracks, roofline shadow & ground-contact ambient occlusion!
    for (const key of Object.keys(WALL_TEX)) {
      const src = WALL_TEX[key];
      WALL_TEX[key] = makeCanvas(128, 128, (g, w, h) => {
        g.imageSmoothingEnabled = true;
        g.drawImage(src, 0, 0, w, h);
        // Subtle roofline overhang ambient occlusion shadow
        const topAO = g.createLinearGradient(0, 0, 0, 18);
        topAO.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
        topAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = topAO; g.fillRect(0, 0, w, 18);
        // Realistic ground-contact damp grime & ambient occlusion along base
        const botAO = g.createLinearGradient(0, h - 26, 0, h);
        botAO.addColorStop(0, 'rgba(12, 16, 14, 0)');
        botAO.addColorStop(0.65, 'rgba(14, 20, 16, 0.22)');
        botAO.addColorStop(1, 'rgba(6, 10, 8, 0.52)');
        g.fillStyle = botAO; g.fillRect(0, h - 26, w, 26);
        // Realistic rainwater drip streaks & fine weathered cracks
        let seed = key.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 17);
        const prand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let i = 0; i < 14; i++) {
          const sx = Math.floor(prand() * w);
          const sy = Math.floor(prand() * 34);
          const sh = 24 + Math.floor(prand() * 68);
          g.fillStyle = `rgba(10, 14, 18, ${(0.04 + prand() * 0.08).toFixed(3)})`;
          g.fillRect(sx, sy, 1 + Math.floor(prand() * 2), sh);
        }
        // Subtle sunlit diagonal bevel highlight for tactile surface depth
        g.strokeStyle = 'rgba(255, 250, 235, 0.09)';
        g.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const cx = prand() * w, cy = 18 + prand() * (h - 40);
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (prand() - 0.5) * 14, cy + 8 + prand() * 14); g.stroke();
        }
        addSurfaceGrain(g, w, h, 11);
      });
    }

    // GTA 6 NEXT-GEN PBR 128x128 WALL TEXTURE ENHANCER:
    // Automatically upscales every wall texture to 128x128 with realistic weathering,
    // rainwater grime streaks, micro-cracks, roofline shadow & ground-contact ambient occlusion!
    for (const key of Object.keys(WALL_TEX)) {
      const src = WALL_TEX[key];
      WALL_TEX[key] = makeCanvas(128, 128, (g, w, h) => {
        g.imageSmoothingEnabled = true;
        g.drawImage(src, 0, 0, w, h);
        // Subtle roofline overhang ambient occlusion shadow
        const topAO = g.createLinearGradient(0, 0, 0, 18);
        topAO.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
        topAO.addColorStop(1, 'rgba(0, 0, 0, 0)');
        g.fillStyle = topAO; g.fillRect(0, 0, w, 18);
        // Realistic ground-contact damp grime & ambient occlusion along base
        const botAO = g.createLinearGradient(0, h - 26, 0, h);
        botAO.addColorStop(0, 'rgba(12, 16, 14, 0)');
        botAO.addColorStop(0.65, 'rgba(14, 20, 16, 0.22)');
        botAO.addColorStop(1, 'rgba(6, 10, 8, 0.52)');
        g.fillStyle = botAO; g.fillRect(0, h - 26, w, 26);
        // Realistic rainwater drip streaks & fine weathered cracks
        let seed = key.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 17);
        const prand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let i = 0; i < 14; i++) {
          const sx = Math.floor(prand() * w);
          const sy = Math.floor(prand() * 34);
          const sh = 24 + Math.floor(prand() * 68);
          g.fillStyle = `rgba(10, 14, 18, ${(0.04 + prand() * 0.08).toFixed(3)})`;
          g.fillRect(sx, sy, 1 + Math.floor(prand() * 2), sh);
        }
        // Subtle sunlit diagonal bevel highlight for tactile surface depth
        g.strokeStyle = 'rgba(255, 250, 235, 0.09)';
        g.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const cx = prand() * w, cy = 18 + prand() * (h - 40);
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (prand() - 0.5) * 14, cy + 8 + prand() * 14); g.stroke();
        }
        addSurfaceGrain(g, w, h, 11);
      });
    }

    // --- BILLBOARD SPRITES ---
    function drawHumanoid(g, opts) {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(32, 60, 14, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1b2026'; g.fillRect(23, 44, 7, 15); g.fillRect(34, 44, 7, 15);
      g.fillStyle = opts.coat; g.fillRect(19, 23, 26, 23);
      g.fillStyle = '#14171c'; g.fillRect(19, 39, 26, 4);
      if (opts.accent) { g.fillStyle = opts.accent; g.fillRect(22, 24, 5, 4); g.fillRect(37, 24, 5, 4); }
      g.fillStyle = opts.coat; g.fillRect(13, 25, 6, 15); g.fillRect(45, 25, 6, 15);
      g.fillStyle = '#e3b896'; g.beginPath(); g.arc(32, 16, 7.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#111'; g.fillRect(29, 15, 2, 2); g.fillRect(34, 15, 2, 2);
      g.fillStyle = opts.hat; g.fillRect(23, 7, 18, 6); g.fillRect(21, 11, 22, 3);
      if (opts.hatBadge) { g.fillStyle = opts.hatBadge; g.fillRect(30, 8, 4, 3); }
      if (opts.weapon) { g.fillStyle = '#1b1f26'; g.fillRect(36, 29, 20, 4); g.fillStyle = '#5c3c22'; g.fillRect(33, 30, 7, 5); }
      if (opts.aimGlint) {
        g.fillStyle = 'rgba(255, 60, 70, 0.55)'; g.beginPath(); g.arc(54, 31, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(54, 31, 4, 0, Math.PI * 2); g.fill();
      }
      if (opts.muzzle) {
        g.fillStyle = '#ffcf4d'; g.beginPath(); g.arc(57, 31, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(57, 31, 3.5, 0, Math.PI * 2); g.fill();
      }
    }

    SPRITES.guard = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#3c4d3b', hat: '#2c3a2b', hatBadge: '#e63946', accent: '#c93845', weapon: true }));
    SPRITES.guard_aim = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#465743', hat: '#2c3a2b', hatBadge: '#ff4d5a', accent: '#ff4d5a', weapon: true, aimGlint: true }));
    SPRITES.guard_fire = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#4b5944', hat: '#2c3a2b', hatBadge: '#ff4d5a', accent: '#ff4d5a', weapon: true, muzzle: true }));
    SPRITES.officer = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#353e4a', hat: '#262d36', hatBadge: '#ffd166', accent: '#ffd166', weapon: true }));
    SPRITES.officer_bribed = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#2b4d3e', hat: '#262d36', hatBadge: '#3ddc84', accent: '#3ddc84', weapon: false }));
    SPRITES.heavy = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#40262b', hat: '#21262e', hatBadge: '#ff4d5a', accent: '#8c99ab', weapon: true }));
    SPRITES.heavy_aim = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#4c2c32', hat: '#21262e', hatBadge: '#ff4d5a', accent: '#a4b2c4', weapon: true, aimGlint: true }));
    SPRITES.heavy_fire = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#522c33', hat: '#21262e', hatBadge: '#ff4d5a', accent: '#a4b2c4', weapon: true, muzzle: true }));

    SPRITES.ally_scout = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#254a66', hat: '#1a3347', hatBadge: '#4dd2ff', accent: '#4dd2ff', weapon: true }));
    SPRITES.ally_scout_fire = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#254a66', hat: '#1a3347', hatBadge: '#4dd2ff', accent: '#4dd2ff', weapon: true, muzzle: true }));
    SPRITES.ally_fighter = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#4a4228', hat: '#2e2918', hatBadge: '#f5b942', accent: '#f5b942', weapon: true }));
    SPRITES.ally_fighter_fire = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#4a4228', hat: '#2e2918', hatBadge: '#f5b942', accent: '#f5b942', weapon: true, muzzle: true }));
    SPRITES.ally_medic = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#214d3d', hat: '#f0f5f9', hatBadge: '#ff4d5a', accent: '#3ddc84', weapon: true }));
    SPRITES.ally_medic_fire = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#214d3d', hat: '#f0f5f9', hatBadge: '#ff4d5a', accent: '#3ddc84', weapon: true, muzzle: true }));
    SPRITES.ally_sapper = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#543b24', hat: '#2c241c', hatBadge: '#ff9233', accent: '#ff9233', weapon: true }));
    SPRITES.ally_sapper_fire = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#543b24', hat: '#2c241c', hatBadge: '#ff9233', accent: '#ff9233', weapon: true, muzzle: true }));
    SPRITES.hostage = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#3c4a5e', hat: '#283240', accent: '#4dd2ff', weapon: false }));
    SPRITES.broker = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#473620', hat: '#2b2013', hatBadge: '#ffd166', accent: '#ffd166', weapon: false }));

    // Ambient Wandering Civilian / Camp Detainee Sprites (NPCs who just walk around!)
    SPRITES.wanderer_a = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#4b5563', hat: '#374151', accent: '#9ca3af', weapon: false }));
    SPRITES.wanderer_b = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#5c4b3c', hat: '#3d3127', accent: '#c4a98b', weapon: false }));
    SPRITES.wanderer_c = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#3e4c5e', hat: '#2c3745', accent: '#7c96b3', weapon: false }));

    // Glowing Cyan-Gold Ally Tracer Bullet Sprite!
    SPRITES.ally_bullet = makeCanvas(64, 64, g => {
      const grad = g.createRadialGradient(32, 32, 2, 32, 32, 24);
      grad.addColorStop(0, 'rgba(235, 255, 255, 1)');
      grad.addColorStop(0.35, 'rgba(77, 210, 255, 0.95)');
      grad.addColorStop(1, 'rgba(77, 210, 255, 0)');
      g.fillStyle = grad; g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(32, 32, 5.5, 0, Math.PI * 2); g.fill();
    });

    // NEW NPC SPRITES: Prisoner, Mechanic, Clinic Doctor, River Ferryman, Sniper, Snitch & Patrol Dog!
    SPRITES.npc_prisoner = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#4f5d6e', hat: '#3c4654', accent: '#a8c2de', weapon: false }));
    SPRITES.npc_mechanic = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#3a4b5c', hat: '#26313d', hatBadge: '#f5b942', accent: '#f5b942', weapon: false }));
    SPRITES.npc_doctor = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#dce6ef', hat: '#ffffff', hatBadge: '#e63946', accent: '#e63946', weapon: false }));
    SPRITES.npc_ferryman = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#233b4a', hat: '#594228', hatBadge: '#ffd166', accent: '#7ee8ff', weapon: false }));
    SPRITES.sniper = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#243628', hat: '#1a291d', hatBadge: '#3ddc84', accent: '#4f6e55', weapon: true }));
    SPRITES.sniper_aim = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#243628', hat: '#1a291d', hatBadge: '#ff3b4e', accent: '#4f6e55', weapon: true, aimGlint: true }));
    SPRITES.sniper_fire = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#243628', hat: '#1a291d', hatBadge: '#ff3b4e', accent: '#4f6e55', weapon: true, muzzle: true }));
    SPRITES.snitch = makeCanvas(64, 64, g => drawHumanoid(g, { coat: '#544e46', hat: '#36322c', accent: '#ff4d5a', weapon: false }));

    // Patrol Guard Hound (Low-profile dark shepherd dog!)
    SPRITES.dog = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(32, 60, 18, 4, 0, 0, Math.PI * 2); g.fill();
      // Body & legs
      g.fillStyle = '#382c22'; g.fillRect(16, 40, 30, 12);
      g.fillStyle = '#241c15'; g.fillRect(18, 50, 5, 10); g.fillRect(26, 50, 5, 10); g.fillRect(36, 50, 5, 10); g.fillRect(42, 50, 5, 10);
      // Tail & Saddle
      g.strokeStyle = '#2b2119'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 42); g.lineTo(8, 34); g.stroke();
      g.fillStyle = '#1f1914'; g.fillRect(22, 40, 16, 6);
      // Head, pointed ears & red collar
      g.fillStyle = '#3d3025'; g.beginPath(); g.arc(46, 37, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#241c15';
      g.beginPath(); g.moveTo(41, 31); g.lineTo(43, 21); g.lineTo(47, 30); g.fill();
      g.beginPath(); g.moveTo(46, 31); g.lineTo(50, 21); g.lineTo(52, 31); g.fill();
      g.fillStyle = '#c92a35'; g.fillRect(39, 41, 7, 3);
      // Alert eyes & snout
      g.fillStyle = '#211913'; g.fillRect(50, 36, 8, 5);
      g.fillStyle = '#ffcf4d'; g.fillRect(47, 34, 2.5, 2.5);
    });

    SPRITES.crate = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.ellipse(32, 58, 22, 5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#7a5628'; g.fillRect(12, 26, 40, 31);
      g.strokeStyle = '#f5b942'; g.lineWidth = 3; g.strokeRect(12, 26, 40, 31);
      g.fillStyle = '#ffd166'; g.font = '900 18px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('📦', 32, 48);
    });

    // Iron-Bound & Gold-Trimmed Loot Chest (Closed & Open!)
    SPRITES.chest_closed = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(255, 200, 70, 0.18)'; g.beginPath(); g.arc(32, 42, 26, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.48)'; g.beginPath(); g.ellipse(32, 59, 24, 5, 0, 0, Math.PI * 2); g.fill();
      // Domed wooden lid + heavy chest body
      g.fillStyle = '#5c361a'; g.beginPath(); g.roundRect(9, 24, 46, 33, 6); g.fill();
      g.fillStyle = '#784824'; g.fillRect(11, 26, 42, 12);
      // Dark iron straps & gold bevel trim
      g.fillStyle = '#2a313b';
      g.fillRect(15, 24, 5, 33); g.fillRect(44, 24, 5, 33);
      g.strokeStyle = '#f5c542'; g.lineWidth = 2.4; g.beginPath(); g.roundRect(9, 24, 46, 33, 6); g.stroke();
      g.fillStyle = '#1b120a'; g.fillRect(9, 37, 46, 3);
      // Gold clasp & keyhole
      g.fillStyle = '#ffd65c'; g.fillRect(27, 33, 10, 11);
      g.strokeStyle = '#7a5210'; g.lineWidth = 1.4; g.strokeRect(27, 33, 10, 11);
      g.fillStyle = '#1f160a'; g.fillRect(31, 37, 2, 4);
    });

    SPRITES.chest_open = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(32, 59, 24, 5, 0, 0, Math.PI * 2); g.fill();
      // Open tilted lid behind chest
      g.fillStyle = '#472913'; g.fillRect(11, 14, 42, 18);
      g.strokeStyle = '#b89435'; g.lineWidth = 2; g.strokeRect(11, 14, 42, 18);
      // Dark interior & lower chest box
      g.fillStyle = '#1f150e'; g.fillRect(11, 30, 42, 9);
      g.fillStyle = '#5c361a'; g.fillRect(9, 37, 46, 20);
      g.fillStyle = '#2a313b'; g.fillRect(15, 37, 5, 20); g.fillRect(44, 37, 5, 20);
      g.strokeStyle = '#b89435'; g.lineWidth = 2; g.strokeRect(9, 37, 46, 20);
    });

    SPRITES.cash = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(61, 220, 132, 0.25)'; g.beginPath(); g.arc(32, 44, 18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2dc46c'; g.fillRect(16, 36, 32, 16);
      g.strokeStyle = '#c8ffe0'; g.lineWidth = 2; g.strokeRect(16, 36, 32, 16);
      g.fillStyle = '#ffd166'; g.fillRect(28, 36, 8, 16);
      g.fillStyle = '#0b2416'; g.font = '900 14px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('$', 32, 49);
    });

    // Glowing Dropped Weapon Sprite (ONLY way to get new guns!)
    SPRITES.weapon_drop = makeCanvas(64, 64, g => {
      const grad = g.createRadialGradient(32, 42, 4, 32, 42, 24);
      grad.addColorStop(0, 'rgba(255, 215, 90, 0.65)');
      grad.addColorStop(1, 'rgba(255, 180, 40, 0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(32, 42, 24, 0, Math.PI * 2); g.fill();
      // Rifle/Gun silhouette
      g.fillStyle = '#1f2630'; g.fillRect(12, 36, 40, 8);
      g.fillStyle = '#8a552c'; g.fillRect(10, 38, 12, 9);
      g.fillStyle = '#333d4a'; g.fillRect(28, 43, 6, 10);
      g.strokeStyle = '#ffe27a'; g.lineWidth = 1.8; g.strokeRect(12, 36, 40, 8);
    });

    SPRITES.ammo = makeCanvas(64, 64, g => {
      g.fillStyle = '#234a73'; g.fillRect(18, 36, 28, 20);
      g.strokeStyle = '#7ee8ff'; g.lineWidth = 2; g.strokeRect(18, 36, 28, 20);
      g.fillStyle = '#ffd166'; g.fillRect(25, 42, 4, 9); g.fillRect(31, 42, 4, 9); g.fillRect(37, 42, 4, 9);
    });

    SPRITES.hide_pine = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(32, 60, 24, 5, 0, 0, Math.PI * 2); g.fill();
      const tiers = [[32, 8, 15, 25], [32, 20, 22, 40], [32, 33, 28, 57]];
      tiers.forEach(([cx, ty, hw, by]) => {
        g.fillStyle = '#1f543e';
        g.beginPath(); g.moveTo(cx, ty); g.lineTo(cx - hw, by); g.lineTo(cx + hw, by); g.closePath(); g.fill();
        g.fillStyle = 'rgba(220, 238, 250, 0.45)';
        g.beginPath(); g.moveTo(cx, ty); g.lineTo(cx - hw * 0.45, ty + 7); g.lineTo(cx + hw * 0.45, ty + 7); g.closePath(); g.fill();
      });
    });

    SPRITES.tall_grass = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(32, 60, 26, 5, 0, 0, Math.PI * 2); g.fill();
      const blades = [
        [10, 58, 4, 24, '#2d572a'], [16, 59, 10, 16, '#3e7335'], [21, 59, 18, 22, '#538a3e'],
        [27, 60, 23, 12, '#3a6b32'], [32, 60, 32, 14, '#6a9644'], [37, 60, 42, 13, '#3c6e34'],
        [43, 59, 49, 20, '#5a8c40'], [48, 59, 55, 16, '#35632f'], [54, 58, 60, 25, '#2b5228'],
        [14, 59, 20, 28, '#7a9e48'], [30, 60, 38, 24, '#84a34c'], [45, 59, 39, 28, '#6e9442']
      ];
      for (const [bx, by, tx, ty, col] of blades) {
        g.strokeStyle = col; g.lineWidth = 3.2; g.lineCap = 'round';
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + tx) * 0.5, (by + ty) * 0.5 - 4, tx, ty); g.stroke();
      }
    });

    SPRITES.mine = makeCanvas(64, 64, g => {
      g.fillStyle = '#262d36'; g.beginPath(); g.ellipse(32, 54, 14, 6, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#5a6675'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(32, 52, 4.2, 0, Math.PI * 2); g.fill();
    });

    SPRITES.bullet = makeCanvas(64, 64, g => {
      const grad = g.createRadialGradient(32, 32, 2, 32, 32, 26);
      grad.addColorStop(0, 'rgba(255, 255, 220, 1)');
      grad.addColorStop(0.32, 'rgba(255, 110, 45, 0.95)');
      grad.addColorStop(0.7, 'rgba(255, 35, 50, 0.45)');
      grad.addColorStop(1, 'rgba(255, 35, 50, 0)');
      g.fillStyle = grad; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(32, 32, 6, 0, Math.PI * 2); g.fill();
    });

    SPRITES.smoke = makeCanvas(64, 64, g => {
      const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
      grad.addColorStop(0, 'rgba(218, 228, 240, 0.88)');
      grad.addColorStop(0.6, 'rgba(165, 180, 198, 0.58)');
      grad.addColorStop(1, 'rgba(130, 148, 168, 0)');
      g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    });
    // Waiting Express Train at Yalu North Bank (Chapter 4 Story Objective!)
    SPRITES.train = makeCanvas(64, 64, g => {
      // Glowing golden headlight halo
      const hg = g.createRadialGradient(32, 34, 4, 32, 34, 30);
      hg.addColorStop(0, 'rgba(255, 232, 130, 0.85)');
      hg.addColorStop(1, 'rgba(255, 185, 60, 0)');
      g.fillStyle = hg; g.fillRect(0, 0, 64, 64);
      // Dark steel locomotive front + green/gold stripe
      g.fillStyle = '#1e3830'; g.fillRect(10, 14, 44, 42);
      g.fillStyle = '#2c5446'; g.fillRect(12, 16, 40, 34);
      g.fillStyle = '#ffd166'; g.fillRect(10, 38, 44, 5);
      // Illuminated cab windows + blazing headlight
      g.fillStyle = '#ffe999'; g.fillRect(16, 20, 13, 10); g.fillRect(35, 20, 13, 10);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(32, 46, 5.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#111820'; g.lineWidth = 2; g.strokeRect(10, 14, 44, 42);
      // Iron cowcatcher / rails
      g.fillStyle = '#252d36'; g.fillRect(14, 54, 36, 7);
    });
    // Thailand Border Asylum Gate Archway (Chapter 5 Final Destination!)
    SPRITES.thai_gate = makeCanvas(64, 64, g => {
      const gg = g.createRadialGradient(32, 32, 6, 32, 32, 30);
      gg.addColorStop(0, 'rgba(94, 242, 165, 0.65)');
      gg.addColorStop(1, 'rgba(94, 242, 165, 0)');
      g.fillStyle = gg; g.fillRect(0, 0, 64, 64);
      // Pillars + Thailand Flag banner (Red-White-Blue-White-Red!)
      g.fillStyle = '#e8eef5'; g.fillRect(8, 18, 7, 44); g.fillRect(49, 18, 7, 44);
      g.fillStyle = '#d92638'; g.fillRect(6, 8, 52, 4);
      g.fillStyle = '#ffffff'; g.fillRect(6, 12, 52, 3);
      g.fillStyle = '#1c3a8a'; g.fillRect(6, 15, 52, 6);
      g.fillStyle = '#ffffff'; g.fillRect(6, 21, 52, 3);
      g.fillStyle = '#d92638'; g.fillRect(6, 24, 52, 4);
      g.strokeStyle = '#ffd166'; g.lineWidth = 1.8; g.strokeRect(6, 8, 52, 20);
    });
    // District Signpost Billboard (Camp 14 School / Farm / Torture Block / Houses!)
    SPRITES.district_sign = makeCanvas(64, 64, (g) => {
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(32, 61, 14, 3.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#42352a'; g.fillRect(29, 28, 6, 33);
      g.fillStyle = '#252d38'; g.fillRect(8, 12, 48, 22);
      g.strokeStyle = '#d9a441'; g.lineWidth = 2.5; g.strokeRect(8, 12, 48, 22);
      g.fillStyle = '#e6eef8'; g.fillRect(14, 19, 36, 3); g.fillRect(18, 25, 28, 3);
    });

    // Glowing Beijing Red Silk Lantern Sprite
    SPRITES.lantern = makeCanvas(64, 64, g => {
      const lg = g.createRadialGradient(32, 26, 4, 32, 26, 26);
      lg.addColorStop(0, 'rgba(255, 110, 60, 0.85)');
      lg.addColorStop(1, 'rgba(255, 60, 30, 0)');
      g.fillStyle = lg; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#d91e2a'; g.beginPath(); g.ellipse(32, 26, 12, 16, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ffd166'; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = '#ffd166'; g.fillRect(26, 9, 12, 4); g.fillRect(26, 40, 12, 4);
      g.fillStyle = '#e6222c'; g.fillRect(30, 44, 4, 12);
    });
    // Live Aim-Practice Bullseye Shooting Range Targets (Up & Knocked Down!)
    SPRITES.target_up = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(32, 60, 15, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5c3c22'; g.fillRect(29, 40, 6, 20); // Wooden post
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(32, 26, 17, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#222'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#e6222c'; g.beginPath(); g.arc(32, 26, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(32, 26, 8.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e6222c'; g.beginPath(); g.arc(32, 26, 4.2, 0, Math.PI * 2); g.fill();
    });
    SPRITES.target_down = makeCanvas(64, 64, g => {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(32, 58, 16, 4.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5c3c22'; g.fillRect(24, 52, 16, 7);
      g.fillStyle = '#3ddc84'; g.font = '900 11px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('HIT!', 32, 46);
    });
    // Apply realistic weathered surface grain to all wall textures!
    Object.keys(WALL_TEX).forEach(k => {
      const c = WALL_TEX[k];
      addSurfaceGrain(c.getContext('2d'), c.width, c.height, k === '5' ? 10 : 22);
    });
  }
  buildTextures();

  // =========================================================================
  // GAME CONFIG: 7 WEAPONS (GUARD DROPS ONLY!), ROUTES & SHOP (NO WEAPONS!)
  // =========================================================================
  let selectedRiver = 'story'; // 'story' | 'yalu' | 'tumen' | 'dmz' | 'village'

  const RIVER_INFO = {
    story: {
      name: 'Full Escape Story',
      title: 'FULL STORY CAMPAIGN — CAMP 14 TO SOUTH KOREA',
      desc: 'Camp 14 → DMZ → Tumen → Yalu Train → Beijing (Eat, Shop & Aim Range!) → Yunnan → Laos → Thailand → South Korea!',
      isWaterRiver: false,
      currentSpeed: 0,
      bulletSpeed: 7.4,
      fireInterval: 1.35,
      color: [28, 56, 30],
    },
    beijing: {
      name: 'Beijing Safe Hub (China)',
      title: 'BEIJING HUTONG — EAT, BUY GUNS & PRACTICE AIM!',
      desc: 'Safe Chinese city hub! Eat Roast Duck, Dumplings & Herbal Tea to boost stats, buy any firearm at the Beijing Armory, practice on live 3D shooting targets, then board the Express Train south to Yunnan!',
      isWaterRiver: false,
      currentSpeed: 0,
      bulletSpeed: 7.0,
      fireInterval: 1.5,
      color: [28, 56, 30],
    },
    laos: {
      name: 'Laos Jungle → Thailand',
      title: 'LAOS BORDER JUNGLE — CROSS THE MEKONG INTO THAILAND!',
      desc: 'You arrived in Yunnan! Slip past light Laos border patrols, cross the calm Mekong River bridges, and enter the Thailand Border Post!',
      isWaterRiver: true,
      currentSpeed: 0.22,
      bulletSpeed: 5.2,
      fireInterval: 2.3,
      color: [26, 92, 68],
    },
    yalu: {
      name: 'Yalu River',
      title: 'YALU RIVER — RUINED BRIDGE & ISLAND',
      desc: 'Wide dark river with a ruined bridge, mid-river island hut & sniper towers — DO NOT GET HIT BY A BULLET!',
      isWaterRiver: true,
      currentSpeed: 0.70,
      bulletSpeed: 7.0,
      fireInterval: 1.45,
      color: [14, 52, 84],
    },
    tumen: {
      name: 'Tumen River',
      title: 'TUMEN RIVER — FROZEN S-CURVE GORGE',
      desc: 'Winding icy canyon river with fast current & drifting ice floes — DO NOT GET HIT BY A BULLET!',
      isWaterRiver: true,
      currentSpeed: 1.12,
      bulletSpeed: 7.7,
      fireInterval: 1.25,
      color: [18, 66, 98],
    },
    dmz: {
      name: 'The DMZ (38th Parallel)',
      title: 'THE DMZ — ZIGZAG TRENCH & MINEFIELD',
      desc: 'Hide in Tall Grass & abandoned pillboxes, dodge landmines & bunker fire — DO NOT GET HIT BY A BULLET!',
      isWaterRiver: false,
      currentSpeed: 0,
      bulletSpeed: 7.5,
      fireInterval: 1.25,
      color: [28, 56, 30],
    },
    village: {
      name: 'Camp 14 (Kaechon)',
      title: 'CAMP 14 — COMPOUND BREAKOUT',
      desc: 'Search prisoner barracks by day while guards hold fire! Hide indoors or in Tall Grass at night, take guard weapons, and breach the north electric fence!',
      isWaterRiver: false,
      currentSpeed: 0,
      bulletSpeed: 7.5,
      fireInterval: 1.3,
      color: [28, 56, 30],
    }
  };

  // Slots 0..11: 12 Total Weapons! Weapons 1..10 ONLY drop from defeated guards (randomized every run!)
  const WEAPONS = [
    {
      id: 0, keyLabel: '1', name: 'Tactical Knife', type: 'melee', damage: 55, stealthDamage: 125, cooldown: 0.34, range: 1.95, noise: 0, dropAmmo: 0,
      card: {
        stage: 'BASIC', hp: '125', bg: 'linear-gradient(135deg,#1b2838,#3c5a78)',
        caption: 'Melee Blade • Range 2m • Silent',
        move: 'Silent Takedown', moveDmg: '125',
        desc: 'Deals 125 stealth damage to unalerted guards. Completely silent.',
        drop: 'Starter Weapon', weakness: 'Range', resistance: 'Stealth', retreat: '0 Noise',
        flavor: 'A cold steel blade for taking your first guard weapon quietly.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="kblade" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f4f8fc"/><stop offset="55%" stop-color="#b8c6d6"/><stop offset="100%" stop-color="#6b7a8c"/></linearGradient></defs>
          <path d="M22 50 L62 50 L62 39 L22 41 C15 41 14 50 22 50 Z" fill="#232a33" stroke="#111" stroke-width="2"/>
          <rect x="61" y="31" width="7" height="27" rx="2" fill="#465261" stroke="#111" stroke-width="1.8"/>
          <path d="M68 38 L158 34 L166 41 C146 53 114 54 68 51 Z" fill="url(#kblade)" stroke="#1b2430" stroke-width="2"/>
          <path d="M74 42 L138 40" stroke="#647487" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`
      }
    },
    {
      id: 1, keyLabel: '2', name: 'Makarov Pistol', type: 'gun', damage: 40, cooldown: 0.30, range: 14, noise: 4.5, dropAmmo: 16, magSize: 8, reloadTime: 1.45, sfx: 'makarov', recoil: 0.6, flash: 0.08,
      card: {
        stage: 'BASIC', hp: '40', bg: 'linear-gradient(135deg,#2b2530,#6b4e5a)',
        caption: '9×18mm Sidearm • Range 14m • Semi-Auto',
        move: 'Quick Draw', moveDmg: '40',
        desc: 'Reliable patrol sidearm with steady accuracy and fast handling.',
        drop: 'Random Guard Drop', weakness: 'Armor', resistance: 'Mobility', retreat: 'Med Noise',
        flavor: 'Standard border officer sidearm with a classic Bakelite grip.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <path d="M52 24 L138 24 L142 36 L50 36 Z" fill="#37414f" stroke="#12161c" stroke-width="2"/>
          <path d="M54 36 L124 36 L122 44 L80 44 L70 74 L46 72 L56 44 Z" fill="#2a323d" stroke="#111" stroke-width="2"/>
          <path d="M57 46 L76 46 L68 72 L49 70 Z" fill="#7a3e26" stroke="#33180c" stroke-width="1.8"/>
          <path d="M78 44 Q88 56 100 44" fill="none" stroke="#1e242c" stroke-width="2.5"/>
        </svg>`
      }
    },
    {
      id: 2, keyLabel: '3', name: 'Silenced Pistol', type: 'gun', damage: 46, cooldown: 0.28, range: 15, noise: 1.8, dropAmmo: 18, magSize: 12, reloadTime: 1.55, sfx: 'silenced', recoil: 0.5, flash: 0.05,
      card: {
        stage: 'STAGE 1', hp: '46', bg: 'linear-gradient(135deg,#0f2636,#275d78)',
        caption: '9mm Subsonic • Range 15m • Suppressed',
        move: 'Ghost Shot', moveDmg: '46',
        desc: 'Whisper-quiet suppressed pistol. Barely alerts nearby patrols.',
        drop: 'Random Guard Drop', weakness: 'Crowds', resistance: 'Night Ops', retreat: 'Low Noise',
        flavor: 'Equipped with a custom baffle suppressor and glowing night sights.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <rect x="108" y="25" width="58" height="11" rx="2" fill="#1e2630" stroke="#0d1117" stroke-width="2"/>
          <path d="M40 24 L108 24 L108 37 L38 37 Z" fill="#323d4d" stroke="#10151c" stroke-width="2"/>
          <circle cx="44" cy="24" r="2.2" fill="#3ddc84"/><circle cx="104" cy="24" r="2.2" fill="#3ddc84"/>
          <path d="M42 37 L96 37 L94 45 L66 45 L56 75 L34 73 L44 45 Z" fill="#1e242e" stroke="#0d1117" stroke-width="2"/>
        </svg>`
      }
    },
    {
      id: 3, keyLabel: '4', name: 'Desert Eagle .50', type: 'gun', damage: 78, cooldown: 0.44, range: 16, noise: 9.2, dropAmmo: 14, magSize: 7, reloadTime: 1.75, sfx: 'deagle', recoil: 1.25, flash: 0.12,
      card: {
        stage: 'STAGE 2', hp: '78', bg: 'linear-gradient(135deg,#333c4a,#8fa3bc)',
        caption: '.50 AE Chrome Hand Cannon • High Impact',
        move: 'Magnum Punch', moveDmg: '78',
        desc: 'Massive chrome pistol that blasts armored guards backward.',
        drop: 'Random Guard Drop', weakness: 'Recoil', resistance: 'Armor', retreat: 'Loud',
        flavor: 'Brushed silver heavy slide built for devastating one-hand punch.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="deag" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5f8fc"/><stop offset="50%" stop-color="#aebccc"/><stop offset="100%" stop-color="#586678"/></linearGradient></defs>
          <path d="M40 20 L150 20 L155 37 L38 37 Z" fill="url(#deag)" stroke="#1a212b" stroke-width="2.2"/>
          <path d="M44 37 L132 37 L128 46 L78 46 L68 78 L40 76 L50 46 Z" fill="#364150" stroke="#111" stroke-width="2"/>
          <path d="M51 47 L72 47 L64 74 L44 72 Z" fill="#1c222b"/>
          <path d="M77 46 Q90 60 105 46" fill="none" stroke="#181e26" stroke-width="2.6"/>
        </svg>`
      }
    },
    {
      id: 4, keyLabel: '5', name: 'PPSh-41 SMG', type: 'gun', damage: 24, cooldown: 0.085, range: 13.5, noise: 8.5, dropAmmo: 70, magSize: 35, reloadTime: 2.35, sfx: 'smg', recoil: 0.55, flash: 0.07,
      card: {
        stage: 'STAGE 1', hp: '24×', bg: 'linear-gradient(135deg,#3b2218,#7a4526)',
        caption: '7.62mm Drum SMG • 71-Rd Drum • Full Auto',
        move: 'Drum Spray', moveDmg: '24×',
        desc: 'Blistering rapid-fire submachine gun with huge ammo capacity.',
        drop: 'Random Guard Drop', weakness: 'Snipers', resistance: 'Close Range', retreat: 'Loud',
        flavor: 'Famous steel barrel shroud paired with a massive circular drum mag.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 42 L68 38 L68 54 L20 66 L14 60 Z" fill="#824d27" stroke="#2e180a" stroke-width="2"/>
          <rect x="66" y="34" width="44" height="14" fill="#2c3440" stroke="#111" stroke-width="2"/>
          <rect x="110" y="34" width="54" height="11" rx="2" fill="#3c4654" stroke="#111" stroke-width="2"/>
          <circle cx="96" cy="60" r="16" fill="#222933" stroke="#0f131a" stroke-width="2.2"/>
          <circle cx="96" cy="60" r="9" fill="none" stroke="#4a586b" stroke-width="2"/>
        </svg>`
      }
    },
    {
      id: 5, keyLabel: '6', name: 'Micro Uzi', type: 'gun', damage: 20, cooldown: 0.062, range: 12.5, noise: 7.8, dropAmmo: 64, magSize: 32, reloadTime: 1.65, sfx: 'uzi', recoil: 0.48, flash: 0.06,
      card: {
        stage: 'STAGE 1', hp: '20×', bg: 'linear-gradient(135deg,#1d2b38,#456b85)',
        caption: '9mm Compact Machine Pistol • Ultra-Fast',
        move: 'Bullet Hose', moveDmg: '20×',
        desc: 'Fastest fire rate in the game — melts patrols in a blink.',
        drop: 'Random Guard Drop', weakness: 'Long Range', resistance: 'Rushdown', retreat: 'Light',
        flavor: 'Compact box receiver and vertical stick mag built for high-speed raids.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <rect x="44" y="24" width="84" height="24" rx="2" fill="#2d3642" stroke="#111" stroke-width="2"/>
          <rect x="128" y="31" width="32" height="9" fill="#1e242c" stroke="#0d1117" stroke-width="1.8"/>
          <rect x="74" y="48" width="18" height="32" fill="#232a33" stroke="#111" stroke-width="2"/>
          <rect x="77" y="48" width="12" height="28" fill="#3a4554"/>
          <rect x="52" y="20" width="14" height="4" fill="#1c222b"/>
        </svg>`
      }
    },
    {
      id: 6, keyLabel: '7', name: 'AK-47 Rifle', type: 'gun', damage: 38, cooldown: 0.14, range: 17, noise: 10.5, dropAmmo: 60, magSize: 30, reloadTime: 2.10, sfx: 'rifle', recoil: 0.92, flash: 0.10,
      card: {
        stage: 'STAGE 2', hp: '38×', bg: 'linear-gradient(135deg,#2e1d16,#6b3622)',
        caption: '7.62×39mm Assault Rifle • Range 17m',
        move: 'Automatic Burst', moveDmg: '38×',
        desc: 'Hard-hitting all-purpose rifle built to suppress watchtowers.',
        drop: 'Random Guard Drop', weakness: 'Stealth', resistance: 'All-Range', retreat: 'Loud',
        flavor: 'Rugged, reliable, and unmistakable curved banana magazine.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 40 L52 38 L52 50 L16 62 L10 56 Z" fill="#824c24" stroke="#2c1709" stroke-width="2"/>
          <rect x="52" y="34" width="48" height="14" fill="#262e38" stroke="#111" stroke-width="2"/>
          <rect x="100" y="35" width="32" height="10" fill="#8f5428" stroke="#2c1709" stroke-width="1.8"/>
          <rect x="132" y="37" width="36" height="5" fill="#1f252e" stroke="#0d1117" stroke-width="1.5"/>
          <path d="M84 48 L96 48 Q100 66 112 75 L98 78 Q86 67 84 48 Z" fill="#2c3440" stroke="#111" stroke-width="2"/>
        </svg>`
      }
    },
    {
      id: 7, keyLabel: '8', name: 'Combat Shotgun', type: 'shotgun', damage: 26, pellets: 5, cooldown: 0.65, range: 9.5, noise: 11.5, dropAmmo: 12, magSize: 6, reloadTime: 0.46, shellByShell: true, sfx: 'shotgun', recoil: 1.4, flash: 0.14,
      card: {
        stage: 'STAGE 2', hp: '130', bg: 'linear-gradient(135deg,#3b161c,#802834)',
        caption: '12-Gauge Pump • 5-Pellet Spread • Close',
        move: 'Buckshot Blast', moveDmg: '130',
        desc: 'Fires 5 pellets at once. Launches guards flying with ragdoll force.',
        drop: 'Random Guard Drop', weakness: 'Long Range', resistance: 'Indoors', retreat: 'Very Loud',
        flavor: 'Clears tight barracks doorways and DMZ pillboxes in a single boom.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 43 L56 37 L58 50 L18 66 L10 59 Z" fill="#6e3e1e" stroke="#261408" stroke-width="2"/>
          <rect x="56" y="33" width="42" height="14" fill="#2b333e" stroke="#111" stroke-width="2"/>
          <rect x="98" y="32" width="68" height="6" fill="#3c4654" stroke="#111" stroke-width="1.6"/>
          <rect x="106" y="38" width="32" height="10" rx="2" fill="#7d4824" stroke="#261408" stroke-width="1.8"/>
        </svg>`
      }
    },
    {
      id: 8, keyLabel: '9', name: 'RPK Machine Gun', type: 'gun', damage: 36, cooldown: 0.10, range: 18, noise: 12.0, dropAmmo: 110, magSize: 55, reloadTime: 2.85, sfx: 'lmg', recoil: 0.85, flash: 0.12,
      card: {
        stage: 'ELITE', hp: '36×', bg: 'linear-gradient(135deg,#382614,#7c5424)',
        caption: '7.62mm Heavy Squad LMG • 55-Rd Box Mag',
        move: 'Suppressing Fire', moveDmg: '36×',
        desc: 'Sustained heavy gunfire with massive magazine for river crossings.',
        drop: 'Random Guard Drop', weakness: 'Weight', resistance: 'Squads', retreat: 'Heavy',
        flavor: 'Extended heavy barrel and folding bipod built to hold the border.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 38 L46 37 L46 53 L14 62 L8 55 Z" fill="#7c4822" stroke="#291508" stroke-width="2"/>
          <rect x="46" y="33" width="52" height="15" fill="#242c36" stroke="#111" stroke-width="2"/>
          <rect x="98" y="35" width="34" height="10" fill="#8c5429" stroke="#291508" stroke-width="1.8"/>
          <rect x="132" y="37" width="42" height="5" fill="#1b2129" stroke="#0d1117" stroke-width="1.5"/>
          <rect x="74" y="48" width="22" height="28" rx="2" fill="#35404d" stroke="#111" stroke-width="2"/>
          <line x1="154" y1="42" x2="146" y2="62" stroke="#252d36" stroke-width="3"/><line x1="158" y1="42" x2="166" y2="62" stroke="#252d36" stroke-width="3"/>
        </svg>`
      }
    },
    {
      id: 9, keyLabel: '0', name: 'SVD Sniper', type: 'gun', damage: 115, cooldown: 0.82, range: 22, noise: 12.0, dropAmmo: 15, magSize: 10, reloadTime: 2.25, sfx: 'sniper', recoil: 1.35, flash: 0.12,
      card: {
        stage: 'ELITE', hp: '115', bg: 'linear-gradient(135deg,#132b26,#2d6657)',
        caption: '7.62×54mmR Marksman • 4× PSO-1 Scope',
        move: 'Precision Snipe', moveDmg: '115',
        desc: 'Right-Click for real 4× PSO-1 Scope! Drops snipers across rivers.',
        drop: 'Random Guard Drop', weakness: 'Close Rush', resistance: 'Watchtowers', retreat: 'Heavy',
        flavor: 'Skeletonized Dragunov stock with an illuminated red chevron scope.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 42 L48 39 L48 51 L14 60 Z M18 46 L38 45 L38 50 L18 53 Z" fill="#7a4925" stroke="#241409" stroke-width="2" fill-rule="evenodd"/>
          <rect x="48" y="36" width="46" height="12" fill="#262e38" stroke="#111" stroke-width="2"/>
          <rect x="94" y="37" width="30" height="8" fill="#41523f" stroke="#162116" stroke-width="1.6"/>
          <rect x="124" y="39" width="46" height="4" fill="#1e242c" stroke="#0d1117" stroke-width="1.4"/>
          <rect x="52" y="22" width="44" height="8" rx="3" fill="#1a212b" stroke="#5b728a" stroke-width="1.6"/>
          <rect x="76" y="48" width="12" height="17" fill="#2a323d" stroke="#111" stroke-width="1.8"/>
        </svg>`
      }
    },
    {
      id: 10, keyLabel: '-', name: 'Tactical Crossbow', type: 'gun', damage: 110, cooldown: 0.78, range: 19, noise: 0.8, dropAmmo: 10, magSize: 1, reloadTime: 1.25, sfx: 'crossbow', recoil: 0.75, flash: 0,
      card: {
        stage: 'ELITE', hp: '110', bg: 'linear-gradient(135deg,#192e20,#3d6e4c)',
        caption: 'Carbon Bolt Launcher • Range 19m • Silent',
        move: 'Silent Bolt', moveDmg: '110',
        desc: 'Dead-silent high-damage steel bolt — instant stealth takedowns at range.',
        drop: 'Random Guard Drop', weakness: 'Reload', resistance: 'Stealth', retreat: '0 Noise',
        flavor: 'Recurve tactical prod launching razor-tipped carbon bolts without a sound.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <path d="M18 45 L58 40 L58 52 L22 60 Z" fill="#2b333d" stroke="#111" stroke-width="2"/>
          <rect x="58" y="38" width="84" height="10" rx="2" fill="#3a4552" stroke="#111" stroke-width="2"/>
          <path d="M126 14 Q152 43 126 72" fill="none" stroke="#1f2833" stroke-width="5.5" stroke-linecap="round"/>
          <line x1="126" y1="14" x2="72" y2="43" stroke="#d5e3f0" stroke-width="1.6"/>
          <line x1="126" y1="72" x2="72" y2="43" stroke="#d5e3f0" stroke-width="1.6"/>
          <line x1="72" y1="43" x2="164" y2="43" stroke="#ffd166" stroke-width="2.5"/>
          <polygon points="168,43 158,38 158,48" fill="#e6eef8"/>
        </svg>`
      }
    },
    {
      id: 11, keyLabel: '=', name: 'Smoke Bomb', type: 'smoke', cooldown: 0.85, noise: 2.0, dropAmmo: 0,
      card: {
        stage: 'UTILITY', hp: '10s', bg: 'linear-gradient(135deg,#2c3642,#627387)',
        caption: 'Tactical Obscurant • 10s Cloud • Cover',
        move: 'Smoke Screen', moveDmg: 'COVER',
        desc: 'Deploys thick 3D smoke that completely blocks guard sightlines.',
        drop: 'Crates & Broker', weakness: 'Wind', resistance: 'Spotlights', retreat: '0 Noise',
        flavor: 'Pop the pin and vanish across Camp 14, Yalu, Tumen, or the DMZ.',
        svg: `<svg viewBox="0 0 180 90" xmlns="http://www.w3.org/2000/svg">
          <circle cx="52" cy="48" r="24" fill="rgba(220,232,245,0.35)"/><circle cx="132" cy="42" r="22" fill="rgba(220,232,245,0.3)"/>
          <rect x="74" y="24" width="32" height="52" rx="4" fill="#3f5946" stroke="#16241b" stroke-width="2.2"/>
          <rect x="74" y="42" width="32" height="12" fill="#e2ebf2"/>
          <rect x="84" y="14" width="12" height="10" fill="#7c8a99" stroke="#1e242c" stroke-width="1.8"/>
          <circle cx="72" cy="18" r="7" fill="none" stroke="#ffd166" stroke-width="2.5"/>
        </svg>`
      }
    },
  ];

  // Randomized guard weapon picker — guards carry DIFFERENT weapons every single run!
  function pickRandomGuardWeapon(kind) {
    if (kind === 'dog' || kind === 'snitch') return null;
    const pools = {
      patrol: [1, 2, 3, 4, 5, 6, 10],
      officer: [2, 3, 5, 6, 9, 10],
      heavy: [4, 6, 7, 8, 3],
      sniper: [9, 10, 3, 6],
    };
    const pool = pools[kind] || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // =========================================================================
  // POKEMON-STYLE WEAPON PROFILE TRADING CARD RENDERER
  // =========================================================================
  function buildWeaponCardHTML(w, opts = {}) {
    const isMini = !!opts.mini;
    const unlocked = state ? state.player.unlocked[w.id] : (w.id === 0 || w.id === 11);
    const equipped = state && state.player.weaponIdx === w.id;
    const ammoVal = state
      ? (w.id === 0 ? '∞' : w.magSize ? `${state.player.mag[w.id]}/${state.player.ammo[w.id]}` : state.player.ammo[w.id])
      : (w.id === 0 ? '∞' : w.id === 11 ? 2 : 0);
    const c = w.card;

    return `
      <div class="tcg-card ${isMini ? 'mini' : ''} ${!unlocked ? 'locked-card' : ''} ${equipped && !isMini ? 'equipped-card' : ''}" data-card-id="${w.id}">
        <div class="tcg-header">
          <span class="tcg-stage-pill">${c.stage}</span>
          <span class="tcg-name">${unlocked || isMini ? w.name : '??? LOCKED'}</span>
          <span class="tcg-hp"><small>DMG</small>${c.hp}</span>
        </div>
        <div class="tcg-art-frame" style="background:${c.bg};">
          ${c.svg}
          <span class="tcg-slot-badge">[${w.keyLabel || (w.id + 1)}]</span>
          <span class="tcg-ammo-chip">${unlocked ? (w.id === 0 ? '∞ MELEE' : 'AMMO ' + ammoVal) : 'LOCKED'}</span>
        </div>
        <div class="tcg-art-caption">${c.caption}</div>
        <div class="tcg-body">
          <div class="tcg-move-row">
            <span class="tcg-move-name">${c.move}</span>
            <span class="tcg-move-dmg">${c.moveDmg}</span>
          </div>
          <div class="tcg-move-desc">${c.desc}</div>
          ${!isMini ? `<div class="tcg-drop-note">${unlocked ? (equipped ? '✓ EQUIPPED' : 'CLICK TO EQUIP') : c.drop}</div>` : ''}
        </div>
        <div class="tcg-footer">
          <div class="tcg-stats-left">
            <div class="tcg-wr-row">
              <span>weakness <strong>${c.weakness}</strong></span>
              <span>resistance <strong>${c.resistance}</strong></span>
            </div>
            <div class="tcg-retreat">retreat <strong>${c.retreat}</strong></div>
          </div>
          <div class="tcg-flavor-box"><span>${c.flavor}</span></div>
        </div>
      </div>
    `;
  }

  let lastActiveCardKey = '';
  function renderActiveWeaponCard() {
    if (!state || !ui.activeWeaponCard) return;
    const w = WEAPONS[state.player.weaponIdx];
    const key = `${w.id}_${state.player.unlocked[w.id]}_${state.player.mag[w.id]}_${state.player.ammo[w.id]}`;
    if (key === lastActiveCardKey) return;
    lastActiveCardKey = key;
    ui.activeWeaponCard.innerHTML = buildWeaponCardHTML(w, { mini: true });
  }

  function renderCardsBinder() {
    if (!state || !ui.cardsGrid) return;
    const count = state.player.unlocked.filter(Boolean).length;
    ui.cardsCount.textContent = `${count}/${WEAPONS.length}`;
    ui.cardsGrid.innerHTML = WEAPONS.map(w => buildWeaponCardHTML(w, { mini: false })).join('');
    ui.cardsGrid.querySelectorAll('.tcg-card').forEach(cardEl => {
      cardEl.addEventListener('click', () => {
        const wid = parseInt(cardEl.dataset.cardId, 10);
        if (state.player.unlocked[wid]) {
          selectWeapon(wid);
          renderCardsBinder();
        } else {
          pushFeed(`Defeat a guard carrying ${WEAPONS[wid].name} to unlock this card!`, '#ff8c95');
        }
      });
    });
  }

  const ALLY_PRESETS = {
    scout: { role: 'Scout', icon: '👁️', color: '#4dd2ff', hp: 95, range: 8.5, fireRate: 1.0, dmg: 22, sprite: 'ally_scout' },
    fighter: { role: 'Fighter', icon: '🔫', color: '#f5b942', hp: 135, range: 12.5, fireRate: 0.5, dmg: 28, sprite: 'ally_fighter' },
    medic: { role: 'Medic', icon: '➕', color: '#3ddc84', hp: 100, range: 7.5, fireRate: 1.2, dmg: 18, sprite: 'ally_medic' },
    sapper: { role: 'Sapper', icon: '💣', color: '#ff9233', hp: 120, range: 9.0, fireRate: 0.72, dmg: 34, sprite: 'ally_sapper' },
  };

  // STRICT RULE: Broker Shop sells supplies, ammo for unlocked guns, armor & allies — NEVER weapons!
  const SHOP_CATALOG = [
    { id: 'ammo_pack', icon: '🔸', name: 'Ammo Refill Pack', desc: 'Adds ammo to ALL weapons you looted from guards', cost: 45, type: 'ammo_all' },
    { id: 'smoke', icon: '💨', name: 'Smoke Bombs x2', desc: 'Blinds guards & river/DMZ watchtowers!', cost: 35, type: 'smoke', qty: 2 },
    { id: 'medkit', icon: '🩹', name: 'Field Medkit', desc: 'Press [H] to restore +45 HP', cost: 35, type: 'medkit' },
    { id: 'armor', icon: '🛡️', name: 'Kevlar Vest', desc: '+30 Max HP & heal +30 HP', cost: 105, type: 'armor' },
    { id: 'hire_scout', icon: '👁️', name: 'Hire Guide (Scout)', desc: 'Reveals crates, landmines & guards on minimap', cost: 80, type: 'ally', allyType: 'scout' },
    { id: 'hire_fighter', icon: '🎖️', name: 'Hire Resistance Fighter', desc: 'Suppresses watchtower guards across river/DMZ', cost: 105, type: 'ally', allyType: 'fighter' },
    { id: 'hire_medic', icon: '➕', name: 'Hire Underground Medic', desc: 'Auto-heals you every few seconds', cost: 90, type: 'ally', allyType: 'medic' },
    { id: 'hire_sapper', icon: '💣', name: 'Hire Sapper (Mine Defuser)', desc: 'Automatically disarms nearby DMZ landmines + shotgun fire', cost: 100, type: 'ally', allyType: 'sapper' },
  ];

  const ALLY_NAMES = ['Min-Jun', 'Soo-Jin', 'Tae-Ho', 'Hana', 'Ji-Hoon', 'Yuna', 'Dong-Hyun', 'Seo-Yeon'];
  let allyNameIdx = 0;
  function nextAllyName() { return ALLY_NAMES[allyNameIdx++ % ALLY_NAMES.length]; }

  // =========================================================================
  // 4 DISTINCT VILLAGE MAPS (WITH ENTERABLE HOUSES!) + 3 DISTINCT CROSSING MAPS
  // Floor Grid Legend:
  //   0 = earth/snow    1 = dirt road    2 = INDOOR WOOD PLANK FLOOR (Enterable House!)
  //   6 = deep river    7 = sandbar/ice  8 = freedom shore    9 = tall grass meadow
  // =========================================================================
  function parseGrid(rows) {
    const H = rows.length;
    const W = rows[0].length;
    const grid = [];
    for (let y = 0; y < H; y++) {
      const row = [];
      for (let x = 0; x < W; x++) {
        const ch = rows[y][x];
        row.push(ch === '.' ? 0 : parseInt(ch, 10));
      }
      grid.push(row);
    }
    return { W, H, grid };
  }

  function paintRect(grid, x0, y0, x1, y1, val) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) grid[y][x] = val;
      }
    }
  }

  function makeEnemy(x, y, kind, waypoints, opts = {}) {
    const isHeavy = kind === 'heavy';
    const isOfficer = kind === 'officer';
    const isSniper = kind === 'sniper';
    const isDog = kind === 'dog';
    const isSnitch = kind === 'snitch';
    const ds = getDifficultyScale();
    const hpMult = Math.min(1.85, 0.85 + ds * 0.25);
    const spdMult = Math.min(1.40, 0.90 + ds * 0.14);
    // Guards ALWAYS roll a randomized weapon from their tier pool every single run!
    const rolledWeapon = pickRandomGuardWeapon(kind);
    const baseHp = isHeavy ? 135 : isOfficer ? 100 : isSniper ? 85 : isDog ? 52 : isSnitch ? 48 : 75;
    const scaledHp = Math.round(baseHp * hpMult);
    return {
      x, y, r: isDog ? 0.28 : 0.34,
      kind,
      carryWeapon: rolledWeapon,
      hp: scaledHp,
      maxHp: scaledHp,
      speed: (isDog ? 2.25 : isSnitch ? 1.55 : isHeavy ? 1.4 : 1.72) * spdMult,
      chaseSpeed: (isDog ? 3.75 : isHeavy ? 2.25 : 2.68) * spdMult,
      angle: Math.PI / 2,
      waypoints,
      wpIdx: 0,
      state: 'patrol',
      alertTimer: 0,
      fireCd: rand(0.45, 1.05) / Math.min(1.5, ds),
      aimTimer: 0,
      muzzleTimer: 0,
      hitFlash: 0,
      targetX: x,
      targetY: y,
      visionRange: (opts.visionRange || (isSniper ? 17.5 : isHeavy ? 11.2 : isDog ? 10.2 : 9.2)) * Math.min(1.3, 0.92 + ds * 0.12),
      visionFov: opts.visionFov || (isDog ? 1.05 : 0.72),
      bribeCost: opts.bribeCost || (isOfficer ? 85 : isSnitch ? 35 : 0),
      stationaryRiverGuard: opts.stationaryRiverGuard || false,
    };
  }

  function spawnWanderers(grid, W, H, count, yMin, yMax) {
    const sprites = ['wanderer_a', 'wanderer_b', 'wanderer_c'];
    const labels = ['Villager', 'Worker', 'Detainee', 'Resident'];
    const list = [];
    for (let tries = 0; tries < 220 && list.length < count; tries++) {
      const rx = Math.floor(rand(2, W - 2));
      const ry = Math.floor(rand(yMin, yMax));
      if (grid[ry] && grid[ry][rx] === 0) {
        const wx = rx + 0.5, wy = ry + 0.5;
        if (list.every(o => dist(o.x, o.y, wx, wy) > 2.2)) {
          list.push({
            x: wx, y: wy, r: 0.28,
            tx: wx, ty: wy,
            speed: rand(0.95, 1.45),
            pauseTimer: rand(0.5, 2.8),
            sprite: sprites[list.length % sprites.length],
            label: labels[list.length % labels.length],
          });
        }
      }
    }
    return list;
  }

  function buildStage(stageIdx) {
    if (stageIdx === 0) {
      // =====================================================================
      // STAGE 1: 4 COMPLETELY DIFFERENT VILLAGES BY NAME, SIZE & DATE!
      //   - village -> Kaechon Camp 14      (28x28 Large)   Jan 2, 2005
      //   - yalu    -> Sinuiju West Outpost (22x22 Compact) Nov 14, 1998
      //   - tumen   -> Hoeryong Timber Camp (26x20 Wide)    Feb 19, 2011
      //   - dmz     -> Kaesong Garrison     (20x26 Long)    Oct 7, 2017
      // =====================================================================
      if (selectedRiver === 'village' || selectedRiver === 'story') {
        // ===================================================================
        // MAP 1A: HUGE 56×56 KAECHON CAMP 14 — 4 SEPARATED DISTRICTS!
        //   NW: ⛓️ Interrogation & Torture Room Block
        //   NE: 🏫 Camp 14 Indoctrination School
        //   SW: 🌾 Huge Prison Labor Farm, Crop Fields & Barn
        //   SE: 🏠 5 Separated Detainee Houses with Yards & Alleys
        // ===================================================================
        const W = 56, H = 56;
        const grid = Array.from({ length: H }, () => Array(W).fill(0));
        const floorGrid = Array.from({ length: H }, () => Array(W).fill(0));

        // Outer electric perimeter fence (wall 2) + North Freedom Exit (wall 5) + Inner Gate Fence (y=6, wall 4)
        for (let x = 0; x < W; x++) { grid[0][x] = 2; grid[H - 1][x] = 2; grid[6][x] = 2; }
        for (let y = 0; y < H; y++) { grid[y][0] = 2; grid[y][W - 1] = 2; }
        for (let x = 26; x <= 29; x++) { grid[0][x] = 5; grid[6][x] = 4; }

        // Wide separating boulevards & district roads (floor 1)
        paintRect(floorGrid, 25, 1, 30, 53, 1);  // Central N-S Boulevard (6 tiles wide!)
        paintRect(floorGrid, 2, 25, 53, 29, 1);  // Central E-W Highway (5 tiles wide!)
        paintRect(floorGrid, 2, 7, 53, 8, 1);    // North Perimeter Service Road
        paintRect(floorGrid, 2, 19, 53, 20, 1);  // Upper Cross Road
        paintRect(floorGrid, 2, 34, 53, 35, 1);  // Lower Cross Road
        paintRect(floorGrid, 33, 34, 34, 53, 1); // Housing Village Main Street
        paintRect(floorGrid, 42, 36, 44, 53, 1); // Housing Village Center Alley
        paintRect(floorGrid, 34, 44, 53, 46, 1); // Housing Village Cross Alley
        paintRect(floorGrid, 22, 34, 24, 53, 1); // Farm Delivery Lane
        paintRect(floorGrid, 3, 43, 23, 44, 1);  // Farm Tractor Track

        const makeRoom = (x1, y1, x2, y2, wallId, floorId, doors) => {
          for (let x = x1; x <= x2; x++) { grid[y1][x] = wallId; grid[y2][x] = wallId; }
          for (let y = y1; y <= y2; y++) { grid[y][x1] = wallId; grid[y][x2] = wallId; }
          for (let y = y1 + 1; y < y2; y++) {
            for (let x = x1 + 1; x < x2; x++) { grid[y][x] = 0; floorGrid[y][x] = floorId; }
          }
          for (const [dx, dy] of doors) { grid[dy][dx] = 0; floorGrid[dy][dx] = floorId; }
        };

        // 1. NW DISTRICT: ⛓️ INTERROGATION & TORTURE COMPOUND (wall 11, blood-stained concrete floor 14)
        makeRoom(3, 9, 14, 18, 11, 14, [[8, 18], [9, 18], [14, 13], [14, 14]]);
        // Internal Torture Chamber divider wall with wide open doorway (y=13..14)
        for (let y = 10; y <= 17; y++) { if (y !== 13 && y !== 14) grid[y][8] = 11; }
        // Separate Warden Interrogation Office across courtyard
        makeRoom(17, 10, 22, 15, 11, 14, [[19, 15], [20, 15]]);

        // 2. NE DISTRICT: 🏫 CAMP 14 INDOCTRINATION SCHOOL (wall 10, wood floor 2)
        makeRoom(37, 9, 51, 17, 10, 2, [[43, 17], [44, 17], [37, 13], [37, 14]]);
        // Internal classroom divider (leaves hallway y=14..16 open between West & East Classrooms!)
        for (let y = 10; y <= 13; y++) grid[y][44] = 10;
        // Paved schoolyard + separate Study Hall outbuilding
        paintRect(floorGrid, 35, 18, 52, 19, 1);
        makeRoom(36, 20, 42, 24, 10, 2, [[38, 20], [39, 20], [36, 22]]);

        // 3. SW DISTRICT: 🌾 HUGE PRISON LABOR FARM, PLOWED CROP FIELDS & SEPARATE BARN/SHED
        paintRect(floorGrid, 3, 36, 21, 42, 13); // Huge North Plowed Crop Field
        paintRect(floorGrid, 3, 45, 12, 52, 13); // Huge South Plowed Crop Field
        // Tall Grass crop cover strips inside the farm fields
        paintRect(floorGrid, 4, 37, 8, 41, 9);
        paintRect(floorGrid, 14, 37, 19, 41, 9);
        paintRect(floorGrid, 4, 47, 10, 51, 9);
        // Separate Wooden Farm Barn (wall 12) + Separate Tool Shed (wall 12)
        makeRoom(14, 45, 21, 52, 12, 2, [[17, 45], [18, 45], [21, 48], [21, 49]]);
        makeRoom(4, 30, 10, 34, 12, 2, [[6, 34], [7, 34]]);

        // 4. SE DISTRICT: 🏠 5 COMPLETELY SEPARATED ENTERABLE DETAINEE HOUSES (wall 1, wood floor 2)
        makeRoom(35, 47, 40, 52, 1, 2, [[37, 47], [38, 47]]);                // House 1: Informant House
        makeRoom(46, 47, 52, 52, 1, 2, [[48, 47], [49, 47]]);                // House 2: East Family House
        makeRoom(35, 38, 40, 43, 1, 2, [[37, 43], [38, 43], [40, 40]]);      // House 3: Camp Sickbay House
        makeRoom(46, 38, 52, 43, 1, 2, [[48, 43], [49, 43], [46, 40]]);      // House 4: Mechanic's Workshop
        makeRoom(41, 30, 47, 35, 1, 2, [[43, 35], [44, 35]]);                // House 5: North Detainee Dorm

        // Central & Perimeter Tall Grass Hiding Fields (floor 9) + Sandbagged Military Trenches (floor 10, wall 8)
        paintRect(floorGrid, 20, 21, 24, 24, 9);
        paintRect(floorGrid, 31, 21, 34, 24, 9);
        paintRect(floorGrid, 46, 21, 52, 24, 9);
        paintRect(floorGrid, 3, 21, 10, 24, 9);
        paintRect(floorGrid, 6, 4, 49, 4, 10);   // North Kill Zone Trench
        paintRect(floorGrid, 18, 24, 37, 24, 10); // Central North Trench
        paintRect(floorGrid, 18, 30, 37, 30, 10); // Central South Trench
        for (const [sx, sy] of [[21, 4], [34, 4], [22, 24], [33, 24], [22, 30], [33, 30]]) grid[sy][sx] = 8;

        // Scenic pines & rugged granite mountain crags (wall 13, 2.35x tall!) in open margins
        for (const [tx, ty] of [[2, 30], [2, 35], [53, 30], [53, 36], [53, 53], [2, 53], [24, 14], [32, 14]]) grid[ty][tx] = 3;
        // Solid mountain rock outcrops inside Camp 14's perimeter ridges (avoiding all roads, buildings & patrols!)
        const rockCrags = [
          [2, 2], [3, 2], [4, 2], [2, 3], [3, 3],                 // NW Perimeter Mountain Base
          [51, 2], [52, 2], [53, 2], [52, 3], [53, 3],            // NE Perimeter Mountain Base
          [12, 22], [13, 22], [12, 23],                           // Central-West Crag between Torture & Farm
          [53, 12], [53, 13], [53, 22], [53, 23],                 // East School Ridge Crags
          [2, 41], [2, 42], [2, 49], [2, 50],                     // West Farm Mountain Base
          [53, 44], [53, 45], [53, 50], [53, 51],                 // East Village Foothill Crags
        ];
        for (const [rx, ry] of rockCrags) grid[ry][rx] = 13;

        // Walkable Rolling Pine Hills painted onto terrain (floorGrid = 15 rocky alpine meadow!)
        paintRect(floorGrid, 14, 21, 19, 24, 15);  // West Overlook Hill (overlooks Torture & Farm!)
        paintRect(floorGrid, 44, 21, 51, 24, 15);  // East Pine Hill (overlooks School & Houses!)
        paintRect(floorGrid, 15, 52, 21, 54, 15);  // South-West Entrance Hill
        paintRect(floorGrid, 33, 52, 41, 54, 15);  // South-East Entrance Hill
        paintRect(floorGrid, 5, 1, 13, 3, 15);     // North-West Valley Ridge Hill
        paintRect(floorGrid, 42, 1, 50, 3, 15);    // North-East Valley Ridge Hill
        paintRect(floorGrid, 21, 16, 24, 18, 15);  // Mid-North Overlook Hill

        return {
          grid, W, H,
          floorGrid,
          isRiverStage: false,
          meta: {
            badge: selectedRiver === 'story' ? 'CH 1/6 • CAMP 14 (HUGE 56×56)' : 'CAMP 14 (HUGE 56×56)',
            name: 'Kaechon Camp 14',
            date: 'Jan 2, 2005',
            desc: selectedRiver === 'story'
              ? 'CHAPTER 1: Huge 56×56 Camp 14 in the Kaechon Mountains! Climb pine hills for high ground, explore the separated School, Farm, Torture Room & Houses, and break out north!'
              : 'JAN 2, 2005 • Massive 56×56 Mountain Valley Compound — Climbable Hills, Towering Kaechon Mountains, School, Labor Farm, Torture Room & 5 Separated Detainee Houses!',
          },
          // Walkable 3D terrain hills (smoothly raise your camera elevation as you climb up them!)
          hills: [
            { x: 16.5, y: 22.5, rx: 4.5, ry: 2.8, height: 0.78 }, // West Overlook Hill
            { x: 47.5, y: 22.5, rx: 5.0, ry: 2.8, height: 0.82 }, // East Pine Hill
            { x: 18.0, y: 53.0, rx: 4.5, ry: 2.4, height: 0.68 }, // South-West Entrance Ridge
            { x: 37.0, y: 53.0, rx: 5.2, ry: 2.4, height: 0.72 }, // South-East Entrance Ridge
            { x: 9.0,  y: 2.5,  rx: 5.5, ry: 2.5, height: 0.76 }, // North-West Valley Ridge
            { x: 46.0, y: 2.5,  rx: 5.5, ry: 2.5, height: 0.76 }, // North-East Valley Ridge
            { x: 22.5, y: 17.0, rx: 2.8, ry: 2.2, height: 0.56 }, // Mid-North Overlook Hill
          ],
          // Towering 3D Multi-Faceted Mountains & Rocky Hills (both INSIDE Camp 14 and ringing the Kaechon Valley!)
          mountains: [
            // Inside-Camp 14 3D Mountains & Rocky Hills
            { x: 3.0,  y: 2.6,  radius: 2.9, height: 6.2, snowCap: true,  seed: 1.1 },
            { x: 52.5, y: 2.6,  radius: 3.1, height: 6.6, snowCap: true,  seed: 2.4 },
            { x: 12.8, y: 22.6, radius: 2.2, height: 3.8, isHill: true,   seed: 3.7 },
            { x: 53.2, y: 12.5, radius: 2.4, height: 5.0, snowCap: true,  seed: 4.2 },
            { x: 53.2, y: 22.5, radius: 2.2, height: 3.6, isHill: true,   seed: 5.1 },
            { x: 2.4,  y: 41.5, radius: 2.4, height: 4.8, snowCap: true,  seed: 6.3 },
            { x: 2.4,  y: 49.5, radius: 2.2, height: 3.9, isHill: true,   seed: 7.2 },
            { x: 53.4, y: 44.5, radius: 2.3, height: 4.4, snowCap: false, seed: 8.5 },
            { x: 53.4, y: 50.8, radius: 2.2, height: 3.5, isHill: true,   seed: 9.1 },
            // Towering Kaechon Valley 3D Alpine Peaks ringing Camp 14 right beyond the electric fences!
            { x: 10.0, y: -6.5, radius: 9.5, height: 14.5, snowCap: true, backdrop: true, seed: 1.5 },
            { x: 28.0, y: -9.0, radius: 11.5, height: 17.5, snowCap: true, backdrop: true, seed: 2.9 },
            { x: 46.0, y: -6.5, radius: 9.8, height: 15.0, snowCap: true, backdrop: true, seed: 4.4 },
            { x: -6.5, y: 14.0, radius: 8.5, height: 13.0, snowCap: true, backdrop: true, seed: 5.8 },
            { x: -6.5, y: 38.0, radius: 9.0, height: 13.8, snowCap: true, backdrop: true, seed: 7.1 },
            { x: 62.5, y: 15.0, radius: 8.8, height: 13.5, snowCap: true, backdrop: true, seed: 8.3 },
            { x: 62.5, y: 40.0, radius: 9.2, height: 14.0, snowCap: true, backdrop: true, seed: 9.7 },
            { x: 14.0, y: 63.0, radius: 9.0, height: 12.8, snowCap: true, backdrop: true, seed: 10.4 },
            { x: 42.0, y: 63.0, radius: 9.2, height: 13.2, snowCap: true, backdrop: true, seed: 11.6 },
          ],
          mapLabels: [
            { x: 11, y: 14, text: 'TORTURE', color: '#ff6b78' },
            { x: 44, y: 14, text: 'SCHOOL', color: '#ffd166' },
            { x: 11, y: 44, text: 'FARM', color: '#5ef2a5' },
            { x: 44, y: 44, text: 'HOUSES', color: '#9ee8ff' },
            { x: 17, y: 23, text: '⛰️ HILL', color: '#b8e89e' },
            { x: 48, y: 23, text: '⛰️ HILL', color: '#b8e89e' },
          ],
          signs: [
            { x: 11.5, y: 19.5, label: '⛓️ TORTURE ROOM & CELLBLOCK', color: '#ff5a69' },
            { x: 35.5, y: 18.5, label: '🏫 CAMP 14 SCHOOL', color: '#ffd166' },
            { x: 22.5, y: 42.5, label: '🌾 PRISON LABOR FARM', color: '#5ef2a5' },
            { x: 33.5, y: 45.5, label: '🏠 DETAINEE HOUSES', color: '#9ee8ff' },
            { x: 27.5, y: 7.5, label: '⚡ NORTH ELECTRIC FENCE', color: '#ff8c42' },
          ],
          spawn: { x: 28.0, y: 52.5, angle: -Math.PI / 2 },
          exitPos: { x: 28.0, y: 1.2 },
          tallGrass: [
            { x: 6.0, y: 39.0 }, { x: 16.5, y: 39.0 }, { x: 7.0, y: 49.0 },
            { x: 22.0, y: 22.5 }, { x: 32.5, y: 22.5 }, { x: 49.0, y: 22.5 },
            { x: 6.5, y: 22.5 }, { x: 23.0, y: 50.5 }, { x: 32.5, y: 50.5 },
            { x: 15.0, y: 7.5 }, { x: 40.5, y: 7.5 },
          ],
          mines: [],
          hideSpots: [
            { x: 6.0, y: 14.0, r: 2.2, name: '⛓️ Torture Room (Indoors)' },
            { x: 11.5, y: 14.0, r: 2.2, name: 'Interrogation Wing (Indoors)' },
            { x: 19.5, y: 12.5, r: 1.8, name: 'Warden Office (Indoors)' },
            { x: 40.5, y: 13.5, r: 2.6, name: '🏫 School West Classroom (Indoors)' },
            { x: 47.5, y: 13.5, r: 2.6, name: '🏫 School East Classroom (Indoors)' },
            { x: 39.0, y: 22.0, r: 1.8, name: '🏫 School Study Hall (Indoors)' },
            { x: 17.5, y: 48.5, r: 2.6, name: '🌾 Farm Barn (Indoors)' },
            { x: 7.0, y: 32.2, r: 1.8, name: '🌾 Farm Tool Shed (Indoors)' },
            { x: 37.5, y: 49.5, r: 1.9, name: '🏠 Informant House (Indoors)' },
            { x: 49.0, y: 49.5, r: 2.0, name: '🏠 East Family House (Indoors)' },
            { x: 37.5, y: 40.5, r: 1.9, name: '🏠 Sickbay House (Indoors)' },
            { x: 49.0, y: 40.5, r: 2.0, name: '🏠 Mechanic House (Indoors)' },
            { x: 44.0, y: 32.5, r: 2.0, name: '🏠 North Detainee House (Indoors)' },
          ],
          brokers: [
            { x: 37.5, y: 50.0, name: 'Camp 14 Informant (Housing Village)' },
          ],
          npcs: [
            { x: 41.0, y: 14.8, kind: 'prisoner', name: 'Teacher Han (School)', used: false, tip: 'Teacher Han whispers: "Supplies are hidden in the School, Farm Barn, Torture Block & Houses — take $50!"', rewardMoney: 50 },
            { x: 8.5, y: 32.5, kind: 'prisoner', name: 'Farm Worker Kim', used: false, tip: 'Worker Kim whispers: "Hide in the Farm Barn or Crop Rows during night curfew — take $45!"', rewardMoney: 45 },
            { x: 49.5, y: 40.2, kind: 'mechanic', name: 'Camp Mechanic (Houses)', used: false, cost: 40 },
            { x: 37.2, y: 40.2, kind: 'doctor', name: 'Sickbay Nurse (Houses)', used: false },
          ],
          wanderers: spawnWanderers(grid, W, H, 18, 9, 52),
          crates: [
            { x: 5.5, y: 16.5, opened: false, isSupply: true, loot: { money: 85, medkit: 1, smoke: 1, text: '⛓️ Torture Block Supply! (+$85, Medkit & Smoke)' } },
            { x: 39.5, y: 11.5, opened: false, isSupply: true, loot: { money: 75, smoke: 2, text: '🏫 School Classroom Supply! (+$75 & 2 Smoke)' } },
            { x: 16.0, y: 49.5, opened: false, isSupply: true, loot: { money: 70, medkit: 1, text: '🌾 Farm Barn Supply! (+$70 & Medkit)' } },
            { x: 50.0, y: 50.0, opened: false, isSupply: true, loot: { money: 65, smoke: 2, text: '🏠 Family House Supply! (+$65 & 2 Smoke)' } },
            { x: 38.8, y: 39.5, opened: false, isSupply: true, loot: { money: 70, medkit: 1, text: '🏠 Sickbay House Supply! (+$70 & Medkit)' } },
            { x: 48.5, y: 15.2, opened: false, isSupply: true, loot: { money: 80, smoke: 2, text: '🏫 East Schoolroom Supply! (+$80 & 2 Smoke)' } },
          ],
          chests: [
            { x: 12.2, y: 11.2, opened: false, loot: { money: 140, ammoAll: true, smoke: 2, text: '💰 TORTURE ARMORY CHEST: +$140, Ammo & 2 Smoke!' } },
            { x: 19.5, y: 11.8, opened: false, loot: { money: 110, armor: 15, text: '💰 WARDEN LOCKBOX: +$110 & +15 Armor!' } },
            { x: 49.0, y: 11.2, opened: false, loot: { money: 125, medkit: 1, smoke: 2, text: '💰 SCHOOL VAULT CHEST: +$125, Medkit & 2 Smoke!' } },
            { x: 5.5, y: 32.0, opened: false, loot: { money: 105, armor: 15, text: '💰 FARM SHED CHEST: +$105 & +15 Armor!' } },
            { x: 39.0, y: 50.5, opened: false, loot: { money: 95, medkit: 1, smoke: 1, text: '💰 INFORMANT CHEST: +$95, Medkit & Smoke!' } },
            { x: 45.5, y: 31.5, opened: false, loot: { money: 120, ammoAll: true, text: '💰 DORM LOCKBOX: +$120 & Full Ammo!' } },
          ],
          pickups: [
            { x: 28.0, y: 45.0, kind: 'money', amount: 35 },
            { x: 28.0, y: 32.0, kind: 'money', amount: 40 },
            { x: 28.0, y: 17.0, kind: 'money', amount: 45 },
            { x: 17.5, y: 47.0, kind: 'money', amount: 40 },
            { x: 43.5, y: 18.5, kind: 'money', amount: 45 },
          ],
          hostages: [
            { x: 5.5, y: 11.5, allyType: 'fighter', name: 'Tae-Ho (Torture Room)', rescued: false },
            { x: 19.5, y: 49.5, allyType: 'medic', name: 'Soo-Jin (Farm Barn)', rescued: false },
            { x: 44.0, y: 32.2, allyType: 'scout', name: 'Min-Jun (Detainee House)', rescued: false },
          ],
          watchtowers: [
            { x: 16.5, y: 4.0, baseAngle: Math.PI * 0.44, sweepArc: 0.95, sweepSpeed: 0.65, phase: 0, range: 13.0 },
            { x: 39.5, y: 4.0, baseAngle: Math.PI * 0.56, sweepArc: 0.95, sweepSpeed: 0.72, phase: 2.1, range: 13.0 },
            { x: 15.5, y: 20.5, baseAngle: Math.PI * 0.28, sweepArc: 0.9, sweepSpeed: 0.60, phase: 1.1, range: 11.5 },
            { x: 34.0, y: 15.5, baseAngle: Math.PI * 0.72, sweepArc: 0.9, sweepSpeed: 0.66, phase: 2.8, range: 11.5 },
            { x: 22.5, y: 31.5, baseAngle: Math.PI * 0.32, sweepArc: 0.9, sweepSpeed: 0.58, phase: 0.7, range: 11.0 },
            { x: 33.5, y: 31.5, baseAngle: Math.PI * 0.68, sweepArc: 0.9, sweepSpeed: 0.64, phase: 3.3, range: 11.0 },
          ],
          enemies: [
            // South Boulevard & Housing Village Patrols
            makeEnemy(27.5, 44.5, 'patrol', [{ x: 25.5, y: 44.5 }, { x: 30.5, y: 44.5 }]),
            makeEnemy(33.5, 48.0, 'patrol', [{ x: 33.5, y: 40.0 }, { x: 33.5, y: 52.0 }]),
            makeEnemy(43.0, 45.0, 'snitch', [{ x: 36.0, y: 45.0 }, { x: 50.0, y: 45.0 }], { bribeCost: 35 }),
            makeEnemy(43.0, 36.5, 'patrol', [{ x: 36.0, y: 36.5 }, { x: 50.0, y: 36.5 }]),
            // SW Prison Labor Farm Patrols & Guard Hound
            makeEnemy(12.5, 43.5, 'patrol', [{ x: 4.5, y: 43.5 }, { x: 22.0, y: 43.5 }]),
            makeEnemy(12.0, 35.0, 'dog', [{ x: 5.0, y: 35.0 }, { x: 21.0, y: 35.0 }]),
            makeEnemy(23.0, 46.0, 'officer', [{ x: 23.0, y: 37.0 }, { x: 23.0, y: 51.0 }], { bribeCost: 80 }),
            makeEnemy(7.5, 40.0, 'snitch', [{ x: 4.0, y: 40.0 }, { x: 18.0, y: 40.0 }], { bribeCost: 35 }),
            // Central Crossroads Highway Guards
            makeEnemy(16.0, 27.0, 'patrol', [{ x: 6.0, y: 27.0 }, { x: 24.0, y: 27.0 }]),
            makeEnemy(39.0, 27.0, 'patrol', [{ x: 31.0, y: 27.0 }, { x: 50.0, y: 27.0 }]),
            makeEnemy(28.0, 27.0, 'officer', [{ x: 24.0, y: 27.0 }, { x: 32.0, y: 27.0 }], { bribeCost: 85 }),
            makeEnemy(28.0, 32.5, 'dog', [{ x: 23.0, y: 32.5 }, { x: 32.0, y: 32.5 }]),
            // NW Interrogation & Torture Block Guards (Heavy Security!)
            makeEnemy(11.0, 14.0, 'heavy', [{ x: 9.5, y: 11.5 }, { x: 12.5, y: 16.5 }]),
            makeEnemy(15.5, 14.0, 'officer', [{ x: 15.5, y: 10.5 }, { x: 15.5, y: 18.5 }], { bribeCost: 95 }),
            makeEnemy(9.0, 20.0, 'patrol', [{ x: 4.0, y: 20.0 }, { x: 16.0, y: 20.0 }]),
            makeEnemy(19.5, 17.5, 'dog', [{ x: 16.0, y: 17.5 }, { x: 23.5, y: 17.5 }]),
            // NE Camp 14 School Patrols
            makeEnemy(43.5, 18.5, 'patrol', [{ x: 36.5, y: 18.5 }, { x: 51.0, y: 18.5 }]),
            makeEnemy(44.5, 22.0, 'snitch', [{ x: 43.5, y: 19.5 }, { x: 50.0, y: 23.5 }], { bribeCost: 35 }),
            makeEnemy(35.0, 13.0, 'heavy', [{ x: 35.0, y: 9.5 }, { x: 35.0, y: 17.5 }]),
            // North Perimeter Fence & Kill Zone Defenders
            makeEnemy(14.0, 7.5, 'patrol', [{ x: 6.0, y: 7.5 }, { x: 22.0, y: 7.5 }]),
            makeEnemy(42.0, 7.5, 'heavy', [{ x: 34.0, y: 7.5 }, { x: 50.0, y: 7.5 }]),
            makeEnemy(28.0, 8.0, 'officer', [{ x: 24.5, y: 8.0 }, { x: 31.5, y: 8.0 }], { bribeCost: 95 }),
            makeEnemy(22.0, 2.5, 'sniper', [{ x: 16.0, y: 2.5 }, { x: 26.0, y: 2.5 }]),
            makeEnemy(34.0, 2.5, 'sniper', [{ x: 30.0, y: 2.5 }, { x: 40.0, y: 2.5 }]),
          ],
          gateOpen: false,
        };
      } else if (selectedRiver === 'yalu') {
        // MAP 1B: SINUIJU WEST OUTPOST — COMPACT 22x22 RIVERSIDE TOWN — NOV 14, 1998
        const wallRows = [
          '2222222225555222222222',
          '2....................2',
          '2....................2',
          '2222222224444222222222',
          '2....................2',
          '2.11111........11111.2',
          '2.1................1.2',
          '2.1...1........1...1.2',
          '2.11111........11111.2',
          '2....................2',
          '2....................2',
          '2.11111...33...11111.2',
          '2.1...1........1...1.2',
          '2.1................1.2',
          '2.1...1........1...1.2',
          '2.11111........11111.2',
          '2....................2',
          '2....................2',
          '2....................2',
          '2....................2',
          '2....................2',
          '2222222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 22 }, () => Array(22).fill(0));
        paintRect(floorGrid, 9, 1, 12, 20, 1);
        paintRect(floorGrid, 7, 12, 8, 16, 9);
        paintRect(floorGrid, 13, 12, 14, 16, 9);
        paintRect(floorGrid, 7, 5, 8, 9, 9);
        paintRect(floorGrid, 13, 5, 14, 9, 9);
        // 4 Enterable Riverside Cottages
        paintRect(floorGrid, 3, 12, 5, 14, 2);
        paintRect(floorGrid, 16, 12, 18, 14, 2);
        paintRect(floorGrid, 3, 6, 5, 7, 2);
        paintRect(floorGrid, 16, 6, 18, 7, 2);

        return {
          ...parsedW,
          floorGrid,
          isRiverStage: false,
          meta: {
            badge: 'STAGE 1/2 (22×22)',
            name: 'Sinuiju Outpost',
            date: 'Nov 14, 1998',
            desc: 'NOV 14, 1998 • Compact 22×22 Riverside Outpost — Gather 3 supplies in cottages, hide at night, then cross the Yalu River!',
          },
          spawn: { x: 11.0, y: 19.5, angle: -Math.PI / 2 },
          exitPos: { x: 11.0, y: 1.2 },
          tallGrass: [
            { x: 7.5, y: 15.2 }, { x: 14.2, y: 15.2 }, { x: 7.5, y: 7.2 }, { x: 14.2, y: 7.2 },
            { x: 6.5, y: 18.2 }, { x: 15.5, y: 18.2 }
          ],
          mines: [],
          hideSpots: [
            { x: 4.5, y: 13.5, r: 1.5, name: 'West Cottage (Indoors)' },
            { x: 17.5, y: 13.5, r: 1.5, name: 'East Cottage (Indoors)' },
            { x: 4.5, y: 6.8, r: 1.5, name: 'NW Safe House (Indoors)' },
            { x: 17.5, y: 6.8, r: 1.5, name: 'NE Guard Hut (Indoors)' },
          ],
          brokers: [{ x: 4.0, y: 14.2, name: 'Sinuiju Smuggler (Indoors)' }],
          npcs: [
            { x: 17.2, y: 14.2, kind: 'prisoner', name: 'Fisherman Seo', used: false, tip: 'Fisherman Seo: "The Yalu bridge is broken — use the island hut! Take $35."', rewardMoney: 35 },
            { x: 4.2, y: 6.8, kind: 'doctor', name: 'Outpost Nurse', used: false },
            { x: 17.5, y: 6.8, kind: 'mechanic', name: 'Dock Mechanic', used: false, cost: 40 },
          ],
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 6, 4, 19),
          crates: [
            { x: 4.5, y: 12.6, opened: false, isSupply: true, loot: { money: 55, smoke: 2, text: 'Cottage Supply 1! (+$55 & 2 Smoke)' } },
            { x: 17.5, y: 12.6, opened: false, isSupply: true, loot: { money: 60, medkit: 1, text: 'Cottage Supply 2! (+$60 & Medkit)' } },
            { x: 5.2, y: 6.5, opened: false, isSupply: true, loot: { money: 75, smoke: 2, text: 'Safe House Supply 3! (+$75 & 2 Smoke)' } },
            { x: 16.8, y: 6.5, opened: false, isSupply: true, loot: { money: 85, medkit: 1, text: 'Guard Hut Supply! (+$85 & Medkit)' } },
          ],
          chests: [
            { x: 3.5, y: 13.2, opened: false, loot: { money: 95, armor: 15, text: '💰 DOCK CHEST: +$95 & +15 Armor!' } },
            { x: 18.2, y: 7.4, opened: false, loot: { money: 120, ammoAll: true, smoke: 2, text: '💰 OUTPOST CHEST: +$120, Ammo & 2 Smoke!' } },
          ],
          pickups: [
            { x: 11.0, y: 17.2, kind: 'money', amount: 30 },
            { x: 11.0, y: 9.8, kind: 'money', amount: 40 },
          ],
          hostages: [
            { x: 17.2, y: 12.8, allyType: 'scout', name: 'Min-Jun', rescued: false },
            { x: 3.5, y: 7.4, allyType: 'fighter', name: 'Tae-Ho', rescued: false },
          ],
          enemies: [
            makeEnemy(10.5, 16.2, 'patrol', [{ x: 7.5, y: 16.2 }, { x: 14.5, y: 16.2 }]),
            makeEnemy(11.0, 10.2, 'officer', [{ x: 7.5, y: 10.2 }, { x: 14.5, y: 10.2 }], { bribeCost: 65 }),
            makeEnemy(11.0, 8.2, 'dog', [{ x: 8.5, y: 8.2 }, { x: 13.5, y: 8.2 }]),
            makeEnemy(8.5, 4.5, 'patrol', [{ x: 4.5, y: 4.5 }, { x: 11.5, y: 4.5 }]),
            makeEnemy(14.5, 4.5, 'heavy', [{ x: 11.5, y: 4.5 }, { x: 17.5, y: 4.5 }]),
            makeEnemy(11.0, 2.2, 'sniper', [{ x: 7.5, y: 2.2 }, { x: 14.5, y: 2.2 }]),
          ],
          gateOpen: false,
        };
      } else if (selectedRiver === 'tumen') {
        // MAP 1C: HOERYONG TIMBER CAMP — WIDE 26x20 MOUNTAIN VALLEY — FEB 19, 2011
        const wallRows = [
          '22222222222555522222222222',
          '2........................2',
          '2..33................33..2',
          '22222222222444422222222222',
          '2........................2',
          '2.777777..........777777.2',
          '2.7....7..........7....7.2',
          '2.7....................7.2',
          '2.7....7..........7....7.2',
          '2.777777..........777777.2',
          '2........................2',
          '2...........33...........2',
          '2.777777..........777777.2',
          '2.7....7..........7....7.2',
          '2.7....................7.2',
          '2.7....7..........7....7.2',
          '2.777777..........777777.2',
          '2........................2',
          '2........................2',
          '22222222222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 20 }, () => Array(26).fill(0));
        paintRect(floorGrid, 11, 1, 14, 18, 1);
        paintRect(floorGrid, 8, 5, 10, 16, 9);
        paintRect(floorGrid, 15, 5, 17, 16, 9);
        // 4 Wide Enterable Log Cabins
        paintRect(floorGrid, 3, 13, 6, 15, 2);
        paintRect(floorGrid, 19, 13, 22, 15, 2);
        paintRect(floorGrid, 3, 6, 6, 8, 2);
        paintRect(floorGrid, 19, 6, 22, 8, 2);

        return {
          ...parsedW,
          floorGrid,
          isRiverStage: false,
          meta: {
            badge: 'STAGE 1/2 (26×20)',
            name: 'Hoeryong Timber Camp',
            date: 'Feb 19, 2011',
            desc: 'FEB 19, 2011 • Wide 26×20 Mountain Valley — Raid log cabins for supplies, hide at night, then cross the Tumen Gorge!',
          },
          spawn: { x: 13.0, y: 18.0, angle: -Math.PI / 2 },
          exitPos: { x: 13.0, y: 1.2 },
          tallGrass: [
            { x: 9.2, y: 15.2 }, { x: 16.5, y: 15.2 }, { x: 9.5, y: 10.5 }, { x: 16.2, y: 10.5 },
            { x: 9.2, y: 7.2 }, { x: 16.5, y: 7.2 }
          ],
          mines: [],
          hideSpots: [
            { x: 4.8, y: 14.5, r: 1.6, name: 'SW Log Cabin (Indoors)' },
            { x: 20.8, y: 14.5, r: 1.6, name: 'SE Log Cabin (Indoors)' },
            { x: 4.8, y: 7.5, r: 1.6, name: 'NW Timber Cabin (Indoors)' },
            { x: 20.8, y: 7.5, r: 1.6, name: 'NE Watch Cabin (Indoors)' },
          ],
          brokers: [{ x: 21.5, y: 14.2, name: 'Mountain Smuggler (Indoors)' }],
          npcs: [
            { x: 4.8, y: 13.6, kind: 'prisoner', name: 'Logger Kim', used: false, tip: 'Logger Kim: "Every guard carries a different gun — ambush one! Take $35."', rewardMoney: 35 },
            { x: 20.5, y: 8.2, kind: 'mechanic', name: 'Sawmill Mechanic', used: false, cost: 40 },
            { x: 5.5, y: 8.2, kind: 'doctor', name: 'Valley Doctor', used: false },
          ],
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 7, 4, 18),
          crates: [
            { x: 4.2, y: 15.2, opened: false, isSupply: true, loot: { money: 55, smoke: 2, text: 'Cabin Supply 1! (+$55 & 2 Smoke)' } },
            { x: 20.2, y: 15.2, opened: false, isSupply: true, loot: { money: 60, medkit: 1, text: 'Cabin Supply 2! (+$60 & Medkit)' } },
            { x: 4.2, y: 6.8, opened: false, isSupply: true, loot: { money: 70, smoke: 2, text: 'Cabin Supply 3! (+$70 & 2 Smoke)' } },
            { x: 21.5, y: 6.8, opened: false, isSupply: true, loot: { money: 85, medkit: 1, text: 'Outpost Supply! (+$85 & Medkit)' } },
          ],
          chests: [
            { x: 5.8, y: 13.6, opened: false, loot: { money: 95, medkit: 1, text: '💰 CABIN CHEST: +$95 & Medkit!' } },
            { x: 21.5, y: 7.8, opened: false, loot: { money: 120, armor: 15, smoke: 2, text: '💰 OFFICER CHEST: +$120, +15 Armor & 2 Smoke!' } },
          ],
          pickups: [
            { x: 13.0, y: 15.5, kind: 'money', amount: 35 },
            { x: 13.0, y: 9.5, kind: 'money', amount: 45 },
          ],
          hostages: [
            { x: 3.5, y: 14.5, allyType: 'scout', name: 'Hana', rescued: false },
            { x: 4.5, y: 7.5, allyType: 'fighter', name: 'Dong-Hyun', rescued: false },
          ],
          enemies: [
            makeEnemy(11.0, 14.5, 'patrol', [{ x: 8.5, y: 14.5 }, { x: 17.5, y: 14.5 }]),
            makeEnemy(13.0, 10.5, 'snitch', [{ x: 9.5, y: 10.5 }, { x: 16.5, y: 10.5 }], { bribeCost: 30 }),
            makeEnemy(13.0, 8.2, 'officer', [{ x: 9.5, y: 8.2 }, { x: 16.5, y: 8.2 }], { bribeCost: 70 }),
            makeEnemy(13.0, 6.2, 'dog', [{ x: 9.5, y: 6.2 }, { x: 16.5, y: 6.2 }]),
            makeEnemy(9.5, 4.5, 'patrol', [{ x: 4.5, y: 4.5 }, { x: 13.5, y: 4.5 }]),
            makeEnemy(17.5, 4.5, 'heavy', [{ x: 13.5, y: 4.5 }, { x: 21.5, y: 4.5 }]),
          ],
          gateOpen: false,
        };
      } else {
        // MAP 1D: KAESONG GARRISON SECTOR — LONG 20x26 CORRIDOR — OCT 7, 2017
        const wallRows = [
          '22222222555522222222',
          '2..................2',
          '2..................2',
          '22222222444422222222',
          '2..................2',
          '2..................2',
          '2...111111111111...2',
          '2..................2',
          '2...1..........1...2',
          '2...111111111111...2',
          '2..................2',
          '2.1111........1111.2',
          '2.1..1........1..1.2',
          '2.1..............1.2',
          '2.1..1........1..1.2',
          '2.1111........1111.2',
          '2..................2',
          '2.....111..111.....2',
          '2.....1......1.....2',
          '2.....1......1.....2',
          '2.....111..111.....2',
          '2..................2',
          '2..................2',
          '2..................2',
          '2..................2',
          '22222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 26 }, () => Array(20).fill(0));
        paintRect(floorGrid, 8, 1, 11, 24, 1);
        paintRect(floorGrid, 6, 11, 13, 16, 9); // Central Tall Grass yard
        // 4 Enterable Garrison Buildings
        paintRect(floorGrid, 7, 18, 12, 19, 2);
        paintRect(floorGrid, 3, 12, 4, 14, 2);
        paintRect(floorGrid, 15, 12, 16, 14, 2);
        paintRect(floorGrid, 5, 7, 14, 8, 2);

        return {
          ...parsedW,
          floorGrid,
          isRiverStage: false,
          meta: {
            badge: 'STAGE 1/2 (20×26)',
            name: 'Kaesong Garrison',
            date: 'Oct 7, 2017',
            desc: 'OCT 7, 2017 • Long 20×26 Military Corridor — Raid concrete barracks, hide at night, then enter the 38th Parallel DMZ!',
          },
          spawn: { x: 10.0, y: 23.5, angle: -Math.PI / 2 },
          exitPos: { x: 10.0, y: 1.2 },
          tallGrass: [
            { x: 7.5, y: 15.2 }, { x: 12.2, y: 15.2 }, { x: 8.5, y: 12.5 }, { x: 11.5, y: 12.5 },
            { x: 4.5, y: 22.0 }, { x: 15.5, y: 22.0 }
          ],
          mines: [],
          hideSpots: [
            { x: 9.8, y: 18.8, r: 1.6, name: 'Mess Hall (Indoors)' },
            { x: 3.8, y: 13.5, r: 1.3, name: 'West Depot (Indoors)' },
            { x: 16.0, y: 13.5, r: 1.3, name: 'East Barracks (Indoors)' },
            { x: 10.0, y: 7.8, r: 1.8, name: 'Command Hall (Indoors)' },
          ],
          brokers: [{ x: 3.5, y: 14.2, name: 'Garrison Broker (Indoors)' }],
          npcs: [
            { x: 11.2, y: 18.8, kind: 'prisoner', name: 'Detainee Choi', used: false, tip: 'Detainee Choi: "Recruit a Sapper to disarm DMZ landmines! Take $40."', rewardMoney: 40 },
            { x: 16.0, y: 14.2, kind: 'mechanic', name: 'Depot Engineer', used: false, cost: 40 },
            { x: 7.2, y: 7.8, kind: 'doctor', name: 'Barracks Medic', used: false },
          ],
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 6, 5, 23),
          crates: [
            { x: 8.2, y: 18.8, opened: false, isSupply: true, loot: { money: 55, smoke: 2, text: 'Mess Hall Supply 1! (+$55 & 2 Smoke)' } },
            { x: 3.5, y: 12.6, opened: false, isSupply: true, loot: { money: 65, medkit: 1, text: 'Depot Supply 2! (+$65 & Medkit)' } },
            { x: 16.0, y: 12.6, opened: false, isSupply: true, loot: { money: 70, smoke: 2, text: 'Barracks Supply 3! (+$70 & 2 Smoke)' } },
            { x: 10.0, y: 7.8, opened: false, isSupply: true, loot: { money: 90, medkit: 1, text: 'Command Supply! (+$90 & Medkit)' } },
          ],
          chests: [
            { x: 12.2, y: 19.2, opened: false, loot: { money: 100, smoke: 2, text: '💰 MESS CHEST: +$100 & 2 Smoke!' } },
            { x: 13.2, y: 8.2, opened: false, loot: { money: 130, armor: 15, ammoAll: true, text: '💰 COMMAND CHEST: +$130, +15 Armor & Ammo!' } },
          ],
          pickups: [
            { x: 10.0, y: 21.5, kind: 'money', amount: 30 },
            { x: 10.0, y: 13.5, kind: 'money', amount: 45 },
          ],
          hostages: [
            { x: 16.2, y: 13.2, allyType: 'scout', name: 'Min-Jun', rescued: false },
            { x: 11.8, y: 7.8, allyType: 'sapper', name: 'Ji-Hoon', rescued: false },
          ],
          enemies: [
            makeEnemy(6.5, 21.5, 'patrol', [{ x: 3.5, y: 21.5 }, { x: 10.0, y: 21.5 }]),
            makeEnemy(13.5, 21.5, 'patrol', [{ x: 10.0, y: 21.5 }, { x: 16.5, y: 21.5 }]),
            makeEnemy(10.0, 16.2, 'snitch', [{ x: 6.5, y: 16.2 }, { x: 13.5, y: 16.2 }], { bribeCost: 30 }),
            makeEnemy(10.0, 13.2, 'officer', [{ x: 6.5, y: 13.2 }, { x: 13.5, y: 13.2 }], { bribeCost: 75 }),
            makeEnemy(10.0, 10.5, 'dog', [{ x: 6.5, y: 10.5 }, { x: 13.5, y: 10.5 }]),
            makeEnemy(6.5, 5.0, 'patrol', [{ x: 3.5, y: 5.0 }, { x: 10.5, y: 5.0 }]),
            makeEnemy(14.5, 5.0, 'heavy', [{ x: 10.5, y: 5.0 }, { x: 16.5, y: 5.0 }]),
            makeEnemy(10.0, 2.2, 'sniper', [{ x: 6.5, y: 2.2 }, { x: 13.5, y: 2.2 }]),
          ],
          gateOpen: false,
        };
      }
    } else {
      // =====================================================================
      // STAGE 2..6: STORY CAMPAIGN CHAPTERS & CROSSING MAPS
      //   Story Mode: 1=DMZ, 2=Tumen, 3=Yalu+Train, 4=Beijing Hub, 5=Laos -> Thailand
      // =====================================================================
      const isStory = selectedRiver === 'story';
      const mapKey = isStory
        ? (stageIdx === 1 ? 'dmz' : stageIdx === 2 ? 'tumen' : stageIdx === 3 ? 'yalu' : stageIdx === 4 ? 'beijing' : 'laos')
        : selectedRiver;
      const info = RIVER_INFO[mapKey] || RIVER_INFO.yalu;

      if (mapKey === 'beijing') {
        // ===================================================================
        // PLAYABLE BEIJING HUB (CHINA): EAT FOOD STALLS, BUY GUNS & 3D AIM RANGE!
        // ===================================================================
        const wallRows = [
          '222222222255552222222222',
          '2......................2',
          '2..777............777..2',
          '2......................2',
          '2......................2',
          '2.777777......11111111.2',
          '2.7....7......1......1.2',
          '2.7...........1......1.2',
          '2.7....7......1......1.2',
          '2.777777......1......1.2',
          '2.............1......1.2',
          '2.............1........2',
          '2.111111......11..1111.2',
          '2.1....1...............2',
          '2.1....................2',
          '2.1....1...............2',
          '2.111111...............2',
          '2.............777777...2',
          '2.............7....7...2',
          '2.............7........2',
          '2.............777777...2',
          '2......................2',
          '2......................2',
          '222222222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 24 }, () => Array(24).fill(11)); // Beijing Hutong Stone Flagstones!
        // Warm indoor wooden/carpet interiors for Noodle House, Gun Armory, Shooting Range & Tea Courtyard
        paintRect(floorGrid, 3, 6, 6, 8, 2);     // Roast Duck & Noodle House
        paintRect(floorGrid, 3, 13, 6, 15, 2);   // Beijing Gun Armory
        paintRect(floorGrid, 15, 6, 20, 11, 2);  // Indoor Shooting Range
        paintRect(floorGrid, 15, 18, 18, 19, 2); // Dumpling & Herbal Tea Courtyard
        paintRect(floorGrid, 1, 1, 22, 3, 1);    // Beijing South Train Platform

        return {
          ...parsedW,
          floorGrid,
          wallTheme: 'china',
          isSafeHub: true,
          allowGunShop: true,
          isRiverStage: false,
          isDmzStage: false,
          isTropical: true, // No snow — crisp golden Beijing sunshine & red lanterns!
          noResetOnHit: true,
          riverType: 'beijing',
          riverInfo: info,
          meta: {
            badge: isStory ? 'CH 5/6 • BEIJING (CHINA)' : 'BEIJING HUB (CHINA)',
            name: 'Beijing Hutong & Market',
            date: 'Beijing, China',
            desc: 'Welcome to Beijing! Eat at Chinese food stalls to boost HP/Stamina/Damage, buy ANY gun at the Beijing Armory [B], practice aim at the East Shooting Range (+$10/hit!), then board the North Train to Yunnan!',
          },
          landmark: { x: 12.0, y: 1.35, sprite: 'train', label: '🚂 BOARD SOUTH EXPRESS TRAIN TO YUNNAN!', color: '#ffe066', scale: 1.45 },
          lanterns: [
            { x: 8.5, y: 5.5 }, { x: 13.5, y: 5.5 }, { x: 8.5, y: 12.5 }, { x: 13.5, y: 12.5 },
            { x: 8.5, y: 17.5 }, { x: 13.5, y: 17.5 }, { x: 9.5, y: 2.5 }, { x: 14.5, y: 2.5 },
          ],
          targets: [
            // Static precision bullseye targets (far lane y=6.5)
            { x: 15.8, y: 6.5, baseX: 15.8, moveAmp: 0, speed: 0, down: false, respawnTimer: 0 },
            { x: 17.8, y: 6.5, baseX: 17.8, moveAmp: 0, speed: 0, down: false, respawnTimer: 0 },
            { x: 19.8, y: 6.5, baseX: 19.8, moveAmp: 0, speed: 0, down: false, respawnTimer: 0 },
            // Moving lateral aim-practice targets (mid lane y=8.5)!
            { x: 16.5, y: 8.5, baseX: 17.5, moveAmp: 1.8, speed: 1.6, phase: 0, down: false, respawnTimer: 0 },
            { x: 18.5, y: 9.6, baseX: 17.8, moveAmp: 2.1, speed: 2.2, phase: 2.1, down: false, respawnTimer: 0 },
          ],
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 7, 3, 22),
          spawn: { x: 11.5, y: 21.5, angle: -Math.PI / 2 },
          exitPos: { x: 12.0, y: 1.2 },
          tallGrass: [],
          mines: [],
          hideSpots: [],
          watchtowers: [],
          brokers: [{ x: 4.5, y: 14.2, name: 'Beijing Gun Dealer (Buy Any Gun!)' }],
          npcs: [
            { x: 4.5, y: 7.2, kind: 'eat_noodles', name: '🍜 Roast Duck & Noodle Chef', used: false, cost: 20 },
            { x: 15.8, y: 18.8, kind: 'eat_dumplings', name: '🥟 Beijing Dumpling Cart', used: false, cost: 15 },
            { x: 18.0, y: 18.8, kind: 'eat_tea', name: '🍵 Herbal Tea Master', used: false, cost: 25 },
            { x: 15.5, y: 11.4, kind: 'range_ammo', name: '🎯 Range Master (FREE Ammo Refill!)', used: false, cost: 0 },
            { x: 10.2, y: 19.8, kind: 'doctor', name: 'Beijing Clinic Doctor', used: false },
          ],
          crates: [
            { x: 5.5, y: 15.2, opened: false, isSupply: false, loot: { money: 85, smoke: 2, text: 'Beijing Safehouse Stash: +$85 & 2 Smoke!' } },
          ],
          chests: [
            { x: 3.8, y: 6.6, opened: false, loot: { money: 120, medkit: 1, text: '💰 BEIJING COURTYARD CHEST: +$120 & Medkit!' } },
          ],
          pickups: [
            { x: 11.5, y: 16.0, kind: 'money', amount: 45 },
          ],
          hostages: [],
          enemies: [],
          gateOpen: true,
        };
      } else if (mapKey === 'laos') {
        // ===================================================================
        // CHAPTER 5 (NEW 3D MAP!): LAOS JUNGLE BORDER -> THAILAND (MEKONG)
        // ===================================================================
        const wallRows = [
          '222222222255552222222222',
          '2......................2',
          '2..111............111..2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2..1111..........1111..2',
          '2..1..1..........1..1..2',
          '2..1..1..........1..1..2',
          '2..1.11..........11.1..2',
          '2......................2',
          '2.......33....33.......2',
          '2......................2',
          '2..111............111..2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '222222222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 24 }, () => Array(24).fill(0));
        // Thailand Immigration Safe Bank (North y=1..4)
        paintRect(floorGrid, 1, 1, 22, 4, 8);
        // Wide Mekong River (y=5..8) + Two Wooden Plank Bridges (x=5..6 & x=17..18)!
        paintRect(floorGrid, 1, 5, 22, 8, 6);
        paintRect(floorGrid, 5, 5, 6, 8, 7);
        paintRect(floorGrid, 17, 5, 18, 8, 7);
        // Dense Laos Tropical Tall Grass Cover Zones
        paintRect(floorGrid, 1, 14, 6, 16, 9);
        paintRect(floorGrid, 17, 14, 22, 16, 9);
        paintRect(floorGrid, 9, 10, 14, 13, 9);
        paintRect(floorGrid, 1, 9, 22, 9, 9);
        // Enterable Lao Bamboo Stilt Huts (floorGrid = 2 indoors) + Red-Ochre Laterite Roads (12) + Sandbag Trenches!
        paintRect(floorGrid, 10, 14, 13, 22, 12);
        paintRect(floorGrid, 5, 13, 18, 13, 12);
        paintRect(floorGrid, 4, 11, 5, 12, 2);
        paintRect(floorGrid, 18, 11, 19, 12, 2);
        paintRect(floorGrid, 2, 14, 21, 14, 10);
        paintRect(floorGrid, 3, 9, 20, 9, 10);
        paintRect(floorGrid, 3, 3, 20, 3, 10);
        parsedW.grid[15][4] = 8; parsedW.grid[15][5] = 8;
        parsedW.grid[15][18] = 8; parsedW.grid[15][19] = 8;
        parsedW.grid[10][9] = 8; parsedW.grid[10][14] = 8;
        parsedW.grid[4][8] = 8; parsedW.grid[4][15] = 8;

        return {
          ...parsedW,
          floorGrid,
          wallTheme: 'laos',
          isRiverStage: true,
          isDmzStage: false,
          isTropical: true,
          noResetOnHit: true,
          riverType: 'laos',
          riverInfo: info,
          riverStartY: 9.0,
          farShoreY: 4.5,
          meta: {
            badge: 'CH 6/6 • LAOS → THAILAND',
            name: 'Laos Village & Mekong → Thailand',
            date: 'Yunnan → Laos → Thailand',
            desc: 'CHAPTER 6: Arrived in Yunnan! Navigate Lao bamboo stilt houses, golden Wat temples, and Mekong trenches to enter the Thailand Border Post!',
          },
          landmark: { x: 12.0, y: 1.35, sprite: 'thai_gate', label: '🇹🇭 THAILAND BORDER POST — ENTER!', color: '#5ef2a5', scale: 1.4 },
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 6, 14, 22),
          spawn: { x: 12.0, y: 21.0, angle: -Math.PI / 2 },
          exitPos: { x: 12.0, y: 1.2 },
          tallGrass: [
            { x: 3.5, y: 15.2 }, { x: 5.5, y: 15.2 }, { x: 18.5, y: 15.2 }, { x: 20.5, y: 15.2 },
            { x: 10.5, y: 12.0 }, { x: 13.5, y: 12.0 }, { x: 11.8, y: 10.2 },
            { x: 3.5, y: 9.2 }, { x: 9.5, y: 9.2 }, { x: 14.5, y: 9.2 }, { x: 20.5, y: 9.2 },
          ],
          mines: [],
          hideSpots: [
            { x: 4.8, y: 11.8, r: 1.4, name: 'West Bamboo Hut (Indoors)' },
            { x: 18.8, y: 11.8, r: 1.4, name: 'East Bamboo Hut (Indoors)' },
          ],
          brokers: [{ x: 19.5, y: 20.5, name: 'Yunnan-Laos Guide' }],
          npcs: [
            { x: 9.5, y: 19.5, kind: 'prisoner', name: 'Guide Somchai', used: false, tip: 'Somchai whispers: "Laos patrols are much lighter than North Korea — cross either Mekong bridge ahead into Thailand! Take $60!"', rewardMoney: 60 },
            { x: 15.5, y: 19.5, kind: 'doctor', name: 'Jungle Medic', used: false },
            { x: 12.0, y: 9.5, kind: 'ferryman', name: 'Mekong Boatman', used: false, cost: 25 },
          ],
          crates: [
            { x: 4.5, y: 11.5, opened: false, isSupply: false, loot: { smoke: 2, medkit: 1, money: 70, text: 'West Hut Stash: +2 Smoke, Medkit & $70!' } },
            { x: 19.2, y: 11.5, opened: false, isSupply: false, loot: { smoke: 3, money: 80, text: 'East Hut Stash: +3 Smoke & $80!' } },
            { x: 14.5, y: 20.5, opened: false, isSupply: false, loot: { medkit: 1, smoke: 2, money: 55, text: 'Trail Pack: +2 Smoke, Medkit & $55!' } },
          ],
          chests: [
            { x: 5.2, y: 12.2, opened: false, loot: { money: 140, ammoAll: true, smoke: 2, text: '💰 JUNGLE CHEST: +$140, Ammo & 2 Smoke!' } },
            { x: 18.5, y: 12.2, opened: false, loot: { money: 150, medkit: 1, armor: 20, text: '💰 SMUGGLER CHEST: +$150, Medkit & +20 Armor!' } },
          ],
          pickups: [
            { x: 12.0, y: 16.5, kind: 'money', amount: 65 },
            { x: 5.5, y: 7.0, kind: 'money', amount: 75 },
            { x: 17.5, y: 7.0, kind: 'money', amount: 75 },
          ],
          hostages: [
            { x: 4.5, y: 19.5, allyType: 'scout', name: 'Ji-Yeon', rescued: false },
          ],
          watchtowers: [
            { x: 12.0, y: 4.2, baseAngle: Math.PI * 0.5, sweepArc: 0.85, sweepSpeed: 0.45, phase: 0.5, range: 9.0, tropical: true },
          ],
          enemies: [
            makeEnemy(6.5, 16.5, 'patrol', [{ x: 4.0, y: 16.5 }, { x: 10.0, y: 16.5 }], { visionRange: 6.8 }),
            makeEnemy(17.5, 16.5, 'patrol', [{ x: 14.0, y: 16.5 }, { x: 20.0, y: 16.5 }], { visionRange: 6.8 }),
            makeEnemy(12.0, 9.5, 'officer', [{ x: 9.5, y: 9.5 }, { x: 14.5, y: 9.5 }], { visionRange: 6.8, bribeCost: 40 }),
            makeEnemy(6.5, 4.2, 'patrol', [{ x: 4.5, y: 4.2 }, { x: 8.5, y: 4.2 }], { visionRange: 7.2 }),
            makeEnemy(17.5, 4.2, 'patrol', [{ x: 15.5, y: 4.2 }, { x: 19.5, y: 4.2 }], { visionRange: 7.2 }),
          ],
          gateOpen: true,
        };
      } else if (mapKey === 'yalu') {
        // MAP 2A: YALU RIVER — RUINED WESTERN BRIDGE + MID-RIVER ISLAND HUT + SNIPER TOWERS!
        const wallRows = [
          '222222222255552222222222',
          '2......................2',
          '2..22..............22..2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2..3..............3....2',
          '2......................2',
          '2..3......1111.........2',
          '2.........1..1....3....2',
          '2..3......1..1.........2',
          '2.........1.11.........2',
          '2..3..............3....2',
          '2......................2',
          '2..3..........3........2',
          '2......................2',
          '2......33......33......2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '222222222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 24 }, () => Array(24).fill(0));
        paintRect(floorGrid, 1, 1, 22, 5, 8);   // Far Bank Freedom Shore
        paintRect(floorGrid, 1, 6, 22, 14, 6);  // Wide Yalu River water!
        // Broken stone bridge causeway on West (x=4..5 with swim gaps)
        paintRect(floorGrid, 4, 12, 5, 14, 7);
        paintRect(floorGrid, 4, 7, 5, 9, 7);
        // Central Mid-River Island (sandbar + enterable fisherman's hut!)
        paintRect(floorGrid, 9, 8, 14, 12, 7);
        paintRect(floorGrid, 11, 9, 12, 10, 2); // Indoor floor inside island hut!
        // Tall grass reeds along south & north shores + Shoreline Defensive Sandbag Trenches!
        paintRect(floorGrid, 1, 15, 22, 15, 9);
        paintRect(floorGrid, 2, 17, 21, 17, 10);
        paintRect(floorGrid, 2, 4, 21, 4, 10);
        parsedW.grid[16][6] = 8; parsedW.grid[16][7] = 8;
        parsedW.grid[16][16] = 8; parsedW.grid[16][17] = 8;
        parsedW.grid[5][7] = 8; parsedW.grid[5][16] = 8;

        return {
          ...parsedW,
          floorGrid,
          isRiverStage: true,
          isDmzStage: false,
          riverType: 'yalu',
          riverInfo: info,
          riverStartY: 14.8,
          farShoreY: 5.2,
          meta: {
            badge: isStory ? 'CH 4/5 • YALU → TRAIN' : 'STAGE 2/2',
            name: isStory ? 'Yalu River → Express Train' : info.name,
            date: isStory ? 'Attempt #3 • Night Train' : 'Nov 14, 1998',
            desc: isStory
              ? 'CHAPTER 4: After all you have learned, cross the Yalu River into China and RUSH INTO THE WAITING EXPRESS TRAIN to Yunnan!'
              : info.desc,
          },
          landmark: isStory ? { x: 12.0, y: 1.35, sprite: 'train', label: '🚂 RUSH INTO EXPRESS TRAIN TO YUNNAN!', color: '#ffe066', scale: 1.4 } : null,
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 3, 17, 22),
          spawn: { x: 12.0, y: 20.5, angle: -Math.PI / 2 },
          exitPos: { x: 12.0, y: 1.2 },
          tallGrass: [
            { x: 3.5, y: 15.5 }, { x: 7.5, y: 15.4 }, { x: 16.5, y: 15.4 }, { x: 20.5, y: 15.5 },
            { x: 9.5, y: 11.5 }, { x: 14.2, y: 9.2 }, { x: 5.5, y: 5.2 }, { x: 18.5, y: 5.2 }
          ],
          mines: [],
          hideSpots: [
            { x: 12.0, y: 10.0, r: 1.2, name: 'Island Hut (Indoors)' },
            { x: 6.5, y: 17.5, r: 1.0, name: 'Riverbank Reeds' },
          ],
          brokers: [{ x: 19.2, y: 19.8, name: 'Yalu Boatman' }],
          npcs: [
            { x: 10.2, y: 16.5, kind: 'ferryman', name: 'River Ferryman', used: false, cost: 55 },
            { x: 15.8, y: 18.8, kind: 'doctor', name: 'Riverbank Healer', used: false },
          ],
          crates: [
            { x: 5.2, y: 19.8, opened: false, isSupply: false, loot: { smoke: 3, money: 50, text: '+3 Smoke Bombs & $50!' } },
            { x: 12.0, y: 9.8, opened: false, isSupply: false, loot: { medkit: 1, smoke: 2, money: 90, text: 'Island Hut Stash: +2 Smoke, Medkit & $90!' } },
          ],
          chests: [
            { x: 11.4, y: 9.6, opened: false, loot: { money: 140, smoke: 3, ammoAll: true, text: '💰 ISLAND TREASURE CHEST: +$140, 3 Smoke & Ammo!' } },
            { x: 20.5, y: 18.2, opened: false, loot: { money: 95, medkit: 1, armor: 15, text: '💰 RIVERBANK CHEST: +$95, Medkit & +15 Armor!' } },
          ],
          pickups: [
            { x: 4.5, y: 13.0, kind: 'money', amount: 50 },
            { x: 12.0, y: 18.2, kind: 'money', amount: 45 },
          ],
          hostages: [
            { x: 3.5, y: 18.5, allyType: 'fighter', name: 'Tae-Ho', rescued: false },
          ],
          watchtowers: [
            { x: 3.2, y: 4.2, baseAngle: Math.PI * 0.45, sweepArc: 0.95, sweepSpeed: 0.82, phase: 0.2, range: 14.0 },
            { x: 20.8, y: 4.2, baseAngle: Math.PI * 0.55, sweepArc: 0.95, sweepSpeed: 0.88, phase: 2.3, range: 14.0 },
            { x: 3.2, y: 17.0, baseAngle: -Math.PI * 0.35, sweepArc: 0.9, sweepSpeed: 0.78, phase: 1.5, range: 12.0 },
            { x: 20.8, y: 17.0, baseAngle: -Math.PI * 0.65, sweepArc: 0.9, sweepSpeed: 0.84, phase: 3.1, range: 12.0 },
          ],
          enemies: [
            makeEnemy(6.0, 4.4, 'heavy', [{ x: 4.5, y: 4.4 }, { x: 8.5, y: 4.4 }], { visionRange: 15.5, visionFov: 1.35, stationaryRiverGuard: true, carryWeapon: 8 }),
            makeEnemy(10.0, 4.2, 'patrol', [{ x: 8.5, y: 4.2 }, { x: 11.5, y: 4.2 }], { visionRange: 15.0, visionFov: 1.35, stationaryRiverGuard: true, carryWeapon: 6 }),
            makeEnemy(12.0, 4.2, 'sniper', [{ x: 9.8, y: 4.2 }, { x: 14.2, y: 4.2 }], { visionRange: 17.5, visionFov: 1.4, stationaryRiverGuard: true, carryWeapon: 9 }),
            makeEnemy(15.5, 4.2, 'heavy', [{ x: 13.5, y: 4.2 }, { x: 17.5, y: 4.2 }], { visionRange: 15.5, visionFov: 1.35, stationaryRiverGuard: true, carryWeapon: 8 }),
            makeEnemy(18.5, 4.4, 'sniper', [{ x: 17.0, y: 4.4 }, { x: 19.5, y: 4.4 }], { visionRange: 17.0, visionFov: 1.35, stationaryRiverGuard: true, carryWeapon: 9 }),
            makeEnemy(9.5, 11.5, 'heavy', [{ x: 9.5, y: 9.5 }, { x: 9.5, y: 11.8 }], { visionRange: 12.0, visionFov: 1.2 }),
            makeEnemy(14.2, 11.5, 'dog', [{ x: 14.0, y: 9.2 }, { x: 14.2, y: 11.8 }]),
            makeEnemy(8.5, 17.2, 'patrol', [{ x: 5.5, y: 17.2 }, { x: 11.5, y: 17.2 }]),
            makeEnemy(16.5, 17.2, 'patrol', [{ x: 13.0, y: 17.2 }, { x: 19.0, y: 17.2 }]),
            makeEnemy(9.0, 2.2, 'patrol', [{ x: 6.5, y: 2.2 }, { x: 11.0, y: 2.2 }], { visionRange: 11 }),
            makeEnemy(12.0, 2.2, 'officer', [{ x: 9.5, y: 2.2 }, { x: 14.5, y: 2.2 }], { bribeCost: 125, visionRange: 12 }),
          ],
          gateOpen: true,
        };
      } else if (mapKey === 'tumen') {
        // MAP 2B: TUMEN RIVER — WINDING DIAGONAL S-CURVE CANYON GORGE & ICE FLOES!
        const wallRows = [
          '222222222255552222222222',
          '2......................2',
          '2..333............333..2',
          '2......................2',
          '2......................2',
          '2..3333................2',
          '2..333.................2',
          '2..33.............333..2',
          '2..........3......3333.2',
          '2.................3333.2',
          '2......3..........333..2',
          '2..33.............33...2',
          '2..333.....3...........2',
          '2..3333................2',
          '2.................333..2',
          '2......................2',
          '2......................2',
          '2...333..........333...2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '222222222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 24 }, () => Array(24).fill(0));
        paintRect(floorGrid, 1, 1, 22, 4, 8); // North Freedom Shore
        // Diagonal S-curve icy river channel!
        for (let x = 1; x < 23; x++) {
          const midY = Math.round(10.5 - Math.sin((x - 12) * 0.24) * 2.5);
          for (let y = midY - 3; y <= midY + 3; y++) {
            if (y >= 5 && y <= 15) floorGrid[y][x] = 6;
          }
        }
        // Drifting stepping ice floes across the gorge + Shoreline Sandbag Trenches!
        paintRect(floorGrid, 7, 11, 9, 12, 7);
        paintRect(floorGrid, 13, 8, 15, 9, 7);
        paintRect(floorGrid, 10, 6, 12, 7, 7);
        paintRect(floorGrid, 1, 16, 22, 16, 9);
        paintRect(floorGrid, 2, 18, 21, 18, 10);
        paintRect(floorGrid, 2, 4, 21, 4, 10);
        parsedW.grid[17][9] = 8; parsedW.grid[17][14] = 8;
        parsedW.grid[3][8] = 8; parsedW.grid[3][15] = 8;

        return {
          ...parsedW,
          floorGrid,
          isRiverStage: true,
          isDmzStage: false,
          riverType: 'tumen',
          riverInfo: info,
          riverStartY: 14.5,
          farShoreY: 4.8,
          meta: {
            badge: isStory ? 'CH 3/5 • TUMEN RIVER' : 'STAGE 2/2',
            name: info.name,
            date: isStory ? 'Attempt #2 • China Border' : 'Feb 19, 2011',
            desc: isStory
              ? 'CHAPTER 3: Escorted back from the DMZ — now try crossing the frozen Tumen River north into China!'
              : info.desc,
          },
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 3, 17, 22),
          spawn: { x: 12.0, y: 20.5, angle: -Math.PI / 2 },
          exitPos: { x: 12.0, y: 1.2 },
          tallGrass: [
            { x: 4.5, y: 16.2 }, { x: 9.5, y: 16.2 }, { x: 14.5, y: 16.2 }, { x: 19.5, y: 16.2 },
            { x: 7.5, y: 4.2 }, { x: 16.5, y: 4.2 }
          ],
          mines: [],
          hideSpots: [{ x: 8.5, y: 18.2, r: 1.0, name: 'Gorge Pines' }],
          brokers: [{ x: 19.0, y: 20.0, name: 'Gorge Guide' }],
          npcs: [
            { x: 10.5, y: 17.0, kind: 'ferryman', name: 'Ice Ferryman', used: false, cost: 55 },
            { x: 16.5, y: 19.2, kind: 'doctor', name: 'Gorge Medic', used: false },
          ],
          crates: [
            { x: 5.0, y: 20.0, opened: false, isSupply: false, loot: { smoke: 3, money: 55, text: '+3 Smoke Bombs & $55!' } },
            { x: 14.5, y: 18.5, opened: false, isSupply: false, loot: { medkit: 1, smoke: 2, money: 60, text: '+2 Smoke, Medkit & $60!' } },
          ],
          chests: [
            { x: 20.5, y: 18.8, opened: false, loot: { money: 115, smoke: 2, ammoAll: true, text: '💰 SMUGGLER CHEST: +$115, 2 Smoke & Ammo!' } },
            { x: 11.2, y: 6.5, opened: false, loot: { money: 145, medkit: 1, text: '💰 ICE FLOE CHEST: +$145 & Medkit!' } },
          ],
          pickups: [
            { x: 8.2, y: 11.5, kind: 'money', amount: 65 },
            { x: 14.0, y: 8.5, kind: 'money', amount: 75 },
          ],
          hostages: [
            { x: 3.5, y: 19.0, allyType: 'fighter', name: 'Dong-Hyun', rescued: false },
          ],
          watchtowers: [
            { x: 3.2, y: 4.2, baseAngle: Math.PI * 0.44, sweepArc: 0.95, sweepSpeed: 0.78, phase: 0.5, range: 13.5 },
            { x: 12.0, y: 3.2, baseAngle: Math.PI * 0.50, sweepArc: 1.05, sweepSpeed: 0.82, phase: 1.9, range: 14.5 },
            { x: 20.8, y: 4.2, baseAngle: Math.PI * 0.56, sweepArc: 0.95, sweepSpeed: 0.80, phase: 3.2, range: 13.5 },
          ],
          enemies: [
            makeEnemy(6.5, 4.2, 'patrol', [{ x: 4.5, y: 4.2 }, { x: 9.0, y: 4.2 }], { visionRange: 15, visionFov: 1.35, stationaryRiverGuard: true }),
            makeEnemy(9.5, 4.0, 'heavy', [{ x: 7.5, y: 4.0 }, { x: 11.5, y: 4.0 }], { visionRange: 15.5, visionFov: 1.35, stationaryRiverGuard: true }),
            makeEnemy(12.0, 4.0, 'sniper', [{ x: 10.0, y: 4.0 }, { x: 14.5, y: 4.0 }], { visionRange: 17.5, visionFov: 1.4, stationaryRiverGuard: true }),
            makeEnemy(15.5, 4.2, 'heavy', [{ x: 13.5, y: 4.2 }, { x: 17.5, y: 4.2 }], { visionRange: 15.5, visionFov: 1.35, stationaryRiverGuard: true }),
            makeEnemy(18.5, 4.2, 'sniper', [{ x: 16.5, y: 4.2 }, { x: 19.5, y: 4.2 }], { visionRange: 17.0, visionFov: 1.35, stationaryRiverGuard: true }),
            makeEnemy(7.5, 18.2, 'patrol', [{ x: 4.5, y: 18.2 }, { x: 10.5, y: 18.2 }]),
            makeEnemy(15.5, 18.2, 'patrol', [{ x: 12.5, y: 18.2 }, { x: 18.5, y: 18.2 }]),
            makeEnemy(12.0, 16.5, 'dog', [{ x: 8.5, y: 16.5 }, { x: 15.5, y: 16.5 }]),
            makeEnemy(9.5, 1.9, 'patrol', [{ x: 6.5, y: 1.9 }, { x: 11.5, y: 1.9 }], { visionRange: 11 }),
            makeEnemy(12.0, 1.9, 'officer', [{ x: 9.5, y: 1.9 }, { x: 14.5, y: 1.9 }], { bribeCost: 115, visionRange: 11 }),
          ],
          gateOpen: true,
        };
      } else {
        // MAP 2C: THE DMZ (38TH PARALLEL) — DEEP ZIGZAG SANDBAG TRENCHES, ENTERABLE PILLBOXES, 16 LANDMINES & 4 WATCHTOWERS!
        const wallRows = [
          '222222222255552222222222',
          '2......................2',
          '2..888............888..2',
          '2......................2',
          '2......................2',
          '2....88888....88888....2',
          '2......................2',
          '2..222....8888....222..2',
          '2..2..............2....2',
          '2..2.2....8888....2.2..2',
          '2..222............222..2',
          '2......888....888......2',
          '2......................2',
          '2..8888..........8888..2',
          '2......................2',
          '2......8888..8888......2',
          '2......................2',
          '2..888............888..2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '2......................2',
          '222222222222222222222222',
        ];
        const parsedW = parseGrid(wallRows);
        const floorGrid = Array.from({ length: 24 }, () => Array(24).fill(0));
        paintRect(floorGrid, 1, 1, 22, 4, 8);   // 38th Parallel Freedom Zone
        paintRect(floorGrid, 1, 5, 22, 16, 9);  // Dense Tall Grass No-Man's-Land
        // Multi-layer Zigzag Duckboard Military Trenches (floorGrid = 10)!
        paintRect(floorGrid, 2, 16, 21, 16, 10);
        paintRect(floorGrid, 2, 14, 21, 14, 10);
        paintRect(floorGrid, 2, 12, 21, 12, 10);
        paintRect(floorGrid, 6, 6, 17, 6, 10);
        paintRect(floorGrid, 11, 6, 12, 16, 10); // Central communication trench!
        // Enterable concrete pillboxes at West (x=3..5, y=7..10) & East (x=18..20, y=7..10)
        paintRect(floorGrid, 4, 8, 4, 9, 2);
        paintRect(floorGrid, 19, 8, 19, 9, 2);

        return {
          ...parsedW,
          floorGrid,
          isRiverStage: true,
          isDmzStage: true,
          riverType: 'dmz',
          riverInfo: info,
          riverStartY: 15.2,
          farShoreY: 4.8,
          meta: {
            badge: isStory ? 'CH 2/5 • THE DMZ' : 'STAGE 2/2',
            name: info.name,
            date: isStory ? 'Attempt #1 • 38th Parallel' : 'Oct 7, 2017',
            desc: isStory
              ? 'CHAPTER 2: You broke out of Camp 14! Sprint through the heavily guarded DMZ trenches toward the 38th Parallel!'
              : info.desc,
          },
          wanderers: spawnWanderers(parsedW.grid, parsedW.W, parsedW.H, 3, 17, 22),
          spawn: { x: 12.0, y: 20.5, angle: -Math.PI / 2 },
          exitPos: { x: 12.0, y: 1.2 },
          tallGrass: [
            { x: 4.5, y: 15.2 }, { x: 8.5, y: 15.2 }, { x: 15.5, y: 15.2 }, { x: 19.5, y: 15.2 },
            { x: 4.5, y: 12.5 }, { x: 11.8, y: 12.5 }, { x: 19.5, y: 12.5 },
            { x: 7.5, y: 10.5 }, { x: 16.5, y: 10.5 }, { x: 12.0, y: 7.8 },
            { x: 4.5, y: 6.2 }, { x: 12.0, y: 6.2 }, { x: 19.5, y: 6.2 }
          ],
          mines: [
            { x: 6.5, y: 16.5, exploded: false }, { x: 17.5, y: 16.5, exploded: false },
            { x: 7.5, y: 14.5, exploded: false }, { x: 12.0, y: 14.5, exploded: false }, { x: 16.5, y: 14.5, exploded: false },
            { x: 4.5, y: 12.5, exploded: false }, { x: 9.5, y: 12.5, exploded: false }, { x: 14.5, y: 12.5, exploded: false }, { x: 19.5, y: 12.5, exploded: false },
            { x: 8.5, y: 10.5, exploded: false }, { x: 15.5, y: 10.5, exploded: false },
            { x: 8.5, y: 8.2, exploded: false }, { x: 15.5, y: 8.2, exploded: false },
            { x: 6.5, y: 6.2, exploded: false }, { x: 12.0, y: 6.2, exploded: false }, { x: 17.5, y: 6.2, exploded: false },
          ],
          watchtowers: [
            { x: 3.2, y: 4.2, baseAngle: Math.PI * 0.44, sweepArc: 0.95, sweepSpeed: 0.80, phase: 0, range: 13.5 },
            { x: 20.8, y: 4.2, baseAngle: Math.PI * 0.56, sweepArc: 0.95, sweepSpeed: 0.86, phase: 2.1, range: 13.5 },
            { x: 7.5, y: 13.5, baseAngle: Math.PI * 0.48, sweepArc: 1.0, sweepSpeed: 0.76, phase: 1.0, range: 11.5 },
            { x: 16.5, y: 13.5, baseAngle: Math.PI * 0.52, sweepArc: 1.0, sweepSpeed: 0.82, phase: 3.0, range: 11.5 },
          ],
          hideSpots: [
            { x: 4.5, y: 8.8, r: 1.2, name: 'West Pillbox (Indoors)' },
            { x: 19.5, y: 8.8, r: 1.2, name: 'East Pillbox (Indoors)' },
          ],
          brokers: [{ x: 19.2, y: 19.8, name: 'DMZ Contact' }],
          npcs: [
            { x: 16.5, y: 19.2, kind: 'doctor', name: 'Field Surgeon', used: false },
            { x: 8.5, y: 18.8, kind: 'prisoner', name: 'Defector Kang', used: false, tip: 'Defector Kang: "Rescue the Sapper on the west bank to disarm DMZ mines! Take $50!"', rewardMoney: 50 },
          ],
          crates: [
            { x: 5.2, y: 19.8, opened: false, isSupply: false, loot: { smoke: 3, money: 60, text: '+3 Smoke Bombs & $60!' } },
            { x: 14.5, y: 18.2, opened: false, isSupply: false, loot: { medkit: 1, smoke: 2, money: 70, text: '+2 Smoke, Medkit & $70!' } },
          ],
          chests: [
            { x: 4.5, y: 8.5, opened: false, loot: { money: 135, smoke: 3, ammoAll: true, text: '💰 WEST PILLBOX CHEST: +$135, 3 Smoke & Ammo!' } },
            { x: 19.5, y: 8.5, opened: false, loot: { money: 135, medkit: 1, armor: 15, text: '💰 EAST PILLBOX CHEST: +$135, Medkit & +15 Armor!' } },
          ],
          pickups: [
            { x: 12.0, y: 18.2, kind: 'money', amount: 50 },
            { x: 12.0, y: 13.2, kind: 'money', amount: 85 },
          ],
          hostages: [
            { x: 3.5, y: 18.5, allyType: 'sapper', name: 'Ji-Hoon', rescued: false },
          ],
          enemies: [
            makeEnemy(5.5, 4.2, 'heavy', [{ x: 4.2, y: 4.2 }, { x: 8.0, y: 4.2 }], { visionRange: 15, visionFov: 1.35, stationaryRiverGuard: true }),
            makeEnemy(9.5, 4.0, 'sniper', [{ x: 7.5, y: 4.0 }, { x: 11.2, y: 4.0 }], { visionRange: 17.5, visionFov: 1.4, stationaryRiverGuard: true }),
            makeEnemy(14.5, 4.0, 'sniper', [{ x: 12.8, y: 4.0 }, { x: 16.5, y: 4.0 }], { visionRange: 17.5, visionFov: 1.4, stationaryRiverGuard: true }),
            makeEnemy(18.5, 4.2, 'heavy', [{ x: 16.5, y: 4.2 }, { x: 19.5, y: 4.2 }], { visionRange: 15, visionFov: 1.35, stationaryRiverGuard: true }),
            makeEnemy(12.0, 6.2, 'patrol', [{ x: 7.5, y: 6.2 }, { x: 16.5, y: 6.2 }], { visionRange: 11.5, visionFov: 1.1 }),
            makeEnemy(12.0, 8.2, 'heavy', [{ x: 7.5, y: 8.2 }, { x: 16.5, y: 8.2 }], { visionRange: 11.5, visionFov: 1.1 }),
            makeEnemy(12.0, 10.5, 'patrol', [{ x: 7.5, y: 10.5 }, { x: 16.5, y: 10.5 }], { visionRange: 11, visionFov: 1.05 }),
            makeEnemy(8.5, 12.2, 'dog', [{ x: 4.5, y: 12.2 }, { x: 11.5, y: 12.2 }]),
            makeEnemy(15.5, 12.2, 'dog', [{ x: 12.5, y: 12.2 }, { x: 19.5, y: 12.2 }]),
            makeEnemy(12.0, 14.2, 'patrol', [{ x: 8.5, y: 14.2 }, { x: 15.5, y: 14.2 }], { visionRange: 11 }),
            makeEnemy(9.0, 2.0, 'sniper', [{ x: 6.5, y: 2.0 }, { x: 11.0, y: 2.0 }], { visionRange: 14 }),
            makeEnemy(12.0, 2.0, 'officer', [{ x: 9.5, y: 2.0 }, { x: 14.5, y: 2.0 }], { bribeCost: 130, visionRange: 12 }),
          ],
          gateOpen: true,
        };
      }
    }
  }

  // =========================================================================
  // GAME STATE & INITIALIZATION
  // =========================================================================
  let state = null;
  const keys = {};
  let mouseDown = false;
  let rightMouseDown = false;
  let pointerLocked = false;
  const FOV = Math.PI / 2.85;

  const SKY_STARS = Array.from({ length: 95 }, () => ({
    ang: Math.random() * Math.PI * 2, yFrac: Math.random() * 0.42, size: rand(1, 2.2), twinkle: Math.random() * 6
  }));
  const CLOUDS = Array.from({ length: 14 }, (_, i) => ({
    ang: (i / 14) * Math.PI * 2 + rand(-0.15, 0.15), yFrac: rand(0.1, 0.34), w: rand(70, 160), h: rand(18, 34),
  }));

  function pushFeed(text, color = '#ffd166') {
    const el = document.createElement('div');
    el.className = 'feed-item';
    el.style.color = color;
    el.textContent = text;
    ui.feedLog.appendChild(el);
    while (ui.feedLog.children.length > 4) ui.feedLog.removeChild(ui.feedLog.firstChild);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3200);
  }

  function startNewGame() {
    activeCutscene = null;
    if (ui.cutsceneOverlay) ui.cutsceneOverlay.classList.add('hidden');
    allyNameIdx = 0;
    state = {
      running: true,
      paused: false,
      shopOpen: false,
      cardsOpen: false,
      ended: false,
      time: 0,
      stageIdx: 0,
      zone: null,
      riverChoice: selectedRiver,
      cycleTime: 0, // 0..60s DAY, 60..120s NIGHT, switches every 1 min!
      isNightPhase: false,
      nightCurfewStarted: false,
      duskWarned: false,
      suppliesCollected: 0,
      suppliesNeeded: 3,
      hideProgress: 0,
      hideCompleted: false,
      inRiverCrossing: false,
      riverRetries: 0,
      waterSink: 0,
      grassDepth: 0,
      indoorBlend: 0, // 0..1 smoothly fades overhead timber ceiling when inside a house!
      splashTimer: 0,
      alarmTimer: 0,
      alarmSfxCd: 0,
      bannerTimer: 0,
      hitmarkerTimer: 0,
      damageFlashVal: 0,
      muzzleFlash: 0,
      recoil: 0,
      pitchKick: 0,
      pumpAnim: 0,
      equipAnim: 0,
      inspectAnim: 0, // RIVALS-style Weapon Inspect animation!
      reload: null,   // Active realistic multi-stage reload state { weaponIdx, timer, duration, stageSfx, shellLoaded, neededPump }
      weaponSpotTimer: 0, // 0..5s timer when guards see you holding a weapon -> TACKLE!
      tackleStun: 0,      // Brief recovery stun after being tackled by a guard
      playerFireActive: 0, // Helpers ONLY shoot while > 0 (while you are shooting!)
      lastShotTarget: null, // { cat, obj } — whoever you shoot, helpers focus fire on them!
      speech: null,       // Active NPC / Guard conversation dialogue banner { speaker, text, color, timer }
      sprintBlend: 0,
      adsBlend: 0,
      swayX: 0,
      swayY: 0,
      slashAnim: 0,
      punchAnim: 0,
      punchHand: 0, // 0 = left jab, 1 = right cross!
      shells: [],
      gunSmokes: [],
      tracers: [],
      particles3d: [],
      bloodPools: [],
      camShake: 0,
      camRoll: 0,
      wantedStars: 0,
      wantedTimer: 0,
      wantedCooldown: 0,
      bobPhase: 0,
      bobAmp: 0,
      stats: { moneyCollected: 0, guardsEliminated: 0, guardsBribed: 0, alliesRecruited: 0, weaponsLooted: 0 },
      player: {
        x: 12, y: 21.5, r: 0.28,
        angle: -Math.PI / 2,
        pitch: 0,
        hp: 100, maxHp: 100,
        stamina: 100, maxStamina: 100,
        speedBoost: 1.0,
        dmgBoost: 1.0,
        money: selectedRiver === 'beijing' ? 240 : 30,
        medkits: 1,
        flashlight: false,
        weaponIdx: selectedRiver === 'beijing' ? 1 : 0,
        holstered: selectedRiver !== 'beijing', // Press [Q] for Fists (unarmed) or 1-= to draw!
        // 12 Weapons: ONLY Knife (0) & Smoke (11) unlocked at start! (Beijing Free-Play starts with Makarov to practice!)
        unlocked: [true, selectedRiver === 'beijing', false, false, false, false, false, false, false, false, false, true],
        mag: [Infinity, selectedRiver === 'beijing' ? 8 : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        ammo: [Infinity, selectedRiver === 'beijing' ? 32 : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2],
        attackCd: 0,
        inHideSpot: false,
        inTallGrass: false,
        inIndoors: false,
        inSmoke: false,
        inWater: false,
        stepTimer: 0,
      },
      allies: [],
      smokes: [],
      bullets: [],
      allyBullets: [], // Visible glowing cyan-gold 3D tracers fired by your helpers!
      ragdolls: [],
      snow: Array.from({ length: 75 }, () => ({
        x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
        r: rand(1.1, 2.5), vx: rand(-26, -8), vy: rand(35, 80), alpha: rand(0.25, 0.7),
      })),
      rain: Array.from({ length: 95 }, () => ({
        x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
        len: rand(16, 32), vx: rand(-70, -40), vy: rand(520, 780), alpha: rand(0.16, 0.42),
      })),
      dustMotes: Array.from({ length: 42 }, () => ({
        x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
        r: rand(1.0, 2.4), vx: rand(-12, 18), vy: rand(-10, 12), phase: rand(0, 6.28),
      })),
      nearestInteract: null,
    };

    ui.feedLog.innerHTML = '';
    loadStage(selectedRiver === 'beijing' ? 4 : 0);
    ui.titleScreen.classList.add('hidden');
    ui.endModal.classList.add('hidden');
    ui.pauseModal.classList.add('hidden');
    ui.shopModal.classList.add('hidden');
    ui.cardsModal.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    ui.crosshair.classList.remove('hidden');
    SFX.ensure();
    renderAllyPanel();
    updateHUD();
    requestLock();
  }

  function loadStage(idx) {
    state.stageIdx = idx;
    state.zone = buildStage(idx);
    state.player.x = state.zone.spawn.x;
    state.player.y = state.zone.spawn.y;
    state.player.angle = state.zone.spawn.angle;
    state.player.pitch = 0;
    state.player.elev = 0;
    state.smokes = [];
    state.bullets = [];
    state.allyBullets = [];
    state.ragdolls = [];
    state.tracers = [];
    state.particles3d = [];
    state.bloodPools = [];
    state.alarmTimer = 0;
    state.wantedStars = 0;
    state.wantedTimer = 0;
    state.wantedCooldown = 0;
    state.camShake = 0;
    state.camRoll = 0;
    state.waterSink = 0;
    state.grassDepth = 0;
    state.indoorBlend = 0;
    state.inRiverCrossing = false;

    if (state.zone.isTropical) {
      // Chapter 5: Bright warm tropical daylight in Laos -> Thailand!
      state.cycleTime = 18.0;
      state.isNightPhase = false;
      state.player.flashlight = false;
      state.player.holstered = false;
    } else if (idx >= 1) {
      state.cycleTime = 60.0;
      state.isNightPhase = true;
      state.player.flashlight = true;
      state.player.holstered = false;
    }
    state.weaponSpotTimer = 0;
    state.tackleStun = 0;
    state.playerFireActive = 0;
    state.lastShotTarget = null;

    state.allies.forEach((a, i) => {
      const ang = (i / Math.max(1, state.allies.length)) * Math.PI * 2;
      a.x = state.player.x + Math.cos(ang) * 0.9;
      a.y = state.player.y + Math.sin(ang) * 0.9;
      a.hp = Math.min(a.maxHp, a.hp + 30);
    });

    const threatLabels = ['THREAT: HIGH', 'THREAT: EXTREME', 'THREAT: BRUTAL', 'THREAT: NIGHTMARE', 'THREAT: IMPOSSIBLE'];
    const threatTag = threatLabels[clamp(idx, 0, threatLabels.length - 1)];
    const routeDates = { story: 'Jan 2, 2005', village: 'Jan 2, 2005', yalu: 'Nov 14, 1998', tumen: 'Feb 19, 2011', dmz: 'Oct 7, 2017' };
    const stageDate = state.zone.meta.date || routeDates[selectedRiver] || '2005';
    ui.zoneBadge.textContent = state.zone.meta.badge;
    ui.zoneName.textContent = state.zone.meta.name;
    if (ui.dateBadge) ui.dateBadge.textContent = stageDate;
    ui.zbSub.textContent = `${state.zone.meta.badge} • ${stageDate.toUpperCase()} • ${threatTag}`;
    ui.zbTitle.textContent = idx === 0 ? `${state.zone.meta.name.toUpperCase()} — DAYTIME` : state.zone.riverInfo.title;
    ui.zbDesc.textContent = state.zone.meta.desc;
    ui.zoneBanner.classList.remove('hidden');
    state.bannerTimer = 4.6;
  }

  // =========================================================================
  // 1-MINUTE DAY / 1-MINUTE NIGHT CYCLE
  // =========================================================================
  const CYCLE_PHASE_SEC = 60;

  function getDayFactor() {
    if (!state) return 1;
    const pos = state.cycleTime % (CYCLE_PHASE_SEC * 2);
    if (pos < 54) return 1.0;
    if (pos < 60) return (60 - pos) / 6;
    if (pos < 114) return 0.0;
    return (pos - 114) / 6;
  }

  function getPhaseCountdown() {
    if (!state) return { isNight: false, secsLeft: 60, transition: '' };
    const pos = state.cycleTime % (CYCLE_PHASE_SEC * 2);
    const isNight = pos >= CYCLE_PHASE_SEC;
    const secsLeft = Math.max(0, Math.ceil((isNight ? 120 : 60) - pos));
    let transition = '';
    if (pos >= 54 && pos < 60) transition = 'dusk';
    else if (pos >= 114) transition = 'dawn';
    return { isNight, secsLeft, transition };
  }

  function formatCountdown(secs) {
    return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  }

  // =========================================================================
  // COLLISION, LINE OF SIGHT, GATES & ALLIES
  // =========================================================================
  function getTerrainHeight(wx, wy) {
    if (!state || !state.zone || !state.zone.hills) return 0;
    let h = 0;
    for (const hl of state.zone.hills) {
      const dx = (wx - hl.x) / hl.rx;
      const dy = (wy - hl.y) / hl.ry;
      const d = Math.hypot(dx, dy);
      if (d < 1.0) {
        h += hl.height * 0.5 * (1 + Math.cos(Math.PI * d));
      }
    }
    return clamp(h, 0, 1.15);
  }

  function cellAt(x, y) {
    const z = state.zone;
    const gx = Math.floor(x), gy = Math.floor(y);
    if (gx < 0 || gy < 0 || gx >= z.W || gy >= z.H) return 2;
    return z.grid[gy][gx];
  }

  function floorAt(x, y) {
    const z = state.zone;
    const gx = Math.floor(x), gy = Math.floor(y);
    if (gx < 0 || gy < 0 || gx >= z.W || gy >= z.H) return 0;
    return z.floorGrid[gy][gx];
  }

  function isSolidCell(cell) { return cell !== 0 && cell !== 5; }

  function moveWithCollision(ent, dx, dy) {
    const r = ent.r;
    const nx = ent.x + dx;
    if (!isSolidCell(cellAt(nx - r, ent.y - r)) && !isSolidCell(cellAt(nx + r, ent.y - r)) &&
        !isSolidCell(cellAt(nx - r, ent.y + r)) && !isSolidCell(cellAt(nx + r, ent.y + r))) {
      ent.x = nx;
    }
    const ny = ent.y + dy;
    if (!isSolidCell(cellAt(ent.x - r, ny - r)) && !isSolidCell(cellAt(ent.x + r, ny - r)) &&
        !isSolidCell(cellAt(ent.x - r, ny + r)) && !isSolidCell(cellAt(ent.x + r, ny + r))) {
      ent.y = ny;
    }
  }

  function hasLineOfSight(x1, y1, x2, y2, checkSmoke = true) {
    const d = dist(x1, y1, x2, y2);
    const steps = Math.max(2, Math.ceil(d * 6));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const c = cellAt(sx, sy);
      if (c > 0 && c !== 5) return false;
      if (checkSmoke) {
        for (const sm of state.smokes) if (dist(sx, sy, sm.x, sm.y) < sm.r) return false;
      }
    }
    return true;
  }

  function checkUnlockVillageTrail() {
    if (state.stageIdx !== 0 || state.zone.gateOpen) return;
    if (state.suppliesCollected >= state.suppliesNeeded && state.hideCompleted) {
      state.zone.gateOpen = true;
      for (let y = 0; y < state.zone.H; y++) {
        for (let x = 0; x < state.zone.W; x++) {
          if (state.zone.grid[y][x] === 4) state.zone.grid[y][x] = 0;
        }
      }
      SFX.gate();
      pushFeed(
        selectedRiver === 'village'
          ? 'FENCE POWER CUT! Break out North through the Camp 14 Perimeter Gate!'
          : selectedRiver === 'story'
          ? 'PERIMETER BREACHED! Escape Camp 14 North and run for THE DMZ!'
          : `PERIMETER BREACHED! Escape Camp 14 North to ${RIVER_INFO[selectedRiver].name}!`,
        '#3ddc84'
      );
    }
  }

  function alertNoise(x, y, radius) {
    if (!state.isNightPhase) return; // Guards stay calm during daytime
    for (const e of state.zone.enemies) {
      if (e.state === 'bribed' || e.stationaryRiverGuard) continue;
      if (dist(x, y, e.x, e.y) <= radius && e.state !== 'alert') {
        e.state = 'suspicious'; e.targetX = x; e.targetY = y; e.alertTimer = 5.5;
      }
    }
  }

  function hasScoutAlly() { return state.allies.some(a => a.type === 'scout'); }

  function recruitAlly(allyType, x, y, customName = null) {
    const preset = ALLY_PRESETS[allyType];
    const ally = {
      name: customName || nextAllyName(),
      type: allyType, role: preset.role, icon: preset.icon, color: preset.color, sprite: preset.sprite,
      x, y, r: 0.26, hp: preset.hp, maxHp: preset.hp, range: preset.range, fireRate: preset.fireRate, dmg: preset.dmg,
      fireCd: 0.35, healCd: 4.5, muzzleTimer: 0,
    };
    state.allies.push(ally);
    state.stats.alliesRecruited++;
    SFX.ally();
    pushFeed(`${ally.name} (${ally.role}) joined your squad!`, preset.color);
    renderAllyPanel();
  }

  // =========================================================================
  // PLAYER ACTIONS: 7 WEAPONS, INTERACT, SHOP (NO WEAPONS IN SHOP!)
  // =========================================================================
  function selectWeapon(idx) {
    if (!state || !state.running) return;
    if (!state.player.unlocked[idx]) {
      pushFeed(`Locked! Kill a guard carrying ${WEAPONS[idx].name} to loot it!`, '#ff8c95');
      return;
    }
    if (state.player.weaponIdx !== idx || state.player.holstered) {
      state.player.weaponIdx = idx;
      state.player.holstered = false;
      state.reload = null;
      state.equipAnim = 1.0;
    }
    SFX.click();
    updateWeaponBar();
  }

  function toggleHolster() {
    if (!state || !state.running || state.paused || state.shopOpen || state.cardsOpen) return;
    const p = state.player;
    p.holstered = !p.holstered;
    state.reload = null;
    state.equipAnim = 0.85;
    SFX.click();
    pushFeed(p.holstered ? '✊ Fists equipped — unarmed (guards will not tackle you!)' : `Drew ${WEAPONS[p.weaponIdx].name} ([Q] for Fists)`, '#5ef2a5');
    updateWeaponBar();
  }

  function showDialogue(speaker, text, color = '#ffe08a') {
    if (!state) return;
    state.speech = { speaker, text, color, timer: 4.5 };
    pushFeed(`${speaker}: ${text}`, color);
  }

  function startReload(isAuto = false) {
    if (!state || !state.running || state.paused || state.shopOpen || state.cardsOpen) return;
    const p = state.player;
    const w = WEAPONS[p.weaponIdx];
    if (state.reload) return;
    if (!w.magSize) {
      if (!isAuto) { state.inspectAnim = 1.0; SFX.click(); }
      return;
    }
    if (p.mag[w.id] >= w.magSize) {
      if (!isAuto) { state.inspectAnim = 1.0; SFX.click(); }
      return;
    }
    if (p.ammo[w.id] <= 0) {
      if (!isAuto) {
        SFX.dryFire();
        pushFeed(`No reserve ${w.name} ammo! Loot guards or visit Broker [B].`, '#ff8c95');
      }
      return;
    }
    state.inspectAnim = 0;
    state.reload = {
      weaponIdx: w.id,
      timer: 0,
      duration: w.reloadTime,
      shellByShell: !!w.shellByShell,
      wasEmpty: p.mag[w.id] <= 0,
      sfxStage: 0,
    };
  }

  function updateReload(dt) {
    const r = state.reload;
    if (!r) return;
    const p = state.player;
    const w = WEAPONS[r.weaponIdx];
    if (p.weaponIdx !== r.weaponIdx) { state.reload = null; return; }

    r.timer += dt;
    const t = clamp(r.timer / r.duration, 0, 1);

    if (r.shellByShell) {
      // Combat Shotgun: realistic shell-by-shell loading into underside tube!
      if (t >= 0.56 && r.sfxStage < 1) {
        r.sfxStage = 1;
        SFX.shellLoad();
        if (p.ammo[w.id] > 0 && p.mag[w.id] < w.magSize) {
          p.mag[w.id]++;
          p.ammo[w.id]--;
          updateWeaponBar();
        }
      }
      if (r.timer >= r.duration) {
        if (p.mag[w.id] < w.magSize && p.ammo[w.id] > 0) {
          r.timer = 0;
          r.sfxStage = 0;
        } else {
          if (r.wasEmpty) { state.pumpAnim = 1.0; SFX.boltRack(); }
          state.reload = null;
          updateWeaponBar();
        }
      }
    } else if (w.id === 10) {
      // Tactical Crossbow: draw taut bowstring back + seat fresh carbon bolt!
      if (t >= 0.14 && r.sfxStage < 1) { r.sfxStage = 1; SFX.bowCrank(); }
      if (t >= 0.68 && r.sfxStage < 2) { r.sfxStage = 2; SFX.magIn(); }
      if (r.timer >= r.duration) {
        if (p.ammo[10] > 0) { p.mag[10] = 1; p.ammo[10]--; }
        state.reload = null;
        updateWeaponBar();
      }
    } else {
      // Magazine-fed firearms: 1) mag release/out, 2) fresh mag click in, 3) bolt/slide rack!
      if (t >= 0.14 && r.sfxStage < 1) { r.sfxStage = 1; SFX.magOut(); }
      if (t >= 0.54 && r.sfxStage < 2) { r.sfxStage = 2; SFX.magIn(); }
      if (t >= 0.76 && r.sfxStage < 3) { r.sfxStage = 3; SFX.boltRack(); }
      if (r.timer >= r.duration) {
        const needed = Math.min(w.magSize - p.mag[w.id], p.ammo[w.id]);
        p.mag[w.id] += needed;
        p.ammo[w.id] -= needed;
        state.reload = null;
        updateWeaponBar();
      }
    }
  }

  function useMedkit() {
    if (!state || !state.running || state.paused || state.shopOpen) return;
    const p = state.player;
    if (p.medkits <= 0) { pushFeed('No Medkits left!', '#ff8c95'); return; }
    if (p.hp >= p.maxHp) { pushFeed('Already at full health!', '#7ee8ff'); return; }
    p.medkits--;
    const amt = Math.min(45, p.maxHp - p.hp);
    p.hp += amt;
    SFX.heal();
    pushFeed(`Used Medkit (+${Math.round(amt)} HP)`, '#3ddc84');
    updateHUD();
  }

  function toggleFlashlight() {
    if (!state || !state.running || state.paused || state.shopOpen) return;
    state.player.flashlight = !state.player.flashlight;
    SFX.click();
    updateHUD();
  }

  // Universal target finder: hit ANYONE anywhere (guards, bribed, wanderers, NPCs, brokers, hostages, allies, AND corpses!)
  function findHitPersonOrCorpse(aimAng, maxRange, isMelee = false) {
    const p = state.player, z = state.zone;
    let best = null, bestD = maxRange;
    const check = (list, cat, extraCond = null, coneRadius = 0.48) => {
      if (!list) return;
      for (const obj of list) {
        if (extraCond && !extraCond(obj)) continue;
        const d = dist(p.x, p.y, obj.x, obj.y);
        if (d >= bestD) continue;
        const ang = Math.atan2(obj.y - p.y, obj.x - p.x);
        const cone = isMelee ? 0.72 : Math.max(cat === 'watchtower' ? 0.08 : 0.058, Math.atan2(coneRadius, d));
        if (Math.abs(normAngle(ang - aimAng)) <= cone && hasLineOfSight(p.x, p.y, obj.x, obj.y, false)) {
          bestD = d;
          best = { cat, obj };
        }
      }
    };
    check(z.enemies, 'enemy');
    check(z.watchtowers, 'watchtower', wt => !wt.dead, 0.66);
    check(z.targets, 'target', tg => !tg.down);
    check(z.wanderers, 'wanderer');
    check(z.npcs, 'npc');
    check(z.brokers, 'broker');
    check(z.hostages, 'hostage', h => !h.rescued);
    check(state.allies, 'ally');
    if (!best) check(state.ragdolls, 'corpse');
    return best;
  }

  // =========================================================================
  // GTA 6 REALISTIC BALLISTICS: 3D TRACERS, IMPACT PARTICLES, BLOOD POOLS & WANTED HEAT
  // =========================================================================
  function spawnImpactParticles(wx, wy, wz, kind = 'blood', count = 10) {
    if (!state || !state.particles3d) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = kind === 'spark' ? rand(1.8, 5.2) : kind === 'blood' ? rand(0.9, 3.4) : rand(0.6, 2.4);
      state.particles3d.push({
        x: wx + rand(-0.06, 0.06),
        y: wy + rand(-0.06, 0.06),
        z: clamp(wz + rand(-0.12, 0.14), 0.08, 2.6),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: kind === 'spark' ? rand(1.4, 4.2) : kind === 'blood' ? rand(0.6, 2.8) : rand(0.4, 1.9),
        size: kind === 'dust' ? rand(0.055, 0.11) : kind === 'spark' ? rand(0.024, 0.045) : rand(0.03, 0.065),
        kind,
        life: kind === 'dust' ? rand(0.35, 0.65) : kind === 'spark' ? rand(0.22, 0.45) : rand(0.32, 0.62),
        maxLife: 0.65,
      });
    }
    if (state.particles3d.length > 140) state.particles3d.splice(0, state.particles3d.length - 140);
  }

  function spawnBloodPool(wx, wy) {
    if (!state || !state.bloodPools) return;
    state.bloodPools.push({ x: wx, y: wy, r: 0.08, maxR: rand(0.42, 0.68), alpha: 0.72 });
    if (state.bloodPools.length > 26) state.bloodPools.shift();
  }

  function spawnPlayerTracer(endX, endY, endZ, isBolt = false) {
    if (!state || !state.tracers) return;
    const p = state.player;
    const rightX = -Math.sin(p.angle), rightY = Math.cos(p.angle);
    const sx = p.x + Math.cos(p.angle) * 0.42 + rightX * (state.adsBlend > 0.5 ? 0.02 : 0.14);
    const sy = p.y + Math.sin(p.angle) * 0.42 + rightY * (state.adsBlend > 0.5 ? 0.02 : 0.14);
    state.tracers.push({
      x1: sx, y1: sy, z1: 0.44 - state.waterSink * 0.18,
      x2: endX, y2: endY, z2: endZ,
      life: isBolt ? 0.18 : 0.11,
      maxLife: isBolt ? 0.18 : 0.11,
      color: isBolt ? '#63f5b2' : '#ffe38a',
    });
  }

  function raycastWallImpact(aimAng, maxRange) {
    const p = state.player;
    const dx = Math.cos(aimAng), dy = Math.sin(aimAng);
    for (let d = 0.35; d <= maxRange; d += 0.18) {
      const tx = p.x + dx * d, ty = p.y + dy * d;
      if (isSolidCell(cellAt(tx, ty))) {
        return { x: p.x + dx * Math.max(0.25, d - 0.14), y: p.y + dy * Math.max(0.25, d - 0.14), hitWall: true };
      }
    }
    return { x: p.x + dx * maxRange, y: p.y + dy * maxRange, hitWall: false };
  }

  function raiseWanted(minStars, duration = 18) {
    if (!state) return;
    const next = clamp(Math.max(state.wantedStars || 0, minStars), 0, 5);
    if (next > (state.wantedStars || 0)) {
      state.wantedStars = next;
      pushFeed(`★ WANTED LEVEL ${'★'.repeat(next)}${'☆'.repeat(5 - next)}`, '#ff5a69');
    }
    state.wantedTimer = Math.max(state.wantedTimer || 0, isOutsideNorthKorea() ? duration * 0.55 : duration);
    state.wantedCooldown = 0;
  }

  function kickRagdoll(rg, weaponId) {
    const p = state.player;
    const ang = Math.atan2(rg.y - p.y, rg.x - p.x) + rand(-0.18, 0.18);
    const force = weaponId === 7 ? 7.2 : (weaponId === 9 || weaponId === 3) ? 5.6 : weaponId === 0 ? 3.2 : 4.2;
    rg.settled = false;
    rg.vx = Math.cos(ang) * force;
    rg.vy = Math.sin(ang) * force;
    rg.vz = Math.max(rg.vz, weaponId === 7 ? 3.2 : 1.8);
    rg.bodyRotV += rand(-7, 7);
    rg.yawV = rand(-5, 5);
    rg.armLV += rand(-10, 10); rg.armRV += rand(-10, 10);
    rg.legLV += rand(-8, 8); rg.legRV += rand(-8, 8);
    SFX.thud();
  }

  function damageAnyTarget(hit, dmg, weaponId, specialMsg = null) {
    if (!hit) return;
    const { cat, obj } = hit;
    const boostedDmg = Math.round(dmg * (state.player.dmgBoost || 1.0));
    if (cat === 'target') {
      obj.down = true;
      obj.respawnTimer = 2.6;
      state.rangeHits = (state.rangeHits || 0) + 1;
      state.player.money += 10;
      state.stats.moneyCollected += 10;
      state.hitmarkerTimer = 0.16;
      SFX.cash();
      pushFeed(`🎯 BULLSEYE! +$10 Cash (Range Hits: ${state.rangeHits})`, '#5ef2a5');
      updateHUD();
      return;
    }
    if (cat !== 'corpse' && cat !== 'ally') {
      state.lastShotTarget = { cat, obj };
    }
    if (cat === 'enemy') {
      if (obj.state === 'bribed') obj.state = 'alert';
      damageEnemy(obj, boostedDmg, specialMsg);
      return;
    }
    if (cat === 'watchtower') {
      if (obj.dead) return;
      if (obj.hp === undefined) { obj.hp = 70; obj.maxHp = 70; }
      obj.hp -= boostedDmg;
      obj.hitFlash = 0.16;
      state.hitmarkerTimer = 0.16;
      SFX.hit();
      if (obj.hp <= 0) {
        const z = state.zone;
        obj.dead = true;
        obj.locked = false;
        obj.provoked = false;
        obj.hp = 0;
        state.stats.guardsEliminated++;
        spawnImpactParticles(obj.x, obj.y, 1.72, 'blood', 14);
        spawnImpactParticles(obj.x, obj.y, 1.62, 'spark', 12);
        spawnBloodPool(obj.x, obj.y);
        raiseWanted(Math.min(5, Math.max(3, (state.wantedStars || 0) + 1)), 22);
        if (state.lastShotTarget && state.lastShotTarget.obj === obj) state.lastShotTarget = null;
        // Launch the dead watchtower sniper's 3D ragdoll right off the elevated deck to the ground!
        spawnRagdoll(
          { x: obj.x, y: obj.y, angle: obj.spotAngle !== undefined ? obj.spotAngle : (obj.baseAngle || 0), kind: 'sniper' },
          weaponId,
          { coat: '#3b4f39', hat: '#2b3829' },
          2.65
        );
        const svd = WEAPONS[9];
        z.pickups.push({ x: obj.x + 0.35, y: obj.y + 0.25, kind: 'money', amount: 60 });
        z.pickups.push({ x: obj.x - 0.32, y: obj.y + 0.22, kind: 'weapon', weaponId: svd.id, ammo: svd.dropAmmo });
        SFX.thud();
        pushFeed(`☠ WATCHTOWER SNIPER KILLED! Dropped ${svd.name} + $60!`, '#5ef2a5');
        // Nearby ground guards witnessing the kill react
        for (const other of z.enemies) {
          if (other.state === 'bribed' || other.kind === 'snitch') continue;
          if (dist(obj.x, obj.y, other.x, other.y) < 9.5 && hasLineOfSight(other.x, other.y, obj.x, obj.y, true)) {
            other.provoked = true;
            other.state = 'alert';
            other.targetX = state.player.x;
            other.targetY = state.player.y;
            other.alertTimer = 12.0;
          }
        }
      } else {
        // Wounded watchtower sniper immediately fights back (even during Daytime!)
        const wasCalm = !obj.provoked && !state.isNightPhase;
        obj.provoked = true;
        obj.locked = true;
        obj.spotAngle = Math.atan2(state.player.y - obj.y, state.player.x - obj.x);
        if (wasCalm) {
          SFX.alarm();
          state.alarmTimer = Math.max(state.alarmTimer, 6.0);
          pushFeed('⚠ TOWER SNIPER PROVOKED! Guards are opening fire!', '#ff5a69');
        }
        for (const other of state.zone.enemies) {
          if (other.state === 'bribed' || other.kind === 'snitch') continue;
          if (dist(obj.x, obj.y, other.x, other.y) < 8.5 && hasLineOfSight(other.x, other.y, obj.x, obj.y, true)) {
            other.provoked = true;
            other.state = 'alert';
            other.targetX = state.player.x;
            other.targetY = state.player.y;
            other.alertTimer = 12.0;
          }
        }
      }
      return;
    }
    if (cat === 'corpse') {
      kickRagdoll(obj, weaponId);
      state.hitmarkerTimer = 0.12;
      return;
    }
    // Damage & kill ANY civilian / wanderer / NPC / broker / hostage / ally anywhere!
    if (obj.hp === undefined) { obj.hp = cat === 'broker' ? 60 : 45; obj.maxHp = obj.hp; }
    obj.hp -= boostedDmg;
    obj.hitFlash = 0.16;
    state.hitmarkerTimer = 0.14;
    SFX.hit();

    if (obj.hp <= 0) {
      const z = state.zone;
      let coat = '#5c6873', hat = '#323a42', label = obj.name || obj.label || 'Civilian', cash = 25;
      if (cat === 'wanderer') {
        const i = z.wanderers.indexOf(obj); if (i !== -1) z.wanderers.splice(i, 1);
        coat = '#4b5a6e'; hat = '#28303b'; cash = 20;
      } else if (cat === 'npc') {
        const i = z.npcs.indexOf(obj); if (i !== -1) z.npcs.splice(i, 1);
        coat = obj.kind === 'doctor' ? '#e4ecf4' : obj.kind === 'mechanic' ? '#2e5d91' : '#636f7a';
        hat = obj.kind === 'mechanic' ? '#f5c542' : '#3a424c';
        cash = 35;
      } else if (cat === 'broker') {
        const i = z.brokers.indexOf(obj); if (i !== -1) z.brokers.splice(i, 1);
        coat = '#6b4b32'; hat = '#261e18'; cash = 95;
        z.pickups.push({ x: obj.x - 0.15, y: obj.y + 0.15, kind: 'money', amount: 50 });
      } else if (cat === 'hostage') {
        const i = z.hostages.indexOf(obj); if (i !== -1) z.hostages.splice(i, 1);
        coat = '#6c7782'; hat = '#2c333b'; cash = 25;
      } else if (cat === 'ally') {
        const i = state.allies.indexOf(obj); if (i !== -1) state.allies.splice(i, 1);
        coat = '#2b5580'; hat = '#223142'; cash = 40;
        renderAllyPanel();
      }
      spawnRagdoll(obj, weaponId, { coat, hat });
      spawnImpactParticles(obj.x, obj.y, 0.56, 'blood', 12);
      spawnBloodPool(obj.x, obj.y);
      z.pickups.push({ x: obj.x + 0.15, y: obj.y + 0.1, kind: 'money', amount: cash });
      pushFeed(`☠ Eliminated ${label} (+$${cash}) — you can push their corpse!`, '#ff8c95');
    } else if (cat === 'wanderer') {
      // Wounded wanderer panics and runs away from you!
      const away = Math.atan2(obj.y - state.player.y, obj.x - state.player.x);
      obj.tx = clamp(obj.x + Math.cos(away) * 5, 1.5, state.zone.W - 1.5);
      obj.ty = clamp(obj.y + Math.sin(away) * 5, 1.5, state.zone.H - 1.5);
      obj.speed = 2.8;
      obj.pauseTimer = 0;
    }
  }

  function performAttack() {
    const p = state.player;
    if (p.attackCd > 0) return;

    // FISTS ATTACK: Alternating Left Jab / Right Cross while unarmed (guards don't flag Fists as a weapon!)
    if (p.holstered) {
      p.attackCd = 0.28;
      state.punchAnim = 1.0;
      state.punchHand = 1 - (state.punchHand || 0);
      state.playerFireActive = 0.65;
      SFX.punch();
      const hit = findHitPersonOrCorpse(p.angle, 1.85, true);
      if (hit) {
        const stealth = hit.cat === 'enemy' && hit.obj.state !== 'alert';
        damageAnyTarget(hit, stealth ? 55 : 28, 0, stealth ? 'KNOCKOUT PUNCH!' : null);
      }
      return;
    }

    const w = WEAPONS[p.weaponIdx];

    if (w.type === 'melee') {
      p.attackCd = w.cooldown;
      state.slashAnim = 1.0;
      state.playerFireActive = 0.65;
      SFX.knife();
      const hit = findHitPersonOrCorpse(p.angle, w.range, true);
      if (hit) {
        const stealth = hit.cat === 'enemy' && hit.obj.state !== 'alert';
        damageAnyTarget(hit, stealth ? w.stealthDamage : w.damage, 0, stealth ? 'SILENT TAKEDOWN!' : null);
      }
    } else if (w.type === 'gun' || w.type === 'shotgun') {
      // Emergency interrupt for shell-by-shell shotgun reload if at least 1 shell is loaded!
      if (state.reload) {
        if (state.reload.shellByShell && p.mag[p.weaponIdx] > 0) {
          state.reload = null;
        } else {
          return;
        }
      }
      if (p.mag[p.weaponIdx] <= 0) {
        if (p.ammo[p.weaponIdx] > 0) {
          startReload(true);
          return;
        }
        pushFeed('Out of ammo! Press [1] for Knife or buy Ammo at Broker [B].', '#ff8c95');
        p.attackCd = 0.35;
        SFX.dryFire();
        return;
      }
      p.mag[p.weaponIdx]--;
      p.attackCd = w.cooldown;
      state.playerFireActive = Math.max(0.65, w.cooldown + 0.35);
      state.recoil = w.recoil || 0.7;
      state.pitchKick = Math.min(26, state.pitchKick + (w.recoil || 0.7) * 14);
      state.camShake = Math.min(1.0, (state.camShake || 0) + (w.id === 7 ? 0.55 : w.id === 9 || w.id === 3 ? 0.45 : w.id === 10 ? 0.12 : 0.22));
      if (w.id === 7) state.pumpAnim = 1.0; // Combat Shotgun pump
      state.muzzleFlash = w.flash || 0;
      if (SFX[w.sfx]) SFX[w.sfx]();
      else SFX.rifle();

      // Eject spinning brass casing / shotgun hull (except silent Crossbow!)
      if (w.id !== 10) {
        SFX.shellClink();
        const isHull = w.id === 7;
        state.shells.push({
          x: canvas.width * (state.adsBlend > 0.5 ? 0.54 : 0.66),
          y: canvas.height * (state.adsBlend > 0.5 ? 0.62 : 0.70),
          vx: rand(210, 340),
          vy: rand(-260, -170),
          rot: rand(0, 6.28),
          vrot: rand(12, 24),
          isHull,
          life: 0.75,
        });
        for (let smi = 0; smi < 2; smi++) {
          state.gunSmokes.push({
            x: canvas.width * (state.adsBlend > 0.5 ? 0.50 : 0.60) + rand(-10, 10),
            y: canvas.height * (state.adsBlend > 0.5 ? 0.52 : 0.60) + rand(-8, 8),
            vx: rand(-18, 22),
            vy: rand(-75, -45),
            r: rand(10, 18),
            life: 0.55,
            maxLife: 0.55,
          });
        }
      }
      alertNoise(p.x, p.y, w.noise);

      const shots = w.type === 'shotgun' ? w.pellets : 1;
      for (let s = 0; s < shots; s++) {
        const spreadOff = w.type === 'shotgun' ? (s - 2) * 0.065 + rand(-0.02, 0.02) : 0;
        const aimAng = normAngle(p.angle + spreadOff);
        const hit = findHitPersonOrCorpse(aimAng, w.range, false);
        if (hit) {
          const tz = hit.cat === 'watchtower' ? 1.72 : hit.cat === 'corpse' ? 0.14 : 0.56;
          spawnPlayerTracer(hit.obj.x, hit.obj.y, tz, w.id === 10);
          spawnImpactParticles(hit.obj.x, hit.obj.y, tz, hit.cat === 'target' ? 'spark' : 'blood', hit.cat === 'watchtower' ? 10 : 8);
          // Player's bullets/bolts ALWAYS one-shot kill any living target!
          damageAnyTarget(hit, 9999, w.id);
        } else {
          const wallHit = raycastWallImpact(aimAng, Math.min(w.range, 24));
          spawnPlayerTracer(wallHit.x, wallHit.y, clamp(0.50 + p.pitch * 0.42, 0.12, 1.35), w.id === 10);
          if (wallHit.hitWall) {
            spawnImpactParticles(wallHit.x, wallHit.y, clamp(0.50 + p.pitch * 0.32, 0.15, 0.95), 'dust', w.type === 'shotgun' ? 4 : 7);
            spawnImpactParticles(wallHit.x, wallHit.y, clamp(0.50 + p.pitch * 0.32, 0.15, 0.95), 'spark', 4);
          }
        }
      }
      updateWeaponBar();
      // Auto-reload Crossbow right after firing its single bolt, or guns when mag hits 0!
      if (p.mag[p.weaponIdx] <= 0 && p.ammo[p.weaponIdx] > 0 && w.id === 10) {
        startReload(true);
      }
    } else if (w.type === 'smoke') {
      if (p.ammo[11] <= 0) {
        pushFeed('No Smoke Bombs left!', '#ff8c95');
        p.attackCd = 0.4;
        return;
      }
      p.ammo[11]--;
      p.attackCd = w.cooldown;
      state.recoil = 0.8;
      let sx = p.x, sy = p.y;
      for (let step = 0.3; step <= 3.5; step += 0.25) {
        const tx = p.x + Math.cos(p.angle) * step;
        const ty = p.y + Math.sin(p.angle) * step;
        if (isSolidCell(cellAt(tx, ty))) break;
        sx = tx; sy = ty;
      }
      state.smokes.push({ x: sx, y: sy, r: 2.0, life: 10.0, maxLife: 10.0 });
      SFX.smoke();
      pushFeed('Smoke Bomb deployed — sightlines blocked!', '#c9d6e5');
      updateWeaponBar();
    }
  }

  // =========================================================================
  // ARTICULATED 3D RAGDOLL PHYSICS ENGINE (MULTI-LIMB TUMBLE + WALL/FLOOR BOUNCE)
  // =========================================================================
  function spawnRagdoll(e, weaponId, customPal = null, startZ = 0.45) {
    const p = state.player;
    const pushAng = Math.atan2(e.y - p.y, e.x - p.x) + rand(-0.22, 0.22);
    // Weapon-realistic knockback impulse! Shotgun, Deagle, LMG & Sniper launch bodies dramatically!
    const force = weaponId === 7 ? 6.8 : (weaponId === 9 || weaponId === 3) ? 5.2 : (weaponId === 6 || weaponId === 8) ? 4.0 : weaponId === 0 ? 1.7 : 2.8;
    const upForce = weaponId === 7 ? 3.7 : (weaponId === 9 || weaponId === 3) ? 2.9 : weaponId === 0 ? 1.1 : 2.1;

    const palette = customPal || (e.kind === 'heavy' ? { coat: '#40262b', hat: '#21262e' }
      : e.kind === 'officer' ? { coat: '#353e4a', hat: '#262d36' }
      : e.kind === 'sniper' ? { coat: '#243628', hat: '#1a291d' }
      : e.kind === 'snitch' ? { coat: '#544e46', hat: '#36322c' }
      : e.kind === 'dog' ? { coat: '#382c22', hat: '#241c15' }
      : { coat: '#3c4d3b', hat: '#2c3a2b' });

    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const rg = {
      x: e.x, y: e.y, z: startZ,
      vx: Math.cos(pushAng) * force,
      vy: Math.sin(pushAng) * force,
      vz: upForce,
      yaw: e.angle !== undefined ? e.angle : pushAng,
      yawV: rand(-3.5, 3.5),
      kind: e.kind,
      isDog: e.kind === 'dog',
      coat: palette.coat,
      hat: palette.hat,
      // Articulated joint angles & angular velocities for real ragdoll flailing!
      bodyRot: rand(-0.2, 0.2),
      bodyRotV: (Math.random() < 0.5 ? -1 : 1) * rand(4.5, 9.5),
      fallDir: Math.random() < 0.5 ? -1 : 1,
      armL: rand(-0.4, 0.4), armLV: rand(-11, 11),
      armR: rand(-0.4, 0.4), armRV: rand(-11, 11),
      legL: rand(-0.2, 0.2), legLV: rand(-9, 9),
      legR: rand(-0.2, 0.2), legRV: rand(-9, 9),
      headRot: 0, headRotV: rand(-8, 8),
      bounces: 0,
      settled: false,
      inWater: false,
      canvas: c,
      ctx: c.getContext('2d'),
    };
    drawRagdollPose(rg);
    state.ragdolls.push(rg);
    if (state.ragdolls.length > 20) state.ragdolls.shift();
  }

  function drawRagdollPose(rg) {
    const g = rg.ctx;
    g.clearRect(0, 0, 64, 64);

    // Ground shadow scales with height z
    const shadowAlpha = clamp(0.45 - rg.z * 0.25, 0.1, 0.45);
    g.fillStyle = `rgba(0,0,0,${shadowAlpha.toFixed(2)})`;
    g.beginPath(); g.ellipse(32, 58, 19, 4.5, 0, 0, Math.PI * 2); g.fill();

    // Vertical offset inside 64x64 sprite based on tumble height z
    const cy = clamp(50 - rg.z * 26, 18, 52);

    g.save();
    g.translate(32, cy);
    g.rotate(rg.bodyRot);

    if (rg.isDog) {
      // Ragdolled patrol hound
      g.fillStyle = rg.coat;
      g.fillRect(-14, -5, 28, 10);
      g.fillStyle = rg.hat;
      g.save(); g.translate(-10, 4); g.rotate(rg.legL); g.fillRect(-2, 0, 4, 10); g.restore();
      g.save(); g.translate(10, 4); g.rotate(rg.legR); g.fillRect(-2, 0, 4, 10); g.restore();
      g.beginPath(); g.arc(16, -2, 6, 0, Math.PI * 2); g.fill();
      g.restore();
      return;
    }

    // Articulated Legs flailing from hip
    g.save(); g.translate(-5, 8); g.rotate(rg.legL);
    g.fillStyle = '#1d232b'; g.fillRect(-3.5, 0, 7, 16);
    g.fillStyle = '#111419'; g.fillRect(-4, 13, 8, 5);
    g.restore();

    g.save(); g.translate(5, 8); g.rotate(rg.legR);
    g.fillStyle = '#1d232b'; g.fillRect(-3.5, 0, 7, 16);
    g.fillStyle = '#111419'; g.fillRect(-4, 13, 8, 5);
    g.restore();

    // Torso
    g.fillStyle = rg.coat;
    g.fillRect(-10, -11, 20, 21);
    g.fillStyle = '#14171c';
    g.fillRect(-10, 4, 20, 3.5);

    // Articulated Arms flailing from shoulders
    g.save(); g.translate(-10, -8); g.rotate(rg.armL);
    g.fillStyle = rg.coat; g.fillRect(-3, 0, 6, 15);
    g.fillStyle = '#ddb28e'; g.beginPath(); g.arc(0, 16, 3, 0, Math.PI * 2); g.fill();
    g.restore();

    g.save(); g.translate(10, -8); g.rotate(rg.armR);
    g.fillStyle = rg.coat; g.fillRect(-3, 0, 6, 15);
    g.fillStyle = '#ddb28e'; g.beginPath(); g.arc(0, 16, 3, 0, Math.PI * 2); g.fill();
    g.restore();

    // Head snapping with inertia + knocked cap
    g.save(); g.translate(0, -16); g.rotate(rg.headRot);
    g.fillStyle = '#e0b491'; g.beginPath(); g.arc(0, 0, 6.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = rg.hat; g.fillRect(-7, -7, 14, 4.5);
    g.restore();

    g.restore();
  }

  function updateRagdolls(dt) {
    const p = state.player;
    for (const rg of state.ragdolls) {
      if (rg.pushSfxCd > 0) rg.pushSfxCd = Math.max(0, rg.pushSfxCd - dt);

      // INTERACTIVE CORPSE PUSHING: walk or sprint into any 3D corpse to shove & roll it around!
      const dPlayer = dist(p.x, p.y, rg.x, rg.y);
      if (dPlayer < 0.66 && dPlayer > 0.01) {
        const pushAng = Math.atan2(rg.y - p.y, rg.x - p.x);
        const sprinting = keys['ShiftLeft'] || keys['ShiftRight'];
        const shoveSpd = sprinting ? 4.0 : 2.25;
        rg.settled = false;
        rg.vx = Math.cos(pushAng) * shoveSpd;
        rg.vy = Math.sin(pushAng) * shoveSpd;
        rg.vz = Math.max(rg.vz, sprinting ? 0.65 : 0.25);
        rg.yawV = (rg.yawV || 0) + rand(-3.5, 3.5);
        rg.armLV += rand(-6.5, 6.5);
        rg.armRV += rand(-6.5, 6.5);
        rg.legLV += rand(-5.0, 5.0);
        rg.legRV += rand(-5.0, 5.0);
        if (!rg.pushSfxCd) { SFX.thud(); rg.pushSfxCd = 0.28; }
      }

      if (rg.settled) continue;

      // Move horizontally with real wall bounce!
      const nx = rg.x + rg.vx * dt;
      if (isSolidCell(cellAt(nx, rg.y))) {
        rg.vx *= -0.45; // Ricochet off wall!
        rg.bodyRotV *= -0.7;
        SFX.thud();
      } else {
        rg.x = nx;
      }
      const ny = rg.y + rg.vy * dt;
      if (isSolidCell(cellAt(rg.x, ny))) {
        rg.vy *= -0.45;
        rg.bodyRotV *= -0.7;
        SFX.thud();
      } else {
        rg.y = ny;
      }

      // Gravity & vertical floor bounce
      rg.vz -= 12.5 * dt;
      rg.z += rg.vz * dt;
      if (rg.z <= 0) {
        rg.z = 0;
        if (Math.abs(rg.vz) > 1.1) {
          rg.vz = -rg.vz * 0.34;
          rg.vx *= 0.62;
          rg.vy *= 0.62;
          rg.bounces++;
          if (state.zone.isRiverStage && floorAt(rg.x, rg.y) === 6) {
            rg.inWater = true;
            SFX.splash();
          } else {
            SFX.thud();
          }
          // Floor impact whips limbs outward naturally!
          rg.armLV += rand(-6, 6);
          rg.armRV += rand(-6, 6);
          rg.legLV += rand(-4, 4);
          rg.legRV += rand(-4, 4);
        } else {
          rg.vz = 0;
          rg.vx *= Math.pow(0.06, dt);
          rg.vy *= Math.pow(0.06, dt);
        }
      }

      // River current carries bodies knocked into the Yalu/Tumen!
      if (rg.inWater && state.zone.isRiverStage) {
        rg.vx += state.zone.riverInfo.currentSpeed * 0.5 * dt;
      }

      // Tip smoothly toward flat sprawled angle (~ +/- PI/2) with spring damping on limbs
      const targetRot = rg.fallDir * (Math.PI * 0.48);
      if (rg.z === 0) {
        rg.bodyRotV += (targetRot - rg.bodyRot) * 14 * dt;
        rg.bodyRotV *= Math.pow(0.08, dt);
      }
      rg.bodyRot += rg.bodyRotV * dt;
      rg.yaw = (rg.yaw || 0) + (rg.yawV || 0) * dt;
      rg.yawV = (rg.yawV || 0) * Math.pow(0.18, dt);

      // Damped limb flail physics
      const limbDamp = Math.pow(0.14, dt);
      rg.armL = clamp(rg.armL + rg.armLV * dt, -2.5, 2.5); rg.armLV *= limbDamp;
      rg.armR = clamp(rg.armR + rg.armRV * dt, -2.5, 2.5); rg.armRV *= limbDamp;
      rg.legL = clamp(rg.legL + rg.legLV * dt, -1.2, 1.2); rg.legLV *= limbDamp;
      rg.legR = clamp(rg.legR + rg.legRV * dt, -1.2, 1.2); rg.legRV *= limbDamp;
      rg.headRot = clamp(rg.headRot + rg.headRotV * dt, -0.9, 0.9); rg.headRotV *= limbDamp;

      drawRagdollPose(rg);

      // Settle once motion stops so finished corpses cost zero CPU!
      const speedMag = Math.hypot(rg.vx, rg.vy, rg.vz) + Math.abs(rg.bodyRotV) * 0.25;
      if (rg.z === 0 && speedMag < 0.08 && !rg.inWater) {
        rg.settled = true;
      }
    }
  }

  function damageEnemy(e, dmg, specialMsg = null) {
    e.hp -= dmg;
    e.hitFlash = 0.16;
    state.hitmarkerTimer = 0.14;
    SFX.hit();

    if (e.hp <= 0) {
      const idx = state.zone.enemies.indexOf(e);
      if (idx !== -1) state.zone.enemies.splice(idx, 1);
      if (e.kind !== 'snitch') {
        state.stats.guardsEliminated++;
        const nextStar = state.stats.guardsEliminated >= 6 ? 5 : state.stats.guardsEliminated >= 4 ? 4 : 3;
        raiseWanted(nextStar, 22);
      }
      // Launch articulated 3D ragdoll with current weapon knockback!
      spawnRagdoll(e, state.player.weaponIdx);
      spawnImpactParticles(e.x, e.y, 0.56, 'blood', 14);
      spawnBloodPool(e.x, e.y);
      const cashDrop = e.kind === 'heavy' ? 55 : e.kind === 'officer' ? 50 : 30;
      state.zone.pickups.push({ x: e.x + 0.18, y: e.y + 0.12, kind: 'money', amount: cashDrop });

      // ARMED GUARDS ALWAYS DROP THEIR WEAPON ON DEATH! (Dogs & Snitches drop cash only)
      if (e.carryWeapon !== null && e.carryWeapon !== undefined) {
        const dropW = WEAPONS[e.carryWeapon] || WEAPONS[1];
        state.zone.pickups.push({
          x: e.x - 0.12, y: e.y - 0.1,
          kind: 'weapon',
          weaponId: dropW.id,
          ammo: dropW.dropAmmo,
        });
        pushFeed(
          specialMsg
            ? `${specialMsg} Guard dropped ${dropW.name}!`
            : `Guard defeated — dropped ${dropW.name} + $${cashDrop}!`,
          '#ffd166'
        );
      } else {
        const label = e.kind === 'dog' ? 'Patrol Hound neutralized' : 'Camp Snitch silenced';
        pushFeed(`${label} (+$${cashDrop})`, '#7ee8ff');
      }
      // Snitches are non-guard NPCs — attacking/silencing them does NOT provoke guards!
      if (e.kind !== 'snitch') {
        const wasSilentKill = (specialMsg === 'SILENT TAKEDOWN!');
        for (const other of state.zone.enemies) {
          if (other.state === 'bribed' || other.kind === 'snitch') continue;
          const dOther = dist(e.x, e.y, other.x, other.y);
          if (dOther < (wasSilentKill ? 3.2 : 8.5) && hasLineOfSight(other.x, other.y, e.x, e.y, true)) {
            other.provoked = true;
            other.state = 'alert';
            other.targetX = state.player.x;
            other.targetY = state.player.y;
            other.alertTimer = 12.0;
          }
        }
      }
    } else if (e.kind === 'snitch') {
      // Snitch is a non-guard NPC: never provokes guards in daytime; panics & runs away!
      const away = Math.atan2(e.y - state.player.y, e.x - state.player.x);
      e.angle = away;
      moveWithCollision(e, Math.cos(away) * 0.45, Math.sin(away) * 0.45);
      showDialogue('CAMP SNITCH', '"Hey! Stop hitting me — I\'m not a guard!"', '#ff9f66');
    } else {
      // Attacked guard IMMEDIATELY fights back — even during Daytime!
      const wasCalm = !e.provoked && !state.isNightPhase;
      e.provoked = true;
      e.state = 'alert';
      e.targetX = state.player.x;
      e.targetY = state.player.y;
      e.alertTimer = 14.0;
      if (wasCalm) {
        SFX.alarm();
        state.alarmTimer = Math.max(state.alarmTimer, 6.0);
        raiseWanted(2, 16);
        pushFeed('⚠ GUARD PROVOKED! Guards are attacking you!', '#ff5a69');
      }
      for (const other of state.zone.enemies) {
        if (other === e || other.state === 'bribed' || other.kind === 'snitch') continue;
        if (dist(e.x, e.y, other.x, other.y) < 7.5 && hasLineOfSight(other.x, other.y, e.x, e.y, true)) {
          other.provoked = true;
          other.state = 'alert';
          other.targetX = state.player.x;
          other.targetY = state.player.y;
          other.alertTimer = 12.0;
        }
      }
    }
  }

  function findNearestInteract() {
    const p = state.player;
    const z = state.zone;
    let best = null, bestScore = 2.45;
    const consider = (x, y, kind, obj, label) => {
      const d = dist(p.x, p.y, x, y);
      if (d > 2.35) return;
      const angDiff = Math.abs(normAngle(Math.atan2(y - p.y, x - p.x) - p.angle));
      const score = d + angDiff * 0.45;
      if (score < bestScore && hasLineOfSight(p.x, p.y, x, y, false)) {
        bestScore = score;
        best = { kind, obj, label };
      }
    };
    for (const c of z.crates) if (!c.opened) consider(c.x, c.y, 'crate', c, c.isSupply ? 'Collect Camp 14 Supply Crate' : 'Loot Supply Crate');
    for (const ch of (z.chests || [])) if (!ch.opened) consider(ch.x, ch.y, 'chest', ch, 'Open Loot Chest 💰');
    for (const h of z.hostages) if (!h.rescued) consider(h.x, h.y, 'hostage', h, `Rescue ${h.name} (${ALLY_PRESETS[h.allyType].role})`);
    for (const b of z.brokers) consider(b.x, b.y, 'broker', b, `Trade with ${b.name}`);
    for (const n of (z.npcs || [])) {
      if (n.used) {
        consider(n.x, n.y, 'talk_npc', n, `Talk to ${n.name}`);
        continue;
      }
      if (n.kind === 'prisoner') consider(n.x, n.y, 'npc', n, `Talk to ${n.name} (Intel & Cash)`);
      else if (n.kind === 'mechanic') consider(n.x, n.y, 'npc', n, `${n.name}: Armor & Fence Sabotage ($${n.cost})`);
      else if (n.kind === 'doctor') consider(n.x, n.y, 'npc', n, `${n.name}: Full Squad Heal + Free Medkit`);
      else if (n.kind === 'ferryman') consider(n.x, n.y, 'npc', n, `${n.name}: Launch 3-Smoke River Barrage ($${n.cost})`);
      else if (n.kind === 'eat_noodles') consider(n.x, n.y, 'npc', n, `Eat Beijing Roast Duck & Noodles ($${n.cost} • +15 Max HP & Full Heal!)`);
      else if (n.kind === 'eat_dumplings') consider(n.x, n.y, 'npc', n, `Eat Street Dumplings ($${n.cost} • +15 Max Stamina & +6% Speed!)`);
      else if (n.kind === 'eat_tea') consider(n.x, n.y, 'npc', n, `Drink Beijing Herbal Tea ($${n.cost} • +12% Weapon Damage!)`);
      else if (n.kind === 'range_ammo') consider(n.x, n.y, 'npc', n, `Refill ALL Gun Ammo FREE (Practice Range)`);
    }
    for (const e of z.enemies) {
      if (e.state !== 'bribed' && e.bribeCost > 0) {
        const who = e.kind === 'snitch' ? 'Snitch' : 'Officer';
        consider(e.x, e.y, 'bribe', e, `Bribe ${who} ($${e.bribeCost})`);
      } else {
        const gName = e.kind === 'dog' ? 'Guard Hound' : e.kind === 'snitch' ? 'Camp Snitch' : e.kind === 'heavy' ? 'Heavy Guard' : e.kind === 'sniper' ? 'Watch Sniper' : e.kind === 'officer' ? 'Officer' : 'Guard';
        consider(e.x, e.y, 'talk_guard', e, `Talk to ${gName}`);
      }
    }
    for (const w of (z.wanderers || [])) {
      consider(w.x, w.y, 'talk_wanderer', w, `Talk to ${w.label || 'Villager'}`);
    }
    for (const a of state.allies) {
      consider(a.x, a.y, 'talk_ally', a, `Talk to ${a.name} (${a.role})`);
    }
    return best;
  }

  function performInteract() {
    if (!state || !state.running || state.paused || state.shopOpen) return;
    const target = state.nearestInteract;
    if (!target) return;
    const p = state.player;

    if (target.kind === 'crate') {
      const c = target.obj;
      c.opened = true;
      const L = c.loot;
      if (c.isSupply && state.stageIdx === 0) {
        state.suppliesCollected = Math.min(state.suppliesNeeded, state.suppliesCollected + 1);
      }
      if (L.money) { p.money += L.money; state.stats.moneyCollected += L.money; }
      if (L.smoke) p.ammo[11] += L.smoke;
      if (L.medkit) p.medkits += L.medkit;
      SFX.pickup();
      pushFeed(L.text || 'Supply Collected!', '#ffd166');
      if (state.stageIdx === 0 && state.suppliesCollected >= state.suppliesNeeded && !state.nightCurfewStarted) {
        pushFeed('All 3 supplies gathered! Hide indoors or in Tall Grass when Night falls!', '#7ee8ff');
      }
      checkUnlockVillageTrail();
      updateHUD();
    } else if (target.kind === 'chest') {
      const ch = target.obj;
      ch.opened = true;
      const L = ch.loot;
      if (L.money) { p.money += L.money; state.stats.moneyCollected += L.money; }
      if (L.smoke) p.ammo[11] += L.smoke;
      if (L.medkit) p.medkits += L.medkit;
      if (L.armor) { p.maxHp += L.armor; p.hp = Math.min(p.maxHp, p.hp + L.armor); }
      if (L.ammoAll) {
        for (let i = 1; i <= 10; i++) if (p.unlocked[i]) p.ammo[i] += WEAPONS[i].dropAmmo;
      }
      SFX.chestOpen();
      pushFeed(L.text || '💰 Loot Chest Opened!', '#ffd65c');
      updateHUD();
    } else if (target.kind === 'hostage') {
      target.obj.rescued = true;
      recruitAlly(target.obj.allyType, target.obj.x, target.obj.y, target.obj.name);
      updateHUD();
    } else if (target.kind === 'broker') {
      toggleShop(true);
    } else if (target.kind === 'npc') {
      const n = target.obj;
      if (n.kind === 'prisoner') {
        n.used = true;
        const cash = n.rewardMoney || 35;
        p.money += cash; state.stats.moneyCollected += cash;
        SFX.cash();
        pushFeed(n.tip || `${n.name} slipped you $${cash}!`, '#7ee8ff');
      } else if (n.kind === 'mechanic') {
        if (p.money < n.cost) { pushFeed(`Need $${n.cost} for ${n.name}!`, '#ff8c95'); return; }
        p.money -= n.cost;
        n.used = true;
        p.maxHp += 15; p.hp = Math.min(p.maxHp, p.hp + 30);
        if (state.stageIdx === 0) {
          state.hideProgress = Math.min(100, state.hideProgress + 50);
          if (state.hideProgress >= 100) { state.hideCompleted = true; checkUnlockVillageTrail(); }
        }
        SFX.gate();
        pushFeed(`${n.name} reinforced your armor (+15 Max HP) & sabotaged fence relays (+50% Hide)!`, '#f5b942');
      } else if (n.kind === 'doctor') {
        n.used = true;
        p.hp = p.maxHp;
        p.medkits += 1;
        state.allies.forEach(a => { a.hp = a.maxHp; });
        SFX.heal();
        pushFeed(`${n.name} healed you & your squad to 100% HP + gave 1 Medkit!`, '#3ddc84');
        renderAllyPanel();
      } else if (n.kind === 'ferryman') {
        if (p.money < n.cost) { pushFeed(`Need $${n.cost} for ${n.name}'s smoke cover!`, '#ff8c95'); return; }
        p.money -= n.cost;
        n.used = true;
        // Launch 3 thick smoke clouds straight across the river ahead of you!
        [12.5, 9.8, 7.2].forEach(sy => {
          state.smokes.push({ x: clamp(p.x + rand(-1.2, 1.2), 4, 20), y: sy, r: 2.4, life: 14.0, maxLife: 14.0 });
        });
        SFX.smoke();
        pushFeed(`${n.name} launched 3 Smoke Clouds across the river — GO NOW!`, '#7ee8ff');
      } else if (n.kind === 'eat_noodles') {
        if (p.money < n.cost) { pushFeed(`Need $${n.cost} for Roast Duck & Noodles! Shoot targets at the East Range for +$10/hit!`, '#ff8c95'); return; }
        p.money -= n.cost;
        p.maxHp += 15; p.hp = p.maxHp;
        SFX.heal();
        showDialogue('BEIJING CHEF', '"Hot Roast Duck & Hand-Pulled Noodles! You feel MUCH stronger! (+15 Max HP & Full Heal!)"', '#ffd166');
      } else if (n.kind === 'eat_dumplings') {
        if (p.money < n.cost) { pushFeed(`Need $${n.cost} for Dumplings!`, '#ff8c95'); return; }
        p.money -= n.cost;
        p.maxStamina += 15; p.stamina = p.maxStamina;
        p.speedBoost = Math.min(1.45, (p.speedBoost || 1.0) + 0.06);
        SFX.heal();
        showDialogue('DUMPLING VENDOR', '"Fresh steaming Jiaozi! Your energy & speed surged! (+15 Max Stamina & +6% Speed!)"', '#5ef2a5');
      } else if (n.kind === 'eat_tea') {
        if (p.money < n.cost) { pushFeed(`Need $${n.cost} for Herbal Tea!`, '#ff8c95'); return; }
        p.money -= n.cost;
        p.dmgBoost = Math.min(1.75, (p.dmgBoost || 1.0) + 0.12);
        SFX.ally();
        showDialogue('TEA MASTER', '"Ancient Beijing Ginseng Tea! Your aim & firepower feel razor sharp! (+12% Weapon Damage!)"', '#7ee8ff');
      } else if (n.kind === 'range_ammo') {
        for (let i = 1; i <= 10; i++) {
          if (p.unlocked[i]) {
            p.mag[i] = WEAPONS[i].magSize;
            p.ammo[i] = Math.max(p.ammo[i], WEAPONS[i].dropAmmo * 2);
          }
        }
        SFX.magIn();
        showDialogue('RANGE MASTER', '"Magazines topped off for FREE! Shoot the moving bullseyes for +$10 each!"', '#5ef2a5');
      }
      updateHUD();
    } else if (target.kind === 'bribe') {
      const e = target.obj;
      if (p.money < e.bribeCost) { pushFeed(`Need $${e.bribeCost} to bribe this Officer!`, '#ff8c95'); return; }
      p.money -= e.bribeCost;
      e.state = 'bribed';
      state.stats.guardsBribed++;
      SFX.bribe();
      pushFeed(`Officer bribed (-$${e.bribeCost}) — looking the other way!`, '#3ddc84');
      for (const other of state.zone.enemies) {
        if (other !== e && other.state !== 'bribed' && dist(e.x, e.y, other.x, other.y) < 5.5) {
          other.state = 'patrol'; other.alertTimer = 0;
        }
      }
      updateHUD();
    } else if (target.kind === 'talk_wanderer') {
      const w = target.obj;
      w.angle = Math.atan2(p.y - w.y, p.x - w.x);
      w.pauseTimer = 3.5;
      const lines = [
        '"Keep your weapon holstered [Q] in front of guards or they\'ll tackle you in 5 seconds!"',
        '"I heard the night train on the Yalu side goes all the way down to Yunnan..."',
        '"Check inside every barrack — people hide lockboxes and medkits under the beds."',
        '"Don\'t try the DMZ without smoke... the watchtowers and trenches are brutal!"',
        '"Please don\'t hurt me — I\'m just trying to survive another shift."',
        '"Shoot the snipers inside the watchtowers to kill them permanently — they\'ll drop an SVD Sniper!"',
      ];
      SFX.click();
      showDialogue((w.label || 'VILLAGER').toUpperCase(), lines[Math.floor(Math.random() * lines.length)], '#9ee8ff');
    } else if (target.kind === 'talk_npc') {
      const n = target.obj;
      const lines = {
        prisoner: '"Good luck out there — stay inside trenches when the watchtower spotlights sweep!"',
        mechanic: '"My work here is done. Keep your head down and watch your ammo!"',
        doctor: '"Stay patched up — if you get tackled, press [H] for a medkit."',
        ferryman: '"Run through the smoke while the wind holds — don\'t look back!"',
      };
      SFX.click();
      showDialogue(n.name.toUpperCase(), lines[n.kind] || '"Stay safe out there."', '#7ee8ff');
    } else if (target.kind === 'talk_guard') {
      const e = target.obj;
      if (e.state !== 'alert') e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      const holding = !p.holstered && p.weaponIdx !== 11;
      if (e.kind === 'dog') {
        SFX.bark();
        showDialogue('GUARD HOUND', '"*Grrrr...* (The patrol hound sniffs your boots warily)"', '#f5b942');
      } else if (e.kind === 'snitch') {
        SFX.click();
        showDialogue('CAMP SNITCH', e.state === 'bribed' ? '"Don\'t worry, I\'m no guard — my lips are sealed!"' : '"Keep your distance... or slip me cash before curfew!"', '#ff9f66');
      } else if (e.state === 'bribed') {
        SFX.click();
        showDialogue('BRIBED OFFICER', '"You paid well. I didn\'t see a thing — move along."', '#5ef2a5');
      } else if (holding) {
        SFX.whistle();
        showDialogue('GUARD', '"HEY! Put that weapon away [Q] RIGHT NOW or I\'m tackling you!"', '#ff5a69');
      } else {
        const gLines = [
          '"Keep walking, prisoner. Don\'t even think about the north fence."',
          '"Curfew hits every minute. Be inside a barrack before the siren blows."',
          '"Watchtowers have eyes on every trench. Stay in line."',
          '"Move along! No loitering near the supply crates!"',
        ];
        SFX.click();
        showDialogue(e.kind === 'heavy' ? 'HEAVY GUARD' : e.kind === 'sniper' ? 'SNIPER' : 'GUARD', gLines[Math.floor(Math.random() * gLines.length)], '#ffd166');
      }
    } else if (target.kind === 'talk_ally') {
      const a = target.obj;
      a.angle = Math.atan2(p.y - a.y, p.x - a.x);
      const aLines = {
        fighter: '"I\'ve got your back! Point me at the guards and I\'ll lay down fire!"',
        scout: '"Watchtower spotlights and mines marked — lead the way!"',
        medic: '"Stay close to me and I\'ll keep patching your wounds!"',
        sapper: '"DMZ landmines are nothing to me — I\'ll disarm every one we pass!"',
      };
      SFX.ally();
      showDialogue(`${a.name.toUpperCase()} (${a.role})`, aLines[a.type] || '"Right behind you, boss!"', a.color || '#5ef2a5');
    }
  }

  // =========================================================================
  // POINTER LOCK, SHOP & PAUSE
  // =========================================================================
  function requestLock() { if (canvas.requestPointerLock) { try { canvas.requestPointerLock(); } catch (_) {} } }
  function exitLock() { if (document.pointerLockElement && document.exitPointerLock) { try { document.exitPointerLock(); } catch (_) {} } }

  function toggleShop(forceState = null) {
    if (!state || !state.running || state.ended) return;
    const next = forceState !== null ? forceState : !state.shopOpen;
    state.shopOpen = next;
    mouseDown = false;
    if (next) {
      state.paused = false; state.cardsOpen = false;
      ui.pauseModal.classList.add('hidden'); ui.cardsModal.classList.add('hidden');
      exitLock(); renderShop(); ui.shopModal.classList.remove('hidden');
    } else {
      ui.shopModal.classList.add('hidden'); requestLock();
    }
  }

  function toggleCards(forceState = null) {
    if (!state || !state.running || state.ended) return;
    const next = forceState !== null ? forceState : !state.cardsOpen;
    state.cardsOpen = next;
    mouseDown = false;
    if (next) {
      state.paused = false; state.shopOpen = false;
      ui.pauseModal.classList.add('hidden'); ui.shopModal.classList.add('hidden');
      exitLock(); renderCardsBinder(); ui.cardsModal.classList.remove('hidden');
    } else {
      ui.cardsModal.classList.add('hidden'); requestLock();
    }
  }

  function togglePause() {
    if (!state || !state.running || state.ended) return;
    state.paused = !state.paused; mouseDown = false;
    if (state.paused) {
      state.shopOpen = false; state.cardsOpen = false;
      ui.shopModal.classList.add('hidden'); ui.cardsModal.classList.add('hidden');
    }
    ui.pauseModal.classList.toggle('hidden', !state.paused);
    if (state.paused) exitLock(); else requestLock();
  }

  function returnToTitle() {
    if (state) { state.running = false; state.paused = false; state.shopOpen = false; state.cardsOpen = false; }
    exitLock();
    ui.hud.classList.add('hidden'); ui.crosshair.classList.add('hidden');
    ui.pauseModal.classList.add('hidden'); ui.shopModal.classList.add('hidden');
    ui.cardsModal.classList.add('hidden');
    ui.endModal.classList.add('hidden'); ui.titleScreen.classList.remove('hidden');
  }

  function hasAnyUnlockedGun() {
    for (let i = 1; i <= 10; i++) if (state.player.unlocked[i]) return true;
    return false;
  }

  const BEIJING_GUN_SHOP = [
    { id: 'gun_1', weaponId: 1, name: 'Makarov Pistol', desc: '9×18mm Sidearm + 16 rounds', cost: 45, icon: '🔫', type: 'buy_gun' },
    { id: 'gun_2', weaponId: 2, name: 'Silenced Pistol', desc: 'Stealth Suppressed + 18 rounds', cost: 65, icon: '🤫', type: 'buy_gun' },
    { id: 'gun_3', weaponId: 3, name: 'Desert Eagle .50', desc: 'Heavy Chrome Magnum + 14 rounds', cost: 95, icon: '🦅', type: 'buy_gun' },
    { id: 'gun_4', weaponId: 4, name: 'PPSh-41 SMG', desc: 'Drum Rapid-Fire SMG + 70 rounds', cost: 100, icon: '🔥', type: 'buy_gun' },
    { id: 'gun_5', weaponId: 5, name: 'Micro Uzi', desc: 'Ultra-Fast Compact SMG + 64 rounds', cost: 90, icon: '💨', type: 'buy_gun' },
    { id: 'gun_6', weaponId: 6, name: 'AK-47 Rifle', desc: '7.62mm Assault Rifle + 60 rounds', cost: 125, icon: '⚡', type: 'buy_gun' },
    { id: 'gun_7', weaponId: 7, name: 'Combat Shotgun', desc: '12ga Pump Buckshot + 12 shells', cost: 115, icon: '💥', type: 'buy_gun' },
    { id: 'gun_8', weaponId: 8, name: 'RPK Machine Gun', desc: '55-Rd Heavy LMG + 110 rounds', cost: 160, icon: '🛡️', type: 'buy_gun' },
    { id: 'gun_9', weaponId: 9, name: 'SVD Sniper', desc: '4× PSO-1 Scope Rifle + 15 rounds', cost: 170, icon: '🎯', type: 'buy_gun' },
    { id: 'gun_10', weaponId: 10, name: 'Tactical Crossbow', desc: 'Silent Carbon Bolts + 10 bolts', cost: 135, icon: '🏹', type: 'buy_gun' },
  ];

  function renderShop() {
    const p = state.player;
    ui.shopMoney.textContent = `$${p.money}`;
    ui.shopItems.innerHTML = '';
    const hasGun = hasAnyUnlockedGun();
    const inBeijingGuns = !!(state.zone && state.zone.allowGunShop);
    const catalog = inBeijingGuns ? [...BEIJING_GUN_SHOP, ...SHOP_CATALOG] : SHOP_CATALOG;
    for (const item of catalog) {
      const card = document.createElement('div');
      card.className = 'shop-card';
      const fullSquad = item.type === 'ally' && state.allies.length >= 6;
      const noGunsYet = item.type === 'ammo_all' && !hasGun;
      const ownedGun = item.type === 'buy_gun' && p.unlocked[item.weaponId];
      const disabled = p.money < item.cost || fullSquad || noGunsYet || ownedGun;
      const btnText = ownedGun ? 'OWNED ✓' : fullSquad ? 'SQUAD FULL' : noGunsYet ? 'LOOT A GUN FIRST' : `$${item.cost}`;
      card.innerHTML = `
        <div class="shop-card-left">
          <div class="shop-icon">${item.icon}</div>
          <div>
            <div class="shop-item-name">${item.name}</div>
            <div class="shop-item-desc">${item.desc}</div>
          </div>
        </div>
        <button class="buy-btn" ${disabled ? 'disabled' : ''}>${btnText}</button>
      `;
      card.querySelector('.buy-btn').addEventListener('click', () => buyShopItem(item));
      ui.shopItems.appendChild(card);
    }
  }

  function buyShopItem(item) {
    const p = state.player;
    if (p.money < item.cost) return;
    if (item.type === 'ally' && state.allies.length >= 6) return;
    if (item.type === 'ammo_all' && !hasAnyUnlockedGun()) return;
    if (item.type === 'buy_gun' && p.unlocked[item.weaponId]) return;
    p.money -= item.cost;

    if (item.type === 'buy_gun') {
      const w = WEAPONS[item.weaponId];
      p.unlocked[w.id] = true;
      const initMag = w.magSize ? Math.min(w.magSize, w.dropAmmo) : 0;
      p.mag[w.id] = initMag;
      p.ammo[w.id] += Math.max(0, w.dropAmmo - initMag);
      p.weaponIdx = w.id;
      p.holstered = false;
      state.reload = null;
      state.equipAnim = 1.0;
      state.stats.weaponsLooted++;
      SFX.weaponGet();
      pushFeed(`🔫 Bought ${w.name.toUpperCase()} at Beijing Armory! Test it at the East Range!`, '#5ef2a5');
    } else if (item.type === 'ammo_all') {
      for (let i = 1; i <= 10; i++) {
        if (p.unlocked[i]) p.ammo[i] += WEAPONS[i].dropAmmo;
      }
      SFX.cash();
      pushFeed('Refilled ammo for all your looted weapons!', '#ffd166');
    } else if (item.type === 'smoke') {
      p.ammo[11] += item.qty;
      SFX.cash();
      pushFeed(`Bought +${item.qty} Smoke Bombs`, '#c9d6e5');
    } else if (item.type === 'medkit') {
      p.medkits++; SFX.heal();
      pushFeed('Bought Field Medkit (+1)', '#3ddc84');
    } else if (item.type === 'armor') {
      p.maxHp += 30; p.hp = Math.min(p.maxHp, p.hp + 30); SFX.pickup();
      pushFeed('Equipped Kevlar Vest (+30 Max HP)', '#4da6ff');
    } else if (item.type === 'ally') {
      const ang = p.angle + Math.PI;
      recruitAlly(item.allyType, p.x + Math.cos(ang) * 0.7, p.y + Math.sin(ang) * 0.7);
    }
    updateHUD();
    renderShop();
  }

  // =========================================================================
  // MAIN SIMULATION UPDATE
  // =========================================================================
  function update(dt) {
    if (!state || !state.running || state.paused || state.shopOpen || state.cardsOpen || state.ended || activeCutscene) return;

    state.time += dt;
    const p = state.player;
    const z = state.zone;

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) ui.zoneBanner.classList.add('hidden');
    }
    if (state.hitmarkerTimer > 0) state.hitmarkerTimer -= dt;
    ui.hitmarker.classList.toggle('hidden', state.hitmarkerTimer <= 0);
    if (state.damageFlashVal > 0) {
      state.damageFlashVal = Math.max(0, state.damageFlashVal - dt * 2.4);
      ui.damageFlash.style.opacity = state.damageFlashVal.toFixed(2);
    }
    if (state.muzzleFlash > 0) state.muzzleFlash = Math.max(0, state.muzzleFlash - dt);
    if (state.recoil > 0) state.recoil = Math.max(0, state.recoil - dt * 6.5);
    if (state.pitchKick > 0) state.pitchKick = Math.max(0, state.pitchKick - dt * 62);
    if (state.pumpAnim > 0) state.pumpAnim = Math.max(0, state.pumpAnim - dt * 2.2);
    if (state.equipAnim > 0) state.equipAnim = Math.max(0, state.equipAnim - dt * 4.8);
    if (state.inspectAnim > 0) state.inspectAnim = Math.max(0, state.inspectAnim - dt * 1.15);
    if (state.slashAnim > 0) state.slashAnim = Math.max(0, state.slashAnim - dt * 4.5);
    if (state.punchAnim > 0) state.punchAnim = Math.max(0, state.punchAnim - dt * 5.2);
    if (state.tackleStun > 0) state.tackleStun = Math.max(0, state.tackleStun - dt);
    if (state.camShake > 0) state.camShake = Math.max(0, state.camShake - dt * 2.8);
    if (state.playerFireActive > 0) state.playerFireActive = Math.max(0, state.playerFireActive - dt);
    if (state.speech) {
      state.speech.timer -= dt;
      if (state.speech.timer <= 0) state.speech = null;
    }
    for (const w of (z.wanderers || [])) if (w.hitFlash > 0) w.hitFlash -= dt;
    for (const n of (z.npcs || [])) if (n.hitFlash > 0) n.hitFlash -= dt;
    for (const b of (z.brokers || [])) if (b.hitFlash > 0) b.hitFlash -= dt;
    for (const h of (z.hostages || [])) if (h.hitFlash > 0) h.hitFlash -= dt;
    for (const a of state.allies) if (a.hitFlash > 0) a.hitFlash -= dt;
    updateReload(dt);
    state.swayX += (0 - state.swayX) * Math.min(1, dt * 10);
    state.swayY += (0 - state.swayY) * Math.min(1, dt * 10);

    // Update ejected brass shell casings & rising barrel smoke
    for (let i = state.shells.length - 1; i >= 0; i--) {
      const sh = state.shells[i];
      sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.vy += 980 * dt;
      sh.rot += sh.vrot * dt; sh.life -= dt;
      if (sh.life <= 0) state.shells.splice(i, 1);
    }
    for (let i = state.gunSmokes.length - 1; i >= 0; i--) {
      const gs = state.gunSmokes[i];
      gs.x += gs.vx * dt; gs.y += gs.vy * dt; gs.r += 34 * dt; gs.life -= dt;
      if (gs.life <= 0) state.gunSmokes.splice(i, 1);
    }
    updateRagdolls(dt);

    // -----------------------------------------------------------------------
    // CONTINUOUS 1-MINUTE DAY <-> 1-MINUTE NIGHT CYCLE + CURFEW HIDING
    // -----------------------------------------------------------------------
    const prevCyclePos = state.cycleTime % (CYCLE_PHASE_SEC * 2);
    const prevIsNight = prevCyclePos >= CYCLE_PHASE_SEC;
    state.cycleTime += dt;
    const cyclePos = state.cycleTime % (CYCLE_PHASE_SEC * 2);
    const isNightNow = cyclePos >= CYCLE_PHASE_SEC;
    state.isNightPhase = isNightNow;

    if (!isNightNow && cyclePos >= 52 && prevCyclePos < 52) {
      state.duskWarned = true;
      pushFeed('SUNSET! Night falls in 8s — get inside a House or Tall Grass!', '#f5b942');
    }

    if (!prevIsNight && isNightNow) {
      if (state.stageIdx === 0 && !state.nightCurfewStarted) {
        state.nightCurfewStarted = true;
        SFX.siren();
        ui.zbSub.textContent = 'NIGHT CURFEW (1:00)';
        ui.zbTitle.textContent = 'HIDE INDOORS OR IN TALL GRASS!';
        ui.zbDesc.textContent = 'Step inside any village house or Tall Grass until the sweep hits 100%. Turn off Flashlight [F] to hide faster!';
        ui.zoneBanner.classList.remove('hidden');
        state.bannerTimer = 4.2;
      } else {
        SFX.siren();
        pushFeed('🌙 NIGHTFALL! Patrols active — next sunrise in 1:00!', '#8fd0ff');
      }
    } else if (prevIsNight && !isNightNow) {
      state.alarmTimer = 0;
      for (const e of z.enemies) {
        if (e.state !== 'bribed') { e.state = 'patrol'; e.aimTimer = 0; e.alertTimer = 0; }
      }
      pushFeed('☀️ DAYBREAK! Guards hold fire during daytime — next nightfall in 1:00!', '#ffe799');
    }

    // Floor cell checks: Indoor House (2), Tall Grass (9), Military Trench (10), Deep River Water (6)
    const floorCell = floorAt(p.x, p.y);
    p.inIndoors = (floorCell === 2 || floorCell === 14);
    p.inTrench = (floorCell === 10);
    p.inTallGrass = (floorCell === 9) || z.tallGrass.some(tg => dist(p.x, p.y, tg.x, tg.y) < 0.85);
    p.inHideSpot = p.inIndoors || p.inTallGrass || z.hideSpots.some(hs => dist(p.x, p.y, hs.x, hs.y) < hs.r);

    state.indoorBlend += ((p.inIndoors ? 1 : 0) - state.indoorBlend) * Math.min(1, dt * 10);
    state.grassDepth += ((p.inTallGrass ? 1 : 0) - state.grassDepth) * Math.min(1, dt * 7);
    ui.grassOverlay.style.opacity = (state.grassDepth * 0.92).toFixed(2);

    if (state.stageIdx === 0 && state.nightCurfewStarted && !state.hideCompleted) {
      if (p.inHideSpot || p.inSmoke) {
        const speed = p.flashlight ? 12.0 : 18.0;
        state.hideProgress = Math.min(100, state.hideProgress + speed * dt);
        if (state.hideProgress >= 100) {
          state.hideCompleted = true;
          SFX.ally();
          pushFeed('Curfew sweep passed! You survived the night hide!', '#3ddc84');
          checkUnlockVillageTrail();
        }
      }
    }

    // -----------------------------------------------------------------------
    // PLAYER FREE 360° + FULL VERTICAL LOOK, MOVEMENT & REALISTIC RIVER SWIMMING
    // -----------------------------------------------------------------------
    const turnSpeed = 2.35;
    const pitchSpeed = 1.45;
    if (keys['ArrowLeft']) p.angle -= turnSpeed * dt;
    if (keys['ArrowRight']) p.angle += turnSpeed * dt;
    if (keys['ArrowUp']) p.pitch = clamp(p.pitch + pitchSpeed * dt, -0.78, 0.78);
    if (keys['ArrowDown']) p.pitch = clamp(p.pitch - pitchSpeed * dt, -0.78, 0.78);
    p.angle = normAngle(p.angle);

    p.inWater = (z.isRiverStage && floorCell === 6);
    const targetElev = p.inIndoors ? 0 : getTerrainHeight(p.x, p.y);
    p.elev = (p.elev || 0) + (targetElev - (p.elev || 0)) * Math.min(1, dt * 8.5);
    state.waterSink += ((p.inWater ? 1 : 0) - state.waterSink) * Math.min(1, dt * 6);
    ui.waterOverlay.style.opacity = (state.waterSink * 0.95).toFixed(2);

    let fwd = 0, strafe = 0;
    if (keys['KeyW']) fwd += 1;
    if (keys['KeyS']) fwd -= 1;
    if (keys['KeyD']) strafe += 1;
    if (keys['KeyA']) strafe -= 1;

    // Realistic weighted GTA-style strafe camera tilt!
    const targetRoll = -strafe * 0.017;
    state.camRoll = (state.camRoll || 0) + (targetRoll - (state.camRoll || 0)) * Math.min(1, dt * 8.5);

    const moving = fwd !== 0 || strafe !== 0;
    const sprinting = moving && (keys['ShiftLeft'] || keys['ShiftRight']) && p.stamina > 5;
    if (sprinting) p.stamina = Math.max(0, p.stamina - (p.inWater ? 38 : 30) * dt);
    else p.stamina = Math.min(p.maxStamina, p.stamina + 22 * dt);

    // Smooth sprint tilt & right-click ADS blend (disabled while reloading or holstered!)
    const canAds = rightMouseDown && !sprinting && !state.reload && !p.holstered && p.weaponIdx >= 1 && p.weaponIdx <= 10;
    state.sprintBlend += ((sprinting ? 1 : 0) - state.sprintBlend) * Math.min(1, dt * 8);
    state.adsBlend += ((canAds ? 1 : 0) - state.adsBlend) * Math.min(1, dt * 11);
    // Hide arcade crosshair when fully aiming down real iron sights or Sniper Scope!
    ui.crosshair.style.opacity = (1 - state.adsBlend * 0.92).toFixed(2);

    let moveSpeed = (sprinting ? 4.6 : 3.1) * (p.speedBoost || 1.0);
    if (state.tackleStun > 0) moveSpeed *= 0.35;
    if (p.inWater) moveSpeed *= 0.72;
    else if (p.inTallGrass) moveSpeed *= 0.88;

    let vx = 0, vy = 0;
    if (moving) {
      const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
      vx = cos * fwd - sin * strafe;
      vy = sin * fwd + cos * strafe;
      const len = Math.hypot(vx, vy) || 1;
      vx = (vx / len) * moveSpeed * dt;
      vy = (vy / len) * moveSpeed * dt;

      state.bobPhase += dt * (p.inWater ? 6.5 : sprinting ? 13 : 9);
      state.bobAmp = Math.min(1, state.bobAmp + dt * 6);
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = p.inWater ? 0.55 : sprinting ? 0.28 : 0.42;
        if (p.inWater) SFX.splash();
        else if (p.inIndoors) SFX.woodStep();
        else if (p.inTallGrass) SFX.rustle();
        else SFX.step();
        if (sprinting && !z.isRiverStage) alertNoise(p.x, p.y, 4.2);
      }
    } else {
      state.bobAmp = Math.max(0, state.bobAmp - dt * 6);
    }

    if (p.inWater) {
      vx += z.riverInfo.currentSpeed * dt;
      state.splashTimer -= dt;
      if (state.splashTimer <= 0 && !moving) { state.splashTimer = 1.4; SFX.splash(); }
    }

    if (vx !== 0 || vy !== 0) moveWithCollision(p, vx, vy);

    // DMZ Landmines
    for (const m of z.mines) {
      if (m.exploded) continue;
      if (dist(p.x, p.y, m.x, m.y) < 0.56) {
        m.exploded = true;
        SFX.mine();
        state.damageFlashVal = 1.0;
        ui.damageFlash.style.opacity = '1';
        if (z.isRiverStage && state.inRiverCrossing) {
          state.riverRetries++;
          p.x = z.spawn.x; p.y = 17.5; p.hp = p.maxHp;
          state.bullets = []; state.inRiverCrossing = false;
          pushFeed('💥 STEPPED ON A DMZ LANDMINE! Retrying from South Trench!', '#ff4d5a');
        } else {
          damagePlayer(36);
          pushFeed('💥 LANDMINE! -36 HP', '#ff4d5a');
        }
        break;
      }
    }

    if (p.attackCd > 0) p.attackCd -= dt;
    if (mouseDown && p.attackCd <= 0) performAttack();
    p.inSmoke = state.smokes.some(s => dist(p.x, p.y, s.x, s.y) < s.r);

    if (z.isRiverStage && !state.inRiverCrossing && p.y < z.riverStartY) {
      state.inRiverCrossing = true;
      pushFeed(`CROSSING ${z.riverInfo.name.toUpperCase()} — DODGE EVERY BULLET!`, '#ffd166');
    }

    // -----------------------------------------------------------------------
    // PICKUPS: CASH + GUARD-DROPPED WEAPONS!
    // -----------------------------------------------------------------------
    for (let i = z.pickups.length - 1; i >= 0; i--) {
      const pk = z.pickups[i];
      if (dist(p.x, p.y, pk.x, pk.y) < 0.78) {
        if (pk.kind === 'money') {
          p.money += pk.amount;
          state.stats.moneyCollected += pk.amount;
          SFX.cash();
          pushFeed(`+$${pk.amount} Cash collected`, '#ffd166');
        } else if (pk.kind === 'weapon') {
          const w = WEAPONS[pk.weaponId];
          const wasLocked = !p.unlocked[pk.weaponId];
          p.unlocked[pk.weaponId] = true;
          if (wasLocked) {
            const initMag = w.magSize ? Math.min(w.magSize, pk.ammo) : 0;
            p.mag[pk.weaponId] = initMag;
            p.ammo[pk.weaponId] += Math.max(0, pk.ammo - initMag);
            p.weaponIdx = pk.weaponId;
            state.reload = null;
            state.equipAnim = 1.0;
            state.stats.weaponsLooted++;
            SFX.weaponGet();
            pushFeed(`🔫 LOOTED ${w.name.toUpperCase()} (${initMag}/${p.ammo[pk.weaponId]}) from Guard!`, '#5ef2a5');
          } else {
            p.ammo[pk.weaponId] += pk.ammo;
            SFX.pickup();
            pushFeed(`+${pk.ammo} ${w.name} Reserve Ammo looted!`, '#7ee8ff');
          }
          updateWeaponBar();
        }
        z.pickups.splice(i, 1);
      }
    }

    for (let i = state.smokes.length - 1; i >= 0; i--) {
      state.smokes[i].life -= dt;
      if (state.smokes[i].life <= 0) state.smokes.splice(i, 1);
    }

    // Update Beijing Aim-Practice Shooting Range Targets (moving & pop-up respawn!)
    for (const tg of (z.targets || [])) {
      if (tg.moveAmp > 0) {
        tg.x = tg.baseX + Math.sin(state.time * tg.speed + (tg.phase || 0)) * tg.moveAmp;
      }
      if (tg.down) {
        tg.respawnTimer -= dt;
        if (tg.respawnTimer <= 0) { tg.down = false; SFX.click(); }
      }
    }

    // -----------------------------------------------------------------------
    // ENEMIES AI (PEACEFUL IN DAYTIME UNLESS PROVOKED OR YOU HOLD A WEAPON 5s!)
    // -----------------------------------------------------------------------
    let anySpotted = false;
    const isDaytime = !state.isNightPhase && !z.isTropical;
    const holdingWeapon = !p.holstered && p.weaponIdx !== 11;
    let weaponWatcher = null;
    let weaponWatcherDist = 999;

    for (const e of z.enemies) {
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.muzzleTimer > 0) e.muzzleTimer -= dt;
      if (e.tackleCd > 0) e.tackleCd -= dt;
      const prevEx = e.x, prevEy = e.y;
      if (e.state === 'bribed') { e.isMoving = false; continue; }

      // Guard tackling charge (sprints directly at you to tackle you down!)
      if (e.tackling) {
        anySpotted = true;
        const dT = dist(e.x, e.y, p.x, p.y);
        const tAng = Math.atan2(p.y - e.y, p.x - e.x);
        e.angle = normAngle(e.angle + normAngle(tAng - e.angle) * Math.min(1, dt * 10));
        if (dT > 0.72) {
          moveWithCollision(e, Math.cos(tAng) * 4.45 * dt, Math.sin(tAng) * 4.45 * dt);
        } else if ((e.tackleCd || 0) <= 0) {
          // TACKLED!! Slam player, knock weapon out of hands, brief recovery stun!
          e.tackleCd = 2.8;
          e.tackling = false;
          state.tackleStun = 1.25;
          state.pitchKick = -26;
          p.holstered = true;
          state.reload = null;
          moveWithCollision(p, Math.cos(tAng) * 0.65, Math.sin(tAng) * 0.65);
          SFX.thud();
          damagePlayer(20);
          showDialogue('GUARD', '"GET ON THE GROUND! WEAPON CONFISCATED!"', '#ff4d5a');
          pushFeed('💥 TACKLED BY A GUARD! Weapon knocked away! (-20 HP)', '#ff4d5a');
        }
        const emdT = Math.hypot(e.x - prevEx, e.y - prevEy);
        e.isMoving = emdT > 0.002;
        if (e.isMoving) e.walkPhase = (e.walkPhase || 0) + emdT * 11.5;
        continue;
      }

      if (isDaytime && !e.provoked) {
        e.aimTimer = 0;
        if (e.state === 'alert') e.state = 'patrol';
        // Check if this calm daytime guard spots you openly holding a weapon!
        if (holdingWeapon && e.kind !== 'dog' && e.kind !== 'snitch' && !p.inSmoke) {
          const dW = dist(e.x, e.y, p.x, p.y);
          const angW = Math.atan2(p.y - e.y, p.x - e.x);
          if (dW < 10.5 && (Math.abs(normAngle(angW - e.angle)) < 0.95 || dW < 3.4) && hasLineOfSight(e.x, e.y, p.x, p.y, true)) {
            if (dW < weaponWatcherDist) { weaponWatcherDist = dW; weaponWatcher = e; }
            e.angle = normAngle(e.angle + normAngle(angW - e.angle) * Math.min(1, dt * 6));
          }
        }
        if (e !== weaponWatcher && e.waypoints && e.waypoints.length > 0) {
          const wp = e.waypoints[e.wpIdx];
          if (dist(e.x, e.y, wp.x, wp.y) < 0.35) {
            e.wpIdx = (e.wpIdx + 1) % e.waypoints.length;
          } else {
            const ang = Math.atan2(wp.y - e.y, wp.x - e.x);
            e.angle = normAngle(e.angle + normAngle(ang - e.angle) * Math.min(1, dt * 5));
            moveWithCollision(e, Math.cos(ang) * e.speed * dt, Math.sin(ang) * e.speed * dt);
          }
        }
        const emd = Math.hypot(e.x - prevEx, e.y - prevEy);
        e.isMoving = emd > 0.002;
        if (e.isMoving) e.walkPhase = (e.walkPhase || 0) + emd * 9.5;
        continue;
      }

      const dP = dist(e.x, e.y, p.x, p.y);
      const hiddenSafe = (p.inHideSpot && (!p.flashlight || p.inIndoors || p.inTallGrass)) || p.inSmoke;

      let effVision = e.visionRange;
      if (p.inSmoke) effVision = 1.05;
      else if (p.inIndoors) effVision = 1.6;
      else if (e.kind === 'dog' && p.inTallGrass) effVision = 5.6; // Dogs have keen scent in grass!
      else if (p.inTallGrass && z.isDmzStage) effVision = p.flashlight ? 5.2 : 3.4;
      else if (hiddenSafe) effVision = 1.25;
      else if (state.stageIdx === 0 && state.nightCurfewStarted) effVision = p.flashlight ? 10.5 : 8.2;

      const angToP = Math.atan2(p.y - e.y, p.x - e.x);
      let seesPlayer = false;
      if (dP < effVision) {
        const inCone = e.stationaryRiverGuard || Math.abs(normAngle(angToP - e.angle)) < e.visionFov || dP < 1.8;
        if (inCone && hasLineOfSight(e.x, e.y, p.x, p.y, true)) {
          if (!e.stationaryRiverGuard || p.y < z.riverStartY + 0.6) seesPlayer = true;
        }
      }

      if (seesPlayer) {
        anySpotted = true;
        if (e.state !== 'alert' && e.kind === 'dog') SFX.bark();
        e.state = 'alert'; e.targetX = p.x; e.targetY = p.y; e.alertTimer = 7.0;
        if (!z.isRiverStage) state.alarmTimer = Math.max(state.alarmTimer, 5.5);
      }

      if (e.state === 'alert') {
        anySpotted = true;
        e.alertTimer -= dt;
        const desiredAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
        e.angle = normAngle(e.angle + normAngle(desiredAng - e.angle) * Math.min(1, dt * 7));

        if (e.kind === 'dog') {
          // GUARD HOUND: Sprints straight at you & bites up close!
          if (dP > 0.72) {
            moveWithCollision(e, Math.cos(desiredAng) * e.chaseSpeed * dt, Math.sin(desiredAng) * e.chaseSpeed * dt);
          } else {
            e.fireCd -= dt;
            if (e.fireCd <= 0) {
              e.fireCd = 0.85;
              SFX.bark();
              damagePlayer(14);
              pushFeed('🐕 Patrol Hound bit you! -14 HP', '#ff4d5a');
            }
          }
        } else if (e.kind === 'snitch') {
          // CAMP SNITCH: Never shoots — blows alarm whistle alerting all nearby guards!
          e.fireCd -= dt;
          if (e.fireCd <= 0 && seesPlayer) {
            e.fireCd = 3.2;
            SFX.whistle();
            alertNoise(p.x, p.y, 11.5);
            pushFeed('📢 Camp Snitch blew a whistle — guards alerted!', '#ff8c95');
          }
        } else if (seesPlayer && dP < (e.kind === 'sniper' ? 17.5 : z.isRiverStage ? 15.5 : 9.5)) {
          if (!e.stationaryRiverGuard && e.kind !== 'sniper' && dP > 3.8) {
            moveWithCollision(e, Math.cos(desiredAng) * e.chaseSpeed * 0.65 * dt, Math.sin(desiredAng) * e.chaseSpeed * 0.65 * dt);
          }
          if (e.aimTimer > 0) {
            e.aimTimer -= dt;
            if (e.aimTimer <= 0) {
              e.muzzleTimer = 0.14;
              const dsFire = getDifficultyScale();
              const bSpeed = (e.kind === 'sniper' ? 10.6 : (z.isRiverStage ? z.riverInfo.bulletSpeed : 8.8)) * Math.min(1.42, 0.92 + dsFire * 0.14);
              const spread = e.kind === 'sniper' ? rand(-0.018, 0.018) : rand(-0.042, 0.042);
              const shotAng = angToP + spread;
              state.bullets.push({
                x: e.x + Math.cos(shotAng) * 0.4, y: e.y + Math.sin(shotAng) * 0.4,
                vx: Math.cos(shotAng) * bSpeed, vy: Math.sin(shotAng) * bSpeed,
                dmg: Math.round((e.kind === 'sniper' ? 24 : e.kind === 'heavy' ? 16 : 12) * Math.min(1.65, 0.85 + dsFire * 0.22)),
                life: 3.1, whizzed: false,
              });
              if (e.kind === 'sniper') SFX.sniper(); else SFX.rifle();
              e.fireCd = (e.kind === 'sniper' ? rand(1.45, 2.0) : (z.isRiverStage ? rand(z.riverInfo.fireInterval * 0.72, z.riverInfo.fireInterval * 1.05) : rand(0.72, 1.12))) / Math.min(1.55, dsFire);
              // Flanking callout: gunfire pulls nearby patrols into combat!
              for (const allyG of z.enemies) {
                if (allyG !== e && allyG.kind !== 'snitch' && allyG.state === 'patrol' && dist(e.x, e.y, allyG.x, allyG.y) < 8.5) {
                  allyG.state = 'suspicious'; allyG.provoked = true; allyG.targetX = p.x; allyG.targetY = p.y; allyG.alertTimer = 8.0;
                }
              }
            }
          } else {
            e.fireCd -= dt;
            if (e.fireCd <= 0) {
              const dsAim = getDifficultyScale();
              e.aimTimer = (e.kind === 'sniper' ? 0.58 : (z.isRiverStage ? 0.36 : 0.26)) / Math.min(1.45, dsAim);
            }
          }
        } else {
          e.aimTimer = 0;
          if (!e.stationaryRiverGuard && dist(e.x, e.y, e.targetX, e.targetY) > 0.5) {
            moveWithCollision(e, Math.cos(desiredAng) * e.chaseSpeed * dt, Math.sin(desiredAng) * e.chaseSpeed * dt);
          }
        }
        if (e.alertTimer <= 0 && !seesPlayer) { e.state = 'patrol'; e.aimTimer = 0; e.provoked = false; }
      } else if (e.state === 'suspicious') {
        e.alertTimer -= dt;
        const desiredAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
        e.angle = normAngle(e.angle + normAngle(desiredAng - e.angle) * Math.min(1, dt * 5));
        if (!e.stationaryRiverGuard && dist(e.x, e.y, e.targetX, e.targetY) > 0.5) {
          moveWithCollision(e, Math.cos(desiredAng) * e.speed * dt, Math.sin(desiredAng) * e.speed * dt);
        }
        if (e.alertTimer <= 0) e.state = 'patrol';
      } else if (e.waypoints && e.waypoints.length > 0) {
        const wp = e.waypoints[e.wpIdx];
        if (dist(e.x, e.y, wp.x, wp.y) < 0.35) e.wpIdx = (e.wpIdx + 1) % e.waypoints.length;
        else {
          const ang = Math.atan2(wp.y - e.y, wp.x - e.x);
          e.angle = normAngle(e.angle + normAngle(ang - e.angle) * Math.min(1, dt * 5));
          moveWithCollision(e, Math.cos(ang) * e.speed * dt, Math.sin(ang) * e.speed * dt);
        }
      }
      const emd2 = Math.hypot(e.x - prevEx, e.y - prevEy);
      e.isMoving = emd2 > 0.002;
      if (e.isMoving) e.walkPhase = (e.walkPhase || 0) + emd2 * 9.5;
    }

    // 5-SECOND WEAPON SPOTTING -> GUARD TACKLE TRIGGER!
    if (weaponWatcher && holdingWeapon) {
      const prevSpot = state.weaponSpotTimer;
      state.weaponSpotTimer = Math.min(5.0, state.weaponSpotTimer + dt);
      if (prevSpot < 0.75 && state.weaponSpotTimer >= 0.75) {
        SFX.whistle();
        showDialogue('GUARD', '"HEY! Put that weapon away [Q] — you have 5 seconds!"', '#ff9f43');
      }
      if (state.weaponSpotTimer >= 5.0) {
        state.weaponSpotTimer = 0;
        weaponWatcher.tackling = true;
        weaponWatcher.provoked = true;
        weaponWatcher.state = 'alert';
        weaponWatcher.targetX = p.x;
        weaponWatcher.targetY = p.y;
        weaponWatcher.alertTimer = 16.0;
        SFX.alarm();
        state.alarmTimer = Math.max(state.alarmTimer, 6.0);
        showDialogue('GUARD', '"TIME\'S UP — TACKLE THEM!!"', '#ff4d5a');
      }
    } else {
      state.weaponSpotTimer = Math.max(0, state.weaponSpotTimer - dt * 1.8);
    }

    // -----------------------------------------------------------------------
    // REALISTIC 3D GUARD WATCHTOWERS — SWEEPING SEARCHLIGHTS & TOWER SNIPERS!
    // -----------------------------------------------------------------------
    const diffScale = getDifficultyScale();
    const towersHostile = state.isNightPhase || z.isRiverStage || z.isTropical || state.alarmTimer > 0;
    for (const wt of (z.watchtowers || [])) {
      if (wt.muzzleTimer > 0) wt.muzzleTimer -= dt;
      if (wt.hitFlash > 0) wt.hitFlash = Math.max(0, wt.hitFlash - dt);
      if (wt.dead) { wt.locked = false; continue; }

      const sweepAng = normAngle((wt.baseAngle || Math.PI / 2) + Math.sin(state.time * (wt.sweepSpeed || 0.72) * Math.min(1.5, diffScale) + (wt.phase || 0)) * (wt.sweepArc || 0.95));
      if (wt.spotAngle === undefined) wt.spotAngle = sweepAng;

      const dW = dist(wt.x, wt.y, p.x, p.y);
      const angToP = Math.atan2(p.y - wt.y, p.x - wt.x);
      let effRange = (wt.range || 11.5) * Math.min(1.35, 0.95 + diffScale * 0.12);
      if (p.inTrench) effRange *= 0.72; // Sandbag trenches reduce watchtower detection!
      if (p.inTallGrass) effRange *= 0.65;

      const towerHostile = towersHostile || !!wt.provoked;
      const canSpot = towerHostile && !p.inIndoors && !p.inSmoke && dW < effRange &&
        Math.abs(normAngle(angToP - wt.spotAngle)) < (wt.locked ? 0.55 : 0.34) &&
        hasLineOfSight(wt.x, wt.y, p.x, p.y, true);

      if (canSpot) {
        if (!wt.locked) {
          SFX.alarm();
          pushFeed('🚨 WATCHTOWER SEARCHLIGHT LOCKED ONTO YOU! DIVE INTO A TRENCH!', '#ff4d5a');
          alertNoise(p.x, p.y, 12.0);
        }
        wt.locked = true;
        anySpotted = true;
        if (!z.isRiverStage) state.alarmTimer = Math.max(state.alarmTimer, 6.0);
        wt.spotAngle = normAngle(wt.spotAngle + normAngle(angToP - wt.spotAngle) * Math.min(1, dt * 6));
        wt.fireCd = (wt.fireCd || 0.65) - dt;
        if (wt.fireCd <= 0) {
          wt.muzzleTimer = 0.18;
          wt.fireCd = Math.max(0.75, 1.55 / diffScale);
          const shotAng = angToP + rand(-0.025, 0.025);
          const bSpd = 10.6 * Math.min(1.45, 0.92 + diffScale * 0.14);
          state.bullets.push({
            x: wt.x + Math.cos(shotAng) * 0.65,
            y: wt.y + Math.sin(shotAng) * 0.65,
            vx: Math.cos(shotAng) * bSpd,
            vy: Math.sin(shotAng) * bSpd,
            dmg: Math.round(16 * diffScale),
            life: 3.2,
            whizzed: false,
          });
          SFX.sniper();
        }
      } else {
        wt.locked = false;
        wt.fireCd = Math.max(0.45, (wt.fireCd || 0.5));
        wt.spotAngle = normAngle(wt.spotAngle + normAngle(sweepAng - wt.spotAngle) * Math.min(1, dt * 3.5));
      }
    }

    // -----------------------------------------------------------------------
    // 3D ENEMY TRACER BULLETS (NO-HIT CROSSING RULE)
    // -----------------------------------------------------------------------
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      const c = cellAt(b.x, b.y);
      if (b.life <= 0 || (c > 0 && c !== 5)) { state.bullets.splice(i, 1); continue; }

      const dP = dist(b.x, b.y, p.x, p.y);
      if (!b.whizzed && dP < 1.65) { b.whizzed = true; SFX.whiz(); }

      if (dP < 0.38) {
        state.bullets.splice(i, 1);
        // STORY CHAPTER 2 (DMZ): Getting shot triggers Cutscene 1 (Shot at DMZ & Escorted Back)!
        if (state.riverChoice === 'story' && state.stageIdx === 1) {
          state.damageFlashVal = 1.0; ui.damageFlash.style.opacity = '1';
          SFX.dramaticHit();
          state.bullets = [];
          startCutscene('dmz_captured', () => {
            p.hp = p.maxHp; p.stamina = p.maxStamina;
            loadStage(2); // Chapter 3: Tumen River!
          });
          return;
        } else if (z.isRiverStage && state.inRiverCrossing && !z.noResetOnHit) {
          state.riverRetries++;
          state.damageFlashVal = 1.0; ui.damageFlash.style.opacity = '1';
          SFX.hurt(); SFX.alarm();
          p.x = z.spawn.x; p.y = 17.5; p.hp = p.maxHp; p.stamina = p.maxStamina;
          state.bullets = []; state.inRiverCrossing = false;
          pushFeed(`HIT BY A BULLET! Cross ${z.riverInfo.name} untouched — retrying from South Bank!`, '#ff4d5a');
          break;
        } else {
          damagePlayer(b.dmg);
        }
      }
    }

    if (state.alarmTimer > 0) {
      state.alarmTimer = Math.max(0, state.alarmTimer - dt);
      state.alarmSfxCd -= dt;
      if (state.alarmSfxCd <= 0) { state.alarmSfxCd = 3.2; SFX.alarm(); }
    }

    // -----------------------------------------------------------------------
    // AMBIENT WANDERING NPCS (WHO JUST WALK AROUND STREETS & BARRACKS!)
    // -----------------------------------------------------------------------
    for (const w of (z.wanderers || [])) {
      if (w.pauseTimer > 0) {
        w.isMoving = false;
        w.pauseTimer -= dt;
        if (w.pauseTimer <= 0) {
          // Pick a nearby random walkable destination
          for (let tries = 0; tries < 8; tries++) {
            const tx = clamp(w.x + rand(-4.5, 4.5), 1.5, z.W - 1.5);
            const ty = clamp(w.y + rand(-4.5, 4.5), 4.5, z.H - 1.5);
            if (!isSolidCell(cellAt(tx, ty)) && floorAt(tx, ty) !== 6) {
              w.tx = tx; w.ty = ty; break;
            }
          }
        }
      } else {
        const dW = dist(w.x, w.y, w.tx, w.ty);
        if (dW < 0.35) {
          w.isMoving = false;
          w.pauseTimer = rand(1.4, 4.2);
        } else {
          const ang = Math.atan2(w.ty - w.y, w.tx - w.x);
          w.angle = w.angle === undefined ? ang : normAngle(w.angle + normAngle(ang - w.angle) * Math.min(1, dt * 6));
          const ox = w.x, oy = w.y;
          moveWithCollision(w, Math.cos(ang) * w.speed * dt, Math.sin(ang) * w.speed * dt);
          const md = dist(ox, oy, w.x, w.y);
          w.isMoving = md >= 0.002;
          if (w.isMoving) w.walkPhase = (w.walkPhase || 0) + md * 9.5;
          else w.pauseTimer = rand(0.6, 1.8); // Blocked -> repick
        }
      }
    }

    // -----------------------------------------------------------------------
    // ALLIES (HELPERS) AI — NOW ACTIVELY SHOOTING VISIBLE 3D TRACER BULLETS!
    // -----------------------------------------------------------------------
    for (let i = state.allies.length - 1; i >= 0; i--) {
      const a = state.allies[i];
      if (a.muzzleTimer > 0) a.muzzleTimer -= dt;
      const prevAx = a.x, prevAy = a.y;
      const formAng = p.angle + Math.PI + ((i - (state.allies.length - 1) / 2) * 0.78);
      const tx = p.x + Math.cos(formAng) * 1.45;
      const ty = p.y + Math.sin(formAng) * 1.45;
      const dF = dist(a.x, a.y, tx, ty);
      if (dF > 0.45) {
        const ang = Math.atan2(ty - a.y, tx - a.x);
        if (a.muzzleTimer <= 0) a.angle = a.angle === undefined ? ang : normAngle(a.angle + normAngle(ang - a.angle) * Math.min(1, dt * 7));
        moveWithCollision(a, Math.cos(ang) * (dF > 4 ? 4.8 : 3.2) * dt, Math.sin(ang) * (dF > 4 ? 4.8 : 3.2) * dt);
      }
      const amd = Math.hypot(a.x - prevAx, a.y - prevAy);
      a.isMoving = amd > 0.002;
      if (a.isMoving) a.walkPhase = (a.walkPhase || 0) + amd * 9.5;
      if (dist(a.x, a.y, p.x, p.y) > 8.5) {
        a.x = p.x - Math.cos(p.angle) * 0.8; a.y = p.y - Math.sin(p.angle) * 0.8;
      }
      if (a.type === 'medic') {
        a.healCd -= dt;
        if (a.healCd <= 0 && p.hp < p.maxHp) {
          a.healCd = 5.5;
          const amt = Math.min(12, p.maxHp - p.hp);
          p.hp += amt; SFX.heal();
          pushFeed(`${a.name} (Medic) patched you up +${Math.round(amt)} HP`, '#3ddc84');
        }
      } else if (a.type === 'sapper') {
        for (const m of z.mines) {
          if (!m.exploded && (dist(a.x, a.y, m.x, m.y) < 3.0 || dist(p.x, p.y, m.x, m.y) < 2.6)) {
            m.exploded = true;
            SFX.disarm();
            pushFeed(`💣 ${a.name} (Sapper) disarmed a DMZ landmine!`, '#ff9233');
          }
        }
      }
      // HELPERS FIRE DISCIPLINE:
      // 1) Helpers HOLD FIRE until YOU start shooting/attacking!
      // 2) The moment you stop shooting, they IMMEDIATELY stop!
      // 3) Whoever you shoot (guard, snitch, wanderer, NPC, broker) — they focus fire on THAT target!
      a.fireCd -= dt;
      if (state.playerFireActive > 0 && a.fireCd <= 0) {
        // Validate player's current shot target is still alive in the zone
        let focus = null;
        const lt = state.lastShotTarget;
        if (lt && lt.obj) {
          const listMap = { enemy: z.enemies, watchtower: z.watchtowers, wanderer: z.wanderers, npc: z.npcs, broker: z.brokers, hostage: z.hostages };
          const arr = listMap[lt.cat];
          const alive = arr && arr.includes(lt.obj) && !lt.obj.dead && (lt.obj.hp === undefined || lt.obj.hp > 0) && (lt.cat !== 'hostage' || !lt.obj.rescued);
          if (alive) {
            if (dist(a.x, a.y, lt.obj.x, lt.obj.y) < a.range + 4 && hasLineOfSight(a.x, a.y, lt.obj.x, lt.obj.y, true)) {
              focus = lt;
            }
          } else {
            state.lastShotTarget = null;
          }
        }
        // Fallback while you're actively shooting: nearest guard roughly where you're aiming
        if (!focus) {
          let bestE = null, bestD = a.range;
          for (const e of z.enemies) {
            if (e.state === 'bribed' || e.kind === 'snitch') continue;
            const de = dist(a.x, a.y, e.x, e.y);
            const angFromP = Math.abs(normAngle(Math.atan2(e.y - p.y, e.x - p.x) - p.angle));
            if (de < bestD && angFromP < 0.85 && hasLineOfSight(a.x, a.y, e.x, e.y, true)) {
              bestD = de; bestE = e;
            }
          }
          if (bestE) focus = { cat: 'enemy', obj: bestE };
        }
        if (focus) {
          a.fireCd = a.fireRate;
          a.muzzleTimer = 0.16;
          const shotAng = Math.atan2(focus.obj.y - a.y, focus.obj.x - a.x) + rand(-0.035, 0.035);
          a.angle = shotAng;
          a.aimTimer = 0.32;
          state.allyBullets.push({
            x: a.x + Math.cos(shotAng) * 0.35,
            y: a.y + Math.sin(shotAng) * 0.35,
            vx: Math.cos(shotAng) * 14.5,
            vy: Math.sin(shotAng) * 14.5,
            dmg: a.dmg,
            life: 1.6,
            targetCat: focus.cat,
            targetObj: focus.obj,
          });
          if (a.type === 'fighter' || a.type === 'sapper') SFX.rifle();
          else SFX.silenced();
        }
      }
      if (state.playerFireActive <= 0) a.aimTimer = 0;
      else if (a.aimTimer > 0) a.aimTimer -= dt;
    }

    // Update visible 3D Ally Tracer Bullets (hits your focused target OR any guard in path!)
    for (let i = state.allyBullets.length - 1; i >= 0; i--) {
      const ab = state.allyBullets[i];
      ab.x += ab.vx * dt; ab.y += ab.vy * dt; ab.life -= dt;
      const c = cellAt(ab.x, ab.y);
      if (ab.life <= 0 || (c > 0 && c !== 5)) { state.allyBullets.splice(i, 1); continue; }
      let hit = false;
      if (ab.targetObj && dist(ab.x, ab.y, ab.targetObj.x, ab.targetObj.y) < (ab.targetCat === 'watchtower' ? 0.72 : 0.50)) {
        const listMap = { enemy: z.enemies, watchtower: z.watchtowers, wanderer: z.wanderers, npc: z.npcs, broker: z.brokers, hostage: z.hostages };
        const arr = listMap[ab.targetCat];
        if (arr && arr.includes(ab.targetObj) && !ab.targetObj.dead) {
          damageAnyTarget({ cat: ab.targetCat, obj: ab.targetObj }, ab.dmg, 6);
          hit = true;
        }
      }
      if (!hit) {
        for (const e of z.enemies) {
          if (e.state === 'bribed' || e.kind === 'snitch') continue;
          if (dist(ab.x, ab.y, e.x, e.y) < 0.45) {
            damageEnemy(e, ab.dmg);
            hit = true;
            break;
          }
        }
      }
      if (hit) state.allyBullets.splice(i, 1);
    }

    for (const s of state.snow) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.x < 0) s.x = canvas.width;
      if (s.y > canvas.height) { s.y = 0; s.x = Math.random() * canvas.width; }
    }
    for (const rn of (state.rain || [])) {
      rn.x += rn.vx * dt; rn.y += rn.vy * dt;
      if (rn.x < -20) rn.x = canvas.width + 20;
      if (rn.y > canvas.height + 20) { rn.y = -20; rn.x = Math.random() * (canvas.width + 60); }
    }
    for (const dm of (state.dustMotes || [])) {
      dm.x += (dm.vx + Math.sin(state.time * 0.9 + dm.phase) * 10) * dt;
      dm.y += (dm.vy + Math.cos(state.time * 0.7 + dm.phase) * 8) * dt;
      if (dm.x < 0) dm.x = canvas.width; else if (dm.x > canvas.width) dm.x = 0;
      if (dm.y < 0) dm.y = canvas.height; else if (dm.y > canvas.height) dm.y = 0;
    }
    // Update 3D Bullet Tracers, Impact Particles & Expanding Ground Blood Pools!
    for (let i = (state.tracers || []).length - 1; i >= 0; i--) {
      state.tracers[i].life -= dt;
      if (state.tracers[i].life <= 0) state.tracers.splice(i, 1);
    }
    for (let i = (state.particles3d || []).length - 1; i >= 0; i--) {
      const pt = state.particles3d[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vz -= (pt.kind === 'dust' ? 2.5 : 11.5) * dt;
      pt.z = Math.max(0.02, pt.z + pt.vz * dt);
      if (pt.z <= 0.02) { pt.vx *= 0.4; pt.vy *= 0.4; pt.vz = 0; }
      pt.life -= dt;
      if (pt.life <= 0) state.particles3d.splice(i, 1);
    }
    for (const bp of (state.bloodPools || [])) {
      if (bp.r < bp.maxR) bp.r = Math.min(bp.maxR, bp.r + dt * 0.52);
    }
    // GTA 6 WANTED STARS HEAT DECAY & EVASION!
    if (state.weaponSpotTimer > 2.2 && (state.wantedStars || 0) < 1) {
      raiseWanted(1, 10);
    }
    if (state.alarmTimer > 0 && (state.wantedStars || 0) < 2 && !isOutsideNorthKorea()) {
      state.wantedStars = Math.max(state.wantedStars || 0, 2);
      state.wantedTimer = Math.max(state.wantedTimer || 0, 12);
    }
    if (state.wantedStars > 0) {
      const hiddenBonus = (p.inIndoors || p.inTallGrass || p.inSmoke) ? 2.2 : 1.0;
      const countryBonus = isOutsideNorthKorea() ? 1.8 : 1.0;
      if (state.alarmTimer <= 0) {
        state.wantedTimer -= dt * hiddenBonus * countryBonus;
        if (state.wantedTimer <= 0) {
          state.wantedStars = Math.max(0, state.wantedStars - 1);
          if (state.wantedStars > 0) {
            state.wantedTimer = isOutsideNorthKorea() ? 6.5 : 10.5;
          } else {
            pushFeed('✓ WANTED LEVEL CLEARED — HEAT EVADED!', '#5ef2a5');
          }
        }
      } else {
        state.wantedTimer = Math.max(state.wantedTimer, 6.0);
      }
    }

    // -----------------------------------------------------------------------
    // STAGE TRANSITION / 5-CHAPTER STORY CAMPAIGN CUTSCENES / FREEDOM VICTORY
    // -----------------------------------------------------------------------
    const curCell = cellAt(p.x, p.y);
    const hitExit = curCell === 5 || (p.y < 1.55 && Math.abs(p.x - z.exitPos.x) < 2.2);
    if (hitExit) {
      if (state.riverChoice === 'story') {
        if (state.stageIdx === 0) {
          // Ch 1 Camp 14 -> Ch 2 DMZ!
          SFX.gate();
          p.hp = Math.min(p.maxHp, p.hp + 35);
          loadStage(1);
          return;
        } else if (state.stageIdx === 1) {
          // Ch 2 DMZ -> Cutscene 1: Shot at DMZ & Escorted Back -> Ch 3 Tumen River!
          state.damageFlashVal = 1.0; ui.damageFlash.style.opacity = '1';
          SFX.dramaticHit();
          startCutscene('dmz_captured', () => {
            p.hp = p.maxHp; p.stamina = p.maxStamina;
            loadStage(2);
          });
          return;
        } else if (state.stageIdx === 2) {
          // Ch 3 Tumen River -> Cutscene 2: Intercepted by Chinese Forces & Escorted Back -> Ch 4 Yalu!
          SFX.sirenFlash();
          startCutscene('tumen_repatriated', () => {
            p.hp = p.maxHp; p.stamina = p.maxStamina;
            loadStage(3);
          });
          return;
        } else if (state.stageIdx === 3) {
          // Ch 4 Yalu River -> Rush into Express Train -> Cutscene 3A: Train to BEIJING!
          SFX.trainHorn();
          startCutscene('yalu_train_beijing', () => {
            p.hp = p.maxHp; p.stamina = p.maxStamina;
            p.money += 80;
            loadStage(4); // Chapter 5: Beijing Hub (Eat, Buy Guns & Practice Aim!)
          });
          return;
        } else if (state.stageIdx === 4) {
          // Ch 5 Beijing Hub -> Board South Express Train -> Cutscene 3B: Arrive in YUNNAN -> Ch 6 Laos->Thailand!
          SFX.trainHorn();
          startCutscene('beijing_to_yunnan', () => {
            p.hp = p.maxHp; p.stamina = p.maxStamina;
            loadStage(5); // Chapter 6: Laos Village & Mekong -> Thailand!
          });
          return;
        } else {
          // Ch 6 Laos -> Entered Thailand! -> Cutscene 4: Sent to South Korea (Freedom Finale)!
          SFX.ally();
          startCutscene('thailand_to_seoul', () => {
            endGame(true);
          });
          return;
        }
      } else if (state.riverChoice === 'beijing') {
        // Leaving Beijing Free-Play via the South Train continues straight into Yunnan -> Laos -> Thailand!
        SFX.trainHorn();
        state.riverChoice = 'story';
        selectedRiver = 'story';
        startCutscene('beijing_to_yunnan', () => {
          p.hp = p.maxHp; p.stamina = p.maxStamina;
          loadStage(5);
        });
        return;
      } else if (state.stageIdx === 0 && state.riverChoice !== 'village') {
        SFX.gate();
        p.hp = Math.min(p.maxHp, p.hp + 30);
        loadStage(1);
      } else {
        endGame(true);
        return;
      }
    }

    state.nearestInteract = findNearestInteract();
    updateHUD(anySpotted);
  }

  function damagePlayer(dmg) {
    const p = state.player;
    const effDmg = (p.holstered && rightMouseDown) ? Math.max(2, Math.round(dmg * 0.6)) : dmg;
    p.hp = Math.max(0, p.hp - effDmg);
    state.damageFlashVal = 0.85; ui.damageFlash.style.opacity = '0.85';
    state.camShake = Math.min(1.0, (state.camShake || 0) + 0.65);
    state.camRoll = (state.camRoll || 0) + (Math.random() < 0.5 ? -0.045 : 0.045);
    SFX.hurt();
    if (p.hp <= 0) endGame(false);
  }

  function endGame(victory) {
    state.ended = true; state.running = false; mouseDown = false;
    exitLock();
    ui.hud.classList.add('hidden'); ui.crosshair.classList.add('hidden');
    ui.shopModal.classList.add('hidden'); ui.cardsModal.classList.add('hidden'); ui.endModal.classList.remove('hidden');
    ui.waterOverlay.style.opacity = '0'; ui.grassOverlay.style.opacity = '0';

    const routeName = RIVER_INFO[state.riverChoice].name;
    const isVilMode = state.riverChoice === 'village';
    const isStoryMode = state.riverChoice === 'story';
    if (victory) {
      SFX.victory();
      ui.endTitle.classList.remove('wasted-title');
      ui.endTitle.classList.add('passed-title');
      ui.endBadge.textContent = isStoryMode
        ? 'MISSION PASSED • SOUTH KOREA FREEDOM!'
        : isVilMode ? 'MISSION PASSED • CAMP 14 BREAKOUT' : `MISSION PASSED • ${routeName.toUpperCase()}`;
      ui.endTitle.textContent = isStoryMode ? 'MISSION PASSED!' : 'FREEDOM REACHED!';
      ui.endSubtitle.textContent = isStoryMode
        ? 'You escaped Camp 14, survived being shot at the DMZ, learned from Tumen River repatriation, crossed the Yalu onto the night train to Beijing & Yunnan, trekked through Laos into Thailand, and flew safely to South Korea!'
        : isVilMode
        ? 'You scavenged Camp 14 barracks by day, hid through the night curfew, claimed guard weapons, and broke past the electrified fence!'
        : `You escaped Camp 14, armed up from defeated guards, and crossed ${routeName} without getting hit by a single bullet!`;
    } else {
      SFX.gameover();
      ui.endTitle.classList.remove('passed-title');
      ui.endTitle.classList.add('wasted-title');
      ui.endBadge.textContent = `FALLEN IN ${state.zone.meta.name.toUpperCase()}`;
      ui.endTitle.textContent = 'WASTED';
      ui.endSubtitle.textContent = `You fell in ${state.zone.meta.name}. Your bullets one-shot guards & tower snipers — hide indoors or in Tall Grass to lose Wanted Stars, and use Smoke Bombs.`;
    }

    const mins = Math.floor(state.time / 60);
    const secs = Math.floor(state.time % 60).toString().padStart(2, '0');
    ui.summaryGrid.innerHTML = `
      <div class="sum-card"><div class="sum-val">${routeName.split(' ')[0]}</div><div class="sum-label">ROUTE</div></div>
      <div class="sum-card"><div class="sum-val">${mins}:${secs}</div><div class="sum-label">ESCAPE TIME</div></div>
      <div class="sum-card"><div class="sum-val">${state.stats.weaponsLooted}/10</div><div class="sum-label">GUNS LOOTED</div></div>
      <div class="sum-card"><div class="sum-val">${isVilMode ? '$' + state.stats.moneyCollected : (state.riverRetries === 0 && victory ? '0 HITS ★' : state.riverRetries + ' RETRIES')}</div><div class="sum-label">${isVilMode ? 'CASH' : 'BULLET DODGE'}</div></div>
    `;
  }

  // =========================================================================
  // HUD UPDATES
  // =========================================================================
  function updateHUD(anySpotted = false) {
    if (!state) return;
    const p = state.player;
    const z = state.zone;
    const dayF = getDayFactor();

    ui.hpBar.style.width = `${(p.hp / p.maxHp) * 100}%`;
    ui.hpText.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
    ui.staBar.style.width = `${(p.stamina / p.maxStamina) * 100}%`;
    ui.staText.textContent = `${Math.round(p.stamina)}`;
    ui.moneyVal.textContent = p.money;
    ui.medkitVal.textContent = p.medkits;

    const ph = getPhaseCountdown();
    const icon = ph.transition === 'dusk' ? '🌇' : ph.transition === 'dawn' ? '🌅' : ph.isNight ? '🌙' : '☀️';
    ui.clockBadge.textContent = `${icon} ${ph.isNight ? 'NIGHT' : 'DAY'} ${formatCountdown(ph.secsLeft)}`;
    ui.clockBadge.classList.toggle('night', ph.isNight);

    ui.supplyPill.classList.toggle('hidden', state.stageIdx !== 0);
    ui.supplyVal.textContent = `${state.suppliesCollected}/${state.suppliesNeeded}`;
    ui.lightPill.classList.toggle('active', p.flashlight);
    ui.lightText.textContent = p.flashlight ? 'ON' : 'OFF';

    // Update GTA 6 5-Star Wanted Heat Meter
    if (ui.wantedBar && ui.wantedStars) {
      const stars = state.wantedStars || 0;
      ui.wantedBar.classList.toggle('wanted-hot', stars > 0 && state.alarmTimer > 0);
      ui.wantedBar.classList.toggle('wanted-evade', stars > 0 && state.alarmTimer <= 0);
      ui.wantedStars.forEach((el, idx) => el.classList.toggle('active', idx < stars));
    }

    if (state.stageIdx === 0) {
      if (!state.nightCurfewStarted) {
        ui.objectiveText.textContent = state.suppliesCollected < state.suppliesNeeded
          ? `Search Camp 14 barracks for Supplies (${state.suppliesCollected}/${state.suppliesNeeded}) & knife guards for guns (${formatCountdown(ph.secsLeft)} till Night)`
          : `Supplies ready! Hide inside a Barrack or Tall Grass before Nightfall (${formatCountdown(ph.secsLeft)})`;
      } else if (!state.hideCompleted) {
        ui.objectiveText.textContent = 'NIGHT CURFEW! Hide inside any Camp 14 Barrack or Tall Grass until sweep passes!';
      } else if (state.suppliesCollected < state.suppliesNeeded) {
        ui.objectiveText.textContent = `Curfew passed! Collect remaining Camp 14 supplies (${state.suppliesCollected}/${state.suppliesNeeded}) to cut fence power`;
      } else {
        ui.objectiveText.textContent = state.riverChoice === 'village'
          ? 'Perimeter Fence OPEN! Escape North out of Camp 14 to Freedom!'
          : state.riverChoice === 'story'
          ? 'Perimeter Fence OPEN! Break out of Camp 14 North and run for THE DMZ!'
          : `Perimeter Fence OPEN! Escape Camp 14 North to ${RIVER_INFO[selectedRiver].name}`;
      }
    } else if (z.isSafeHub) {
      ui.objectiveText.textContent = '🏮 BEIJING HUB: Eat food stalls to upgrade stats, buy ANY gun [B], shoot East Range targets (+$10), or board North Train to Yunnan!';
    } else if (z.isTropical) {
      ui.objectiveText.textContent = 'CH 6: Trek through Lao stilt villages & Mekong trenches to enter the THAILAND BORDER POST!';
    } else if (state.riverChoice === 'story' && state.stageIdx === 3) {
      ui.objectiveText.textContent = 'CH 4: Cross the Yalu River untouched & RUSH INTO THE WAITING EXPRESS TRAIN to Yunnan!';
    } else if (state.riverChoice === 'story' && state.stageIdx === 2) {
      ui.objectiveText.textContent = 'CH 3: Cross the frozen Tumen River north into China without getting hit!';
    } else {
      ui.objectiveText.textContent = z.isDmzStage
        ? 'Cross DMZ No-Man\'s-Land (avoid mines & bullets!) toward the 38th Parallel!'
        : `Cross ${z.riverInfo.name} without getting hit by a bullet & reach the North Shore!`;
    }

    const showHideBox = state.stageIdx === 0 && state.nightCurfewStarted && !state.hideCompleted;
    ui.hideProgressBox.classList.toggle('hidden', !showHideBox);
    if (showHideBox) {
      ui.hideBar.style.width = `${Math.round(state.hideProgress)}%`;
      ui.hidePct.textContent = `${Math.round(state.hideProgress)}%`;
      ui.hideStatusText.textContent = (p.inHideSpot || p.inSmoke)
        ? (p.inIndoors ? '🏠 HIDDEN INDOORS — WAITING FOR PATROL SWEEP...' : '🛡️ HIDDEN — WAITING FOR PATROL SWEEP...')
        : '🌙 NIGHT CURFEW — STEP INSIDE A HOUSE OR TALL GRASS!';
    }

    const showNoHit = z.isRiverStage && !z.noResetOnHit;
    ui.nohitBanner.classList.toggle('hidden', !showNoHit);
    if (showNoHit) {
      ui.nohitText.textContent = state.inRiverCrossing
        ? `${z.riverInfo.name.toUpperCase()} — NO-HIT ACTIVE! DO NOT GET HIT BY A BULLET!`
        : `${z.riverInfo.name.toUpperCase()} AHEAD — CROSS WITHOUT GETTING HIT BY A BULLET!`;
    }

    ui.stealthPill.classList.remove('hidden-cover', 'spotted');
    if (anySpotted || state.alarmTimer > 0) {
      ui.stealthPill.classList.add('spotted'); ui.stealthText.textContent = 'SPOTTED';
    } else if (p.inIndoors) {
      ui.stealthPill.classList.add('hidden-cover'); ui.stealthText.textContent = 'INDOORS';
    } else if (p.inTrench) {
      ui.stealthPill.classList.add('hidden-cover'); ui.stealthText.textContent = 'TRENCH';
    } else if (p.inWater) {
      ui.stealthPill.classList.add('hidden-cover'); ui.stealthText.textContent = 'SWIMMING';
    } else if (p.inSmoke) {
      ui.stealthPill.classList.add('hidden-cover'); ui.stealthText.textContent = 'IN SMOKE';
    } else if (p.inTallGrass) {
      ui.stealthPill.classList.add('hidden-cover'); ui.stealthText.textContent = 'TALL GRASS';
    } else if (p.inHideSpot) {
      ui.stealthPill.classList.add('hidden-cover'); ui.stealthText.textContent = 'HIDDEN';
    } else {
      ui.stealthText.textContent = dayF > 0.35 ? 'DAY (SAFE)' : 'CLEAR';
    }

    if (state.alarmTimer > 0 && !z.isRiverStage) {
      ui.alarmBanner.classList.remove('hidden');
      ui.alarmTimer.textContent = `${Math.ceil(state.alarmTimer)}s`;
    } else {
      ui.alarmBanner.classList.add('hidden');
    }

    ui.pointerHint.classList.toggle('hidden', pointerLocked || state.shopOpen || state.paused);
    ui.distText.textContent = `EXIT: ${Math.max(0, Math.round(dist(p.x, p.y, z.exitPos.x, z.exitPos.y) * 5))}m`;

    if (state.nearestInteract) {
      ui.interactPrompt.classList.remove('hidden');
      ui.interactLabel.textContent = state.nearestInteract.label;
    } else {
      ui.interactPrompt.classList.add('hidden');
    }
    updateWeaponBar();
  }

  function updateWeaponBar() {
    if (!state) return;
    const p = state.player;
    for (let i = 1; i <= 11; i++) {
      if (ui.ammoEls[i]) {
        const w = WEAPONS[i];
        ui.ammoEls[i].textContent = w.magSize ? `${p.mag[i]}/${p.ammo[i]}` : p.ammo[i];
      }
    }
    if (ui.slotFists) ui.slotFists.classList.toggle('active', !!p.holstered);
    ui.weaponSlots.forEach((el, idx) => {
      el.classList.toggle('active', !p.holstered && p.weaponIdx === idx);
      el.classList.toggle('locked', !p.unlocked[idx]);
    });
    renderActiveWeaponCard();
  }

  function renderAllyPanel() {
    if (!state) return;
    ui.allyCount.textContent = state.allies.length;
    if (state.allies.length === 0) {
      ui.allyList.innerHTML = '<div class="ally-empty">Find &amp; rescue allies [E] or hire at Broker [B]</div>';
      return;
    }
    ui.allyList.innerHTML = '';
    for (const a of state.allies) {
      const card = document.createElement('div');
      card.className = 'ally-card';
      card.innerHTML = `
        <div class="ally-badge" style="background:${a.color}22; border:1px solid ${a.color};">${a.icon}</div>
        <div class="ally-info">
          <div class="ally-name">${a.name}</div>
          <div class="ally-role">${a.role}</div>
          <div class="ally-hp-bar"><div class="ally-hp-fill" style="width:${(a.hp / a.maxHp) * 100}%"></div></div>
        </div>
      `;
      ui.allyList.appendChild(card);
    }
  }

  // =========================================================================
  // FAST PERSPECTIVE FLOOR, INDOOR WOOD PLANKS & ANIMATED RIVER RENDERER
  // =========================================================================
  function getActiveFOV() {
    if (!state) return FOV;
    const zoomDrop = state.player.weaponIdx === 9 ? 0.56 : 0.16; // Real PSO-1 Sniper Zoom (slot 9) vs Iron-Sight ADS!
    return FOV * (1 - state.adsBlend * zoomDrop);
  }

  function renderFloorAndRiver(W, H, horizon, dayF) {
    const p = state.player;
    const z = state.zone;
    const t = state.time;
    const activeFov = getActiveFOV();
    const halfFovTan = Math.tan(activeFov * 0.5);

    const dirX = Math.cos(p.angle), dirY = Math.sin(p.angle);
    const planeX = -dirY * halfFovTan, planeY = dirX * halfFovTan;
    const rayDirX0 = dirX - planeX, rayDirY0 = dirY - planeY;
    const rayDirX1 = dirX + planeX, rayDirY1 = dirY + planeY;

    const horizonLow = Math.floor((horizon / H) * FLOOR_H);
    const posZ = (0.5 + (p.elev || 0) - state.waterSink * 0.24) * FLOOR_H;
    const currentSpd = z.isRiverStage ? z.riverInfo.currentSpeed * 3.8 : 1.0;

    floorData.fill(0);
    const startY = clamp(horizonLow + 1, 0, FLOOR_H);

    for (let y = startY; y < FLOOR_H; y++) {
      const pRow = y - horizonLow;
      const rowDist = posZ / pRow;
      if (rowDist > 28) continue;

      const stepX = rowDist * (rayDirX1 - rayDirX0) / FLOOR_W;
      const stepY = rowDist * (rayDirY1 - rayDirY0) / FLOOR_W;
      let fx = p.x + rowDist * rayDirX0;
      let fy = p.y + rowDist * rayDirY0;

      const fog = clamp(rowDist / (dayF > 0.4 ? 22 : 14.5), 0, 0.9);
      const invFog = 1 - fog;
      const rowOff = y * FLOOR_W * 4;

      for (let x = 0; x < FLOOR_W; x++) {
        const gx = Math.floor(fx), gy = Math.floor(fy);
        let cell = 0;
        if (gx >= 0 && gy >= 0 && gx < z.W && gy < z.H) cell = z.floorGrid[gy][gx];

        let r, g, b;
        if (cell === 6) {
          const wave1 = Math.sin(fx * 5.0 - t * currentSpd + Math.sin(fy * 3.2) * 1.4);
          const wave2 = Math.cos(fx * 9.5 - t * currentSpd * 1.45 + fy * 6.5);
          const ripple = wave1 * 0.6 + wave2 * 0.4;
          let nearShore = false;
          if (gy > 0 && z.floorGrid[gy - 1][gx] !== 6 && (fy - gy) < 0.24) nearShore = true;
          if (gy < z.H - 1 && z.floorGrid[gy + 1][gx] !== 6 && (fy - gy) > 0.76) nearShore = true;
          const centerX = 1 - Math.abs((x / FLOOR_W) * 2 - 1);
          const northAlign = Math.max(0, -dirY);
          const glint = (ripple > 0.55 ? (ripple - 0.55) * 2.2 : 0) * (0.35 + centerX * northAlign * 1.4);
          const baseC = z.riverInfo.color;
          r = baseC[0] + ripple * 14 + glint * 135;
          g = baseC[1] + ripple * 22 + glint * 160;
          b = baseC[2] + ripple * 30 + glint * 185;
          if (nearShore && ripple > -0.2) { r += 85; g += 105; b += 118; }
        } else if (cell === 2) {
          // WARM INDOOR WOODEN PLANK FLOOR (Enterable Houses!)
          const plank = (Math.floor(fx * 5) & 1) * 14;
          const seam = ((fy * 2.5) % 1 < 0.08) ? -18 : 0;
          r = lerp(82, 138, dayF) + plank + seam;
          g = lerp(58, 98, dayF) + plank * 0.7 + seam;
          b = lerp(38, 66, dayF) + plank * 0.4 + seam;
        } else if (cell === 7) {
          const grain = ((Math.floor(fx * 6) + Math.floor(fy * 6)) & 1) * 14;
          r = 115 + grain; g = 148 + grain; b = 175 + grain;
        } else if (cell === 8) {
          const tex = ((Math.floor(fx * 4) + Math.floor(fy * 4)) & 1) * 10;
          r = lerp(42, 112, dayF) + tex; g = lerp(74, 152, dayF) + tex; b = lerp(66, 126, dayF) + tex;
        } else if (cell === 9) {
          const tuft = Math.sin(fx * 9.0 + fy * 7.0) * 10;
          r = lerp(24, 78, dayF) + tuft; g = lerp(46, 128, dayF) + tuft; b = lerp(24, 62, dayF) + tuft * 0.5;
        } else if (cell === 10) {
          // SUNKEN MILITARY TRENCH — Dark Mud & Wooden Duckboard Walkway Slats!
          const slat = ((fx * 4.5) % 1 < 0.55) && ((fy * 2.2) % 1 > 0.14 && (fy * 2.2) % 1 < 0.86);
          const mudNoise = ((Math.floor(fx * 6) ^ Math.floor(fy * 6)) & 1) * 8;
          if (slat) {
            r = lerp(52, 108, dayF) + mudNoise;
            g = lerp(40, 82, dayF) + mudNoise * 0.8;
            b = lerp(28, 56, dayF) + mudNoise * 0.6;
          } else {
            r = lerp(24, 62, dayF) + mudNoise;
            g = lerp(20, 48, dayF) + mudNoise;
            b = lerp(16, 36, dayF) + mudNoise;
          }
        } else if (cell === 11) {
          // BEIJING HUTONG STONE COURTYARD FLAGSTONES!
          const tileX = Math.floor(fx * 2.5), tileY = Math.floor(fy * 2.5);
          const grout = ((fx * 2.5) % 1 < 0.07) || ((fy * 2.5) % 1 < 0.07) ? -22 : 0;
          const tone = ((tileX + tileY) & 1) * 10;
          r = lerp(52, 138, dayF) + tone + grout;
          g = lerp(50, 132, dayF) + tone + grout;
          b = lerp(54, 128, dayF) + tone + grout;
        } else if (cell === 12) {
          // LAOS RED-OCHRE LATERITE JUNGLE TRAIL!
          const grit = ((Math.floor(fx * 5) ^ Math.floor(fy * 5)) & 1) * 12;
          r = lerp(65, 168, dayF) + grit;
          g = lerp(42, 112, dayF) + grit * 0.7;
          b = lerp(28, 72, dayF) + grit * 0.5;
        } else if (cell === 13) {
          // CAMP 14 PRISON LABOR FARM: PLOWED SOIL FURROWS + SPROUTING GREEN CROP ROWS!
          const furrow = Math.sin(fy * Math.PI * 2.5);
          const cropRow = furrow > 0.35;
          const clod = ((Math.floor(fx * 6) ^ Math.floor(fy * 6)) & 1) * 9;
          if (cropRow) {
            r = lerp(26, 74, dayF) + clod;
            g = lerp(52, 134, dayF) + clod;
            b = lerp(22, 54, dayF) + clod * 0.5;
          } else {
            r = lerp(34, 86, dayF) + clod;
            g = lerp(24, 62, dayF) + clod * 0.8;
            b = lerp(16, 40, dayF) + clod * 0.5;
          }
        } else if (cell === 14) {
          // CAMP 14 TORTURE ROOM FLOOR: GRIMY BLOOD-STAINED CONCRETE SLABS & FLOOR DRAINS!
          const seam = ((fx * 2) % 1 < 0.07) || ((fy * 2) % 1 < 0.07) ? -16 : 0;
          const stain = (Math.sin(fx * 3.1 + fy * 2.7) * Math.cos(fx * 2.3 - fy * 3.5)) > 0.48;
          r = lerp(36, 78, dayF) + seam + (stain ? 38 : 0);
          g = lerp(36, 76, dayF) + seam - (stain ? 22 : 0);
          b = lerp(40, 82, dayF) + seam - (stain ? 24 : 0);
        } else if (cell === 15) {
          // CAMP 14 ROCKY PINE HILLSIDE: ALPINE MEADOW GRASS, GRANITE BOULDERS & SLOPE CONTOURS!
          const ridge = Math.sin(fx * 2.2 + fy * 1.9) * 14;
          const rock = ((Math.floor(fx * 4.5) ^ Math.floor(fy * 4.5)) & 3) === 0;
          if (rock) {
            r = lerp(52, 126, dayF) + ridge * 0.6;
            g = lerp(58, 130, dayF) + ridge * 0.6;
            b = lerp(62, 134, dayF) + ridge * 0.6;
          } else {
            r = lerp(32, 92, dayF) + ridge;
            g = lerp(54, 138, dayF) + ridge;
            b = lerp(30, 74, dayF) + ridge * 0.6;
          }
        } else if (cell === 1) {
          const grain = ((Math.floor(fx * 5) ^ Math.floor(fy * 5)) & 1) * 12;
          r = lerp(34, 138, dayF) + grain; g = lerp(40, 126, dayF) + grain; b = lerp(48, 108, dayF) + grain;
        } else {
          const patch = ((Math.floor(fx * 3) + Math.floor(fy * 3)) & 1) * 10;
          r = lerp(28, 126, dayF) + patch; g = lerp(38, 144, dayF) + patch; b = lerp(50, 118, dayF) + patch;
        }

        let fl = 0;
        if (p.flashlight && dayF < 0.7) {
          const cx = 1 - Math.abs((x / FLOOR_W) * 2 - 1);
          fl = Math.max(0, cx * cx * (1 - rowDist / 10)) * 55 * (1 - dayF);
        }

        // GTA 6 REALISTIC WET-SURFACE PUDDLE & SPECULAR SKY/NEON REFLECTIONS!
        if (cell !== 2 && cell !== 6 && cell !== 9 && rowDist < 12.5) {
          const puddle = Math.sin(fx * 1.35 + Math.cos(fy * 1.15) * 1.4) * Math.cos(fy * 1.25 - Math.sin(fx * 0.9) * 1.1);
          if (puddle > 0.52) {
            const pStrength = clamp((puddle - 0.52) * 2.1, 0, 0.52) * (1 - rowDist / 12.5);
            const rippleSpec = Math.sin(fx * 14 + t * 3.2) * 0.5 + 0.5;
            const skyRefR = lerp(24, 195, dayF) + rippleSpec * 26;
            const skyRefG = lerp(42, 212, dayF) + rippleSpec * 22;
            const skyRefB = lerp(74, 232, dayF) + rippleSpec * 18;
            r = lerp(r, skyRefR, pStrength);
            g = lerp(g, skyRefG, pStrength);
            b = lerp(b, skyRefB, pStrength);
          }
        }

        const fogR = lerp(10, 148, dayF), fogG = lerp(16, 174, dayF), fogB = lerp(28, 202, dayF);
        const idx = rowOff + x * 4;
        floorData[idx] = clamp(r * invFog + fogR * fog + fl, 0, 255);
        floorData[idx + 1] = clamp(g * invFog + fogG * fog + fl * 0.92, 0, 255);
        floorData[idx + 2] = clamp(b * invFog + fogB * fog + fl * 0.72, 0, 255);
        floorData[idx + 3] = 255;

        fx += stepX; fy += stepY;
      }
    }

    floorCtx.putImageData(floorImg, 0, 0);
    ctx.drawImage(floorCanvas, 0, 0, W, H);
  }

  // =========================================================================
  // FIRST-PERSON 3D RENDERER
  // =========================================================================
  function render3D() {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!state || !state.zone) { ctx.fillStyle = '#070b11'; ctx.fillRect(0, 0, W, H); return; }

    const p = state.player, z = state.zone;
    const dayF = getDayFactor();
    const activeFov = getActiveFOV();
    const sunsetAmt = clamp(1 - Math.abs(dayF - 0.48) * 2.4, 0, 1);
    const waveBob = state.waterSink * Math.sin(state.time * 3.5) * 6;
    const breathBob = Math.sin(state.time * 1.7) * 1.6 * (1 - state.adsBlend * 0.6);
    const horizon = Math.floor(H * (0.5 + state.waterSink * 0.08 + p.pitch) + state.pitchKick + Math.sin(state.bobPhase) * 4.2 * state.bobAmp + waveBob + breathBob);

    // GTA 6 WEIGHTED CAMERA ROLL & TRAUMA SHAKE TRANSFORM
    const shakeMag = (state.camShake || 0) * (state.camShake || 0) * 13;
    const shakeX = shakeMag > 0.1 ? (Math.sin(state.time * 73) * shakeMag) : 0;
    const shakeY = shakeMag > 0.1 ? (Math.cos(state.time * 89) * shakeMag * 0.8) : 0;
    const rollAng = state.camRoll || 0;
    const useCamXform = Math.abs(rollAng) > 0.0008 || shakeMag > 0.1;
    if (useCamXform) {
      ctx.save();
      ctx.translate(W * 0.5 + shakeX, H * 0.5 + shakeY);
      ctx.rotate(rollAng);
      ctx.scale(1.032, 1.032);
      ctx.translate(-W * 0.5, -H * 0.5);
    }

    // 1. SKYBOX (FULL VERTICAL FREELOOK — OR COZY TIMBER CEILING WHEN INDOORS!)
    const skyTopNight = [6, 12, 24], skyTopDay = [56, 114, 178];
    const skyHorNight = [20, 36, 58], skyHorDay = [174, 208, 232], skyHorSunset = [212, 118, 68];
    let horRGB = [lerp(skyHorNight[0], skyHorDay[0], dayF), lerp(skyHorNight[1], skyHorDay[1], dayF), lerp(skyHorNight[2], skyHorDay[2], dayF)];
    if (sunsetAmt > 0) horRGB = horRGB.map((v, i) => lerp(v, skyHorSunset[i], sunsetAmt * 0.72));

    if (horizon > -4) {
      const skyTopY = Math.min(0, horizon - H * 0.95);
      const skyGrad = ctx.createLinearGradient(0, skyTopY, 0, Math.max(skyTopY + 10, horizon));
      skyGrad.addColorStop(0, lerpRGB(skyTopNight, skyTopDay, dayF));
      skyGrad.addColorStop(1, `rgb(${Math.round(horRGB[0])},${Math.round(horRGB[1])},${Math.round(horRGB[2])})`);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, Math.min(H, horizon + 4));
    }

    if (dayF > 0.15 && state.indoorBlend < 0.85 && horizon > -4) {
      ctx.fillStyle = `rgba(245, 250, 255, ${(dayF * 0.35 * (1 - state.indoorBlend)).toFixed(2)})`;
      for (const cl of CLOUDS) {
        const rel = normAngle((cl.ang + state.time * 0.008) - p.angle);
        if (Math.abs(rel) < FOV * 0.75) {
          const cx = (0.5 + rel / FOV) * W, cy = horizon - (0.50 - cl.yFrac) * H * 1.15;
          if (cy > -60 && cy < Math.min(H + 40, horizon - 18)) { ctx.beginPath(); ctx.ellipse(cx, cy, cl.w * 0.5, cl.h * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      const sunRel = normAngle(-Math.PI * 0.65 - p.angle);
      if (Math.abs(sunRel) < FOV * 0.7) {
        const sx = (0.5 + sunRel / FOV) * W, sy = horizon - H * (0.04 + dayF * 0.28);
        if (sy > -60 && sy < H + 60) {
          ctx.fillStyle = sunsetAmt > 0.3 ? 'rgba(255, 165, 80, 0.35)' : 'rgba(255, 245, 200, 0.35)';
          ctx.beginPath(); ctx.arc(sx, sy, 44, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = sunsetAmt > 0.3 ? '#ffb866' : '#fff7d6';
          ctx.beginPath(); ctx.arc(sx, sy, 20, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    if (dayF < 0.65 && state.indoorBlend < 0.85 && horizon > -4) {
      const nightA = clamp(1 - dayF / 0.65, 0, 1) * (1 - state.indoorBlend);
      for (const st of SKY_STARS) {
        const rel = normAngle(st.ang - p.angle);
        if (Math.abs(rel) < FOV * 0.65) {
          const sx = (0.5 + rel / FOV) * W, sy = horizon - (0.52 - st.yFrac) * H * 1.3;
          if (sy > 0 && sy < Math.min(H, horizon - 12)) {
            ctx.fillStyle = `rgba(225, 240, 255, ${(nightA * (0.45 + Math.sin(state.time * 2 + st.twinkle) * 0.3)).toFixed(2)})`;
            ctx.fillRect(sx, sy, st.size, st.size);
          }
        }
      }
      const moonRel = normAngle(-Math.PI / 2 - p.angle);
      if (Math.abs(moonRel) < FOV * 0.65) {
        const mx = (0.5 + moonRel / FOV) * W, my = horizon - H * 0.28;
        if (my > -50 && my < H + 50) {
          ctx.save(); ctx.globalAlpha = nightA;
          ctx.fillStyle = 'rgba(225, 240, 255, 0.16)'; ctx.beginPath(); ctx.arc(mx, my, 38, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e8f3ff'; ctx.beginPath(); ctx.arc(mx, my, 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = lerpRGB(skyTopNight, skyTopDay, dayF); ctx.beginPath(); ctx.arc(mx + 6, my - 3, 15, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    }

    // 1B. REAL 360° PHOTOGRAPHIC SNOW-MOUNTAIN SKYBOX ON YALU & TUMEN RIVERS!
    const usePhotoRiverBg = riverSkyboxReady && (z.riverType === 'yalu' || z.riverType === 'tumen') && state.indoorBlend < 0.92;
    if (usePhotoRiverBg && horizon > -40) {
      const pW = RIVER_SKYBOX.width, pH = RIVER_SKYBOX.height;
      const normYaw = (((p.angle + Math.PI * 0.5) / (Math.PI * 2)) % 1 + 1) % 1;
      const viewSpan = clamp((activeFov / (Math.PI * 2)) * pW, 200, pW);
      const srcX = ((normYaw * pW - viewSpan * 0.5) % pW + pW) % pW;
      const bandH = Math.max(H * 0.64, 340);
      const destY = horizon - bandH + 16;

      ctx.save();
      ctx.globalAlpha = clamp(1 - state.indoorBlend, 0, 1);
      if (srcX + viewSpan <= pW) {
        ctx.drawImage(RIVER_SKYBOX, srcX, 0, viewSpan, pH, 0, destY, W, bandH);
      } else {
        const firstW = pW - srcX;
        const firstDestW = Math.ceil((firstW / viewSpan) * W);
        const secondW = viewSpan - firstW;
        ctx.drawImage(RIVER_SKYBOX, srcX, 0, firstW, pH, 0, destY, firstDestW + 1, bandH);
        ctx.drawImage(RIVER_SKYBOX, 0, 0, secondW, pH, firstDestW, destY, W - firstDestW + 1, bandH);
      }
      // Dynamic Day / Sunset Alpenglow / Moonlit Night atmospheric tint over the real mountain photos!
      if (dayF < 0.82) {
        const nightTint = clamp((0.82 - dayF) / 0.82, 0, 1) * 0.66;
        ctx.fillStyle = `rgba(9, 20, 42, ${nightTint.toFixed(3)})`;
        ctx.fillRect(0, Math.max(0, destY), W, Math.min(H, horizon + 18) - Math.max(0, destY));
      }
      if (sunsetAmt > 0.08) {
        ctx.fillStyle = `rgba(255, 128, 64, ${(sunsetAmt * 0.24).toFixed(3)})`;
        ctx.fillRect(0, Math.max(0, destY), W, Math.min(H, horizon + 18) - Math.max(0, destY));
      }
      // Soft icy horizon mist blending the real snow mountains seamlessly into the 3D river water
      const mistH = 44;
      const mistG = ctx.createLinearGradient(0, horizon - mistH, 0, horizon + 14);
      mistG.addColorStop(0, 'rgba(180, 210, 232, 0)');
      mistG.addColorStop(1, `rgba(${Math.round(horRGB[0])},${Math.round(horRGB[1])},${Math.round(horRGB[2])},0.62)`);
      ctx.fillStyle = mistG;
      ctx.fillRect(0, horizon - mistH, W, mistH + 16);
      ctx.restore();
    }

    // Multi-Layer Parallax Atmospheric Mountain Ridges (GTA 6 Aerial Perspective — skipped when real photo skybox is active!)
    if (!usePhotoRiverBg && horizon > -120 && horizon < H + 120) {
      const mLayers = [
        { amp: 46, freq1: 2.1, freq2: 5.2, off: 0.4, night: [22, 34, 54], day: [132, 160, 188], sunset: [188, 126, 98] },
        { amp: 32, freq1: 3.1, freq2: 7.4, off: 1.7, night: [16, 26, 42], day: [102, 128, 156], sunset: [136, 86, 76] },
        { amp: 20, freq1: 4.5, freq2: 11.0, off: 3.1, night: [10, 18, 30], day: [72, 96, 118], sunset: [82, 54, 58] },
      ];
      for (const ml of mLayers) {
        let col = [lerp(ml.night[0], ml.day[0], dayF), lerp(ml.night[1], ml.day[1], dayF), lerp(ml.night[2], ml.day[2], dayF)];
        if (sunsetAmt > 0) col = col.map((v, i) => lerp(v, ml.sunset[i], sunsetAmt * 0.55));
        ctx.fillStyle = `rgb(${Math.round(col[0])},${Math.round(col[1])},${Math.round(col[2])})`;
        ctx.beginPath(); ctx.moveTo(0, horizon + 3);
        for (let x = 0; x <= W; x += 20) {
          const rayA = p.angle - FOV / 2 + (x / W) * FOV + ml.off;
          const mh = ml.amp * 0.55 + Math.sin(rayA * ml.freq1) * ml.amp * 0.42 + Math.cos(rayA * ml.freq2) * ml.amp * 0.24 + Math.sin(rayA * 15.0) * 3.5;
          ctx.lineTo(x, horizon - mh);
        }
        ctx.lineTo(W, horizon + 3); ctx.closePath(); ctx.fill();
      }
    }

    // Cozy Indoor Timber Roof Ceiling when inside an enterable house!
    if (state.indoorBlend > 0.02 && horizon > 0) {
      ctx.save();
      ctx.globalAlpha = state.indoorBlend;
      const ceilTop = Math.min(0, horizon - H * 0.85);
      const ceilGrad = ctx.createLinearGradient(0, ceilTop, 0, Math.max(ceilTop + 10, horizon));
      ceilGrad.addColorStop(0, '#1e1610');
      ceilGrad.addColorStop(1, '#3b2c20');
      ctx.fillStyle = ceilGrad;
      ctx.fillRect(0, 0, W, Math.min(H, horizon));
      // Warm overhead timber rafters anchored to horizon for full upward freelook
      ctx.fillStyle = 'rgba(20, 13, 8, 0.45)';
      for (let i = 1; i <= 26; i++) {
        const ry = horizon - i * 38;
        if (ry < -8) break;
        if (ry <= H) ctx.fillRect(0, ry, W, 6);
      }
      ctx.restore();
    }

    // 2. PERSPECTIVE FLOOR, WOOD PLANKS & ANIMATED RIVER
    renderFloorAndRiver(W, H, horizon, dayF);

    // 2B. SURROUNDING 3D VALLEY BACKDROP MOUNTAINS (Tower majestically behind the compound perimeter!)
    const projPlaneDist = (W * 0.5) / Math.tan(activeFov * 0.5);
    if (z.mountains && z.mountains.length > 0 && state.indoorBlend < 0.88) {
      const bMounts = z.mountains.filter(m => m.backdrop).map(m => ({ m, d: dist(p.x, p.y, m.x, m.y) })).sort((a, b) => b.d - a.d);
      for (const bm of bMounts) {
        render3DMountain(bm.m, bm.d, W, H, horizon, projPlaneDist, null, 2, 0, dayF);
      }
    }

    // 3. RAYCASTED TEXTURED WALLS
    const stripW = 2;
    const numRays = Math.ceil(W / stripW);
    const zBuffer = new Float32Array(numRays);

    for (let col = 0; col < numRays; col++) {
      const screenX = (col + 0.5) * stripW;
      const camX = (screenX / W) * 2 - 1;
      const rayAngle = p.angle + Math.atan(camX * Math.tan(activeFov * 0.5));
      const rayDirX = Math.cos(rayAngle), rayDirY = Math.sin(rayAngle);

      let mapX = Math.floor(p.x), mapY = Math.floor(p.y);
      const deltaDistX = rayDirX === 0 ? 1e10 : Math.abs(1 / rayDirX);
      const deltaDistY = rayDirY === 0 ? 1e10 : Math.abs(1 / rayDirY);
      let stepX, stepY, sideDistX, sideDistY;
      if (rayDirX < 0) { stepX = -1; sideDistX = (p.x - mapX) * deltaDistX; }
      else { stepX = 1; sideDistX = (mapX + 1.0 - p.x) * deltaDistX; }
      if (rayDirY < 0) { stepY = -1; sideDistY = (p.y - mapY) * deltaDistY; }
      else { stepY = 1; sideDistY = (mapY + 1.0 - p.y) * deltaDistY; }

      let hit = 0, side = 0, steps = 0;
      while (hit === 0 && steps < 72) {
        steps++;
        if (sideDistX < sideDistY) { sideDistX += deltaDistX; mapX += stepX; side = 0; }
        else { sideDistY += deltaDistY; mapY += stepY; side = 1; }
        if (mapX < 0 || mapY < 0 || mapX >= z.W || mapY >= z.H) { hit = 2; break; }
        const c = z.grid[mapY][mapX];
        if (c > 0) hit = c;
      }

      let rawDist = side === 0 ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY);
      if (rawDist < 0.08) rawDist = 0.08;
      const perpDist = rawDist * Math.cos(rayAngle - p.angle);
      zBuffer[col] = perpDist;

      const wallScale = (hit === 13) ? 2.35 : (hit === 8) ? 0.68 : (z.isRiverStage && hit === 3) ? 0.72 : 1.05;
      const eyeOffset = (state.waterSink * 0.22 - (p.elev || 0)) * (projPlaneDist / perpDist);
      const lineH = (projPlaneDist / perpDist) * wallScale;
      const drawTop = horizon + (projPlaneDist / perpDist) * (0.504 - wallScale) - eyeOffset;

      let wallX = side === 0 ? (p.y + rawDist * rayDirY) : (p.x + rawDist * rayDirX);
      wallX -= Math.floor(wallX);

      let texKey = hit;
      if (z.wallTheme === 'china') {
        if (hit === 1) texKey = 'china_house';
        else if (hit === 2) texKey = 'china_wall';
        else if (hit === 7) texKey = 'china_shop';
      } else if (z.wallTheme === 'laos') {
        if (hit === 1) texKey = 'laos_house';
        else if (hit === 2 || hit === 7) texKey = 'laos_temple';
      } else {
        if (hit === 1) texKey = dayF > 0.35 ? '1_day' : '1_night';
        else if (hit === 7) texKey = dayF > 0.35 ? '7_day' : '7_night';
      }
      const tex = WALL_TEX[texKey] || WALL_TEX[2];
      const tw = tex.width || TEX_SIZE, th = tex.height || TEX_SIZE;
      const texX = clamp(Math.floor(wallX * tw), 0, tw - 1);
      ctx.drawImage(tex, texX, 0, 1, th, col * stripW, drawTop, stripW, lineH);

      const centerFactor = 1 - Math.abs(camX);
      const flashBoost = (p.flashlight && dayF < 0.75) ? Math.max(0, centerFactor * centerFactor * (1 - perpDist / 11)) * 0.42 : 0;
      const muzzleBoost = state.muzzleFlash > 0 ? Math.max(0, (1 - perpDist / 9.5)) * 0.38 : 0;
      const sideShade = side === 1 ? 0.16 : 0;
      const fogDistDiv = lerp(16.0, 30.0, dayF);
      const fog = clamp((perpDist / fogDistDiv) + sideShade - flashBoost - muzzleBoost, 0, lerp(0.86, 0.50, dayF));
      if (fog > 0.02) {
        // Warm golden-hour atmospheric bounce on sunlit walls, cool twilight haze at night!
        const fr = sunsetAmt > 0.15 ? Math.round(lerp(150, 212, sunsetAmt * 0.65)) : (dayF > 0.4 ? 148 : 8);
        const fg = sunsetAmt > 0.15 ? Math.round(lerp(168, 138, sunsetAmt * 0.65)) : (dayF > 0.4 ? 176 : 14);
        const fb = sunsetAmt > 0.15 ? Math.round(lerp(195, 112, sunsetAmt * 0.65)) : (dayF > 0.4 ? 204 : 26);
        ctx.fillStyle = `rgba(${fr}, ${fg}, ${fb}, ${fog.toFixed(3)})`;
        ctx.fillRect(col * stripW, drawTop, stripW, lineH + 1);
      }
      // Realistic ground-contact ambient occlusion strip where wall meets the floor
      if (perpDist < 12) {
        const aoH = Math.max(3, lineH * 0.085);
        ctx.fillStyle = `rgba(0, 0, 0, ${(0.28 * (1 - perpDist / 12)).toFixed(3)})`;
        ctx.fillRect(col * stripW, drawTop + lineH - aoH, stripW, aoH + 1);
      }
    }

    // 4. DEPTH-SORTED 3D BILLBOARD SPRITES
    const spriteList = [];

    for (const tg of z.tallGrass) {
      const swayX = Math.sin(state.time * 2.2 + tg.x * 1.7 + tg.y) * 0.05;
      spriteList.push({ x: tg.x + swayX, y: tg.y, img: SPRITES.tall_grass, scale: 0.78, yOff: 0.16 });
    }
    if (z.landmark && SPRITES[z.landmark.sprite]) {
      spriteList.push({
        x: z.landmark.x, y: z.landmark.y,
        img: SPRITES[z.landmark.sprite],
        scale: z.landmark.scale || 1.35,
        yOff: -0.08,
        label: z.landmark.label,
        labelColor: z.landmark.color || '#ffe066',
      });
    }
    // Glowing Beijing Red Silk Lanterns, District Signposts & Live 3D Aim-Practice Shooting Targets!
    for (const sg of (z.signs || [])) {
      spriteList.push({ x: sg.x, y: sg.y, img: SPRITES.district_sign, scale: 0.78, yOff: 0.14, label: sg.label, labelColor: sg.color || '#ffe066' });
    }
    for (const lt of (z.lanterns || [])) {
      spriteList.push({ x: lt.x, y: lt.y, img: SPRITES.lantern, scale: 0.56, yOff: -0.28 });
    }
    for (const tg of (z.targets || [])) {
      spriteList.push({
        x: tg.x, y: tg.y,
        img: tg.down ? SPRITES.target_down : SPRITES.target_up,
        scale: 0.82, yOff: 0.14,
        label: tg.down ? '🎯 +$10!' : '🎯 SHOOT',
        labelColor: tg.down ? '#5ef2a5' : '#ff6b78',
      });
    }
    // Realistic Towering 3D Mountains & Rocky Hills inside Camp 14!
    for (const mt of (z.mountains || [])) {
      if (!mt.backdrop) {
        spriteList.push({ x: mt.x, y: mt.y, mountain3d: mt, label: mt.label || null, labelColor: '#d9ecff' });
      }
    }
    // Realistic Towering 3D Guard Watchtowers with Sweeping Searchlights!
    for (const wt of (z.watchtowers || [])) {
      const wtLabel = wt.dead
        ? '☠ TOWER CLEARED'
        : wt.locked
          ? `🚨 TOWER SNIPER${wt.hp !== undefined && wt.hp < (wt.maxHp || 70) ? ` (${Math.ceil(wt.hp)} HP)` : ''}`
          : wt.hp !== undefined && wt.hp < (wt.maxHp || 70)
            ? `🗼 TOWER SNIPER (${Math.ceil(wt.hp)} HP)`
            : '🗼 GUARD TOWER';
      spriteList.push({
        x: wt.x, y: wt.y,
        watchtower3d: wt,
        label: wtLabel,
        labelColor: wt.dead ? '#5ef2a5' : wt.locked ? '#ff2a3c' : '#ffd166',
      });
    }
    const scoutVision = hasScoutAlly();
    for (const m of z.mines) {
      if (!m.exploded) {
        spriteList.push({ x: m.x, y: m.y, img: SPRITES.mine, scale: 0.44, yOff: 0.34, label: scoutVision ? '⚠ MINE' : null, labelColor: '#ff4d5a' });
      }
    }
    for (const c of z.crates) {
      if (!c.opened) spriteList.push({ x: c.x, y: c.y, img: SPRITES.crate, scale: 0.68, yOff: 0.22, label: c.isSupply ? '📦 SUPPLY [E]' : 'CRATE [E]', labelColor: '#ffd166' });
    }
    for (const ch of (z.chests || [])) {
      spriteList.push({
        x: ch.x, y: ch.y,
        img: ch.opened ? SPRITES.chest_open : SPRITES.chest_closed,
        scale: 0.74, yOff: 0.20,
        label: ch.opened ? null : '💰 CHEST [E]',
        labelColor: '#ffe066'
      });
    }
    // 3D Physics Ragdoll Bodies (true 3D articulated tumbling meshes!)
    for (const rg of state.ragdolls) {
      spriteList.push({
        x: rg.x, y: rg.y,
        char3d: {
          isRagdoll: true,
          ragdoll: rg,
          isDog: rg.isDog,
          yaw: rg.yaw || 0,
          coat: rg.coat,
          hat: rg.hat,
          pants: '#1d232b',
          skin: '#e0b491',
          scale: rg.isDog ? 0.85 : 1.0,
        },
      });
    }
    for (const pk of z.pickups) {
      const bob = Math.sin(state.time * 4 + pk.x) * 0.05;
      if (pk.kind === 'weapon') {
        const w = WEAPONS[pk.weaponId];
        spriteList.push({ x: pk.x, y: pk.y, img: SPRITES.weapon_drop, scale: 0.62, yOff: 0.24 + bob, label: `🔫 ${w.name.toUpperCase()}`, labelColor: '#ffe27a' });
      } else {
        spriteList.push({ x: pk.x, y: pk.y, img: SPRITES.cash, scale: 0.48, yOff: 0.28 + bob, label: `$${pk.amount}`, labelColor: '#5ef2a5' });
      }
    }
    for (const b of z.brokers) {
      const faceP = Math.atan2(p.y - b.y, p.x - b.x);
      spriteList.push({
        x: b.x, y: b.y,
        label: `${b.name} [E]`, labelColor: '#ffd166',
        char3d: {
          yaw: faceP, walkPhase: 0, isMoving: false,
          coat: '#6b4b32', pants: '#2c2520', skin: '#e2b591', hat: '#261e18',
          hatStyle: 'fedora', accent: '#ffd166', scale: 1.0,
        },
      });
    }
    for (const n of (z.npcs || [])) {
      const faceP = Math.atan2(p.y - n.y, p.x - n.x);
      const col = n.used ? '#8ea3be'
        : n.kind === 'doctor' ? '#5ef2a5'
        : n.kind === 'mechanic' ? '#f5b942'
        : '#7ee8ff';
      const tag = n.used ? `${n.name} ✓` : `${n.name} [E]`;
      const style = n.kind === 'prisoner'
        ? { coat: '#636f7a', pants: '#434b54', hat: '#3d454d', hatStyle: 'beanie', accent: '#9ba8b5' }
        : n.kind === 'mechanic'
        ? { coat: '#2e5d91', pants: '#223f63', hat: '#f5c542', hatStyle: 'hardhat', accent: '#f5c542' }
        : n.kind === 'doctor'
        ? { coat: '#e4ecf4', pants: '#2f6e6b', hat: '#ffffff', hatStyle: 'cap', accent: '#e63946' }
        : n.kind === 'eat_noodles'
        ? { coat: '#f2f5f8', pants: '#222830', hat: '#ffffff', hatStyle: 'hardhat', accent: '#d92638' }
        : n.kind === 'eat_dumplings'
        ? { coat: '#b8252e', pants: '#242933', hat: '#ffd166', hatStyle: 'straw', accent: '#ffd166' }
        : n.kind === 'eat_tea'
        ? { coat: '#2a5943', pants: '#1c2b24', hat: '#26211c', hatStyle: 'beanie', accent: '#ffd166' }
        : n.kind === 'range_ammo'
        ? { coat: '#3c4d3b', pants: '#212922', hat: '#263026', hatStyle: 'helmet', accent: '#5ef2a5' }
        : { coat: '#2c3d4f', pants: '#1f2833', hat: '#d4ae6a', hatStyle: 'straw', accent: '#548bb8' };
      spriteList.push({
        x: n.x, y: n.y, label: tag, labelColor: col,
        char3d: { yaw: faceP, walkPhase: 0, isMoving: false, skin: '#e3b896', scale: 0.98, ...style },
      });
    }
    for (const h of z.hostages) {
      if (!h.rescued) {
        const preset = ALLY_PRESETS[h.allyType];
        const faceP = Math.atan2(p.y - h.y, p.x - h.x);
        spriteList.push({
          x: h.x, y: h.y,
          label: `RESCUE: ${h.name} (${preset.role}) [E]`, labelColor: preset.color,
          char3d: {
            yaw: faceP, walkPhase: 0, isMoving: false, isBound: true,
            coat: '#6c7782', pants: '#3b424a', skin: '#e2b591', hat: '#2c333b',
            hatStyle: 'hair', accent: preset.color, scale: 0.92,
          },
        });
      }
    }
    for (let wi2 = 0; wi2 < (z.wanderers || []).length; wi2++) {
      const w = z.wanderers[wi2];
      const coats = ['#3b526e', '#733b45', '#876f3b', '#385c4a', '#525a66', '#694d3b'];
      const hats = ['#262e38', '#3d2824', '#473e2b', '#22332a', '#2e333b', '#3b2e26'];
      const ci = Math.abs(Math.floor((w.x * 7 + w.y * 13 + wi2))) % coats.length;
      spriteList.push({
        x: w.x, y: w.y,
        char3d: {
          yaw: w.angle !== undefined ? w.angle : 0,
          walkPhase: w.walkPhase || 0,
          isMoving: !!w.isMoving,
          coat: coats[ci], pants: '#232933', skin: '#e3b896', hat: hats[ci],
          hatStyle: ci % 2 === 0 ? 'beanie' : 'cap', accent: '#9bb0c7', scale: 0.94,
        },
      });
    }
    for (const a of state.allies) {
      const aStyle = a.type === 'fighter'
        ? { coat: '#2b5580', pants: '#1e2c3b', hat: '#223142', hatStyle: 'helmet', accent: '#58b4ff', wpn: 6 }
        : a.type === 'scout'
        ? { coat: '#23756d', pants: '#1d2d2e', hat: '#194d48', hatStyle: 'cap', accent: '#3ddc84', wpn: 2 }
        : a.type === 'medic'
        ? { coat: '#d9ede4', pants: '#24473d', hat: '#2ab372', hatStyle: 'cap', accent: '#e63946', wpn: 1 }
        : { coat: '#bf6528', pants: '#272c33', hat: '#292f38', hatStyle: 'beret', accent: '#ff9233', wpn: 7 };
      spriteList.push({
        x: a.x, y: a.y,
        label: `${a.name} (${a.role})`, labelColor: a.color, hp: a.hp, maxHp: a.maxHp,
        char3d: {
          yaw: a.angle !== undefined ? a.angle : p.angle,
          walkPhase: a.walkPhase || 0,
          isMoving: !!a.isMoving,
          aiming: a.aimTimer > 0 || a.muzzleTimer > 0,
          firing: a.muzzleTimer > 0,
          carryWeapon: aStyle.wpn,
          skin: '#e5ba98', scale: 0.96, ...aStyle,
        },
      });
    }
    for (const ab of state.allyBullets) {
      spriteList.push({ x: ab.x, y: ab.y, img: SPRITES.ally_bullet, scale: 0.36, yOff: -0.02 });
    }
    for (const e of z.enemies) {
      const wName = (e.carryWeapon !== null && WEAPONS[e.carryWeapon]) ? WEAPONS[e.carryWeapon].name : null;
      let label = wName ? `[${wName}]` : (e.kind === 'dog' ? '🐕 GUARD HOUND' : '📢 SNITCH');
      let labelColor = '#d2e2f2';
      if (e.state === 'bribed') { label = 'BRIBED ✓'; labelColor = '#3ddc84'; }
      else if (e.kind === 'officer') { label = `OFFICER ($${e.bribeCost} [E]) • ${wName}`; labelColor = '#ffd166'; }
      else if (e.kind === 'snitch') { label = `SNITCH NPC (BRIBE $${e.bribeCost} [E])`; labelColor = '#ff9f66'; }
      else if (e.kind === 'sniper' && e.aimTimer > 0) { label = '🎯 SNIPER LOCK!'; labelColor = '#ff2a3c'; }
      else if (e.aimTimer > 0) { label = '⚠ AIMING!'; labelColor = '#ff4d5a'; }
      else if (e.state === 'alert') { label = e.kind === 'dog' ? '🐕 CHASING!' : `! HOSTILE (${wName || ''}) !`; labelColor = '#ff5a69'; }

      const eStyle = e.kind === 'dog'
        ? { isDog: true, coat: '#4f3a29', hat: '#2b1f16', accent: '#d63638', scale: 0.86 }
        : e.kind === 'heavy'
        ? { coat: '#4d272e', pants: '#22262e', hat: '#1d232b', hatStyle: 'visor', accent: '#ff4d5a', scale: 1.12 }
        : e.kind === 'officer'
        ? { coat: e.state === 'bribed' ? '#2c5c48' : '#354052', pants: '#1f2630', hat: '#242c38', hatStyle: 'peaked', accent: '#ffd166', scale: 1.0 }
        : e.kind === 'sniper'
        ? { coat: '#263d2b', pants: '#1d2b20', hat: '#1e3323', hatStyle: 'hood', accent: '#ff3b3b', scale: 0.98 }
        : e.kind === 'snitch'
        ? { coat: '#786852', pants: '#36322c', hat: '#3d352c', hatStyle: 'cap', accent: '#ffd166', scale: 0.94, isSnitch: true }
        : { coat: '#435641', pants: '#263026', hat: '#314030', hatStyle: 'peaked', accent: '#e63946', scale: 1.0 };

      spriteList.push({
        x: e.x, y: e.y,
        hp: e.hp, maxHp: e.maxHp, label, labelColor,
        char3d: {
          yaw: e.angle !== undefined ? e.angle : 0,
          walkPhase: e.walkPhase || 0,
          isMoving: !!e.isMoving,
          aiming: e.aimTimer > 0 || e.muzzleTimer > 0 || (e.state === 'alert' && e.kind !== 'dog' && e.kind !== 'snitch'),
          firing: e.muzzleTimer > 0,
          hitFlash: e.hitFlash > 0,
          carryWeapon: e.carryWeapon,
          skin: '#e0b390', ...eStyle,
        },
      });
    }
    for (const b of state.bullets) spriteList.push({ x: b.x, y: b.y, img: SPRITES.bullet, scale: 0.42, yOff: -0.02 });
    for (const sm of state.smokes) {
      const offsets = [[0, 0], [0.55, 0.35], [-0.55, 0.25], [0.25, -0.55], [-0.35, -0.45]];
      const alpha = clamp(sm.life / 2.0, 0, 1);
      for (const [ox, oy] of offsets) spriteList.push({ x: sm.x + ox, y: sm.y + oy, img: SPRITES.smoke, scale: 1.4, yOff: -0.02, alpha });
    }

    for (const sp of spriteList) sp.dist = dist(p.x, p.y, sp.x, sp.y);
    spriteList.sort((a, b) => b.dist - a.dist);

    for (const sp of spriteList) {
      const maxDrawDist = sp.mountain3d ? 58 : sp.watchtower3d ? 34 : 21.5;
      if (sp.dist < 0.22 || sp.dist > maxDrawDist) continue;
      const dx = sp.x - p.x, dy = sp.y - p.y;
      const spriteAng = normAngle(Math.atan2(dy, dx) - p.angle);
      if (Math.abs(spriteAng) > activeFov * (sp.mountain3d ? 1.05 : 0.78)) continue;
      const perpDist = sp.dist * Math.cos(spriteAng);
      if (perpDist < 0.2) continue;

      if (sp.mountain3d) {
        render3DMountain(sp.mountain3d, perpDist, W, H, horizon, projPlaneDist, zBuffer, stripW, numRays, dayF);
        continue;
      }

      if (sp.watchtower3d) {
        const res = render3DWatchtower(sp, perpDist, W, H, horizon, projPlaneDist, zBuffer, stripW, numRays, dayF);
        if (res && res.visibleCols > 1 && perpDist < 17.5 && sp.label) {
          ctx.fillStyle = sp.labelColor || '#ffd166';
          ctx.font = '800 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.92)'; ctx.shadowBlur = 4;
          ctx.fillText(sp.label, res.screenX, Math.max(16, res.topY - 8));
          ctx.shadowBlur = 0;
        }
        continue;
      }
      if (sp.char3d) {
        const res = render3DCharacter(sp, perpDist, W, H, horizon, projPlaneDist, zBuffer, stripW, numRays, dayF);
        if (res && res.visibleCols > 1 && perpDist < 13.0) {
          if (sp.hp !== undefined && sp.hp < sp.maxHp) {
            const bw = clamp(res.width * 0.85, 28, 72);
            ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(res.screenX - bw / 2, res.topY - 12, bw, 5);
            ctx.fillStyle = '#ff4d5a'; ctx.fillRect(res.screenX - bw / 2, res.topY - 12, bw * clamp(sp.hp / sp.maxHp, 0, 1), 5);
          }
          if (sp.label && perpDist < (z.isRiverStage ? 12.0 : 7.8)) {
            ctx.fillStyle = sp.labelColor || '#fff';
            ctx.font = '800 11.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(0,0,0,0.92)'; ctx.shadowBlur = 4;
            ctx.fillText(sp.label, res.screenX, res.topY - 18);
            ctx.shadowBlur = 0;
          }
        }
        continue;
      }

      const screenX = W * 0.5 + Math.tan(spriteAng) * projPlaneDist;
      const spriteH = (projPlaneDist / perpDist) * sp.scale;
      const spriteW = spriteH;
      const eyeOffset = (state.waterSink * 0.22 - (p.elev || 0)) * (projPlaneDist / perpDist);
      const topY = horizon - spriteH * 0.5 + (projPlaneDist / perpDist) * sp.yOff - eyeOffset;
      const leftX = screenX - spriteW * 0.5;

      const startCol = Math.max(0, Math.floor(leftX / stripW));
      const endCol = Math.min(numRays - 1, Math.ceil((leftX + spriteW) / stripW));

      let visibleCols = 0;
      ctx.save();
      if (sp.alpha !== undefined) ctx.globalAlpha = sp.alpha;
      for (let col = startCol; col <= endCol; col++) {
        if (perpDist < zBuffer[col]) {
          visibleCols++;
          const u = ((col * stripW - leftX) / spriteW) * TEX_SIZE;
          ctx.drawImage(sp.img, clamp(Math.floor(u), 0, TEX_SIZE - 1), 0, 1, TEX_SIZE, col * stripW, topY, stripW, spriteH);
        }
      }
      ctx.restore();

      if (visibleCols > 2 && perpDist < 12.5) {
        if (sp.hp !== undefined && sp.hp < sp.maxHp) {
          const bw = clamp(spriteW * 0.55, 26, 68);
          ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillRect(screenX - bw / 2, topY - 12, bw, 5);
          ctx.fillStyle = '#ff4d5a'; ctx.fillRect(screenX - bw / 2, topY - 12, bw * (sp.hp / sp.maxHp), 5);
        }
        if (sp.label && perpDist < (z.isRiverStage ? 11.5 : 7.0)) {
          ctx.fillStyle = sp.labelColor || '#fff';
          ctx.font = '800 11.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
          ctx.fillText(sp.label, screenX, topY - 18);
          ctx.shadowBlur = 0;
        }
      }
    }

    // 5. GTA 6 3D GROUND BLOOD POOLS, BULLET TRACERS & IMPACT PARTICLES
    {
      const cosP = Math.cos(p.angle), sinP = Math.sin(p.angle);
      const eyeH = 0.504 + (p.elev || 0) - state.waterSink * 0.22;
      const proj3d = (wx, wy, wz) => {
        const dx = wx - p.x, dy = wy - p.y;
        const cz = dx * cosP + dy * sinP;
        if (cz <= 0.15) return null;
        const cx = -dx * sinP + dy * cosP;
        return { x: W * 0.5 + (cx / cz) * projPlaneDist, y: horizon - ((wz - eyeH) / cz) * projPlaneDist, z: cz };
      };
      // Persistent dark crimson blood pools under defeated enemies
      for (const bp of (state.bloodPools || [])) {
        const pt = proj3d(bp.x, bp.y, 0.015);
        if (!pt || pt.z > 16) continue;
        const col = clamp(Math.floor(pt.x / stripW), 0, numRays - 1);
        if (pt.z >= zBuffer[col] + 0.15) continue;
        const rx = clamp((projPlaneDist / pt.z) * bp.r, 4, 140);
        const ry = rx * 0.34;
        const gB = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, rx);
        gB.addColorStop(0, `rgba(92, 8, 14, ${(bp.alpha * 0.92).toFixed(2)})`);
        gB.addColorStop(0.65, `rgba(68, 5, 10, ${(bp.alpha * 0.68).toFixed(2)})`);
        gB.addColorStop(1, 'rgba(45, 4, 8, 0)');
        ctx.fillStyle = gB;
        ctx.beginPath(); ctx.ellipse(pt.x, pt.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Blazing 3D Bullet Tracer Streaks
      for (const tr of (state.tracers || [])) {
        const p1 = proj3d(tr.x1, tr.y1, tr.z1);
        const p2 = proj3d(tr.x2, tr.y2, tr.z2);
        if (!p1 || !p2) continue;
        const a = clamp(tr.life / tr.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a * 0.92;
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = clamp(3.2 * a, 1, 3.5);
        ctx.shadowColor = tr.color; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        ctx.restore();
      }
      // 3D Gravity Impact Particles (blood droplets, hot sparks, concrete dust)
      for (const pt of (state.particles3d || [])) {
        const sp = proj3d(pt.x, pt.y, pt.z);
        if (!sp || sp.z > 18) continue;
        const col = clamp(Math.floor(sp.x / stripW), 0, numRays - 1);
        if (sp.z >= zBuffer[col] + 0.15) continue;
        const a = clamp(pt.life / pt.maxLife, 0, 1);
        const rad = clamp((projPlaneDist / sp.z) * pt.size, 1.4, 18);
        ctx.save();
        ctx.globalAlpha = pt.kind === 'dust' ? a * 0.45 : a * 0.92;
        if (pt.kind === 'blood') ctx.fillStyle = '#c41624';
        else if (pt.kind === 'spark') { ctx.fillStyle = '#ffcf5c'; ctx.shadowColor = '#ff7b24'; ctx.shadowBlur = 8; }
        else ctx.fillStyle = '#c7ccd4';
        ctx.beginPath(); ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 6. VOLUMETRIC GTA 6 SUN GOD-RAYS & ANAMORPHIC LENS FLARE (OUTDOORS DAY/SUNSET)
    if (dayF > 0.2 && state.indoorBlend < 0.75) {
      const sunRel = normAngle(-Math.PI * 0.65 - p.angle);
      if (Math.abs(sunRel) < FOV * 0.65) {
        const sx = (0.5 + sunRel / FOV) * W;
        const sy = horizon - H * (0.04 + dayF * 0.28);
        if (sy > -120 && sy < H + 80) {
          const sunVis = clamp(1 - Math.abs(sunRel) / (FOV * 0.65), 0, 1) * (1 - state.indoorBlend) * clamp(dayF * 1.1, 0, 1);
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          // Diagonal volumetric god-ray light shafts
          for (let r = -2; r <= 2; r++) {
            const ang = Math.PI * 0.5 + r * 0.26 + Math.sin(state.time * 0.4 + r) * 0.03;
            const len = H * 0.92;
            const rg = ctx.createLinearGradient(sx, sy, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
            rg.addColorStop(0, sunsetAmt > 0.25 ? `rgba(255, 180, 95, ${(0.18 * sunVis).toFixed(3)})` : `rgba(255, 244, 200, ${(0.14 * sunVis).toFixed(3)})`);
            rg.addColorStop(1, 'rgba(255, 220, 150, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + Math.cos(ang - 0.07) * len, sy + Math.sin(ang - 0.07) * len);
            ctx.lineTo(sx + Math.cos(ang + 0.07) * len, sy + Math.sin(ang + 0.07) * len);
            ctx.closePath(); ctx.fill();
          }
          // Cinematic horizontal anamorphic streak + bokeh flare rings toward screen center
          const streak = ctx.createLinearGradient(sx - 240, sy, sx + 240, sy);
          streak.addColorStop(0, 'rgba(255, 210, 140, 0)');
          streak.addColorStop(0.5, `rgba(255, 232, 180, ${(0.32 * sunVis).toFixed(3)})`);
          streak.addColorStop(1, 'rgba(255, 210, 140, 0)');
          ctx.fillStyle = streak;
          ctx.fillRect(sx - 240, sy - 3, 480, 6);
          const dxC = W * 0.5 - sx, dyC = H * 0.5 - sy;
          for (const [tF, radF, fr, fg, fb] of [[0.45, 26, 255, 195, 110], [0.85, 16, 130, 225, 255], [1.28, 38, 255, 160, 95]]) {
            ctx.fillStyle = `rgba(${fr}, ${fg}, ${fb}, ${(0.16 * sunVis).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(sx + dxC * tF, sy + dyC * tF, radF, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // 7. DYNAMIC REGIONAL WEATHER: WINTER SNOW / LAOS MONSOON RAIN / BEIJING GOLDEN DUST MOTES
    if (state.indoorBlend < 0.72) {
      const outVis = 1 - state.indoorBlend;
      if (z.wallTheme === 'laos' && dayF < 0.85) {
        // Tropical Monsoon Rain Streaks
        ctx.save();
        ctx.strokeStyle = `rgba(195, 226, 255, ${(0.34 * outVis).toFixed(2)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (const rn of (state.rain || [])) {
          ctx.moveTo(rn.x, rn.y);
          ctx.lineTo(rn.x + rn.vx * 0.032, rn.y + rn.len);
        }
        ctx.stroke();
        ctx.restore();
      } else if (!z.isTropical && dayF < 0.75) {
        // North Korea Winter Snowfall
        ctx.fillStyle = '#e8f3ff';
        const snowVis = (1 - dayF * 0.8) * outVis;
        for (const s of state.snow) {
          ctx.globalAlpha = s.alpha * snowVis;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (dayF > 0.35) {
        // Floating Sunlit Golden Dust Motes (Beijing & Sunny Day)
        ctx.save();
        for (const dm of (state.dustMotes || [])) {
          const glow = 0.25 + 0.25 * Math.sin(state.time * 2.2 + dm.phase);
          ctx.fillStyle = `rgba(255, 236, 178, ${(glow * outVis * dayF).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(dm.x, dm.y, dm.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    if (p.inSmoke) { ctx.fillStyle = 'rgba(185, 198, 214, 0.36)'; ctx.fillRect(0, 0, W, H); }

    if (useCamXform) ctx.restore();

    renderWeaponViewmodel(W, H);

    // 8. GTA 6 CINEMATIC POST-PROCESSING: GOLDEN-HOUR GRADE, SPRINT LINES, VIGNETTE & LOW-HP PULSE
    if (sunsetAmt > 0.12 && state.indoorBlend < 0.6) {
      ctx.fillStyle = `rgba(255, 138, 62, ${(sunsetAmt * 0.08 * (1 - state.indoorBlend)).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (state.sprintBlend > 0.25) {
      ctx.save();
      ctx.strokeStyle = `rgba(235, 245, 255, ${(state.sprintBlend * 0.14).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + Math.sin(state.time * 5 + i) * 0.04;
        const r1 = Math.min(W, H) * 0.44, r2 = Math.max(W, H) * 0.72;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 + Math.cos(a) * r1, H * 0.5 + Math.sin(a) * r1);
        ctx.lineTo(W * 0.5 + Math.cos(a) * r2, H * 0.5 + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    const lowHpPulse = p.hp <= 34 ? (0.18 + 0.16 * Math.sin(state.time * 7.5)) : 0;
    const isWantedFlash = (state.wantedStars || 0) >= 2 && state.alarmTimer > 0;
    const vigAlpha = Math.max(lowHpPulse, isWantedFlash ? 0.42 : lerp(0.50, 0.18, dayF));
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.76);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    if (lowHpPulse > 0.1) {
      vig.addColorStop(1, `rgba(145, 8, 18, ${(vigAlpha + 0.16).toFixed(2)})`);
    } else if (isWantedFlash) {
      const sirenBlue = Math.sin(state.time * 11) > 0;
      vig.addColorStop(1, sirenBlue ? `rgba(14, 46, 128, ${vigAlpha.toFixed(2)})` : `rgba(128, 12, 24, ${vigAlpha.toFixed(2)})`);
    } else {
      vig.addColorStop(1, `rgba(4, 9, 16, ${vigAlpha.toFixed(2)})`);
    }
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

    renderCompass();
    renderMinimap();
  }

  // Country-Based Difficulty: North Korea (Camp 14, DMZ, Tumen, Yalu) is HARD; China & Laos->Thailand are MUCH EASIER!
  function isOutsideNorthKorea() {
    if (!state) return false;
    if (state.zone && (state.zone.wallTheme === 'china' || state.zone.wallTheme === 'laos')) return true;
    if (state.riverChoice === 'beijing' || state.riverChoice === 'laos') return true;
    if (state.riverChoice === 'story' && (state.stageIdx || 0) >= 4) return true;
    return false;
  }

  function getDifficultyScale() {
    if (!state) return 1.0;
    if (isOutsideNorthKorea()) return 0.55; // China & Laos->Thailand are significantly easier!
    const idx = state.stageIdx || 0;
    // North Korea stages stay brutally hard & escalate through the NK border:
    // Camp 14 (1.22) -> DMZ (1.48) -> Tumen (1.74) -> Yalu (2.00)
    if (state.riverChoice === 'story') return 1.22 + idx * 0.26;
    return idx === 0 ? 1.24 : 1.68;
  }

  // =========================================================================
  // REALISTIC 3D FACETED MOUNTAIN PEAK & ROCKY HILL RENDERER
  // Renders multi-tier 3D pine foothills, granite cliff ridges & snow-capped peaks!
  // =========================================================================
  function render3DMountain(mt, perpDist, W, H, horizon, projPlaneDist, zBuffer, stripW, numRays, dayF) {
    const p = state.player;
    const cosP = Math.cos(p.angle), sinP = Math.sin(p.angle);
    const eyeH = 0.504 + (p.elev || 0) - state.waterSink * 0.22;

    function worldToScreen(wx, wy, wz) {
      const dx = wx - p.x, dy = wy - p.y;
      const cz = dx * cosP + dy * sinP;
      if (cz <= 0.25) return null;
      const cx = -dx * sinP + dy * cosP;
      return { x: W * 0.5 + (cx / cz) * projPlaneDist, y: horizon - ((wz - eyeH) / cz) * projPlaneDist, z: cz };
    }

    const R = mt.radius || 3.4;
    const MH = mt.height || 5.2;
    const sides = 8;
    const seed = mt.seed || 1.3;
    const isHill = !!mt.isHill;
    const snowCap = mt.snowCap !== false && !isHill;

    const ring0 = []; // Ground foothill skirt (z = 0)
    const ring1 = []; // Mid granite shoulder (z = MH * 0.42)
    const ring2 = []; // Upper ridge below summit (z = MH * 0.74)
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + seed * 0.37;
      const jag0 = 0.84 + 0.30 * Math.abs(Math.sin(i * 2.3 + seed * 3.1));
      const jag1 = 0.80 + 0.28 * Math.abs(Math.cos(i * 1.9 + seed * 2.4));
      ring0.push({ x: mt.x + Math.cos(a) * R * jag0, y: mt.y + Math.sin(a) * R * jag0, z: 0 });
      ring1.push({ x: mt.x + Math.cos(a + 0.14) * R * 0.56 * jag1, y: mt.y + Math.sin(a + 0.14) * R * 0.56 * jag1, z: MH * (0.38 + 0.08 * Math.sin(i * 2 + seed)) });
      ring2.push({ x: mt.x + Math.cos(a - 0.08) * R * 0.24 * jag1, y: mt.y + Math.sin(a - 0.08) * R * 0.24 * jag1, z: MH * (0.72 + 0.06 * Math.cos(i * 3 + seed)) });
    }
    const peak = { x: mt.x + Math.cos(seed) * R * 0.08, y: mt.y + Math.sin(seed) * R * 0.08, z: MH };

    const fogDist = mt.backdrop ? 85 : 52;
    const fogAmt = clamp(perpDist / fogDist, 0, mt.backdrop ? 0.52 : 0.65);
    const fogR = lerp(14, 152, dayF), fogG = lerp(22, 178, dayF), fogB = lerp(36, 206, dayF);

    const polys = [];
    let minSX = W + 999, maxSX = -999;

    function pushPoly(worldPts, baseRGB, faceAngle) {
      const sPts = [];
      let avgZ = 0;
      for (const wp of worldPts) {
        const sp = worldToScreen(wp.x, wp.y, wp.z);
        if (!sp) return;
        sPts.push(sp);
        avgZ += sp.z;
        if (sp.x < minSX) minSX = sp.x;
        if (sp.x > maxSX) maxSX = sp.x;
      }
      // Backface cull in screen space (ring0[i]->ring0[ni] goes left on front side, ring1 goes up => cross > 0)
      const p0 = sPts[0], p1 = sPts[1], p2 = sPts[2];
      const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
      if (cross <= 0) return;

      // Directional sunlight shading (NW sun) + day/night lighting + atmospheric perspective haze!
      const sunDot = Math.cos(faceAngle + 1.05);
      const shade = lerp(0.54, 1.18, clamp(sunDot * 0.5 + 0.5, 0, 1)) * lerp(0.46, 1.08, dayF);
      const r = clamp(Math.round(lerp(baseRGB[0] * shade, fogR, fogAmt)), 0, 255);
      const g = clamp(Math.round(lerp(baseRGB[1] * shade, fogG, fogAmt)), 0, 255);
      const b = clamp(Math.round(lerp(baseRGB[2] * shade, fogB, fogAmt)), 0, 255);
      polys.push({ pts: sPts, z: avgZ / sPts.length, fill: `rgb(${r},${g},${b})` });
    }

    const grassCol = isHill ? [74, 118, 64] : [58, 86, 56];
    const rockCol = isHill ? [96, 114, 82] : [94, 102, 114];
    const snowCol = snowCap ? [228, 238, 248] : (isHill ? [84, 128, 70] : [118, 126, 138]);

    for (let i = 0; i < sides; i++) {
      const ni = (i + 1) % sides;
      const fa = ((i + 0.5) / sides) * Math.PI * 2 + seed * 0.37;
      // Lower alpine foothill slope
      pushPoly([ring0[i], ring0[ni], ring1[ni], ring1[i]], grassCol, fa);
      // Mid rugged granite cliff face
      pushPoly([ring1[i], ring1[ni], ring2[ni], ring2[i]], rockCol, fa);
      // Upper summit ridge / snow peak
      pushPoly([ring2[i], ring2[ni], peak], snowCol, fa);
    }

    if (polys.length === 0 || maxSX < 0 || minSX > W) return;

    ctx.save();
    if (zBuffer && numRays > 0) {
      const startCol = Math.max(0, Math.floor((minSX - 2) / stripW));
      const endCol = Math.min(numRays - 1, Math.ceil((maxSX + 2) / stripW));
      const totalCols = Math.max(1, endCol - startCol + 1);
      const visSpans = [];
      let visibleCols = 0, spanStart = -1;
      const occDist = Math.max(0.2, perpDist - R * 0.55);
      for (let col = startCol; col <= endCol; col++) {
        if (occDist < zBuffer[col]) {
          visibleCols++;
          if (spanStart === -1) spanStart = col;
        } else if (spanStart !== -1) {
          visSpans.push([spanStart, col - spanStart]);
          spanStart = -1;
        }
      }
      if (spanStart !== -1) visSpans.push([spanStart, endCol - spanStart + 1]);
      if (visibleCols === 0) { ctx.restore(); return; }
      if (visibleCols < totalCols) {
        ctx.beginPath();
        for (const [sc, len] of visSpans) ctx.rect(sc * stripW, 0, len * stripW, H);
        ctx.clip();
      }
    }

    polys.sort((a, b) => b.z - a.z);
    for (const pl of polys) {
      ctx.fillStyle = pl.fill;
      ctx.beginPath();
      ctx.moveTo(pl.pts[0].x, pl.pts[0].y);
      for (let k = 1; k < pl.pts.length; k++) ctx.lineTo(pl.pts[k].x, pl.pts[k].y);
      ctx.closePath();
      ctx.fill();
      if (!mt.backdrop && perpDist < 26) {
        ctx.strokeStyle = 'rgba(18, 24, 32, 0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // REALISTIC 3D GUARD WATCHTOWER RENDERER (STILTS, CABIN, ROOF, SNIPER & SPOTLIGHT!)
  // =========================================================================
  function render3DWatchtower(sp, perpDist, W, H, horizon, projPlaneDist, zBuffer, stripW, numRays, dayF) {
    const p = state.player;
    const wt = sp.watchtower3d;
    const cosP = Math.cos(p.angle), sinP = Math.sin(p.angle);
    const yaw = wt.spotAngle !== undefined ? wt.spotAngle : (wt.baseAngle || Math.PI / 2);
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const eyeH = 0.504 + (p.elev || 0) - state.waterSink * 0.22;

    const distDim = clamp(1 - perpDist / lerp(22.0, 40.0, dayF), 0.24, 1.0);
    const litMult = clamp(lerp(0.60, 1.12, dayF) * distDim, 0.22, 1.32);
    function shade(hex, mult) {
      if (!hex || hex[0] !== '#') return hex || '#666';
      const n = parseInt(hex.slice(1), 16);
      const r = clamp(Math.round(((n >> 16) & 255) * mult * litMult), 0, 255);
      const g = clamp(Math.round(((n >> 8) & 255) * mult * litMult), 0, 255);
      const b = clamp(Math.round((n & 255) * mult * litMult), 0, 255);
      return `rgb(${r},${g},${b})`;
    }

    function worldToScreen(wx, wy, wz) {
      const dx = wx - p.x, dy = wy - p.y;
      const cz = dx * cosP + dy * sinP;
      if (cz <= 0.12) return null;
      const cx = -dx * sinP + dy * cosP;
      return { x: W * 0.5 + (cx / cz) * projPlaneDist, y: horizon - ((wz - eyeH) / cz) * projPlaneDist, z: cz };
    }

    function localToScreen(lx, ly, lz, useSpotYaw = false) {
      const cA = useSpotYaw ? cosY : 1, sA = useSpotYaw ? sinY : 0;
      const wx = sp.x + lz * cA - lx * sA;
      const wy = sp.y + lz * sA + lx * cA;
      return worldToScreen(wx, wy, ly);
    }

    const quads = [];
    let minSX = W + 999, maxSX = -999, minSY = H + 999;

    function addTowerBox(bx, by, bz, bw, bh, bd, hex, useSpotYaw = false, opts = {}) {
      const hw = bw * 0.5, hh = bh * 0.5, hd = bd * 0.5;
      const raw = [
        [-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd],
        [-hw, -hh, hd],  [hw, -hh, hd],  [hw, hh, hd],  [-hw, hh, hd],
      ];
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const pt = localToScreen(bx + raw[i][0], by + raw[i][1], bz + raw[i][2], useSpotYaw);
        if (!pt) return;
        pts.push(pt);
        if (pt.x < minSX) minSX = pt.x;
        if (pt.x > maxSX) maxSX = pt.x;
        if (pt.y < minSY) minSY = pt.y;
      }
      const faces = [
        { idx: [3, 2, 6, 7], shade: 1.20, col: opts.top },
        { idx: [4, 7, 6, 5], shade: 1.02 },
        { idx: [0, 3, 7, 4], shade: 0.86 },
        { idx: [1, 5, 6, 2], shade: 0.78 },
        { idx: [0, 1, 2, 3], shade: 0.70 },
        { idx: [0, 4, 5, 1], shade: 0.52 },
      ];
      for (const f of faces) {
        const p0 = pts[f.idx[0]], p1 = pts[f.idx[1]], p2 = pts[f.idx[2]], p3 = pts[f.idx[3]];
        const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
        if (cross >= 0) continue;
        quads.push({
          pts: [p0, p1, p2, p3],
          z: (p0.z + p1.z + p2.z + p3.z) * 0.25,
          fill: shade(f.col || hex, f.col ? 1.0 : f.shade),
          stroke: perpDist < 16 ? 'rgba(10, 14, 20, 0.78)' : null,
        });
      }
    }

    const wood = wt.tropical ? '#6e5134' : '#4f3b28';
    const steel = '#313a46';
    const concrete = '#58626e';
    const roofCol = wt.tropical ? '#4b5944' : '#2f3842';

    // 1. Concrete Footings + 4 Tall Support Stilts (y = 0 .. 1.18)
    for (const sx of [-0.36, 0.36]) {
      for (const sz of [-0.36, 0.36]) {
        addTowerBox(sx, 0.05, sz, 0.16, 0.10, 0.16, concrete);
        addTowerBox(sx * 0.94, 0.62, sz * 0.94, 0.09, 1.12, 0.09, wood);
      }
    }
    // 2. Horizontal Cross-Bracing Struts & Access Ladder Rungs
    for (const cy of [0.46, 0.88]) {
      addTowerBox(0, cy, -0.34, 0.72, 0.055, 0.055, wood);
      addTowerBox(0, cy, 0.34, 0.72, 0.055, 0.055, wood);
      addTowerBox(-0.34, cy, 0, 0.055, 0.055, 0.72, wood);
      addTowerBox(0.34, cy, 0, 0.055, 0.055, 0.72, wood);
    }
    // 3. Elevated Guard Platform Deck + Sandbagged Armored Parapet Skirt!
    addTowerBox(0, 1.20, 0, 0.98, 0.09, 0.98, wood, false, { top: '#785a3d' });
    addTowerBox(0, 1.40, 0.44, 0.94, 0.32, 0.09, '#5e5645');
    addTowerBox(0, 1.40, -0.44, 0.94, 0.32, 0.09, '#5e5645');
    addTowerBox(-0.44, 1.40, 0, 0.09, 0.32, 0.84, '#5e5645');
    addTowerBox(0.44, 1.40, 0, 0.09, 0.32, 0.84, '#5e5645');
    // 4. 4 Corner Cabin Posts + Overhanging Two-Tier Sloped Metal Roof!
    for (const sx of [-0.41, 0.41]) {
      for (const sz of [-0.41, 0.41]) {
        addTowerBox(sx, 1.74, sz, 0.075, 0.40, 0.075, steel);
      }
    }
    addTowerBox(0, 1.98, 0, 1.18, 0.08, 1.18, roofCol, false, { top: '#596778' });
    addTowerBox(0, 2.08, 0, 0.76, 0.12, 0.76, roofCol, false, { top: '#68788a' });

    // 5. Perched 3D Watchtower Sniper + Rotating Searchlight Housing!
    // Searchlight drum stays mounted on the parapet (unlit once sniper is killed)
    addTowerBox(-0.18, 1.62, 0.42, 0.18, 0.18, 0.18, wt.dead ? '#151a20' : '#1f2630', true);
    if (!wt.dead) {
      const flash = wt.hitFlash > 0;
      addTowerBox(0, 1.56, 0, 0.24, 0.24, 0.15, flash ? '#ff8c95' : '#3b4f39', true); // Torso
      addTowerBox(0, 1.76, 0, 0.16, 0.16, 0.16, flash ? '#ffffff' : '#e0b390', true); // Head
      addTowerBox(0, 1.86, 0, 0.19, 0.07, 0.19, flash ? '#ff6b78' : '#2b3829', true); // Peaked cap
      addTowerBox(0.10, 1.62, 0.28, 0.05, 0.06, 0.48, '#1e242c', true); // Sniper rifle
    }

    if (quads.length === 0 || maxSX < 0 || minSX > W) return null;

    // Z-Buffer column occlusion clip
    const startCol = Math.max(0, Math.floor((minSX - 4) / stripW));
    const endCol = Math.min(numRays - 1, Math.ceil((maxSX + 4) / stripW));
    const totalCols = Math.max(1, endCol - startCol + 1);
    const visSpans = [];
    let visibleCols = 0, spanStart = -1;
    const occDist = Math.max(0.12, perpDist - 0.35);
    for (let col = startCol; col <= endCol; col++) {
      if (occDist < zBuffer[col]) {
        visibleCols++;
        if (spanStart === -1) spanStart = col;
      } else if (spanStart !== -1) {
        visSpans.push([spanStart, col - spanStart]);
        spanStart = -1;
      }
    }
    if (spanStart !== -1) visSpans.push([spanStart, endCol - spanStart + 1]);
    if (visibleCols === 0) return null;

    ctx.save();
    if (visibleCols < totalCols) {
      ctx.beginPath();
      for (const [sc, len] of visSpans) ctx.rect(sc * stripW, 0, len * stripW, H);
      ctx.clip();
    }

    // Ground shadow
    const basePt = localToScreen(0, 0.01, 0);
    if (basePt) {
      const shW = clamp((projPlaneDist / perpDist) * 0.56, 8, 160);
      ctx.fillStyle = `rgba(0,0,0,${(0.38 * distDim).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(basePt.x, basePt.y, shW, shW * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    }

    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      ctx.fillStyle = q.fill;
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fill();
      if (q.stroke) {
        ctx.strokeStyle = q.stroke; ctx.lineWidth = 1.25; ctx.lineJoin = 'round'; ctx.stroke();
      }
    }

    // LIVE VOLUMETRIC 3D SEARCHLIGHT CONE & GLOWING LAMP!
    if (!wt.dead) {
      const lampPt = localToScreen(-0.18, 1.62, 0.52, true);
      const beamLen = wt.locked ? Math.min(8.5, dist(wt.x, wt.y, p.x, p.y)) : 6.2;
      const gPtL = worldToScreen(wt.x + Math.cos(yaw - 0.24) * beamLen, wt.y + Math.sin(yaw - 0.24) * beamLen, 0.04);
      const gPtR = worldToScreen(wt.x + Math.cos(yaw + 0.24) * beamLen, wt.y + Math.sin(yaw + 0.24) * beamLen, 0.04);
      if (lampPt && gPtL && gPtR) {
        const bAlpha = wt.locked ? 0.36 : lerp(0.28, 0.09, dayF);
        const coneGrad = ctx.createLinearGradient(lampPt.x, lampPt.y, (gPtL.x + gPtR.x) * 0.5, (gPtL.y + gPtR.y) * 0.5);
        coneGrad.addColorStop(0, wt.locked ? `rgba(255, 75, 85, ${(bAlpha * 1.4).toFixed(2)})` : `rgba(255, 246, 195, ${(bAlpha * 1.35).toFixed(2)})`);
        coneGrad.addColorStop(1, 'rgba(255, 240, 175, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(lampPt.x, lampPt.y);
        ctx.lineTo(gPtL.x, gPtL.y);
        ctx.lineTo(gPtR.x, gPtR.y);
        ctx.closePath();
        ctx.fill();
      }
      if (lampPt) {
        const lr = clamp((projPlaneDist / lampPt.z) * 0.16, 4, 34);
        const lg = ctx.createRadialGradient(lampPt.x, lampPt.y, 1, lampPt.x, lampPt.y, lr * 2.2);
        lg.addColorStop(0, wt.locked ? 'rgba(255, 160, 165, 1)' : 'rgba(255, 255, 235, 1)');
        lg.addColorStop(0.45, wt.locked ? 'rgba(255, 45, 65, 0.7)' : 'rgba(255, 225, 130, 0.65)');
        lg.addColorStop(1, 'rgba(255, 220, 120, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lampPt.x, lampPt.y, lr * 2.2, 0, Math.PI * 2); ctx.fill();
      }
      if (wt.muzzleTimer > 0) {
        const mPt = localToScreen(0.10, 1.62, 0.56, true);
        if (mPt) drawFlash(mPt.x, mPt.y, clamp((projPlaneDist / mPt.z) * 0.28, 12, 65), 'orange');
      }
    }

    ctx.restore();
    return { visibleCols, screenX: (minSX + maxSX) * 0.5, topY: minSY, width: Math.max(24, maxSX - minSX) };
  }

  // =========================================================================
  // TRUE 3D ARTICULATED CHARACTER, GUARD, NPC, DOG & RAGDOLL RENDERER
  // Renders every person/dog/ragdoll as a full 3D box-mesh occluded by zBuffer!
  // =========================================================================
  function render3DCharacter(sp, perpDist, W, H, horizon, projPlaneDist, zBuffer, stripW, numRays, dayF) {
    const p = state.player;
    const c = sp.char3d;
    const S = c.scale || 1.0;
    const cosP = Math.cos(p.angle), sinP = Math.sin(p.angle);
    const yaw = c.yaw || 0;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const eyeH = 0.504 + (p.elev || 0) - state.waterSink * 0.22;

    // World-space lighting (day/night + flashlight beam + muzzle glow + hit flash)
    const dxC = sp.x - p.x, dyC = sp.y - p.y;
    const camXC = -dxC * sinP + dyC * cosP;
    const centerF = clamp(1 - Math.abs(camXC / Math.max(0.2, perpDist)) * 1.35, 0, 1);
    const flashBoost = (p.flashlight && dayF < 0.75) ? centerF * centerF * Math.max(0, 1 - perpDist / 11.5) * 0.48 : 0;
    const muzzleBoost = state.muzzleFlash > 0 ? Math.max(0, 1 - perpDist / 9.5) * 0.36 : 0;
    const distDim = clamp(1 - perpDist / lerp(18.5, 36.0, dayF), 0.24, 1.0);
    const litMult = clamp((lerp(0.62, 1.10, dayF) + flashBoost + muzzleBoost) * distDim, 0.22, 1.35);

    function shadeCol(hex, faceMult) {
      if (c.hitFlash) return faceMult > 1.0 ? '#ffffff' : '#ff9ca6';
      if (!hex || hex[0] !== '#') return hex || '#888888';
      const n = parseInt(hex.slice(1), 16);
      const r = clamp(Math.round(((n >> 16) & 255) * faceMult * litMult), 0, 255);
      const g = clamp(Math.round(((n >> 8) & 255) * faceMult * litMult), 0, 255);
      const b = clamp(Math.round((n & 255) * faceMult * litMult), 0, 255);
      return `rgb(${r},${g},${b})`;
    }

    // Transform character-local (lx=right, ly=up, lz=fwd) -> camera 3D -> 2D screen
    function localToScreen(lx, ly, lz) {
      const slx = lx * S, sly = ly * S, slz = lz * S;
      const wx = sp.x + slz * cosY - slx * sinY;
      const wy = sp.y + slz * sinY + slx * cosY;
      const dx = wx - p.x, dy = wy - p.y;
      const cz = dx * cosP + dy * sinP;
      if (cz <= 0.08) return null;
      const cx = -dx * sinP + dy * cosP;
      const cy = sly - eyeH;
      return {
        x: W * 0.5 + (cx / cz) * projPlaneDist,
        y: horizon - (cy / cz) * projPlaneDist,
        z: cz,
      };
    }

    const quads = [];
    let minSX = W + 999, maxSX = -999, minSY = H + 999;

    // Optional body-level tumble rotation (used for 3D physics ragdolls!)
    const rg = c.isRagdoll ? c.ragdoll : null;
    const rgTilt = rg ? rg.bodyRot : 0;
    const cosT = Math.cos(rgTilt), sinT = Math.sin(rgTilt);
    const rgPivotY = rg ? (rg.isDog ? 0.22 : 0.36) : 0;
    const rgLiftY = rg ? (rg.z * 0.55) : 0;

    function applyRagdoll(x, y, z) {
      if (!rg) return [x, y, z];
      const ry = y - rgPivotY;
      // Pure 3D tumble around X axis (preserves box volume & normals!)
      const ny = ry * cosT + z * sinT;
      const nz = -ry * sinT + z * cosT;
      return [x, Math.max(0.03, ny + rgPivotY * Math.abs(cosT) + 0.08 + rgLiftY), nz];
    }

    // Add a 3D box anchored at pivot (px,py,pz) with local offset (ox,oy,oz), size (bw,bh,bd), and joint rotations (rx,ry,rz)
    function addPart(px, py, pz, ox, oy, oz, bw, bh, bd, hex, rx = 0, ry = 0, rz = 0, opts = {}) {
      const hw = bw * 0.5, hh = bh * 0.5, hd = bd * 0.5;
      const crx = Math.cos(rx), srx = Math.sin(rx);
      const cry = Math.cos(ry), sry = Math.sin(ry);
      const crz = Math.cos(rz), srz = Math.sin(rz);
      const rawVerts = [
        [-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd],
        [-hw, -hh, hd],  [hw, -hh, hd],  [hw, hh, hd],  [-hw, hh, hd],
      ];

      const pts = [];
      for (let i = 0; i < 8; i++) {
        let vx = rawVerts[i][0] + ox;
        let vy = rawVerts[i][1] + oy;
        let vz = rawVerts[i][2] + oz;
        // Joint rotation Z -> X -> Y
        if (rz) { const tx = vx * crz - vy * srz, ty = vx * srz + vy * crz; vx = tx; vy = ty; }
        if (rx) { const ty = vy * crx + vz * srx, tz = -vy * srx + vz * crx; vy = ty; vz = tz; }
        if (ry) { const tx = vx * cry + vz * sry, tz = -vx * sry + vz * cry; vx = tx; vz = tz; }
        const [fx, fy, fz] = applyRagdoll(px + vx, py + vy, pz + vz);
        const pt = localToScreen(fx, fy, fz);
        if (!pt) return;
        pts.push(pt);
        if (pt.x < minSX) minSX = pt.x;
        if (pt.x > maxSX) maxSX = pt.x;
        if (pt.y < minSY) minSY = pt.y;
      }

      const faces = [
        { idx: [3, 2, 6, 7], shade: 1.18, col: opts.top },   // Top
        { idx: [4, 7, 6, 5], shade: 1.04, col: opts.front }, // Front (+lz)
        { idx: [0, 3, 7, 4], shade: 0.86, col: opts.side },  // Left (-lx)
        { idx: [1, 5, 6, 2], shade: 0.80, col: opts.side },  // Right (+lx)
        { idx: [0, 1, 2, 3], shade: 0.72, col: opts.back },  // Back (-lz)
        { idx: [0, 4, 5, 1], shade: 0.54 },                  // Bottom
      ];
      for (const f of faces) {
        const p0 = pts[f.idx[0]], p1 = pts[f.idx[1]], p2 = pts[f.idx[2]], p3 = pts[f.idx[3]];
        const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
        if (cross >= 0) continue;
        quads.push({
          pts: [p0, p1, p2, p3],
          z: (p0.z + p1.z + p2.z + p3.z) * 0.25 + (opts.zBias || 0),
          fill: shadeCol(f.col || hex, f.col ? 1.0 : f.shade),
          stroke: perpDist < 11.5 ? 'rgba(10, 14, 20, 0.75)' : null,
        });
      }
    }

    let muzzlePt = null;
    let faceFrontPts = null;

    if (c.isDog) {
      // =====================================================================
      // FULL 3D ARTICULATED PATROL HOUND (4 LEGS + SNOUT + EARS + TAIL!)
      // =====================================================================
      const stride = rg ? rg.legL * 0.5 : (c.isMoving ? Math.sin((c.walkPhase || 0) * 1.4) * 0.65 : 0);
      const bob = rg ? 0 : (c.isMoving ? Math.abs(Math.sin((c.walkPhase || 0) * 1.4)) * 0.02 : 0);
      // 4 Articulated Legs
      addPart(-0.08, 0.23 + bob, 0.16, 0, -0.115, 0, 0.055, 0.23, 0.06, c.coat, stride);
      addPart(0.08, 0.23 + bob, 0.16, 0, -0.115, 0, 0.055, 0.23, 0.06, c.coat, -stride);
      addPart(-0.08, 0.23 + bob, -0.16, 0, -0.115, 0, 0.055, 0.23, 0.06, c.hat, -stride);
      addPart(0.08, 0.23 + bob, -0.16, 0, -0.115, 0, 0.055, 0.23, 0.06, c.hat, stride);
      // Body + Dark Saddle + Red Collar
      addPart(0, 0.29 + bob, 0, 0, 0, 0, 0.20, 0.17, 0.44, c.coat);
      addPart(0, 0.34 + bob, -0.02, 0, 0, 0, 0.21, 0.08, 0.26, c.hat);
      addPart(0, 0.31 + bob, 0.22, 0, 0, 0, 0.17, 0.14, 0.055, c.accent || '#d63638');
      // Head, Snout & Pointed Ears
      addPart(0, 0.39 + bob, 0.28, 0, 0, 0, 0.16, 0.15, 0.16, c.coat);
      addPart(0, 0.36 + bob, 0.39, 0, 0, 0, 0.09, 0.08, 0.12, c.hat);
      addPart(-0.055, 0.49 + bob, 0.27, 0, 0, 0, 0.04, 0.08, 0.04, c.hat);
      addPart(0.055, 0.49 + bob, 0.27, 0, 0, 0, 0.04, 0.08, 0.04, c.hat);
      // Wagging Tail
      const wag = rg ? 0 : Math.sin(state.time * 10 + sp.x) * 0.4;
      addPart(0, 0.34 + bob, -0.22, 0, 0.08, -0.08, 0.045, 0.16, 0.045, c.hat, -0.5, 0, wag);
    } else {
      // =====================================================================
      // FULL 3D ARTICULATED HUMAN CHARACTER (RIVALS / BLOCKY 3D PROPORTIONS)
      // =====================================================================
      const stride = rg ? 0 : (c.isMoving ? Math.sin(c.walkPhase || 0) * 0.62 : 0);
      const bob = rg ? 0 : (c.isMoving ? Math.abs(Math.sin(c.walkPhase || 0)) * 0.024 : Math.sin(state.time * 2.1 + sp.x * 3) * 0.005);

      const legLRot = rg ? rg.legL * 0.55 : stride;
      const legRRot = rg ? rg.legR * 0.55 : -stride;
      let armLRotX = rg ? rg.armL * 0.65 : -stride * 0.72;
      let armRRotX = rg ? rg.armR * 0.65 : stride * 0.72;
      let armLRotY = 0, armRRotY = 0;

      const hasGun = !rg && c.carryWeapon !== null && c.carryWeapon !== undefined && c.carryWeapon !== 0;
      if (c.isBound) {
        armLRotX = 0.78; armRRotX = 0.78; armLRotY = 0.38; armRRotY = -0.38;
      } else if (hasGun && c.aiming) {
        armRRotX = 1.48; armLRotX = 1.38; armLRotY = 0.38; armRRotY = -0.08;
      } else if (hasGun) {
        armRRotX = 0.66; armLRotX = 0.78; armLRotY = 0.46; armRRotY = -0.18;
      }

      // 1. Left & Right Legs + Dark Combat Boots (pivot at hip y = 0.36)
      addPart(-0.072, 0.36 + bob, 0, 0, -0.14, 0, 0.115, 0.28, 0.125, c.pants, legLRot);
      addPart(-0.072, 0.36 + bob, 0, 0, -0.32, 0.015, 0.122, 0.09, 0.155, '#151920', legLRot);
      addPart(0.072, 0.36 + bob, 0, 0, -0.14, 0, 0.115, 0.28, 0.125, c.pants, legRRot);
      addPart(0.072, 0.36 + bob, 0, 0, -0.32, 0.015, 0.122, 0.09, 0.155, '#151920', legRRot);

      // 2. Torso + Belt + Tactical Chest Accent/Collar
      addPart(0, 0.52 + bob, 0, 0, 0, 0, 0.27, 0.31, 0.16, c.coat);
      addPart(0, 0.40 + bob, 0, 0, 0, 0, 0.28, 0.045, 0.17, '#181c22');
      if (c.accent) {
        // Badge / Cross / Strap detail on chest front
        addPart(0, 0.58 + bob, 0.085, 0, 0, 0, 0.085, 0.075, 0.02, c.accent);
      }

      // 3. Left & Right Arms + Skin Hands (pivot at shoulder y = 0.64)
      addPart(-0.185, 0.64 + bob, 0, 0, -0.11, 0, 0.095, 0.23, 0.10, c.coat, armLRotX, armLRotY);
      addPart(-0.185, 0.64 + bob, 0, 0, -0.25, 0, 0.085, 0.07, 0.09, c.skin, armLRotX, armLRotY);
      addPart(0.185, 0.64 + bob, 0, 0, -0.11, 0, 0.095, 0.23, 0.10, c.coat, armRRotX, armRRotY);
      addPart(0.185, 0.64 + bob, 0, 0, -0.25, 0, 0.085, 0.07, 0.09, c.skin, armRRotX, armRRotY);
      if (c.isBound) {
        addPart(0, 0.50 + bob, 0.18, 0, 0, 0, 0.18, 0.04, 0.05, '#d4b47c');
      }

      // 4. 3D Head + Role-Specific 3D Headgear!
      const hRot = rg ? rg.headRot * 0.5 : 0;
      addPart(0, 0.76 + bob, 0, 0, 0, 0, 0.175, 0.175, 0.175, c.skin, 0, 0, hRot);
      const hs = c.hatStyle || 'cap';
      if (hs === 'peaked') {
        addPart(0, 0.86 + bob, 0, 0, 0, 0, 0.20, 0.075, 0.20, c.hat, 0, 0, hRot);
        addPart(0, 0.83 + bob, 0.10, 0, 0, 0, 0.19, 0.025, 0.09, '#15191f', 0, 0, hRot);
        addPart(0, 0.865 + bob, 0.105, 0, 0, 0, 0.045, 0.035, 0.02, c.accent || '#e63946', 0, 0, hRot);
      } else if (hs === 'visor') {
        addPart(0, 0.84 + bob, 0, 0, 0, 0, 0.215, 0.13, 0.215, c.hat, 0, 0, hRot);
        addPart(0, 0.78 + bob, 0.105, 0, 0, 0, 0.17, 0.065, 0.03, '#4c8bc2', 0, 0, hRot);
      } else if (hs === 'hood') {
        addPart(0, 0.81 + bob, -0.02, 0, 0, 0, 0.22, 0.18, 0.20, c.hat, 0, 0, hRot);
      } else if (hs === 'hardhat') {
        addPart(0, 0.86 + bob, 0, 0, 0, 0, 0.21, 0.08, 0.22, c.hat, 0, 0, hRot);
        addPart(0, 0.83 + bob, 0.04, 0, 0, 0, 0.23, 0.025, 0.24, c.hat, 0, 0, hRot);
      } else if (hs === 'straw') {
        addPart(0, 0.85 + bob, 0, 0, 0, 0, 0.34, 0.03, 0.34, c.hat, 0, 0, hRot);
        addPart(0, 0.89 + bob, 0, 0, 0, 0, 0.18, 0.065, 0.18, c.hat, 0, 0, hRot);
      } else if (hs === 'fedora') {
        addPart(0, 0.84 + bob, 0, 0, 0, 0, 0.28, 0.025, 0.28, c.hat, 0, 0, hRot);
        addPart(0, 0.89 + bob, 0, 0, 0, 0, 0.18, 0.075, 0.19, c.hat, 0, 0, hRot);
      } else if (hs === 'helmet') {
        addPart(0, 0.84 + bob, 0, 0, 0, 0, 0.205, 0.11, 0.205, c.hat, 0, 0, hRot);
      } else if (hs === 'beret') {
        addPart(0.02, 0.86 + bob, 0, 0, 0, 0, 0.21, 0.055, 0.20, c.hat, 0, 0, -0.22 + hRot);
      } else {
        addPart(0, 0.85 + bob, 0, 0, 0, 0, 0.19, 0.065, 0.19, c.hat, 0, 0, hRot);
      }

      // Compute 3D eyes on front of face (only if facing player!)
      if (!rg && hs !== 'visor') {
        const toCamX = p.x - sp.x, toCamY = p.y - sp.y;
        if (toCamX * cosY + toCamY * sinY > perpDist * 0.22) {
          const eL = localToScreen(-0.042, 0.77 + bob, 0.095);
          const eR = localToScreen(0.042, 0.77 + bob, 0.095);
          if (eL && eR) faceFrontPts = { eL, eR, redGlow: c.aiming && c.hatStyle === 'hood' };
        }
      }

      // 5. Held 3D Weapon in Hands (Unique Shape per Weapon Type!)
      if (hasGun) {
        const wid = c.carryWeapon;
        const gY = (c.aiming ? 0.61 : 0.49) + bob;
        const gZ = c.aiming ? 0.28 : 0.20;
        const gPitch = c.aiming ? 0 : -0.32;
        const gX = c.aiming ? 0.12 : 0.06;
        let tipZ = 0.28;

        if (wid === 1 || wid === 2 || wid === 3) {
          // Pistols (Makarov / Silenced / Deagle)
          const pCol = wid === 3 ? '#d8e2ec' : '#303a47';
          addPart(gX, gY, gZ, 0, 0, 0.06, 0.05, 0.065, 0.18, pCol, gPitch);
          if (wid === 2) { addPart(gX, gY, gZ, 0, 0.01, 0.22, 0.036, 0.036, 0.18, '#1b222b', gPitch); tipZ = 0.34; }
          else tipZ = 0.18;
        } else if (wid === 4) {
          // PPSh-41 (Wood Stock + Drum Mag + Perforated Barrel Shroud)
          addPart(gX, gY, gZ, 0, -0.01, -0.06, 0.055, 0.075, 0.22, '#8f552b', gPitch);
          addPart(gX, gY, gZ, 0, 0.01, 0.18, 0.05, 0.055, 0.28, '#36414f', gPitch);
          addPart(gX, gY, gZ, 0, -0.07, 0.11, 0.13, 0.12, 0.06, '#1f252e', gPitch);
          tipZ = 0.34;
        } else if (wid === 5) {
          // Micro Uzi (Compact Box + Stick Mag)
          addPart(gX, gY, gZ, 0, 0.01, 0.07, 0.065, 0.08, 0.22, '#2d3642', gPitch);
          addPart(gX, gY, gZ, 0, -0.10, 0.06, 0.035, 0.16, 0.05, '#191f26', gPitch);
          tipZ = 0.22;
        } else if (wid === 7) {
          // Combat Shotgun (Twin Tube + Wood Pump)
          addPart(gX, gY, gZ, 0, 0.01, 0.12, 0.052, 0.065, 0.44, '#36404d', gPitch);
          addPart(gX, gY, gZ, 0, -0.025, 0.20, 0.064, 0.05, 0.16, '#965629', gPitch);
          tipZ = 0.38;
        } else if (wid === 8) {
          // RPK LMG (Heavy Long Barrel + Olive Box Mag + Bipod)
          addPart(gX, gY, gZ, 0, 0, 0.12, 0.068, 0.085, 0.50, '#a86428', gPitch);
          addPart(gX, gY, gZ, 0, -0.08, 0.12, 0.12, 0.12, 0.11, '#2d4534', gPitch);
          tipZ = 0.42;
        } else if (wid === 9) {
          // SVD Sniper (Long Barrel + Mounted Scope)
          addPart(gX, gY, gZ, 0, 0, 0.16, 0.05, 0.07, 0.58, '#465944', gPitch);
          addPart(gX, gY, gZ, 0, 0.07, 0.10, 0.042, 0.042, 0.20, '#1b222c', gPitch);
          tipZ = 0.48;
        } else if (wid === 10) {
          // Tactical Crossbow (Wide Recurve Bow Limbs!)
          addPart(gX, gY, gZ, 0, 0, 0.12, 0.06, 0.06, 0.34, '#384657', gPitch);
          addPart(gX, gY, gZ, 0, 0.01, 0.24, 0.36, 0.035, 0.045, '#1f2833', gPitch);
          tipZ = 0.30;
        } else {
          // AK-47 (Wood Stock/Handguard + Steel Receiver + Curved Mag)
          addPart(gX, gY, gZ, 0, 0, -0.06, 0.055, 0.075, 0.18, '#b56c2b', gPitch);
          addPart(gX, gY, gZ, 0, 0.01, 0.12, 0.055, 0.07, 0.24, '#272f3b', gPitch);
          addPart(gX, gY, gZ, 0, 0.005, 0.28, 0.048, 0.05, 0.18, '#b56c2b', gPitch);
          addPart(gX, gY, gZ, 0, -0.075, 0.15, 0.042, 0.12, 0.065, '#1f252e', gPitch - 0.25);
          tipZ = 0.40;
        }

        if (c.firing) {
          muzzlePt = localToScreen(gX, gY + Math.sin(gPitch) * tipZ, gZ + Math.cos(gPitch) * tipZ);
        }
      } else if (c.isSnitch && !rg) {
        addPart(0.18, 0.56 + bob, 0.16, 0, 0, 0, 0.045, 0.04, 0.07, '#ffd166');
      }
    }

    if (quads.length === 0 || maxSX < 0 || minSX > W) return null;

    // Z-BUFFER COLUMN OCCLUSION CHECK (Clean wall & doorway clipping!)
    const startCol = Math.max(0, Math.floor((minSX - 3) / stripW));
    const endCol = Math.min(numRays - 1, Math.ceil((maxSX + 3) / stripW));
    const totalCols = Math.max(1, endCol - startCol + 1);
    const visSpans = [];
    let visibleCols = 0;
    let spanStart = -1;
    const occDist = Math.max(0.12, perpDist - 0.10);

    for (let col = startCol; col <= endCol; col++) {
      if (occDist < zBuffer[col]) {
        visibleCols++;
        if (spanStart === -1) spanStart = col;
      } else if (spanStart !== -1) {
        visSpans.push([spanStart, col - spanStart]);
        spanStart = -1;
      }
    }
    if (spanStart !== -1) visSpans.push([spanStart, endCol - spanStart + 1]);
    if (visibleCols === 0) return null;

    const clipped = visibleCols < totalCols;
    ctx.save();
    if (clipped) {
      ctx.beginPath();
      for (const [sc, len] of visSpans) ctx.rect(sc * stripW, 0, len * stripW, H);
      ctx.clip();
    }

    // Soft 3D Ground Shadow right under feet
    const footPt = localToScreen(0, 0.01, 0);
    if (footPt) {
      const shW = clamp((projPlaneDist / perpDist) * 0.24 * S, 4, 85);
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.34 * distDim).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(footPt.x, footPt.y, shW, shW * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sort and paint all 3D character faces far-to-near!
    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      ctx.fillStyle = q.fill;
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fill();
      if (q.stroke) {
        ctx.strokeStyle = q.stroke;
        ctx.lineWidth = perpDist < 4.5 ? 1.3 : 0.85;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }

    // Crisp 3D Eyes on front of face when facing you
    if (faceFrontPts && perpDist < 12) {
      const er = clamp((projPlaneDist / perpDist) * 0.017 * S, 1.2, 5.5);
      ctx.fillStyle = faceFrontPts.redGlow ? '#ff2a3c' : '#141920';
      ctx.beginPath(); ctx.arc(faceFrontPts.eL.x, faceFrontPts.eL.y, er, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(faceFrontPts.eR.x, faceFrontPts.eR.y, er, 0, Math.PI * 2); ctx.fill();
    }

    // 3D Muzzle Flash at enemy/ally barrel tip when firing!
    if (muzzlePt) {
      const mRad = clamp((projPlaneDist / perpDist) * 0.22, 10, 56);
      drawFlash(muzzlePt.x, muzzlePt.y, mRad, c.carryWeapon === 2 ? 'blue' : 'orange');
    }

    ctx.restore();
    return {
      visibleCols,
      screenX: (minSX + maxSX) * 0.5,
      topY: minSY,
      width: Math.max(18, maxSX - minSX),
    };
  }

  // =========================================================================
  // 4x PSO-1 SNIPER SCOPE OVERLAY (SVD SNIPER — SLOT 9 ADS)
  // =========================================================================
  function renderPSO1Scope(W, H, ads) {
    const cx = W * 0.5, cy = H * 0.5;
    const rad = Math.min(W, H) * 0.43;
    const alpha = clamp((ads - 0.55) / 0.35, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;

    // Subtle green Soviet optical glass tint inside scope lens
    const lens = ctx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
    lens.addColorStop(0, 'rgba(130, 220, 170, 0.04)');
    lens.addColorStop(0.82, 'rgba(20, 45, 32, 0.14)');
    lens.addColorStop(1, 'rgba(0, 0, 0, 0.78)');
    ctx.fillStyle = lens;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();

    // Solid black mask outside the scope tube
    ctx.fillStyle = '#05070a';
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(cx, cy, rad, 0, Math.PI * 2, true);
    ctx.fill();

    // Heavy rubber eyecup rim
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(cx, cy, rad + 4, 0, Math.PI * 2); ctx.stroke();

    // Fine PSO-1 reticle lines
    ctx.strokeStyle = 'rgba(16, 22, 18, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    // Left & right horizontal windage bars
    ctx.moveTo(cx - rad, cy); ctx.lineTo(cx - 26, cy);
    ctx.moveTo(cx + 26, cy); ctx.lineTo(cx + rad, cy);
    // Lower vertical stadia post
    ctx.moveTo(cx, cy + 32); ctx.lineTo(cx, cy + rad);
    ctx.stroke();

    // Windage tick marks
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= 5; i++) {
      const tx = i * 18;
      const th = i % 2 === 0 ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(cx - tx, cy - th); ctx.lineTo(cx - tx, cy + th);
      ctx.moveTo(cx + tx, cy - th); ctx.lineTo(cx + tx, cy + th);
      ctx.stroke();
    }

    // Illuminated red PSO-1 main aiming chevron + drop chevrons
    ctx.strokeStyle = '#ff3b3b';
    ctx.lineWidth = 2.2;
    ctx.shadowColor = '#ff3b3b';
    ctx.shadowBlur = 8;
    for (let k = 0; k < 3; k++) {
      const dy = k * 20;
      const sz = k === 0 ? 9 : 6;
      ctx.beginPath();
      ctx.moveTo(cx - sz, cy + dy + sz);
      ctx.lineTo(cx, cy + dy);
      ctx.lineTo(cx + sz, cy + dy + sz);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Stadiametric rangefinder arc (bottom-left quadrant of PSO-1)
    ctx.strokeStyle = 'rgba(20, 26, 22, 0.78)';
    ctx.lineWidth = 1.3;
    const rx0 = cx - rad * 0.52, ry0 = cy + rad * 0.34;
    ctx.beginPath();
    ctx.moveTo(rx0, ry0); ctx.lineTo(rx0 + 72, ry0);
    ctx.moveTo(rx0, ry0 - 38);
    ctx.quadraticCurveTo(rx0 + 22, ry0 - 14, rx0 + 72, ry0 - 8);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 85, 85, 0.85)';
    ctx.font = '700 11px Consolas, monospace';
    ctx.fillText('PSO-1  4x24', cx - rad * 0.42, cy - rad * 0.74);
    ctx.restore();
  }

  // =========================================================================
  // TRUE 3D PERSPECTIVE WEAPON HOLDING ENGINE (12 COMPLETELY UNIQUE 3D MODELS)
  // Projects real 3D meshes + unique weapon-authentic sights + blocky left arm!
  // =========================================================================
  function renderWeaponViewmodel(W, H) {
    const p = state.player;
    const wi = p.weaponIdx;
    const ads = state.adsBlend;
    const spr = state.sprintBlend;
    const dayF = getDayFactor();
    const isDay = dayF > 0.35;

    // -----------------------------------------------------------------------
    // HOLSTERED (EMPTY HANDS) + 5s TACKLE WARNING & DIALOGUE OVERLAY
    // -----------------------------------------------------------------------
    function drawWeaponOverlays() {
      const cx0 = W * 0.5, cy0 = H * 0.5;
      // 5-second Guard Weapon-Spotted Tackle Countdown Bar!
      if (state.weaponSpotTimer > 0.08) {
        const frac = clamp(state.weaponSpotTimer / 5.0, 0, 1);
        const rem = Math.max(0, 5.0 - state.weaponSpotTimer).toFixed(1);
        const bw = 220, bh = 9, bx = cx0 - bw * 0.5, by = cy0 - 78;
        ctx.save();
        ctx.fillStyle = 'rgba(20, 8, 12, 0.86)';
        ctx.fillRect(bx - 16, by - 24, bw + 32, 42);
        ctx.strokeStyle = frac > 0.7 ? '#ff3b4e' : '#ff9f43';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(bx - 16, by - 24, bw + 32, 42);
        ctx.fillStyle = frac > 0.7 ? '#ff6b78' : '#ffd166';
        ctx.font = '900 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`⚠ WEAPON SPOTTED! HOLSTER [Q] — TACKLE IN ${rem}s`, cx0, by - 8);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = frac > 0.7 ? '#ff3b4e' : '#ff9f43';
        ctx.fillRect(bx, by, bw * frac, bh);
        ctx.restore();
      }
      // Active NPC / Guard Conversation Dialogue Box!
      if (state.speech) {
        const sp = state.speech;
        const alpha = clamp(sp.timer * 1.5, 0, 1);
        const dw = Math.min(620, W - 60), dh = 58;
        const dx = cx0 - dw * 0.5, dy = H - 156;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(8, 14, 24, 0.88)';
        ctx.fillRect(dx, dy, dw, dh);
        ctx.strokeStyle = sp.color || '#ffd166';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(dx, dy, dw, dh);
        ctx.fillStyle = sp.color || '#ffd166';
        ctx.font = '900 11px Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`💬 ${sp.speaker}`, dx + 14, dy + 19);
        ctx.fillStyle = '#eef5ff';
        ctx.font = '600 13px Segoe UI, sans-serif';
        ctx.fillText(sp.text, dx + 14, dy + 41, dw - 28);
        ctx.restore();
      }
    }

    // Full 4x PSO-1 Sniper Scope when aiming SVD Sniper (slot 9)
    if (!p.holstered && wi === 9 && ads > 0.78) {
      renderPSO1Scope(W, H, ads);
      renderShellsAndSmoke();
      drawWeaponOverlays();
      return;
    }

    // Smooth walk bob, breathing, mouse inertia, equip raise, [R] inspect & recoil!
    const eq = state.equipAnim * state.equipAnim;
    const insp = Math.sin(state.inspectAnim * Math.PI);
    const kick = state.recoil;
    const bobScale = (1 - ads * 0.82) * state.bobAmp;
    const breathX = Math.cos(state.time * 1.3) * 0.004 * (1 - ads * 0.75);
    const breathY = Math.sin(state.time * 2.0) * 0.005 * (1 - ads * 0.75);
    const bobX = Math.cos(state.bobPhase * 0.5) * 0.016 * bobScale + state.swayX * 0.0013 * (1 - ads * 0.72) + breathX;
    const bobY = Math.abs(Math.sin(state.bobPhase * 0.5)) * 0.016 * bobScale - state.swayY * 0.0011 * (1 - ads * 0.72) + breathY;

    // =======================================================================
    // REALISTIC MULTI-STAGE 3D RELOAD CHOREOGRAPHY!
    // =======================================================================
    const sm = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    const rel = (state.reload && state.reload.weaponIdx === wi) ? state.reload : null;
    const rt = rel ? clamp(rel.timer / rel.duration, 0, 1) : 0;

    let relOx = 0, relOy = 0, relOz = 0, relYaw = 0, relPitch = 0, relRoll = 0;
    let magOffY = 0, magOffZ = 0, magRotX = 0, magVis = true;
    let rackBack = 0;       // 0..1 slide / charging handle / bolt pull-back
    let rpkCoverOpen = 0;   // 0..1 hinged LMG top feed-tray cover
    let sgShellY = -0.35, sgShellVis = false;
    let xbowStringZ = (p.mag[10] <= 0 || p.attackCd > 0.16) ? 1.24 : 0.76;
    let xbowBoltOffX = 0, xbowBoltOffY = 0, xbowBoltOffZ = 0, xbowBoltVis = (p.mag[10] > 0 && p.attackCd <= 0.16);

    if (rel) {
      if (wi === 7) {
        // COMBAT SHOTGUN: Roll upside-sideways exposing underside shell port + load 12ga red shell!
        relOx = -0.06; relOy = 0.025; relOz = -0.02;
        relYaw = 0.08; relPitch = 0.24; relRoll = -0.52;
        const pushIn = sm(rt, 0.10, 0.60);
        const bump = Math.sin(sm(rt, 0.52, 0.70) * Math.PI);
        relOy += bump * 0.032;
        relPitch += bump * 0.045;
        sgShellVis = rt >= 0.06 && rt <= 0.62;
        sgShellY = lerp(-0.34, -0.04, pushIn);
      } else if (wi === 10) {
        // TACTICAL CROSSBOW: 1) Strain back drawing taut V-bowstring, 2) Slide fresh golden bolt onto rail!
        const draw = sm(rt, 0.10, 0.52);
        const holdDraw = sm(rt, 0.0, 0.14) * (1 - sm(rt, 0.52, 0.64));
        const boltPhase = sm(rt, 0.54, 0.88);
        const settle = 1 - sm(rt, 0.90, 1.0);
        relOx = -0.04 * settle;
        relOy = (-0.04 * holdDraw + 0.015 * sm(rt, 0.54, 0.72)) * settle;
        relOz = -0.055 * draw * holdDraw;
        relPitch = (-0.16 * holdDraw + 0.10 * (1 - holdDraw)) * settle;
        relRoll = -0.20 * settle;
        xbowStringZ = lerp(1.24, 0.76, draw);
        xbowBoltVis = rt >= 0.56;
        xbowBoltOffX = lerp(-0.22, 0, boltPhase);
        xbowBoltOffY = lerp(0.14, 0, boltPhase);
        xbowBoltOffZ = lerp(-0.18, 0, boltPhase);
      } else {
        // MAGAZINE-FED FIREARMS (1..6, 8, 9): Cant -> Mag Out -> Fresh Mag In -> Slam -> Rack Bolt/Slide!
        const cant = sm(rt, 0.0, 0.13) * (1 - sm(rt, 0.89, 1.0));
        const magOut = sm(rt, 0.14, 0.34);
        const magIn = sm(rt, 0.41, 0.56);
        const magPullJolt = Math.sin(sm(rt, 0.14, 0.24) * Math.PI);
        const magSlam = Math.sin(sm(rt, 0.53, 0.64) * Math.PI);
        rackBack = sm(rt, 0.72, 0.81) * (1 - sm(rt, 0.82, 0.88));
        const rackHold = sm(rt, 0.68, 0.76) * (1 - sm(rt, 0.87, 0.96));

        relOx = -0.055 * cant;
        relOy = -0.025 * magPullJolt + 0.038 * magSlam + 0.015 * rackHold;
        relOz = -0.045 * rackBack;
        relYaw = 0.10 * cant;
        relPitch = 0.20 * cant + 0.06 * magSlam + 0.055 * rackBack;
        relRoll = -0.36 * cant + 0.12 * rackHold;

        if (rt < 0.35) {
          magOffY = -0.48 * magOut;
          magOffZ = (wi === 6 ? 0.07 : 0.0) * magOut;
          magRotX = (wi === 6 ? -0.58 : wi === 4 ? -0.25 : 0.0) * magOut;
        } else if (rt < 0.41) {
          magVis = false;
        } else {
          magOffY = -0.48 * (1 - magIn);
          magOffZ = (wi === 6 ? 0.07 : 0.0) * (1 - magIn);
          magRotX = (wi === 6 ? -0.58 : wi === 4 ? -0.25 : 0.0) * (1 - magIn);
        }
        if (wi === 8) {
          rpkCoverOpen = sm(rt, 0.08, 0.18) * (1 - sm(rt, 0.63, 0.70));
        }
      }
    }

    // Per-weapon ADS sight alignment height so every unique weapon centers cleanly!
    const adsHeights = {
      1: -0.078, 2: -0.088, 3: -0.095,
      4: -0.092, 5: -0.105, 6: -0.102,
      7: -0.082, 8: -0.125, 9: -0.145,
      10: -0.108,
    };
    const isPistol = (wi === 1 || wi === 2 || wi === 3);
    const isKnife = (wi === 0);
    const isSmoke = (wi === 11);
    const isCompact = isPistol || wi === 5;

    const adsOy = adsHeights[wi] || -0.102;
    const isFists = !!p.holstered;
    const baseOx = isFists ? 0.0 : isKnife ? 0.32 : isSmoke ? 0.22 : lerp(isCompact ? 0.24 : 0.27, 0.0, ads);
    const baseOy = isFists ? -0.22 : isKnife ? -0.25 : isSmoke ? -0.23 : lerp(isCompact ? -0.20 : -0.22, adsOy, ads);
    const baseOz = isFists ? -eq * 0.14 : lerp(0.0, wi === 9 ? -0.09 : -0.055, ads) - kick * (wi === 3 ? 0.09 : 0.065) - eq * 0.14;

    const ox = baseOx + bobX - spr * (isFists ? 0.0 : 0.09) - insp * 0.12 + relOx;
    const oy = baseOy - bobY - spr * 0.08 - eq * 0.28 - state.waterSink * 0.05 + insp * 0.04 + relOy;
    const oz = baseOz + relOz;

    // RIVALS 3D perspective framing: bottom-right -> center crosshair!
    const yaw = isFists ? 0.0 : lerp(isKnife ? -0.32 : isCompact ? -0.16 : -0.22, 0.0, ads) + spr * 0.42 + insp * 0.68 + relYaw;
    const pitch = isFists ? 0.04 : lerp(isKnife ? 0.06 : isCompact ? 0.10 : 0.14, 0.0, ads) + kick * (wi === 3 ? 0.22 : 0.13) - spr * 0.26 - eq * 0.45 + insp * 0.12 + relPitch;
    const roll = isFists ? 0.0 : lerp(isKnife ? -0.22 : -0.05, 0.0, ads) + spr * 0.24 - insp * 0.44 + relRoll;

    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cpitch = Math.cos(pitch), spitch = Math.sin(pitch);
    const croll = Math.cos(roll), sroll = Math.sin(roll);
    const focal = H * 1.08;
    const cx = W * 0.5, cy = H * 0.5;

    function toCam(lx, ly, lz) {
      let x = lx, y = ly, z = lz - 0.62;
      const xr = x * croll - y * sroll;
      const yr = x * sroll + y * croll;
      x = xr; y = yr;
      const yp = y * cpitch + z * spitch;
      const zp = -y * spitch + z * cpitch;
      y = yp; z = zp;
      const xy = x * cyaw + z * syaw;
      const zy = -x * syaw + z * cyaw;
      return { x: xy + ox, y: y + oy, z: zy + 0.62 + oz };
    }

    function projectPt(camPt) {
      const z = Math.max(0.06, camPt.z);
      return { x: cx + (camPt.x / z) * focal, y: cy - (camPt.y / z) * focal, z };
    }

    const quads = [];
    const lines3d = [];
    const rings = [];
    const dots3d = [];
    const litMult = isDay ? 1.08 : 0.94;

    function shadeHex(hex, mult) {
      if (!hex || hex[0] !== '#') return hex || '#888888';
      const n = parseInt(hex.slice(1), 16);
      const r = clamp(Math.round(((n >> 16) & 255) * mult * litMult), 0, 255);
      const g = clamp(Math.round(((n >> 8) & 255) * mult * litMult), 0, 255);
      const b = clamp(Math.round((n & 255) * mult * litMult), 0, 255);
      return `rgb(${r},${g},${b})`;
    }

    function addBox(bx, by, bz, bw, bh, bd, baseHex, opts = {}) {
      const hw = bw * 0.5, hh = bh * 0.5, hd = bd * 0.5;
      const rawVerts = [
        [-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd],
        [-hw, -hh, hd],  [hw, -hh, hd],  [hw, hh, hd],  [-hw, hh, hd],
      ];
      const ry = opts.ry || 0, rx = opts.rx || 0, rz = opts.rz || 0;
      const cry = Math.cos(ry), sry = Math.sin(ry);
      const crx = Math.cos(rx), srx = Math.sin(rx);
      const crz = Math.cos(rz), srz = Math.sin(rz);

      const pts = rawVerts.map(([vx, vy, vz]) => {
        let x0 = vx * crz - vy * srz, y0 = vx * srz + vy * crz;
        let y1 = y0 * crx + vz * srx, z1 = -y0 * srx + vz * crx;
        let x2 = x0 * cry + z1 * sry, z2 = -x0 * sry + z1 * cry;
        const cPt = opts.camSpace
          ? { x: x2 + bx, y: y1 + by, z: z2 + bz }
          : toCam(x2 + bx, y1 + by, z2 + bz);
        return projectPt(cPt);
      });

      const faces = [
        { idx: [3, 2, 6, 7], shade: 1.22, color: opts.topHex },
        { idx: [0, 3, 7, 4], shade: 0.88, color: opts.leftHex },
        { idx: [1, 5, 6, 2], shade: 0.72, color: opts.rightHex },
        { idx: [0, 1, 2, 3], shade: 0.62, color: opts.backHex },
        { idx: [4, 7, 6, 5], shade: 0.95, color: opts.frontHex },
        { idx: [0, 4, 5, 1], shade: 0.50 },
      ];

      for (const f of faces) {
        const p0 = pts[f.idx[0]], p1 = pts[f.idx[1]], p2 = pts[f.idx[2]], p3 = pts[f.idx[3]];
        if (p0.z <= 0.07 && p1.z <= 0.07 && p2.z <= 0.07 && p3.z <= 0.07) continue;
        const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
        if (cross >= 0) continue;
        const avgZ = (p0.z + p1.z + p2.z + p3.z) * 0.25 + (opts.zBias || 0);
        quads.push({
          pts: [p0, p1, p2, p3],
          z: avgZ,
          fill: f.color ? shadeHex(f.color, 1.0) : shadeHex(baseHex, f.shade),
          stroke: opts.noStroke ? null : 'rgba(12, 16, 24, 0.88)',
          lineWidth: opts.lineWidth || 1.65,
        });
      }
    }

    // Helper: 3D octagonal cylinder along Z (for round barrels, suppressors, drum mags, scopes, smoke canisters!)
    function addCylZ(cx0, cy0, cz0, radius, length, baseHex, opts = {}) {
      // Approximate cylinder with two rotated 45-deg intersecting prisms for crisp stylized 3D look
      const d = radius * 1.85;
      addBox(cx0, cy0, cz0, d, d, length, baseHex, opts);
      addBox(cx0, cy0, cz0, d, d, length, baseHex, { ...opts, rz: Math.PI / 4, noStroke: opts.noStroke });
    }

    function addLine3D(x1, y1, z1, x2, y2, z2, color, width = 2.2) {
      const a = projectPt(toCam(x1, y1, z1));
      const b = projectPt(toCam(x2, y2, z2));
      lines3d.push({ a, b, z: (a.z + b.z) * 0.5, color, width });
    }

    function addRing(rx, ry, rz, radius, thick = 3.8, ringColor = '#1a2029', opts = {}) {
      const center = projectPt(toCam(rx, ry, rz));
      const edge = projectPt(toCam(rx + radius, ry, rz));
      const screenR = Math.max(3.5, Math.abs(edge.x - center.x));
      rings.push({ x: center.x, y: center.y, z: center.z - 0.015, r: screenR, thick, ringColor, ...opts });
    }

    function addDot3D(dx, dy, dz, color, radiusPx = 3.2, glow = false) {
      const pt = projectPt(toCam(dx, dy, dz));
      dots3d.push({ x: pt.x, y: pt.y, z: pt.z - 0.01, color, r: radiusPx, glow });
    }

    // Iconic Blocky 3D Left Forearm — dynamically animates during realistic reloads!
    function addRivalsLeftArm(restX, restY, restZ, opts = {}) {
      let gx = restX, gy = restY - ads * 0.032, gz = restZ;
      if (rel) {
        if (wi === 7) {
          // Shotgun: left hand dips down, lifts fresh 12ga shell right into underside loading port!
          const up = sm(rt, 0.08, 0.58) * (1 - sm(rt, 0.66, 0.96));
          gx = lerp(restX, -0.02, 0.85);
          gy = lerp(-0.34, -0.06, up);
          gz = lerp(restZ, 0.74, 0.85);
        } else if (wi === 10) {
          // Crossbow: reach forward to string -> drag taut bowstring back -> seat golden bolt!
          if (rt < 0.54) {
            const toStr = sm(rt, 0.0, 0.12);
            const pull = sm(rt, 0.12, 0.52);
            gx = lerp(restX, -0.04, toStr);
            gy = lerp(restY, 0.02, toStr);
            gz = lerp(restZ, lerp(1.22, 0.74, pull), toStr);
          } else {
            const toBolt = sm(rt, 0.54, 0.78);
            const ret = sm(rt, 0.86, 1.0);
            const bx = lerp(-0.20, -0.02, toBolt);
            const by = lerp(0.10, 0.04, toBolt);
            const bz = lerp(0.84, 1.00, toBolt);
            gx = lerp(bx, restX, ret);
            gy = lerp(by, restY, ret);
            gz = lerp(bz, restZ, ret);
          }
        } else {
          // Magazine-fed firearms: reach mag -> pull down -> bring fresh mag up -> rack slide/bolt -> return!
          const mx = opts.magX !== undefined ? opts.magX : -0.02;
          const my = opts.magY !== undefined ? opts.magY : -0.14;
          const mz = opts.magZ !== undefined ? opts.magZ : 0.78;
          const bx = opts.boltX !== undefined ? opts.boltX : -0.05;
          const by = opts.boltY !== undefined ? opts.boltY : 0.04;
          const bz = opts.boltZ !== undefined ? opts.boltZ : 0.78;

          if (rt < 0.14) {
            const k = sm(rt, 0.0, 0.14);
            gx = lerp(restX, mx, k); gy = lerp(restY, my, k); gz = lerp(restZ, mz, k);
          } else if (rt < 0.36) {
            const k = sm(rt, 0.14, 0.34);
            gx = mx; gy = my - 0.44 * k; gz = mz + (wi === 6 ? 0.06 * k : 0);
          } else if (rt < 0.58) {
            const k = sm(rt, 0.40, 0.56);
            gx = mx; gy = my - 0.44 * (1 - k); gz = mz + (wi === 6 ? 0.06 * (1 - k) : 0);
          } else if (rt < 0.72) {
            const k = sm(rt, 0.60, 0.72);
            gx = lerp(mx, bx, k); gy = lerp(my, by, k); gz = lerp(mz, bz, k);
          } else if (rt < 0.88) {
            gx = bx; gy = by; gz = bz - rackBack * 0.14;
          } else {
            const k = sm(rt, 0.88, 1.0);
            gx = lerp(bx, restX, k); gy = lerp(by, restY, k); gz = lerp(bz, restZ, k);
          }
        }
      }
      const armYaw = 0.44;
      const armPitch = 0.26;
      addBox(gx - 0.21, gy - 0.16, gz - 0.37, 0.145, 0.12, 0.38, '#1b2028', { ry: armYaw, rx: armPitch, topHex: '#2c3442', leftHex: '#13171d' });
      addBox(gx - 0.115, gy - 0.088, gz - 0.16, 0.135, 0.11, 0.105, '#e8be9c', { ry: armYaw, rx: armPitch, topHex: '#fad6b9', leftHex: '#c99875' });
      addBox(gx - 0.055, gy - 0.042, gz - 0.035, 0.128, 0.10, 0.155, '#252c38', { ry: armYaw, rx: armPitch, topHex: '#3c4657', leftHex: '#171c24' });
      addBox(gx - 0.015, gy + 0.008, gz + 0.015, 0.052, 0.042, 0.068, '#e8be9c', { ry: armYaw, rx: armPitch, topHex: '#fad6b9' });
    }

    // =======================================================================
    // 12 COMPLETELY UNIQUE, ICONIC 3D WEAPON MODELS!
    // =======================================================================
    let muzzleLocal = { x: 0, y: 0.02, z: 1.48 };
    let flashStyle = 'orange';
    let flashRadius = 88;
    const pumpBack = wi === 7 ? Math.sin(state.pumpAnim * Math.PI) * 0.20 : 0;
    const slideBack = kick * 0.09 + rackBack * 0.13;

    if (isFists) {
      // ---------------------------------------------------------------------
      // FISTS [Q] — BLOCKY 3D LEFT & RIGHT FISTS (UNARMED — GUARDS WON'T TACKLE!)
      // Alternating Left Jab / Right Cross on Left-Click + Block Guard on Right-Click!
      // ---------------------------------------------------------------------
      const pCurve = Math.sin(state.punchAnim * Math.PI);
      const blk = rightMouseDown ? 1.0 : 0.0;
      const lPunch = state.punchHand === 0 ? pCurve : 0;
      const rPunch = state.punchHand === 1 ? pCurve : 0;
      const idleL = Math.sin(state.time * 2.8) * 0.014;
      const idleR = Math.cos(state.time * 2.8) * 0.014;

      // Left 3D Forearm & Fist (punches forward-right on Left Jab!)
      const lx = -0.30 + lPunch * 0.24 + blk * 0.12;
      const ly = -0.02 + idleL + lPunch * 0.08 + blk * 0.11;
      const lz = 0.72 + lPunch * 0.36 - rPunch * 0.08 + blk * 0.06;
      const lYaw = 0.28 + lPunch * 0.22;
      const lPitch = 0.22 - lPunch * 0.18 + blk * 0.18;
      addBox(lx - 0.10, ly - 0.14, lz - 0.30, 0.14, 0.12, 0.34, '#1b2028', { ry: lYaw, rx: lPitch, topHex: '#2f3846' });
      addBox(lx - 0.04, ly - 0.06, lz - 0.12, 0.13, 0.11, 0.10, '#e8be9c', { ry: lYaw, rx: lPitch, topHex: '#fad6b9' });
      addBox(lx, ly, lz, 0.135, 0.125, 0.135, '#252c38', { ry: lYaw, rx: lPitch, topHex: '#3c4657' });
      addBox(lx + 0.015, ly + 0.015, lz + 0.062, 0.12, 0.068, 0.045, '#e8be9c', { ry: lYaw, rx: lPitch, topHex: '#fad6b9' }); // Knuckles
      addBox(lx + 0.065, ly + 0.025, lz + 0.01, 0.045, 0.055, 0.065, '#e8be9c', { ry: lYaw, rx: lPitch, topHex: '#fad6b9' }); // Thumb

      // Right 3D Forearm & Fist (punches forward-left on Right Cross!)
      const rx = 0.30 - rPunch * 0.24 - blk * 0.12;
      const ry = -0.02 + idleR + rPunch * 0.08 + blk * 0.11;
      const rz = 0.72 + rPunch * 0.36 - lPunch * 0.08 + blk * 0.06;
      const rYaw = -0.28 - rPunch * 0.22;
      const rPitch = 0.22 - rPunch * 0.18 + blk * 0.18;
      addBox(rx + 0.10, ry - 0.14, rz - 0.30, 0.14, 0.12, 0.34, '#1b2028', { ry: rYaw, rx: rPitch, topHex: '#2f3846' });
      addBox(rx + 0.04, ry - 0.06, rz - 0.12, 0.13, 0.11, 0.10, '#e8be9c', { ry: rYaw, rx: rPitch, topHex: '#fad6b9' });
      addBox(rx, ry, rz, 0.135, 0.125, 0.135, '#252c38', { ry: rYaw, rx: rPitch, topHex: '#3c4657' });
      addBox(rx - 0.015, ry + 0.015, rz + 0.062, 0.12, 0.068, 0.045, '#e8be9c', { ry: rYaw, rx: rPitch, topHex: '#fad6b9' }); // Knuckles
      addBox(rx - 0.065, ry + 0.025, rz + 0.01, 0.045, 0.055, 0.065, '#e8be9c', { ry: rYaw, rx: rPitch, topHex: '#fad6b9' }); // Thumb
      muzzleLocal = null;

    } else if (wi === 0) {
      // ---------------------------------------------------------------------
      // 0. TACTICAL COMBAT KNIFE — Tanto Steel Blade, Serrated Spine & Guard
      // ---------------------------------------------------------------------
      const lunge = Math.sin(state.slashAnim * Math.PI);
      const kx = -lunge * 0.44, ky = -lunge * 0.08, kz = lunge * 0.24;
      const kRoll = -lunge * 0.55;
      addBox(0.08 + kx, -0.14 + ky, 0.46 + kz, 0.135, 0.115, 0.36, '#1b2028', { ry: -0.22, rx: 0.16, topHex: '#2f3846' });
      addBox(0.03 + kx, -0.07 + ky, 0.66 + kz, 0.122, 0.102, 0.11, '#e8be9c', { ry: -0.22, rx: 0.16, topHex: '#fad6b9' });
      addBox(0.01 + kx, -0.04 + ky, 0.74 + kz, 0.115, 0.095, 0.10, '#252c38', { ry: -0.22, rx: 0.16, topHex: '#3c4657' });
      addBox(kx, -0.02 + ky, 0.67 + kz, 0.062, 0.07, 0.04, '#505e70', { rz: kRoll });
      addBox(kx, -0.02 + ky, 0.76 + kz, 0.052, 0.058, 0.15, '#2b333d', { rz: kRoll });
      addBox(kx, 0.0 + ky, 0.85 + kz, 0.13, 0.085, 0.028, '#465466', { rz: kRoll, topHex: '#73859c' });
      addBox(kx, 0.015 + ky, 1.03 + kz, 0.018, 0.064, 0.34, '#cfdbe8', { rz: kRoll, topHex: '#ffffff', leftHex: '#8fa3b8' });
      addBox(kx - 0.01, 0.022 + ky, 1.01 + kz, 0.008, 0.016, 0.24, '#364352', { rz: kRoll });
      addBox(kx, 0.018 + ky, 1.24 + kz, 0.014, 0.042, 0.12, '#e6f0fa', { rz: kRoll, rx: -0.22, topHex: '#ffffff' });
      muzzleLocal = null;

    } else if (wi === 1) {
      // ---------------------------------------------------------------------
      // 1. MAKAROV PM — Compact Cold-War Blued Pistol + Bakelite Star Grip
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.015, -0.09, 0.74, { magX: -0.01, magY: -0.16, magZ: 0.66, boltX: -0.03, boltY: 0.045, boltZ: 0.78 });
      // Removable 3D pistol magazine dropping out of grip during reload!
      if (rel && magVis && rt < 0.60) {
        addBox(0, -0.15 + magOffY, 0.65, 0.038, 0.165, 0.075, '#232a33', { rx: 0.26, topHex: '#e8be4a' });
      }
      addBox(0, -0.11, 0.66, 0.056, 0.185, 0.115, '#7c3420', { rx: 0.26, leftHex: '#943e26' });
      addBox(0, -0.05, 0.78, 0.024, 0.055, 0.11, '#262e38');
      addBox(0, -0.012, 0.81, 0.058, 0.042, 0.38, '#28303b');
      addCylZ(0, 0.028, 1.03, 0.016, 0.06, '#1a2029', { topHex: '#505e70' });
      addBox(0, 0.030, 0.82 - slideBack, 0.064, 0.058, 0.40, '#3a4657', { topHex: '#5b6c82' });
      addBox(0, 0.028, 0.60, 0.022, 0.036, 0.032, '#1a2029', { rx: -0.4 });
      addBox(-0.018, 0.068, 0.64 - slideBack, 0.014, 0.018, 0.022, '#181e26');
      addBox(0.018, 0.068, 0.64 - slideBack, 0.014, 0.018, 0.022, '#181e26');
      addBox(0, 0.069, 1.00 - slideBack, 0.010, 0.022, 0.026, '#181e26');
      addDot3D(0, 0.075, 1.00 - slideBack, '#ffd166', 2.8);
      muzzleLocal = { x: 0, y: 0.032, z: 1.08 };
      flashRadius = 72;

    } else if (wi === 2) {
      // ---------------------------------------------------------------------
      // 2. SILENCED PISTOL — Matte-Black Tactical + Long Suppressor + Laser
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.015, -0.088, 0.76, { magX: -0.01, magY: -0.16, magZ: 0.66, boltX: -0.03, boltY: 0.048, boltZ: 0.80 });
      if (rel && magVis && rt < 0.60) {
        addBox(0, -0.15 + magOffY, 0.65, 0.042, 0.175, 0.082, '#1f2630', { rx: 0.22, topHex: '#e8be4a' });
      }
      addBox(0, -0.11, 0.66, 0.062, 0.185, 0.12, '#1d232b', { rx: 0.22 });
      addBox(0, -0.014, 0.84, 0.064, 0.044, 0.44, '#232a34');
      addBox(0, -0.045, 0.94, 0.046, 0.038, 0.16, '#181e26', { topHex: '#2e3846' });
      addDot3D(0, -0.045, 1.03, '#ff2a3c', 2.6, true);
      addBox(0, 0.032, 0.84 - slideBack, 0.068, 0.060, 0.44, '#2d3745', { topHex: '#445266' });
      addCylZ(0, 0.032, 1.29, 0.030, 0.48, '#1a2029', { topHex: '#3b4859' });
      addBox(-0.020, 0.078, 0.64 - slideBack, 0.015, 0.026, 0.024, '#141920');
      addBox(0.020, 0.078, 0.64 - slideBack, 0.015, 0.026, 0.024, '#141920');
      addDot3D(-0.020, 0.082, 0.63 - slideBack, '#3ddc84', 2.8, true);
      addDot3D(0.020, 0.082, 0.63 - slideBack, '#3ddc84', 2.8, true);
      addBox(0, 0.080, 1.04 - slideBack, 0.012, 0.030, 0.026, '#141920');
      addDot3D(0, 0.086, 1.03 - slideBack, '#3ddc84', 3.4, true);
      muzzleLocal = { x: 0, y: 0.032, z: 1.56 };
      flashStyle = 'blue'; flashRadius = 52;

    } else if (wi === 3) {
      // ---------------------------------------------------------------------
      // 3. DESERT EAGLE .50 AE — Massive Chrome Polygonal Hand Cannon!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.015, -0.085, 0.78, { magX: -0.01, magY: -0.18, magZ: 0.64, boltX: -0.04, boltY: 0.062, boltZ: 0.76 });
      if (rel && magVis && rt < 0.60) {
        addBox(0, -0.17 + magOffY, 0.63, 0.054, 0.195, 0.105, '#2b333d', { rx: 0.24, topHex: '#f5c542' });
      }
      addBox(0, -0.125, 0.64, 0.078, 0.21, 0.145, '#1d222b', { rx: 0.24 });
      addBox(0, -0.015, 0.88, 0.084, 0.056, 0.56, '#96a5b5', { topHex: '#cdd8e3' });
      addBox(0, 0.044, 0.76 - slideBack, 0.092, 0.072, 0.34, '#d8e3ee', { topHex: '#ffffff', leftHex: '#b4c2d1' });
      addBox(0, 0.042, 1.07, 0.076, 0.084, 0.32, '#e2ecf5', { topHex: '#ffffff', leftHex: '#b8c7d6' });
      addBox(0, 0.086, 1.05, 0.048, 0.018, 0.28, '#262e38', { topHex: '#4f5e70' });
      addBox(-0.025, 0.090, 0.62 - slideBack, 0.020, 0.024, 0.028, '#1a2029');
      addBox(0.025, 0.090, 0.62 - slideBack, 0.020, 0.024, 0.028, '#1a2029');
      addBox(0, 0.096, 1.20, 0.014, 0.032, 0.038, '#1a2029');
      addDot3D(0, 0.104, 1.19, '#ff6b35', 3.6, true);
      muzzleLocal = { x: 0, y: 0.045, z: 1.28 };
      flashRadius = 118;

    } else if (wi === 4) {
      // ---------------------------------------------------------------------
      // 4. PPSh-41 — WWII Walnut Stock + Huge Round Drum Mag + Perforated Shroud!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.045, -0.075, 0.96, { magX: -0.06, magY: -0.15, magZ: 0.88, boltX: -0.04, boltY: 0.055, boltZ: 0.78 });
      addBox(0, -0.055, 0.38, 0.074, 0.145, 0.38, '#7a4522', { rx: -0.08, topHex: '#9e5d32' });
      addBox(0, -0.020, 0.72, 0.078, 0.105, 0.36, '#8c5028', { topHex: '#ad6738' });
      addBox(0, 0.036, 0.75, 0.068, 0.062, 0.34, '#2a323d', { topHex: '#485669' });
      // Animated charging bolt knob on PPSh receiver
      addBox(-0.048, 0.048, 0.82 - rackBack * 0.14 - kick * 0.06, 0.038, 0.022, 0.026, '#1a2029', { topHex: '#5a687a' });
      // Removable 71-Round Circular Drum Magazine!
      if (magVis) {
        addCylZ(0, -0.145 + magOffY, 0.88 + magOffZ, 0.125, 0.095, '#222933', { rx: magRotX, topHex: '#3c4757', leftHex: '#181d24' });
        addCylZ(0, -0.145 + magOffY, 0.88 + magOffZ, 0.055, 0.104, '#36414f', { rx: magRotX });
      }
      addCylZ(0, 0.025, 1.16, 0.038, 0.52, '#35404f', { topHex: '#596a80' });
      for (let slot = 0; slot < 4; slot++) {
        const sz = 0.98 + slot * 0.105;
        addBox(0, 0.062, sz, 0.026, 0.012, 0.055, '#12161c', { noStroke: true });
        addBox(-0.038, 0.026, sz, 0.012, 0.026, 0.055, '#12161c', { noStroke: true });
      }
      addBox(0, 0.032, 1.44, 0.052, 0.064, 0.06, '#232a33', { rx: 0.25 });
      addBox(-0.018, 0.080, 0.66, 0.014, 0.024, 0.024, '#1b2129');
      addBox(0.018, 0.080, 0.66, 0.014, 0.024, 0.024, '#1b2129');
      addRing(0, 0.092, 1.38, 0.025, 3.2, '#1d242e', { hasPost: true, dotColor: '#ffd166', sides: 12 });
      muzzleLocal = { x: 0, y: 0.028, z: 1.50 };
      flashRadius = 90;

    } else if (wi === 5) {
      // ---------------------------------------------------------------------
      // 5. MICRO UZI — Compact Boxy T-Shaped SMG + Stick Mag + Top Charging Knob!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.03, -0.07, 0.86, { magX: -0.015, magY: -0.24, magZ: 0.74, boltX: -0.015, boltY: 0.095, boltZ: 0.76 });
      addBox(0.055, 0.0, 0.66, 0.020, 0.095, 0.28, '#1a2029');
      addBox(0, -0.01, 0.52, 0.072, 0.105, 0.04, '#1f2630');
      addBox(0, 0.01, 0.78, 0.086, 0.125, 0.44, '#323c4a', { topHex: '#4f5e73', leftHex: '#252d38' });
      addBox(0, -0.028, 0.92, 0.092, 0.075, 0.18, '#1d232b', { topHex: '#2f3846' });
      // Signature TOP-MOUNTED Uzi sliding charging knob (physically racks back during reload!)
      addBox(0, 0.086, 0.76 - kick * 0.08 - rackBack * 0.15, 0.048, 0.028, 0.052, '#1b2129', { topHex: '#5a6a7e' });
      // Pistol grip + Removable Vertical Stick Magazine!
      addBox(0, -0.14, 0.74, 0.058, 0.17, 0.095, '#1e242c');
      if (magVis) {
        addBox(0, -0.27 + magOffY, 0.74, 0.038, 0.19, 0.062, '#171c24', { topHex: '#e8be4a' });
      }
      addCylZ(0, 0.020, 1.07, 0.022, 0.16, '#1c222b', { topHex: '#465466' });
      addBox(-0.028, 0.092, 0.59, 0.014, 0.042, 0.034, '#1c222b');
      addBox(0.028, 0.092, 0.59, 0.014, 0.042, 0.034, '#1c222b');
      addBox(-0.024, 0.092, 0.96, 0.012, 0.040, 0.030, '#1c222b');
      addBox(0.024, 0.092, 0.96, 0.012, 0.040, 0.030, '#1c222b');
      addBox(0, 0.090, 0.96, 0.008, 0.030, 0.014, '#1c222b');
      addDot3D(0, 0.102, 0.96, '#ffd166', 2.8);
      muzzleLocal = { x: 0, y: 0.022, z: 1.18 };
      flashRadius = 82;

    } else if (wi === 6) {
      // ---------------------------------------------------------------------
      // 6. AK-47 — Kalashnikov Wood Stock, Gas Tube, Rock-and-Lock Banana Mag!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.025, -0.055, 1.02, { magX: -0.02, magY: -0.18, magZ: 0.86, boltX: -0.04, boltY: 0.045, boltZ: 0.80 });
      addBox(0, -0.055, 0.36, 0.076, 0.145, 0.38, '#b86826', { rx: -0.10, topHex: '#db8235' });
      addBox(0, -0.005, 0.72, 0.084, 0.125, 0.38, '#262e38', { topHex: '#3e4b5c', leftHex: '#1d242e' });
      addBox(0, 0.058, 0.70, 0.066, 0.032, 0.32, '#303a47', { topHex: '#4f5e70' });
      // Animated AK charging bolt carrier sliding back during reload!
      addBox(-0.054, 0.032, 0.82 - rackBack * 0.15 - kick * 0.07, 0.040, 0.022, 0.032, '#1a2029', { topHex: '#5a6a7e' });
      // Iconic Rock-and-Lock Curved Banana Magazine!
      if (magVis) {
        addBox(0, -0.135 + magOffY, 0.85 + magOffZ, 0.048, 0.14, 0.092, '#222933', { rx: -0.18 + magRotX, topHex: '#e8be4a' });
        addBox(0, -0.245 + magOffY, 0.89 + magOffZ, 0.046, 0.13, 0.088, '#1e252e', { rx: -0.42 + magRotX });
      }
      addBox(0, -0.020, 1.04, 0.086, 0.078, 0.30, '#c77026', { topHex: '#e88b3a', leftHex: '#a3581b' });
      addBox(0, 0.038, 1.03, 0.062, 0.054, 0.24, '#b86320', { topHex: '#db7c2e' });
      addCylZ(0, 0.044, 1.22, 0.018, 0.16, '#232a33', { topHex: '#4e5d70' });
      addBox(0, 0.026, 1.30, 0.034, 0.064, 0.052, '#202730', { rx: 0.42 });
      addCylZ(0, 0.008, 1.35, 0.020, 0.38, '#1e242c', { topHex: '#505e70' });
      addBox(0, 0.008, 1.54, 0.034, 0.034, 0.055, '#191f26', { rx: 0.25 });
      addBox(-0.020, 0.088, 0.87, 0.015, 0.026, 0.045, '#1a2029');
      addBox(0.020, 0.088, 0.87, 0.015, 0.026, 0.045, '#1a2029');
      addBox(0, 0.055, 1.46, 0.024, 0.062, 0.032, '#1d242e');
      addBox(-0.022, 0.098, 1.46, 0.009, 0.042, 0.022, '#1a2029', { rz: -0.22 });
      addBox(0.022, 0.098, 1.46, 0.009, 0.042, 0.022, '#1a2029', { rz: 0.22 });
      addBox(0, 0.094, 1.46, 0.007, 0.030, 0.014, '#1a2029');
      addDot3D(0, 0.104, 1.46, '#ffd166', 2.8);
      muzzleLocal = { x: 0, y: 0.012, z: 1.58 };
      flashRadius = 98;

    } else if (wi === 7) {
      // ---------------------------------------------------------------------
      // 7. COMBAT SHOTGUN — Twin Tubes + Sliding Pump + Live 3D 12ga Shell Load!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.025, -0.052, 1.06 - pumpBack);
      // Visible 3D Red-and-Brass 12-Gauge Shotgun Shell pushed into bottom port!
      if (sgShellVis) {
        addBox(0, sgShellY, 0.74, 0.034, 0.034, 0.082, '#c92a35', { rx: 0.25, topHex: '#ff4d5a' });
        addBox(0, sgShellY - 0.008, 0.70, 0.035, 0.035, 0.028, '#e8be4a', { rx: 0.25, topHex: '#fff0a6' });
      }
      addBox(0, -0.065, 0.36, 0.076, 0.145, 0.38, '#7d4623', { rx: -0.14, topHex: '#9e5c31' });
      addBox(0, -0.005, 0.72, 0.078, 0.112, 0.38, '#38424f', { topHex: '#5a687a', leftHex: '#28303b' });
      // Dark underside loading port cutout visible when rolled during shell reload
      addBox(0, -0.058, 0.74, 0.044, 0.016, 0.13, '#12161c', { noStroke: true });
      addCylZ(0, 0.036, 1.25, 0.027, 0.70, '#2a323d', { topHex: '#5a687a' });
      for (let v = 0; v < 4; v++) {
        addBox(0, 0.064, 0.98 + v * 0.11, 0.020, 0.008, 0.045, '#12161c', { noStroke: true });
      }
      addCylZ(0, -0.018, 1.21, 0.023, 0.62, '#1f2630', { topHex: '#404c5c' });
      addBox(0, 0.010, 1.48, 0.058, 0.092, 0.038, '#1a2029');
      addBox(0, -0.018, 1.08 - pumpBack, 0.088, 0.082, 0.30, '#9e5826', { topHex: '#c27035', leftHex: '#7d441c' });
      addBox(0, 0.068, 1.56, 0.014, 0.016, 0.018, '#1d242e');
      addDot3D(0, 0.080, 1.56, '#ffd166', 4.0, true);
      muzzleLocal = { x: 0, y: 0.036, z: 1.63 };
      flashRadius = 138;

    } else if (wi === 8) {
      // ---------------------------------------------------------------------
      // 8. RPK LMG — Hinged Feed Tray Cover + Huge Olive Box + Brass Belt + Bipod!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.035, -0.062, 1.06, { magX: -0.09, magY: -0.14, magZ: 0.80, boltX: -0.06, boltY: 0.045, boltZ: 0.82 });
      addBox(0, -0.060, 0.35, 0.095, 0.175, 0.40, '#8f5222', { rx: -0.08, topHex: '#b86e32' });
      // Main receiver + Hinged Top Feed-Tray Cover (flips open during box reload!)
      addBox(0, -0.012, 0.74, 0.112, 0.115, 0.44, '#29323d', { topHex: '#3f4c5c', leftHex: '#1f2630' });
      addBox(0, 0.060 + rpkCoverOpen * 0.11, 0.76 + rpkCoverOpen * 0.06, 0.104, 0.036, 0.36, '#323c4a', { rx: -rpkCoverOpen * 0.68, topHex: '#546478' });
      // Sliding LMG charging handle on left side
      addBox(-0.072, 0.028, 0.84 - rackBack * 0.16 - kick * 0.07, 0.046, 0.024, 0.034, '#1a2029', { topHex: '#5a6a7e' });
      addBox(0.048, 0.115, 0.90, 0.024, 0.024, 0.18, '#1a2029', { topHex: '#445266' });
      addBox(0.048, 0.088, 0.82, 0.018, 0.055, 0.020, '#1a2029');
      addBox(0.048, 0.088, 0.98, 0.018, 0.055, 0.020, '#1a2029');
      // Removable MASSIVE Olive Ammo Box + Brass Bullet Belt!
      if (magVis) {
        addBox(-0.055, -0.145 + magOffY, 0.80, 0.185, 0.195, 0.17, '#2d4734', { topHex: '#42694d', leftHex: '#213627' });
        for (let b = 0; b < 4; b++) {
          addBox(-0.082, -0.028 + b * 0.016 + magOffY, 0.75 + b * 0.026, 0.052, 0.014, 0.018, '#e8be4a', { topHex: '#fff0a6', rz: 0.4 });
        }
      }
      addBox(0, -0.005, 1.10, 0.102, 0.108, 0.32, '#9c5a25', { topHex: '#c27436' });
      addCylZ(0, 0.022, 1.44, 0.028, 0.56, '#1c222b', { topHex: '#505e70' });
      addBox(-0.085, -0.085, 1.54, 0.024, 0.22, 0.026, '#1f2630', { rz: -0.32, rx: -0.25 });
      addBox(0.085, -0.085, 1.54, 0.024, 0.22, 0.026, '#1f2630', { rz: 0.32, rx: -0.25 });
      addBox(0, 0.092, 0.62, 0.048, 0.032, 0.042, '#1a2029');
      addRing(0, 0.125, 0.62, 0.026, 3.8, '#1a2029', { sides: 8 });
      addBox(0, 0.085, 1.60, 0.024, 0.072, 0.028, '#1a2029');
      addDot3D(0, 0.122, 1.60, '#ffd166', 3.0);
      muzzleLocal = { x: 0, y: 0.022, z: 1.74 };
      flashRadius = 118;

    } else if (wi === 9) {
      // ---------------------------------------------------------------------
      // 9. SVD DRAGUNOV SNIPER — Thumbhole Stock + Detachable Mag + Bolt Rack!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.025, -0.052, 1.06, { magX: -0.02, magY: -0.13, magZ: 0.80, boltX: -0.045, boltY: 0.035, boltZ: 0.80 });
      addBox(0, -0.008, 0.36, 0.060, 0.042, 0.38, '#7a4b2a', { topHex: '#9e643a' });
      addBox(0, -0.105, 0.36, 0.056, 0.038, 0.38, '#6e4224');
      addBox(0, -0.055, 0.19, 0.062, 0.135, 0.045, '#1d222b');
      addBox(0, 0.022, 0.38, 0.066, 0.032, 0.16, '#1f252e', { topHex: '#394354' });
      addBox(0, -0.005, 0.74, 0.074, 0.110, 0.42, '#252e38', { topHex: '#404f61' });
      // Animated SVD sniper bolt handle
      addBox(-0.050, 0.025, 0.82 - rackBack * 0.16 - kick * 0.07, 0.040, 0.020, 0.028, '#1a2029', { topHex: '#5a6a7e' });
      // Detachable 10-round SVD Sniper Magazine!
      if (magVis) {
        addBox(0, -0.115 + magOffY, 0.80, 0.046, 0.125, 0.105, '#1e242c', { topHex: '#e8be4a' });
      }
      addBox(0, 0.0, 1.12, 0.070, 0.084, 0.38, '#465944', { topHex: '#647d61', leftHex: '#354534' });
      for (let s = 0; s < 3; s++) {
        addBox(-0.036, 0.008, 1.00 + s * 0.095, 0.008, 0.020, 0.048, '#14191f', { noStroke: true });
      }
      addCylZ(0, 0.018, 1.54, 0.019, 0.54, '#1b2129', { topHex: '#4a5a6e' });
      addCylZ(0, 0.018, 1.82, 0.026, 0.10, '#232b36', { topHex: '#56667a' });
      addBox(-0.028, 0.075, 0.74, 0.024, 0.065, 0.12, '#1d242e');
      addCylZ(0, 0.142, 0.56, 0.034, 0.10, '#181e26');
      addCylZ(0, 0.142, 0.76, 0.026, 0.32, '#2d3745', { topHex: '#55677d' });
      addCylZ(0, 0.142, 0.96, 0.038, 0.12, '#222b36', { topHex: '#4c5d73' });
      addRing(0, 0.142, 0.51, 0.034, 4.0, '#12161c', { sides: 12 });
      muzzleLocal = { x: 0, y: 0.018, z: 1.90 };
      flashRadius = 112;

    } else if (wi === 10) {
      // ---------------------------------------------------------------------
      // 10. TACTICAL CROSSBOW — Animated Taut Bowstring Draw + Bolt Seat!
      // ---------------------------------------------------------------------
      addRivalsLeftArm(-0.035, -0.065, 0.94);
      addBox(0, -0.045, 0.48, 0.074, 0.115, 0.38, '#28323f', { topHex: '#3e4d61' });
      addBox(0, 0.012, 0.98, 0.072, 0.056, 0.68, '#3a4859', { topHex: '#5c708a' });
      addBox(0, 0.012, 1.38, 0.12, 0.018, 0.10, '#1f2630');
      addBox(-0.25, 0.018, 1.20, 0.48, 0.038, 0.055, '#222b36', { ry: 0.38, topHex: '#3f4f63' });
      addBox(0.25, 0.018, 1.20, 0.48, 0.038, 0.055, '#222b36', { ry: -0.38, topHex: '#3f4f63' });
      addCylZ(-0.46, 0.018, 1.10, 0.034, 0.045, '#ffd166');
      addCylZ(0.46, 0.018, 1.10, 0.034, 0.045, '#ffd166');
      // Live Bowstring pulled back by hand during reload!
      addLine3D(-0.46, 0.025, 1.10, 0, 0.048, xbowStringZ, '#d8e4f0', 2.5);
      addLine3D(0.46, 0.025, 1.10, 0, 0.048, xbowStringZ, '#d8e4f0', 2.5);
      // Carbon-and-Gold Bolt slotting onto the flight rail!
      if (xbowBoltVis) {
        addBox(xbowBoltOffX, 0.050 + xbowBoltOffY, 1.08 + xbowBoltOffZ, 0.015, 0.015, 0.60, '#ffd166', { topHex: '#fff5b8' });
        addBox(-0.020 + xbowBoltOffX, 0.054 + xbowBoltOffY, 0.84 + xbowBoltOffZ, 0.028, 0.010, 0.075, '#e63946');
        addBox(0.020 + xbowBoltOffX, 0.054 + xbowBoltOffY, 0.84 + xbowBoltOffZ, 0.028, 0.010, 0.075, '#e63946');
        addBox(xbowBoltOffX, 0.050 + xbowBoltOffY, 1.38 + xbowBoltOffZ, 0.040, 0.014, 0.055, '#dce8f5', { topHex: '#ffffff' });
      }
      addBox(0, 0.052, 0.78, 0.052, 0.020, 0.085, '#1b222b');
      addBox(-0.026, 0.095, 0.78, 0.010, 0.068, 0.018, '#1b222b');
      addBox(0.026, 0.095, 0.78, 0.010, 0.068, 0.018, '#1b222b');
      addBox(0, 0.128, 0.78, 0.060, 0.010, 0.018, '#1b222b');
      addDot3D(0, 0.104, 0.78, '#3ddc84', 4.0, true);
      muzzleLocal = null;

    } else {
      // ---------------------------------------------------------------------
      // 11. SMOKE BOMB — Cylindrical Military Canister + Lever + Pull-Ring!
      // ---------------------------------------------------------------------
      const pull = kick * 0.14;
      addRivalsLeftArm(-0.04, -0.04, 0.84 - pull);
      addBox(0, -0.01, 0.84, 0.125, 0.21, 0.125, '#3d5c46', { topHex: '#5d8a6a' });
      addBox(0, -0.01, 0.84, 0.125, 0.21, 0.125, '#3d5c46', { ry: Math.PI / 4, topHex: '#5d8a6a', lineWidth: 1.1 });
      addBox(0, -0.01, 0.84, 0.130, 0.052, 0.130, '#e6eef5', { topHex: '#ffffff' });
      addBox(0, -0.01, 0.84, 0.130, 0.052, 0.130, '#e6eef5', { ry: Math.PI / 4, topHex: '#ffffff', lineWidth: 1.1 });
      addBox(0.074, 0.01, 0.84, 0.018, 0.17, 0.036, '#7a8a9c', { rz: -0.14 });
      addBox(0, 0.115, 0.84, 0.054, 0.048, 0.054, '#8c99a8', { topHex: '#bcc9d6' });
      addRing(-0.068 - pull * 0.4, 0.112, 0.84, 0.034, 3.6, '#ffd166', { sides: 10 });
      muzzleLocal = null;
    }

    // 1. Draw energetic 3D Muzzle Flash RIGHT AT THE PROJECTED BARREL TIP!
    if (muzzleLocal && state.muzzleFlash > 0) {
      const mPt = projectPt(toCam(muzzleLocal.x, muzzleLocal.y, muzzleLocal.z));
      drawFlash(mPt.x, mPt.y, flashRadius, flashStyle);
    }

    // 2. Sort & render all 3D weapon + arm quads far-to-near (Painter's Algorithm!)
    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      ctx.fillStyle = q.fill;
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fill();
      if (q.stroke) {
        ctx.strokeStyle = q.stroke;
        ctx.lineWidth = q.lineWidth;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }

    // 3. Render 3D Lines (Crossbow taut bowstring!)
    for (const ln of lines3d) {
      ctx.strokeStyle = ln.color;
      ctx.lineWidth = ln.width;
      ctx.beginPath();
      ctx.moveTo(ln.a.x, ln.a.y);
      ctx.lineTo(ln.b.x, ln.b.y);
      ctx.stroke();
    }

    // 4. Render 3D Sights / Rings (PPSh hood, RPK aperture, SVD eyecup, Smoke pull-ring!)
    rings.sort((a, b) => b.z - a.z);
    for (const rg of rings) {
      ctx.save();
      ctx.translate(rg.x, rg.y);
      ctx.strokeStyle = rg.ringColor;
      ctx.lineWidth = rg.thick;
      ctx.lineJoin = 'miter';
      const sides = rg.sides || 8;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
        const px = Math.cos(a) * rg.r, py = Math.sin(a) * rg.r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(210, 228, 245, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (rg.hasPost) {
        ctx.strokeStyle = rg.ringColor;
        ctx.lineWidth = Math.max(2, rg.thick * 0.55);
        ctx.beginPath();
        ctx.moveTo(0, rg.r * 0.92);
        ctx.lineTo(0, 0);
        ctx.stroke();
      }
      if (rg.dotColor) {
        ctx.fillStyle = rg.dotColor;
        ctx.beginPath(); ctx.arc(0, 0, Math.max(2, rg.r * 0.18), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 5. Render Glowing Tritium / Fiber-Optic / Reflex / Bead Sight Dots!
    dots3d.sort((a, b) => b.z - a.z);
    for (const d of dots3d) {
      ctx.save();
      if (d.glow) { ctx.shadowColor = d.color; ctx.shadowBlur = 9; }
      ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (wi === 9 && ads > 0.55) renderPSO1Scope(W, H, ads);
    renderShellsAndSmoke();

    // 6. Sleek Reload Progress Bar / Low-Ammo Prompt below center crosshair!
    const wDef = WEAPONS[wi];
    if (rel) {
      const barW = 136, barH = 7;
      const bx = cx - barW * 0.5, by = cy + 44;
      const label = wi === 7
        ? `LOADING SHELL (${p.mag[7]}/${wDef.magSize})`
        : wi === 10
        ? (rt < 0.54 ? 'DRAWING BOWSTRING...' : 'LOADING BOLT...')
        : (rt < 0.36 ? 'EJECTING MAG...' : rt < 0.64 ? 'INSERTING MAG...' : 'RACKING BOLT...');
      ctx.save();
      ctx.fillStyle = 'rgba(10, 15, 22, 0.78)';
      ctx.fillRect(bx - 12, by - 20, barW + 24, 34);
      ctx.strokeStyle = 'rgba(255, 210, 102, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 12, by - 20, barW + 24, 34);
      ctx.fillStyle = '#ffe08a';
      ctx.font = '800 10.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, by - 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(bx, by, barW * rt, barH);
      ctx.restore();
    } else if (!isFists && wDef && wDef.magSize && p.unlocked[wi] && p.mag[wi] <= Math.max(1, Math.floor(wDef.magSize * 0.2)) && p.ammo[wi] > 0) {
      const pulse = 0.6 + 0.4 * Math.sin(state.time * 7);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = p.mag[wi] === 0 ? '#ff5a69' : '#ffd166';
      ctx.font = '800 11.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
      ctx.fillText(p.mag[wi] === 0 ? '[R] RELOAD EMPTY MAG' : `[R] RELOAD (${p.mag[wi]}/${wDef.magSize})`, cx, cy + 54);
      ctx.restore();
    }
    drawWeaponOverlays();
  }

  function renderShellsAndSmoke() {
    // Rising wispy gunsmoke puffs
    for (const gs of state.gunSmokes) {
      const a = clamp(gs.life / gs.maxLife, 0, 1) * 0.28;
      const g = ctx.createRadialGradient(gs.x, gs.y, 2, gs.x, gs.y, gs.r);
      g.addColorStop(0, `rgba(220, 228, 238, ${a.toFixed(3)})`);
      g.addColorStop(1, 'rgba(180, 192, 208, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(gs.x, gs.y, gs.r, 0, Math.PI * 2); ctx.fill();
    }
    // Spinning ejected brass casings & red 12ga shotgun hulls
    for (const sh of state.shells) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      if (sh.isHull) {
        ctx.fillStyle = '#c92a35'; ctx.fillRect(-7, -3.5, 11, 7);
        ctx.fillStyle = '#e6bd4e'; ctx.fillRect(4, -3.5, 4, 7);
      } else {
        ctx.fillStyle = '#ebc459'; ctx.fillRect(-6, -2.2, 12, 4.4);
        ctx.fillStyle = '#fff1b8'; ctx.fillRect(-5, -1.6, 10, 1.4);
      }
      ctx.restore();
    }
  }

  function drawFlash(x, y, rad, style) {
    ctx.save();
    ctx.translate(x, y);
    const mf = ctx.createRadialGradient(0, 0, 4, 0, 0, rad);
    if (style === 'blue') {
      mf.addColorStop(0, 'rgba(235, 252, 255, 1)');
      mf.addColorStop(0.4, 'rgba(130, 220, 255, 0.85)');
      mf.addColorStop(1, 'rgba(90, 185, 255, 0)');
    } else {
      mf.addColorStop(0, 'rgba(255, 255, 240, 1)');
      mf.addColorStop(0.35, 'rgba(255, 185, 95, 0.9)');
      mf.addColorStop(0.7, 'rgba(255, 110, 60, 0.45)');
      mf.addColorStop(1, 'rgba(255, 70, 30, 0)');
    }
    ctx.fillStyle = mf;
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();

    // Crisp RIVALS-style 6-point star flare rays at muzzle tip
    ctx.fillStyle = style === 'blue' ? 'rgba(220, 248, 255, 0.92)' : 'rgba(255, 250, 225, 0.95)';
    const spikes = 6;
    const spin = (state.time * 27) % (Math.PI * 2);
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = spin + (i / (spikes * 2)) * Math.PI * 2;
      const r = (i % 2 === 0) ? rad * 0.72 : rad * 0.16;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // COMPASS & MINIMAP
  // =========================================================================
  function renderCompass() {
    const cw = compassCanvas.width, ch = compassCanvas.height;
    const p = state.player, z = state.zone;
    compassCtx.clearRect(0, 0, cw, ch);
    const dirs = [
      { label: 'N', ang: -Math.PI / 2, color: '#f5b942' }, { label: 'NE', ang: -Math.PI / 4, color: '#8ea3be' },
      { label: 'E', ang: 0, color: '#e6eef8' }, { label: 'SE', ang: Math.PI / 4, color: '#8ea3be' },
      { label: 'S', ang: Math.PI / 2, color: '#e6eef8' }, { label: 'SW', ang: Math.PI * 0.75, color: '#8ea3be' },
      { label: 'W', ang: Math.PI, color: '#e6eef8' }, { label: 'NW', ang: -Math.PI * 0.75, color: '#8ea3be' },
    ];
    compassCtx.font = '800 11px Segoe UI, sans-serif'; compassCtx.textAlign = 'center';
    for (const d of dirs) {
      const diff = normAngle(d.ang - p.angle);
      if (Math.abs(diff) < 1.3) {
        compassCtx.fillStyle = d.color;
        compassCtx.fillText(d.label, cw / 2 + (diff / 1.3) * (cw / 2), 19);
      }
    }
    const exitAng = Math.atan2(z.exitPos.y - p.y, z.exitPos.x - p.x);
    const exX = cw / 2 + (clamp(normAngle(exitAng - p.angle), -1.25, 1.25) / 1.3) * (cw / 2);
    compassCtx.fillStyle = '#3ddc84';
    compassCtx.beginPath(); compassCtx.moveTo(exX, 2); compassCtx.lineTo(exX - 5, 9); compassCtx.lineTo(exX + 5, 9); compassCtx.closePath(); compassCtx.fill();
    compassCtx.fillStyle = 'rgba(255,255,255,0.45)'; compassCtx.fillRect(cw / 2 - 1, ch - 5, 2, 5);
  }

  function renderMinimap() {
    const z = state.zone, p = state.player;
    const mw = miniCanvas.width, mh = miniCanvas.height;
    const sx = mw / z.W, sy = mh / z.H;
    miniCtx.clearRect(0, 0, mw, mh);
    miniCtx.fillStyle = '#080f18'; miniCtx.fillRect(0, 0, mw, mh);

    for (let y = 0; y < z.H; y++) {
      for (let x = 0; x < z.W; x++) {
        const f = z.floorGrid[y][x];
        if (f === 6) { miniCtx.fillStyle = '#11446e'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 2) { miniCtx.fillStyle = '#4a3625'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 7) { miniCtx.fillStyle = '#527e9e'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 8) { miniCtx.fillStyle = '#17382e'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 9) { miniCtx.fillStyle = '#1c3b23'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 10) { miniCtx.fillStyle = '#403122'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 11) { miniCtx.fillStyle = '#49474a'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 12) { miniCtx.fillStyle = '#6e4a2d'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 13) { miniCtx.fillStyle = '#2d4f22'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 14) { miniCtx.fillStyle = '#4a1f28'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 15) { miniCtx.fillStyle = '#4c6e3d'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }
        else if (f === 1) { miniCtx.fillStyle = '#26303d'; miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy)); }

        const c = z.grid[y][x];
        if (c === 0) continue;
        if (c === 5) miniCtx.fillStyle = '#3ddc84';
        else if (c === 4) miniCtx.fillStyle = '#ff4d5a';
        else if (c === 8) miniCtx.fillStyle = '#8f7b5e';
        else if (c === 10) miniCtx.fillStyle = '#d4b87e';
        else if (c === 11) miniCtx.fillStyle = '#99333e';
        else if (c === 12) miniCtx.fillStyle = '#96563b';
        else if (c === 13) miniCtx.fillStyle = '#cbd5e1';
        else miniCtx.fillStyle = '#5b6c82';
        miniCtx.fillRect(x * sx, y * sy, Math.ceil(sx), Math.ceil(sy));
      }
    }

    // District Radar Labels (e.g. Camp 14 TORTURE / SCHOOL / FARM / HOUSES)
    if (z.mapLabels) {
      miniCtx.font = '800 8px Segoe UI, sans-serif';
      miniCtx.textAlign = 'center';
      for (const ml of z.mapLabels) {
        miniCtx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        miniCtx.fillText(ml.text, ml.x * sx + 1, ml.y * sy + 1);
        miniCtx.fillStyle = ml.color || '#ffffff';
        miniCtx.fillText(ml.text, ml.x * sx, ml.y * sy);
      }
    }

    // Sweeping 3D Watchtower Searchlight Cones on Minimap!
    for (const wt of (z.watchtowers || [])) {
      if (!wt.dead) {
        const ang = wt.spotAngle !== undefined ? wt.spotAngle : (wt.baseAngle || Math.PI / 2);
        miniCtx.fillStyle = wt.locked ? 'rgba(255, 50, 70, 0.34)' : 'rgba(255, 232, 130, 0.18)';
        miniCtx.beginPath();
        miniCtx.moveTo(wt.x * sx, wt.y * sy);
        miniCtx.arc(wt.x * sx, wt.y * sy, (wt.range || 10) * sx * 0.72, ang - 0.34, ang + 0.34);
        miniCtx.closePath();
        miniCtx.fill();
      }
      miniCtx.fillStyle = wt.dead ? '#46505c' : '#ffd166';
      miniCtx.fillRect(wt.x * sx - 3.5, wt.y * sy - 3.5, 7, 7);
      miniCtx.strokeStyle = '#111'; miniCtx.lineWidth = 1;
      miniCtx.strokeRect(wt.x * sx - 3.5, wt.y * sy - 3.5, 7, 7);
    }

    const scout = hasScoutAlly();
    for (const c of z.crates) {
      if (c.opened) continue;
      if (scout || state.stageIdx === 0 || dist(p.x, p.y, c.x, c.y) < 10) {
        miniCtx.fillStyle = '#ffd166'; miniCtx.fillRect(c.x * sx - 2, c.y * sy - 2, 4, 4);
      }
    }
    // Gold diamond markers for unopened Loot Chests!
    for (const ch of (z.chests || [])) {
      if (ch.opened) continue;
      if (scout || dist(p.x, p.y, ch.x, ch.y) < 11) {
        miniCtx.fillStyle = '#ffae00';
        miniCtx.beginPath();
        miniCtx.moveTo(ch.x * sx, ch.y * sy - 3.5);
        miniCtx.lineTo(ch.x * sx + 3.5, ch.y * sy);
        miniCtx.lineTo(ch.x * sx, ch.y * sy + 3.5);
        miniCtx.lineTo(ch.x * sx - 3.5, ch.y * sy);
        miniCtx.closePath();
        miniCtx.fill();
      }
    }
    // Dropped weapons shine bright cyan-gold on minimap!
    for (const pk of z.pickups) {
      if (pk.kind === 'weapon') {
        miniCtx.fillStyle = '#ffe27a';
        miniCtx.beginPath(); miniCtx.arc(pk.x * sx, pk.y * sy, 3.2, 0, Math.PI * 2); miniCtx.fill();
      }
    }
    for (const h of z.hostages) {
      if (h.rescued) continue;
      miniCtx.fillStyle = '#4dd2ff'; miniCtx.beginPath(); miniCtx.arc(h.x * sx, h.y * sy, 3.2, 0, Math.PI * 2); miniCtx.fill();
    }
    // Interactive friendly NPCs (teal/white dots on minimap!)
    for (const n of (z.npcs || [])) {
      if (n.used) continue;
      miniCtx.fillStyle = n.kind === 'doctor' ? '#5ef2a5' : '#9eeeff';
      miniCtx.beginPath(); miniCtx.arc(n.x * sx, n.y * sy, 2.8, 0, Math.PI * 2); miniCtx.fill();
    }
    if (scout) {
      miniCtx.fillStyle = '#ff6b4a';
      for (const m of z.mines) if (!m.exploded) miniCtx.fillRect(m.x * sx - 1.5, m.y * sy - 1.5, 3, 3);
    }
    for (const e of z.enemies) {
      if (e.state === 'bribed') continue;
      if (scout || z.isRiverStage || e.state === 'alert' || dist(p.x, p.y, e.x, e.y) < 8) {
        miniCtx.fillStyle = e.kind === 'officer' ? '#f5b942' : '#ff4d5a';
        miniCtx.beginPath(); miniCtx.arc(e.x * sx, e.y * sy, 2.5, 0, Math.PI * 2); miniCtx.fill();
      }
    }
    miniCtx.fillStyle = '#ffcf4d';
    for (const b of state.bullets) { miniCtx.beginPath(); miniCtx.arc(b.x * sx, b.y * sy, 2, 0, Math.PI * 2); miniCtx.fill(); }
    miniCtx.fillStyle = '#7ee8ff';
    for (const ab of state.allyBullets) { miniCtx.beginPath(); miniCtx.arc(ab.x * sx, ab.y * sy, 2, 0, Math.PI * 2); miniCtx.fill(); }
    miniCtx.fillStyle = 'rgba(180, 195, 215, 0.55)';
    for (const w of (z.wanderers || [])) { miniCtx.beginPath(); miniCtx.arc(w.x * sx, w.y * sy, 1.8, 0, Math.PI * 2); miniCtx.fill(); }
    miniCtx.fillStyle = '#5ef2a5';
    for (const a of state.allies) { miniCtx.beginPath(); miniCtx.arc(a.x * sx, a.y * sy, 2.5, 0, Math.PI * 2); miniCtx.fill(); }

    miniCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    miniCtx.beginPath(); miniCtx.moveTo(p.x * sx, p.y * sy);
    miniCtx.arc(p.x * sx, p.y * sy, 22, p.angle - FOV / 2, p.angle + FOV / 2); miniCtx.closePath(); miniCtx.fill();
    miniCtx.fillStyle = '#ffffff'; miniCtx.beginPath(); miniCtx.arc(p.x * sx, p.y * sy, 3.2, 0, Math.PI * 2); miniCtx.fill();

    // GTA 6 Police Radar Siren Pulse Rim when Wanted!
    if ((state.wantedStars || 0) > 0) {
      const sirenBlue = Math.sin(state.time * 10) > 0;
      const isActiveAlarm = state.alarmTimer > 0;
      miniCtx.strokeStyle = isActiveAlarm
        ? (sirenBlue ? 'rgba(56, 158, 255, 0.85)' : 'rgba(255, 48, 68, 0.85)')
        : 'rgba(255, 220, 120, 0.55)';
      miniCtx.lineWidth = isActiveAlarm ? 3.5 : 2;
      miniCtx.strokeRect(1.5, 1.5, mw - 3, mh - 3);
    }
  }

  // =========================================================================
  // CINEMATIC LIVE-ANIMATED STORY CUTSCENE ENGINE (4 FULL CUTSCENES)
  // =========================================================================
  let activeCutscene = null;

  const CUTSCENE_DATA = {
    dmz_captured: {
      badge: 'CUTSCENE 1/4',
      slides: [
        {
          scene: 'dmz_shot',
          loc: 'THE DMZ • 38TH PARALLEL',
          title: 'AMBUSHED AT THE DMZ!',
          text: 'Searchlights lock onto you across the barbed wire! A rifle cracks from the concrete ridge — a bullet tears through your shoulder and drops you into the mud!',
          sfx: 'dramaticHit',
        },
        {
          scene: 'dmz_surround',
          loc: 'NO-MAN\'S-LAND • NIGHT',
          title: 'SURROUNDED BY BORDER TROOPS',
          text: 'Through the smoke and searchlights, heavily armed KPA soldiers rush in around you with blinding flashlights and pull you to your feet.',
          sfx: 'siren',
        },
        {
          scene: 'dmz_escort',
          loc: 'ESCORTED BACK NORTH',
          title: 'DRAGGED BACK INTO NORTH KOREA',
          text: 'An armored military truck escorts you back north through the snow. You survived the gunshot — now you know the DMZ is impassable. Your next hope is north: the frozen Tumen River into China.',
          sfx: 'gate',
        },
      ],
    },
    tumen_repatriated: {
      badge: 'CUTSCENE 2/4',
      slides: [
        {
          scene: 'tumen_shore',
          loc: 'CHINESE BANK • TUMEN RIVER',
          title: 'YOU MADE IT ACROSS TO CHINA...',
          text: 'Soaked and freezing, you pull yourself onto the snowy Chinese riverbank beyond the Tumen Gorge. For one quiet heartbeat, it feels like you made it...',
          sfx: 'wind',
        },
        {
          scene: 'china_strobe',
          loc: 'YANBIAN BORDER • CHINA',
          title: 'INTERCEPTED BY CHINESE FORCES!',
          text: 'SUDDENLY red and blue patrol strobes erupt from the frozen pine trees! Chinese border security forces surround you with spotlights and cut off the road.',
          sfx: 'sirenFlash',
        },
        {
          scene: 'china_escort',
          loc: 'TUMEN BRIDGE • REPATRIATION',
          title: 'ESCORTED BACK ACROSS THE BORDER',
          text: 'Chinese forces escort you back across the steel bridge into North Korea. After everything you have learned, walking near the border is a trap — next time, cross the Yalu River and immediately RUSH onto a night express train!',
          sfx: 'gate',
        },
      ],
    },
    yalu_train_beijing: {
      badge: 'CUTSCENE 3/5',
      slides: [
        {
          scene: 'yalu_board',
          loc: 'DANDONG RAILYARD • YALU RIVER',
          title: 'RUSH ONTO THE NIGHT EXPRESS!',
          text: 'Steam blasts from steel wheels as the horn bellows! You sprint past the Yalu riverbank and leap through the open door of the moving night express bound for Beijing!',
          sfx: 'trainHorn',
        },
        {
          scene: 'china_express',
          loc: 'NORTHERN CHINA • EXPRESS TO BEIJING',
          title: 'ARRIVING IN BEIJING!',
          text: 'Hours later, glowing red lanterns and crimson hutong walls rise out of the night — you step off in Beijing! Eat hot food to build your strength, buy any gun you need, and practice your aim before heading south to Yunnan!',
          sfx: 'ally',
        },
      ],
    },
    beijing_to_yunnan: {
      badge: 'CUTSCENE 4/5',
      slides: [
        {
          scene: 'china_express',
          loc: 'BEIJING SOUTH → YUNNAN • 2,600 KM',
          title: 'SOUTH EXPRESS TO YUNNAN',
          text: 'Fed, armed, and sharpened from the Beijing shooting range, you board the southbound express train thundering across China all the way down to Yunnan Province!',
          sfx: 'trainHorn',
        },
        {
          scene: 'yunnan_arrive',
          loc: 'YUNNAN PROVINCE • SOUTHERN CHINA',
          title: 'ARRIVED IN YUNNAN!',
          text: 'Golden sunrise breaks over the misty green hills of Yunnan! You step off the train with one final journey left: cross Laos on foot past bamboo stilt villages and enter Thailand!',
          sfx: 'ally',
        },
      ],
    },
    thailand_to_seoul: {
      badge: 'FINALE CUTSCENE 5/5',
      slides: [
        {
          scene: 'thai_welcome',
          loc: 'THAILAND IMMIGRATION • MEKONG',
          title: 'SAFE INSIDE THAILAND!',
          text: 'You step across the Mekong River into the Thailand Border Post! Thai officers lower the gate behind you, give you water and shelter, and process your asylum straight to South Korea.',
          sfx: 'ally',
        },
        {
          scene: 'seoul_flight',
          loc: 'BANGKOK ✈ INCHEON • SOUTH KOREA',
          title: 'SENT TO SOUTH KOREA!',
          text: 'From Bangkok, you board a silver airliner bound for South Korea. As the jets roar upward through the golden clouds, Camp 14 and every border behind you finally fade away.',
          sfx: 'jetEngine',
        },
        {
          scene: 'seoul_freedom',
          loc: 'SEOUL, SOUTH KOREA • FREEDOM!',
          title: 'WELCOME TO FREEDOM!',
          text: 'Fireworks bloom above Namsan Seoul Tower and the sparkling Han River. After Camp 14, the DMZ, Tumen, Yalu, Yunnan, Laos, and Thailand — you have finally escaped North Korea!',
          sfx: 'victory',
        },
      ],
    },
  };

  function startCutscene(id, onDone) {
    const data = CUTSCENE_DATA[id];
    if (!data) { if (onDone) onDone(); return; }
    mouseDown = false; rightMouseDown = false;
    exitLock();
    activeCutscene = {
      id,
      badge: data.badge,
      slides: data.slides,
      slideIdx: 0,
      timer: 0,
      onDone,
    };
    ui.hud.classList.add('hidden');
    ui.crosshair.classList.add('hidden');
    ui.zoneBanner.classList.add('hidden');
    ui.waterOverlay.style.opacity = '0';
    ui.grassOverlay.style.opacity = '0';
    ui.cutsceneOverlay.classList.remove('hidden');
    syncCutsceneUI();
  }

  function syncCutsceneUI() {
    if (!activeCutscene) return;
    const sl = activeCutscene.slides[activeCutscene.slideIdx];
    ui.csBadge.textContent = activeCutscene.badge;
    ui.csLocation.textContent = sl.loc;
    ui.csTitle.textContent = sl.title;
    ui.csText.textContent = sl.text;
    const isLast = activeCutscene.slideIdx >= activeCutscene.slides.length - 1;
    ui.btnNextCs.textContent = isLast ? 'CONTINUE TO NEXT CHAPTER →' : 'NEXT SCENE [SPACE / CLICK] →';
    ui.csDots.innerHTML = activeCutscene.slides.map((_, i) =>
      `<span class="cs-dot ${i < activeCutscene.slideIdx ? 'done' : i === activeCutscene.slideIdx ? 'active' : ''}"></span>`
    ).join('');
    if (sl.sfx && SFX[sl.sfx]) SFX[sl.sfx]();
  }

  function advanceCutscene() {
    if (!activeCutscene) return;
    if (activeCutscene.slideIdx < activeCutscene.slides.length - 1) {
      activeCutscene.slideIdx++;
      activeCutscene.timer = 0;
      syncCutsceneUI();
    } else {
      finishCutscene();
    }
  }

  function finishCutscene() {
    if (!activeCutscene) return;
    const cb = activeCutscene.onDone;
    activeCutscene = null;
    ui.cutsceneOverlay.classList.add('hidden');
    if (state && !state.ended) {
      ui.hud.classList.remove('hidden');
      ui.crosshair.classList.remove('hidden');
    }
    if (cb) cb();
    if (state && state.running && !state.ended) requestLock();
  }

  function renderCutscene(dt) {
    if (!activeCutscene || !csCtx) return;
    activeCutscene.timer += dt;
    const t = activeCutscene.timer;
    const sl = activeCutscene.slides[activeCutscene.slideIdx];
    const W = cutsceneCanvas.width, H = cutsceneCanvas.height;
    const g = csCtx;
    g.clearRect(0, 0, W, H);

    // Helper: draw stylized 3D-blocky character silhouette on cutscene stage
    function drawFigure(x, y, s, coat, hat, hasGun = false, facing = 1) {
      g.save(); g.translate(x, y); g.scale(facing * s, s);
      g.fillStyle = '#181e26'; g.fillRect(-10, -28, 8, 28); g.fillRect(2, -28, 8, 28);
      g.fillStyle = coat; g.fillRect(-13, -62, 26, 36);
      g.fillStyle = '#e0b390'; g.fillRect(-9, -82, 18, 20);
      g.fillStyle = hat; g.fillRect(-12, -88, 24, 9);
      if (hasGun) {
        g.fillStyle = coat; g.fillRect(4, -56, 22, 9);
        g.fillStyle = '#161b22'; g.fillRect(14, -58, 34, 7);
      }
      g.restore();
    }

    if (sl.scene === 'dmz_shot') {
      // Dark DMZ sky + barbed wire + sweeping watchtower spotlights + gunshot shock!
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#070c14'); bg.addColorStop(0.65, '#182430'); bg.addColorStop(1, '#101514');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Sweeping searchlight cones
      for (let i = 0; i < 2; i++) {
        const sx = i === 0 ? 220 : 740;
        const ang = Math.sin(t * 1.4 + i * 2) * 0.45;
        g.save(); g.translate(sx, 120); g.rotate(ang);
        const sg = g.createLinearGradient(0, 0, 0, 420);
        sg.addColorStop(0, 'rgba(255,250,210,0.45)'); sg.addColorStop(1, 'rgba(255,250,210,0)');
        g.fillStyle = sg; g.beginPath(); g.moveTo(-12, 0); g.lineTo(-140, 420); g.lineTo(140, 420); g.lineTo(12, 0); g.fill();
        g.restore();
      }
      // Watchtowers & barbed wire fence
      g.fillStyle = '#0d131a'; g.fillRect(202, 105, 36, 210); g.fillRect(722, 105, 36, 210);
      g.fillRect(0, 315, W, 225);
      g.strokeStyle = '#3c4957'; g.lineWidth = 3;
      for (let y = 260; y <= 310; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      // Gunshot muzzle flash & tracer streak + crimson shock!
      const shotPulse = Math.max(0, 1 - Math.abs(t - 0.55) * 4.5);
      if (shotPulse > 0) {
        g.fillStyle = `rgba(255, 240, 160, ${shotPulse.toFixed(2)})`;
        g.beginPath(); g.arc(738, 130, 42 * shotPulse, 0, Math.PI * 2); g.fill();
        g.strokeStyle = `rgba(255, 220, 120, ${shotPulse.toFixed(2)})`; g.lineWidth = 4;
        g.beginPath(); g.moveTo(738, 130); g.lineTo(W * 0.48, H * 0.72); g.stroke();
      }
      // Red impact flash & collapsing camera tilt
      const redA = clamp(Math.exp(-Math.max(0, t - 0.45) * 1.6) * 0.65 + 0.14, 0, 0.75);
      g.fillStyle = `rgba(180, 16, 28, ${redA.toFixed(2)})`; g.fillRect(0, 0, W, H);

    } else if (sl.scene === 'dmz_surround') {
      const bg = g.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.5, 520);
      bg.addColorStop(0, '#2a3642'); bg.addColorStop(1, '#05080d');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#141918'; g.fillRect(0, 385, W, 160);
      // 3 KPA soldiers closing in around fallen player POV
      const stepIn = Math.min(1, t * 0.45);
      drawFigure(210 + stepIn * 95, 445, 2.2, '#3d4f3b', '#2b3a29', true, 1);
      drawFigure(480, 425, 2.5, '#354052', '#232b36', true, 1);
      drawFigure(750 - stepIn * 95, 445, 2.2, '#4d272e', '#1d232b', true, -1);
      // Glaring flashlight flares
      for (const fx of [355, 495, 605]) {
        const fg = g.createRadialGradient(fx, 310, 4, fx, 310, 85);
        fg.addColorStop(0, 'rgba(255,252,225,0.85)'); fg.addColorStop(1, 'rgba(255,252,225,0)');
        g.fillStyle = fg; g.beginPath(); g.arc(fx, 310, 85, 0, Math.PI * 2); g.fill();
      }

    } else if (sl.scene === 'dmz_escort') {
      g.fillStyle = '#0a101a'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1b242f'; g.fillRect(0, 360, W, 180);
      // Armored military truck driving back left-to-right through snow
      const tx = ((t * 140) % (W + 360)) - 220;
      g.fillStyle = '#2d3b2c'; g.fillRect(tx, 250, 210, 105); g.fillRect(tx + 210, 285, 72, 70);
      g.fillStyle = '#ffd166'; g.fillRect(tx + 225, 296, 42, 24);
      // Headlight beam
      const hb = g.createLinearGradient(tx + 282, 330, tx + 480, 350);
      hb.addColorStop(0, 'rgba(255,245,190,0.65)'); hb.addColorStop(1, 'rgba(255,245,190,0)');
      g.fillStyle = hb; g.beginPath(); g.moveTo(tx + 282, 322); g.lineTo(tx + 490, 275); g.lineTo(tx + 490, 390); g.lineTo(tx + 282, 344); g.fill();
      g.fillStyle = '#12161c';
      for (const wx of [tx + 44, tx + 165, tx + 245]) { g.beginPath(); g.arc(wx, 362, 26, 0, Math.PI * 2); g.fill(); }
      // Falling snow
      g.fillStyle = 'rgba(225,240,255,0.7)';
      for (let i = 0; i < 65; i++) {
        const sx = (i * 97 + t * 80) % W, sy = (i * 63 + t * 120) % H;
        g.fillRect(sx, sy, 3, 3);
      }

    } else if (sl.scene === 'tumen_shore') {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0a1628'); bg.addColorStop(0.55, '#1d3652'); bg.addColorStop(1, '#c8d8e8');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Moon & snowy pine treeline on Chinese bank
      g.fillStyle = '#eaf4ff'; g.beginPath(); g.arc(760, 105, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#17362b';
      for (let x = 40; x < W; x += 74) {
        g.beginPath(); g.moveTo(x, 195); g.lineTo(x - 36, 335); g.lineTo(x + 36, 335); g.closePath(); g.fill();
      }
      // Frozen Tumen River behind + snowy shore
      g.fillStyle = '#254a6b'; g.fillRect(0, 385, W, 155);
      g.fillStyle = '#dce8f5'; g.fillRect(0, 315, W, 80);
      drawFigure(260 + Math.min(220, t * 65), 375, 1.45, '#3b526e', '#262e38', false, 1);

    } else if (sl.scene === 'china_strobe') {
      g.fillStyle = '#080e18'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#cad8e6'; g.fillRect(0, 355, W, 185);
      // Alternating RED / BLUE border police strobe lights!
      const redOn = Math.floor(t * 7) % 2 === 0;
      const g1 = g.createRadialGradient(260, 210, 12, 260, 210, 340);
      g1.addColorStop(0, redOn ? 'rgba(255,40,60,0.85)' : 'rgba(40,120,255,0.2)');
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = g1; g.fillRect(0, 0, W, H);
      const g2 = g.createRadialGradient(700, 210, 12, 700, 210, 340);
      g2.addColorStop(0, !redOn ? 'rgba(45,135,255,0.88)' : 'rgba(255,40,60,0.2)');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = g2; g.fillRect(0, 0, W, H);
      // Chinese border patrol officers surrounding you
      drawFigure(240, 420, 2.0, '#22382b', '#1b2b21', true, 1);
      drawFigure(480, 405, 1.5, '#3b526e', '#262e38', false, 1);
      drawFigure(720, 420, 2.0, '#22382b', '#1b2b21', true, -1);

    } else if (sl.scene === 'china_escort') {
      g.fillStyle = '#0c1522'; g.fillRect(0, 0, W, H);
      // Steel Tumen Bridge trusses
      g.strokeStyle = '#4c5c70'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(0, 350); g.lineTo(W, 350); g.moveTo(0, 225); g.lineTo(W, 225); g.stroke();
      for (let x = 0; x < W; x += 95) {
        g.beginPath(); g.moveTo(x, 350); g.lineTo(x + 48, 225); g.lineTo(x + 95, 350); g.stroke();
      }
      g.fillStyle = '#1b3a59'; g.fillRect(0, 395, W, 145);
      // Police convoy van rolling across bridge back south
      const vx = W - ((t * 165) % (W + 300));
      g.fillStyle = '#e2eaf2'; g.fillRect(vx, 275, 190, 72);
      g.fillStyle = '#1f4f99'; g.fillRect(vx, 312, 190, 18);
      g.fillStyle = (Math.floor(t * 8) % 2 === 0) ? '#ff2a3c' : '#3a86ff';
      g.fillRect(vx + 78, 263, 34, 12);
      g.fillStyle = '#141920';
      g.beginPath(); g.arc(vx + 40, 350, 20, 0, Math.PI * 2); g.arc(vx + 150, 350, 20, 0, Math.PI * 2); g.fill();

    } else if (sl.scene === 'yalu_board') {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#09111f'); bg.addColorStop(1, '#1a2738');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#252d38'; g.fillRect(0, 395, W, 145);
      // Massive Express Train pulling out with blazing golden headlight & steam!
      const shift = Math.sin(t * 2) * 4;
      g.fillStyle = '#1e3d32'; g.fillRect(180 + shift, 165, 680, 225);
      g.fillStyle = '#ffd166'; g.fillRect(180 + shift, 310, 680, 16);
      // Warm glowing passenger windows & open boarding door
      for (let wx = 240; wx < 820; wx += 95) {
        g.fillStyle = '#ffec99'; g.fillRect(wx + shift, 210, 60, 48);
      }
      g.fillStyle = '#fff5c2'; g.fillRect(320 + shift, 210, 46, 175); // Open door!
      // Billowing steam puffs
      for (let i = 0; i < 8; i++) {
        const px = 210 + ((t * 95 + i * 70) % 520), py = 145 - Math.sin(t * 2 + i) * 28;
        g.fillStyle = 'rgba(220,235,248,0.28)'; g.beginPath(); g.arc(px, py, 34 + (i % 3) * 14, 0, Math.PI * 2); g.fill();
      }
      // Player sprinting up into the open train door!
      drawFigure(120 + Math.min(210, t * 125), 420 - Math.min(35, t * 20), 1.65, '#3b526e', '#262e38', false, 1);

    } else if (sl.scene === 'china_express') {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#070f1e'); bg.addColorStop(0.6, '#152a45'); bg.addColorStop(1, '#18242e');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Speeding mountain silhouettes
      g.fillStyle = '#0f1d2e';
      for (let i = 0; i < 6; i++) {
        const mx = ((i * 240 - t * 180) % (W + 300) + (W + 300)) % (W + 300) - 150;
        g.beginPath(); g.moveTo(mx, 365); g.lineTo(mx + 130, 175); g.lineTo(mx + 260, 365); g.closePath(); g.fill();
      }
      // Glowing stylized route map banner in upper sky: YALU -> BEIJING -> YUNNAN!
      const prog = clamp(t / 3.8, 0, 1);
      g.strokeStyle = 'rgba(255,210,102,0.35)'; g.lineWidth = 4; g.setLineDash([8, 8]);
      g.beginPath(); g.moveTo(180, 95); g.quadraticCurveTo(480, 65, 780, 130); g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#ff4d5a'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(180, 95); g.lineTo(lerp(180, 780, prog), lerp(95, 130, prog)); g.stroke();
      g.fillStyle = '#ffe08a'; g.font = '800 14px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('YALU RIVER', 180, 75); g.fillText('BEIJING', 480, 62); g.fillText('YUNNAN (CHINA)', 780, 110);
      // Racing express train cars + golden windows + wheel sparks!
      g.fillStyle = '#1b3a30'; g.fillRect(80, 300, 800, 75);
      g.fillStyle = '#ffd166'; g.fillRect(80, 352, 800, 8);
      for (let wx = 110; wx < 840; wx += 56) { g.fillStyle = '#fff0a6'; g.fillRect(wx, 316, 34, 24); }
      g.fillStyle = '#ff9f43';
      for (let i = 0; i < 16; i++) {
        const spx = 120 + ((i * 55 - t * 420) % 720 + 720) % 720;
        g.fillRect(spx, 376 + (i % 3) * 4, 14, 3);
      }

    } else if (sl.scene === 'yunnan_arrive') {
      // Warm tropical sunrise over lush emerald terraced Yunnan hills!
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#ff9f5a'); bg.addColorStop(0.45, '#ffd485'); bg.addColorStop(1, '#265c3e');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff7d6'; g.beginPath(); g.arc(480, 195, 68, 0, Math.PI * 2); g.fill();
      // Layered lush misty mountains
      g.fillStyle = '#2d6e49'; g.beginPath(); g.moveTo(0, 330); g.quadraticCurveTo(250, 210, 520, 320); g.quadraticCurveTo(760, 220, W, 310); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.fillStyle = '#1d4d32'; g.beginPath(); g.moveTo(0, 405); g.quadraticCurveTo(320, 300, 640, 390); g.quadraticCurveTo(820, 340, W, 395); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      // Southern trail sign: "LAOS -> THAILAND"
      g.fillStyle = '#5c3c22'; g.fillRect(670, 330, 12, 120); g.fillRect(610, 342, 150, 44);
      g.fillStyle = '#fff6d6'; g.font = '900 13px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('LAOS → THAILAND', 685, 369);
      drawFigure(340, 455, 1.75, '#3b526e', '#262e38', false, 1);
      drawFigure(470, 455, 1.75, '#6b4b32', '#d4ae6a', false, -1);

    } else if (sl.scene === 'thai_welcome') {
      // Bright sunny Thailand Border Gate with waving Thai Flag!
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#4ca6e8'); bg.addColorStop(0.6, '#b8e0f7'); bg.addColorStop(1, '#3a7a47');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#3d4752'; g.fillRect(0, 390, W, 150);
      // Grand Border Archway + Thailand Flag Banner (Red-White-Blue-White-Red)
      g.fillStyle = '#e8eef5'; g.fillRect(250, 130, 36, 270); g.fillRect(674, 130, 36, 270);
      const colors = ['#d92638', '#ffffff', '#1c3a8a', '#1c3a8a', '#ffffff', '#d92638'];
      colors.forEach((col, i) => { g.fillStyle = col; g.fillRect(240, 95 + i * 11, 480, 12); });
      g.fillStyle = '#ffd166'; g.font = '900 22px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('THAILAND IMMIGRATION — SAFE ZONE', W / 2, 195);
      drawFigure(380 + Math.min(80, t * 40), 435, 1.75, '#3b526e', '#262e38', false, 1);
      drawFigure(560, 435, 1.8, '#2b4a78', '#1c3152', false, -1);

    } else if (sl.scene === 'seoul_flight') {
      // Golden Sunset Airport Takeoff -> South Korea!
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1e3c72'); bg.addColorStop(0.5, '#f2994a'); bg.addColorStop(1, '#ffd89b');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Glowing clouds & climbing Korean airliner!
      const px = lerp(120, 820, clamp(t / 4.2, 0, 1));
      const py = lerp(395, 125, clamp(t / 4.2, 0, 1));
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4; g.setLineDash([10, 8]);
      g.beginPath(); g.moveTo(90, 410); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(px, py); g.rotate(-0.32);
      g.fillStyle = '#eef5fc'; g.beginPath(); g.ellipse(0, 0, 56, 13, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2b70c9'; g.fillRect(-52, -26, 22, 20); // Tail fin
      g.fillStyle = '#d4e2f0'; g.beginPath(); g.moveTo(-12, 4); g.lineTo(-36, 36); g.lineTo(14, 8); g.fill();
      g.restore();
      g.fillStyle = '#fff5d6'; g.font = '900 20px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('BANGKOK, THAILAND  ✈  INCHEON, SOUTH KOREA', W / 2, 485);

    } else {
      // Grand Finale: Sparkling Seoul Night Skyline + Namsan Tower + Fireworks!
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#070d1f'); bg.addColorStop(0.62, '#142347'); bg.addColorStop(1, '#091426');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // Bursting celebration fireworks!
      const fws = [[220, 130, '#ffd166'], [480, 95, '#5ef2a5'], [740, 140, '#ff6b81'], [340, 185, '#7ee8ff'], [620, 175, '#ffe066']];
      fws.forEach(([fx, fy, col], idx) => {
        const phase = (t * 0.9 + idx * 0.37) % 1.4;
        const rad = phase * 68;
        const alpha = clamp(1 - phase / 1.35, 0, 1);
        g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = 2.4;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          g.beginPath();
          g.moveTo(fx + Math.cos(a) * rad * 0.35, fy + Math.sin(a) * rad * 0.35);
          g.lineTo(fx + Math.cos(a) * rad, fy + Math.sin(a) * rad);
          g.stroke();
        }
      });
      g.globalAlpha = 1;
      // Namsan Seoul Tower + City Skyline + Han River Reflections!
      g.fillStyle = '#111b33';
      const bldgs = [[40, 260, 70], [120, 220, 62], [195, 275, 80], [290, 210, 66], [370, 250, 74], [550, 235, 72], [635, 200, 68], [715, 255, 82], [810, 225, 95]];
      bldgs.forEach(([bx, by, bw]) => {
        g.fillStyle = '#101a30'; g.fillRect(bx, by, bw, 400 - by);
        g.fillStyle = 'rgba(255,225,130,0.55)';
        for (let wy = by + 12; wy < 385; wy += 18) {
          for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) g.fillRect(wx, wy, 6, 9);
        }
      });
      // Namsan Tower centerpiece
      g.fillStyle = '#1a2742'; g.fillRect(472, 165, 16, 235);
      g.fillStyle = '#7ee8ff'; g.fillRect(452, 185, 56, 24);
      g.fillStyle = '#ff5a69'; g.fillRect(478, 120, 4, 48);
      // Sparkling Han River
      g.fillStyle = '#0c1c36'; g.fillRect(0, 400, W, 140);
      g.fillStyle = 'rgba(255,215,110,0.35)';
      for (let i = 0; i < 45; i++) {
        g.fillRect((i * 53 + Math.sin(t * 2 + i) * 18) % W, 412 + (i % 6) * 20, 24, 3);
      }
      g.fillStyle = '#ffe899'; g.font = '900 26px Segoe UI, sans-serif'; g.textAlign = 'center';
      g.fillText('SEOUL, SOUTH KOREA — FREE AT LAST!', W / 2, 478);
    }
  }

  // =========================================================================
  // ROUTE SELECTOR & INPUT EVENTS
  // =========================================================================
  function pickRiver(river) {
    selectedRiver = river;
    if (ui.routeStory) ui.routeStory.classList.toggle('selected', river === 'story');
    if (ui.routeBeijing) ui.routeBeijing.classList.toggle('selected', river === 'beijing');
    ui.routeYalu.classList.toggle('selected', river === 'yalu');
    ui.routeTumen.classList.toggle('selected', river === 'tumen');
    ui.routeDmz.classList.toggle('selected', river === 'dmz');
    ui.routeVillage.classList.toggle('selected', river === 'village');
    const btnLabels = {
      story: 'START FULL STORY CAMPAIGN (CAMP 14 → BEIJING → SOUTH KOREA)',
      beijing: 'ENTER BEIJING HUB (EAT, BUY GUNS & AIM PRACTICE!)',
      yalu: 'START CAMP 14 ESCAPE (YALU ROUTE)',
      tumen: 'START CAMP 14 ESCAPE (TUMEN ROUTE)',
      dmz: 'START CAMP 14 ESCAPE (DMZ ROUTE)',
      village: 'START CAMP 14 BREAKOUT',
    };
    ui.btnStart.textContent = btnLabels[river];
  }
  if (ui.routeStory) {
    ui.routeStory.addEventListener('click', () => pickRiver('story'));
    ui.routeStory.addEventListener('dblclick', () => { pickRiver('story'); startNewGame(); });
  }
  if (ui.routeBeijing) {
    ui.routeBeijing.addEventListener('click', () => pickRiver('beijing'));
    ui.routeBeijing.addEventListener('dblclick', () => { pickRiver('beijing'); startNewGame(); });
  }
  ui.routeYalu.addEventListener('click', () => pickRiver('yalu'));
  ui.routeYalu.addEventListener('dblclick', () => { pickRiver('yalu'); startNewGame(); });
  ui.routeTumen.addEventListener('click', () => pickRiver('tumen'));
  ui.routeTumen.addEventListener('dblclick', () => { pickRiver('tumen'); startNewGame(); });
  ui.routeDmz.addEventListener('click', () => pickRiver('dmz'));
  ui.routeDmz.addEventListener('dblclick', () => { pickRiver('dmz'); startNewGame(); });
  ui.routeVillage.addEventListener('click', () => pickRiver('village'));
  ui.routeVillage.addEventListener('dblclick', () => { pickRiver('village'); startNewGame(); });
  if (ui.btnNextCs) ui.btnNextCs.addEventListener('click', advanceCutscene);
  if (ui.btnSkipCs) ui.btnSkipCs.addEventListener('click', finishCutscene);
  if (cutsceneCanvas) cutsceneCanvas.addEventListener('click', advanceCutscene);

  let lastMouseX = null, lastMouseY = null;

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = document.pointerLockElement === canvas;
    lastMouseX = null; lastMouseY = null;
    if (state) updateHUD();
  });

  window.addEventListener('mousemove', (e) => {
    if (!state || !state.running || state.paused || state.shopOpen || state.cardsOpen || state.ended || activeCutscene) {
      lastMouseX = null; lastMouseY = null;
      return;
    }
    if (pointerLocked) {
      state.player.angle = normAngle(state.player.angle + e.movementX * 0.0028);
      state.player.pitch = clamp(state.player.pitch - e.movementY * 0.0024, -0.78, 0.78);
      state.swayX = clamp(state.swayX - e.movementX * 0.28, -24, 24);
      state.swayY = clamp(state.swayY - e.movementY * 0.20, -18, 18);
    } else {
      // Smooth free-look fallback even before pointer lock engages!
      if (lastMouseX !== null && lastMouseY !== null) {
        const dx = clamp(e.clientX - lastMouseX, -60, 60);
        const dy = clamp(e.clientY - lastMouseY, -60, 60);
        state.player.angle = normAngle(state.player.angle + dx * 0.0042);
        state.player.pitch = clamp(state.player.pitch - dy * 0.0032, -0.78, 0.78);
        state.swayX = clamp(state.swayX - dx * 0.24, -24, 24);
        state.swayY = clamp(state.swayY - dy * 0.18, -18, 18);
      }
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('mousedown', (e) => {
    if (!state || !state.running || state.paused || state.shopOpen || state.cardsOpen) return;
    if (!pointerLocked) requestLock();
    if (e.button === 2) { rightMouseDown = true; return; }
    if (e.button !== 0) return;
    SFX.ensure();
    mouseDown = true;
    performAttack();
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseDown = false;
    if (e.button === 2) rightMouseDown = false;
  });

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (activeCutscene) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); advanceCutscene(); }
      else if (e.code === 'Escape') { finishCutscene(); }
      return;
    }
    if (!state || !state.running) {
      if (e.code === 'Enter' && !ui.titleScreen.classList.contains('hidden')) {
        e.preventDefault();
        startNewGame();
      }
      return;
    }
    if (e.code === 'Digit1') selectWeapon(0);
    else if (e.code === 'Digit2') selectWeapon(1);
    else if (e.code === 'Digit3') selectWeapon(2);
    else if (e.code === 'Digit4') selectWeapon(3);
    else if (e.code === 'Digit5') selectWeapon(4);
    else if (e.code === 'Digit6') selectWeapon(5);
    else if (e.code === 'Digit7') selectWeapon(6);
    else if (e.code === 'Digit8') selectWeapon(7);
    else if (e.code === 'Digit9') selectWeapon(8);
    else if (e.code === 'Digit0') selectWeapon(9);
    else if (e.code === 'Minus') selectWeapon(10);
    else if (e.code === 'Equal') selectWeapon(11);
    else if (e.code === 'KeyR') { startReload(false); }
    else if (e.code === 'KeyQ') { toggleHolster(); }
    else if (e.code === 'KeyE') performInteract();
    else if (e.code === 'KeyH') useMedkit();
    else if (e.code === 'KeyF') toggleFlashlight();
    else if (e.code === 'KeyB') toggleShop();
    else if (e.code === 'KeyC') toggleCards();
    else if (e.code === 'KeyP') {
      if (state.shopOpen) toggleShop(false);
      else if (state.cardsOpen) toggleCards(false);
      else togglePause();
    }
  });

  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  window.addEventListener('wheel', (e) => {
    if (!state || !state.running || state.paused || state.shopOpen || state.cardsOpen) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    let next = state.player.weaponIdx;
    for (let k = 0; k < WEAPONS.length; k++) {
      next = (next + dir + WEAPONS.length) % WEAPONS.length;
      if (state.player.unlocked[next]) { selectWeapon(next); break; }
    }
  });

  if (ui.slotFists) ui.slotFists.addEventListener('click', () => {
    if (!state || !state.running) return;
    if (!state.player.holstered) toggleHolster();
  });
  ui.weaponSlots.forEach((slot, idx) => slot.addEventListener('click', () => selectWeapon(idx)));
  ui.activeWeaponCardWrap.addEventListener('click', () => toggleCards());
  ui.btnCards.addEventListener('click', () => toggleCards());
  ui.btnCloseCards.addEventListener('click', () => toggleCards(false));
  ui.btnStart.addEventListener('click', startNewGame);
  ui.btnPlayAgain.addEventListener('click', startNewGame);
  ui.btnSwitchRiver.addEventListener('click', returnToTitle);
  ui.btnShop.addEventListener('click', () => toggleShop());
  ui.btnCloseShop.addEventListener('click', () => toggleShop(false));
  ui.btnPause.addEventListener('click', togglePause);
  ui.btnResume.addEventListener('click', togglePause);
  ui.btnRestartPause.addEventListener('click', returnToTitle);
  ui.btnMute.addEventListener('click', () => {
    SFX.muted = !SFX.muted;
    ui.btnMute.textContent = SFX.muted ? 'SFX OFF' : 'SFX ON';
  });

  // =========================================================================
  // MAIN ANIMATION LOOP
  // =========================================================================
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (activeCutscene) {
      renderCutscene(dt);
    } else {
      update(dt);
      render3D();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
