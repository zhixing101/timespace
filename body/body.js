/**
 * body/body.js — 人体探秘引擎
 * 坐标:米,脚底 y=0,身高约 1.72;人面朝 +z;身体的左侧在 -x(所以正面看时,心脏在观看者右手边)。
 * 功能:拖动旋转、滚轮/双指缩放;按系统分层显示(皮肤变半透明可看到内部);点选部位弹出三语介绍并可朗读;
 *       导览自动依次飞到各器官;心脏按 72 次/分跳动、肺按 15 次/分呼吸,并统计打开页面以来的心跳与呼吸次数。
 * 依赖:../js/mini3d.js(M3D)、data.js(SYS, PARTS, TOUR, BUI)
 */
(() => {
  const $ = id => document.getElementById(id);
  const LL = ['zh', 'ja', 'en'];
  let LANG = 'zh'; try { LANG = localStorage.getItem('ts-lang') || ''; } catch (e) {}
  if (!LL.includes(LANG)) { const n = (navigator.language || 'zh').toLowerCase(); LANG = n.startsWith('ja') ? 'ja' : n.startsWith('en') ? 'en' : 'zh'; }
  const P = a => a[LL.indexOf(LANG)], T = k => P(BUI[k]);
  const M = M3D, cv = $('cv'), ctx = cv.getContext('2d');

  // ---------- 搭建模型 ----------
  const parts = [];
  const add = (id, geoms, col, opt) => { const p = M.part(id, geoms, col, opt); p.sys = PARTS[id].sys; p.base = col; parts.push(p); return p; };
  const both = f => [f(1), f(-1)];                   // 左右对称
  const path = (pts, r, seg) => pts.slice(1).map((b, i) => M.cyl(pts[i], b, r, r, seg || 6));

  // 皮肤(外形)
  const S = 14;
  add('skin', [
    M.sphere(0, 1.6, 0.005, 0.095, 0.115, 0.105, S), M.cyl([0, 1.44, 0], [0, 1.53, 0], 0.052, 0.05, 10),
    M.sphere(0, 1.27, 0, 0.175, 0.2, 0.115, S), M.sphere(0, 1.03, 0.005, 0.155, 0.17, 0.105, S), M.sphere(0, 0.9, 0, 0.175, 0.1, 0.115, S),
    ...[].concat(...both(s => [M.sphere(s * 0.19, 1.41, 0, 0.06, 0.05, 0.06, 10),
      M.cyl([s * 0.21, 1.41, 0], [s * 0.27, 1.13, 0], 0.047, 0.038, 10), M.cyl([s * 0.27, 1.13, 0], [s * 0.31, 0.87, 0.02], 0.037, 0.028, 10), M.sphere(s * 0.32, 0.8, 0.025, 0.03, 0.06, 0.018, 8),
      M.cyl([s * 0.09, 0.9, 0], [s * 0.1, 0.48, 0], 0.08, 0.052, 10), M.cyl([s * 0.1, 0.48, 0], [s * 0.1, 0.07, -0.01], 0.05, 0.034, 10), M.box(s * 0.1, 0, 0.04, 0.085, 0.24, 0.07)]))
  ], [236, 190, 160], { pick: true });

  // 骨骼
  const BONE = [238, 230, 208];
  add('skull', [M.sphere(0, 1.625, -0.005, 0.085, 0.095, 0.095, 12), M.frustum(0, 1.505, 0.035, 0.09, 0.07, 0.05, 0.11, 0.08)], BONE);
  const vert = []; for (let i = 0; i < 26; i++) { const y = 1.49 - i * 0.022, z = -0.07 + Math.sin(i / 25 * Math.PI * 1.6) * 0.012; vert.push(M.box(0, y - 0.016, z, 0.032 + i * 0.0006, 0.03, 0.016)); }
  add('spine', vert, BONE);
  const ribs = [];
  for (let i = 0; i < 12; i++) {
    const y = 1.39 - i * 0.026, rx = 0.11 + Math.sin(Math.min(i, 7) / 7 * 1.4) * 0.045, len = i < 7 ? 1 : i < 10 ? 0.8 : 0.55, rz = 0.095;
    both(s => { const pts = []; for (let k = 0; k <= 7; k++) { const a = -Math.PI / 2 + k / 7 * Math.PI * len; pts.push([s * rx * Math.cos(a) * (k ? 1 : 0.25), y - k * 0.006 * (i / 6 + 0.3), -0.065 + (Math.sin(a) + 1) * rz * 0.85]); } ribs.push(...path(pts, 0.0065, 5)); });
  }
  ribs.push(M.box(0, 1.2, 0.1, 0.03, 0.014, 0.19), ...both(s => M.cyl([s * 0.02, 1.43, 0.07], [s * 0.18, 1.45, 0], 0.008, 0.008, 5)), ...both(s => M.frustum(s * 0.1, 1.27, -0.075, 0.09, 0.012, 0.15, 0.07, 0.012)));
  add('ribs', ribs, BONE);
  add('pelvis', [...both(s => M.sphere(s * 0.09, 0.95, -0.005, 0.075, 0.06, 0.035, 10)), M.frustum(0, 0.86, -0.05, 0.06, 0.03, 0.08, 0.08, 0.03), M.cyl([-0.06, 0.88, 0.04], [0.06, 0.88, 0.04], 0.012, 0.012, 6)], BONE);
  add('limbs', [].concat(...both(s => [
    M.cyl([s * 0.2, 1.41, 0], [s * 0.27, 1.13, 0], 0.014, 0.012, 6), M.cyl([s * 0.265, 1.12, 0.01], [s * 0.3, 0.88, 0.03], 0.009, 0.008, 5), M.cyl([s * 0.28, 1.12, -0.01], [s * 0.32, 0.88, 0.01], 0.008, 0.007, 5),
    M.box(s * 0.32, 0.79, 0.025, 0.05, 0.012, 0.08),
    M.cyl([s * 0.09, 0.88, 0], [s * 0.1, 0.48, 0], 0.019, 0.016, 6), M.sphere(s * 0.1, 0.48, 0.035, 0.018, 0.02, 0.01, 6),
    M.cyl([s * 0.095, 0.46, 0.005], [s * 0.095, 0.08, -0.005], 0.014, 0.011, 6), M.cyl([s * 0.125, 0.45, -0.01], [s * 0.12, 0.08, -0.015], 0.007, 0.006, 5),
    M.box(s * 0.1, 0.01, 0.035, 0.06, 0.2, 0.035)])), BONE);

  // 神经
  add('brain', [M.sphere(0.034, 1.645, 0.005, 0.042, 0.06, 0.08, 12), M.sphere(-0.034, 1.645, 0.005, 0.042, 0.06, 0.08, 12), M.sphere(0, 1.585, -0.05, 0.045, 0.025, 0.03, 8)], [232, 156, 168]);
  add('eyes', both(s => M.sphere(s * 0.034, 1.612, 0.08, 0.013, 0.013, 0.013, 8)), [248, 248, 250]);
  // 循环
  const heart = add('heart', [M.sphere(-0.022, 1.27, 0.045, 0.045, 0.055, 0.04, 12), M.sphere(-0.03, 1.235, 0.05, 0.03, 0.03, 0.03, 8)], [200, 38, 50]);
  add('vessels', [...path([[-0.015, 1.31, 0.04], [-0.005, 1.37, 0.03], [0.005, 1.375, -0.01], [0, 1.34, -0.045], [0, 0.95, -0.04], [0.05, 0.9, -0.02], [0.09, 0.55, 0]], 0.009, 6), ...path([[0, 0.95, -0.04], [-0.05, 0.9, -0.02], [-0.09, 0.55, 0]], 0.007, 6), ...both(s => M.cyl([s * 0.005, 1.37, 0.01], [s * 0.025, 1.47, 0.01], 0.006, 0.006, 5))], [210, 60, 66]);
  // 呼吸
  const lungs = add('lungs', [M.sphere(0.075, 1.3, 0.005, 0.068, 0.115, 0.075, 12), M.sphere(-0.08, 1.31, -0.005, 0.058, 0.105, 0.07, 12)], [232, 140, 142]);
  add('trachea', [M.cyl([0, 1.48, 0.025], [0, 1.37, 0.02], 0.011, 0.011, 8), ...both(s => M.cyl([0, 1.37, 0.02], [s * 0.04, 1.33, 0.015], 0.008, 0.007, 6))], [220, 200, 196]);
  // 消化
  add('esoph', [M.cyl([0, 1.47, -0.02], [-0.01, 1.2, -0.02], 0.008, 0.008, 6), M.cyl([-0.01, 1.2, -0.02], [-0.045, 1.1, 0.02], 0.008, 0.008, 6)], [214, 130, 120]);
  add('liver', [M.sphere(0.06, 1.12, 0.02, 0.1, 0.05, 0.075, 12), M.sphere(-0.02, 1.13, 0.04, 0.05, 0.03, 0.04, 8)], [140, 52, 42]);
  add('stomach', [M.sphere(-0.065, 1.08, 0.035, 0.06, 0.048, 0.045, 12)], [224, 150, 118]);
  const si = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.025 + (i % 5) * 0.012; si.push(M.sphere(Math.cos(a) * r * 1.4, 0.975 + Math.sin(a) * r * 0.9, 0.045 + (i % 3) * 0.012, 0.024, 0.02, 0.022, 7)); }
  add('smallint', si, [236, 176, 152]);
  add('largeint', path([[0.035, 0.89, 0.03], [0.1, 0.9, 0.035], [0.105, 1.04, 0.04], [0, 1.05, 0.06], [-0.105, 1.04, 0.04], [-0.1, 0.9, 0.035], [-0.04, 0.86, 0.02]], 0.019, 8), [200, 128, 106]);
  // 泌尿
  add('kidneys', both(s => M.sphere(s * 0.065, 1.03, -0.055, 0.025, 0.045, 0.02, 10)), [150, 58, 60]);
  add('bladder', [M.sphere(0, 0.875, 0.035, 0.034, 0.03, 0.03, 10)], [232, 202, 110]);

  // ---------- 状态 ----------
  const on = { skin: true, bone: true, nerve: true, heart: true, lung: true, gut: true, uri: true };
  const orbit = { t: [0, 0.9, 0], r: 2.75, yaw: Math.PI + 0.35, pitch: 0.05 }, cam = { pos: [0, 0, 0], yaw: 0, pitch: 0, fov: 0.9, near: 0.01 };
  let sel = null, anim = null, tourI = -1, tourT = 0;
  const t0 = performance.now();

  function applyLayers() {
    const inner = Object.keys(on).some(k => k !== 'skin' && on[k]);
    parts.forEach(p => {
      p.visible = on[p.sys];
      if (p.id === 'skin') p.pick = !inner;
      if (p.id === 'skin') p.alpha = inner ? (sel && sel.id !== 'skin' ? 0.12 : 0.24) : 1;
      else p.alpha = sel && sel.id !== 'skin' && p.id !== sel.id ? 0.3 : 1;      // 选中时其他部位变透明,方便看清
    });
  }

  function resize() { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; }
  addEventListener('resize', resize); resize();

  function frame(now) {
    const t = (now - t0) / 1000, beat = Math.pow(Math.max(0, Math.sin(t * 72 / 60 * Math.PI * 2)), 6);
    heart.s = 1 + 0.07 * beat; lungs.s = 1 + 0.045 * Math.sin(t * 15 / 60 * Math.PI * 2);
    if (anim) { anim.k = Math.min(1, anim.k + 1 / 60 / 1.1); const e = anim.k < 0.5 ? 2 * anim.k * anim.k : 1 - Math.pow(-2 * anim.k + 2, 2) / 2;
      ['r', 'pitch'].forEach(k => orbit[k] = anim.a[k] + (anim.b[k] - anim.a[k]) * e); let dy = anim.b.yaw - anim.a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); orbit.yaw = anim.a.yaw + dy * e;
      orbit.t = anim.a.t.map((v, i) => v + (anim.b.t[i] - v) * e); if (anim.k >= 1) anim = null; }
    else if (!drag && tourI < 0 && !sel) orbit.yaw += 0.0025;          // 空闲时慢慢转
    if (tourI >= 0 && !anim && now - tourT > 7500) nextTour();
    parts.forEach(p => p.glow = p === sel || (sel && p.id === sel.id) ? 0.25 + 0.2 * Math.sin(t * 5) : 0);

    const { fwd } = M.camBasis({ yaw: orbit.yaw, pitch: orbit.pitch });
    cam.yaw = orbit.yaw; cam.pitch = orbit.pitch; cam.pos = orbit.t.map((v, i) => v - fwd[i] * orbit.r);
    const W = cv.width, H = cv.height, dark = document.documentElement.dataset.theme !== 'light';
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.7);
    g.addColorStop(0, dark ? '#1a2550' : '#ffffff'); g.addColorStop(1, dark ? '#05070f' : '#cdd9ee'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 地面阴影
    const f = H / 2 / Math.tan(cam.fov / 2), { right, up } = M.camBasis(cam), pr = q => { const d = q.map((v, i) => v - cam.pos[i]); const z = d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2]; return z > 0.02 ? [W / 2 + (d[0] * right[0] + d[1] * right[1] + d[2] * right[2]) / z * f, H / 2 - (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / z * f] : null; };
    const c0 = pr([0, 0, 0]), cx = pr([0.3, 0, 0]), cz = pr([0, 0, 0.3]);
    if (c0 && cx && cz) { ctx.save(); ctx.fillStyle = dark ? '#0006' : '#0002'; ctx.beginPath(); ctx.ellipse(c0[0], c0[1], Math.max(Math.hypot(cx[0] - c0[0], cx[1] - c0[1]), 4), Math.max(Math.hypot(cz[0] - c0[0], cz[1] - c0[1]), 4), 0, 0, 7); ctx.fill(); ctx.restore(); }
    M.render(ctx, parts, cam, { ambient: 0.5, headlight: true });
    if (Math.floor(t * 2) !== frame.h) { frame.h = Math.floor(t * 2); hud(t); }
    requestAnimationFrame(frame);
  }

  function hud(t) {
    const beats = Math.floor(t * 72 / 60), br = Math.floor(t * 15 / 60), L = (t / 60 * 5).toFixed(1);
    $('hud').innerHTML = `${T('since')}:<br>❤ <b>${beats.toLocaleString()}</b> ${T('ci')} ${T('beats')} · 🫁 <b>${br}</b> ${T('ci')} ${T('breaths')} · 🩸 ${T('blood')} <b>${L}</b> ${T('L')}<br>${T('help')}<br>${T('note')}`;
  }

  // ---------- 选中 / 介绍 ----------
  function focus(p, keepYaw) {
    const back = p.id === 'kidneys' || p.id === 'spine', yaw = back ? 0.3 : Math.PI + 0.3;
    const r = p.id === 'skin' || p.id === 'limbs' ? 2.3 : p.id === 'ribs' || p.id === 'spine' ? 1.1 : 0.75;
    const tt = p.id === 'skin' || p.id === 'limbs' ? [0, 0.95, 0] : p.c.slice();
    anim = { k: 0, a: { t: orbit.t.slice(), r: orbit.r, yaw: orbit.yaw, pitch: orbit.pitch }, b: { t: tt, r, yaw: keepYaw ? orbit.yaw : yaw, pitch: 0.12 } };
  }
  function select(p, fly) {
    sel = p; const d = PARTS[p.id], c = $('card');
    if (!on[d.sys]) { on[d.sys] = true; ui(); }
    applyLayers();
    c.hidden = false;
    c.innerHTML = `<button class="x" id="cx">✕</button><h2>${P(d.name)}</h2><div class="mut">${T('sys')}${LANG === 'en' ? ': ' : ':'}${P(SYS[d.sys].name)}</div><p>${P(d.info)}</p><ul>${d.facts.map(f => '<li>' + P(f) + '</li>').join('')}</ul>`;
    $('cx').onclick = () => { c.hidden = true; sel = null; applyLayers(); stopTour(); };
    if (fly) focus(p);
    if ($('speak').checked && window.speechSynthesis) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(P(d.name) + '。' + P(d.info)); u.lang = { zh: 'zh-CN', ja: 'ja-JP', en: 'en-US' }[LANG]; speechSynthesis.speak(u); }
  }
  const byId = id => parts.find(p => p.id === id);

  function nextTour() { tourI++; if (tourI >= TOUR.length) return stopTour(); tourT = performance.now(); select(byId(TOUR[tourI]), true); ui(); }
  function stopTour() { tourI = -1; ui(); }
  $('tour').onclick = () => { if (tourI >= 0) { stopTour(); if (window.speechSynthesis) speechSynthesis.cancel(); } else { tourI = -1; nextTour(); } };
  $('reset').onclick = () => { stopTour(); sel = null; applyLayers(); $('card').hidden = true; anim = { k: 0, a: { t: orbit.t.slice(), r: orbit.r, yaw: orbit.yaw, pitch: orbit.pitch }, b: { t: [0, 0.9, 0], r: 2.75, yaw: Math.PI + 0.35, pitch: 0.05 } }; };

  // ---------- 输入 ----------
  const ptrs = new Map(); let drag = null, pinch = 0;
  cv.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; anim = null;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orbit.r = Math.max(0.35, Math.min(4, orbit.r * pinch / d)); pinch = d; if (drag) drag.moved = true; return; }
    if (!drag) return;
    orbit.yaw += (e.clientX - drag.x) * 0.008; orbit.pitch = Math.max(-1.2, Math.min(1.3, orbit.pitch + (e.clientY - drag.y) * 0.006));
    drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
  });
  const up = e => {
    if (drag && !drag.moved && ptrs.size === 1) { const d = cv.width / innerWidth, p = M.pick(e.clientX * d, e.clientY * d, !sel); if (p) { stopTour(); select(p, false); focus(p, true); } }
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; if (!ptrs.size) drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); anim = null; orbit.r = Math.max(0.35, Math.min(4, orbit.r * Math.exp(e.deltaY * 0.001))); }, { passive: false });

  // ---------- 界面 ----------
  function ui() {
    document.documentElement.lang = LANG; document.title = T('title') + ' · ' + P(BUI.back).replace('← ', '');
    document.querySelectorAll('[data-i]').forEach(e => e.textContent = T(e.dataset.i));
    document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === LANG));
    $('tour').textContent = tourI >= 0 ? T('stop') + ' ' + (tourI + 1) + '/' + TOUR.length : T('tour');
    $('layers').innerHTML = Object.keys(SYS).map(k => `<button class="sysb ${on[k] ? 'on' : ''}" data-s="${k}"><i style="background:${SYS[k].col}"></i>${P(SYS[k].name)}</button>`).join('');
    $('layers').querySelectorAll('button').forEach(b => b.onclick = () => { on[b.dataset.s] = !on[b.dataset.s]; if (sel && !on[sel.sys]) { sel = null; $('card').hidden = true; } applyLayers(); ui(); });
  }
  document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { LANG = b.dataset.l; try { localStorage.setItem('ts-lang', LANG); } catch (e) {} ui(); if (sel) select(sel, false); hud((performance.now() - t0) / 1000); });

  applyLayers(); ui(); requestAnimationFrame(frame);
  window.BODY_DEBUG = { orbit, parts, select: id => select(byId(id), true), on, applyLayers };
})();
