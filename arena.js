// HOLE.WEB — Stylized Sunlit 3D Diorama City Devourer Arena (Studio Graphics Edition)
(() => {
  const canvas = document.getElementById('arena-canvas');
  const ctx = canvas.getContext('2d');
  const radarCanvas = document.getElementById('radar-canvas');
  const rctx = radarCanvas.getContext('2d');

  const WORLD = 2800;
  const BLOCK = 400;
  const ROAD_W = 112;

  const TIERS = [
    { lv: 1, name: 'STREET',     minR: 23,  nextR: 33,  unlock: 'Cones & Pedestrians' },
    { lv: 2, name: 'SIDEWALK',   minR: 33,  nextR: 47,  unlock: 'Trees, Taxis & Police Cars!' },
    { lv: 3, name: 'AVENUES',    minR: 47,  nextR: 65,  unlock: 'Buses, Cafés & Townhouses!' },
    { lv: 4, name: 'MIDTOWN',    minR: 65,  nextR: 90,  unlock: 'Apartment Towers!' },
    { lv: 5, name: 'METROPOLIS', minR: 90,  nextR: 122, unlock: 'Glass Skyscrapers!' },
    { lv: 6, name: 'APEX VOID',  minR: 122, nextR: 185, unlock: 'DEVOUR THE ENTIRE CITY!' }
  ];

  const SKINS = [
    { id: 'solar',   name: 'Solar Flare',  ring1: '#ff7b00', ring2: '#facc15', glow: 'rgba(255,123,0,0.52)' },
    { id: 'cobalt',  name: 'Cobalt Pulse', ring1: '#0ea5e9', ring2: '#38bdf8', glow: 'rgba(14,165,233,0.52)' },
    { id: 'crimson', name: 'Crimson Rift', ring1: '#e11d48', ring2: '#fb7185', glow: 'rgba(225,29,72,0.52)' },
    { id: 'emerald', name: 'Jade Vortex',  ring1: '#10b981', ring2: '#4ade80', glow: 'rgba(16,185,129,0.52)' },
    { id: 'violet',  name: 'Nebula Core',  ring1: '#8b5cf6', ring2: '#e879f9', glow: 'rgba(139,92,246,0.52)' },
    { id: 'prism',   name: 'Prism Nova',   ring1: '#f43f5e', ring2: '#38bdf8', glow: 'rgba(244,63,94,0.48)', rainbow: true }
  ];

  const AI_NAMES = ['REX_99', 'KAIJU', 'VORTEX', 'MUNCH', 'TITAN', 'ZAP'];

  // Crisp Tactile Web Audio
  const AudioFX = (() => {
    let ac = null;
    let muted = false;
    const SCALE = [293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0];

    function ensure() {
      if (muted) return null;
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ac = new C();
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }

    function tone(f1, f2, dur, type = 'sine', peak = 0.11, delay = 0) {
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(28, f2), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    }

    return {
      toggleMute() { muted = !muted; return muted; },
      eat(tier, combo) {
        const f = SCALE[Math.min(combo, SCALE.length - 1)];
        const shift = Math.max(0.55, 1.15 - tier * 0.09);
        tone(f * 1.3 * shift, f * 0.55 * shift, 0.12, 'triangle', 0.11);
        if (tier >= 4) tone(115, 50, 0.19, 'sine', 0.13);
      },
      tierUp() {
        [440, 554.4, 659.3, 880].forEach((f, i) => tone(f, f * 1.02, 0.24, 'triangle', 0.12, i * 0.05));
      },
      frenzy() {
        tone(330, 880, 0.28, 'sine', 0.14);
        tone(523.3, 1046.5, 0.3, 'triangle', 0.11, 0.05);
      },
      takedown() {
        tone(160, 44, 0.42, 'sawtooth', 0.15);
        [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => tone(f, f * 1.02, 0.24, 'triangle', 0.11, i * 0.045));
      },
      end() {
        [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => tone(f, f, 0.32, 'sine', 0.12, i * 0.07));
      }
    };
  })();

  let bestScore = 0;
  function loadBest(cb) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['holeweb_arena_best'], (r) => { bestScore = r.holeweb_arena_best || 0; cb(); });
    } else {
      try { bestScore = Number(localStorage.getItem('holeweb_arena_best') || 0); } catch (_) {}
      cb();
    }
  }
  function saveBest(val) {
    if (val <= bestScore) return;
    bestScore = val;
    document.getElementById('start-best').textContent = bestScore.toLocaleString();
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ holeweb_arena_best: bestScore }).catch(() => {});
    }
    try { localStorage.setItem('holeweb_arena_best', String(bestScore)); } catch (_) {}
  }

  // DOM refs
  const hud = document.getElementById('hud');
  const hudScore = document.getElementById('hud-score');
  const hudSize = document.getElementById('hud-size');
  const hudTierName = document.getElementById('hud-tier-name');
  const hudTierFill = document.getElementById('hud-tier-fill');
  const hudBoost = document.getElementById('hud-boost-bar');
  const hudTimer = document.getElementById('hud-timer');
  const hudBanner = document.getElementById('hud-banner');
  const firstRunTip = document.getElementById('first-run-tip');
  const lbList = document.getElementById('lb-list');
  const overlayStart = document.getElementById('overlay-start');
  const overlayEnd = document.getElementById('overlay-end');

  let W = window.innerWidth;
  let H = window.innerHeight;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Drifting sunlit cloud shadows for real atmospheric depth
  const clouds = Array.from({ length: 10 }, () => ({
    x: Math.random() * WORLD,
    y: Math.random() * WORLD,
    rx: 180 + Math.random() * 200,
    ry: 95 + Math.random() * 100,
    speed: 14 + Math.random() * 14
  }));

  // State
  let selectedSkin = SKINS[0];
  let gameMode = 'timed';
  let gameState = 'menu';
  let timeLeft = 120;
  let worldTime = 0;
  let camX = WORLD / 2;
  let camY = WORLD / 2;
  let camZoom = 0.95;
  let shake = 0;
  let bannerTimer = 0;
  let playerTierIdx = 0;

  let mouseX = W / 2;
  let mouseY = H / 2;
  let mouseDown = false;
  const keys = {};

  let player = null;
  let holes = [];
  let props = [];
  let crates = [];
  let fallingProps = [];
  let particles = [];
  let floatTexts = [];
  let parks = [];
  let plazas = [];

  function showAlert(msg, dur = 2.4) {
    hudBanner.textContent = msg;
    hudBanner.classList.remove('hidden');
    bannerTimer = dur;
  }

  function getTierForRadius(r) {
    for (let i = TIERS.length - 1; i >= 0; i--) {
      if (r >= TIERS[i].minR) return i;
    }
    return 0;
  }

  // ==================== RICH ARCHITECTURAL CITY GENERATOR ====================
  function buildCity() {
    props = [];
    crates = [];
    fallingProps = [];
    parks = [];
    plazas = [];

    const gridN = Math.floor(WORLD / BLOCK);
    for (let gx = 0; gx < gridN; gx++) {
      for (let gy = 0; gy < gridN; gy++) {
        const bx = gx * BLOCK + ROAD_W / 2;
        const by = gy * BLOCK + ROAD_W / 2;
        const bw = BLOCK - ROAD_W;
        const bh = BLOCK - ROAD_W;

        const isCenter = gx >= 2 && gx <= 4 && gy >= 2 && gy <= 4;
        const isPark = ((gx + gy) % 3 === 0) && !(gx === 3 && gy === 3);

        if (isPark) {
          const hasPond = (gx + gy) % 2 === 0;
          parks.push({ x: bx, y: by, w: bw, h: bh, hasPond });

          if (!hasPond) {
            // Ornate stone plaza fountain
            props.push({
              kind: 'fountain', tier: 3, x: bx + bw / 2, y: by + bh / 2,
              w: 54, d: 54, h: 16, reqR: 32, mass: 42, pts: 165,
              side: '#cbd5e1', sideDark: '#94a3b8', top: '#38bdf8'
            });
          }

          // Mix of lush Emerald Oaks & Pink Cherry Blossom trees!
          for (let t = 0; t < 10; t++) {
            const tx = bx + 28 + Math.random() * (bw - 56);
            const ty = by + 28 + Math.random() * (bh - 56);
            if (Math.hypot(tx - (bx + bw / 2), ty - (by + bh / 2)) < 68) continue;
            const sakura = Math.random() < 0.34;
            props.push({
              kind: 'tree', tier: 2, x: tx, y: ty,
              w: 30, d: 30, h: 38 + Math.random() * 14, reqR: 23, mass: 18, pts: 75,
              sakura,
              side: sakura ? '#f472b6' : '#16a34a',
              sideDark: sakura ? '#db2777' : '#15803d',
              top: sakura ? '#fbcfe8' : '#4ade80'
            });
          }
          // Park benches & strolling citizens
          props.push({
            kind: 'bench', tier: 1, x: bx + 42, y: by + bh / 2,
            w: 22, d: 10, h: 9, reqR: 15, mass: 10, pts: 35,
            side: '#b45309', sideDark: '#78350f', top: '#f59e0b'
          });
          for (let p = 0; p < 7; p++) {
            spawnPedestrian(bx + 24 + Math.random() * (bw - 48), by + 24 + Math.random() * (bh - 48));
          }
        } else {
          if (isCenter) plazas.push({ x: bx, y: by, w: bw, h: bh });

          const cw = (bw - 36) / 2;
          const ch = (bh - 36) / 2;

          for (let sx = 0; sx < 2; sx++) {
            for (let sy = 0; sy < 2; sy++) {
              const cx = bx + 18 + sx * cw + cw / 2 + (Math.random() - 0.5) * 6;
              const cy = by + 18 + sy * ch + ch / 2 + (Math.random() - 0.5) * 6;

              if (isCenter && Math.random() < 0.78) {
                // Multi-Tiered Glass Downtown Skyscraper!
                const w = 72 + Math.random() * 24;
                const d = 72 + Math.random() * 24;
                const pal = [
                  { side: '#2b5876', dark: '#1a365d', top: '#93c5fd', win: '#e0f2fe' },
                  { side: '#1e6091', dark: '#184e77', top: '#7dd3fc', win: '#bae6fd' },
                  { side: '#475569', dark: '#1e293b', top: '#cbd5e1', win: '#fef08a' },
                  { side: '#0f766e', dark: '#134e4a', top: '#5eead4', win: '#ccfbf1' }
                ][Math.floor(Math.random() * 4)];
                props.push({
                  kind: 'skyscraper', tier: 5, x: cx, y: cy, w, d,
                  h: 135 + Math.random() * 68, reqR: 68, mass: 270, pts: 980,
                  side: pal.side, sideDark: pal.dark, top: pal.top, win: pal.win,
                  hasHelipad: Math.random() < 0.55,
                  hasSpire: Math.random() < 0.65
                });
              } else if (Math.random() < 0.52) {
                // Warm Sunlit Midtown Apartment Block with Window Rows & Rooftop Details
                const w = 54 + Math.random() * 18;
                const d = 50 + Math.random() * 18;
                const pal = [
                  { side: '#e07a5f', dark: '#b8543b', top: '#f4a261', win: '#fffbeb' },
                  { side: '#f2cc8f', dark: '#d4a359', top: '#fde68a', win: '#fef3c7' },
                  { side: '#60a5fa', dark: '#2563eb', top: '#bfdbfe', win: '#eff6ff' },
                  { side: '#fb7185', dark: '#e11d48', top: '#fecdd3', win: '#fff1f2' },
                  { side: '#81b29a', dark: '#4d8268', top: '#bbf7d0', win: '#f0fdf4' }
                ][Math.floor(Math.random() * 5)];
                props.push({
                  kind: 'apartment', tier: 4, x: cx, y: cy, w, d,
                  h: 68 + Math.random() * 34, reqR: 48, mass: 130, pts: 470,
                  side: pal.side, sideDark: pal.dark, top: pal.top, win: pal.win,
                  hasSolar: Math.random() < 0.5
                });
              } else {
                // Cozy Gable-Roofed House OR Striped Sidewalk Café!
                const isCafe = Math.random() < 0.45;
                const w = 44 + Math.random() * 12;
                const d = 40 + Math.random() * 10;
                const roofPal = [
                  ['#dc2626', '#991b1b', '#f87171'],
                  ['#ea580c', '#9a3412', '#fb923c'],
                  ['#0284c7', '#075985', '#38bdf8'],
                  ['#d97706', '#92400e', '#fbbf24']
                ][Math.floor(Math.random() * 4)];
                props.push({
                  kind: isCafe ? 'cafe' : 'house', tier: 3, x: cx, y: cy, w, d,
                  h: isCafe ? 32 : 38, reqR: 35, mass: 66, pts: 245,
                  side: '#f5efe6', sideDark: '#d6ccc2',
                  top: roofPal[0], roofLight: roofPal[2], roofDark: roofPal[1]
                });
              }
            }
          }

          // Sidewalk streetscape: lamps, hydrants, umbrellas, potted trees, cones & pedestrians!
          const corners = [
            [bx + 10, by + 10], [bx + bw - 10, by + 10],
            [bx + 10, by + bh - 10], [bx + bw - 10, by + bh - 10]
          ];
          corners.forEach(([lx, ly], idx) => {
            if (idx === 0 && !isCenter) {
              // Colorful patio umbrella
              const uCol = ['#f43f5e', '#0ea5e9', '#f59e0b'][Math.floor(Math.random() * 3)];
              props.push({
                kind: 'umbrella', tier: 1, x: lx + 8, y: ly + 8, w: 18, d: 18, h: 16,
                reqR: 15, mass: 9, pts: 40, side: uCol, sideDark: '#ffffff', top: uCol
              });
            } else {
              props.push({
                kind: idx % 2 ? 'lamp' : 'hydrant',
                tier: 1, x: lx, y: ly, w: 10, d: 10, h: idx % 2 ? 34 : 13,
                reqR: 13, mass: 8, pts: 30,
                side: idx % 2 ? '#475569' : '#ef4444', sideDark: '#1e293b',
                top: idx % 2 ? '#fef08a' : '#fca5a5'
              });
            }
          });
          for (let k = 0; k < 4; k++) {
            const side = k % 2 === 0;
            const px = side ? bx + 18 + Math.random() * (bw - 36) : bx + (Math.random() > 0.5 ? 7 : bw - 7);
            const py = side ? by + (Math.random() > 0.5 ? 7 : bh - 7) : by + 18 + Math.random() * (bh - 36);
            props.push({
              kind: 'cone', tier: 1, x: px, y: py, w: 10, d: 10, h: 12,
              reqR: 11, mass: 6, pts: 25, side: '#f97316', sideDark: '#c2410c', top: '#ffffff'
            });
          }
          spawnPedestrian(bx + bw / 2, by + 6);
          spawnPedestrian(bx + 6, by + bh / 2);
        }
      }
    }

    for (let i = 0; i < 50; i++) spawnVehicle();
    for (let c = 0; c < 6; c++) spawnFrenzyCrate();
  }

  function spawnFrenzyCrate() {
    crates.push({
      x: 220 + Math.random() * (WORLD - 440),
      y: 220 + Math.random() * (WORLD - 440),
      r: 17, pulse: Math.random() * 6.28
    });
  }

  function spawnPedestrian(x, y) {
    const outfit = ['#f43f5e', '#3b82f6', '#eab308', '#8b5cf6', '#10b981', '#ec4899'][Math.floor(Math.random() * 6)];
    const hair = ['#1e293b', '#78350f', '#f59e0b', '#92400e'][Math.floor(Math.random() * 4)];
    props.push({
      kind: 'person', tier: 1, x, y, w: 11, d: 11, h: 15,
      reqR: 11, mass: 8, pts: 30, side: outfit, sideDark: hair, top: '#fed7aa',
      phase: Math.random() * 6.28,
      vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30
    });
  }

  function spawnVehicle() {
    const horiz = Math.random() > 0.5;
    const laneIdx = 1 + Math.floor(Math.random() * (Math.floor(WORLD / BLOCK) - 1));
    const dir = Math.random() > 0.5 ? 1 : -1;
    const roll = Math.random();
    const vType = roll < 0.2 ? 'bus' : (roll < 0.36 ? 'police' : (roll < 0.54 ? 'taxi' : 'car'));

    const laneOffset = dir * 22;
    const x = horiz ? 80 + Math.random() * (WORLD - 160) : laneIdx * BLOCK + laneOffset;
    const y = horiz ? laneIdx * BLOCK + laneOffset : 80 + Math.random() * (WORLD - 160);

    let pal;
    if (vType === 'bus') pal = ['#ef4444', '#991b1b', '#fca5a5'];
    else if (vType === 'police') pal = ['#1e293b', '#0f172a', '#f8fafc'];
    else if (vType === 'taxi') pal = ['#facc15', '#ca8a04', '#fef08a'];
    else {
      const cols = [
        ['#ef4444', '#b91c1c', '#f87171'],
        ['#2563eb', '#1e40af', '#60a5fa'],
        ['#10b981', '#047857', '#34d399'],
        ['#f97316', '#c2410c', '#fb923c'],
        ['#f8fafc', '#cbd5e1', '#ffffff']
      ];
      pal = cols[Math.floor(Math.random() * cols.length)];
    }

    const speed = vType === 'bus' ? 70 : (vType === 'police' ? 148 : (98 + Math.random() * 42));
    const len = vType === 'bus' ? 54 : 34;
    const wid = vType === 'bus' ? 23 : 19;

    props.push({
      kind: vType, tier: vType === 'bus' ? 3 : 2,
      x, y, horiz, dir,
      w: horiz ? len : wid, d: horiz ? wid : len,
      h: vType === 'bus' ? 24 : 14,
      reqR: vType === 'bus' ? 34 : 24,
      mass: vType === 'bus' ? 56 : 26,
      pts: vType === 'bus' ? 200 : (vType === 'police' ? 140 : 100),
      side: pal[0], sideDark: pal[1], top: pal[2],
      vx: horiz ? dir * speed : 0,
      vy: horiz ? 0 : dir * speed
    });
  }

  function createHole(name, x, y, skin, isPlayer) {
    return {
      name, x, y, vx: 0, vy: 0,
      r: 23, targetR: 23, mass: 0, score: 0, eaten: 0,
      combo: 0, comboTimer: 0, boost: 100, boosting: false,
      frenzyTimer: 0, skin, isPlayer, alive: true, respawnTimer: 0,
      aiAngle: Math.random() * Math.PI * 2, aiThink: 0
    };
  }

  function initMenuDemo() {
    buildCity();
    holes = [
      createHole('DEMO', WORLD / 2 - 40, WORLD / 2 + 20, SKINS[0], false),
      createHole('RIVAL', WORLD / 2 + 260, WORLD / 2 - 160, SKINS[1], false)
    ];
    holes[0].r = holes[0].targetR = 46; holes[0].mass = 75;
    holes[1].r = holes[1].targetR = 38; holes[1].mass = 45;
  }

  function startMatch(mode) {
    gameMode = mode;
    gameState = 'playing';
    timeLeft = 120;
    shake = 0;
    bannerTimer = 0;
    playerTierIdx = 0;
    particles = [];
    floatTexts = [];
    buildCity();

    player = createHole('YOU', WORLD / 2, WORLD / 2, selectedSkin, true);
    holes = [player];

    for (let i = 0; i < AI_NAMES.length; i++) {
      const ang = (i / AI_NAMES.length) * Math.PI * 2;
      const dist = 540 + Math.random() * 520;
      const hx = Math.max(180, Math.min(WORLD - 180, WORLD / 2 + Math.cos(ang) * dist));
      const hy = Math.max(180, Math.min(WORLD - 180, WORLD / 2 + Math.sin(ang) * dist));
      holes.push(createHole(AI_NAMES[i], hx, hy, SKINS[(i + 1) % SKINS.length], false));
    }

    camX = player.x; camY = player.y; camZoom = 1.16;
    overlayStart.classList.add('hidden');
    overlayEnd.classList.add('hidden');
    hud.classList.remove('hidden');
    hudBanner.classList.add('hidden');
    firstRunTip.style.opacity = '1';
    hudTimer.classList.remove('urgent');
    hudTimer.textContent = mode === 'timed' ? '02:00' : 'SANDBOX';
  }

  function endMatch() {
    gameState = 'ended';
    AudioFX.end();
    saveBest(player.score);

    const sorted = [...holes].sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex(h => h.isPlayer) + 1;
    const titles = ['#1 CITY ANNIHILATOR', '#2 GRAVITY TITAN', '#3 VOID HUNTER'];
    document.getElementById('end-rank').textContent = titles[rank - 1] || `#${rank} BLACK HOLE`;
    document.getElementById('end-score').textContent = player.score.toLocaleString();
    document.getElementById('end-eaten').textContent = String(player.eaten);
    document.getElementById('end-size').textContent = `${(player.r * 0.16).toFixed(1)}m`;

    hud.classList.add('hidden');
    overlayEnd.classList.remove('hidden');
  }

  function growHole(h, massGain, ptsGain) {
    h.mass += massGain;
    h.eaten += 1;
    h.combo += 1;
    h.comboTimer = 1.7;
    const mult = (1 + Math.min(h.combo, 12) * 0.12) * (h.frenzyTimer > 0 ? 1.5 : 1);
    const totalPts = Math.round(ptsGain * mult);
    h.score += totalPts;
    h.targetR = Math.min(185, 23 + Math.sqrt(h.mass) * 2.55);
    return totalPts;
  }

  function spawnDust(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 155;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 2.8 + Math.random() * 4.8, life: 0.35 + Math.random() * 0.3, maxLife: 0.65, color
      });
    }
  }

  function update(dt) {
    worldTime += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) hudBanner.classList.add('hidden');
    }

    for (const c of clouds) {
      c.x += c.speed * dt;
      c.y += c.speed * 0.35 * dt;
      if (c.x - c.rx > WORLD) c.x = -c.rx;
      if (c.y - c.ry > WORLD) c.y = -c.ry;
    }

    for (const p of props) {
      if (p.vx || p.vy) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'person') {
          if (p.x < 60 || p.x > WORLD - 60) p.vx *= -1;
          if (p.y < 60 || p.y > WORLD - 60) p.vy *= -1;
        } else {
          if (p.x < 40) p.x = WORLD - 40;
          if (p.x > WORLD - 40) p.x = 40;
          if (p.y < 40) p.y = WORLD - 40;
          if (p.y > WORLD - 40) p.y = 40;
        }
      }
    }

    if (gameState === 'playing' && gameMode === 'timed') {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; endMatch(); return; }
      const m = Math.floor(timeLeft / 60), s = Math.floor(timeLeft % 60);
      hudTimer.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      hudTimer.classList.toggle('urgent', timeLeft <= 15);
    }

    if (props.length < 195) {
      spawnVehicle();
      spawnPedestrian(160 + Math.random() * (WORLD - 320), 160 + Math.random() * (WORLD - 320));
    }
    if (crates.length < 5 && Math.random() < 0.015) spawnFrenzyCrate();

    for (const h of holes) {
      if (!h.alive) {
        h.respawnTimer -= dt;
        if (h.respawnTimer <= 0) {
          h.alive = true;
          h.x = 200 + Math.random() * (WORLD - 400);
          h.y = 200 + Math.random() * (WORLD - 400);
          h.r = h.targetR = 23;
          h.mass = Math.max(0, h.mass * 0.25);
        }
        continue;
      }

      h.r += (h.targetR - h.r) * Math.min(1, dt * 6);
      if (h.frenzyTimer > 0) h.frenzyTimer = Math.max(0, h.frenzyTimer - dt);
      if (h.comboTimer > 0) { h.comboTimer -= dt; if (h.comboTimer <= 0) h.combo = 0; }

      const baseSpeed = 238 + Math.min(132, h.r * 0.72);
      let dx = 0, dy = 0;

      if (h.isPlayer && gameState === 'playing') {
        const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        const ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
        if (kx || ky) {
          const l = Math.hypot(kx, ky); dx = kx / l; dy = ky / l;
        } else {
          const mx = mouseX - W / 2, my = mouseY - H / 2, d = Math.hypot(mx, my);
          if (d > 14) { const f = Math.min(1, (d - 14) / 110); dx = (mx / d) * f; dy = (my / d) * f; }
        }
        h.boosting = (mouseDown || keys.Space) && h.boost > 4;
        if (h.boosting) h.boost = Math.max(0, h.boost - 42 * dt);
        else h.boost = Math.min(100, h.boost + 25 * dt);
      } else {
        h.aiThink -= dt;
        if (h.aiThink <= 0) {
          h.aiThink = 0.45 + Math.random() * 0.38;
          let handled = false;
          if (gameState === 'playing') {
            for (const other of holes) {
              if (other === h || !other.alive) continue;
              const d = Math.hypot(other.x - h.x, other.y - h.y);
              if (other.r > h.r * 1.15 && d < 320) { h.aiAngle = Math.atan2(h.y - other.y, h.x - other.x); handled = true; break; }
              if (h.r > other.r * 1.18 && d < 340) { h.aiAngle = Math.atan2(other.y - h.y, other.x - h.x); handled = true; break; }
            }
          }
          if (!handled) {
            let bestSc = -9999;
            for (let k = 0; k < 24; k++) {
              const p = props[Math.floor(Math.random() * props.length)];
              if (!p || p.reqR > h.r * 0.96) continue;
              const sc = p.pts * 2 - Math.hypot(p.x - h.x, p.y - h.y);
              if (sc > bestSc) { bestSc = sc; h.aiAngle = Math.atan2(p.y - h.y, p.x - h.x); }
            }
          }
        }
        dx = Math.cos(h.aiAngle) * 0.85; dy = Math.sin(h.aiAngle) * 0.85;
      }

      const speed = baseSpeed * (h.boosting ? 1.52 : 1) * (h.frenzyTimer > 0 ? 1.15 : 1);
      h.vx += (dx * speed - h.vx) * Math.min(1, dt * 10);
      h.vy += (dy * speed - h.vy) * Math.min(1, dt * 10);
      h.x = Math.max(h.r + 14, Math.min(WORLD - h.r - 14, h.x + h.vx * dt));
      h.y = Math.max(h.r + 14, Math.min(WORLD - h.r - 14, h.y + h.vy * dt));

      if (gameState === 'playing') {
        for (let i = crates.length - 1; i >= 0; i--) {
          const cr = crates[i];
          if (Math.hypot(cr.x - h.x, cr.y - h.y) < h.r + cr.r) {
            crates.splice(i, 1);
            h.frenzyTimer = 7.5; h.boost = 100;
            spawnDust(cr.x, cr.y, '#facc15', 18);
            if (h.isPlayer) {
              AudioFX.frenzy(); shake = 8;
              showAlert('MAGNET FRENZY! 2x SUCTION FOR 7s', 3.0);
              floatTexts.push({ x: h.x, y: h.y - h.r - 12, text: 'MAGNET FRENZY!', color: '#facc15', life: 1.2, maxLife: 1.2 });
            }
          }
        }
      }

      const pullR = h.r * (h.frenzyTimer > 0 ? 2.15 : 1.08) * (h.boosting ? 1.32 : 1);
      for (let i = props.length - 1; i >= 0; i--) {
        const p = props[i];
        if (p.reqR > h.r) continue;
        if (Math.hypot(p.x - h.x, p.y - h.y) < pullR) {
          props.splice(i, 1);
          fallingProps.push({ ...p, hole: h, t: 0, spin: (Math.random() > 0.5 ? 1 : -1) * 4.5 });
          const pts = growHole(h, p.mass, p.pts);
          if (h.isPlayer && gameState === 'playing') {
            AudioFX.eat(p.tier, h.combo);
            shake = Math.max(shake, p.tier >= 5 ? 9 : (p.tier >= 3 ? 3.5 : 1.2));
            spawnDust(p.x, p.y, p.top, p.tier >= 4 ? 14 : 5);
            if (h.eaten >= 4) firstRunTip.style.opacity = '0';

            const newTier = getTierForRadius(h.targetR);
            if (newTier > playerTierIdx) {
              playerTierIdx = newTier;
              AudioFX.tierUp(); shake = 10;
              showAlert(`SIZE UP! ${TIERS[newTier].unlock}`, 2.6);
            }
            if (p.tier >= 3 || h.combo % 4 === 0) {
              floatTexts.push({
                x: h.x + (Math.random() - 0.5) * 28,
                y: h.y - h.r * 0.65,
                text: p.tier >= 5 ? `SKYSCRAPER +${pts}` : `+${pts}`,
                color: p.tier >= 4 ? '#facc15' : '#ffffff',
                life: 0.9, maxLife: 0.9
              });
            }
          }
        }
      }
    }

    if (gameState === 'playing') {
      for (const big of holes) {
        if (!big.alive) continue;
        for (const small of holes) {
          if (big === small || !small.alive) continue;
          if (big.r > small.r * 1.15 && Math.hypot(big.x - small.x, big.y - small.y) < big.r * 0.85) {
            small.alive = false; small.respawnTimer = 4.0;
            const bonus = Math.round(650 + small.r * 26);
            growHole(big, small.mass * 0.4 + 190, bonus);
            spawnDust(small.x, small.y, small.skin.ring1, 26);
            if (big.isPlayer || small.isPlayer) {
              AudioFX.takedown(); shake = 13;
              showAlert(big.isPlayer ? `SWALLOWED ${small.name}! +${bonus}` : `SWALLOWED BY ${big.name}! RESPAWNING...`, 2.5);
            }
          }
        }
      }
    }

    for (let i = fallingProps.length - 1; i >= 0; i--) {
      const f = fallingProps[i];
      f.t += dt * 3.8;
      f.x += (f.hole.x - f.x) * Math.min(1, dt * 11);
      f.y += (f.hole.y - f.y) * Math.min(1, dt * 11);
      if (f.t >= 1) fallingProps.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.92; pt.vy *= 0.92; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y -= 42 * dt; ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    if (gameState === 'playing' && player) {
      camX += (player.x - camX) * Math.min(1, dt * 8);
      camY += (player.y - camY) * Math.min(1, dt * 8);
      const desiredZoom = Math.max(0.46, Math.min(1.18, 1.38 - (player.r - 23) * 0.0056));
      camZoom += (desiredZoom - camZoom) * Math.min(1, dt * 3.2);

      const tObj = TIERS[playerTierIdx];
      const pct = Math.max(0, Math.min(100, ((player.r - tObj.minR) / Math.max(1, tObj.nextR - tObj.minR)) * 100));
      hudScore.textContent = player.score.toLocaleString();
      hudSize.textContent = `${(player.r * 0.16).toFixed(1)}m`;
      hudTierName.textContent = `LVL ${tObj.lv} · ${tObj.name}`;
      hudTierFill.style.width = `${pct}%`;
      hudBoost.style.width = `${player.boost}%`;

      const ranked = [...holes].sort((a, b) => b.score - a.score).slice(0, 5);
      lbList.innerHTML = ranked.map((h, i) => `
        <li class="lb-row${h.isPlayer ? ' you' : ''}">
          <span>${i + 1}. ${h.name}</span>
          <span>${h.score.toLocaleString()}</span>
        </li>
      `).join('');
      drawRadar();
    } else if (holes[0]) {
      camX += (holes[0].x - camX) * Math.min(1, dt * 3);
      camY += (holes[0].y - camY) * Math.min(1, dt * 3);
      camZoom = 0.94;
    }
  }

  function drawRadar() {
    const rw = radarCanvas.width, rh = radarCanvas.height;
    rctx.clearRect(0, 0, rw, rh);
    rctx.fillStyle = '#1e293b';
    rctx.fillRect(0, 0, rw, rh);
    rctx.strokeStyle = 'rgba(148,163,184,0.18)';
    rctx.lineWidth = 1;
    for (let i = 1; i < 7; i++) {
      const p = (i / 7) * rw;
      rctx.beginPath(); rctx.moveTo(p, 0); rctx.lineTo(p, rh); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(0, p); rctx.lineTo(rw, p); rctx.stroke();
    }
    rctx.fillStyle = '#facc15';
    for (const c of crates) { rctx.beginPath(); rctx.arc((c.x / WORLD) * rw, (c.y / WORLD) * rh, 3, 0, Math.PI * 2); rctx.fill(); }
    for (const h of holes) {
      if (!h.alive) continue;
      rctx.fillStyle = h.isPlayer ? '#ffffff' : ((player && player.r > h.r * 1.15) ? '#4ade80' : '#fb7185');
      rctx.beginPath(); rctx.arc((h.x / WORLD) * rw, (h.y / WORLD) * rh, h.isPlayer ? 4.5 : 3.5, 0, Math.PI * 2); rctx.fill();
    }
  }

  // ==================== STUDIO DIORAMA RENDERER ====================
  function drawCityGround() {
    // Warm architectural limestone & sunlit concrete blocks
    ctx.fillStyle = '#f2ece1';
    ctx.fillRect(0, 0, WORLD, WORLD);

    // Downtown architectural tile plazas
    for (const pl of plazas) {
      ctx.fillStyle = '#e8dfd1';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.strokeStyle = 'rgba(148, 134, 114, 0.25)';
      ctx.lineWidth = 1.5;
      for (let x = pl.x + 36; x < pl.x + pl.w; x += 36) {
        ctx.beginPath(); ctx.moveTo(x, pl.y); ctx.lineTo(x, pl.y + pl.h); ctx.stroke();
      }
      for (let y = pl.y + 36; y < pl.y + pl.h; y += 36) {
        ctx.beginPath(); ctx.moveTo(pl.x, y); ctx.lineTo(pl.x + pl.w, y); ctx.stroke();
      }
    }

    // Crisp elevated sidewalk bevel curbs
    ctx.strokeStyle = '#c9bfae';
    ctx.lineWidth = 4;
    for (let gx = 0; gx < WORLD; gx += BLOCK) {
      for (let gy = 0; gy < WORLD; gy += BLOCK) {
        ctx.strokeRect(gx + ROAD_W / 2 + 2, gy + ROAD_W / 2 + 2, BLOCK - ROAD_W - 4, BLOCK - ROAD_W - 4);
      }
    }

    // Deep slate boulevards with warm edge curbs
    ctx.fillStyle = '#334155';
    for (let x = 0; x <= WORLD; x += BLOCK) ctx.fillRect(x - ROAD_W / 2, 0, ROAD_W, WORLD);
    for (let y = 0; y <= WORLD; y += BLOCK) ctx.fillRect(0, y - ROAD_W / 2, WORLD, ROAD_W);

    // Crisp green bike lanes along road shoulders!
    ctx.fillStyle = 'rgba(34, 197, 94, 0.24)';
    for (let x = 0; x <= WORLD; x += BLOCK) {
      ctx.fillRect(x - ROAD_W / 2 + 3, 0, 9, WORLD);
      ctx.fillRect(x + ROAD_W / 2 - 12, 0, 9, WORLD);
    }
    for (let y = 0; y <= WORLD; y += BLOCK) {
      ctx.fillRect(0, y - ROAD_W / 2 + 3, WORLD, 9);
      ctx.fillRect(0, y + ROAD_W / 2 - 12, WORLD, 9);
    }

    // Zebra Crosswalks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let x = BLOCK; x < WORLD; x += BLOCK) {
      for (let y = BLOCK; y < WORLD; y += BLOCK) {
        for (let s = -32; s <= 32; s += 13) {
          ctx.fillRect(x + s - 3, y - ROAD_W / 2 - 15, 6, 13);
          ctx.fillRect(x + s - 3, y + ROAD_W / 2 + 2, 6, 13);
          ctx.fillRect(x - ROAD_W / 2 - 15, y + s - 3, 13, 6);
          ctx.fillRect(x + ROAD_W / 2 + 2, y + s - 3, 13, 6);
        }
      }
    }

    // Warm yellow dashed avenue center lines
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([18, 18]);
    ctx.beginPath();
    for (let x = BLOCK; x < WORLD; x += BLOCK) { ctx.moveTo(x, 0); ctx.lineTo(x, WORLD); }
    for (let y = BLOCK; y < WORLD; y += BLOCK) { ctx.moveTo(0, y); ctx.lineTo(WORLD, y); }
    ctx.stroke();
    ctx.setLineDash([]);

    // Lush Manicured Botanical Parks + Animated Shimmering Ponds!
    for (const pk of parks) {
      ctx.fillStyle = '#6ee7a8';
      ctx.beginPath(); ctx.roundRect(pk.x + 8, pk.y + 8, pk.w - 16, pk.h - 16, 16); ctx.fill();

      // Subtle lawn mowing stripes
      ctx.save();
      ctx.beginPath(); ctx.roundRect(pk.x + 8, pk.y + 8, pk.w - 16, pk.h - 16, 16); ctx.clip();
      ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
      for (let sx = pk.x; sx < pk.x + pk.w; sx += 32) {
        ctx.fillRect(sx, pk.y, 16, pk.h);
      }
      ctx.restore();

      // Sand footpaths
      ctx.fillStyle = '#ede0c8';
      ctx.fillRect(pk.x + pk.w / 2 - 11, pk.y + 10, 22, pk.h - 20);
      ctx.fillRect(pk.x + 10, pk.y + pk.h / 2 - 11, pk.w - 20, 22);

      // Animated shimmering park pond with wooden footbridge!
      if (pk.hasPond) {
        const px = pk.x + pk.w / 2;
        const py = pk.y + pk.h / 2;
        ctx.fillStyle = '#e2d5be';
        ctx.beginPath(); ctx.ellipse(px, py, 66, 48, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.ellipse(px, py, 59, 41, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath(); ctx.ellipse(px + 4, py + 4, 48, 32, 0, 0, Math.PI * 2); ctx.fill();
        // Animated water ripple
        const rr = 10 + ((worldTime * 16) % 24);
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, 0.65 - rr / 38)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(px - 16, py - 6, rr, rr * 0.65, 0, 0, Math.PI * 2); ctx.stroke();
        // Wooden footbridge
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.fillRect(px - 13, py - 46, 26, 92);
        ctx.strokeRect(px - 13, py - 46, 26, 92);
      }
    }

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, WORLD - 14, WORLD - 14);
  }

  // Draw an extruded 3D side wall quadrilateral WITH crisp perspective-mapped lit windows!
  function drawFacadeQuad(ax, ay, bx, by, tbx, tby, tax, tay, baseColor, winColor, cols, rows) {
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(tbx, tby); ctx.lineTo(tax, tay);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (!winColor || cols <= 0 || rows <= 0) return;
    ctx.fillStyle = winColor;
    ctx.globalAlpha = 0.72;
    for (let r = 0; r < rows; r++) {
      const v0 = (r + 0.22) / rows;
      const v1 = (r + 0.72) / rows;
      for (let c = 0; c < cols; c++) {
        const u0 = (c + 0.18) / cols;
        const u1 = (c + 0.82) / cols;
        const interp = (u, v) => {
          const btmX = ax + (bx - ax) * u, btmY = ay + (by - ay) * u;
          const topX = tax + (tbx - tax) * u, topY = tay + (tby - tay) * u;
          return [btmX + (topX - btmX) * v, btmY + (topY - btmY) * v];
        };
        const p1 = interp(u0, v0), p2 = interp(u1, v0), p3 = interp(u1, v1), p4 = interp(u0, v1);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawExtrudedBox(x1, y1, x2, y2, tx1, ty1, tx2, ty2, sideCol, darkCol, topCol, winCol, cols, rows) {
    // Bottom visible facade
    if (ty2 < y2 || true) {
      if (ty2 < y2) drawFacadeQuad(x1, y2, x2, y2, tx2, ty2, tx1, ty2, sideCol, winCol, cols, rows);
    }
    if (ty1 > y1) {
      drawFacadeQuad(x1, y1, x2, y1, tx2, ty1, tx1, ty1, sideCol, winCol, cols, rows);
    }
    if (tx1 > x1) {
      drawFacadeQuad(x1, y1, x1, y2, tx1, ty2, tx1, ty1, darkCol, winCol, Math.max(2, cols - 1), rows);
    }
    if (tx2 < x2) {
      drawFacadeQuad(x2, y1, x2, y2, tx2, ty2, tx2, ty1, darkCol, winCol, Math.max(2, cols - 1), rows);
    }
    // Roof slab
    ctx.fillStyle = topCol;
    ctx.fillRect(tx1, ty1, tx2 - tx1, ty2 - ty1);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(tx1, ty1, tx2 - tx1, ty2 - ty1);
  }

  function draw3DProp(p, scale = 1, fallT = 0) {
    let wobX = 0, wobY = 0;
    if (gameState === 'playing' && player && scale === 1 && p.reqR <= player.r) {
      const d = Math.hypot(p.x - player.x, p.y - player.y);
      if (d < player.r * 2.2) {
        const pull = (1 - d / (player.r * 2.2)) * 5;
        wobX = Math.sin(worldTime * 32 + p.x) * pull;
        wobY = Math.cos(worldTime * 32 + p.y) * pull;
      }
    }

    const px = p.x + wobX;
    const py = p.y + wobY;
    const hw = (p.w * scale) / 2;
    const hd = (p.d * scale) / 2;
    const hh = p.h * scale;

    const persp = 0.00058;
    const ox = (px - camX) * hh * persp;
    const oy = (py - camY) * hh * persp - hh * 0.26;

    // 45° golden-hour directional ground shadow
    const shX = hh * 0.34;
    const shY = hh * 0.26;

    // 1. MULTI-PUFF STYLIZED TREES (Emerald Oak & Pink Sakura!)
    if (p.kind === 'tree') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath(); ctx.ellipse(px + shX * 0.55, py + shY * 0.55, hw * 1.25, hw * 0.95, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 6 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ox * 0.72, py + oy * 0.72); ctx.stroke();

      const cx = px + ox * 0.85, cy = py + oy * 0.85;
      // 4 shaded foliage lobes + sunlit top puff!
      const puffs = [[-0.45, 0.25, 0.72], [0.45, 0.22, 0.7], [-0.28, -0.35, 0.68], [0.32, -0.3, 0.65]];
      ctx.fillStyle = p.sideDark;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      for (const [dx, dy, sr] of puffs) {
        ctx.beginPath(); ctx.arc(cx + dx * hw, cy + dy * hw, hw * sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = p.side;
      ctx.beginPath(); ctx.arc(cx, cy, hw * 0.86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.top;
      ctx.beginPath(); ctx.arc(cx - hw * 0.18, cy - hw * 0.2, hw * 0.52, 0, Math.PI * 2); ctx.fill();
      return;
    }

    // 2. ANIMATED WALKING PEDESTRIANS
    if (p.kind === 'person') {
      const stride = Math.sin(worldTime * 11 + (p.phase || 0)) * 2.5 * scale;
      ctx.fillStyle = 'rgba(15,23,42,0.18)';
      ctx.beginPath(); ctx.ellipse(px + 3, py + 4, hw * 0.9, hw * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      // Shoulders / Jacket
      ctx.fillStyle = p.side;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(px, py + stride * 0.3, hw, hw * 0.72, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Head + Hair cap
      ctx.fillStyle = p.top;
      ctx.beginPath(); ctx.arc(px + ox * 0.9, py + oy * 0.9, hw * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = p.sideDark;
      ctx.beginPath(); ctx.arc(px + ox * 0.9, py + oy * 0.9 - 1.5 * scale, hw * 0.45, Math.PI, Math.PI * 2); ctx.fill();
      return;
    }

    // 3. PATIO UMBRELLA (8-slice colorful beach/café parasol!)
    if (p.kind === 'umbrella') {
      ctx.fillStyle = 'rgba(15,23,42,0.18)';
      ctx.beginPath(); ctx.arc(px + 5, py + 5, hw * 1.05, 0, Math.PI * 2); ctx.fill();
      const ux = px + ox, uy = py + oy;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? p.side : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(ux, uy);
        ctx.arc(ux, uy, hw * 1.08, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(ux, uy, hw * 1.08, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(ux, uy, 2.8 * scale, 0, Math.PI * 2); ctx.fill();
      return;
    }

    // 4. CONES, HYDRANTS, STREET LAMPS
    if (p.kind === 'cone' || p.kind === 'hydrant' || p.kind === 'lamp') {
      ctx.fillStyle = 'rgba(15,23,42,0.18)';
      ctx.beginPath(); ctx.ellipse(px + shX * 0.45, py + shY * 0.45, hw, hw * 0.65, 0, 0, Math.PI * 2); ctx.fill();
      if (p.kind === 'lamp') {
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 3.5 * scale;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ox, py + oy); ctx.stroke();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
        ctx.beginPath(); ctx.arc(px + ox, py + oy, 11 * scale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px + ox, py + oy, 5 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = p.side; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(px, py, hw, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = p.top;
        ctx.beginPath(); ctx.arc(px + ox, py + oy, hw * 0.55, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }

    // 5. DETAILED STYLIZED VEHICLES (Cars, Yellow Taxis, Flashing Police Cruisers, Buses!)
    if (p.kind === 'car' || p.kind === 'taxi' || p.kind === 'police' || p.kind === 'bus') {
      const x1 = px - hw, y1 = py - hd, x2 = px + hw, y2 = py + hd;
      const tx1 = x1 + ox * 0.75, ty1 = y1 + oy * 0.75;
      const tx2 = x2 + ox * 0.75, ty2 = y2 + oy * 0.75;

      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath(); ctx.roundRect(x1 + 5, y1 + 5, hw * 2, hd * 2, 5); ctx.fill();

      // Headlight beam cone!
      ctx.save();
      ctx.fillStyle = 'rgba(254, 249, 195, 0.24)';
      ctx.beginPath();
      if (p.horiz) {
        const fx = p.dir > 0 ? x2 : x1;
        ctx.moveTo(fx, y1 + 3); ctx.lineTo(fx + p.dir * 26 * scale, y1 - 8 * scale);
        ctx.lineTo(fx + p.dir * 26 * scale, y2 + 8 * scale); ctx.lineTo(fx, y2 - 3);
      } else {
        const fy = p.dir > 0 ? y2 : y1;
        ctx.moveTo(x1 + 3, fy); ctx.lineTo(x1 - 8 * scale, fy + p.dir * 26 * scale);
        ctx.lineTo(x2 + 8 * scale, fy + p.dir * 26 * scale); ctx.lineTo(x2 - 3, fy);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // Lower car chassis
      ctx.fillStyle = p.side;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(x1, y1, hw * 2, hd * 2, 5 * scale); ctx.fill(); ctx.stroke();

      // Upper cabin + windshields
      const insetX = p.horiz ? hw * 0.24 : hw * 0.14;
      const insetY = p.horiz ? hd * 0.14 : hd * 0.24;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(tx1 + insetX * 0.4, ty1 + insetY * 0.4, (tx2 - tx1) - insetX * 0.8, (ty2 - ty1) - insetY * 0.8, 4 * scale);
      ctx.fill();

      ctx.fillStyle = p.top;
      ctx.beginPath();
      ctx.roundRect(tx1 + insetX, ty1 + insetY, (tx2 - tx1) - insetX * 2, (ty2 - ty1) - insetY * 2, 3 * scale);
      ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2; ctx.stroke();

      // Police flashing red/blue lightbar OR Taxi yellow roof sign!
      if (p.kind === 'police') {
        const flash = Math.floor(worldTime * 10) % 2 === 0;
        const cx = (tx1 + tx2) / 2, cy = (ty1 + ty2) / 2;
        ctx.fillStyle = flash ? '#ef4444' : '#3b82f6';
        ctx.beginPath(); ctx.arc(cx - 3 * scale, cy, 4.5 * scale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = flash ? '#3b82f6' : '#ef4444';
        ctx.beginPath(); ctx.arc(cx + 3 * scale, cy, 4.5 * scale, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'taxi') {
        const cx = (tx1 + tx2) / 2, cy = (ty1 + ty2) / 2;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 4 * scale, cy - 3 * scale, 8 * scale, 6 * scale);
      }
      return;
    }

    // 6. ARCHITECTURAL 3D BUILDINGS (Skyscrapers, Apartments, Gable Houses, Striped Cafés, Fountains)
    const x1 = px - hw, y1 = py - hd, x2 = px + hw, y2 = py + hd;
    const tx1 = x1 + ox, ty1 = y1 + oy, tx2 = x2 + ox, ty2 = y2 + oy;

    // Angled golden-hour directional cast shadow!
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x1, y2); ctx.lineTo(x2, y2); ctx.lineTo(x2, y1);
    ctx.lineTo(x2 + shX, y1 + shY); ctx.lineTo(x2 + shX, y2 + shY); ctx.lineTo(x1 + shX, y2 + shY);
    ctx.closePath();
    ctx.fill();

    if (p.kind === 'skyscraper') {
      // Main tall glass tower with perspective-mapped illuminated window grid!
      drawExtrudedBox(x1, y1, x2, y2, tx1, ty1, tx2, ty2, p.side, p.sideDark, p.top, p.win, 4, 7);

      // Stepped Upper Penthouse Tier!
      const phW = (tx2 - tx1) * 0.66;
      const phH = (ty2 - ty1) * 0.66;
      const phX1 = (tx1 + tx2) / 2 - phW / 2;
      const phY1 = (ty1 + ty2) / 2 - phH / 2;
      const phOx = ox * 0.22, phOy = oy * 0.22;
      drawExtrudedBox(phX1, phY1, phX1 + phW, phY1 + phH,
        phX1 + phOx, phY1 + phOy, phX1 + phW + phOx, phY1 + phH + phOy,
        p.side, p.sideDark, '#e2e8f0', p.win, 3, 2);

      const rcx = phX1 + phW / 2 + phOx, rcy = phY1 + phH / 2 + phOy;
      if (p.hasHelipad) {
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rcx, rcy, Math.min(phW, phH) * 0.34, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = `900 ${Math.max(8, Math.round(13 * scale))}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('H', rcx, rcy + 1);
      } else if (p.hasSpire) {
        // Steel tower spire + blinking red aviation beacon!
        const spX = rcx + ox * 0.25, spY = rcy + oy * 0.25 - 12 * scale;
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.6 * scale;
        ctx.beginPath(); ctx.moveTo(rcx, rcy); ctx.lineTo(spX, spY); ctx.stroke();
        if (Math.sin(worldTime * 5 + p.x) > 0) {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(spX, spY, 3.8 * scale, 0, Math.PI * 2); ctx.fill();
        }
      }
      return;
    }

    if (p.kind === 'apartment') {
      drawExtrudedBox(x1, y1, x2, y2, tx1, ty1, tx2, ty2, p.side, p.sideDark, p.top, p.win, 3, 4);
      // Recessed roof gravel + solar panels or AC vents
      ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(tx1 + 6 * scale, ty1 + 6 * scale, (tx2 - tx1) - 12 * scale, (ty2 - ty1) - 12 * scale);
      if (p.hasSolar) {
        ctx.fillStyle = '#1e3a8a';
        ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 1;
        ctx.fillRect(tx1 + 10 * scale, ty1 + 10 * scale, 18 * scale, 12 * scale);
        ctx.strokeRect(tx1 + 10 * scale, ty1 + 10 * scale, 18 * scale, 12 * scale);
      } else {
        ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(tx2 - 14 * scale, ty2 - 14 * scale, 6 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      return;
    }

    if (p.kind === 'house') {
      // Warm walls + 3D Pitched Gable Roof!
      drawExtrudedBox(x1, y1, x2, y2, tx1, ty1, tx2, ty2, p.side, p.sideDark, p.top, '#fef08a', 2, 1);
      const midY = (ty1 + ty2) / 2;
      const ridgeX1 = tx1 + ox * 0.25, ridgeX2 = tx2 + ox * 0.25;
      const ridgeY = midY + oy * 0.25 - 6 * scale;

      ctx.fillStyle = p.roofLight;
      ctx.beginPath(); ctx.moveTo(tx1, ty1); ctx.lineTo(tx2, ty1); ctx.lineTo(ridgeX2, ridgeY); ctx.lineTo(ridgeX1, ridgeY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = p.roofDark;
      ctx.beginPath(); ctx.moveTo(tx1, ty2); ctx.lineTo(tx2, ty2); ctx.lineTo(ridgeX2, ridgeY); ctx.lineTo(ridgeX1, ridgeY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
      ctx.strokeRect(tx1, ty1, tx2 - tx1, ty2 - ty1);
      ctx.beginPath(); ctx.moveTo(ridgeX1, ridgeY); ctx.lineTo(ridgeX2, ridgeY); ctx.stroke();
      return;
    }

    if (p.kind === 'cafe') {
      drawExtrudedBox(x1, y1, x2, y2, tx1, ty1, tx2, ty2, p.side, p.sideDark, p.top, '#fef08a', 2, 1);
      // Striped café roof awning
      ctx.fillStyle = '#ffffff';
      const rw = tx2 - tx1, rh = ty2 - ty1;
      for (let s = 4 * scale; s < rw - 5 * scale; s += 10 * scale) {
        ctx.fillRect(tx1 + s, ty1 + 3 * scale, 5 * scale, rh - 6 * scale);
      }
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.8;
      ctx.strokeRect(tx1, ty1, rw, rh);
      return;
    }

    // Default (Fountain / Bench)
    drawExtrudedBox(x1, y1, x2, y2, tx1, ty1, tx2, ty2, p.side, p.sideDark, p.top, null, 0, 0);
    if (p.kind === 'fountain') {
      const fcx = (tx1 + tx2) / 2, fcy = (ty1 + ty2) / 2;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(fcx, fcy, hw * 0.56, 0, Math.PI * 2); ctx.fill();
      const jet = 5 + Math.sin(worldTime * 8) * 3;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(fcx, fcy, jet * scale, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawCrate(cr) {
    const bob = Math.sin(worldTime * 5 + cr.pulse) * 4;
    ctx.save();
    ctx.translate(cr.x, cr.y + bob);
    const pr = 22 + Math.sin(worldTime * 6 + cr.pulse) * 6;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 7); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(2, -9); ctx.lineTo(-6, 1); ctx.lineTo(0, 1);
    ctx.lineTo(-2, 9); ctx.lineTo(6, -1); ctx.lineTo(0, -1);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawHole(h) {
    if (!h.alive) return;
    const col1 = h.skin.rainbow ? `hsl(${(worldTime * 150) % 360}, 92%, 58%)` : h.skin.ring1;
    const col2 = h.skin.rainbow ? `hsl(${(worldTime * 150 + 130) % 360}, 92%, 58%)` : h.skin.ring2;

    if (h.frenzyTimer > 0) {
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + 0.35 * Math.sin(worldTime * 14)})`;
      ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 2.15, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Volumetric gravitational rim aura
    const auraR = h.r * (h.boosting ? 1.56 : 1.32);
    const g = ctx.createRadialGradient(h.x, h.y, h.r * 0.78, h.x, h.y, auraR);
    g.addColorStop(0, 'rgba(2,6,23,0.94)');
    g.addColorStop(0.52, h.skin.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(h.x, h.y, auraR, 0, Math.PI * 2); ctx.fill();

    // Swirling dual-tone accretion vortex + orbiting debris specks
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(worldTime * (h.boosting ? 5.6 : 2.8));
    ctx.strokeStyle = col1;
    ctx.lineWidth = Math.max(5, h.r * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, h.r * 1.04, 0, Math.PI * 1.05); ctx.stroke();
    ctx.strokeStyle = col2;
    ctx.beginPath(); ctx.arc(0, 0, h.r * 1.04, Math.PI, Math.PI * 2.05); ctx.stroke();

    // Orbiting hot sparks along the event horizon
    ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5;
      ctx.beginPath(); ctx.arc(Math.cos(a) * h.r * 1.12, Math.sin(a) * h.r * 1.12, Math.max(2, h.r * 0.055), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Deep pitch-black Singularity Pit
    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();

    // Hot luminous inner photon rim
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.96, 0, Math.PI * 2); ctx.stroke();

    // Concentric depth spiral
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.68, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.4, 0, Math.PI * 2); ctx.stroke();

    if (h.isPlayer && gameState === 'playing') {
      const tObj = TIERS[playerTierIdx];
      const frac = Math.max(0.04, Math.min(1, (h.r - tObj.minR) / Math.max(1, tObj.nextR - tObj.minR)));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }

    if (gameState === 'playing') {
      ctx.font = `900 ${Math.max(12, Math.min(22, h.r * 0.3))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
      ctx.strokeText(h.name, h.x, h.y - h.r - 13);
      ctx.fillStyle = h.isPlayer ? '#fef08a' : '#ffffff';
      ctx.fillText(h.name, h.x, h.y - h.r - 13);
    }
  }

  function render() {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    const sx = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;
    ctx.translate(W / 2 + sx, H / 2 + sy);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-camX, -camY);

    drawCityGround();
    for (const h of holes) drawHole(h);
    for (const cr of crates) drawCrate(cr);

    // Falling props tipping and plunging into the abyss!
    for (const f of fallingProps) {
      const sc = Math.max(0.05, 1 - f.t);
      ctx.save();
      ctx.globalAlpha = sc;
      draw3DProp(f, sc, f.t);
      ctx.restore();
    }

    // Cull & painter-sort visible 3D props by height
    const halfW = (W / camZoom) * 0.68;
    const halfH = (H / camZoom) * 0.68;
    const visible = [];
    for (const p of props) {
      if (Math.abs(p.x - camX) < halfW && Math.abs(p.y - camY) < halfH) visible.push(p);
    }
    visible.sort((a, b) => a.h - b.h);
    for (const p of visible) draw3DProp(p, 1, 0);

    // Soft drifting high-altitude cloud shadows across the sunlit city!
    ctx.fillStyle = 'rgba(15, 23, 42, 0.055)';
    for (const c of clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Debris particles
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Floating popups
    for (const ft of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // Skin Picker
  const skinPicker = document.getElementById('skin-picker');
  SKINS.forEach((sk) => {
    const b = document.createElement('button');
    b.className = 'skin-btn' + (sk === selectedSkin ? ' selected' : '');
    b.title = sk.name;
    b.style.background = `radial-gradient(circle, #020617 44%, ${sk.ring1} 72%, ${sk.ring2} 100%)`;
    b.addEventListener('click', () => {
      selectedSkin = sk;
      if (holes[0] && gameState === 'menu') holes[0].skin = sk;
      document.querySelectorAll('.skin-btn').forEach(el => el.classList.remove('selected'));
      b.classList.add('selected');
    });
    skinPicker.appendChild(b);
  });

  // Inputs
  window.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; });
  window.addEventListener('mousedown', (e) => { if (e.button === 0) mouseDown = true; });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Space') e.preventDefault();
    if (e.code === 'Escape' && gameState === 'playing') {
      gameState = 'menu';
      hud.classList.add('hidden');
      overlayStart.classList.remove('hidden');
      initMenuDemo();
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Buttons
  document.getElementById('btn-play-timed').addEventListener('click', () => startMatch('timed'));
  document.getElementById('btn-play-sandbox').addEventListener('click', () => startMatch('sandbox'));
  document.getElementById('btn-play-again').addEventListener('click', () => startMatch(gameMode));
  document.getElementById('btn-back-menu').addEventListener('click', () => {
    overlayEnd.classList.add('hidden');
    overlayStart.classList.remove('hidden');
    gameState = 'menu';
    initMenuDemo();
  });
  document.getElementById('btn-menu').addEventListener('click', () => {
    gameState = 'menu';
    hud.classList.add('hidden');
    overlayStart.classList.remove('hidden');
    initMenuDemo();
  });
  document.getElementById('btn-mute').addEventListener('click', () => {
    const m = AudioFX.toggleMute();
    document.getElementById('ico-sound-on').classList.toggle('hidden', m);
    document.getElementById('ico-sound-off').classList.toggle('hidden', !m);
  });

  initMenuDemo();
  loadBest(() => {
    document.getElementById('start-best').textContent = bestScore.toLocaleString();
  });

  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
