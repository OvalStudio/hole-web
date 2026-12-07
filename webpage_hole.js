// HOLE.WEB — Live Webpage Black Hole Devourer (Injected Content Script)
(() => {
  // Toggle off cleanly if already active on this page
  if (window.__HOLE_WEB_CLEANUP__) {
    window.__HOLE_WEB_CLEANUP__();
    return;
  }

  const TIERS = [
    { name: 'MICRO VOID', minR: 34, maxArea: 14000, color: '#00f0ff' },
    { name: 'SINGULARITY', minR: 52, maxArea: 42000, color: '#a855f7' },
    { name: 'GRAVITY WELL', minR: 74, maxArea: 110000, color: '#ec4899' },
    { name: 'EVENT HORIZON', minR: 102, maxArea: 260000, color: '#ff7b00' },
    { name: 'SUPERMASSIVE', minR: 136, maxArea: 600000, color: '#ff2e63' },
    { name: 'WEB ANNIHILATOR', minR: 175, maxArea: 9999999, color: '#ffd700' }
  ];

  // Procedural Web Audio (cosmic hum + crunchy harmonic swallows + supernova boom)
  const audio = (() => {
    let ctx = null;
    let muted = false;
    const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0];

    function ensure() {
      if (muted) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    function blip(f1, f2, dur, type = 'sine', peak = 0.12) {
      const c = ensure();
      if (!c) return;
      const now = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, now);
      o.frequency.exponentialRampToValueAtTime(Math.max(25, f2), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + dur + 0.02);
    }

    return {
      toggleMute() { muted = !muted; return muted; },
      swallow(combo) {
        const f = SCALE[Math.min(combo, SCALE.length - 1)];
        blip(f * 1.4, f * 0.55, 0.14, 'triangle', 0.11);
        blip(f, f * 1.25, 0.09, 'sine', 0.07);
      },
      tierUp() {
        blip(110, 55, 0.42, 'sawtooth', 0.14);
        blip(440, 880, 0.35, 'triangle', 0.12);
      },
      nova() {
        blip(180, 38, 0.45, 'sawtooth', 0.18);
        blip(620, 120, 0.3, 'triangle', 0.12);
      }
    };
  })();

  // Overlay canvas
  const canvas = document.createElement('canvas');
  canvas.id = '__hole_web_canvas';
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '2147483646'
  });
  document.documentElement.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  // Floating HUD Bar
  const hud = document.createElement('div');
  hud.id = '__hole_web_hud';
  Object.assign(hud.style, {
    position: 'fixed',
    top: '14px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '2147483647',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '7px 14px',
    borderRadius: '999px',
    background: '#fffbeb',
    border: '2.5px solid #0f172a',
    boxShadow: '0 6px 0 #0f172a, 0 14px 32px rgba(0, 0, 0, 0.35)',
    color: '#0f172a',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '12px',
    fontWeight: '800',
    userSelect: 'none'
  });

  hud.innerHTML = `
    <span id="__hw_tier" style="font-weight:900;letter-spacing:0.06em;background:#0f172a;color:#fef08a;padding:3px 10px;border-radius:999px;">MICRO VOID</span>
    <span>EATEN <strong id="__hw_eaten" style="color:#ea580c">0</strong></span>
    <span>SCORE <strong id="__hw_score" style="color:#0284c7">0</strong></span>
    <span style="opacity:0.6;font-size:11px;font-weight:700">Hold Click: Surge · Space: Nova</span>
    <button id="__hw_nova" style="background:#f97316;color:#fff;border:2px solid #0f172a;border-radius:999px;padding:4px 11px;font-weight:900;font-size:11px;cursor:pointer;box-shadow:0 2px 0 #0f172a;">NOVA BLAST</button>
    <button id="__hw_mute" style="background:#fff;color:#0f172a;border:2px solid #0f172a;border-radius:999px;padding:4px 9px;font-size:11px;font-weight:900;cursor:pointer;box-shadow:0 2px 0 #0f172a;">SFX ON</button>
    <button id="__hw_exit" style="background:#0f172a;color:#fff;border:2px solid #0f172a;border-radius:999px;padding:4px 11px;font-weight:900;font-size:11px;cursor:pointer;">RESTORE PAGE</button>
  `;
  document.documentElement.appendChild(hud);

  const elTier = hud.querySelector('#__hw_tier');
  const elEaten = hud.querySelector('#__hw_eaten');
  const elScore = hud.querySelector('#__hw_score');
  const btnNova = hud.querySelector('#__hw_nova');
  const btnMute = hud.querySelector('#__hw_mute');
  const btnExit = hud.querySelector('#__hw_exit');

  // State
  let W = window.innerWidth;
  let H = window.innerHeight;
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
  }
  resize();

  const hole = {
    x: W / 2,
    y: H / 2,
    tx: W / 2,
    ty: H / 2,
    r: 36,
    targetR: 36,
    tierIdx: 0,
    surging: false,
    angle: 0
  };

  let eatenCount = 0;
  let score = 0;
  let combo = 0;
  let comboTimer = 0;
  let shake = 0;
  let novaCd = 0;
  let lastScan = 0;

  const hiddenOriginals = []; // { el, prevVis }
  const suckedClones = [];    // active spiraling DOM clones
  const consumedSet = new WeakSet();
  let candidatePool = [];

  const particles = [];
  const shockwaves = [];
  const floatTexts = [];
  const tethers = [];

  const IGNORED_TAGS = new Set(['HTML', 'BODY', 'HEAD', 'SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'BR', 'HR', 'OPTION', 'IFRAME', 'OBJECT', 'EMBED']);

  function refreshCandidates() {
    const list = [];
    const all = document.body ? document.body.querySelectorAll('*') : [];
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (consumedSet.has(el)) continue;
      if (el === canvas || el === hud || hud.contains(el)) continue;
      if (el.dataset && el.dataset.holeWebClone) continue;
      if (IGNORED_TAGS.has(el.tagName)) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 6 || rect.height < 6) continue;
      if (rect.right < -60 || rect.left > W + 60 || rect.bottom < -60 || rect.top > H + 60) continue;

      const area = rect.width * rect.height;
      if (area > W * H * 0.55) continue; // skip whole-page wrappers

      // Prefer leaf-like or visual elements (images, buttons, links, headings, cards, icons)
      const isVisual = el.tagName === 'IMG' || el.tagName === 'SVG' || el.tagName === 'VIDEO' ||
        el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT' ||
        el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'H3' ||
        el.tagName === 'P' || el.tagName === 'LI' || el.tagName === 'SPAN' ||
        el.children.length <= 2;

      if (isVisual || area < TIERS[hole.tierIdx].maxArea * 0.75) {
        list.push(el);
      }
    }
    candidatePool = list;
  }

  function grabElement(el, rect, burstMode = false) {
    if (consumedSet.has(el)) return;
    consumedSet.add(el);

    const prevVis = el.style.visibility;
    hiddenOriginals.push({ el, prevVis });

    // Create visual ghost clone that flies into the black hole!
    const clone = el.cloneNode(true);
    clone.dataset.holeWebClone = '1';
    const cs = window.getComputedStyle(el);
    Object.assign(clone.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
      pointerEvents: 'none',
      zIndex: '2147483645',
      transformOrigin: 'center center',
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontFamily: cs.fontFamily,
      borderRadius: cs.borderRadius,
      boxShadow: '0 0 14px rgba(168, 85, 247, 0.45)',
      overflow: 'hidden',
      willChange: 'transform, opacity'
    });
    document.documentElement.appendChild(clone);
    el.style.visibility = 'hidden';

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const ang = Math.atan2(cy - hole.y, cx - hole.x);

    suckedClones.push({
      clone,
      x: cx,
      y: cy,
      baseX: rect.left,
      baseY: rect.top,
      w: rect.width,
      h: rect.height,
      vx: burstMode ? Math.cos(ang) * (520 + Math.random() * 280) : (Math.random() - 0.5) * 90,
      vy: burstMode ? Math.sin(ang) * (520 + Math.random() * 280) : (Math.random() - 0.5) * 90,
      rot: 0,
      vRot: (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 9),
      scale: 1,
      area: rect.width * rect.height,
      age: 0,
      burstDelay: burstMode ? 0.32 : 0
    });
  }

  function triggerSupernova() {
    if (novaCd > 0) return;
    novaCd = 2.0;
    audio.nova();
    shake = Math.max(shake, 14);
    shockwaves.push({ x: hole.x, y: hole.y, r: hole.r, maxR: hole.r * 4.5 + 160, color: '#ff7b00', alpha: 1 });
    shockwaves.push({ x: hole.x, y: hole.y, r: hole.r * 0.6, maxR: hole.r * 3.2 + 100, color: '#c084fc', alpha: 0.9 });
    spawnParticles(hole.x, hole.y, '#ff9100', 38, 380);
    spawnParticles(hole.x, hole.y, '#c084fc', 24, 300);
    floatTexts.push({ x: hole.x, y: hole.y - hole.r - 12, text: 'SUPERNOVA BLAST!', color: '#f97316', life: 1.0, maxLife: 1.0 });

    refreshCandidates();
    let blasted = 0;
    const blastRadius = hole.r * 3.6 + 140;
    for (const el of candidatePool) {
      if (blasted >= 22) break;
      if (consumedSet.has(el)) continue;
      const rect = el.getBoundingClientRect();
      const dist = Math.hypot(rect.left + rect.width / 2 - hole.x, rect.top + rect.height / 2 - hole.y);
      if (dist < blastRadius && rect.width * rect.height <= TIERS[hole.tierIdx].maxArea * 1.6) {
        grabElement(el, rect, true);
        blasted++;
      }
    }
  }

  function spawnParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.85) * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 1.8 + Math.random() * 3.5,
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75,
        color
      });
    }
  }

  function persistWebEaten(delta) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['holeweb_web_eaten'], (res) => {
        chrome.storage.local.set({ holeweb_web_eaten: (res.holeweb_web_eaten || 0) + delta });
      });
    }
  }

  // Event listeners
  const onMove = (e) => { hole.tx = e.clientX; hole.ty = e.clientY; };
  const onDown = (e) => {
    if (hud.contains(e.target)) return;
    if (e.button === 0) hole.surging = true;
    if (e.button === 2) triggerSupernova();
  };
  const onUp = () => { hole.surging = false; };
  const onKey = (e) => {
    if (e.code === 'Escape') cleanup();
    if (e.code === 'Space') { e.preventDefault(); triggerSupernova(); }
  };

  window.addEventListener('mousemove', onMove, true);
  window.addEventListener('mousedown', onDown, true);
  window.addEventListener('mouseup', onUp, true);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', resize);

  btnNova.addEventListener('click', (e) => { e.stopPropagation(); triggerSupernova(); });
  btnMute.addEventListener('click', (e) => {
    e.stopPropagation();
    btnMute.textContent = audio.toggleMute() ? 'SFX OFF' : 'SFX ON';
  });
  btnExit.addEventListener('click', (e) => { e.stopPropagation(); cleanup(); });

  let running = true;
  let rafId = null;
  let lastT = performance.now();
  let unsavedDelta = 0;

  function step(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    // Smooth hole follow
    hole.x += (hole.tx - hole.x) * Math.min(1, dt * 14);
    hole.y += (hole.ty - hole.y) * Math.min(1, dt * 14);
    hole.r += (hole.targetR - hole.r) * Math.min(1, dt * 6);
    hole.angle += dt * (hole.surging ? 6.5 : 2.8);

    if (novaCd > 0) novaCd = Math.max(0, novaCd - dt);
    if (shake > 0) shake = Math.max(0, shake - dt * 32);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    // Periodically scan DOM elements near cursor
    if (now - lastScan > 220) {
      lastScan = now;
      refreshCandidates();
    }

    // Pull nearby webpage elements into the black hole!
    const pullRadius = hole.r * (hole.surging ? 2.55 : 1.55);
    const maxArea = TIERS[hole.tierIdx].maxArea;
    tethers.length = 0;

    let grabbedThisFrame = 0;
    for (let i = 0; i < candidatePool.length && grabbedThisFrame < 5; i++) {
      const el = candidatePool[i];
      if (consumedSet.has(el) || !el.isConnected) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) continue;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(cx - hole.x, cy - hole.y);
      const area = rect.width * rect.height;

      if (dist < pullRadius && area <= maxArea) {
        if (hole.surging) {
          tethers.push({ x: cx, y: cy });
        }
        grabElement(el, rect, false);
        grabbedThisFrame++;
      }
    }

    // Update spiraling DOM clones
    for (let i = suckedClones.length - 1; i >= 0; i--) {
      const item = suckedClones[i];
      item.age += dt;
      const dx = hole.x - item.x;
      const dy = hole.y - item.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (item.burstDelay > 0) {
        item.burstDelay -= dt;
        item.vx *= 0.93;
        item.vy *= 0.93;
      } else {
        const pull = (hole.surging ? 1850 : 1180) + (28000 / Math.max(40, dist));
        const nx = dx / dist;
        const ny = dy / dist;
        // Tangential swirl + inward suction!
        const swirl = 260;
        item.vx += (nx * pull - ny * swirl) * dt;
        item.vy += (ny * pull + nx * swirl) * dt;
        item.vx *= 0.91;
        item.vy *= 0.91;
      }

      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.rot += item.vRot * dt;
      item.scale = Math.max(0.05, Math.min(1, dist / (hole.r * 1.85)));

      const tx = item.x - item.w / 2 - item.baseX;
      const ty = item.y - item.h / 2 - item.baseY;
      item.clone.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${item.rot}rad) scale(${item.scale})`;
      item.clone.style.opacity = String(Math.min(1, item.scale * 1.4));

      if (dist < hole.r * 0.55 || item.age > 2.4) {
        item.clone.remove();
        suckedClones.splice(i, 1);

        eatenCount += 1;
        unsavedDelta += 1;
        combo += 1;
        comboTimer = 1.6;

        const pts = Math.round((25 + Math.sqrt(item.area) * 0.9) * (1 + Math.min(combo, 15) * 0.15));
        score += pts;
        hole.targetR = Math.min(210, hole.targetR + Math.min(4.2, 0.65 + Math.sqrt(item.area) * 0.012));

        // Check Tier Evolution!
        for (let t = TIERS.length - 1; t >= 0; t--) {
          if (hole.targetR >= TIERS[t].minR && t > hole.tierIdx) {
            hole.tierIdx = t;
            audio.tierUp();
            shake = Math.max(shake, 11);
            shockwaves.push({ x: hole.x, y: hole.y, r: hole.r, maxR: hole.r * 3.4, color: TIERS[t].color, alpha: 1 });
            floatTexts.push({ x: hole.x, y: hole.y - hole.r - 16, text: `★ ${TIERS[t].name}!`, color: TIERS[t].color, life: 1.3, maxLife: 1.3 });
            elTier.textContent = TIERS[t].name;
            elTier.style.color = TIERS[t].color;
            break;
          }
        }

        elEaten.textContent = String(eatenCount);
        elScore.textContent = score.toLocaleString();
        audio.swallow(combo);
        shake = Math.max(shake, Math.min(6, 1.5 + Math.sqrt(item.area) * 0.015));
        spawnParticles(hole.x, hole.y, TIERS[hole.tierIdx].color, 7, 160);
        if (combo % 5 === 0 || pts >= 150) {
          floatTexts.push({
            x: hole.x + (Math.random() - 0.5) * 40,
            y: hole.y - hole.r * 0.6,
            text: combo >= 5 ? `+${pts} · x${combo}!` : `+${pts}`,
            color: '#ffd700',
            life: 0.85,
            maxLife: 0.85
          });
        }
        if (unsavedDelta >= 5) {
          persistWebEaten(unsavedDelta);
          unsavedDelta = 0;
        }
      }
    }

    // Orbit ambient stardust particles into the black hole
    if (Math.random() < (hole.surging ? 0.9 : 0.45)) {
      const a = Math.random() * Math.PI * 2;
      const dist = hole.r * (1.7 + Math.random() * 1.4);
      particles.push({
        x: hole.x + Math.cos(a) * dist,
        y: hole.y + Math.sin(a) * dist,
        vx: -Math.cos(a) * 140 - Math.sin(a) * 90,
        vy: -Math.sin(a) * 140 + Math.cos(a) * 90,
        r: 1.5 + Math.random() * 2.2,
        life: 0.45,
        maxLife: 0.45,
        color: Math.random() > 0.5 ? TIERS[hole.tierIdx].color : '#ffffff'
      });
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 8);
      sw.alpha -= dt * 2.1;
      if (sw.alpha <= 0) shockwaves.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y -= 36 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    render();
    rafId = requestAnimationFrame(step);
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    const tierCol = TIERS[hole.tierIdx].color;

    // Tractor beam energy tethers during Gravity Surge
    if (hole.surging && tethers.length > 0) {
      ctx.strokeStyle = tierCol;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.65;
      for (const t of tethers) {
        ctx.beginPath();
        ctx.moveTo(hole.x, hole.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Outer gravitational lensing aura
    const auraR = hole.r * (hole.surging ? 2.5 : 1.85);
    const aura = ctx.createRadialGradient(hole.x, hole.y, hole.r * 0.7, hole.x, hole.y, auraR);
    aura.addColorStop(0, 'rgba(0,0,0,0.96)');
    aura.addColorStop(0.42, tierCol + '99');
    aura.addColorStop(0.7, 'rgba(124, 58, 237, 0.22)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Swirling accretion arcs
    ctx.save();
    ctx.translate(hole.x, hole.y);
    ctx.rotate(hole.angle);
    for (let k = 0; k < 3; k++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.strokeStyle = k === 0 ? '#ffffff' : (k === 1 ? tierCol : '#ff7b00');
      ctx.lineWidth = hole.surging ? 4 : 2.6;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, hole.r * (1.04 + k * 0.08), 0, Math.PI * 0.95);
      ctx.stroke();
    }
    ctx.restore();

    // Pitch-black Event Horizon Core
    ctx.fillStyle = '#020105';
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, hole.r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, hole.r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Shockwaves
    for (const sw of shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (const ft of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '900 16px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function cleanup() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (unsavedDelta > 0) persistWebEaten(unsavedDelta);

    window.removeEventListener('mousemove', onMove, true);
    window.removeEventListener('mousedown', onDown, true);
    window.removeEventListener('mouseup', onUp, true);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', resize);

    for (const item of suckedClones) item.clone.remove();
    for (const rec of hiddenOriginals) {
      if (rec.el && rec.el.isConnected) rec.el.style.visibility = rec.prevVis;
    }
    canvas.remove();
    hud.remove();
    delete window.__HOLE_WEB_CLEANUP__;
  }

  window.__HOLE_WEB_CLEANUP__ = cleanup;
  refreshCandidates();
  rafId = requestAnimationFrame(step);
})();
