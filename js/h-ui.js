/**
 * h-ui.js — 首页交互:缩放/拖动、时间流速、事件播放、信息卡片、计划
 * 依赖:h-i18n.js, h-world.js, h-render.js, data/events2.js, data/bodies.js, map.js(isInChina, mapUrls)
 */
const $ = id => document.getElementById(id);
const TZLON = -new Date().getTimezoneOffset() / 60 * 15;
VIEW.globe.lon = TZLON; VIEW.globe.lat = 25;
let speedTouched = false, CARD = { mode: null };
const PLAY = { ev: null, idx: 0, hold: 0, done: false, gapSpeed: 0 };
const stepT = st => (Date.parse(st.dt) - J2000) / 1000;
const pick = a => a[LL3.indexOf(LANG)];
const yFmt = y => y > 0 ? String(y) : (LANG === 'en' ? (1 - y) + ' BC' : (LANG === 'ja' ? '紀元前' : '公元前') + (1 - y) + (LANG === 'en' ? '' : '年'));
const utcStr = t => { const d = new Date(J2000 + t * 1000); return yFmt(d.getUTCFullYear()) + '-' + P2(d.getUTCMonth() + 1) + '-' + P2(d.getUTCDate()) + ' ' + P2(d.getUTCHours()) + ':' + P2(d.getUTCMinutes()) + ' UTC'; };
const solarStr = (t, lon) => { const h = (((t / 3600 + 12 + lon / 15) % 24) + 24) % 24; return P2(Math.floor(h)) + ':' + P2(Math.floor((h % 1) * 60)); };

// ---------- 视角动画 / 缩放 ----------
const evL = v => Math.max(v, -4.9);
const clampL = L => Math.max(focusMinL(VIEW.focus), Math.min(15.7, L));
function flyTo(focus, L, globe) {
  VIEW.settle = true;
  if (globe) VIEW.gTarget = { lat: globe.lat, lon: globe.lon };
  if (focus !== VIEW.focus) { const sw = Math.max(Math.log10(focusA(VIEW.focus) * 1.3 + 0.02), Math.log10(focusA(focus) * 1.3 + 0.02)) + 0.4; VIEW.queue = { focus, L }; VIEW.tgtL = Math.max(VIEW.L, sw); }
  else { VIEW.queue = null; VIEW.tgtL = L; }
}
function animView(dt) {
  if (VIEW.tgtL != null) {
    const d = VIEW.tgtL - VIEW.L, sp = Math.max(Math.abs(d) * 3, 2.2) * dt;
    VIEW.L = Math.abs(d) <= sp ? VIEW.tgtL : VIEW.L + Math.sign(d) * Math.min(sp, 9 * dt);
    if (Math.abs(VIEW.tgtL - VIEW.L) < 1e-4) {
      VIEW.L = VIEW.tgtL; VIEW.tgtL = null;
      if (VIEW.queue) { const q = VIEW.queue; VIEW.queue = null; VIEW.focus = q.focus; VIEW.pan = [0, 0]; VIEW.tgtL = q.L; }
    }
  }
  if (VIEW.settle) {
    const k = Math.max(0, 1 - dt * 4), lim = 2 * Math.pow(10, VIEW.L);
    VIEW.pan[0] *= k; VIEW.pan[1] *= k; const m = Math.hypot(VIEW.pan[0], VIEW.pan[1]);
    if (m > lim) { VIEW.pan[0] *= lim / m; VIEW.pan[1] *= lim / m; }
    if (m < 1e-12 * lim || (VIEW.tgtL == null && !VIEW.queue && m < 1e-4 * lim)) { VIEW.pan = [0, 0]; if (VIEW.tgtL == null && !VIEW.queue) VIEW.settle = false; }
  }
  VIEW.L = clampL(VIEW.L);
  const g = VIEW.globe, T = VIEW.gTarget;
  if (T) { const k = Math.min(1, dt * 3.2); let dl = ((T.lon - g.lon + 540) % 360) - 180; g.lon += dl * k; g.lat += (T.lat - g.lat) * k; if (Math.abs(dl) < 0.01 && Math.abs(T.lat - g.lat) < 0.01) { g.lon = T.lon; g.lat = T.lat; VIEW.gTarget = null; } }
  if (g.lon > 180) g.lon -= 360; if (g.lon < -180) g.lon += 360;
}
function zoomAt(newL, px, py) {
  newL = clampL(newL); const s0 = scaleAt(VIEW.L), c0 = camNow(), w = [c0[0] + (px - W / 2) / s0, c0[1] + (py - H / 2) / s0];
  VIEW.settle = false; VIEW.L = newL; VIEW.tgtL = null; VIEW.queue = null; const s1 = scaleAt(newL), b = camBase(newL, SIM.t);
  VIEW.pan = [w[0] - b[0] - (px - W / 2) / s1, w[1] - b[1] - (py - H / 2) / s1];
}

// ---------- 时间 ----------
const PLAYS = { live: true };
function setSpeed(i, touched) { SIM.speed = SPEEDS[i]; SIM.si = i; if (touched) speedTouched = true; if (i !== 0) SIM.live = false; buildSpeeds(); }
function buildSpeeds() { const box = $('speeds'); box.innerHTML = ''; SPEED_NAMES[LANG].forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.className = (SIM.si === i ? 'on' : ''); b.onclick = () => { setSpeed(i, true); if (i === 0 && !PLAY.ev) { /* 1 秒=1 秒:不强制回到现在 */ } }; box.append(b); }); }
function advance(dt) {
  if (!SIM.running) return;
  if (SIM.live && SIM.speed === 1) { SIM.t = (Date.now() - J2000) / 1000; return; }
  let step = dt * SIM.speed;
  if (PLAY.ev && !PLAY.done) {
    if (PLAY.hold > 0) { PLAY.hold -= dt; if (PLAY.hold <= 0 && PLAY.idx >= PLAY.ev.steps.length) endPlay(); return; }
    const st = PLAY.ev.steps[PLAY.idx]; if (!st) { endPlay(); return; }
    const tn = stepT(st), gap = tn - SIM.t;
    if ($('skip').checked && PLAY.gapSpeed > SIM.speed) step = dt * PLAY.gapSpeed;
    if (step >= gap) { SIM.t = tn; triggerStep(); return; }
  }
  SIM.t += step;
}
function nextGap() { const st = PLAY.ev && PLAY.ev.steps[PLAY.idx]; PLAY.gapSpeed = st ? Math.max(0, (stepT(st) - SIM.t) / 6) : 0; }
function startEvent(ev) {
  const s0 = ev.steps[0];
  PLAY.ev = ev; PLAY.idx = 0; PLAY.hold = 0; PLAY.done = false; SIM.live = false; SIM.running = true;
  if (!speedTouched) setSpeed(ev.rec, false);
  SIM.t = stepT(s0) - SIM.speed * 2.5; VIEW.pins = []; nextGap();
  flyTo('earth', evL(s0.L != null ? s0.L : ev.L), { lat: s0.la, lon: s0.lo });
  CARD = { mode: 'event' }; renderCard(); buildEvents(); updatePP();
}
function triggerStep() {
  const ev = PLAY.ev, st = ev.steps[PLAY.idx]; PLAY.idx++;
  VIEW.pins = ev.steps.slice(0, PLAY.idx).map((q, i) => ({ la: q.la, lo: q.lo, n: i + 1, label: pick(q.place), now: i === PLAY.idx - 1 }));
  VIEW.focus === 'earth' || (VIEW.focus = 'earth');
  VIEW.gTarget = { lat: st.la, lon: st.lo }; VIEW.tgtL = evL(st.L != null ? st.L : ev.L);
  PLAY.hold = $('hold').checked ? 3.6 : (PLAY.idx >= ev.steps.length ? 0.01 : 0);
  nextGap(); renderCard();
}
function endPlay() { PLAY.done = true; SIM.running = false; renderCard(); updatePP(); }
function jumpEvent(e) {
  SIM.live = false; PLAY.ev = null; SIM.t = e.dt ? (Date.parse(e.dt) - J2000) / 1000 : (e.y - 2000) * YEAR; SIM.running = true;
  VIEW.pins = [{ la: e.la, lo: e.lo, label: pick(e.t), now: true }];
  flyTo(e.p, focusPlanetL(e.p), { lat: e.la, lon: e.lo }); CARD = { mode: 'point', e }; renderCard(); buildEvents(); updatePP();
}
function gotoNow() { PLAY.ev = null; VIEW.pins = []; SIM.t = (Date.now() - J2000) / 1000; SIM.live = true; SIM.running = true; setSpeed(0, true); speedTouched = false; CARD = { mode: null }; renderCard(); buildEvents(); updatePP(); }
function updatePP() { $('pp').textContent = SIM.running ? tr('pause') : tr('play'); }
$('pp').onclick = () => { SIM.running = !SIM.running; if (SIM.running && PLAY.done) { PLAY.done = false; } updatePP(); };
$('nowb').onclick = gotoNow;

// ---------- 信息卡片 ----------
function renderCard() {
  const c = $('card'); c.innerHTML = '';
  if (!CARD.mode) { c.hidden = true; return; }
  c.hidden = false; const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.onclick = () => { CARD = { mode: null }; c.hidden = true; }; c.append(x);
  const add = (tag, txt, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = txt; c.append(e); return e; };
  if (CARD.mode === 'event') {
    const ev = PLAY.ev, n = ev.steps.length, k = Math.min(PLAY.idx, n), st = ev.steps[Math.max(0, k - 1)];
    add('h4', pick(ev.t)); add('div', pick(ev.sum), 'mut');
    if (k > 0) {
      const tt = stepT(st); add('div', (PLAY.done ? tr('ended') : tr('playing')) + ' · ' + k + ' / ' + n, 'pl');
      add('div', utcStr(tt) + ' · ' + (LANG === 'en' ? 'local solar ≈ ' : LANG === 'ja' ? '現地の太陽時 ≈ ' : '当地太阳时 ≈ ') + solarStr(tt, st.lo), 't'); add('div', '📍 ' + pick(st.place), 'pl'); add('div', pick(st.text));
      if (st.approx) add('div', tr('approx'), 'mut');
    } else add('div', '…', 'mut');
    const log = document.createElement('div'); log.className = 'log';
    ev.steps.slice(0, k).forEach((q, i) => { const d = document.createElement('div'); d.innerHTML = '<b>' + (i + 1) + '</b> ' + utcStr(stepT(q)).replace(/ \d\d:\d\d UTC$/, '') + ' · ' + pick(q.place); if (i === k - 1) d.style.color = '#fff'; log.append(d); }); c.append(log);
    const bt = document.createElement('div'); bt.className = 'btns';
    const mk = (txt, f) => { const b = document.createElement('button'); b.textContent = txt; b.onclick = f; bt.append(b); };
    mk(tr('next'), () => { if (PLAY.done) return; const s = PLAY.ev.steps[PLAY.idx]; if (!s) { endPlay(); return; } SIM.running = true; SIM.t = stepT(s); PLAY.hold = 0; triggerStep(); updatePP(); });
    mk(tr('replay'), () => startEvent(ev)); mk(tr('recBtn') + SPEED_NAMES[LANG][ev.rec], () => { setSpeed(ev.rec, true); });
    c.append(bt);
  } else if (CARD.mode === 'point') {
    const e = CARD.e; add('h4', pick(e.t)); add('div', pick(e.d)); add('div', tr('jump'), 'mut');
  } else if (CARD.mode === 'body') {
    const id = CARD.id, B = BODY[id]; add('h4', (B ? B.e + ' ' : '') + bn(id) + (B ? ' · ' + B.zh + ' · ' + B.en : ''));
    if (LANG === 'zh' && B && B.facts) { const ul = document.createElement('ul'); ul.style.margin = '2px 0'; ul.style.paddingLeft = '16px'; B.facts.slice(0, 3).forEach(f => { const li = document.createElement('li'); li.textContent = f; ul.append(li); }); c.append(ul); }
    if (id === 'earth') { const sv = sunVec(SIM.t); add('div', ({ zh: '太阳直射点:', ja: '太陽が真上にくる点:', en: 'Subsolar point: ' })[LANG] + Math.abs(sv.lat).toFixed(1) + '°' + (sv.lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(sv.lon).toFixed(0) + '°' + (sv.lon >= 0 ? 'E' : 'W'), 'mut'); }
    if (B && B.nasa) { const a = document.createElement('a'); a.href = B.nasa; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '🛰 ' + tr('nasa'); c.append(a); }
  } else if (CARD.mode === 'loc') {
    const { la, lo } = CARD; add('h4', '📍 ' + tr('pos')); add('div', la.toFixed(2) + '°, ' + lo.toFixed(2) + '°' + (isInChina(la, lo) ? ' · CN' : ''), 't');
    const u = mapUrls(la, lo), bt = document.createElement('div'); bt.className = 'btns';
    [[tr('mapG'), u.google], [tr('mapT'), u.tencent]].forEach(([n, h]) => { const a = document.createElement('a'); a.href = h; a.target = '_blank'; a.rel = 'noopener'; a.textContent = n; a.style.marginRight = '10px'; bt.append(a); }); c.append(bt);
  }
}

// ---------- 事件列表 / 计划 ----------
let plans = []; try { plans = JSON.parse(localStorage.getItem('tsplans') || '[]'); } catch (e) {}
function buildEvents() {
  const box = $('events'); box.innerHTML = '';
  ['war', 'sci', 'old', 'fut'].forEach(g => {
    const list = EVENTS.filter(e => e.grp === g); if (!list.length) return;
    const wrap = document.createElement('div'); wrap.className = 'egrp'; wrap.innerHTML = '<b>' + pick(EV_GROUPS[g]) + '</b>'; const row = document.createElement('div');
    list.forEach(e => { const b = document.createElement('button'); b.className = 'echip' + (e.steps || e.url ? ' war' : '') + ((PLAY.ev === e || (CARD.mode === 'point' && CARD.e === e)) ? ' live' : ''); b.textContent = (e.steps || e.url ? '▶ ' : '') + pick(e.t); b.onclick = () => { if (e.url) location.href = e.url; else if (e.steps) startEvent(e); else jumpEvent(e); }; row.append(b); });
    wrap.append(row); box.append(wrap);
  });
}
function buildPlans() {
  const pl = $('planlist'); pl.innerHTML = '';
  plans.forEach((p, i) => { const b = document.createElement('button'); b.className = 'echip plan'; b.textContent = '⭐ ' + p.date + ' ' + p.t; b.onclick = () => jumpEvent({ dt: p.date + 'T00:00:00Z', p: 'earth', la: p.la, lo: p.lo, t: [p.t, p.t, p.t], d: [p.l + ' · ' + p.date, p.l + ' · ' + p.date, p.l + ' · ' + p.date] }); pl.append(b); });
}
const CITY = [['东京', '東京', 'Tokyo', 35.68, 139.69], ['京都', '京都', 'Kyoto', 35.01, 135.77], ['北京', '北京', 'Beijing', 39.9, 116.4], ['香港', '香港', 'Hong Kong', 22.3, 114.17], ['巴黎', 'パリ', 'Paris', 48.86, 2.35], ['纽约', 'ニューヨーク', 'New York', 40.71, -74], ['悉尼', 'シドニー', 'Sydney', -33.87, 151.2]];
function buildCities() { $('pc').innerHTML = ''; CITY.forEach((c, i) => { const o = document.createElement('option'); o.value = i; o.textContent = pick(c); $('pc').append(o); }); }
$('add').onclick = () => { const d = $('pd').value, x = $('px').value.trim(); if (!d || !x) return; const c = CITY[$('pc').value]; plans.push({ date: d, t: x, l: pick(c), la: c[3], lo: c[4] }); try { localStorage.setItem('tsplans', JSON.stringify(plans)); } catch (e) {} $('px').value = ''; buildPlans(); };

// ---------- 画布交互 ----------
function rectXY(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
const ptrs = new Map(); let pinch = null, moved = 0, t0 = 0;
function overSphere(x, y) { const S = VIEW.sphere; return S && S[2] > 60 && Math.hypot(x - S[0], y - S[1]) < S[2]; }
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const [x, y] = rectXY(e); ptrs.set(e.pointerId, [x, y]); moved = 0; t0 = performance.now(); cv.classList.add('drag'); if (ptrs.size === 2) { const a = [...ptrs.values()]; pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); } });
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; const [x, y] = rectXY(e), p = ptrs.get(e.pointerId), dx = x - p[0], dy = y - p[1];
  if (ptrs.size === 1) {
    moved += Math.abs(dx) + Math.abs(dy);
    if (overSphere(p[0], p[1])) { const S = VIEW.sphere, g = VIEW.globe; VIEW.gTarget = null; g.lon -= dx / S[2] * 57.3 / Math.max(0.35, Math.cos(g.lat * RAD)); g.lat = Math.max(-85, Math.min(85, g.lat + dy / S[2] * 57.3)); if (g.lon > 180) g.lon -= 360; if (g.lon < -180) g.lon += 360; }
    else { const s = scaleNow(); VIEW.pan[0] -= dx / s; VIEW.pan[1] -= dy / s; VIEW.tgtL = null; VIEW.queue = null; VIEW.settle = false; }
  } else if (ptrs.size === 2) {
    ptrs.set(e.pointerId, [x, y]); const a = [...ptrs.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); moved += 99;
    if (pinch && d > 0) { zoomAt(VIEW.L - Math.log10(d / pinch), (a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2); pinch = d; }
  }
  ptrs.set(e.pointerId, [x, y]);
});
function endPtr(e) { if (!ptrs.has(e.pointerId)) return; const [x, y] = ptrs.get(e.pointerId); const single = ptrs.size === 1; ptrs.delete(e.pointerId); pinch = null; if (!ptrs.size) cv.classList.remove('drag'); if (single && moved < 8 && performance.now() - t0 < 500 && e.type === 'pointerup') clickAt(x, y); }
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = rectXY(e); zoomAt(VIEW.L + Math.max(-120, Math.min(120, e.deltaY)) * (e.ctrlKey ? 0.006 : 0.0014), x, y); }, { passive: false });
$('zin').onclick = () => zoomAt(VIEW.L - 0.4, W / 2, H / 2); $('zout').onclick = () => zoomAt(VIEW.L + 0.4, W / 2, H / 2);
function clickAt(x, y) {
  const S = VIEW.sphere;
  if (S && S[2] > 90 && Math.hypot(x - S[0], y - S[1]) < S[2] && VIEW.focus === 'earth') {            // 点地球:显示经纬度和地图链接
    const px = (x - S[0]) / S[2], Y = -(y - S[1]) / S[2], rho = Math.hypot(px, Y), c = Math.asin(Math.min(1, rho)), f0 = VIEW.globe.lat * RAD, l0 = VIEW.globe.lon;
    const la = Math.asin(Math.cos(c) * Math.sin(f0) + (rho ? Y * Math.sin(c) * Math.cos(f0) / rho : 0)) / RAD, lo = l0 + Math.atan2(px * Math.sin(c), rho * Math.cos(f0) * Math.cos(c) - Y * Math.sin(f0) * Math.sin(c)) / RAD;
    CARD = { mode: 'loc', la, lo: ((lo + 540) % 360) - 180 }; renderCard(); return;
  }
  if (VIEW.L > 4) return;
  const s = scaleNow(), cand = [['sun', ...worldToScreen(0, 0), SUN_R * s]];
  PL.forEach(p => { const P = planetPos(p, SIM.t), q = worldToScreen(P[0], P[1]); cand.push([p.id, q[0], q[1], p.r * s]); });
  if (VIEW.L < -0.4) { const M = moonPos(SIM.t), q = worldToScreen(M[0], M[1]); cand.push(['moon', q[0], q[1], MOONP.r * s]); }
  let best = null, bd = 1e9; cand.forEach(c => { const d = Math.hypot(x - c[1], y - c[2]), lim = Math.max(c[3], 8) + 10; if (d < lim && d < bd) { bd = d; best = c[0]; } });
  if (best) { CARD = { mode: 'body', id: best }; renderCard(); flyTo(best, focusPlanetL(best)); }
}

// ---------- 层级标签 / 梯子 ----------
function levelKey(L) { return L > 13 ? 'lvUniverse' : L > 10.7 ? 'lvLocal' : L > 8.2 ? 'lvGalaxy' : L > 3.4 ? 'lvNear' : L > -1.2 ? 'lvSolar' : L > focusPlanetL(VIEW.focus) + 0.9 ? 'lvPlanetSys' : 'lvPlanet'; }
function scaleText(L) {
  const au = Math.pow(10, L), f = (v, d) => v >= 100 ? Math.round(v).toLocaleString('en') : v.toPrecision(d || 2);
  if (au < 0.05) { const km = au * AU_KM; return km >= 1e4 ? f(km / 1e4) + ({ zh: ' 万公里', ja: ' 万km', en: '0,000 km' })[LANG] : f(km) + ' km'; }
  if (au < 6000) return f(au) + ({ zh: ' 天文单位', ja: ' 天文単位', en: ' AU' })[LANG];
  const ly = au / LY_AU;
  if (LANG === 'en') return ly < 1e6 ? f(ly) + ' ly' : ly < 1e9 ? f(ly / 1e6) + ' million ly' : f(ly / 1e9) + ' billion ly';
  const u = LANG === 'zh' ? ['光年', '万光年', '亿光年'] : ['光年', '万光年', '億光年'];
  return ly < 1e4 ? f(ly) + ' ' + u[0] : ly < 1e8 ? f(ly / 1e4) + ' ' + u[1] : f(ly / 1e8) + ' ' + u[2];
}
const LADDER = [['gUniverse', 15.45], ['gLocal', 11.7], ['gGalaxy', 9.75], ['gNear', 5.2], ['gSolar', 1.85], ['gInner', 0.45], ['gEarth', null], ['gMoon', -2.45]];
function buildLadder() {
  const box = $('ladder'); box.innerHTML = '';
  LADDER.forEach(([k, L], i) => { const b = document.createElement('button'); b.dataset.k = k; b.textContent = tr(k); b.onclick = () => { CARD = { mode: null }; renderCard(); if (k === 'gEarth') { flyTo('earth', focusPlanetL('earth')); } else if (k === 'gMoon') flyTo('earth', L); else flyTo(VIEW.focus === 'moon' ? 'earth' : VIEW.focus, L); }; box.append(b); });
  const sel = document.createElement('select'); sel.id = 'bodysel'; sel.style.cssText = 'flex:0 0 auto;border-radius:16px;background:rgba(17,26,51,.85);color:#fff;border-color:#3a4a8a;font-size:13px';
  const o0 = document.createElement('option'); o0.textContent = '🪐'; o0.value = ''; sel.append(o0);
  ['sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].forEach(id => { const o = document.createElement('option'); o.value = id; o.textContent = (BODY[id] ? BODY[id].e + ' ' : '') + bn(id); sel.append(o); });
  sel.onchange = () => { if (sel.value) { CARD = { mode: 'body', id: sel.value }; renderCard(); flyTo(sel.value, focusPlanetL(sel.value)); sel.value = ''; } }; box.append(sel);
}
let lastKey = '';
function updateHud(now) {
  const L = VIEW.L, f = fmtTime(SIM.t, LANG), key = f.main + '|' + f.sub + '|' + LANG + '|' + SIM.si + '|' + L.toFixed(2);
  if (key !== lastKey) {
    lastKey = key; $('clk').textContent = f.main; $('clk2').textContent = f.sub || (SIM.live ? tr('local') : '');
    $('spd').textContent = SIM.live && SIM.speed === 1 ? '' : (SIM.running ? '' : '⏸ ') + SPEED_NAMES[LANG][SIM.si ?? 0];
    $('lvname').textContent = tr(levelKey(L)); $('lvscale').textContent = tr('view') + scaleText(L);
    let bi = -1, bd = 9; LADDER.forEach(([k, l], i) => { const lv = l == null ? focusPlanetL('earth') : l; const d = Math.abs(lv - L); if (d < bd) { bd = d; bi = i; } });
    $('ladder').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === bi && bd < 0.9));
  }
}
// ---------- 启动 ----------
SIM.si = 0; let last = performance.now();
function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; advance(dt); animView(dt); render(now); updateHud(now); requestAnimationFrame(frame); }
function init() {
  new ResizeObserver(resize).observe($('stage')); resize();
  onLang(() => { buildSpeeds(); buildEvents(); buildLadder(); buildCities(); buildPlans(); renderCard(); updatePP(); lastKey = ''; });
  document.querySelectorAll('.langs button').forEach(b => b.onclick = () => setLang(b.dataset.l));
  applyI18n(); requestAnimationFrame(frame);
}
init();
// 调试/测试接口
window.TS = { VIEW, SIM, PLAY, flyTo, startEvent, jumpEvent, setSpeed, zoomAt, gotoNow };
