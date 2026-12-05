/**
 * h-render.js — 一块大画布里画出 宇宙 → 本星系群 → 银河系 → 邻近恒星 → 太阳系 → 行星/地球
 * 视角由对数缩放 VIEW.L(视野半宽 = 10^L 天文单位)决定;各层按 L 淡入淡出。
 * 依赖:h-world.js, h-land.js, h-i18n.js(tr, LANG)。提供(全局):VIEW, render, resize, worldToScreen, scaleNow, projGlobe, focusMinL, focusPlanetL
 */
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, dpr = 1;
const VIEW = { L: 0.9, tgtL: null, focus: 'earth', pan: [0, 0], globe: { lat: 25, lon: 120 }, gTarget: null, pins: [], queue: null, user: false };
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); const r = cv.getBoundingClientRect(); W = Math.max(200, r.width); H = Math.max(200, r.height);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
}
const scaleAt = L => (Math.min(W, H) / 2) / Math.pow(10, L);
const planetOf = id => PL.find(p => p.id === id);
const focusA = id => id === 'moon' ? 1 : (planetOf(id) ? planetOf(id).a : 1);
const focusPlanetL = id => Math.log10(bodyRadius(id) * 1.3);          // 整颗星球刚好填满画面时的 L
const focusMinL = id => Math.log10(bodyRadius(id) * 0.1);             // 最大放大倍数
function camBase(L, t) {
  const sg = sunGal(t), wG = sm(8.3, 10.3, L), cs = [lerp(0, -sg[0], wG), lerp(0, -sg[1], wG)];
  const Lhi = Math.log10(focusA(VIEW.focus) * 1.3 + 0.02), wP = 1 - sm(Lhi - 1.2, Lhi, L), fp = bodyPos(VIEW.focus, t);
  return [lerp(cs[0], fp[0], wP), lerp(cs[1], fp[1], wP)];
}
function camNow() { const b = camBase(VIEW.L, SIM.t); return [b[0] + VIEW.pan[0], b[1] + VIEW.pan[1]]; }
function worldToScreen(x, y) { const c = camNow(), s = scaleAt(VIEW.L); return [W / 2 + (x - c[0]) * s, H / 2 + (y - c[1]) * s]; }
const scaleNow = () => scaleAt(VIEW.L);

// ---------- 背景星空 ----------
const BG = (() => { let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 160 }, () => [r(), r(), r() * 1.3 + 0.3, r() * 6]); })();
function drawBg(t) {
  ctx.fillStyle = '#03050d'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  for (const s of BG) { ctx.globalAlpha = 0.25 + 0.3 * Math.sin(t * 0.001 + s[3]); ctx.fillRect(s[0] * W, s[1] * H, s[2], s[2]); }
  ctx.globalAlpha = 1;
}
function label(txt, x, y, col, size, align) {
  ctx.font = (size || 12) + 'px system-ui,"PingFang SC","Hiragino Sans","Microsoft YaHei",sans-serif'; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(3,5,13,.85)'; ctx.strokeText(txt, x, y); ctx.fillStyle = col || '#cfd8f5'; ctx.fillText(txt, x, y);
}
const nm = (o) => o[LANG] || o.zh;                 // {zh,ja,en} → 当前语言
const bn = id => (typeof BODY !== 'undefined' && BODY[id]) ? (LANG === 'en' ? BODY[id].en : LANG === 'ja' ? BODY[id].ja.replace(/(.+?)\(.*\)/, '$1') : BODY[id].zh) : id;

// ---------- 宇宙 / 本星系群 / 银河系 / 邻近恒星 ----------
function drawUniverse(t, a) {
  const s = scaleNow(), sg = sunGal(t), c = camNow();
  ctx.globalAlpha = a;
  for (const d of uniDots) {
    const x = W / 2 + (d[0] - sg[0] - c[0]) * s, y = H / 2 + (d[1] - sg[1] - c[1]) * s; if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
    ctx.fillStyle = d[2] > 0.7 ? '#ffe2b0' : '#bcd0ff'; const z = 1 + d[2] * 1.6; ctx.fillRect(x, y, z, z);
  }
  const cx = W / 2 + (-sg[0] - c[0]) * s, cy = H / 2 + (-sg[1] - c[1]) * s, R = 2.9e15 * s;
  if (R > 20 && R < 4e4) { ctx.strokeStyle = 'rgba(120,160,255,.35)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    label(tr('obsUni'), cx, cy - R - 10, '#8fb0ff', 12, 'center'); }
  ctx.globalAlpha = 1;
}
function drawLocal(t, a) {
  const s = scaleNow(), sg = sunGal(t), c = camNow(), ox = W / 2 + (-sg[0] - c[0]) * s, oy = H / 2 + (-sg[1] - c[1]) * s;
  ctx.globalAlpha = a;
  const items = [{ n: tr('lvGalaxyName'), x: 0, y: 0, size: GAL.R * 2, col: '#ffe9b8' }].concat(LOCAL.map(o => ({ n: nm(o), x: o.d * Math.cos(o.ang * RAD), y: -o.d * Math.sin(o.ang * RAD), size: o.size, col: o.col })));
  for (const o of items) {
    const x = ox + o.x * s, y = oy + o.y * s, r = Math.max(3, o.size * s / 2); if (o.x * s !== 0 && Math.hypot(o.x * s, o.y * s) < 16) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, o.col); g.addColorStop(0.25, o.col + '99'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0.5, 0, 7); ctx.fill(); label(o.n, x + 6, y - r * 0.5 - 6, '#d8e2ff', 12);
  }
  ctx.globalAlpha = 1;
}
function drawGalaxy(t, a) {
  const s = scaleNow(), sg = sunGal(t), c = camNow(), ox = W / 2 + (-sg[0] - c[0]) * s, oy = H / 2 + (-sg[1] - c[1]) * s;
  ctx.globalAlpha = a;
  const R = GAL.R * s, g = ctx.createRadialGradient(ox, oy, 0, ox, oy, Math.max(R, 4)); g.addColorStop(0, 'rgba(255,230,170,.55)'); g.addColorStop(0.12, 'rgba(255,215,150,.22)'); g.addColorStop(0.6, 'rgba(140,170,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, Math.max(R, 4), 0, 7); ctx.fill();
  if (R > 25) for (const st of galaxyStars) {
    const x = ox + st[0] * s, y = oy + st[1] * s; if (x < -2 || y < -2 || x > W + 2 || y > H + 2) continue;
    ctx.fillStyle = st[3] ? '#ffe3b5' : '#b9ccff'; ctx.globalAlpha = a * (0.35 + 0.5 * st[2] * (R > 200 ? 1 : 0.6)); ctx.fillRect(x, y, R > 400 ? 2 : 1.2, R > 400 ? 2 : 1.2);
  }
  ctx.globalAlpha = 1;
  if (R > 30) label(tr('lvGalaxyName'), ox, oy - 14, '#ffe9b8', 13, 'center');
}
function drawNear(t, a) {
  const s = scaleNow(); ctx.globalAlpha = a;
  const [x0, y0] = worldToScreen(0, 0);
  for (const [r, n, dash] of [[1.2e2 * 1, tr('helio'), 1], [5e4, tr('oort'), 1]]) {
    const R = r * s; if (R > 14 && R < 3e4) { ctx.strokeStyle = 'rgba(150,180,255,.35)'; ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.arc(x0, y0, R, 0, 7); ctx.stroke(); ctx.setLineDash([]); label(n, x0, y0 - R - 9, '#9db6ff', 11, 'center'); }
  }
  for (const o of NEAR) {
    const d = o.ly * LY_AU, x = x0 + d * Math.cos(o.ang * RAD) * s, y = y0 - d * Math.sin(o.ang * RAD) * s, dist = Math.hypot(x - x0, y - y0);
    if (dist < 16 || x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    ctx.fillStyle = '#fff4cf'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); label(nm(o) + ' · ' + o.ly + ' ' + tr('ly'), x + 6, y, '#e8efff', 11);
  }
  ctx.globalAlpha = 1;
}

// ---------- 球体(地球 / 月球 / 各行星) ----------
function projGlobe(lat, lon, lat0, lon0) {
  const f = lat * RAD, l = (lon - lon0) * RAD, f0 = lat0 * RAD, cosc = Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l);
  return [Math.cos(f) * Math.sin(l), -(Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l)), cosc];
}
function landPath(cx, cy, R, la0, lo0) {
  for (const poly of LAND) {
    const pts = []; let any = false;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 3));
      for (let k = 0; k < n; k++) {
        const p = projGlobe(a[1] + (b[1] - a[1]) * k / n, a[0] + (b[0] - a[0]) * k / n, la0, lo0);
        if (p[2] > 0) { any = true; pts.push([p[0], p[1]]); } else { const h = Math.hypot(p[0], p[1]) || 1; pts.push([p[0] / h, p[1] / h]); }
      }
    }
    if (!any) continue;
    ctx.moveTo(cx + pts[0][0] * R, cy + pts[0][1] * R); for (let i = 1; i < pts.length; i++) ctx.lineTo(cx + pts[i][0] * R, cy + pts[i][1] * R); ctx.closePath();
  }
}
function graticule(cx, cy, R, la0, lo0) {
  const step = R > 900 ? 5 : R > 260 ? 10 : 30; ctx.beginPath();
  const line = (pts) => { let pen = false; for (const p of pts) { if (p[2] > 0) { pen ? ctx.lineTo(cx + p[0] * R, cy + p[1] * R) : ctx.moveTo(cx + p[0] * R, cy + p[1] * R); pen = true; } else pen = false; } };
  for (let lo = -180; lo < 180; lo += step) { const a = []; for (let la = -90; la <= 90; la += 3) a.push(projGlobe(la, lo, la0, lo0)); line(a); }
  for (let la = -90 + step; la < 90; la += step) { const a = []; for (let lo = -180; lo <= 180; lo += 3) a.push(projGlobe(la, lo, la0, lo0)); line(a); }
  ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 1; ctx.stroke();
}
function nightPath(cx, cy, R, sv, la0, lo0) {
  const s = projGlobe(sv.lat, sv.lon, la0, lo0), sx = s[0], sy = s[1], sz = s[2];
  if (sz > 0.9995) return false;                                   // 太阳正对着我们:整个可见面都是白天
  if (sz < -0.9995) { ctx.arc(cx, cy, R, 0, 7); return true; }       // 背着太阳:整个可见面都是夜晚
  let u = [sy * 1, -sx, 0]; const ul = Math.hypot(u[0], u[1]); u = [u[0] / ul, u[1] / ul, 0];   // u = s × z(归一化)
  const v = [s[1] * u[2] - s[2] * u[1], s[2] * u[0] - s[0] * u[2], s[0] * u[1] - s[1] * u[0]], N = 240, T = [];
  for (let i = 0; i < N; i++) { const th = i / N * 2 * Math.PI, c = Math.cos(th), d = Math.sin(th); T.push([u[0] * c + v[0] * d, u[1] * c + v[1] * d, u[2] * c + v[2] * d]); }
  let i0 = -1; for (let i = 0; i < N; i++) if (T[i][2] >= 0 && T[(i + N - 1) % N][2] < 0) { i0 = i; break; }
  if (i0 < 0) return false;
  const run = []; for (let k = 0; k < N; k++) { const p = T[(i0 + k) % N]; if (p[2] < 0) break; run.push(p); }
  ctx.moveTo(cx + run[0][0] * R, cy + run[0][1] * R); for (let k = 1; k < run.length; k++) ctx.lineTo(cx + run[k][0] * R, cy + run[k][1] * R);
  const e1 = run[0], e2 = run[run.length - 1], a1 = Math.atan2(e1[1], e1[0]), a2 = Math.atan2(e2[1], e2[0]), am = Math.atan2(-sy, -sx), nr = x => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  ctx.arc(cx, cy, R, a2, a1, !(nr(am - a2) <= nr(a1 - a2)));
  return true;
}
function drawEarthSphere(cx, cy, R, t) {
  const la0 = VIEW.globe.lat, lo0 = VIEW.globe.lon;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R); g.addColorStop(0, '#2f78c8'); g.addColorStop(1, '#123a78'); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.beginPath(); landPath(cx, cy, R, la0, lo0); ctx.fillStyle = '#4c9a52'; ctx.fill('nonzero'); ctx.lineWidth = Math.max(0.6, R / 400); ctx.strokeStyle = 'rgba(15,50,20,.55)'; ctx.stroke();
  graticule(cx, cy, R, la0, lo0);
  ctx.beginPath(); if (nightPath(cx, cy, R, sunVec(t), la0, lo0)) { ctx.fillStyle = 'rgba(2,6,26,.58)'; ctx.fill(); }
  ctx.restore();
  const h = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.1); h.addColorStop(0, 'rgba(120,180,255,.45)'); h.addColorStop(1, 'rgba(120,180,255,0)'); ctx.fillStyle = h; ctx.beginPath(); ctx.arc(cx, cy, R * 1.1, 0, 7); ctx.fill();
}
const rngSeed = s0 => { let s = s0; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
function drawOtherSphere(id, cx, cy, R, t) {
  const P = bodyPos(id, t), lx = -P[0], ly = -P[1], ll = Math.hypot(lx, ly) || 1, dx = lx / ll, dy = ly / ll;     // 指向太阳的方向(屏幕上)
  const base = { moon: '#8e8e92', mercury: '#8f8c88', venus: '#e6c88c', mars: '#b4532e', jupiter: '#d9a066', saturn: '#e8d08a', uranus: '#8be0e4', neptune: '#4d6fe0', pluto: '#c9b29c', sun: '#ffb62e' }[id] || '#999';
  if (id === 'saturn') { ctx.strokeStyle = 'rgba(227,207,154,.75)'; ctx.lineWidth = R * 0.55; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.75, R * 0.55, -0.35, 0, 7); ctx.stroke(); }
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.fillStyle = base; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  const rnd = rngSeed(id.length * 977 + id.charCodeAt(0));
  if (['jupiter', 'saturn', 'uranus', 'neptune'].includes(id)) { const cs = { jupiter: ['#c58a50', '#e8c690', '#b87a45', '#d9a066'], saturn: ['#d6bf78', '#f0dca0', '#cdb36a', '#e8d08a'], uranus: ['#9fe6ea', '#7ccbd2'], neptune: ['#3f5fc8', '#6d8cf0', '#3652b5'] }[id]; for (let i = 0; i < 14; i++) { ctx.fillStyle = cs[i % cs.length]; ctx.fillRect(cx - R, cy - R + i * R * 2 / 14, 2 * R, R * 2 / 14 + 1); }
    if (id === 'jupiter') { ctx.fillStyle = '#c4492f'; ctx.beginPath(); ctx.ellipse(cx + R * 0.2, cy + R * 0.28, R * 0.2, R * 0.11, 0, 0, 7); ctx.fill(); } }
  else if (id === 'venus') { for (let i = 0; i < 30; i++) { ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,240,200,.25)' : 'rgba(190,130,60,.22)'; ctx.beginPath(); ctx.ellipse(cx + (rnd() - .5) * 2 * R, cy + (rnd() - .5) * 2 * R, R * (.2 + rnd() * .5), R * .06, 0, 0, 7); ctx.fill(); } }
  else if (id === 'sun') { for (let i = 0; i < 60; i++) { ctx.fillStyle = rnd() < .5 ? 'rgba(255,230,120,.35)' : 'rgba(220,90,10,.28)'; ctx.beginPath(); ctx.arc(cx + (rnd() - .5) * 2 * R, cy + (rnd() - .5) * 2 * R, R * (.03 + rnd() * .1), 0, 7); ctx.fill(); } }
  else { for (let i = 0; i < 70; i++) { ctx.fillStyle = rnd() < 0.6 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(cx + (rnd() - .5) * 2 * R, cy + (rnd() - .5) * 2 * R, R * (.02 + rnd() * .09), 0, 7); ctx.fill(); }
    if (id === 'mars') { ctx.fillStyle = '#f2e6d6'; ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.95, R * 0.4, R * 0.18, 0, 0, 7); ctx.fill(); } }
  if (id !== 'sun') { const g = ctx.createRadialGradient(cx + dx * R * 0.5, cy + dy * R * 0.5, R * 0.1, cx + dx * R * 0.3, cy + dy * R * 0.3, R * 1.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.1)'); g.addColorStop(1, 'rgba(0,0,0,.82)'); ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R); }
  if (R > 40) { ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 1; graticuleSimple(cx, cy, R); }
  ctx.restore();
  if (id === 'saturn') { ctx.save(); ctx.beginPath(); ctx.rect(cx - R * 2.2, cy, R * 4.4, R * 2); ctx.clip(); ctx.strokeStyle = 'rgba(227,207,154,.8)'; ctx.lineWidth = R * 0.55; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.75, R * 0.55, -0.35, 0, 7); ctx.stroke(); ctx.restore(); }
  if (id === 'sun') { const h = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 2.2); h.addColorStop(0, 'rgba(255,190,70,.55)'); h.addColorStop(1, 'rgba(255,190,70,0)'); ctx.fillStyle = h; ctx.beginPath(); ctx.arc(cx, cy, R * 2.2, 0, 7); ctx.fill(); }
}
function graticuleSimple(cx, cy, R) { const la0 = VIEW.globe.lat, lo0 = VIEW.globe.lon; graticule(cx, cy, R, la0, lo0); }
function drawPins(cx, cy, R, t) {
  const la0 = VIEW.globe.lat, lo0 = VIEW.globe.lon, pulse = 1 + 0.3 * Math.sin(t * 0.008);
  if (VIEW.focus === 'earth' && R > 420) for (const c of CITIES) { const p = projGlobe(c[3], c[4], la0, lo0); if (p[2] < 0.15) continue; const x = cx + p[0] * R, y = cy + p[1] * R; if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); label(c[{ zh: 0, ja: 1, en: 2 }[LANG]], x + 5, y, '#dfe8ff', 11); }
  VIEW.pins.forEach((pin, i) => {
    const p = projGlobe(pin.la, pin.lo, la0, lo0); if (p[2] < 0.02) return; const x = cx + p[0] * R, y = cy + p[1] * R, now = pin.now;
    ctx.fillStyle = now ? '#ff4d4d' : 'rgba(255,170,90,.8)'; ctx.beginPath(); ctx.arc(x, y, now ? 6 * pulse : 4, 0, 7); ctx.fill();
    if (now) { ctx.strokeStyle = 'rgba(255,90,90,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 12 * pulse, 0, 7); ctx.stroke(); }
    if (pin.label && (now || R > 600)) label((pin.n ? pin.n + ' ' : '') + pin.label, x + 10, y - 12, now ? '#fff' : '#ffd9a8', now ? 13 : 11);
  });
}
// ---------- 太阳系 ----------
function drawSolar(t, aSolar, L) {
  const s = scaleNow(), [x0, y0] = worldToScreen(0, 0);
  const sr = Math.max(3, SUN_R * s);
  if (sr > 14) drawOtherSphere('sun', x0, y0, sr, t); else { const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, sr * 3.5); g.addColorStop(0, 'rgba(255,215,110,1)'); g.addColorStop(1, 'rgba(255,170,50,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x0, y0, sr * 3.5, 0, 7); ctx.fill(); }
  if (L < 3) label(bn('sun'), x0 + sr + 6, y0 - 4, '#ffd98a', 12);
  ctx.globalAlpha = aSolar;
  if (L > -0.7 && L < 2.6) { ctx.strokeStyle = 'rgba(150,150,150,.045)'; ctx.lineWidth = 1.0 * s; ctx.beginPath(); ctx.arc(x0, y0, 2.7 * s, 0, 7); ctx.stroke(); }
  if (L > 0.6 && L < 3.2) { ctx.strokeStyle = 'rgba(120,150,200,.06)'; ctx.lineWidth = 20 * s; ctx.beginPath(); ctx.arc(x0, y0, 40 * s, 0, 7); ctx.stroke(); if (L > 1.2) label(tr('kuiper'), x0, y0 - 52 * s, '#7f93c4', 11, 'center'); }
  for (const p of PL) {
    const R0 = p.a * s;
    if (R0 < 6e4) { ctx.strokeStyle = p.id === VIEW.focus ? 'rgba(255,180,84,.55)' : 'rgba(110,130,190,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x0, y0, R0, 0, 7); ctx.stroke(); }
    const P = planetPos(p, t), x = x0 + P[0] * s, y = y0 + P[1] * s, pr = p.r * s;
    if (x < -300 && pr < 100) continue;
    if (p.id === 'earth' && pr > 22) { if (VIEW.focus !== 'earth') drawEarthSphere(x, y, pr, t); }
    else if (pr > 14) drawOtherSphere(p.id, x, y, pr, t);
    else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, Math.max(p.mp, pr), 0, 7); ctx.fill(); }
    if (p.id === VIEW.focus && pr <= 30) { ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, Math.max(p.mp, pr) + 5 + 2 * Math.sin(t * .006), 0, 7); ctx.stroke(); }
    if (L < 2.7 && pr < 40) label(bn(p.id), x + Math.max(p.mp, pr) + 5, y - 2, p.id === VIEW.focus ? '#ffcf8a' : '#aab6d8', 12);
  }
  // 月球:缩小到 Earth 附近时显示
  if (L < -0.4) {
    const e = planetPos(PL[2], t), M = moonPos(t), ex = x0 + e[0] * s, ey = y0 + e[1] * s, mx = x0 + M[0] * s, my = y0 + M[1] * s, mr = MOONP.r * s;
    ctx.strokeStyle = 'rgba(200,200,210,.3)'; ctx.setLineDash([3, 5]); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ex, ey, MOONP.a * s, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (mr > 14) { if (VIEW.focus !== 'moon' || mr < 3e3) drawOtherSphere('moon', mx, my, mr, t); } else { ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(mx, my, Math.max(1.8, mr), 0, 7); ctx.fill(); }
    if (mr < 40) label(bn('moon'), mx + 6, my - 2, '#c9c9d0', 11);
  }
  ctx.globalAlpha = 1;
  // 焦点球体(地球带陆地/昼夜,其它行星带纹理)
  const fp = bodyPos(VIEW.focus, t), fx = x0 + fp[0] * s, fy = y0 + fp[1] * s, fr = bodyRadius(VIEW.focus) * s;
  if (fr > 14 && VIEW.focus !== 'sun') {
    if (VIEW.focus === 'earth') drawEarthSphere(fx, fy, fr, t); else drawOtherSphere(VIEW.focus, fx, fy, fr, t);
    drawPins(fx, fy, fr, t);
    VIEW.sphere = [fx, fy, fr];
  } else VIEW.sphere = null;
}
function render(t) {
  if (!W) resize();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawBg(t);
  const L = VIEW.L;
  const aUni = sm(11.6, 13.0, L), aLoc = sm(10.2, 11.0, L) * (1 - sm(12.6, 13.6, L)), aGal = sm(7.6, 8.8, L) * (1 - sm(11.4, 12.6, L)), aNear = sm(2.8, 3.8, L) * (1 - sm(7.6, 8.6, L)), aSol = 1 - sm(3.2, 4.6, L);
  if (aUni > 0.01) drawUniverse(SIM.t, aUni);
  if (aGal > 0.01) drawGalaxy(SIM.t, aGal);
  if (aLoc > 0.01) drawLocal(SIM.t, aLoc);
  if (aNear > 0.01) drawNear(SIM.t, aNear);
  if (L < 8.8) drawSolar(SIM.t, aSol, L);
  if (L >= 8.8) { const sgx = worldToScreen(0, 0); ctx.strokeStyle = '#ffb454'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sgx[0], sgx[1], 6 + 2 * Math.sin(t * .005), 0, 7); ctx.stroke(); if (L < 11.2) label(tr('weAreHere'), sgx[0] + 12, sgx[1] - 12, '#ffcf8a', 12); }
}
