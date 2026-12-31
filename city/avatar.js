/**
 * city/avatar.js — 室内的人:圆滑的身体、五官表情、手指、衣服、发型(我和各家的家人都用它)
 * AVATAR.build(state) → faces(世界坐标;带 vn 圆滑法线)
 * state: { x, z, yaw, phase, speed(0~1), t, look[左右,上下], mood, blink(0~1), fit(衣服颜色) }
 * mood: smile | happy | wow | sad | sleepy
 * 家人(indoor-people.js)另外用到:
 *   who: { sc 身高比例, hk 头的比例, w 胖瘦, stoop 驼背, hair 发型, hc 头发颜色, glasses, scarf 红领巾 }
 *     发型:boy 小男孩刘海 | short 男短发 | thin 老人稀疏短发 | bob 齐耳 | long 披肩 | pony 马尾 | twin 双马尾 | bun 盘发 | perm 卷发
 *   fit.style 上衣:hoodie 连帽衫(默认)| shirt 衬衫 | cardigan 开衫 | school 校服;fit.inner 开衫里面的颜色;fit.skirt 裙子颜色
 *   j 关节角度(Robots.pose 的格式,坐着、干活时用),sitY 坐着时胯的高度,lie 躺着,y 离地高度,apron 围裙,low 远处用的简化模型,
 *   extra(右手, 左手, 身体):画手里的东西
 */
const AVATAR = (() => {
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0)); return o; };
  const Tr = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
  const Rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
  const Ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
  const Sc = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
  const Rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
  const ap = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
  const chain = (...ms) => ms.reduce(mul);
  const nz = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  let out = [], LOW = false;

  // 网格(行 = 环,环首尾相接)→ 带圆滑法线的面;keep(i,j) 可去掉一部分面(头发露出脸)
  // 形状在自己的坐标里只算一次(按 key 缓存),每帧只做旋转和平移,手机上也不卡
  const memo = new Map();
  function shape(g, keep) {
    const R = g.length, C = g[0].length, cs = g.map(r => { const c = [0, 0, 0]; r.forEach(p => { for (let i = 0; i < 3; i++) c[i] += p[i] / C; }); return c; });
    const mid = [0, 1, 2].map(i => cs.reduce((s, c) => s + c[i], 0) / R), pts = [].concat(...g), nn = [], fs = [];
    g.forEach((r, i) => r.forEach((p, j) => {
      const a = g[Math.min(R - 1, i + 1)][j], b = g[Math.max(0, i - 1)][j], c = r[(j + 1) % C], d = r[(j + C - 1) % C];
      const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      const o = [p[0] - cs[i][0], p[1] - cs[i][1], p[2] - cs[i][2]];
      if (l < 1e-10 || Math.hypot(...o) < 1e-4) nn.push(nz([p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]]));
      else { const s = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? -1 / l : 1 / l; nn.push([n[0] * s, n[1] * s, n[2] * s]); }
    }));
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C; j++) if (!keep || keep(i, j)) { const k = (j + 1) % C; fs.push([i * C + j, i * C + k, (i + 1) * C + k, (i + 1) * C + j]); }
    return { pts, nn, fs };
  }
  function mesh(make, m, col, keep, key) {
    let s = key && memo.get(key); if (!s) { s = shape(typeof make === 'function' ? make() : make, keep); if (key) { if (memo.size > 1500) memo.clear(); memo.set(key, s); } }
    const w = s.pts.map(p => ap(m, p)), nn = s.nn.map(n => [m[0] * n[0] + m[1] * n[1] + m[2] * n[2], m[4] * n[0] + m[5] * n[1] + m[6] * n[2], m[8] * n[0] + m[9] * n[1] + m[10] * n[2]]);
    for (const f of s.fs) { const v0 = w[f[0]], v2 = w[f[2]]; out.push({ v: [v0, w[f[1]], v2, w[f[3]]], vn: [nn[f[0]], nn[f[1]], nn[f[2]], nn[f[3]]], n: nn[f[0]], c: v0, col }); }
  }
  // 沿 y 轴的管子:rs = [[y, 半宽x, 半厚z, 偏移x, 偏移z], …],两端自动封口
  function tube(rs, m, col, seg) {
    seg = LOW ? Math.min(seg || 12, 8) : seg || 12; mesh(() => tubeG(rs, seg), m, col, null, 't' + seg + rs.join());
  }
  function tubeG(rs, seg) {
    const a = rs[0], z = rs[rs.length - 1], full = [[a[0], 1e-6, 1e-6, a[3], a[4]], ...rs, [z[0], 1e-6, 1e-6, z[3], z[4]]];
    return full.map(r => Array.from({ length: seg }, (_, j) => { const t = j / seg * 2 * Math.PI; return [(r[3] || 0) + r[1] * Math.cos(t), r[0], (r[4] || 0) + r[2] * Math.sin(t)]; }));
  }
  const ballG = (c, r, seg, lat, fn) => Array.from({ length: lat + 1 }, (_, i) => Array.from({ length: seg }, (_, j) => { const a = Math.PI * i / lat, b = 2 * Math.PI * j / seg, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], k = fn ? fn(d) : [1, 1, 1]; return [c[0] + r[0] * d[0] * k[0], c[1] + r[1] * d[1] * k[1], c[2] + r[2] * d[2] * k[2]]; }));
  const ball = (c, r, m, col, seg, lat) => { if (LOW) { seg = Math.min(seg || 10, 8); lat = Math.min(lat || 6, 5); } mesh(() => ballG(c, r, seg || 10, lat || 6), m, col, null, 'b' + [c, r, seg, lat]); };
  // 沿折线的细管(眉毛、嘴、鞋带)
  function wire(ps, r, m, col) {
    mesh(() => ps.map((p, i) => { const e = i === 0 || i === ps.length - 1 ? .35 : 1, a = ps[Math.max(0, i - 1)], b = ps[Math.min(ps.length - 1, i + 1)], t = nz([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = nz([-t[1], t[0], 0]); return Array.from({ length: 6 }, (_, j) => { const q = j / 6 * 6.2832, c = Math.cos(q) * r * e, s = Math.sin(q) * r * e; return [p[0] + u[0] * c, p[1] + u[1] * c, p[2] + s]; }); }), m, col, null, 'w' + r + ps.join());
  }

  const SKIN = [246, 208, 178], SK2 = [236, 186, 156], HAIR = [52, 36, 30], HAIR2 = [60, 42, 34], WHITE = [250, 250, 250];
  const HR = [.092, .122, .104];                                   // 头的半径
  const jaw = d => { const t = Math.max(0, -d[1]); return [1 - .24 * t * t, 1, 1 - .12 * t]; };
  const faceZ = (x, y) => { const t = Math.max(0, -y / HR[1]), kx = 1 - .24 * t * t, q = 1 - (y / HR[1]) ** 2 - (x / (HR[0] * kx)) ** 2; return Math.sqrt(Math.max(0, q)) * HR[2] * (1 - .12 * t); };

  // 贴在脸上的色块(腮红)
  function patch(cx, cy, rx, ry, m, col) {
    const P = (x, y) => [x, y, faceZ(x, y) + .0007], nr = (x, y) => nz([x / HR[0] ** 2, y / HR[1] ** 2, faceZ(x, y) / HR[2] ** 2]), rot = v => { const o = ap(m, [0, 0, 0]), q = ap(m, v); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
    const ring = Array.from({ length: 14 }, (_, i) => [cx + rx * Math.cos(i / 14 * 6.2832), cy + ry * Math.sin(i / 14 * 6.2832)]), c = ap(m, P(cx, cy)), cn = rot(nr(cx, cy));
    ring.forEach((p, i) => { const q = ring[(i + 1) % 14]; out.push({ v: [c, ap(m, P(...p)), ap(m, P(...q))], vn: [cn, rot(nr(...p)), rot(nr(...q))], n: cn, c, col }); });
  }
  function head(m0, s) {
    const m = m0, w = s.who || {}, HC = w.hc || HAIR, HC2 = w.hc ? w.hc.map(v => Math.min(255, v + 9)) : HAIR2;
    mesh(() => LOW ? ballG([0, 0, 0], HR, 12, 8, jaw) : ballG([0, 0, 0], HR, 22, 14, jaw), m, SKIN, null, 'face' + LOW);
    const M = s.mood, shut = Math.max(s.blink, M === 'sleepy' ? .7 : 0), big = M === 'wow' ? 1.25 : 1, open = Math.max(.1, 1 - shut) * big;
    [-1, 1].forEach(k => {
      ball([k * .092, -.005, -.004], [.014, .028, .018], m, SK2, 8, 6);                                    // 耳朵
      const ex = k * .036, ey = .008, ez = faceZ(ex, ey), q3 = v => Math.round(v * 12) / 12, gx = q3(s.look[0]) * .006, gy = q3(s.look[1]) * .004;
      if (M === 'happy' && s.blink < .5) wire([-1, -.5, 0, .5, 1].map(u => { const x = ex + u * .017, y = ey + .008 * (1 - u * u) - .002; return [x, y, faceZ(x, y) + .001]; }), .0032, m, [60, 40, 34]);   // 笑弯的眼睛
      else {
        const E = chain(m, Tr(ex, ey, ez), Ry(k * .42), Tr(-ex, -ey, -ez));   // 眼球顺着脸的弧度转一点
        ball([ex, ey, ez - .005], [.0185, .0135 * open, .0085], E, WHITE, 12, 8);
        if (open > .3) { ball([ex + gx, ey + gy, ez - .0005], [.0092, Math.min(.0098, .0135 * open), .0052], E, [92, 58, 36], 12, 8); ball([ex + gx, ey + gy, ez + .0022], [.005, Math.min(.0055, .011 * open), .0035], E, [16, 12, 12], 10, 6); ball([ex + gx + .0032, ey + gy + .0036, ez + .0052], [.0018, .0018, .0012], E, WHITE, 6, 4); }
        if (!LOW) wire([-1, -.5, 0, .5, 1].map(u => { const x = ex + u * .019, y = ey + .0138 * open * Math.sqrt(1 - u * u * .92); return [x, y, faceZ(x, y) + .001]; }), .0024, m, [48, 32, 28]);   // 上睫毛
      }
      const up = M === 'wow' ? .013 : M === 'happy' ? .005 : 0, tilt = M === 'sad' ? -.008 : M === 'sleepy' ? -.003 : .002;
      wire([-1, -.4, .3, 1].map((u, i) => { const x = ex + k * u * .02, y = ey + .031 + up + [0, .003, .003, -.001][i] + (u > 0 ? tilt * u : -tilt * u * .6); return [x, y, faceZ(x, y) + .001]; }), .0036, m, HC);   // 眉毛
      if (!LOW && (M === 'happy' || M === 'smile')) { patch(k * .05, -.032, .0165, .011, m, [250, 196, 172]); patch(k * .05, -.032, .011, .007, chain(m, Tr(0, 0, .0004)), [250, 184, 162]); }   // 脸红
    });
    ball([0, -.02, faceZ(0, -.02) + .002], [.0115, .0085, .0095], m, [240, 194, 164], 12, 8); ball([0, -.004, faceZ(0, -.004) - .004], [.0085, .02, .0075], m, SKIN, 8, 6);   // 鼻子
    const mo = (w, c, y0) => [-1, -.6, -.2, .2, .6, 1].map(u => { const x = u * w, y = y0 + c * u * u; return [x, y, faceZ(x, y) + .0008]; });
    if (M === 'happy') { const y = -.058; ball([0, y, faceZ(0, y) - .004], [.021, .0125, .0066], m, [140, 40, 44], 14, 8); ball([0, y + .0065, faceZ(0, y) - .001], [.016, .0036, .005], m, WHITE, 10, 6); wire(mo(.025, .009, -.0555), .0024, m, [200, 96, 92]); }
    else if (M === 'wow') ball([0, -.063, faceZ(0, -.063) - .004], [.0105, .0145, .0068], m, [140, 40, 44], 12, 8);
    else wire(mo(M === 'sleepy' ? .013 : .022, M === 'sad' ? -.009 : M === 'sleepy' ? .002 : .009, M === 'sad' ? -.054 : -.061), .0031, m, [204, 100, 96]);
    // 头发:外壳去掉脸的部分 + 刘海 / 长发 / 辫子 / 发髻
    const st = w.hair || 'boy', lat = LOW ? 9 : 14, seg = LOW ? 14 : 26, thin = st === 'thin';
    mesh(() => ballG([0, .009, -.006], [HR[0] + (thin ? .007 : .013), HR[1] + (thin ? .005 : .012), HR[2] + (thin ? .008 : .013)], seg, lat, d => { const q = 1 + .022 * Math.sin(Math.atan2(d[2], d[0]) * 9) * (1 - Math.abs(d[1])); return [q, 1, q]; }), m, HC,
      (i, j) => { const y = Math.cos(Math.PI * (i + .5) / lat), a = Math.sin(2 * Math.PI * (j + .5) / seg); return thin ? (a > .1 ? y > .86 : a > -.3 ? y > .25 : y > -.45) : a > .1 ? y > .5 : a > -.25 ? y > .1 : y > -.5; }, 'hair' + LOW + thin);
    if (st === 'bob' || st === 'long') {   // 两侧和后面垂下来的头发
      const L = st === 'bob' ? -.1 : -.2;
      mesh(() => tubeG([[.05, HR[0] + .015, HR[2] + .013, 0, -.008], [-.04, HR[0] + .021, HR[2] + .012, 0, -.012], [L * .7, HR[0] + .02, HR[2] + .004, 0, -.02], [L, HR[0] + .008, HR[2] * .72, 0, -.036]], seg), m, HC, (i, j) => i > 0 && Math.sin(2 * Math.PI * (j + .5) / seg) < (st === 'bob' ? .2 : .1), st + LOW);
    }
    const tail = (x, y, z, rx, rz, l) => { const q = chain(m, Tr(x, y, z), Rx(rx), Rz(rz)); ball([0, 0, 0], [.017, .017, .017], q, w.scarf || st === 'twin' ? [230, 70, 90] : [90, 110, 190], 8, 5); tube([[0, .016, .016], [-.05 * l, .029, .028], [-.14 * l, .025, .023], [-.2 * l, .008, .008]], q, HC, 9); };
    if (st === 'pony') tail(0, .05, -.118, .45, 0, 1); if (st === 'twin') { tail(-.1, .0, -.045, .1, -.35, .8); tail(.1, .0, -.045, .1, .35, .8); }
    if (st === 'bun') { ball([0, .055, -.125], [.047, .044, .04], m, HC2, 12, 8); ball([0, .055, -.105], [.036, .036, .02], m, [150, 60, 60], 8, 5); }
    if (st === 'perm') for (let i = 0; i < (LOW ? 9 : 17); i++) { const n = LOW ? 9 : 17, a = i / n * 6.2832 * (LOW ? 2 : 3), y = .11 - i / n * .15, r = Math.sqrt(Math.max(.1, 1 - (y / .135) ** 2)) * .1; const x = Math.cos(a) * r, z = Math.sin(a) * r - .012; if (z > .05 && y < .07) continue; ball([x, y, z], [.034, .031, .034], m, i % 2 ? HC : HC2, 8, 6); }
    if (!LOW || st === 'boy') if (['boy', 'bob', 'long', 'pony', 'twin'].includes(st)) [-.07, -.05, -.029, -.007, .015, .037, .057, .072].forEach((x, i) => { const l = [.05, .044, .04, .044, .038, .042, .044, .05][i], y = .078 - Math.abs(x) * .12, z = faceZ(x * .93, y - l * .35); mesh(() => ballG([x, y, z], [.021, l, .011], 8, 7, d => [d[1] < 0 ? 1 - .45 * d[1] * d[1] : 1, 1, 1]), mul(m, chain(Tr(x, y, z), Ry(x * 9), Rz(.32 - i * .03), Tr(-x, -y, -z))), i % 2 ? HC : HC2, null, 'fr' + i); });
    if (w.glasses) [-1, 1].forEach(k => { const n = LOW ? 6 : 12; wire(Array.from({ length: n + 2 }, (_, i) => { const a = i / n * 6.2832; return [k * .037 + Math.cos(a) * .026, .006 + Math.sin(a) * .022, faceZ(.037, .006) + .014]; }), .0023, m, [60, 60, 70]); if (!LOW) { wire([[k * .063, .01, .092], [k * .084, .012, .05], [k * .096, .01, .0]], .002, m, [60, 60, 70]); if (k > 0) wire([[-.012, .01, .112], [0, .014, .114], [.012, .01, .112]], .002, m, [60, 60, 70]); } });
  }

  // 手:手掌 + 四指(两节)+ 拇指;side = 1 / -1,curl 弯曲
  function hand(m, side, curl) {
    if (LOW) { ball([0, -.045, 0], [.018, .05, .028], m, SKIN); return; }
    tube([[0, .017, .013], [-.02, .022, .014], [-.05, .025, .013], [-.066, .022, .011]], mul(m, Ry(Math.PI / 2)), SKIN, 10);
    for (let f = 0; f < 4; f++) {
      const L = [.027, .031, .029, .022][f], a = chain(m, Tr(0, -.062, .0185 - f * .0125), Rx((f - 1.5) * .05), Rz(-side * curl));
      tube([[.004, .0066, .0066], [-L, .006, .006]], a, SKIN, 7);
      const b = chain(a, Tr(0, -L, 0), Rz(-side * curl * 1.3)); tube([[.003, .006, .006], [-L * .75, .0052, .0052], [-L * .9, .003, .003]], b, SKIN, 7);
    }
    const t = chain(m, Tr(0, -.018, .02), Rx(-.65), Rz(-side * curl * .5)); tube([[.004, .009, .009], [-.03, .0078, .0078]], t, SKIN, 7); tube([[.003, .0076, .0076], [-.02, .0062, .0062], [-.025, .003, .003]], chain(t, Tr(0, -.03, 0), Rx(.35)), SKIN, 7);
  }
  // 运动鞋:原点在脚踝,鞋尖朝 +z,鞋底在 y = -.075
  function shoe(m, col) {
    if (LOW) { ball([0, -.032, .04], [.045, .042, .11], m, col, 8, 5); ball([0, -.064, .04], [.048, .014, .115], m, WHITE, 8, 4); return; }
    const Z = [[-.068, .018, .03], [-.06, .031, .062], [-.03, .037, .076], [.005, .038, .072], [.045, .042, .054], [.085, .045, .043], [.12, .04, .034], [.143, .027, .026], [.15, .012, .016]];
    const sec = (k, base, hf) => Z.map(([z, w, h]) => Array.from({ length: 14 }, (_, j) => { const a = j / 14 * 6.2832, c = Math.cos(a), s = Math.sin(a), e = v => Math.sign(v) * Math.pow(Math.abs(v), .7); const H = hf(h); return [e(c) * w * k, base + H / 2 + e(s) * H / 2, z * (k > 1 ? 1.03 : 1)]; }));
    const cap = g => [g[0].map(() => { const c = [0, 0, 0]; g[0].forEach(p => p.forEach((v, i) => c[i] += v / 14)); return c; }), ...g, g[g.length - 1].map(() => { const c = [0, 0, 0]; g[g.length - 1].forEach(p => p.forEach((v, i) => c[i] += v / 14)); return c; })];
    mesh(() => cap(sec(1, -.06, h => h)), m, col, null, 'shoe'); mesh(() => cap(sec(1.09, -.075, () => .022)), m, WHITE, null, 'sole');
    [.018, .036, .054].forEach((z, i) => wire([[-.02, .004 - i * .009, z], [0, .012 - i * .009, z + .003], [.02, .004 - i * .009, z]], .003, m, WHITE));
    tube([[-.01, .034, .037], [.03, .031, .034]], m, [240, 240, 236], 10);                                  // 袜子
  }

  const THIGH = .365, SHIN = .355;
  function build(s) {
    out = []; LOW = !!s.low; const F = s.fit, w = s.who || {}, J = s.j, k = J ? 0 : s.speed, ph = s.phase, idle = Math.sin(s.t * 1.7) * .5, sc = w.sc || 1, wd = w.w || 1, dk = c => c.map(v => v * .8), N = ['L', 'R'];
    const legA = J ? [-J.hipL, -J.hipR] : [Math.sin(ph) * .5 * k, Math.sin(ph + Math.PI) * .5 * k], knee = J ? [J.kneeL, J.kneeR] : [ph, ph + Math.PI].map(p => .06 + k * (.12 + .85 * Math.pow(Math.max(0, Math.cos(p)), 1.5)));
    // 让最低的脚刚好踩在地面;坐着时胯的高度由椅子决定
    const ay = [0, 1].map(i => -(Math.cos(legA[i]) * THIGH + Math.cos(legA[i] - knee[i]) * SHIN)), rootY = s.sitY != null ? s.sitY / sc : -Math.min(ay[0], ay[1]) + .075;
    const root = s.lie ? chain(Tr(s.x, s.sitY, s.z), Ry(s.yaw), Rx(-Math.PI / 2), Sc(sc, sc, sc)) : chain(Tr(s.x, s.y || 0, s.z), Ry(s.yaw), Sc(sc, sc, sc), Tr(0, rootY, 0)), pel = chain(root, Ry(Math.sin(ph) * .08 * k), Sc(wd, 1, wd)), P1 = F.skirt || F.pants;
    tube([[-.07, .07, .05], [-.045, .115, .078], [-.01, .136, .098], [.03, .138, .1], [.07, .126, .092]], pel, P1, 16);
    if (F.skirt && Math.max(legA[0], legA[1]) < .7) tube([[.05, .13, .096], [-.08, .15, .115], [-.3, .185, .15 + .05 * k], [-.31, .175, .14 + .05 * k]], pel, F.skirt, 16);
    [0, 1].forEach(i => {
      const sd = i ? 1 : -1, hip = chain(pel, Tr(sd * .07, -.01, 0), Rx(-legA[i]));
      tube([[.03, .06, .072], [-.05, .073, .082], [-.2, .062, .068], [-THIGH + .01, .05, .055]], hip, P1, 12);
      const kn = chain(hip, Tr(0, -THIGH + .01, 0), Rx(knee[i])); ball([0, 0, 0], [.05, .052, .055], kn, F.pants, 12, 6);
      tube([[0, .05, .055], [-.1, .05, .056, 0, -.006], [-.24, .044, .048], [-SHIN + .045, .046, .05]], kn, F.pants, 12); if (!LOW) tube([[-SHIN + .062, .049, .053], [-SHIN + .038, .049, .053]], kn, dk(F.pants), 12);   // 裤脚
      const an = chain(kn, Tr(0, -SHIN, 0), Rx(-(knee[i] - legA[i]) * (1 - .2 * k))); if (s.lie) ball([0, -.03, .035], [.036, .036, .08], an, [240, 240, 236]); else shoe(an, F.shoe);
    });
    // 上身
    const br = 1 + Math.round(idle * 8) / 8 * .012, tor = chain(root, Tr(0, .02, 0), Rx(.03 + .05 * k + (J ? J.torso : 0) + (s.lie ? 0 : w.stoop || 0)), Ry(-Math.sin(ph) * .1 * k)), bd = chain(tor, Sc(wd, 1, wd)), sty = F.style || 'hoodie';
    tube([[-.015, .14, .104], [.02, .146, .108]], bd, dk(F.top), 18);
    tube([[.01, .148, .11], [.08, .142, .106], [.2, .148, .108 * br], [.32, .158, .108 * br], [.39, .156, .096], [.43, .125, .08], [.465, .066, .06]], bd, F.top, 18);
    if (sty === 'hoodie') {
      tube([[.05, .072, .03, 0, .088], [.07, .08, .032, 0, .088], [.13, .066, .028, 0, .088]], bd, F.top.map(v => v * .9), 12);             // 前口袋
      tube([[.4, .1, .05, 0, -.05], [.44, .108, .062, 0, -.052], [.48, .092, .05, 0, -.046], [.5, .07, .036, 0, -.036]], bd, F.top.map(v => v * .88), 14);   // 帽子
      if (!LOW) [-1, 1].forEach(q => { wire([[q * .022, .425, .088], [q * .025, .38, .104], [q * .024, .32, .111]], .0032, bd, WHITE); });
      [[.262, F.mark, .042], [.235, WHITE, .03]].forEach(([y, c, w2]) => wire([-1, -.5, 0, .5, 1].map(u => [u * w2, y, .108 - .012 * u * u]), .005, bd, c));
    } else {
      const inner = F.inner || WHITE;
      if (sty === 'cardigan') { tube([[-.005, .036, .02, 0, .096], [.2, .04, .02, 0, .094], [.36, .046, .024, 0, .082], [.44, .036, .03, 0, .046]], bd, inner, 10); if (!LOW) [.06, .14, .22, .3].forEach(y => ball([.05, y, .101], [.007, .007, .005], bd, dk(F.top), 6, 4)); }
      else { tube([[.425, .066, .064, 0, .006], [.462, .056, .054, 0, .004]], bd, inner, 12); if (!LOW) [.05, .12, .19, .26, .33].forEach(y => ball([0, y, .108 - (y > .3 ? .008 : 0)], [.006, .006, .005], bd, sty === 'school' ? WHITE : inner, 6, 4)); }
      if (sty === 'school') tube([[.27, .155, .113], [.31, .1605, .1135]], bd, F.mark, 16);
    }
    if (w.scarf) { const red = [222, 40, 44]; tube([[.43, .072, .07, 0, .006], [.455, .062, .06, 0, .004]], bd, red, 10); [-1, 1].forEach(q => tube([[0, .012, .01], [-.05, .018, .008], [-.12, .02, .006]], chain(bd, Tr(q * .012, .425, .09), Rx(-.1), Rz(q * .16)), red, 6)); }
    if (s.apron && !s.lie) tube([[-.2, .115, .012, 0, .118], [-.02, .125, .016, 0, .112], [.12, .1, .016, 0, .108], [.32, .068, .014, 0, .108]], bd, [250, 236, 200], 12);
    tube([[.44, .042, .042], [.53, .038, .04]], tor, SKIN, 12);
    const hk = w.hk || 1; head(chain(tor, Tr(0, .625 + (hk - 1) * .1, .012), Rx(-.03 - .05 * k - s.look[1] * .25 + (J ? J.head : 0) - (s.lie ? 0 : (w.stoop || 0) * .8)), Ry(s.look[0] * .55 + Math.sin(ph) * .05 * k + (J ? J.headY : 0)), Sc(hk, hk, hk)), s);
    const hands = [0, 1].map(i => {
      const sd = i ? 1 : -1, sw = -legA[i] * .85, wow = !J && s.mood === 'happy' && k < .1 ? .12 * Math.sin(s.t * 6 + i) : 0, at = Tr(sd * .15 * wd, .385, 0), sh = J ? chain(tor, at, Ry(J['sh' + N[i] + 'y']), Rx(J['sh' + N[i]]), Rz(sd * .13 - J['sh' + N[i] + 'z'])) : chain(tor, at, Rx(-sw + wow), Rz(sd * (.13 + .015 * idle)));
      ball([-sd * .008, -.004, 0], [.05, .05, .052], sh, F.top, 12, 8); tube([[.0, .048, .051], [-.1, .044, .047], [-.235, .041, .043]], sh, F.top, 12);
      const el = J ? chain(sh, Tr(0, -.235, 0), Rx(J['el' + N[i]]), Rz(-sd * .06)) : chain(sh, Tr(0, -.235, 0), Rx(-(.18 + .45 * k)), Rz(-sd * .06)); ball([0, 0, 0], [.041, .042, .043], el, F.top, 12, 6);
      tube([[0, .041, .043], [-.12, .036, .038], [-.19, .035, .037]], el, F.top, 12); if (!LOW) tube([[-.185, .031, .033], [-.215, .029, .031]], el, dk(F.top), 12);
      tube([[-.21, .02, .022], [-.232, .017, .019]], el, SKIN, 10); const ha = chain(el, Tr(0, -.228, 0)); hand(ha, sd, J && J.curl != null ? J.curl : .28 + .15 * k); return ha;
    });
    LOW = false; if (s.extra) s.extra(hands[1], hands[0], root); return out;
  }
  // 平面盒子(机器人的关节、手里的东西):中心在原点,宽 w 高 h 深 d
  function boxM(w, h, d, m, col) {
    const p = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(q => ap(m, [q[0] * w / 2, q[1] * h / 2, q[2] * d / 2]));
    [[[4, 5, 6, 7], 2, 1], [[1, 0, 3, 2], 2, -1], [[5, 1, 2, 6], 0, 1], [[0, 4, 7, 3], 0, -1], [[7, 6, 2, 3], 1, 1], [[0, 1, 5, 4], 1, -1]].forEach(([f, k, s]) => { const n = [m[k] * s, m[4 + k] * s, m[8 + k] * s]; out.push({ v: f.map(i => p[i]), n, c: p[f[0]], col }); });
  }
  /** 给别的模型用的造型工具;run(画的函数) 返回面 */
  const kit = { mul, chain, Tr, Rx, Ry, Rz, Sc, ap, mesh, tube, ball, wire, boxM, run(f) { out = []; f(); return out; } };
  return { build, kit };
})();
