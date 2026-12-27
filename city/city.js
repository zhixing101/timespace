/**
 * city/city.js — 城市漫游引擎
 * 步行(眼高 1.7 米,会被建筑挡住)/ 无人机(可升降);天空按城市当地时间切换昼夜(也可手动);
 * 靠近或点选地标时弹出三语介绍,可朗读;右上角小地图可点击瞬移。
 * 依赖:../js/mini3d.js(M3D)、data.js(CITIES, CUI)
 */
(() => {
  const $ = id => document.getElementById(id);
  const LL = ['zh', 'ja', 'en'];
  let LANG = 'zh'; try { LANG = localStorage.getItem('ts-lang') || ''; } catch (e) {}
  if (!LL.includes(LANG)) { const n = (navigator.language || 'zh').toLowerCase(); LANG = n.startsWith('ja') ? 'ja' : n.startsWith('en') ? 'en' : 'zh'; }
  const P = a => a[LL.indexOf(LANG)], T = k => P(CUI[k]);

  const cv = $('cv'), ctx = cv.getContext('2d'), mini = $('mini'), mctx = mini.getContext('2d');
  const cam = { pos: [0, 1.7, 0], yaw: 0, pitch: 0, fov: 1.1, near: 0.3 };
  let city = null, parts = [], marks = [], colliders = [], mode = 'walk', sky = 'live', night = false, card = null, autoMark = null, fly = null, stars = [];
  const keys = {};

  // ---------- 随机(固定种子,每次进入城市街区一样) ----------
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  function bboxOf(geom) {
    const b = { x1: 1e9, z1: 1e9, y1: 1e9, x2: -1e9, z2: -1e9, y2: -1e9 };
    geom.forEach(f => f.v.forEach(([x, y, z]) => { b.x1 = Math.min(b.x1, x); b.x2 = Math.max(b.x2, x); b.y1 = Math.min(b.y1, y); b.y2 = Math.max(b.y2, y); b.z1 = Math.min(b.z1, z); b.z2 = Math.max(b.z2, z); }));
    return b;
  }
  const inRect = (x, z, r, pad) => x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad;

  // 平地(水面、公园)切成小块,雾和排序才自然
  function flat(rects, col, y, id) {
    const out = [], S = 260;
    rects.forEach(r => {
      for (let x = r[0]; x < r[2]; x += S) for (let z = r[1]; z < r[3]; z += S) {
        const x2 = Math.min(r[2], x + S), z2 = Math.min(r[3], z + S);
        const v = [[x, y, z], [x2, y, z], [x2, y, z2], [x, y, z2]];
        out.push(M3D.part(id, [[{ v, n: [0, 1, 0], c: [(x + x2) / 2, y, (z + z2) / 2] }]], col, { pick: false, layer: -1 }));
      }
    });
    return out;
  }

  function build(c) {
    city = c; seed = 7; parts = []; marks = []; colliders = []; card = null; autoMark = null; $('card').hidden = true;
    parts.push(...flat(c.water, [64, 110, 160], 0.2, 'water'), ...flat(c.parks, [92, 150, 84], 0.3, 'park'));
    const excl = [];
    c.marks.forEach(m => {
      const geoms = m.build(M3D, m.at[0], m.at[1]);
      const p = M3D.part(m.id, geoms, m.col || [200, 200, 204]); p.mark = m; p.layer = 1; p.base = p.color;
      parts.push(p); marks.push(p);
      const bb = bboxOf([].concat(...geoms)); excl.push([bb.x1, bb.z1, bb.x2, bb.z2]);
      geoms.forEach(g => { const b = bboxOf(g); if (b.y2 - b.y1 > 3) colliders.push(b); });
    });
    // 街区:150 米一格,随机楼高;避开水面、公园、地标
    const F = c.fill, S = 150;
    for (let x = -c.R; x <= c.R; x += S) for (let z = -c.R; z <= c.R; z += S) {
      for (let k = 0; k < 2; k++) {
        if (rnd() < 0.25) continue;
        const w = 30 + rnd() * 45, d = 30 + rnd() * 45, bx = x + (k ? 40 : -30) + rnd() * 10, bz = z + rnd() * 30 - 15;
        if (c.water.some(r => inRect(bx, bz, r, 45)) || c.parks.some(r => inRect(bx, bz, r, 40)) || excl.some(r => inRect(bx, bz, r, 50))) continue;
        let h = F.h[0] + Math.pow(rnd(), 2) * (F.h[1] - F.h[0]); if (rnd() < F.tall) h *= 2.2;
        const g = rnd() < 0.15 ? M3D.frustum(bx, 0, bz, w, d, h, w * 0.7, d * 0.7) : M3D.box(bx, 0, bz, w, d, h);
        const t = 0.85 + rnd() * 0.25, col = F.col.map(v => Math.min(255, v * t));
        const p = M3D.part('b', [g], col, { pick: false, layer: 1, base: col, lit: rnd() < 0.4 });
        parts.push(p); colliders.push({ x1: bx - w / 2, x2: bx + w / 2, z1: bz - d / 2, z2: bz + d / 2, y1: 0, y2: h });
      }
    }
    parts.forEach(p => { let r = 0; p.faces.forEach(f => f.v.forEach(v => { r = Math.max(r, Math.hypot(v[0] - p.c[0], v[2] - p.c[2])); })); p.r = r; });
    stars = Array.from({ length: 260 }, () => { const a = rnd() * 6.283, e = Math.asin(rnd()); return [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a), 0.5 + rnd()]; });
    const s = c.start; cam.pos = [s.x, mode === 'walk' ? 1.7 : 160, s.z]; cam.yaw = s.yaw; cam.pitch = mode === 'walk' ? 0.12 : -0.25;
    fillGoto(); updateSky(); ui();
    toast(P(c.intro));
  }

  // ---------- 昼夜:按城市当地时间 ----------
  function localHour() {
    try { const s = new Intl.DateTimeFormat('en-GB', { timeZone: city.tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); const [h, m] = s.split(':').map(Number); return h + m / 60; } catch (e) { return new Date().getHours(); }
  }
  function localTime() {
    try { return new Intl.DateTimeFormat(LANG === 'en' ? 'en-US' : LANG === 'ja' ? 'ja-JP' : 'zh-CN', { timeZone: city.tz, hour: '2-digit', minute: '2-digit', weekday: 'short' }).format(new Date()); } catch (e) { return ''; }
  }
  function updateSky() {
    const h = localHour(), n = sky === 'night' || (sky === 'live' && (h < 6 || h >= 18.5));
    if (n === night && parts._nightSet) return;
    night = n; parts._nightSet = true;
    parts.forEach(p => {
      if (p.id === 'water' || p.id === 'park') { p.color = night ? (p.id === 'water' ? [24, 40, 70] : [30, 52, 34]) : (p.id === 'water' ? [64, 110, 160] : [92, 150, 84]); return; }
      if (p.mark) { p.color = p.base; p.glow = night ? 0.35 : 0; return; }
      p.color = night ? (p.lit ? [232, 194, 128] : p.base.map(v => v * 0.55)) : p.base; p.glow = night && p.lit ? 0.15 : 0;
    });
  }

  // ---------- 绘制 ----------
  function resize() { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = innerWidth * d; cv.height = innerHeight * d; }
  addEventListener('resize', resize); resize();

  function drawSky() {
    const W = cv.width, H = cv.height, f = H / 2 / Math.tan(cam.fov / 2), hy = H / 2 + Math.tan(cam.pitch) * f;
    const top = night ? '#040816' : '#5aa6ee', fog = night ? 'rgb(26,32,56)' : 'rgb(206,226,244)', gr = night ? '#1b1d26' : '#8e9290';
    const g = ctx.createLinearGradient(0, hy - H, 0, hy); g.addColorStop(0, top); g.addColorStop(1, fog);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Math.max(0, Math.min(H, hy)));
    const g2 = ctx.createLinearGradient(0, hy, 0, hy + H * 0.6); g2.addColorStop(0, fog); g2.addColorStop(1, gr);
    ctx.fillStyle = g2; ctx.fillRect(0, Math.max(0, hy), W, H);
    const { fwd, right, up } = M3D.camBasis(cam);
    const sun = night ? [-0.3, 0.55, 0.6] : [0.35, 0.75, 0.4];
    if (night) { ctx.fillStyle = '#fff'; stars.forEach(s => { const z = s[0] * fwd[0] + s[1] * fwd[1] + s[2] * fwd[2]; if (z <= 0.05) return; const x = W / 2 + (s[0] * right[0] + s[2] * right[2]) / z * f, y = H / 2 - (s[0] * up[0] + s[1] * up[1] + s[2] * up[2]) / z * f; if (y < hy) ctx.fillRect(x, y, s[3], s[3]); }); }
    const sz = sun[0] * fwd[0] + sun[1] * fwd[1] + sun[2] * fwd[2];
    if (sz > 0.1) { const sx = W / 2 + (sun[0] * right[0] + sun[2] * right[2]) / sz * f, sy = H / 2 - (sun[0] * up[0] + sun[1] * up[1] + sun[2] * up[2]) / sz * f;
      ctx.fillStyle = night ? '#f4f1dc' : '#fff7d0'; ctx.beginPath(); ctx.arc(sx, sy, night ? 14 : 22, 0, 7); ctx.fill(); }
    return night ? [26, 32, 56] : [206, 226, 244];
  }

  function frame() {
    const fog = drawSky(), far = mode === 'walk' ? 2600 : 4200;
    const vis = parts.filter(p => p.visible && Math.hypot(p.c[0] - cam.pos[0], p.c[2] - cam.pos[2]) - p.r < far);
    vis.sort((a, b) => (a.layer || 0) - (b.layer || 0));
    // 平地先画(不参与深度排序),再画立体建筑
    const flats = vis.filter(p => p.layer === -1), solids = vis.filter(p => p.layer !== -1);
    M3D.render(ctx, flats, cam, { fogFar: far, fog, ambient: night ? 0.3 : 0.45 });
    M3D.render(ctx, solids, cam, { fogFar: far, fog, ambient: night ? 0.3 : 0.45 });
    drawLabels(); drawMini();
  }

  function drawLabels() {
    const W = cv.width, H = cv.height, f = H / 2 / Math.tan(cam.fov / 2), { fwd, right, up } = M3D.camBasis(cam), d = cv.width / innerWidth;
    ctx.font = (13 * d) + 'px system-ui,sans-serif'; ctx.textAlign = 'center';
    marks.forEach(p => {
      const m = p.mark, q = [m.at[0] - cam.pos[0], m.h + 12 - cam.pos[1], m.at[1] - cam.pos[2]];
      const z = q[0] * fwd[0] + q[1] * fwd[1] + q[2] * fwd[2]; if (z < 5) return;
      const dist = Math.hypot(q[0], q[2]); if (dist > 3800) return;
      const x = W / 2 + (q[0] * right[0] + q[1] * right[1] + q[2] * right[2]) / z * f, y = H / 2 - (q[0] * up[0] + q[1] * up[1] + q[2] * up[2]) / z * f;
      const s = P(m.name), tw = ctx.measureText(s).width + 12 * d;
      ctx.fillStyle = night ? '#000a' : '#fffc'; ctx.fillRect(x - tw / 2, y - 18 * d, tw, 20 * d);
      ctx.fillStyle = night ? '#ffd88a' : '#1b2440'; ctx.fillText(s, x, y - 4 * d);
    });
  }

  function drawMini() {
    const S = mini.width, R = city.R * 1.25, k = S / (2 * R), X = x => S / 2 + x * k, Z = z => S / 2 - z * k;
    mctx.clearRect(0, 0, S, S); mctx.fillStyle = night ? '#141824' : '#d7dbe0'; mctx.fillRect(0, 0, S, S);
    mctx.fillStyle = '#4d7fb5'; city.water.forEach(r => mctx.fillRect(X(r[0]), Z(r[3]), (r[2] - r[0]) * k, (r[3] - r[1]) * k));
    mctx.fillStyle = '#5f9e55'; city.parks.forEach(r => mctx.fillRect(X(r[0]), Z(r[3]), (r[2] - r[0]) * k, (r[3] - r[1]) * k));
    mctx.fillStyle = '#e0533d'; marks.forEach(p => { mctx.beginPath(); mctx.arc(X(p.mark.at[0]), Z(p.mark.at[1]), 6, 0, 7); mctx.fill(); });
    const x = X(cam.pos[0]), y = Z(cam.pos[2]), a = cam.yaw;
    mctx.fillStyle = '#ffd23f'; mctx.strokeStyle = '#000'; mctx.lineWidth = 2; mctx.beginPath();
    mctx.moveTo(x + Math.sin(a) * 14, y - Math.cos(a) * 14); mctx.lineTo(x + Math.sin(a + 2.5) * 9, y - Math.cos(a + 2.5) * 9); mctx.lineTo(x + Math.sin(a - 2.5) * 9, y - Math.cos(a - 2.5) * 9);
    mctx.closePath(); mctx.fill(); mctx.stroke();
  }
  mini.addEventListener('click', e => {
    const r = mini.getBoundingClientRect(), R = city.R * 1.25;
    const x = ((e.clientX - r.left) / r.width - 0.5) * 2 * R, z = -((e.clientY - r.top) / r.height - 0.5) * 2 * R;
    if (mode === 'walk' && blocked(x, z, 1.7)) return toast('🚧');
    cam.pos[0] = x; cam.pos[2] = z;
  });

  // ---------- 移动 ----------
  const blocked = (x, z, y) => colliders.some(b => x > b.x1 - 0.6 && x < b.x2 + 0.6 && z > b.z1 - 0.6 && z < b.z2 + 0.6 && y > b.y1 - 0.2 && y - 1.6 < b.y2);
  function step(dt) {
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.6); const e = fly.t < 0.5 ? 2 * fly.t * fly.t : 1 - Math.pow(-2 * fly.t + 2, 2) / 2;
      cam.pos = fly.a.pos.map((v, i) => v + (fly.b.pos[i] - v) * e);
      let dy = fly.b.yaw - fly.a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      cam.yaw = fly.a.yaw + dy * e; cam.pitch = fly.a.pitch + (fly.b.pitch - fly.a.pitch) * e;
      if (fly.t >= 1) { const m = fly.m; fly = null; showCard(m); }
      return;
    }
    const fast = keys.Shift ? 5 : 1, sp = (mode === 'walk' ? 7 : 60) * fast * dt;
    let f = 0, s = 0, t = 0, u = 0;
    if (keys.w || keys.ArrowUp || keys.fwd) f++; if (keys.s || keys.ArrowDown || keys.back) f--;
    if (keys.a) s--; if (keys.d) s++;
    if (keys.ArrowLeft || keys.left) t--; if (keys.ArrowRight || keys.right) t++;
    if (keys.e || keys.up2) u++; if (keys.q || keys.down2) u--;
    cam.yaw += t * 1.6 * dt;
    if (f || s) {
      const nx = cam.pos[0] + (Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * s) * sp, nz = cam.pos[2] + (Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * s) * sp;
      const lim = city.R * 1.25;
      if (Math.abs(nx) < lim && Math.abs(nz) < lim) {
        if (!blocked(nx, nz, cam.pos[1])) { cam.pos[0] = nx; cam.pos[2] = nz; }
        else if (!blocked(nx, cam.pos[2], cam.pos[1])) cam.pos[0] = nx;     // 贴墙滑动
        else if (!blocked(cam.pos[0], nz, cam.pos[1])) cam.pos[2] = nz;
      }
    }
    if (u && mode === 'drone') climb(u * 40 * fast * dt);
  }
  function climb(dy) { const y = Math.max(4, Math.min(1500, cam.pos[1] + dy)); if (!blocked(cam.pos[0], cam.pos[2], y)) cam.pos[1] = y; }

  function setMode(m) {
    mode = m; fly = null;
    if (m === 'walk') {
      if (blocked(cam.pos[0], cam.pos[2], 1.7)) { const s = city.start; cam.pos[0] = s.x; cam.pos[2] = s.z; }
      cam.pos[1] = 1.7; cam.pitch = Math.max(-0.3, Math.min(0.5, cam.pitch));
    } else if (cam.pos[1] < 60) { cam.pos[1] = 120; cam.pitch = -0.2; }
    ui();
  }

  function flyTo(m) {
    const d = Math.max(170, m.h * 1.25), a = cam.yaw, tx = m.at[0] - Math.sin(a) * d, tz = m.at[1] - Math.cos(a) * d;
    if (mode === 'walk') setMode('drone');
    const ty = Math.max(30, m.h * 0.45), look = m.h * 0.55;
    fly = { t: 0, m, a: { pos: cam.pos.slice(), yaw: cam.yaw, pitch: cam.pitch }, b: { pos: [tx, ty, tz], yaw: Math.atan2(m.at[0] - tx, m.at[1] - tz), pitch: Math.atan2(look - ty, d) } };
  }

  // ---------- 介绍卡 ----------
  function showCard(m) {
    card = m; const c = $('card'); c.hidden = false;
    c.innerHTML = `<button class="x" id="cx">✕</button><h2>${P(m.name)}</h2>
      <div class="mut">${T('height')} ${m.h} ${T('m')} · ${T('built')} ${m.year}</div>
      <p>${P(m.info)}</p><ul>${m.facts.map(f => '<li>' + P(f) + '</li>').join('')}</ul>`;
    $('cx').onclick = () => { c.hidden = true; card = null; };
    marks.forEach(p => p.glow = (p.mark === m ? 0.4 : 0) + (night ? 0.35 : 0));
    if ($('speak').checked && window.speechSynthesis) {
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(P(m.name) + '。' + P(m.info));
      u.lang = { zh: 'zh-CN', ja: 'ja-JP', en: 'en-US' }[LANG]; speechSynthesis.speak(u);
    }
  }
  let toastT = 0;
  function toast(s) { if (card) return; const c = $('card'); c.hidden = false; c.innerHTML = '<b>' + P(city.name) + '</b><p>' + s + '</p><div class="mut">' + T('help') + '</div>'; clearTimeout(toastT); toastT = setTimeout(() => { if (!card) c.hidden = true; }, 7000); }

  function nearest() {
    let best = null, bd = 1e9; marks.forEach(p => { const d = Math.hypot(p.mark.at[0] - cam.pos[0], p.mark.at[1] - cam.pos[2]); if (d < bd) { bd = d; best = p.mark; } });
    return [best, bd];
  }

  function hud() {
    const [m, d] = nearest();
    $('hud').innerHTML = `<b>${P(city.name)}</b> · ${T('local')} <b>${localTime()}</b><br>${T('alt')} ${cam.pos[1].toFixed(0)} ${T('m')}` +
      (m ? ` · ${P(m.name)} ${T('dist')} ${d < 1000 ? d.toFixed(0) + ' ' + T('m') : (d / 1000).toFixed(1) + ' km'}` : '') + `<br>${T('help')}<br>${T('note')}`;
    if (m && d < Math.max(220, m.h * 0.9) && autoMark !== m && !fly) { autoMark = m; showCard(m); }
    if (m && d > Math.max(400, m.h * 1.6) && autoMark === m) autoMark = null;
  }

  // ---------- 输入 ----------
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag || fly) return;
    cam.yaw -= (e.clientX - drag.x) * 0.004; cam.pitch = Math.max(-1.45, Math.min(1.2, cam.pitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  cv.addEventListener('pointerup', e => {
    if (drag && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) {
      const d = cv.width / innerWidth, p = M3D.pick(e.clientX * d, e.clientY * d);
      if (p && p.mark) showCard(p.mark);
    }
    drag = null;
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'drone') climb(-e.deltaY * 0.3); else { const s = -Math.sign(e.deltaY) * 4, nx = cam.pos[0] + Math.sin(cam.yaw) * s, nz = cam.pos[2] + Math.cos(cam.yaw) * s; if (!blocked(nx, nz, 1.7)) { cam.pos[0] = nx; cam.pos[2] = nz; } } }, { passive: false });
  addEventListener('keydown', e => { if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true; if (k.startsWith('Arrow') || k === ' ') e.preventDefault(); });
  addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = false; });
  addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
  document.querySelectorAll('#touch button').forEach(b => {
    const on = e => { e.preventDefault(); keys[b.dataset.k] = true; }, off = () => { keys[b.dataset.k] = false; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  });

  // ---------- 界面 ----------
  function fillGoto() {
    const s = $('goto'); s.innerHTML = '<option value="">' + T('goto') + '…</option>' + city.marks.map((m, i) => `<option value="${i}">${P(m.name)}</option>`).join('');
  }
  $('goto').onchange = e => { const i = e.target.value; if (i !== '') flyTo(city.marks[+i]); e.target.value = ''; e.target.blur(); };
  $('mWalk').onclick = () => setMode('walk'); $('mDrone').onclick = () => setMode('drone');
  function ui() {
    document.documentElement.lang = LANG; document.title = T('title') + ' · ' + P(city.name);
    document.querySelectorAll('[data-i]').forEach(e => e.textContent = T(e.dataset.i));
    document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === LANG));
    $('cities').innerHTML = CITIES.map((c, i) => `<button data-c="${i}" class="${c === city ? 'on' : ''}">${P(c.name)}</button>`).join('');
    $('cities').querySelectorAll('button').forEach(b => b.onclick = () => { build(CITIES[+b.dataset.c]); location.hash = CITIES[+b.dataset.c].id; });
    $('skies').innerHTML = ['live', 'day', 'night'].map(k => `<button data-s="${k}" class="${k === sky ? 'on' : ''}">${T('sky' + k[0].toUpperCase() + k.slice(1))}</button>`).join('');
    $('skies').querySelectorAll('button').forEach(b => b.onclick = () => { sky = b.dataset.s; parts._nightSet = false; updateSky(); ui(); if (card) showCard(card); });
    $('goIn').textContent = T('home'); $('goIn').href = 'indoor.html#' + city.id;
    $('mWalk').classList.toggle('on', mode === 'walk'); $('mDrone').classList.toggle('on', mode === 'drone');
  }
  document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { LANG = b.dataset.l; try { localStorage.setItem('ts-lang', LANG); } catch (e) {} ui(); fillGoto(); if (card) showCard(card); });

  // ---------- 开始 ----------
  build(CITIES.find(c => c.id === location.hash.slice(1)) || CITIES[0]);
  let last = performance.now(), acc = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt); frame();
    acc += dt; if (acc > 0.5) { acc = 0; hud(); updateSky(); }
    requestAnimationFrame(loop);
  }
  hud(); requestAnimationFrame(loop);
  window.CITY_DEBUG = { cam, get parts() { return parts; }, setMode, flyTo: i => flyTo(city.marks[i]) };
})();
