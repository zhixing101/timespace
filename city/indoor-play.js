/**
 * city/indoor-play.js — 室内的"能玩"的部分:钢琴(三维琴键 + 电脑键盘 + 自动演奏)、
 * 笔记本电脑(开盖 → 开机 → 浏览器)、会飞会叫的玄凤鹦鹉、声音(WebAudio 合成)。
 * 通过全局 IN(indoor.js)接入;在 IN.buildPlay / IN.tick / IN.onPick / IN.onKey 挂钩。
 */
(() => {
  const IN = window.IN, M3D = IN.M3D, $ = id => document.getElementById(id), { Bx, Cy, Sp, obox, tint, put, add, quad } = IN;
  const P = a => IN.P(a), T = k => IN.T(k);

  // ================= 声音 =================
  let AC = null, master = null;
  function unlock() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.8; const c = AC.createDynamicsCompressor(); master.connect(c); c.connect(AC.destination); } catch (e) { return false; } }
    if (AC.state === 'suspended') AC.resume(); IN.audioOn = true; return true;
  }
  IN.unlock = unlock; addEventListener('keydown', unlock, { once: false });
  function tone(m, when, dur, vol) {
    if (!AC) return; const t = AC.currentTime + (when || 0) + 0.005, f = 440 * Math.pow(2, (m - 69) / 12), len = Math.max(1.4, (dur || 0.4) + 0.9);
    const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.26 * (vol || 1), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + len); g.connect(master);
    [[1, 'triangle', 1], [2, 'sine', .35], [3, 'sine', .15], [4, 'sine', .06]].forEach(([k, ty, a]) => { const o = AC.createOscillator(); o.type = ty; o.frequency.value = f * k; const gg = AC.createGain(); gg.gain.value = a; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + len + 0.05); });
  }
  function chirp(vol) {
    if (!AC) return; const n = 2 + (Math.random() * 3 | 0); let t = AC.currentTime + 0.02; const base = 1700 + Math.random() * 1500;
    for (let i = 0; i < n; i++) {
      const d = 0.08 + Math.random() * 0.12, f0 = base * (0.85 + Math.random() * 0.5), f1 = f0 * (Math.random() < .5 ? 0.6 + Math.random() * .25 : 1.25 + Math.random() * .5);
      const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09 * vol, t + 0.015); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02); t += d + 0.05 + Math.random() * 0.05;
    }
  }

  // ================= 钢琴 =================
  const KEYMAP = {}; 'zsxdcvgbhnjm'.split('').forEach((c, i) => KEYMAP[c] = 48 + i); 'q2w3er5t6y7ui9o0p'.split('').forEach((c, i) => KEYMAP[c] = 60 + i);
  const M2K = {}; Object.keys(KEYMAP).forEach(c => M2K[KEYMAP[c]] = c);
  const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  const LO = 48, HI = 83;
  let pi = null, keyTimers = {}, songTimers = [], playing = false;

  function buildPiano() {
    const kind = IN.H.piano.kind, col = IN.H.piano.col, fx = kind === 'upright' ? 0.66 : 2.5, fz = kind === 'upright' ? 1.25 : 1.4;
    IN.pianoPos = [fx - .3, 1.35, fz]; pi = { kind, fx, fz, open: 0, target: 0, keys: {}, col };
    if (kind === 'upright') add('piano', [Bx(fx - .62, 0, fz - .75, fx, 1.25, fz + .75), Bx(fx, .5, fz - .72, fx + .27, .9, fz - .68), Bx(fx, .5, fz + .68, fx + .27, .9, fz + .72), Bx(fx, .5, fz - .7, fx + .27, .7, fz + .7)], col, { tip: IN.H.piano.name });
    else {
      add('piano', [Bx(fx - 1.1, .62, fz - .75, fx, .85, fz + .75), Bx(fx - 2.0, .62, fz - .55, fx - 1.1, .85, fz + .55), Bx(fx, .5, fz - .7, fx + .27, .7, fz + .7), Bx(fx, .5, fz - .72, fx + .27, .86, fz - .68), Bx(fx, .5, fz + .68, fx + .27, .86, fz + .72),
        Cy(fx - .1, 0, fz - .65, .05, .62, 6), Cy(fx - .1, 0, fz + .65, .05, .62, 6), Cy(fx - 1.8, 0, fz, .05, .62, 6)], col, { tip: IN.H.piano.name });
      add('soundboard', [quad([fx - 1.95, .852, fz - .5], [fx - .02, .852, fz - .7], [fx - .02, .852, fz + .7], [fx - 1.95, .852, fz + .5], [0, 1, 0])], [150, 110, 70], { solid: false, pick: false, zb: -.05 });
    }
    // 琴键
    const dz = 1.2 / 21; let w = 0;
    for (let m = LO; m <= HI; m++) if (!isBlack(m)) { const zc = fz - .6 + (w + .5) * dz; pi.keys[m] = add('key', [Bx(fx + .002, .7, zc - dz / 2 + .002, fx + .25, .74, zc + dz / 2 - .002)], [246, 244, 238], { solid: false, note: m, zc }); w++; }
    for (let m = LO; m <= HI; m++) if (isBlack(m)) { const zc = (pi.keys[m - 1].zc + pi.keys[m + 1].zc) / 2; pi.keys[m] = add('key', [Bx(fx + .002, .74, zc - .014, fx + .15, .785, zc + .014)], [26, 26, 30], { solid: false, note: m, zc }); }
    // 琴凳
    add('bench', [Bx(fx + .42, .42, fz - .4, fx + .78, .5, fz + .4), Bx(fx + .45, 0, fz - .37, fx + .49, .42, fz - .33), Bx(fx + .71, 0, fz - .37, fx + .75, .42, fz - .33), Bx(fx + .45, 0, fz + .33, fx + .49, .42, fz + .37), Bx(fx + .71, 0, fz + .33, fx + .75, .42, fz + .37)], [90, 60, 44], { solid: true });
    // 盖子(键盘盖 + 三角琴大盖)
    pi.lid = add('piano', [[]], col, { solid: false, tip: IN.H.piano.name }); pi.top = kind === 'grand' ? add('piano', [[]], col, { solid: false, tip: IN.H.piano.name }) : null;
    setLid();
  }
  function setLid() {
    const a = pi.open, th = a * (pi.kind === 'upright' ? 1.5 : 1.75), fx = pi.fx, fz = pi.fz, c = Math.cos(th), s = Math.sin(th);
    pi.lid.faces = obox([fx + .135 * c, .8 + .135 * s, fz], [.135 * c, .135 * s, 0], [0, 0, .62], [-.015 * s, .015 * c, 0]);
    if (pi.top) { const ph = a * 0.9, d = [0, Math.sin(ph), Math.cos(ph)], cx = fx - .975; pi.top.faces = obox([cx, .87 + d[1] * .72, fz - .75 + d[2] * .72], [.975, 0, 0], [0, d[1] * .72, d[2] * .72], [0, Math.cos(ph) * .012, -Math.sin(ph) * .012]); }
  }
  function press(m, on) {
    const p = pi && pi.keys[m]; if (!p) return;
    p.color = on ? (isBlack(m) ? [255, 150, 40] : [255, 212, 90]) : (isBlack(m) ? [26, 26, 30] : [246, 244, 238]); p.glow = on ? .3 : 0;
    const el = document.querySelector('#kb [data-m="' + m + '"]'); if (el) el.classList.toggle('on', on);
  }
  function playKey(m, dur) { unlock(); tone(m, 0, dur || .5); press(m, true); clearTimeout(keyTimers[m]); keyTimers[m] = setTimeout(() => press(m, false), 220); }

  // ---- 钢琴界面 ----
  function buildKb() {
    const kb = $('kb'); kb.innerHTML = ''; const nw = 21, ww = 100 / nw; let w = 0;
    for (let m = LO; m <= HI; m++) if (!isBlack(m)) { const e = document.createElement('div'); e.className = 'w'; e.dataset.m = m; e.style.left = (w * ww) + '%'; e.style.width = ww + '%'; e.textContent = M2K[m] ? M2K[m].toUpperCase() : ''; kb.appendChild(e); w++; }
    w = 0; for (let m = LO; m <= HI; m++) { if (!isBlack(m)) { w++; continue; } const e = document.createElement('div'); e.className = 'b'; e.dataset.m = m; e.style.left = (w * ww - ww * .3) + '%'; e.style.width = (ww * .6) + '%'; kb.appendChild(e); }
    kb.onpointerdown = e => { const t = e.target.closest('[data-m]'); if (t) { e.preventDefault(); playKey(+t.dataset.m); } };
  }
  let saved = null;
  function enterPiano() {
    if (IN.mode !== 'walk' || !pi) return; unlock(); saved = { pos: IN.cam.pos.slice(), yaw: IN.cam.yaw, pitch: IN.cam.pitch };
    IN.toast('🎹 ' + P(IN.H.piano.name), 2500); IN.mode = 'piano'; pi.target = 1; $('pno').hidden = false;
    IN.flyTo([pi.fx + .95, 1.42, pi.fz], -Math.PI / 2, -.62, null, 1.2); IN.ui();
  }
  function closePiano() { stopSong(); if (!pi) return; pi.target = 0; $('pno').hidden = true; if (IN.mode === 'piano') { IN.mode = 'walk'; if (saved) IN.flyTo(saved.pos, saved.yaw, saved.pitch, null, 1); } }
  function songBtns() { $('pnoBtns').innerHTML = SONGS.map((s, i) => `<button data-s="${i}">♪ ${P(s.name)}</button>`).join('') + `<button id="pstop">${T('stop')}</button>`; $('pnoBtns').querySelectorAll('button[data-s]').forEach(b => b.onclick = () => playSong(+b.dataset.s)); $('pstop').onclick = stopSong; }
  function playSong(i) {
    stopSong(); unlock(); if (IN.mode === 'walk') enterPiano(); const s = SONGS[i], spb = 60 / s.bpm; playing = true;
    s.events.forEach(([b, m, d]) => { if (m < LO || m > HI) { tone(m, b * spb + .3, d * spb); return; } tone(m, b * spb + .3, d * spb); songTimers.push(setTimeout(() => { press(m, true); }, (b * spb + .3) * 1000), setTimeout(() => press(m, false), (b * spb + .3 + Math.max(.12, d * spb * .9)) * 1000)); });
    const end = Math.max(...s.events.map(e => e[0] + e[2])) * spb + .6; songTimers.push(setTimeout(() => { playing = false; }, end * 1000));
  }
  function stopSong() { songTimers.forEach(clearTimeout); songTimers = []; playing = false; if (pi) for (const m in pi.keys) press(+m, false); }
  $('pclose').onclick = closePiano;

  // ================= 笔记本电脑 =================
  let lp = null, osState = 'off', bootT = 0;
  const LX = 9.75, LZ = 9.52, HW = .21, HD = .118, DY = .778, LID = .285;           // 机身半宽、半深、键盘面高度、屏幕长
  // 真实键盘排布(按 KeyboardEvent.code 对应;每行总宽 15 格)
  const F = 15 / 14, KROWS = [
    [['Escape', 'Esc', F], ...Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), 'F' + (i + 1), F]), ['Delete', 'Del', F]],
    [['Backquote', '`', 1], ...'1234567890'.split('').map(c => ['Digit' + c, c, 1]), ['Minus', '-', 1], ['Equal', '=', 1], ['Backspace', '⌫', 2]],
    [['Tab', 'Tab', 1.5], ...'QWERTYUIOP'.split('').map(c => ['Key' + c, c, 1]), ['BracketLeft', '[', 1], ['BracketRight', ']', 1], ['Backslash', '\\', 1.5]],
    [['CapsLock', 'Caps', 1.75], ...'ASDFGHJKL'.split('').map(c => ['Key' + c, c, 1]), ['Semicolon', ';', 1], ['Quote', "'", 1], ['Enter', 'Enter ↵', 2.25]],
    [['ShiftLeft', 'Shift', 2.25], ...'ZXCVBNM'.split('').map(c => ['Key' + c, c, 1]), ['Comma', ',', 1], ['Period', '.', 1], ['Slash', '/', 1], ['ShiftRight', 'Shift', 2.75]],
    [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', '⊞', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', ' ', 6.25], ['AltRight', 'Alt', 1], ['ArrowLeft', '◀', 1], ['ArrowUp', '▲', 1], ['ArrowDown', '▼', 1], ['ArrowRight', '▶', 1]]];
  const SHIFTED = { '`': '~', 1: '!', 2: '@', 3: '#', 4: '$', 5: '%', 6: '^', 7: '&', 8: '*', 9: '(', 0: ')', '-': '_', '=': '+', '[': '{', ']': '}', '\\': '|', ';': ':', "'": '"', ',': '<', '.': '>', '/': '?' };
  const KW = .39, KU = KW / 15, KH = .0245, KZ = LZ + HD - .012, KX = LX - KW / 2, KPX = 60, KPH = KPX * KH / KU;   // 键盘区:宽、每格、行高、最远一行、左边
  const KEYC = [46, 48, 56], KEYON = [255, 206, 74]; let shift = false;
  function buildLaptop() {
    lp = { open: 0, target: 0, keys: {}, on: false };
    add('laptop', [Bx(LX - HW, .752, LZ - HD, LX + HW, .77, LZ + HD)], [188, 191, 198], { solid: false, lap: 1 });
    add('laptop', [Bx(KX - .004, .77, KZ - KH * 6 - .002, KX + KW + .004, .7712, KZ + .002), Bx(LX - .065, .77, LZ - HD + .012, LX + .065, .7708, KZ - KH * 6 - .014)], [150, 154, 162], { solid: false, lap: 1 });
    const kb = $('kbd'); kb.innerHTML = ''; kb.style.width = 15 * KPX + 'px'; kb.style.height = 6 * KPH + 'px';
    KROWS.forEach((row, r) => { let u = 0; row.forEach(([code, lab, w]) => {
      const x1 = KX + u * KU + .0011, x2 = KX + (u + w) * KU - .0011, z2 = KZ - r * KH - .0011, z1 = KZ - (r + 1) * KH + .0011;
      const k = lp.keys[code] = { part: add('lapkey', [[]], KEYC, { solid: false, lap: 1 }), geo: y => Bx(x1, .7705, z1, x2, y, z2), lab }; k.part.faces = k.geo(DY);
      const e = k.el = document.createElement('span'); e.textContent = lab; e.dataset.c = code; if (lab.length > 1) e.className = 's'; Object.assign(e.style, { left: u * KPX + 2 + 'px', top: r * KPH + 2 + 'px', width: w * KPX - 4 + 'px', height: KPH - 4 + 'px' }); kb.appendChild(e); u += w; }); });
    lp.lid = add('lid', [[]], [200, 202, 208], { solid: false, lap: 1 }); setLapLid();
  }
  // 屏幕盖:绕后沿转轴打开;scrPts = 屏幕四角(左上、右上、右下、左下)的世界坐标
  function setLapLid() {
    const th = lp.open * 1.9, d = [0, Math.sin(th), -Math.cos(th)], n = [0, -Math.cos(th), -Math.sin(th)], h = [LX, .784, LZ + HD], at = (x, l, o) => [h[0] + x, h[1] + d[1] * l - n[1] * o, h[2] + d[2] * l - n[2] * o];
    const g = obox(at(0, LID / 2, .003), [HW, 0, 0], d.map(v => v * LID / 2), n.map(v => v * .003)), a = HW - .01, b = .016, c = LID - .01;
    lp.scr = [at(-a, c, -.0008), at(a, c, -.0008), at(a, b, -.0008), at(-a, b, -.0008)];
    const q = (p, m, col) => ({ v: p, n: m, c: [0, 1, 2].map(i => (p[0][i] + p[2][i]) / 2), col });
    lp.lid.faces = g.concat([q([at(-HW, LID, -.0004), at(HW, LID, -.0004), at(HW, 0, -.0004), at(-HW, 0, -.0004)], n, [22, 24, 30]), q(lp.scr, n, lp.on ? [44, 116, 220] : [12, 13, 17])]);
  }
  function lightKey(code, on) { const k = lp && lp.keys[code]; if (!k || k.on === on) return; k.on = on; k.part.color = on ? KEYON : KEYC; k.part.glow = on ? .25 : 0; k.part.faces = k.geo(on ? DY - .004 : DY); k.el.classList.toggle('on', on); }
  // 镜头位置:让屏幕和键盘刚好都装进画面(随窗口比例变化)
  function lapCam() {
    const pts = [[LX - HW, .77, LZ - HD], [LX + HW, .77, LZ - HD], [LX - HW, 1.07, LZ + .25], [LX + HW, 1.07, LZ + .25]], pitch = -.62, f = 1 / Math.tan(IN.cam.fov / 2), as = innerWidth / innerHeight, B = M3D.camBasis({ yaw: 0, pitch }), top = 1 - 2 * 14 / innerHeight, low = -1 + 2 * 56 / innerHeight;
    for (let D = .3; D < 3; D += .01) for (let up = -.12; up < .2; up += .02) {
      const c = [LX, .87 + up, LZ + .06].map((v, i) => v - B.fwd[i] * D);
      if (pts.every(p => { const q = p.map((v, i) => v - c[i]), dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], z = dt(q, B.fwd), x = dt(q, B.right) / z * f / as, y = dt(q, B.up) / z * f; return z > .1 && Math.abs(x) < .97 && y < top && y > low; })) return [c, 0, pitch];
    }
    return [[LX, 1.4, LZ - .8], 0, pitch];
  }
  // 把一块 HTML(宽 w 高 h)贴到世界坐标的四边形上(单应变换 → matrix3d)
  function pin(el, w, h, quad4) {
    const c = IN.cam, B = M3D.camBasis(c), f = innerHeight / 2 / Math.tan(c.fov / 2), s = quad4.map(p => { const q = p.map((v, i) => v - c.pos[i]), dt = a => q[0] * a[0] + q[1] * a[1] + q[2] * a[2], z = dt(B.fwd); return [innerWidth / 2 + dt(B.right) / z * f, innerHeight / 2 - dt(B.up) / z * f]; });
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = s, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / D, k = (dx1 * sy - sx * dy1) / D;
    el.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(9)).join(',')})`; return s;
  }
  let scrW = 0;
  IN.after = () => {
    if (IN.mode !== 'laptop' || $('lap').hidden) return; const r = (LID - .026) / (HW * 2 - .02);
    if (!scrW) scrW = Math.max(420, Math.min(1100, Math.round((HW * 2) * innerHeight / 2 / Math.tan(IN.cam.fov / 2) / Math.hypot(...IN.cam.pos.map((v, i) => v - lp.scr[3][i])))));
    const w = scrW, h = Math.round(w * r); $('scr').style.width = w + 'px'; $('scr').style.height = h + 'px';
    pin($('scr'), w, h, lp.scr); const z1 = KZ - KH * 6; pin($('kbd'), 15 * KPX, 6 * KPH, [[KX, DY, KZ], [KX + KW, DY, KZ], [KX + KW, DY, z1], [KX, DY, z1]]);
  };
  addEventListener('resize', () => { scrW = 0; if (IN.mode === 'laptop' && !$('lap').hidden) { const [c, y, q] = lapCam(); IN.cam.pos = c; IN.cam.yaw = y; IN.cam.pitch = q; } });
  function enterLaptop() {
    if (IN.mode !== 'walk' || !lp) return; unlock(); saved = { pos: IN.cam.pos.slice(), yaw: IN.cam.yaw, pitch: IN.cam.pitch };
    IN.mode = 'laptop'; lp.target = 1; scrW = 0; document.body.classList.add('atpc'); IN.flyTo(...lapCam(), () => { if (IN.mode === 'laptop') { $('lap').hidden = false; setOs(osState); } }, 1.2); IN.ui();
  }
  function closeLaptop() { exitFull(); document.body.classList.remove('atpc'); $('lap').hidden = true; Object.keys(lp.keys).forEach(c => lightKey(c, false)); if (IN.mode === 'laptop') { IN.mode = 'walk'; lp.target = 0; if (saved) IN.flyTo(saved.pos, saved.yaw, saved.pitch, null, 1); } }
  // 点电脑上的键 = 打字(写进地址栏)
  function typeKey(code) {
    const u = $('url'), lab = lp.keys[code].lab;
    if (code.startsWith('Shift')) { shift = !shift; lightKey('ShiftLeft', shift); lightKey('ShiftRight', shift); return; }
    if (code === 'Escape') { if (isFull()) exitFull(); else closeLaptop(); return; }
    if (osState === 'off') { setOs('boot'); return; } if (osState === 'desk' && code === 'Enter') { $('icoBrw').onclick(); return; } if (osState !== 'brw') return;
    let a = u.selectionStart, b = u.selectionEnd; const ins = t => { u.setRangeText(t, a, b, 'end'); };
    if (code === 'Enter') go(u.value); else if (code === 'Backspace') { if (a === b && a) a--; ins(''); } else if (code === 'Delete') { if (a === b) b++; ins(''); }
    else if (code === 'ArrowLeft' || code === 'ArrowRight') { const p = Math.max(0, a + (code === 'ArrowLeft' ? -1 : 1)); u.setSelectionRange(p, p); }
    else if (code === 'Space') ins(' '); else if (lab.length === 1 && /^(Key|Digit|Back|Bracket|Minus|Equal|Semi|Quote|Comma|Period|Slash)/.test(code)) { ins(shift ? SHIFTED[lab] || lab : lab.toLowerCase()); if (shift) typeKey('ShiftLeft'); }
  }
  $('kbd').addEventListener('pointerdown', e => { const t = e.target.closest('[data-c]'); if (!t) return; e.preventDefault(); const c = t.dataset.c; if (!c.startsWith('Shift')) { lightKey(c, true); setTimeout(() => lightKey(c, false), 160); } typeKey(c); });
  $('kbd').addEventListener('mousedown', e => e.preventDefault());   // 不抢走地址栏的光标

  // ---- 网页全屏:优先用浏览器全屏(Esc 自动退出),不支持时(如 iPhone)铺满页面 ----
  let fsAt = 0; const isFull = () => !!document.fullscreenElement || $('lap').classList.contains('fs');
  function goFull() { const b = $('brw'); const soft = () => $('lap').classList.add('fs'); if (b.requestFullscreen) b.requestFullscreen().catch(soft); else soft(); }
  function exitFull() { if (document.fullscreenElement) document.exitFullscreen(); $('lap').classList.remove('fs'); fsAt = performance.now(); }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) fsAt = performance.now(); });
  $('bFull').onclick = () => isFull() ? exitFull() : goFull(); $('fsx').onclick = exitFull;
  // 同站网页里打字 / 按 Esc 也能收到(别的网站浏览器不允许)
  $('frm').addEventListener('load', () => { try { const w = $('frm').contentWindow; if (!w.document) return; w.addEventListener('keydown', e => { lightKey(e.code, true); if (e.key === 'Escape' && isFull()) exitFull(); }); w.addEventListener('keyup', e => lightKey(e.code, false)); } catch (e) {} });

  function setOs(s) {
    osState = s; $('s-off').hidden = s !== 'off'; $('s-boot').hidden = s !== 'boot'; $('desk').hidden = !(s === 'desk' || s === 'brw'); $('brw').hidden = s !== 'brw';
    lp.on = s !== 'off'; setLapLid(); clearTimeout(bootT); if (s === 'boot') { bootT = setTimeout(() => setOs('desk'), 3200); }
    if (s === 'brw') setTimeout(() => $('url').focus(), 50);
  }
  function normUrl(u) { u = u.trim(); if (!u) return ''; if (/^(https?:)?\/\//i.test(u) || u.startsWith('../') || u.startsWith('./')) return u.startsWith('//') ? 'https:' + u : u; if (!/\./.test(u) || /\s/.test(u)) return 'https://zh.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(u); return 'https://' + u; }
  let hist = [], hi = -1;
  function go(u, nopush) { const url = normUrl(u); if (!url) return; $('url').value = url; $('frm').src = url; if (!nopush) { hist = hist.slice(0, hi + 1); hist.push(url); hi = hist.length - 1; } }
  function laptopUi() {
    $('pwr').textContent = T('power'); $('bootmsg').textContent = T('booting'); $('icoBrwT').textContent = T('browser'); $('tbBrw').textContent = '🌐 ' + T('browser'); $('lclose').textContent = T('close'); $('lhint').textContent = T('laptopHint');
    $('url').placeholder = T('urlHint'); $('bFull').textContent = T('full'); $('fsx').textContent = T('fullExit'); $('fnote').textContent = T('frameNote');
    $('marks').innerHTML = [['📚 Wikipedia', 'https://zh.m.wikipedia.org'], ['▶ YouTube', 'https://www.youtube.com', 1], ['🔎 Google', 'https://www.google.com/webhp?igu=1'], ['🚀 时空漫游', '../index.html']].map(([n, u, o]) => `<a data-u="${u}"${o ? ' data-out="1"' : ''}>${n}</a>`).join('');
    $('marks').querySelectorAll('a').forEach(a => a.onclick = () => { if (a.dataset.out) { window.open(a.dataset.u, '_blank', 'noopener'); return; } go(a.dataset.u); });
  }
  $('pwr').onclick = () => { unlock(); setOs('boot'); };
  $('icoBrw').onclick = () => { setOs('brw'); if (!$('frm').src || $('frm').src === location.href) go('../index.html'); };
  $('icoTs').onclick = () => { setOs('brw'); go('../index.html'); };
  $('tbBrw').onclick = () => setOs(osState === 'brw' ? 'desk' : 'brw');
  $('bClose').onclick = () => setOs('desk'); $('bGo').onclick = () => go($('url').value); $('bReload').onclick = () => { const u = $('url').value; if (u) $('frm').src = normUrl(u); };
  $('bBack').onclick = () => { if (hi > 0) { hi--; go(hist[hi], true); } }; $('bOut').onclick = () => { const u = normUrl($('url').value); if (u) window.open(u, '_blank', 'noopener'); };
  $('url').onkeydown = e => { if (e.key === 'Enter') go($('url').value); };
  $('lclose').onclick = closeLaptop;
  setInterval(() => { $('clk').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }, 1000);

  // ================= 小鸟 =================
  const N = {}, ADJ = {}, link = (a, b) => { (ADJ[a] = ADJ[a] || []).push(b); (ADJ[b] = ADJ[b] || []).push(a); };
  const nd = (k, x, y, z) => N[k] = [x, y, z];
  nd('liv', 3.5, 1.75, 1.9); nd('perch', 5.3, 1.6, .88); nd('ld', 6, 1.9, 2.6); nd('din', 7.7, 2.0, 2.6); nd('kd', 9.5, 1.9, 2.6); nd('kit', 11.7, 2.0, 2.6); nd('kitd', 11.6, 1.8, 5.2); nd('dind', 8, 1.8, 5.2); nd('livd', 5.2, 1.8, 5.2);
  [2.1, 5.2, 6.1, 8, 9.9, 11.6, 13].forEach(x => nd('h' + x, x, 1.8, 5.8));
  nd('b1d', 2.1, 1.8, 6.4); nd('b1', 2.1, 2.0, 8.2); nd('b2d', 6.1, 1.8, 6.4); nd('b2', 6.1, 2.0, 8.2); nd('sd', 9.9, 1.8, 6.4); nd('st', 9.9, 2.0, 8.2); nd('bd', 13, 1.8, 6.4); nd('ba', 13, 2.0, 8.2);
  [['liv', 'perch'], ['liv', 'ld'], ['ld', 'din'], ['din', 'kd'], ['kd', 'kit'], ['kit', 'kitd'], ['kitd', 'h11.6'], ['din', 'dind'], ['dind', 'h8'], ['liv', 'livd'], ['livd', 'h5.2'],
    ['h2.1', 'h5.2'], ['h5.2', 'h6.1'], ['h6.1', 'h8'], ['h8', 'h9.9'], ['h9.9', 'h11.6'], ['h11.6', 'h13'], ['h2.1', 'b1d'], ['b1d', 'b1'], ['h6.1', 'b2d'], ['b2d', 'b2'], ['h9.9', 'sd'], ['sd', 'st'], ['h13', 'bd'], ['bd', 'ba']].forEach(([a, b]) => link(a, b));
  const bird = { pos: N.liv.slice(), vel: [0, 0, 0], yaw: 0, at: 'liv', to: 'ld', prev: '', wait: 0, flap: 0, chirpT: 3, part: null };
  function birdFaces() {
    const y = 0, S = 1.8, g = [], Y = [250, 226, 110], G = [176, 176, 160];
    const part = (faces, c) => { tint(faces, c); g.push(faces); };
    part(Sp(0, y, 0, .055 * S, .05 * S, .11 * S, 8), G); part(Sp(0, y + .06 * S, .095 * S, .043 * S, .043 * S, .043 * S, 8), Y);
    part(M3D.cyl([0, y + .095 * S, .085 * S], [0, y + .2 * S, .035 * S], .016 * S, 0, 5), Y); part(M3D.cyl([0, y + .09 * S, .1 * S], [0, y + .175 * S, .105 * S], .013 * S, 0, 5), Y);
    [-1, 1].forEach(s => { part(Sp(s * .031 * S, y + .055 * S, .11 * S, .014 * S, .014 * S, .014 * S, 6), [236, 120, 48]); part(Sp(s * .034 * S, y + .072 * S, .118 * S, .007 * S, .007 * S, .007 * S, 5), [20, 20, 20]); });
    part(M3D.cyl([0, y + .05 * S, .132 * S], [0, y + .04 * S, .16 * S], .012 * S, 0, 5), [120, 116, 110]);
    part(obox([0, y - .01 * S, -.2 * S], [.03 * S, 0, 0], [0, .008 * S, 0], [0, 0, .13 * S]), [150, 150, 140]);
    const fl = bird.perched ? -1.0 : Math.sin(bird.flap) * 0.95;
    [1, -1].forEach(s => { const c = Math.cos(fl), sn = Math.sin(fl), d = [s * c, sn, 0], n = [-s * sn, c, 0], h = [s * .05 * S, y + .02 * S, 0]; part(obox([h[0] + d[0] * .1 * S, h[1] + d[1] * .1 * S, 0], [d[0] * .1 * S, d[1] * .1 * S, 0], [0, 0, .06 * S], [n[0] * .007, n[1] * .007, 0]), [140, 140, 150]); });
    return [].concat(...g);
  }
  function buildBird() { bird.pos = N.liv.slice(); bird.at = 'liv'; bird.to = 'ld'; bird.wait = 0; bird.perched = false; bird.part = add('bird', [[]], [200, 200, 180], { solid: false, bird: 1, ghost: 0, tip: IUI.bird }); }
  function nextNode() {
    const opts = ADJ[bird.at].filter(k => k !== bird.prev); const pool = opts.length ? opts : ADJ[bird.at]; bird.prev = bird.at; bird.to = pool[Math.random() * pool.length | 0];
  }
  function birdStep(dt, t) {
    const b = bird; if (!b.part) return;
    if (b.wait > 0) { b.wait -= dt; b.perched = b.at === 'perch'; if (b.wait <= 0) { b.perched = false; nextNode(); } }
    else {
      const tg = N[b.to], dx = tg[0] - b.pos[0], dy = tg[1] - b.pos[1], dz = tg[2] - b.pos[2], dist = Math.hypot(dx, dy, dz);
      if (dist < .3) { b.at = b.to; b.vel = [0, 0, 0]; if (b.at === 'perch') { b.wait = 4 + Math.random() * 5; b.pos = N.perch.slice(); } else if (Math.random() < .15) b.wait = 1 + Math.random() * 2; else nextNode(); }
      else { const sp = 2.3, k = Math.min(1, dt * 3); b.vel = b.vel.map((v, i) => v + ([dx, dy, dz][i] / dist * sp - v) * k); b.pos = b.pos.map((v, i) => v + b.vel[i] * dt); }
    }
    const sp = Math.hypot(b.vel[0], b.vel[2]); if (sp > .3) { let dy = Math.atan2(b.vel[0], b.vel[2]) - b.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); b.yaw += dy * Math.min(1, dt * 6); }
    b.flap += dt * (b.wait > 0 ? 0 : 22);
    const bob = b.wait > 0 ? 0 : Math.sin(t * 5) * .04, f = birdFaces(), yy = b.pos[1] + bob;
    b.part.faces = IN.rotF(f, b.yaw, b.pos[0], b.pos[2]).map(q => ({ v: q.v.map(p => [p[0], p[1] + yy, p[2]]), n: q.n, c: [q.c[0], q.c[1] + yy, q.c[2]], col: q.col }));
    b.chirpT -= dt; if (b.chirpT <= 0) { b.chirpT = 2.5 + Math.random() * 5; if (AC) { const d = Math.hypot(b.pos[0] - IN.cam.pos[0], b.pos[2] - IN.cam.pos[2]); chirp(Math.max(.12, 1 - d / 12)); } }
  }
  const IUIb = IUI; // 别名,避免被覆盖

  // ================= 挂钩 =================
  IN.bird = bird; IN.enterLaptop = enterLaptop; IN.enterPiano = enterPiano; IN.lapPos = [LX, 1.0, LZ];
  IN.buildPlay = () => { stopSong(); buildPiano(); buildLaptop(); buildBird(); buildKb(); songBtns(); laptopUi(); };
  IN.tick = (dt, t) => {
    if (pi) { const o = pi.open; pi.open += Math.sign(pi.target - o) * Math.min(Math.abs(pi.target - o), dt * 1.3); if (pi.open !== o) setLid(); }
    if (lp) { const o = lp.open; lp.open += Math.sign(lp.target - o) * Math.min(Math.abs(lp.target - o), dt * 1.2); if (lp.open !== o) setLapLid(); }
    birdStep(dt, t);
  };
  IN.onPick = p => {
    if (p.bird) { unlock(); chirp(1); IN.toast('🐤 ' + P(IUI.bird)); return true; }
    if (p.note != null) { if (pi && pi.open > .5) { playKey(p.note); return true; } enterPiano(); return true; }
    if (p.id === 'piano' && IN.mode === 'walk') { enterPiano(); return true; }
    if (p.lap && IN.mode === 'walk') { enterLaptop(); return true; }
    return false;
  };
  IN.onKey = (e, down) => {
    if (IN.mode === 'piano') {
      if (down && e.key === 'Escape') { closePiano(); return true; }
      const m = KEYMAP[(e.key || '').toLowerCase()]; if (m != null && !e.ctrlKey && !e.metaKey) { if (down && !e.repeat) playKey(m); e.preventDefault(); return true; }
      return false;
    }
    if (IN.mode === 'laptop') {
      if (down && e.key === 'Escape') { lightKey('Escape', true); if (isFull()) exitFull(); else if (performance.now() - fsAt > 500) closeLaptop(); return true; }
      lightKey(e.code, down); if (down && e.key === 'Enter' && osState === 'off') setOs('boot'); else if (down && e.key === 'Enter' && osState === 'desk' && e.target.tagName !== 'BUTTON') $('icoBrw').onclick();
      return true;
    }
    return false;
  };
  IN.closeAll = () => { if (IN.mode === 'laptop') exitFull(); document.body.classList.remove('atpc'); $('pno').hidden = true; $('lap').hidden = true; stopSong(); IN.mode = 'walk'; };
  IN.uiPlay = () => { $('pname').textContent = '🎹 ' + (IN.H ? P(IN.H.piano.name) : ''); $('phint').textContent = T('pianoHint'); $('pclose').textContent = T('close'); songBtns(); laptopUi(); };
})();
