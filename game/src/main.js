// Lantern Vale — The Keeper's Round
// One connected dusk valley, explored on foot and by boat, no loading screens.
// Light the 12 guardian lanterns before full night; each one pushes back the
// dark and opens a path (bamboo gate, lake boat, shrine stairs).
// Plain canvas 2D, no library, no network. Deterministic ?shot= scenes for
// screenshots; ?test=1 runs a scripted playthrough and reports in #status.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let W = 1280, H = 800, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
window.addEventListener('resize', resize); resize();

// ---------- deterministic rng ----------
let seed = 20261224;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }

// ---------- world layout ----------
const WORLD = { w: 3400, h: 2300 };
const LAKE = { x: 2560, y: 640, rx: 660, ry: 430 };
const ISLAND = { x: 2560, y: 630, r: 150 };
const LANTERNS = [
  { x: 760, y: 1400, name: 'Village Well' },
  { x: 500, y: 1720, name: 'South Lane' },
  { x: 1280, y: 1260, name: 'Crossroads' },
  { x: 1880, y: 1470, name: 'Terrace Gate' },
  { x: 2470, y: 1780, name: 'Lower Terraces' },
  { x: 2950, y: 1480, name: 'East Field' },
  { x: 640, y: 850, name: 'Bamboo Edge' },
  { x: 430, y: 460, name: 'Deep Bamboo' },
  { x: 1920, y: 1020, name: 'Lake Dock' },
  { x: 2560, y: 600, name: 'Island Shrine' },
  { x: 1650, y: 800, name: 'Shrine Steps' },
  { x: 1650, y: 400, name: 'Hilltop Shrine' },
];
const NPCS = [
  { x: 860, y: 1480, name: 'Elder Sari', hue: '#c94f6d', gift: 'oil',
    lines: ['Keeper, the vale dims early tonight. Twelve lanterns, before full dark.',
            'Take this oil. The crossroads lantern shows the way east.'] },
  { x: 620, y: 1580, name: 'Bram the Miller', hue: '#4f7dc9', gift: 'wood',
    lines: ['Bamboo gate sticks until three lanterns burn. Old wood, old magic.',
            'Here — spare timber from the mill. The lake boat needs mending.'] },
  { x: 2050, y: 1030, name: 'Nila the Fisher', hue: '#3fae8a', gift: 'oil',
    lines: ['My boat leaks, keeper. Three bundles of wood and she floats again.',
            'The island lantern has not burned in years. Tonight, perhaps.'] },
  { x: 2350, y: 1600, name: 'Tomo the Farmer', hue: '#d9a441', gift: 'oil',
    lines: ['Terraces drink the last light. Pretty, but the paths go black.',
            'Oil from my store, keeper. Light the lower terraces for us.'] },
  { x: 1500, y: 1050, name: 'Wren, the Runner', hue: '#8a6fd6', gift: 'wood',
    lines: ['I ran the whole vale at dusk! Shrine stairs open at eight lanterns.',
            'Race you to the hilltop. Well — walk fast, at least.'] },
];
const HOUSES = [
  { x: 620, y: 1420, w: 150, h: 105, roof: '#7a3b4f' }, { x: 880, y: 1360, w: 135, h: 95, roof: '#5d4a8a' },
  { x: 700, y: 1620, w: 160, h: 110, roof: '#8a5a3b' }, { x: 980, y: 1560, w: 125, h: 90, roof: '#3f6d6a' },
  { x: 430, y: 1520, w: 120, h: 88, roof: '#6d3f5e' }, { x: 1120, y: 1420, w: 118, h: 86, roof: '#7a4a3b' },
  { x: 2180, y: 1380, w: 120, h: 86, roof: '#5d6d3f' }, { x: 2750, y: 1850, w: 130, h: 92, roof: '#7a3b4f' },
];
const PICKUPS = [
  { x: 1080, y: 1180, kind: 'oil' }, { x: 1700, y: 1250, kind: 'wood' }, { x: 2150, y: 1700, kind: 'oil' },
  { x: 3000, y: 1250, kind: 'wood' }, { x: 900, y: 950, kind: 'wood' }, { x: 560, y: 640, kind: 'oil' },
  { x: 1400, y: 1650, kind: 'wood' }, { x: 1900, y: 1050, kind: 'oil' }, { x: 3050, y: 1850, kind: 'oil' },
  { x: 330, y: 1050, kind: 'wood' }, { x: 1650, y: 560, kind: 'oil' }, { x: 2560, y: 760, kind: 'oil' },
];
function inLake(x, y, k = 1) {
  const dx = (x - LAKE.x) / (LAKE.rx * k), dy = (y - LAKE.y) / (LAKE.ry * k);
  return dx * dx + dy * dy < 1;
}
function onIsland(x, y) { return Math.hypot(x - ISLAND.x, y - ISLAND.y) < ISLAND.r; }
// scattered decoration, generated once from the fixed seed
const TREES = [], BAMBOO = [], GRASS = [], ROCKS = [], FIREFLIES = [];
for (let i = 0; i < 130; i++) {
  const x = rr(80, WORLD.w - 80), y = rr(120, WORLD.h - 80);
  if (inLake(x, y, 1.05) || (x > 350 && x < 1250 && y > 1250 && y < 1850)) continue;
  TREES.push({ x, y, s: rr(0.7, 1.5), hue: rnd() });
}
for (let i = 0; i < 260; i++) BAMBOO.push({ x: rr(90, 1050), y: rr(150, 1080), s: rr(0.7, 1.4), lean: rr(-0.06, 0.06) });
for (let i = 0; i < 700; i++) GRASS.push({ x: rr(40, WORLD.w - 40), y: rr(60, WORLD.h - 40), s: rr(0.6, 1.6), hue: rnd() });
for (let i = 0; i < 70; i++) ROCKS.push({ x: rr(60, WORLD.w - 60), y: rr(80, WORLD.h - 60), s: rr(0.5, 1.6) });
for (let i = 0; i < 90; i++) FIREFLIES.push({ x: rr(0, WORLD.w), y: rr(0, WORLD.h), p: rr(0, 6.28), s: rr(0.5, 1.3) });
const STARS = [];
for (let i = 0; i < 220; i++) STARS.push({ x: rnd(), y: rnd() * 0.5, s: rr(0.6, 1.9), p: rr(0, 6.28) });

// ---------- state ----------
const S = {};
function reset() {
  S.t = 0; S.night = 0.18;               // 0 = dusk, 1 = full night
  S.px = 1080; S.py = 1380; S.dir = 1; S.walk = 0; S.moving = false;
  S.camX = S.px; S.camY = S.py; S.zoom = 1; S.camLock = null;
  S.lit = LANTERNS.map(() => false); S.litCount = 0;
  S.oil = 4; S.wood = 0; S.boatFixed = false; S.inBoat = false;
  S.boatX = 2130; S.boatY = 880;
  S.taken = PICKUPS.map(() => false);
  S.gifted = NPCS.map(() => false);
  S.dialog = null; S.toast = ''; S.toastT = 0;
  S.won = false; S.winT = 0; S.target = null; S.muted = false; S.clickAct = false;
  S.rain = 0.35; S.prompt = '';
}
reset();

// ---------- audio (starts on first input) ----------
let AC = null, master = null;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = S.muted ? 0 : 0.5; master.connect(AC.destination);
    const g = AC.createGain(); g.gain.value = 0.035;
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620;
    [196, 294, 392].forEach((fr, i) => {
      const o = AC.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = fr;
      o.detune.value = i * 4 - 4; o.connect(f); o.start();
    });
    f.connect(g); g.connect(master);
    const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
    const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2400; nf.Q.value = 0.4;
    const ng = AC.createGain(); ng.gain.value = 0.012;
    src.connect(nf); nf.connect(ng); ng.connect(master); src.start();
  } catch (e) { /* audio is optional */ }
}
function chime(base = 880) {
  if (!AC || S.muted) return;
  [1, 1.5, 2].forEach((m, i) => {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = base * m;
    const t0 = AC.currentTime + i * 0.09;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.12 / (i + 1), t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 1.5);
  });
}

// ---------- input ----------
const keys = {};
window.addEventListener('keydown', (e) => {
  audio();
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'e' || k === ' ') interact();
  if (k === 'm') { S.muted = !S.muted; if (master) master.gain.value = S.muted ? 0 : 0.5; toast(S.muted ? 'Sound off' : 'Sound on'); }
  if (k === 'r' && (S.won || e.shiftKey)) { reset(); toast('A new dusk. The round begins again.'); }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', (e) => {
  audio();
  S.target = { x: S.camX + (e.clientX - W / 2) / S.zoom, y: S.camY + (e.clientY - H / 2) / S.zoom };
  S.clickAct = true;
});

function toast(msg) { S.toast = msg; S.toastT = 4.2; statusEl.textContent = msg; }
function objective() {
  if (S.won) return 'All twelve lanterns burn. The vale is safe tonight.';
  if (S.litCount < 3) return 'Light 3 lanterns to open the bamboo gate';
  if (!S.boatFixed) return 'Gather 3 wood to mend Nila\u2019s boat at the lake dock';
  if (S.litCount < 8) return 'Cross to the island; light 8 lanterns for the shrine stairs';
  return 'Climb the shrine hill and light the last lanterns';
}

// ---------- gates / collision ----------
function blocked(x, y) {
  if (x < 50 || y < 60 || x > WORLD.w - 50 || y > WORLD.h - 50) return true;
  const water = inLake(x, y, 0.98) && !onIsland(x, y);
  if (S.inBoat) { if (!water && !onIsland(x, y)) return true; }
  else if (water) return true;
  for (const h of HOUSES) if (Math.abs(x - h.x) < h.w / 2 + 8 && Math.abs(y - h.y) < h.h / 2 + 14) return true;
  if (S.litCount < 3 && y > 930 && y < 985 && x > 120 && x < 1080) return true;   // bamboo fence + shut gate
  if (S.litCount < 8 && y > 845 && y < 900 && x > 1380 && x < 1920) return true;  // shrine stairs gate
  return false;
}
function nearest(list, maxD) {
  let best = -1, bd = maxD;
  list.forEach((o, i) => { const d = Math.hypot(o.x - S.px, o.y - S.py); if (d < bd) { bd = d; best = i; } });
  return best;
}

function interact() {
  if (S.dialog) { S.dialog = null; return; }
  const ni = nearest(NPCS, 82);
  if (ni >= 0) {
    const n = NPCS[ni];
    let line = n.lines[S.gifted[ni] ? 0 : 1];
    if (!S.gifted[ni]) {
      S.gifted[ni] = true;
      if (n.gift === 'oil') { S.oil += 2; line += '  (+2 oil)'; } else { S.wood += 1; line += '  (+1 wood)'; }
      chime(660);
    }
    S.dialog = { name: n.name, text: line };
    return;
  }
  const li = nearest(LANTERNS, 100);
  if (li >= 0 && !S.lit[li]) {
    if (S.oil <= 0) { toast('No oil left — gather flasks or ask the villagers.'); return; }
    S.oil--; S.lit[li] = true; S.litCount++;
    chime(760 + S.litCount * 40);
    if (S.litCount === 3) toast('The bamboo gate creaks open to the north-west.');
    else if (S.litCount === 8) toast('Shrine stair lanterns kindle — the hill path is open.');
    else toast(`Lantern lit: ${LANTERNS[li].name}  (${S.litCount} of 12)`);
    if (S.litCount >= 12) { S.won = true; S.winT = 0; chime(1046); }
    return;
  }
  const dockD = Math.hypot(S.boatX - S.px, S.boatY - S.py);
  if (!S.inBoat && dockD < 120) {
    if (!S.boatFixed) {
      if (S.wood >= 3) { S.wood -= 3; S.boatFixed = true; chime(520); toast('The boat is mended. Press E to step aboard.'); }
      else toast(`The boat needs mending: ${S.wood} of 3 wood bundles.`);
      return;
    }
    S.inBoat = true; S.px = S.boatX; S.py = S.boatY; toast('Aboard. Sail with WASD or click; E to step ashore.');
    return;
  }
  if (S.inBoat) {
    if (onIsland(S.px, S.py) || !inLake(S.px, S.py, 1.12)) {
      S.inBoat = false;
      if (onIsland(S.px, S.py)) { S.px = ISLAND.x; S.py = ISLAND.y + 90; }
      else { S.px = 2020; S.py = 960; }
      toast('Ashore.');
    } else toast('Too deep here — sail to the island or the dock.');
  }
}

// ---------- update ----------
function update(dt) {
  S.t += dt;
  if (!S.won) S.night = Math.min(1, S.night + dt / 420);   // dusk -> night over ~7 min
  if (S.toastT > 0) S.toastT -= dt;
  if (S.won) S.winT += dt;
  let dx = 0, dy = 0;
  if (!S.dialog) {
    if (keys.a || keys.arrowleft) dx -= 1;
    if (keys.d || keys.arrowright) dx += 1;
    if (keys.w || keys.arrowup) dy -= 1;
    if (keys.s || keys.arrowdown) dy += 1;
    if ((dx || dy) && S.target) S.target = null;
    if (!dx && !dy && S.target) {
      const tx = S.target.x - S.px, ty = S.target.y - S.py, d = Math.hypot(tx, ty);
      if (d < 14) { S.target = null; if (S.clickAct) { S.clickAct = false; interact(); } }
      else { dx = tx / d; dy = ty / d; }
    }
  }
  const hurry = keys.shift ? 1.55 : 1;
  const speed = (S.inBoat ? 210 : 265) * hurry;
  S.moving = !!(dx || dy);
  if (S.moving) {
    const m = Math.hypot(dx, dy); dx /= m; dy /= m;
    if (dx) S.dir = dx > 0 ? 1 : -1;
    const nx = S.px + dx * speed * dt, ny = S.py + dy * speed * dt;
    if (!blocked(nx, S.py)) S.px = nx;
    if (!blocked(S.px, ny)) S.py = ny;
    S.walk += dt * (S.inBoat ? 2 : 9);
    if (S.inBoat) { S.boatX = S.px; S.boatY = S.py; }
  }
  // pickups
  PICKUPS.forEach((p, i) => {
    if (!S.taken[i] && Math.hypot(p.x - S.px, p.y - S.py) < 46) {
      S.taken[i] = true;
      if (p.kind === 'oil') { S.oil += 2; toast('Oil flask gathered (+2 oil).'); }
      else { S.wood += 1; toast('Wood bundle gathered (+1 wood).'); }
      chime(920);
    }
  });
  // context prompt
  S.prompt = '';
  if (S.dialog) S.prompt = 'E — close';
  else if (nearest(NPCS, 82) >= 0) S.prompt = 'E — talk';
  else { const li = nearest(LANTERNS, 100); if (li >= 0 && !S.lit[li]) S.prompt = S.oil > 0 ? 'E — light the lantern (1 oil)' : 'Needs oil'; }
  if (!S.prompt && !S.inBoat && Math.hypot(S.boatX - S.px, S.boatY - S.py) < 120)
    S.prompt = S.boatFixed ? 'E — step aboard' : 'E — mend the boat (3 wood)';
  if (!S.prompt && S.inBoat) S.prompt = 'E — step ashore (island or dock)';
  // camera
  const tx = S.camLock ? S.camLock.x : S.px, ty = S.camLock ? S.camLock.y : S.py;
  const vw = W / S.zoom, vh = H / S.zoom;
  const cx = vw >= WORLD.w ? WORLD.w / 2 : Math.max(vw / 2 - 120, Math.min(WORLD.w - vw / 2 + 120, tx));
  const cy = vh >= WORLD.h ? WORLD.h / 2 : Math.max(vh / 2 - 160, Math.min(WORLD.h - vh / 2 + 80, ty));
  S.camX += (cx - S.camX) * Math.min(1, dt * 5);
  S.camY += (cy - S.camY) * Math.min(1, dt * 5);
}

// ---------- drawing helpers ----------
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
function rrPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function glow(x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', String(alpha)));
  g.addColorStop(0.4, color.replace('A', String(alpha * 0.45)));
  g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
}
const sx = (x) => (x - S.camX) * S.zoom + W / 2;
const sy = (y) => (y - S.camY) * S.zoom + H / 2;

function drawSky() {
  const n = S.night;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix('#3b2d6e', '#070b26', n));
  g.addColorStop(0.45, mix('#8a4a7d', '#141a3d', n));
  g.addColorStop(0.75, mix('#e07a4e', '#2a2450', n));
  g.addColorStop(1, mix('#f2a65a', '#3a2d55', n));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // stars fade in with night
  if (n > 0.25) for (const st of STARS) {
    ctx.globalAlpha = (n - 0.25) * (0.55 + 0.45 * Math.sin(S.t * 1.7 + st.p));
    ctx.fillStyle = '#e8ecff'; ctx.fillRect(st.x * W, st.y * H, st.s, st.s);
  }
  ctx.globalAlpha = 1;
  // low sun / rising moon, parallax against camera
  const sunX = W * 0.78 - S.camX * 0.02, sunY = H * (0.16 + n * 0.5);
  glow(sunX, sunY, 190, 'rgba(255,166,88,A)', 0.55 * (1 - n));
  ctx.fillStyle = mix('#ffd9a0', '#f4f0e0', n);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34 - n * 8, 0, 6.29); ctx.fill();
  if (n > 0.4) { ctx.fillStyle = mix('#8a4a7d', '#0d1230', n); ctx.beginPath(); ctx.arc(sunX + 14, sunY - 8, 24, 0, 6.29); ctx.fill(); }
  // parallax hill silhouettes (three layers)
  const layers = [
    { par: 0.05, base: 0.34, amp: 46, col: mix('#5d3f74', '#101736', n) },
    { par: 0.11, base: 0.42, amp: 60, col: mix('#46305e', '#0c122c', n) },
    { par: 0.2, base: 0.52, amp: 74, col: mix('#32254a', '#080e24', n) },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 24) {
      const wx = x + S.camX * L.par;
      const y = H * L.base - Math.abs(Math.sin(wx * 0.004 + L.par * 40)) * L.amp - Math.sin(wx * 0.011) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
}

function drawGround() {
  const n = S.night;
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(S.zoom, S.zoom); ctx.translate(-S.camX, -S.camY);
  // valley floor
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  g.addColorStop(0, mix('#4a5d4e', '#1c2a33', n));
  g.addColorStop(0.5, mix('#5d7a52', '#22382f', n));
  g.addColorStop(1, mix('#6d8a58', '#263d31', n));
  ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // meadow patches
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 26; i++) {
    const px = (i * 613) % WORLD.w, py = (i * 389 + 200) % WORLD.h;
    ctx.fillStyle = i % 2 ? '#f2c879' : '#2e4a3a';
    ctx.beginPath(); ctx.ellipse(px, py, 260 + (i % 5) * 70, 120 + (i % 3) * 50, i, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // shrine hill
  const hg = ctx.createRadialGradient(1650, 430, 60, 1650, 430, 560);
  hg.addColorStop(0, mix('#7d8f5f', '#2c4034', n)); hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(1650, 470, 560, 470, 0, 0, 6.29); ctx.fill();
  // paths (worn earth, lantern-lit edges drawn later by glows)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = (pts, wdt, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.stroke();
  };
  const earth = mix('#a98a63', '#4d4238', n), earth2 = mix('#c2a173', '#5d5044', n);
  path([[760, 1900], [760, 1500], [1050, 1350], [1280, 1260], [1600, 1180], [1880, 1470], [2300, 1620], [2700, 1750], [3050, 1900]], 64, earth);
  path([[1280, 1260], [1100, 1050], [820, 960], [645, 880], [540, 640], [430, 460]], 52, earth);
  path([[1600, 1180], [1650, 950], [1650, 800], [1650, 620], [1650, 430]], 58, earth);
  path([[1600, 1180], [1850, 1050], [2020, 940]], 52, earth);
  path([[1880, 1470], [2300, 1400], [2950, 1480]], 48, earth);
  path([[760, 1500], [600, 1650], [500, 1720]], 46, earth);
  ctx.globalAlpha = 0.5;
  path([[760, 1900], [760, 1500], [1050, 1350], [1280, 1260], [1600, 1180], [1880, 1470]], 26, earth2);
  path([[1280, 1260], [1100, 1050], [820, 960], [645, 880]], 22, earth2);
  ctx.globalAlpha = 1;
  drawTerraces(n);
  drawLake(n);
  // grass tufts + rocks
  for (const t of GRASS) {
    if (inLake(t.x, t.y, 0.99) && !onIsland(t.x, t.y)) continue;
    ctx.strokeStyle = t.hue > 0.6 ? mix('#8fae5f', '#33503c', n) : mix('#5d7f4a', '#274434', n);
    ctx.lineWidth = 2.4;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath(); ctx.moveTo(t.x + b * 4, t.y);
      ctx.quadraticCurveTo(t.x + b * 7, t.y - 9 * t.s, t.x + b * 10, t.y - 15 * t.s); ctx.stroke();
    }
  }
  for (const r of ROCKS) {
    ctx.fillStyle = mix('#7d7f8c', '#33364a', n);
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 16 * r.s, 10 * r.s, 0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,190,0.18)';
    ctx.beginPath(); ctx.ellipse(r.x - 4 * r.s, r.y - 4 * r.s, 8 * r.s, 4 * r.s, 0.4, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawTerraces(n) {
  // stepped rice terraces, south-east: water mirrors the dusk sky
  const cx = 2520, cy = 1720;
  for (let i = 7; i >= 0; i--) {
    const wdt = 420 + i * 105, hgt = 190 + i * 62;
    ctx.fillStyle = mix(i % 2 ? '#6d9a5f' : '#7fae66', '#274434', n);
    rrPath(cx - wdt / 2, cy - hgt / 2 + i * 14, wdt, hgt, 90); ctx.fill();
    const wg = ctx.createLinearGradient(cx - wdt / 2, cy - hgt / 2, cx + wdt / 2, cy + hgt / 2);
    wg.addColorStop(0, mix('#e8a06a', '#2a3560', n));
    wg.addColorStop(0.55, mix('#9db8c9', '#22304f', n));
    wg.addColorStop(1, mix('#c97d6d', '#1c2745', n));
    ctx.fillStyle = wg;
    rrPath(cx - wdt / 2 + 16, cy - hgt / 2 + i * 14 + 12, wdt - 32, hgt - 26, 76); ctx.fill();
    // sky glints drifting on the water
    ctx.strokeStyle = `rgba(255,214,170,${0.35 * (1 - n) + 0.1})`; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const gy = cy - hgt / 2 + i * 14 + 34 + k * (hgt - 60) / 3;
      const gx = cx - wdt / 3 + ((S.t * 14 + i * 90 + k * 160) % (wdt * 0.6));
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 54, gy); ctx.stroke();
    }
  }
}

function drawLake(n) {
  // sandy shore, then water with dusk gradient
  ctx.fillStyle = mix('#c2a173', '#4d463c', n);
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 34, LAKE.ry + 30, 0, 0, 6.29); ctx.fill();
  const wg = ctx.createLinearGradient(LAKE.x - LAKE.rx, LAKE.y - LAKE.ry, LAKE.x + LAKE.rx, LAKE.y + LAKE.ry);
  wg.addColorStop(0, mix('#7d6aa8', '#131c3d', n));
  wg.addColorStop(0.45, mix('#4e6d9e', '#16264a', n));
  wg.addColorStop(0.75, mix('#d98a5f', '#2a2a52', n));
  wg.addColorStop(1, mix('#8a5a7d', '#101736', n));
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.29); ctx.fill();
  // sun/moon glitter path
  ctx.save();
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.29); ctx.clip();
  for (let i = 0; i < 46; i++) {
    const yy = LAKE.y - LAKE.ry + (i / 46) * LAKE.ry * 2;
    const spread = 30 + Math.abs(i - 20) * 7;
    const xx = LAKE.x + 300 + Math.sin(i * 2.7 + S.t * 0.9) * spread;
    ctx.strokeStyle = `rgba(255,${190 - i * 2},130,${(0.5 - Math.abs(i - 20) / 60) * (1 - n * 0.55)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(xx - 26 - (i % 4) * 9, yy); ctx.lineTo(xx + 26 + (i % 3) * 11, yy); ctx.stroke();
  }
  // ripple rings in the drizzle
  ctx.strokeStyle = 'rgba(220,230,255,0.28)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const rx = LAKE.x + Math.sin(i * 37.3) * LAKE.rx * 0.82;
    const ry = LAKE.y + Math.cos(i * 53.7) * LAKE.ry * 0.8;
    const ph = (S.t * 0.7 + i * 0.37) % 1;
    ctx.globalAlpha = (1 - ph) * 0.5 * S.rain + 0.06;
    ctx.beginPath(); ctx.ellipse(rx, ry, 6 + ph * 26, 3 + ph * 11, 0, 0, 6.29); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // lit-lantern reflections: amber streaks under island & dock lanterns
  LANTERNS.forEach((L, i) => {
    if (!S.lit[i] || !inLake(L.x, L.y + 130, 1.05)) return;
    for (let k = 0; k < 9; k++) {
      const yy = L.y + 34 + k * 17, wob = Math.sin(S.t * 2.4 + k * 1.8 + i) * (5 + k * 1.6);
      ctx.strokeStyle = `rgba(255,178,84,${0.55 - k * 0.055})`; ctx.lineWidth = 4.5 - k * 0.3;
      ctx.beginPath(); ctx.moveTo(L.x + wob - 20 + k * 2, yy); ctx.lineTo(L.x + wob + 20 - k * 2, yy); ctx.stroke();
    }
  });
  ctx.restore();
  // island
  const ig = ctx.createRadialGradient(ISLAND.x, ISLAND.y - 20, 20, ISLAND.x, ISLAND.y, ISLAND.r + 30);
  ig.addColorStop(0, mix('#7fae66', '#2c4636', n)); ig.addColorStop(0.8, mix('#5d7f4a', '#22382c', n));
  ig.addColorStop(1, mix('#c2a173', '#4d463c', n));
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.ellipse(ISLAND.x, ISLAND.y, ISLAND.r + 26, (ISLAND.r + 26) * 0.78, 0, 0, 6.29); ctx.fill();
  // dock planks
  ctx.fillStyle = mix('#8a6a4a', '#453829', n);
  for (let i = 0; i < 6; i++) ctx.fillRect(2030 + i * 26, 862, 22, 66);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 6; i++) ctx.fillRect(2030 + i * 26, 862, 3, 66);
}

function shadow(x, y, rx, ry) {
  ctx.fillStyle = 'rgba(10,8,30,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}
function drawHouse(h, n) {
  shadow(h.x, h.y + h.h / 2 + 8, h.w * 0.58, 16);
  ctx.fillStyle = mix('#e8d9bd', '#6d6257', n);
  ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.fillStyle = 'rgba(120,84,52,0.55)';
  for (let i = -1; i <= 1; i++) ctx.fillRect(h.x + i * h.w / 3 - 4, h.y - h.h / 2, 8, h.h);
  // roof: layered trapezoid with ridge
  ctx.fillStyle = mix(h.roof, '#232038', n * 0.75);
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 20, h.y - h.h / 2 + 8);
  ctx.lineTo(h.x - h.w / 4, h.y - h.h / 2 - 52);
  ctx.lineTo(h.x + h.w / 4, h.y - h.h / 2 - 52);
  ctx.lineTo(h.x + h.w / 2 + 20, h.y - h.h / 2 + 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,160,0.28)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(h.x - h.w / 4, h.y - h.h / 2 - 52); ctx.lineTo(h.x + h.w / 4, h.y - h.h / 2 - 52); ctx.stroke();
  // door + warm windows (brighter as night falls)
  ctx.fillStyle = '#4a3428'; ctx.fillRect(h.x - 15, h.y + h.h / 2 - 52, 30, 52);
  const win = 0.45 + n * 0.55;
  ctx.fillStyle = `rgba(255,${Math.round(196 - n * 20)},110,${win})`;
  ctx.fillRect(h.x - h.w / 2 + 16, h.y - 14, 26, 30);
  ctx.fillRect(h.x + h.w / 2 - 42, h.y - 14, 26, 30);
  ctx.strokeStyle = 'rgba(74,52,40,0.8)'; ctx.lineWidth = 3;
  ctx.strokeRect(h.x - h.w / 2 + 16, h.y - 14, 26, 30);
  ctx.strokeRect(h.x + h.w / 2 - 42, h.y - 14, 26, 30);
}
function drawTree(t, n) {
  shadow(t.x, t.y + 8, 34 * t.s, 10 * t.s);
  ctx.strokeStyle = mix('#5d4232', '#2c2430', n); ctx.lineWidth = 9 * t.s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.quadraticCurveTo(t.x + 6 * t.s, t.y - 40 * t.s, t.x + 2 * t.s, t.y - 72 * t.s); ctx.stroke();
  const cols = t.hue > 0.72
    ? [mix('#c96a7d', '#4a2c44', n), mix('#e08aa0', '#5d3750', n)]           // blossom tree
    : [mix('#3f6d4a', '#1e3329', n), mix('#5d8a58', '#274434', n)];
  ctx.fillStyle = cols[0];
  [[0, -104, 52], [-38, -82, 38], [38, -82, 38], [0, -72, 44]].forEach(([ox, oy, r]) => {
    ctx.beginPath(); ctx.arc(t.x + ox * t.s, t.y + oy * t.s, r * t.s, 0, 6.29); ctx.fill();
  });
  ctx.fillStyle = cols[1];
  [[-16, -112, 30], [20, -96, 26]].forEach(([ox, oy, r]) => {
    ctx.beginPath(); ctx.arc(t.x + ox * t.s, t.y + oy * t.s, r * t.s, 0, 6.29); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,190,150,0.20)';
  ctx.beginPath(); ctx.arc(t.x - 18 * t.s, t.y - 116 * t.s, 20 * t.s, 0, 6.29); ctx.fill();
}
function drawBamboo(b, n) {
  const hgt = 190 * b.s;
  ctx.strokeStyle = mix('#4e8a5f', '#23402f', n); ctx.lineWidth = 7 * b.s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(b.x, b.y);
  ctx.quadraticCurveTo(b.x + b.lean * hgt * 0.5, b.y - hgt * 0.6, b.x + b.lean * hgt, b.y - hgt); ctx.stroke();
  ctx.strokeStyle = mix('#6fae7a', '#2c4f38', n); ctx.lineWidth = 2.4;
  for (let i = 1; i < 5; i++) {
    const yy = b.y - hgt * i / 5, xx = b.x + b.lean * hgt * i / 5;
    ctx.beginPath(); ctx.moveTo(xx - 5, yy); ctx.lineTo(xx + 5, yy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + 22, yy - 8, xx + 34, yy + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xx, yy - 14); ctx.quadraticCurveTo(xx - 22, yy - 22, xx - 32, yy - 10); ctx.stroke();
  }
}
function drawShrine(n) {
  // stone steps up the hill
  for (let i = 0; i < 9; i++) {
    const yy = 860 - i * 46, wdt = 190 - i * 9;
    ctx.fillStyle = mix(i % 2 ? '#8c8fa0' : '#7a7d90', '#33364a', n);
    ctx.fillRect(1650 - wdt / 2, yy, wdt, 30);
    ctx.fillStyle = 'rgba(255,214,180,0.16)'; ctx.fillRect(1650 - wdt / 2, yy, wdt, 5);
  }
  // torii gate at the top
  const tx = 1650, ty = 470, red = mix('#b0403f', '#4a2438', n);
  shadow(tx, ty + 66, 130, 16);
  ctx.fillStyle = red;
  ctx.fillRect(tx - 92, ty - 40, 20, 106); ctx.fillRect(tx + 72, ty - 40, 20, 106);
  ctx.beginPath();                                   // curved top beam
  ctx.moveTo(tx - 140, ty - 78); ctx.quadraticCurveTo(tx, ty - 104, tx + 140, ty - 78);
  ctx.lineTo(tx + 140, ty - 56); ctx.quadraticCurveTo(tx, ty - 80, tx - 140, ty - 56);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 112, ty - 34, 224, 15);
  ctx.fillRect(tx - 8, ty - 62, 16, 28);
  // little shrine building behind
  ctx.fillStyle = mix('#e8d9bd', '#6d6257', n); ctx.fillRect(tx - 62, ty - 168, 124, 78);
  ctx.fillStyle = mix('#5d4a8a', '#232038', n);
  ctx.beginPath(); ctx.moveTo(tx - 84, ty - 162); ctx.lineTo(tx, ty - 214); ctx.lineTo(tx + 84, ty - 162); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(255,196,110,${0.5 + n * 0.5})`; ctx.fillRect(tx - 20, ty - 150, 40, 60);
  // island mini-shrine
  const ix = ISLAND.x, iy = ISLAND.y - 66;
  ctx.fillStyle = red;
  ctx.fillRect(ix - 44, iy - 16, 11, 58); ctx.fillRect(ix + 33, iy - 16, 11, 58);
  ctx.fillRect(ix - 66, iy - 40, 132, 13); ctx.fillRect(ix - 54, iy - 14, 108, 9);
}
function drawGates(n) {
  // bamboo fence + gate across the forest path
  ctx.strokeStyle = mix('#7a9a5f', '#2c4636', n); ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let x = 140; x < 1070; x += 34) {
    if (x > 590 && x < 700) continue;
    ctx.beginPath(); ctx.moveTo(x, 985); ctx.lineTo(x + 4, 918); ctx.stroke();
  }
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(130, 950); ctx.lineTo(590, 950); ctx.moveTo(700, 950); ctx.lineTo(1075, 950); ctx.stroke();
  const open = S.litCount >= 3, swing = open ? 1 : 0;
  ctx.strokeStyle = mix('#a98a63', '#4d4238', n); ctx.lineWidth = 7;
  ctx.strokeRect(596, 912, 46, 76);                                  // left leaf
  ctx.save(); ctx.translate(694, 912); ctx.rotate(-swing * 1.15); ctx.strokeRect(-46, 0, 46, 76); ctx.restore();
  if (!open) { ctx.fillStyle = '#f2c879'; ctx.beginPath(); ctx.arc(645, 950, 7, 0, 6.29); ctx.fill(); }
  // shrine stair rope gate
  if (S.litCount < 8) {
    ctx.strokeStyle = mix('#c9b896', '#5d5044', n); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(1400, 868); ctx.quadraticCurveTo(1650, 902, 1900, 868); ctx.stroke();
    ctx.fillStyle = mix('#e8d9bd', '#6d6257', n);
    for (let i = 0; i < 7; i++) { const x = 1440 + i * 70; ctx.fillRect(x, 876 + Math.sin(i / 6 * 3.14) * 14, 12, 30); }
  }
}
function drawLantern(L, lit, n, i) {
  shadow(L.x, L.y + 10, 30, 9);
  ctx.fillStyle = mix('#8c8fa0', '#33364a', n);
  ctx.fillRect(L.x - 17, L.y - 6, 34, 14);                       // base
  ctx.fillRect(L.x - 7, L.y - 58, 14, 54);                       // pillar
  ctx.fillRect(L.x - 21, L.y - 66, 42, 9);                       // tray
  // fire box
  ctx.fillStyle = mix('#6d7085', '#2a2d42', n);
  ctx.fillRect(L.x - 19, L.y - 104, 38, 40);
  const flick = 0.85 + 0.15 * Math.sin(S.t * 7 + i * 2.3);
  ctx.fillStyle = lit ? `rgba(255,${Math.round(205 * flick)},120,1)` : mix('#3a3d52', '#1c1e30', n);
  ctx.fillRect(L.x - 13, L.y - 98, 26, 28);
  if (lit) {
    ctx.fillStyle = 'rgba(255,246,214,0.95)';
    ctx.beginPath(); ctx.ellipse(L.x, L.y - 84, 6.5, 10 * flick, 0, 0, 6.29); ctx.fill();
  }
  // cap roof
  ctx.fillStyle = mix('#5d6076', '#262940', n);
  ctx.beginPath(); ctx.moveTo(L.x - 30, L.y - 102); ctx.lineTo(L.x, L.y - 128); ctx.lineTo(L.x + 30, L.y - 102); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(L.x, L.y - 132, 6, 0, 6.29); ctx.fill();
  if (!lit) {  // gentle hint pulse on the next lanterns
    ctx.strokeStyle = `rgba(242,200,121,${0.25 + 0.2 * Math.sin(S.t * 2.6 + i)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(L.x, L.y + 4, 40, 14, 0, 0, 6.29); ctx.stroke();
  }
}
function drawFigure(x, y, coat, skin, opts = {}) {
  const bob = opts.bob || 0, dir = opts.dir || 1, s = opts.s || 1;
  shadow(x, y + 6 * s, 20 * s, 7 * s);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(dir * s, s);
  // coat (tapered robe)
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-15, 4); ctx.quadraticCurveTo(-17, -34, -9, -52);
  ctx.lineTo(9, -52); ctx.quadraticCurveTo(17, -34, 15, 4);
  ctx.quadraticCurveTo(0, 10, -15, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(-15, -26, 30, 5);   // sash
  // head + hood/hair
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -64, 12.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = opts.hood || '#3a2d4d';
  ctx.beginPath(); ctx.arc(0, -68, 14, 3.35, 6.05); ctx.quadraticCurveTo(0, -84, -14, -68); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2038';
  ctx.beginPath(); ctx.arc(4.5, -63, 1.9, 0, 6.29); ctx.arc(-4.5, -63, 1.9, 0, 6.29); ctx.fill();
  ctx.restore();
}
function drawBoat(x, y, n) {
  shadow(x, y + 16, 62, 15);
  ctx.save(); ctx.translate(x, y + Math.sin(S.t * 1.8) * 2.5);
  ctx.fillStyle = mix('#8a5a3b', '#453829', n);
  ctx.beginPath();
  ctx.moveTo(-72, -6); ctx.quadraticCurveTo(-52, 26, 0, 30);
  ctx.quadraticCurveTo(52, 26, 72, -6); ctx.quadraticCurveTo(36, -18, 0, -18);
  ctx.quadraticCurveTo(-36, -18, -72, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#a9764f', '#55452f', n);
  ctx.beginPath(); ctx.ellipse(0, -9, 56, 13, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(60,38,24,0.6)'; ctx.lineWidth = 3;
  [-30, 0, 30].forEach((ox) => { ctx.beginPath(); ctx.moveTo(ox, -20); ctx.lineTo(ox, 2); ctx.stroke(); });
  // mast lantern
  ctx.strokeStyle = mix('#5d4232', '#2c2430', n); ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-44, -12); ctx.lineTo(-44, -74); ctx.stroke();
  ctx.fillStyle = S.boatFixed ? 'rgba(255,205,120,1)' : '#4a4d63';
  rrPath(-56, -92, 24, 28, 7); ctx.fill();
  ctx.restore();
}
function drawPickup(p, n) {
  const bob = Math.sin(S.t * 2.6 + p.x) * 3;
  shadow(p.x, p.y + 8, 20, 7);
  if (p.kind === 'oil') {
    ctx.fillStyle = '#7d4a8a'; rrPath(p.x - 11, p.y - 26 + bob, 22, 30, 8); ctx.fill();
    ctx.fillStyle = '#f2c879'; ctx.fillRect(p.x - 5, p.y - 36 + bob, 10, 11);
    ctx.fillStyle = 'rgba(255,220,160,0.85)'; ctx.beginPath(); ctx.arc(p.x, p.y - 12 + bob, 6, 0, 6.29); ctx.fill();
  } else {
    ctx.strokeStyle = mix('#8a6a4a', '#453829', n); ctx.lineWidth = 9; ctx.lineCap = 'round';
    [[-14, 2, 16, -8], [-16, -8, 14, 4], [-10, -16, 18, -14]].forEach(([a, b, c, d]) => {
      ctx.beginPath(); ctx.moveTo(p.x + a, p.y + b + bob * 0.4); ctx.lineTo(p.x + c, p.y + d + bob * 0.4); ctx.stroke();
    });
    ctx.strokeStyle = '#c94f6d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.x - 4, p.y - 20 + bob * 0.4); ctx.lineTo(p.x + 4, p.y + 8 + bob * 0.4); ctx.stroke();
  }
}

function drawWorld() {
  const n = S.night;
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(S.zoom, S.zoom); ctx.translate(-S.camX, -S.camY);
  drawGates(n);
  // y-sorted entities
  const ents = [];
  HOUSES.forEach((h) => ents.push({ y: h.y + h.h / 2, f: () => drawHouse(h, n) }));
  TREES.forEach((t) => ents.push({ y: t.y, f: () => drawTree(t, n) }));
  BAMBOO.forEach((b) => ents.push({ y: b.y, f: () => drawBamboo(b, n) }));
  ents.push({ y: 470, f: () => drawShrine(n) });
  [[2452, 585, 0.85, 0.9], [2672, 600, 0.95, 0.2], [2618, 700, 0.7, 0.85]].forEach(([x, y, sc, hu]) => ents.push({ y, f: () => drawTree({ x, y, s: sc, hue: hu }, n) }));
  PICKUPS.forEach((p, i) => { if (!S.taken[i]) ents.push({ y: p.y, f: () => drawPickup(p, n) }); });
  LANTERNS.forEach((L, i) => ents.push({ y: L.y, f: () => drawLantern(L, S.lit[i], n, i) }));
  NPCS.forEach((npc, i) => ents.push({
    y: npc.y,
    f: () => {
      drawFigure(npc.x, npc.y, npc.hue, '#e8b48f', { bob: Math.sin(S.t * 1.6 + i * 2) * 1.6, dir: S.px > npc.x ? 1 : -1 });
      if (Math.hypot(npc.x - S.px, npc.y - S.py) < 260) {
        ctx.font = '600 21px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(16,12,36,0.55)';
        const wdt = ctx.measureText(npc.name).width + 22;
        rrPath(npc.x - wdt / 2, npc.y - 122, wdt, 30, 9); ctx.fill();
        ctx.fillStyle = '#f6ead2'; ctx.fillText(npc.name, npc.x, npc.y - 100);
      }
    },
  }));
  if (!S.inBoat) ents.push({ y: S.boatY + 4, f: () => drawBoat(S.boatX, S.boatY, n) });
  ents.push({
    y: S.py + 2,
    f: () => {
      if (S.inBoat) drawBoat(S.px, S.py + 14, n);
      const bob = S.moving && !S.inBoat ? Math.abs(Math.sin(S.walk)) * -4 : Math.sin(S.t * 2) * 1.2;
      drawFigure(S.px, S.py - (S.inBoat ? 16 : 0), '#2e6d7a', '#f0c39a', { bob, dir: S.dir, hood: '#274b5e' });
      // keeper's hand lantern
      const hx = S.px + S.dir * 24, hy = S.py - 34 + bob + Math.sin(S.t * 3.1) * 2 - (S.inBoat ? 16 : 0);
      ctx.strokeStyle = '#3a2d4d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(S.px + S.dir * 12, S.py - 46 + bob - (S.inBoat ? 16 : 0)); ctx.lineTo(hx, hy - 12); ctx.stroke();
      ctx.fillStyle = 'rgba(255,214,140,1)'; rrPath(hx - 9, hy - 12, 18, 22, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,230,0.95)'; ctx.beginPath(); ctx.arc(hx, hy - 1, 4.5, 0, 6.29); ctx.fill();
    },
  });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());
  ctx.restore();

  // darkness + light: lit lanterns and the keeper push back the night
  const dark = 0.10 + n * 0.42 - S.litCount * 0.012;
  ctx.fillStyle = `rgba(12,14,44,${Math.max(0.04, dark)})`;
  ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  LANTERNS.forEach((L, i) => {
    if (!S.lit[i]) return;
    const flick = 0.9 + 0.1 * Math.sin(S.t * 6 + i * 2.1);
    glow(sx(L.x), sy(L.y - 84), (215 + n * 130) * S.zoom * flick, 'rgba(255,176,84,A)', 0.34 + n * 0.22);
    glow(sx(L.x), sy(L.y - 84), 62 * S.zoom, 'rgba(255,226,170,A)', 0.5);
  });
  HOUSES.forEach((h) => glow(sx(h.x), sy(h.y), 120 * S.zoom, 'rgba(255,190,110,A)', 0.10 + n * 0.10));
  glow(sx(S.px + S.dir * 24), sy(S.py - 34), 150 * S.zoom, 'rgba(255,196,110,A)', 0.30);
  if (S.boatFixed) glow(sx(S.boatX - 44), sy(S.boatY - 78), 110 * S.zoom, 'rgba(255,196,110,A)', 0.26);
  // fireflies
  for (const f of FIREFLIES) {
    const fx = sx(f.x + Math.sin(S.t * 0.7 + f.p) * 36), fy = sy(f.y + Math.cos(S.t * 0.55 + f.p * 2) * 24);
    if (fx < -20 || fx > W + 20 || fy < -20 || fy > H + 20) continue;
    const a = (0.25 + n * 0.6) * (0.5 + 0.5 * Math.sin(S.t * 2.2 + f.p * 3));
    glow(fx, fy, 13 * f.s, 'rgba(214,255,160,A)', a * 0.5);
    ctx.fillStyle = `rgba(240,255,200,${a})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.1 * f.s, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  // drizzle
  if (S.rain > 0.02) {
    ctx.strokeStyle = `rgba(205,220,255,${0.30 * S.rain})`; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath();
    const drops = Math.round(150 * S.rain);
    for (let i = 0; i < drops; i++) {
      const rx = ((i * 173.3 + S.t * 260) % (W + 80)) - 40;
      const ry = ((i * 311.7 + S.t * 620) % (H + 40)) - 20;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
  }
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(8,6,28,0)'); vg.addColorStop(1, 'rgba(8,6,28,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// ---------- HUD ----------
function panel(x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(18,14,42,0.72)';
  rrPath(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(242,200,121,0.45)'; ctx.lineWidth = 1.6;
  rrPath(x, y, w, h, r); ctx.stroke();
}
function drawHUD() {
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // title + objective, top-left
  panel(18, 16, 470, 108);
  ctx.fillStyle = '#f6ead2'; ctx.font = '700 27px Georgia, "Times New Roman", serif';
  ctx.fillText('Lantern Vale', 38, 50);
  ctx.fillStyle = '#f2c879'; ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('The Keeper\u2019s Round', 216, 50);
  ctx.fillStyle = '#e8e2f2'; ctx.font = '16.5px Georgia, serif';
  wrapText(objective(), 38, 78, 432, 21, 2);
  // lantern pips + resources, top-center-left under panel
  panel(18, 134, 470, 46);
  for (let i = 0; i < 12; i++) {
    const x = 44 + i * 27, y = 157;
    if (S.lit[i]) glow(x, y, 17, 'rgba(255,190,100,A)', 0.65);
    ctx.fillStyle = S.lit[i] ? '#ffd98a' : 'rgba(180,180,205,0.35)';
    rrPath(x - 7, y - 10, 14, 18, 5); ctx.fill();
    ctx.fillStyle = 'rgba(18,14,42,0.8)'; ctx.fillRect(x - 7, y - 13, 14, 4);
  }
  ctx.fillStyle = '#f6ead2'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`${S.litCount}/12`, 380, 164);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#cdbfe8';
  ctx.fillText(`oil ${S.oil}   wood ${S.wood}`, 38, 204);
  // dusk meter
  const mw = 200;
  ctx.fillStyle = 'rgba(18,14,42,0.72)'; rrPath(238, 188, mw, 20, 10); ctx.fill();
  const mg = ctx.createLinearGradient(238, 0, 238 + mw, 0);
  mg.addColorStop(0, '#f2a65a'); mg.addColorStop(0.6, '#8a4a7d'); mg.addColorStop(1, '#1c2450');
  ctx.fillStyle = mg; rrPath(240, 190, (mw - 4) * S.night, 16, 8); ctx.fill();
  ctx.fillStyle = '#f6ead2'; ctx.font = '13px Georgia, serif';
  ctx.fillText(S.night < 0.45 ? 'dusk' : S.night < 0.8 ? 'nightfall' : 'full night', 448, 203);
  drawMinimap();
  // controls hint, bottom-left
  panel(18, H - 52, 560, 36, 10);
  ctx.fillStyle = '#d9d2ee'; ctx.font = '15px Georgia, serif';
  ctx.fillText('WASD / click — walk & sail    E — talk · gather · light    Shift — hurry    M — sound', 34, H - 29);
  // context prompt above keeper
  if (S.prompt && !S.dialog) {
    ctx.font = '600 17px Georgia, serif';
    const wdt = ctx.measureText(S.prompt).width + 30;
    const px = Math.max(10, Math.min(W - wdt - 10, sx(S.px) - wdt / 2));
    const py = Math.max(10, sy(S.py) - 128 * S.zoom - 44);
    panel(px, py, wdt, 34, 10);
    ctx.fillStyle = '#ffe9bd'; ctx.textAlign = 'center';
    ctx.fillText(S.prompt, px + wdt / 2, py + 23);
    ctx.textAlign = 'left';
  }
  // toast
  if (S.toastT > 0 && S.toast) {
    ctx.font = '600 19px Georgia, serif';
    const wdt = Math.min(W - 60, ctx.measureText(S.toast).width + 44);
    const a = Math.min(1, S.toastT / 0.6);
    ctx.save(); ctx.globalAlpha = a;
    panel(W / 2 - wdt / 2, H - 116, wdt, 44, 12);
    ctx.fillStyle = '#ffe9bd'; ctx.textAlign = 'center';
    ctx.fillText(S.toast, W / 2, H - 88);
    ctx.restore(); ctx.textAlign = 'left';
  }
  // dialog
  if (S.dialog) {
    panel(W / 2 - 400, H - 196, 800, 128, 16);
    ctx.fillStyle = '#f2c879'; ctx.font = '700 21px Georgia, serif';
    ctx.fillText(S.dialog.name, W / 2 - 366, H - 156);
    ctx.fillStyle = '#f6ead2'; ctx.font = '19px Georgia, serif';
    wrapText(S.dialog.text, W / 2 - 366, H - 124, 732, 26, 3);
    ctx.fillStyle = '#b8aed6'; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText('E — close', W / 2 + 366, H - 84);
    ctx.textAlign = 'left';
  }
  if (S.won) drawWin();
}
function wrapText(text, x, y, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lh); lines++; line = w;
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lh);
}
function drawMinimap() {
  const mw = 252, mh = 172, x0 = W - mw - 18, y0 = 16;
  panel(x0, y0, mw, mh, 14);
  const mx = (x) => x0 + 12 + (x / WORLD.w) * (mw - 24);
  const my = (y) => y0 + 12 + (y / WORLD.h) * (mh - 24);
  ctx.save(); rrPath(x0 + 6, y0 + 6, mw - 12, mh - 12, 10); ctx.clip();
  ctx.fillStyle = '#2c4636'; ctx.fillRect(x0, y0, mw, mh);
  ctx.fillStyle = '#3f6d8a';
  ctx.beginPath(); ctx.ellipse(mx(LAKE.x), my(LAKE.y), LAKE.rx / WORLD.w * (mw - 24), LAKE.ry / WORLD.h * (mh - 24), 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d8a58';
  ctx.beginPath(); ctx.ellipse(mx(ISLAND.x), my(ISLAND.y), 13, 9, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7fae66'; ctx.fillRect(mx(2050), my(1400), 74, 44);          // terraces
  ctx.fillStyle = '#4e8a5f'; ctx.fillRect(mx(90), my(150), 66, 62);             // bamboo
  ctx.fillStyle = '#a9764f'; ctx.fillRect(mx(380), my(1280), 62, 40);           // village
  ctx.fillStyle = '#8c8fa0';
  ctx.beginPath(); ctx.moveTo(mx(1650) - 26, my(760)); ctx.lineTo(mx(1650), my(240)); ctx.lineTo(mx(1650) + 26, my(760)); ctx.closePath(); ctx.fill();
  LANTERNS.forEach((L, i) => {
    if (S.lit[i]) glow(mx(L.x), my(L.y), 11, 'rgba(255,190,100,A)', 0.8);
    ctx.fillStyle = S.lit[i] ? '#ffd98a' : 'rgba(220,220,240,0.55)';
    ctx.beginPath(); ctx.arc(mx(L.x), my(L.y), S.lit[i] ? 3.6 : 2.6, 0, 6.29); ctx.fill();
  });
  NPCS.forEach((npc) => { ctx.fillStyle = npc.hue; ctx.beginPath(); ctx.arc(mx(npc.x), my(npc.y), 3, 0, 6.29); ctx.fill(); });
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(mx(S.camX - W / S.zoom / 2), my(S.camY - H / S.zoom / 2), (W / S.zoom) / WORLD.w * (mw - 24), (H / S.zoom) / WORLD.h * (mh - 24));
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(mx(S.px), my(S.py), 4.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#2e6d7a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#f6ead2'; ctx.font = '600 13px Georgia, serif';
  ctx.fillText('THE VALE', x0 + 14, y0 + mh - 10);
}
function drawWin() {
  const a = Math.min(1, S.winT / 1.2);
  ctx.save(); ctx.globalAlpha = a;
  panel(W / 2 - 340, 196, 680, 190, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = '700 44px Georgia, serif';
  ctx.fillText('The Vale Burns Bright', W / 2, 268);
  ctx.fillStyle = '#f6ead2'; ctx.font = '20px Georgia, serif';
  ctx.fillText('All twelve guardian lanterns lit before full night.', W / 2, 308);
  ctx.fillStyle = '#cdbfe8'; ctx.font = '17px Georgia, serif';
  ctx.fillText('The villagers sleep safe. Well kept, keeper.', W / 2, 338);
  ctx.fillStyle = '#f2c879'; ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Press R to walk the round again at a new dusk', W / 2, 368);
  ctx.restore(); ctx.textAlign = 'left';
}

// ---------- deterministic scenes (?shot=) & scripted test (?test=1) ----------
const params = new URLSearchParams(location.search);
function lightFirst(k) { for (let i = 0; i < k; i++) S.lit[i] = true; S.litCount = k; }
const shot = params.get('shot');
if (shot === 'valley') {
  lightFirst(5); S.night = 0.34; S.zoom = 0.345;
  S.px = 1280; S.py = 1330; S.camLock = { x: 1700, y: 1010 }; S.camX = 1700; S.camY = 1010;
  S.oil = 5; S.wood = 2; S.rain = 0.3;
  toast('Five lanterns burn. The vale opens before you.');
} else if (shot === 'village') {
  lightFirst(2); S.night = 0.42; S.zoom = 1.02;
  S.px = 800; S.py = 1510; S.camX = 800; S.camY = 1470; S.dir = 1;
  S.dialog = { name: 'Elder Sari', text: 'Keeper, the vale dims early tonight. Twelve lanterns, before full dark — take this oil, and mind the bamboo gate.' };
  S.oil = 6; S.wood = 1; S.rain = 0.45;
} else if (shot === 'lake') {
  lightFirst(7); S.lit[8] = true; S.lit[9] = true; S.litCount = 9; S.night = 0.58; S.zoom = 0.86;
  S.boatFixed = true; S.inBoat = true;
  S.px = 2380; S.py = 760; S.boatX = 2380; S.boatY = 760;
  S.camX = 2430; S.camY = 700; S.oil = 3; S.wood = 0; S.rain = 0.7;
  toast('Drizzle on the lake. The island lantern waits.');
} else if (shot === 'night') {
  lightFirst(12); S.won = true; S.winT = 2; S.night = 0.92; S.zoom = 0.58;
  S.boatFixed = true; S.px = 1480; S.py = 720; S.camLock = { x: 1650, y: 830 };
  S.camX = 1650; S.camY = 830; S.oil = 2; S.wood = 1; S.rain = 0.15;
} else {
  toast('Dusk falls on Lantern Vale. Light the twelve guardian lanterns.');
}
if (shot) { S.toastT = 999; }

function runTest() {
  const log = [];
  const step = (name, fn) => { try { fn(); } catch (e) { throw new Error(name + ': ' + e.message); } log.push(name + ':ok'); };
  reset();
  step('move', () => { S.target = { x: 900, y: 1450 }; for (let i = 0; i < 240; i++) update(1 / 60); });
  step('dialog', () => { S.px = 845; S.py = 1495; interact(); if (!S.dialog) throw new Error('no dialog'); interact(); });
  step('light', () => { S.px = 760; S.py = 1455; interact(); if (!S.lit[0]) throw new Error('not lit'); });
  step('gate-shut', () => { if (!blocked(645, 955)) throw new Error('gate open early'); });
  step('light3', () => {
    S.px = 500; S.py = 1775; interact();
    S.px = 1280; S.py = 1315; interact();
    if (S.litCount !== 3 || blocked(645, 955)) throw new Error('gate still shut');
  });
  step('boat', () => {
    S.wood = 3; S.px = 2040; S.py = 940; interact();
    if (!S.boatFixed) throw new Error('boat not fixed');
    interact(); if (!S.inBoat) throw new Error('not aboard');
    S.target = { x: 2560, y: 720 };
    for (let i = 0; i < 900 && Math.hypot(S.px - 2560, S.py - 720) > 60; i++) update(1 / 60);
    interact(); if (S.inBoat) throw new Error('still aboard');
  });
  step('win', () => {
    S.oil = 20;
    LANTERNS.forEach((L, i) => { if (!S.lit[i]) { S.px = L.x; S.py = L.y + 55; interact(); if (S.dialog) { interact(); interact(); } } });
    if (!S.won || S.litCount !== 12) throw new Error('no win ' + S.litCount);
  });
  statusEl.textContent = 'TEST PASS ' + log.join(' ');
  document.title = 'TEST PASS';
}
if (params.get('test') === '1') {
  try { runTest(); } catch (e) { statusEl.textContent = 'TEST FAIL ' + e.message; document.title = 'TEST FAIL ' + e.message; }
}
window.__game = S;

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(dt); else { S.t += dt; if (S.won) S.winT += dt; }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawSky();
  drawGround();
  drawWorld();
  drawHUD();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
