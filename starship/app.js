/**
 * starship/app.js — 播放器:时间推进、三种视角的镜头、仪表、时间轴、事件清单、声音
 * 依赖:flight.js, data.js, tex.js, scene.js。提供(全局,调试/测试用):SF16
 */
(() => {
  const F = FLIGHT, T = F.T, V = F.V, R = F.R, $ = id => document.getElementById(id), clamp = F.clamp, smooth = F.smooth, RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k;
  const LL = ['zh', 'ja', 'en']; let lang = 'zh';
  try { lang = localStorage.getItem('ts-lang') || ''; } catch (e) {}
  if (!LL.includes(lang)) { const n = (navigator.language || 'zh').toLowerCase(); lang = LL.find(l => n.startsWith(l)) || 'zh'; }
  const pick = a => a[LL.indexOf(lang)], ui = k => pick(UI[k]), P2 = n => String(n).padStart(2, '0');
  const st = { t: T.start, playing: true, rate: 0, cur: 1, view: 'god', mode: 'chase', gm: 'wide', yaw: 0, pitch: 0, zoom: 1, sound: true, manual: false };
  { const q = new URLSearchParams(location.search), t = parseFloat(q.get('t')), v = q.get('view'); if (isFinite(t)) st.t = clamp(t, T.start, T.end); if (['ship', 'booster', 'god'].includes(v)) st.view = v; if (q.get('cam') === 'board') st.mode = 'board'; if (q.get('pause')) st.playing = false; }
  const tStr = t => { const a = Math.abs(t < 0 ? Math.ceil(t) : Math.floor(t)); return 'T' + (t < 0 ? '−' : '+') + P2(Math.floor(a / 3600)) + ':' + P2(Math.floor(a / 60) % 60) + ':' + P2(a % 60); };
  const utcStr = t => new Date(F.T0 + Math.floor(t) * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const cstStr = t => new Date(F.T0 + Math.floor(t) * 1000 - 6 * 36e5).toISOString().slice(11, 19) + ' CST';
  const num = v => Math.round(v).toLocaleString('en');

  // ==================== 播放节奏 ====================
  const RATES = [0, 0.5, 1, 2, 5, 10, 60, 300, 2000];
  function paceAt(t) {                                              // 自动节奏:进入下一段较慢的段落前提前减速
    const PACE = st.view === 'ship' ? PACE_SHIP : PACE_PAD; let i = PACE.length - 1; while (i > 0 && PACE[i][0] > t) i--; let r = PACE[i][1]; const n = PACE[i + 1];
    if (n && n[1] < r) r = Math.min(r, n[1] + Math.max(0, n[0] - t) * 1.6); return r;
  }
  function advance(dt) {
    if (!st.playing) return; const want = st.rate || paceAt(st.t);
    st.cur = st.rate ? want : want < st.cur ? want : Math.min(want, st.cur * Math.exp(dt * 2.6) + dt);
    st.t += dt * st.cur; if (st.t >= T.end) { st.t = T.end; st.playing = false; buttons(); }
  }
  function seek(t) { st.t = clamp(t, T.start, T.end); st.cur = st.rate || Math.min(paceAt(st.t), 2); capT = -1; }

  // ==================== 镜头 ====================
  // 跟拍机位节点:[任务秒, 方位(相机在目标的哪个罗盘方向), 仰角, 距离 m]
  const K_SHIP = [[-30, 128, 2, 260], [0, 132, 1, 265], [12, 138, -4, 380], [28, 150, -4, 330], [50, 165, 4, 230], [136, 196, 12, 160], [150, 222, 14, 170], [190, 165, 16, 115], [488, 150, 18, 105], [1500, 205, 20, 100], [2000, 205, 14, 125], [4600, 205, 12, 130], [9000, 160, 18, 110], [T.deoStart - 60, 128, 12, 105], [T.deoEnd + 60, 150, 14, 105], [T.plasma, 142, 9, 120], [T.entry + 700, 158, 10, 120], [T.entry + 1100, 150, 12, 115], [T.slStart - 14, 112, 6, 150], [T.slStart, 106, 4, 215], [T.sCatch, 112, 2, 235], [T.end, 142, 5, 270]];
  const K_BOOST = [[-30, 122, 2, 260], [0, 126, 1, 265], [12, 132, -4, 380], [28, 150, -4, 330], [50, 165, 4, 240], [136, 178, 10, 170], [148, 158, 10, 190], [200, 150, 14, 150], [310, 146, 16, 150], [358, 122, 10, 180], [370, 112, 5, 230], [389, 112, 1, 265], [900, 135, 3, 260], [T.lift0 - 600, 62, 7, 250], [T.stand1, 46, 7, 230], [T.moveStart, 34, 8, 190], [T.moveStart + 2200, 20, 10, 190], [T.moveEnd - 900, 96, 10, 200], [T.moveEnd, 150, 9, 250], [T.end, 150, 6, 300]];
  const curve = K => [1, 2, 3].map(i => F.pchip(K.map(k => [k[0], k[i]]))), cS = curve(K_SHIP), cB = curve(K_BOOST);
  const dirAE = (f, az, el) => V.add(V.add(V.mul(f.n, Math.cos(az) * Math.cos(el)), f.e, Math.sin(az) * Math.cos(el)), f.u, Math.sin(el));
  function guard(pos, target) {                                     // 相机不能钻到地面以下
    const h = V.len(pos) - R; if (h > 0.003) return pos; return V.mul(V.norm(pos), R + 0.003);
  }
  // 人群机位:长焦从人群背后望向火箭;火箭升高时放大视场并抬头跟拍
  function crowdCam(who, S, B, zoom) {
    const t = st.t, en = who === 'fans' ? F.FANS : F.CREW, p = V.mul(F.fromEN(en[0], en[1]), R + (who === 'crew' ? VIEW3D.CREW_Y : 0)), u = V.norm(p), O = (t > T.sep && t < T.bCatch + 60) || (t > T.lift0 - 900 && t < T.moveEnd + 900) ? B : S;
    let f = V.add(F.siteP, p, -1); f = V.norm(V.add(f, u, -V.dot(f, u))); const rt = V.cross(f, u), v = V.add(V.add(O.pos, O.nose, 0.03), p, -1), dist = V.len(v), d = V.norm(v), hz = V.norm(V.add(d, u, -V.dot(d, u)));
    const seen = dist < 160 ? 1 : 0, base = who === 'fans' ? 0.17 : 0.24, el = Math.max(0, Math.asin(clamp(V.dot(d, u), -1, 1))) * seen, off = clamp(Math.atan2(V.dot(hz, rt), V.dot(hz, f)) * seen, -0.7, 0.7);
    const fov = clamp(el * 1.45 + base, base, 1.05), back = (who === 'fans' ? 0.052 : 0.038) * Math.tan(base / 2) / Math.tan(fov / 2) + 0.010, a = off * 0.55 + (zoom ? 0 : st.yaw), e = Math.max(0.004, el * 0.5) + (zoom ? 0 : st.pitch * 0.5), h = V.add(V.mul(f, Math.cos(a)), rt, Math.sin(a));
    const pos = V.add(V.add(V.add(p, f, -back - 0.006), u, 0.0021), rt, who === 'fans' ? 0.004 : -0.003); return { pos, look: V.norm(V.add(V.mul(h, Math.cos(e)), u, Math.sin(e))), up: u, fov: clamp(fov / RAD * (zoom ? 1 : st.zoom), 4, 90), dist: 30, far: 3e4, crowd: who };
  }
  function camera(S, B) {
    if (st.view === 'god' && st.gm !== 'wide') return crowdCam(st.gm, S, B);
    const asp = innerWidth / innerHeight, fit = Math.max(1, 1.15 / asp), t = st.t;
    if (st.view !== 'god' && st.mode === 'board') return onboard(st.view === 'ship' ? S : B, st.view === 'ship');
    if (st.view !== 'god') {
      const s = st.view === 'ship', O = s ? S : B, c = s ? cS : cB, k = smooth(25, 70, t), low = s ? mix(-0.026, 0.026, k) : mix(0.046, 0.036, k);
      const C = V.add(O.pos, O.nose, low), f = VIEW3D.enuAt(C), az = c[0](t) * RAD + st.yaw, el = clamp(c[1](t) * RAD + st.pitch, -1.5, 1.5), d = c[2](t) * st.zoom * fit, pos = guard(V.add(C, dirAE(f, az, el), d / 1000), C);
      return { pos, look: V.norm(V.add(C, pos, -1)), up: f.u, fov: 42, dist: V.len(V.add(C, pos, -1)) * 1000 };
    }
    // 上帝视角:自动把发射塔、助推器、飞船都框进画面;飞远后拉到整个地球
    const pad = V.mul(F.siteU, R + 0.07), kb = smooth(285, 325, t) * (1 - smooth(T.low1 + 5, T.low1 + 260, t)), sN = V.add(S.pos, S.nose, 0.026), pts = [pad, V.add(V.mul(sN, 1 - kb), pad, kb)];   // 助推器回塔前后(kb=1)镜头只跟发射塔和助推器,拍清楚接住的瞬间
     if (t < T.bCatch + 60) pts.push(V.add(B.pos, B.nose, 0.036));
    const lo = [0, 1, 2].map(i => Math.min(...pts.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...pts.map(p => p[i])));
    const kn = smooth(T.lift0 - 3000, T.lift0 - 600, t) * (1 - smooth(T.moveEnd + 200, T.moveEnd + 2600, t));   // 助推器装车运走时,镜头回到地面
    let C = V.mul(V.add(lo, hi, 1), 0.5); const r = Math.max(...pts.map(p => V.len(V.add(p, C, -1)))), g = Math.max(smooth(700, 3000, r), smooth(1200, 1500, t) * (1 - smooth(T.entry - 600, T.entry - 300, t))) * (1 - kn); if (kn > 0) C = V.add(V.mul(C, 1 - kn), V.add(B.pos, B.nose, 0.034), kn);
    const f = VIEW3D.enuAt(C), near = smooth(0.15, 30, r), az = mix(mix(150, 178, near), cB[0](t), kn) * RAD + st.yaw, el = clamp(mix(mix(3, 20, smooth(0.3, 300, r)), 12, kn) * RAD + st.pitch, -1.5, 1.5);
    let D = dirAE(f, az, el), d = Math.max(0.5, r * mix(3.7, 3.4, near)) * fit, up = f.u; if (kn > 0) d = Math.exp(mix(Math.log(d), Math.log(0.30 * fit), kn));
    if (g > 0) {
      const sun = F.sunDir(t), w = Math.max(0.25, smooth(T.depEnd + 200, T.depEnd + 9000, t) * (1 - smooth(T.deoStart - 9000, T.deoStart - 1500, t))), sp = V.norm(S.pos), rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
      const a = V.norm([...rot(sp, 0.3).slice(0, 2), sp[2] * 0.6 + 0.12]), b = V.norm([...rot(sun, 0.7).slice(0, 2), 0.3]); let q = V.norm(V.add(V.mul(a, 1 - w), b, w));
      q = rot(q, st.yaw); const h = Math.asin(clamp(q[2], -1, 1)), h2 = clamp(h + st.pitch, -1.45, 1.45), l = Math.atan2(q[1], q[0]); q = [Math.cos(h2) * Math.cos(l), Math.cos(h2) * Math.sin(l), Math.sin(h2)];
      D = V.norm(V.add(V.mul(D, 1 - g), q, g)); C = V.mul(C, 1 - g); d = mix(d, R * 3.15 * fit, g); up = V.norm(V.add(V.mul(up, 1 - g), [0, 0, 1], g));
    }
    const pos = guard(V.add(C, D, Math.max(d * st.zoom, g > 0.5 ? R * 1.05 : 0.12)), C); return { pos, look: V.norm(V.add(C, pos, -1)), up, fov: 42, dist: Math.max(100, Math.min(...pts.concat(kn > 0 ? [B.pos] : []).map(p => V.len(V.add(p, pos, -1)))) * 1000) };
  }
  function onboard(O, isShip) {                                      // 箭上相机:装在箭体侧面,朝尾部看
    const x = V.cross(O.nose, O.belly), p = isShip ? [5.6, 35.5, -4.4] : [5.2, 61, -5.6], pos = V.add(V.add(V.add(O.pos, x, p[0] / 1000), O.nose, p[1] / 1000), O.belly, p[2] / 1000);
    let look = V.norm(V.add(V.add(V.mul(O.nose, -1), x, isShip ? 0.02 : 0.03), O.belly, isShip ? -0.10 : -0.06)), up = V.norm(V.mul(O.belly, -1));
    const yaw = -st.yaw * 0.6, pit = clamp(-st.pitch * 0.6, -1.2, 1.2), rt = V.norm(V.cross(look, up)); look = V.norm(V.add(V.mul(look, Math.cos(yaw)), rt, Math.sin(yaw))); look = V.norm(V.add(V.mul(look, Math.cos(pit)), up, Math.sin(pit)));
    return { pos, look, up, fov: clamp(72 * st.zoom, 25, 100), dist: 40 };
  }

  // ==================== 叠加层:航迹与标记 ====================
  const ov = $('ov'), g = ov.getContext('2d'); let W = 1, H = 1, pr = 1, quality = 1;
  function resize() { W = innerWidth; H = innerHeight; pr = Math.min(devicePixelRatio || 1, 2); ov.width = W * pr; ov.height = H * pr; VIEW3D.resize(W, H, Math.min(pr, 1.75) * quality); }
  const samp = (f, a, b, step) => { const o = []; for (let t = a; t < b; t += step) o.push([t, f(t)]); o.push([b, f(b)]); return o; };
  const trS = [...samp(F.shipPos, 0, 600, 3), ...samp(F.shipPos, 610, T.depEnd, 30), ...samp(F.shipPos, T.depEnd + 40, T.entry - 60, 40), ...samp(F.shipPos, T.entry - 40, T.sCatch, 4)], trB = samp(F.boosterPos, 138, T.bCatch, 1.5);
  function line(tr, a, b, col, w, dash) {
    if (b <= a) return; let i = 0, j = tr.length; { let lo = 0, hi = tr.length; while (lo < hi) { const m = (lo + hi) >> 1; tr[m][0] < a ? lo = m + 1 : hi = m; } i = lo; } g.beginPath(); let pen = false, last = null;
    for (; i < j && tr[i][0] <= b; i++) { const p = VIEW3D.project(tr[i][1]); if (p && Math.abs(p[0]) < 2e4 && Math.abs(p[1]) < 2e4) { pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } else pen = false; }
    if (!dash) { g.strokeStyle = 'rgba(0,12,40,.35)'; g.lineWidth = w + 1.8; g.stroke(); } g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  }
  function mark(p, name, col, sizeM, dy) {
    const q = VIEW3D.project(p); if (!q) return; const [x, y] = q, d = V.len(V.add(p, camNow.pos, -1)) * 1000, px = sizeM / d / Math.tan(camNow.fov * RAD / 2) * H / 2; if (px > 60) return;
    if (px < 26) { g.strokeStyle = 'rgba(0,12,40,.6)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    g.font = '600 13px system-ui,"PingFang SC","Hiragino Sans","Microsoft YaHei",sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(name, x + 13, y + dy); g.fillStyle = '#fff'; g.fillText(name, x + 13, y + dy);
  }
  let camNow = null;
  function overlay(S, B) {
    g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, W, H); const t = st.t;
    if (st.view === 'god' && st.gm === 'wide') {
      if (camNow.dist > 6000) { line(trS, Math.max(t > T.deoStart ? T.deoStart - 600 : 0, t - 5500), t, 'rgba(140,205,255,.9)', 1.8); line([[t - 1, S.pos], [t, S.pos]], t - 1, t, '#fff', 1); }
      if (t > T.deoStart - 3000 && t < T.sCatch) line(trS, t, T.sCatch, 'rgba(225,240,255,.8)', 1.6, [5, 6]);
      if (t > T.sep && t < 1300 && camNow.dist > 6000) line(trB, T.sep, Math.min(t, T.bCatch), 'rgba(255,176,102,.9)', 1.8); if (t > T.sep && t < T.bCatch) line(trB, t, T.bCatch, 'rgba(255,205,150,.85)', 1.6, [5, 6]);
      const far = V.len(V.add(S.pos, F.siteP, -1)); if (far > 6) mark(V.mul(F.siteU, R + 0.07), ui('pad'), '#ffffff', 146, 16);
      mark(V.add(S.pos, S.nose, 0.026), ui('shipN'), '#8ccdff', 52, far > 6 ? -10 : 0); if (t > T.sep && t < T.bCatch) mark(V.add(B.pos, B.nose, 0.036), ui('boosterN'), '#ffb066', 72, 10);
    } else if (st.view === 'god') { if (S.alt > 0.6 && S.alt < 120) mark(V.add(S.pos, S.nose, 0.026), ui('shipN'), '#8ccdff', 52, -10); if (t > T.sep && t < T.bCatch && B.alt > 0.6) mark(V.add(B.pos, B.nose, 0.036), ui('boosterN'), '#ffb066', 72, 10);
    } else if (st.mode === 'chase') { if (st.view === 'ship' && t > T.sep && t < T.bCatch) mark(V.add(B.pos, B.nose, 0.036), ui('boosterN'), '#ffb066', 72, 10); if (st.view === 'booster' && t > T.sep) mark(V.add(S.pos, S.nose, 0.026), ui('shipN'), '#8ccdff', 52, -10); }
  }

  // ==================== 仪表 ====================
  function engDiagram(c, list, on, R0) { const x = c.getContext('2d'); x.clearRect(0, 0, 120, 120); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.beginPath(); x.arc(60, 60, 57, 0, 7); x.stroke(); list.forEach((e, i) => { x.beginPath(); x.arc(60 + e[0] * 53 / R0, 60 + e[1] * 53 / R0, e[2] * 53 / R0 * 1.05, 0, 7); if (on(i)) { x.fillStyle = '#fff'; x.fill(); } else { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.stroke(); } }); }
  const panel = id => { const e = $(id); return { e, n: e.querySelectorAll('strong'), u: e.querySelectorAll('.nums em')[1], u2: e.querySelectorAll('.nums em')[2], ec: e.querySelector('.ec'), f: e.querySelector('.fuel i'), note: e.querySelector('.note'), c: e.querySelector('canvas'), key: '' }; };
  const pB = panel('pB'), pS = panel('pS'), txt = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  const DIR = { zh: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'], ja: ['北', '北東', '東', '南東', '南', '南西', '西', '北西'], en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] }, dir8 = q => DIR[lang][Math.round(Math.atan2(q.e, q.n) / Math.PI * 4 + 8) % 8];
  function dash(S, B) {
    const t = st.t, set = (p, o, fuel, n, list, isB, R0, note) => { txt(p.n[0], num(o.speed * 3.6)); const km = o.alt >= 1; txt(p.n[1], km ? (o.alt < 10 ? o.alt.toFixed(1) : num(o.alt)) : num(o.alt * 1000)); txt(p.u, km ? 'km' : 'm'); const gd = F.ground(o.pos), k2 = gd.km >= 1; txt(p.n[2], k2 ? (gd.km < 10 ? gd.km.toFixed(1) : num(gd.km)) : num(gd.km * 1000)); txt(p.u2, (k2 ? 'km' : 'm') + (gd.km > 0.02 && gd.km < 2500 ? ' ' + dir8(gd) : '')); const on = VIEW3D.engOn(list, n, t, isB), lit = list.filter((_, i) => on(i)).length; txt(p.ec, ui('eng') + ' ' + lit + ' / ' + list.length); p.ec.classList.toggle('on', lit > 0); p.f.style.width = fuel + '%'; txt(p.note, note); const k = n + '|' + (t > 368); if (k !== p.key) { p.key = k; engDiagram(p.c, list, VIEW3D.engOn(list, n, t, isB), R0); } };
    set(pB, B, F.fuelB(t), F.engB(t), VIEW3D.ENG_B, true, 4.6, t >= T.moveEnd ? ui('yard') : t >= T.moveStart ? ui('rolling') : t >= T.stand1 ? ui('onstand') : t >= T.lift0 ? ui('lifting') : t >= T.low1 ? ui('onmount') : t >= T.low0 ? ui('lowering') : t >= T.bCatch ? ui('caught') : ''); pB.e.classList.toggle('off', t >= T.low1 && t < T.lift0 || t >= T.moveEnd);
    set(pS, S, F.fuelS(t), F.engS(t), VIEW3D.ENG_S, false, 4.6, t >= T.sCatch ? ui('caught') : t >= T.depStart ? ui('sats') + ' ' + F.satCount(t) + ' / 24' : '');
    txt($('tplus'), tStr(t)); txt($('utc'), utcStr(t) + ' · ' + cstStr(t)); let i = EV.length - 1; while (i > 0 && EV[i].t > t + 0.01) i--; txt($('evname'), pick(EV[i].n));
    const x = xOf(t) * 100 + '%'; $('fill').style.width = x; $('knob').style.left = x; txt($('rnow'), st.playing && st.cur >= 0.4 ? (st.cur < 10 ? st.cur.toFixed(1) : num(st.cur)) + '×' : ''); caption(i);
  }
  let capT = -1, capI = -1, capAt = 0;
  function caption(i) { const now = performance.now(); if (i !== capI || capT < 0) { capI = i; capT = 1; capAt = now; const e = EV[i], c = $('cap'); c.innerHTML = ''; const a = document.createElement('small'), b = document.createElement('b'), p = document.createElement('p'); a.textContent = tStr(e.t) + ' · ' + ui(e.src); b.textContent = pick(e.n); p.textContent = pick(e.d); c.append(a, b, p); $('list').querySelectorAll('button').forEach((q, k) => q.classList.toggle('on', k === i)); } $('cap').classList.toggle('on', now - capAt < 9000 || !st.playing); }

  // ==================== 时间轴 / 事件清单 ====================
  const xOf = t => { let i = 0; while (i < CHAPTERS.length - 2 && CHAPTERS[i + 1][0] < t) i++; const a = CHAPTERS[i], b = CHAPTERS[i + 1]; return clamp(a[1] + (t - a[0]) / (b[0] - a[0]) * (b[1] - a[1]), 0, 1); };
  const tOf = x => { let i = 0; while (i < CHAPTERS.length - 2 && CHAPTERS[i + 1][1] < x) i++; const a = CHAPTERS[i], b = CHAPTERS[i + 1]; return a[0] + (x - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); };
  { const bar = $('bar'); let drag = false; const go = e => { const r = $('track').getBoundingClientRect(); seek(tOf(clamp((e.clientX - r.left) / r.width, 0, 1))); }; bar.addEventListener('pointerdown', e => { if (e.target.closest('#marks button')) return; drag = true; bar.setPointerCapture(e.pointerId); go(e); }); bar.addEventListener('pointermove', e => drag && go(e)); for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => drag = false); }
  const jump = e => { seek(e.t - (e.t > 0 ? 3 : 0)); st.playing = true; buttons(); };
  function build() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; document.title = ui('title') + ' · ' + pick(['时空漫游', '時空めぐり', 'Space-Time Tour']);
    document.querySelectorAll('[data-i]').forEach(e => { e.textContent = ui(e.dataset.i); }); document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === lang));
    const L = $('list'), M = $('marks'); L.innerHTML = M.innerHTML = '';
    EV.forEach(e => { const b = document.createElement('button'); for (const [c, s] of [['', tStr(e.t)], ['', pick(e.n)], ['tag ' + e.src, ui(e.src)], ['u', utcStr(e.t)]]) { const q = document.createElement('span'); q.className = c; q.textContent = s; b.append(q); } b.onclick = () => jump(e); L.append(b); const m = document.createElement('button'); m.style.left = xOf(e.t) * 100 + '%'; m.title = tStr(e.t) + ' ' + pick(e.n); m.setAttribute('aria-label', m.title); if (e.key) m.className = 'k'; m.onclick = () => jump(e); if (e.t >= 0) M.append(m); });
    const s = $('rate'); s.innerHTML = ''; RATES.forEach(r => { const o = document.createElement('option'); o.value = r; o.textContent = r ? r + '×' : ui('auto'); s.append(o); }); s.value = st.rate;
    const A = $('about'); A.innerHTML = ''; const p = document.createElement('p'), q = document.createElement('p'); p.textContent = ui('aboutText'); q.textContent = ui('credit'); SOURCES.forEach(([n, u], i) => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = n; q.append(i ? ' · ' : '', a); }); A.append(p, q); capT = -1; buttons();
  }
  function buttons() {
    $('play').textContent = st.playing ? '⏸' : '▶'; $('snd').textContent = st.sound ? '🔊' : '🔇'; $('snd').title = ui('sound'); $('snd').setAttribute('aria-label', ui('sound')); $('snd').setAttribute('aria-pressed', st.sound); $('vSub').hidden = st.view === 'god'; $('vGod').hidden = st.view !== 'god'; document.querySelectorAll('#vGod button').forEach(b => b.classList.toggle('on', b.dataset.m === st.gm));
    document.querySelectorAll('#vMain button').forEach(b => { b.classList.toggle('on', b.dataset.v === st.view); b.setAttribute('aria-pressed', b.dataset.v === st.view); }); document.querySelectorAll('#vSub button').forEach(b => b.classList.toggle('on', b.dataset.m === st.mode));
  }
  const resetCam = () => { st.yaw = st.pitch = 0; st.zoom = 1; }, cut = () => { const f = $('fade'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); };
  function setView(v, m) { if (v !== st.view || (m && m !== st.mode)) { cut(); resetCam(); } st.view = v; if (m) st.mode = m; buttons(); }
  const toggle = () => { if (!st.playing && st.t >= T.end) seek(T.start); st.playing = !st.playing; buttons(); }, step = k => { const a = EV.filter(e => k > 0 ? e.t - 3 > st.t + 0.5 : e.t < st.t - 5); const e = k > 0 ? a[0] : a[a.length - 1]; if (e) jump(e); };
  document.querySelectorAll('#vMain button').forEach(b => b.onclick = () => setView(b.dataset.v)); document.querySelectorAll('#vSub button').forEach(b => b.onclick = () => setView(st.view, b.dataset.m));
  const setGod = m => { if (st.view !== 'god' || st.gm !== m) { cut(); resetCam(); } st.view = 'god'; st.gm = m; buttons(); }; document.querySelectorAll('#vGod button').forEach(b => b.onclick = () => setGod(b.dataset.m)); $('pip').onclick = () => { if (pipNow) setGod(pipNow); };
  document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { lang = b.dataset.l; try { localStorage.setItem('ts-lang', lang); } catch (e) {} build(); });
  $('play').onclick = toggle; $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); $('rate').onchange = e => { st.rate = +e.target.value; e.target.blur(); }; $('rst').onclick = resetCam; $('snd').onclick = () => { st.sound = !st.sound; buttons(); };
  $('fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  const panelT = (a, b) => { $(a).hidden = !$(a).hidden; $(b).hidden = true; $('bEv').classList.toggle('on', !$('list').hidden); $('bAbout').classList.toggle('on', !$('about').hidden); }; $('bEv').onclick = () => panelT('list', 'about'); $('bAbout').onclick = () => panelT('about', 'list');
  addEventListener('keydown', e => { if (/^(SELECT|INPUT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; const k = e.key; if (k === ' ') { e.preventDefault(); if (e.target.tagName === 'BUTTON') e.target.blur(); toggle(); } else if (k === 'ArrowRight') step(1); else if (k === 'ArrowLeft') step(-1); else if (k === '1') setView('ship'); else if (k === '2') setView('booster'); else if (k === '3') setView('god'); });
  { const c = $('gl'), P = new Map(); let pd = 0; c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { st.yaw += dx * 0.005; st.pitch = clamp(st.pitch + dy * 0.004, -1.6, 1.6); } else { const a = [...P.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pd) st.zoom = clamp(st.zoom * pd / d, 0.15, 8); pd = d; } });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { P.delete(e.pointerId); pd = 0; }); c.addEventListener('wheel', e => { e.preventDefault(); st.zoom = clamp(st.zoom * Math.exp(clamp(e.deltaY, -120, 120) * 0.0015), 0.15, 8); }, { passive: false }); }

  // ==================== 声音(合成的轰鸣,需用户先点一下页面) ====================
  // 欢呼声:几十个人声(锯齿波经两个共振峰)+ 掌声 + 口哨,合成 7 秒循环
  function crowdSound(c) {
    const sr = 22050, n = sr * 7, b = c.createBuffer(2, n, sr), TAU = Math.PI * 2, rnd = Math.random;
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let v = 0; v < 46; v++) {
        const i0 = Math.floor(rnd() * n), len = Math.floor(sr * (0.7 + rnd() * 1.7)), f0 = rnd() < 0.5 ? 170 + rnd() * 130 : 290 + rnd() * 260, amp = 0.25 + rnd() * 0.75, r = 0.965, c1 = 2 * r * Math.cos(TAU * (550 + rnd() * 450) / sr), c2 = 2 * r * Math.cos(TAU * (1100 + rnd() * 900) / sr); let ph = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
        for (let i = 0; i < len; i++) { const k = i / len, e = Math.min(1, k * 9) * Math.min(1, (1 - k) * 3.5); ph += f0 * (1 + 0.28 * Math.sin(Math.PI * Math.min(1, k * 1.5)) + 0.012 * Math.sin(i * 0.0018)) / sr; ph -= Math.floor(ph); const x = (ph * 2 - 1) * 0.5 + (rnd() - 0.5) * 0.35, a = c1 * y1 - r * r * y2 + x, q = c2 * z1 - r * r * z2 + x; y2 = y1; y1 = a; z2 = z1; z1 = q; d[(i0 + i) % n] += (a * 0.7 + q * 0.5) * e * amp * 0.012; }
      }
      for (let k = 0; k < 520; k++) { const i0 = Math.floor(rnd() * n), a = 0.04 + rnd() * 0.10; let p = 0; for (let i = 0; i < 420; i++) { const w = rnd() * 2 - 1; d[(i0 + i) % n] += (w - p) * a * Math.exp(-i / 70); p = w; } }
      for (let k = 0; k < 3; k++) { const i0 = Math.floor(rnd() * n), m = Math.floor(sr * 0.55); let p = 0; for (let i = 0; i < m; i++) { const q = i / m; p += (1700 + 900 * Math.sin(q * 3.1)) / sr; d[(i0 + i) % n] += Math.sin(p * TAU) * 0.05 * Math.sin(Math.PI * q); } }
    }
    const s = c.createBufferSource(), g = c.createGain(), k = c.createDynamicsCompressor(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(k).connect(c.destination); s.start(); return { cg: g, cb: b };
  }
  let au = null; const startAudio = () => { if (au) { au.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = new C(), b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = q + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 0.9 : 0); } const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 300; a.gain.value = 0; s.connect(f).connect(a).connect(c.destination); s.start(); au = { ctx: c, f, a, ...crowdSound(c) }; };
  addEventListener('pointerdown', startAudio); addEventListener('keydown', startAudio);
  function audio(S, B) { if (!au) return; const t = st.t, slow = st.cur < 12 ? 1 : 0.25, one = (n, o) => { const d = Math.max(0.1, V.len(V.add(o.pos, camNow.pos, -1))); return Math.sqrt(n / 33) * (0.25 + 0.75 * Math.exp(-o.alt / 25)) / (1 + d * 0.35); }; let v = Math.max(one(F.engB(t), B), one(F.engS(t), S)) * 0.9; const wind = (st.view === 'god' ? 0 : 1) * Math.min(0.22, (st.view === 'booster' ? B : S).speed / 9000 * Math.exp(-(st.view === 'booster' ? B : S).alt / 30)); v = Math.max(v, wind); const k = st.sound && st.playing && !document.hidden ? v * slow : 0; const crowd = st.view === 'god' && st.gm !== 'wide' ? 1 : 0.5; au.cg.gain.setTargetAtTime(st.sound && st.playing && !document.hidden && st.cur < 12 ? F.cheer(t) * crowd : 0, au.ctx.currentTime, 0.35); au.a.gain.setTargetAtTime(k, au.ctx.currentTime, 0.12); au.f.frequency.setTargetAtTime(160 + v * 900, au.ctx.currentTime, 0.2); }

  // ==================== 主循环 ====================
  // 画中画:起飞、分离、两次接住时,右侧小窗切到观众或员工(点一下可放大)
  const PIP = [[-12, 46, 'fans'], [139, 158, 'crew', 900], [362, 396, 'fans'], [396, 422, 'crew'], [T.slStart - 14, T.sCatch + 14, 'crew'], [T.sCatch + 14, T.sCatch + 60, 'fans']]; let pipNow = null;
  function pip(S, B, real) {
    const q = PIP.find(p => st.t >= p[0] && st.t < p[1] && W >= (p[3] || 0)), on = q && !(st.view === 'god' && st.gm !== 'wide') && $('list').hidden && $('about').hidden && quality > 0.5 && H > 480, e = $('pip'); pipNow = on ? q[2] : null; e.hidden = !on; if (!on) return;
    const w = Math.round(Math.min(340, W * 0.4)), h = Math.round(w * 0.6), x = W - w - 14, y = W < 760 ? 128 : 64, s = e.style; s.left = x + 'px'; s.top = y + 'px'; s.width = w + 'px'; s.height = h + 'px'; txt(e.firstElementChild, ui(q[2] + 'L')); VIEW3D.render(crowdCam(q[2], S, B, 1), { t: st.t, S, B, real }, { x: x + 2, y: y + 2, w: w - 4, h: h - 4 });
  }
  let last = 0, slowN = 0, frames = 0;
  function draw(real) { const S = F.ship(st.t), B = F.booster(st.t); camNow = camera(S, B); VIEW3D.render(camNow, { t: st.t, S, B, real }); overlay(S, B); pip(S, B, real); dash(S, B); audio(S, B); }
  function loop(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now; if (st.manual) return requestAnimationFrame(loop); advance(dt); draw(now / 1000);
    if (++frames > 20 && raw < 0.5) { slowN = raw > 0.042 ? slowN + 1 : Math.max(0, slowN - 0.5); if (slowN > 30 && quality > 0.45) { quality *= 0.8; slowN = 0; resize(); } }   // 画面太卡时自动降低分辨率
    requestAnimationFrame(loop);
  }
  $('load').textContent = ui('loading'); build();
  window.SF16 = { st, seek, setView, setGod, crowdSound, draw, camera, ready: false };
  VIEW3D.init($('gl')).then(() => { resize(); addEventListener('resize', resize); $('load').hidden = true; SF16.ready = true; last = performance.now(); requestAnimationFrame(loop); }).catch(e => { console.error(e); $('load').textContent = ui('noGL'); });
})();
