/**
 * city/indoor.js — 室内漫游:户型 + 家具 + 走动 + 渲染
 * 四座城市共用一个户型(客厅/餐厅/厨房/走廊/2 间卧室/书房/洗手间),
 * 但地板、墙面、家具、钢琴、窗外风景按城市不同。
 * 玩法部分(钢琴、笔记本电脑、小鸟、声音)在 indoor-play.js,通过全局 IN 接入。
 * 依赖:../js/mini3d.js(M3D)、indoor-data.js(IUI, HOMES, SONGS)
 */
(() => {
  const $ = id => document.getElementById(id), LL = ['zh', 'ja', 'en'];
  let LANG = 'zh'; try { LANG = localStorage.getItem('ts-lang') || ''; } catch (e) {}
  if (!LL.includes(LANG)) { const n = (navigator.language || 'zh').toLowerCase(); LANG = n.startsWith('ja') ? 'ja' : n.startsWith('en') ? 'en' : 'zh'; }
  const P = a => a[LL.indexOf(LANG)], T = k => P(IUI[k]);
  const CITIES = [['shanghai', ['上海', '上海', 'Shanghai'], 'Asia/Shanghai'], ['tokyo', ['东京', '東京', 'Tokyo'], 'Asia/Tokyo'], ['newyork', ['纽约', 'ニューヨーク', 'New York'], 'America/New_York'], ['paris', ['巴黎', 'パリ', 'Paris'], 'Europe/Paris']];

  const cv = $('cv'); let GLR = null; try { GLR = GL3D.create(cv); } catch (e) { console.warn(e); }
  const ov = $('ov'), ctx = (GLR ? ov : cv).getContext('2d');   // 有 WebGL:cv 画 3D(带深度),ov 画名牌;没有:退回 Canvas 2D
  const cam = { pos: [4.2, 1.6, 4.3], yaw: Math.PI * 0.9, pitch: -0.04, fov: 1.2, near: 0.08 };
  let cid = (location.hash.slice(1) || '').toLowerCase(); if (!HOMES[cid]) cid = 'tokyo';
  let H = null, parts = [], cols = [], night = false, sky = 'live', mode = 'walk', fly = null, roomNow = 'living', view = 'third', moving = false, walkT = 0, avatar = null, shadow = null;
  const body = { yaw: 0, sp: 0, ph: 0, bump: 0, face: 0, blink: 3, t: 0 }, camS = { d: 2, el: .2 }; let rcLast = cam;
  const keys = {};
  const IN = window.IN = { M3D, cam, keys, T, P, LL, get LANG() { return LANG; }, get cid() { return cid; }, get H() { return H; }, get parts() { return parts; }, get night() { return night; }, get mode() { return mode; }, set mode(v) { mode = v; }, toast, flyTo, rooms: null };

  // ---------- 几何小工具 ----------
  const Bx = (x1, y1, z1, x2, y2, z2) => M3D.box((x1 + x2) / 2, y1, (z1 + z2) / 2, x2 - x1, z2 - z1, y2 - y1);
  const Cy = (x, y, z, r, h, seg, r2) => M3D.cyl([x, y, z], [x, y + h, z], r, r2 == null ? r : r2, seg || 10);
  const Sp = (x, y, z, rx, ry, rz, seg) => M3D.sphere(x, y, z, rx, ry == null ? rx : ry, rz == null ? rx : rz, seg || 10);
  const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // 任意朝向的盒子:中心 c,三个半轴向量 u v w。面顺序 [+u,-u,+v,-v,+w,-w]
  function obox(c, u, v, w) {
    const out = [], ax = [[u, v, w], [v, u, w], [w, u, v]];
    [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].forEach(([k, s]) => {
      const [A, B, C] = k === 0 ? [u, v, w] : k === 1 ? [v, u, w] : [w, u, v], o = [c[0] + s * A[0], c[1] + s * A[1], c[2] + s * A[2]];
      const pt = (b, d) => [o[0] + b * B[0] + d * C[0], o[1] + b * B[1] + d * C[1], o[2] + b * B[2] + d * C[2]];
      out.push({ v: [pt(1, 1), pt(-1, 1), pt(-1, -1), pt(1, -1)], n: nrm([s * A[0], s * A[1], s * A[2]]), c: o });
    });
    return out;
  }
  const tint = (g, col) => { g.forEach(f => f.col = col); return g; };
  // 把一组面绕 y 轴转 th,再平移 (ox,oz)
  function rotF(faces, th, ox, oz) {
    const cs = Math.cos(th), sn = Math.sin(th), R = p => [p[0] * cs + p[2] * sn, p[1], -p[0] * sn + p[2] * cs];
    return faces.map(f => ({ v: f.v.map(p => { const q = R(p); return [q[0] + ox, q[1], q[2] + oz]; }), n: R(f.n), c: (q => [q[0] + ox, q[1], q[2] + oz])(R(f.c)), col: f.col }));
  }
  const quad = (a, b, c, d, n, col) => [{ v: [a, b, c, d], n, c: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], col }];
  const bboxOf = geoms => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; [].concat(...geoms).forEach(f => f.v.forEach(([x, y, z]) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], x); b[4] = Math.max(b[4], y); b[5] = Math.max(b[5], z); })); return b; };

  const flat = x => Array.isArray(x) ? [].concat(...x.map(flat)) : [x];
  function add(id, geoms, col, o) {
    o = o || {}; geoms = [flat(geoms)]; const p = M3D.part(id, geoms, col, o); p.base = col; parts.push(p);
    if (o.solid !== false && !o.zb && o.pick !== false || o.solid) { const b = bboxOf(geoms); if (b[1] < 0.9 && b[4] - b[1] > 0.3) cols.push([b[0], b[2], b[3], b[5]]); }
    return p;
  }
  // 家具:在局部坐标里造(面朝 +z),再旋转摆放
  const FACE = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };
  function put(id, geoms, col, x, z, f, o) { const th = typeof f === 'string' ? FACE[f] : (f || 0); return add(id, [rotF(flat(geoms), th, x, z)], col, o); }
  const addCol = (x1, z1, x2, z2) => cols.push([x1, z1, x2, z2]);

  // ---------- 户型 ----------
  const WT = 0.12, WH = 2.7, DH = 2.1;
  const R = { living: [0, 0, 6, 5.2], dining: [6, 0, 9.5, 5.2], kitchen: [9.5, 0, 14, 5.2], hall: [0, 5.2, 14, 6.4], bed1: [0, 6.4, 4.2, 10], bed2: [4.2, 6.4, 8.2, 10], study: [8.2, 6.4, 11.6, 10], bath: [11.6, 6.4, 14, 10] };
  IN.rooms = R;
  const roomAt = (x, z) => { for (const k in R) { const r = R[k]; if (x >= r[0] && x < r[2] && z >= r[1] && z < r[3]) return k; } return 'outside'; };

  // 墙:沿 x(z 固定)或沿 z(x 固定);ops = [[起,止,'door'|'arch'|'win'], …]
  function wall(axis, fixed, a, b, ops, col) {
    ops = (ops || []).slice().sort((p, q) => p[0] - q[0]); const geoms = [], glass = [];
    const blk = (s, e, y1, y2) => { const n = Math.max(1, Math.ceil((e - s) / 1.5)); for (let i = 0; i < n; i++) { const s0 = s + (e - s) * i / n, e0 = s + (e - s) * (i + 1) / n; geoms.push(axis === 'x' ? Bx(s0, y1, fixed - WT / 2, e0, y2, fixed + WT / 2) : Bx(fixed - WT / 2, y1, s0, fixed + WT / 2, y2, e0)); } };
    const solidCol = (s, e) => { if (e - s > 0.01) axis === 'x' ? addCol(s, fixed - WT / 2, e, fixed + WT / 2) : addCol(fixed - WT / 2, s, fixed + WT / 2, e); };
    let cur = a;
    ops.forEach(([s, e, k]) => {
      if (s > cur) { blk(cur, s, 0, WH); solidCol(cur, s); }
      if (k === 'win') { blk(s, e, 0, 0.9); blk(s, e, 2.1, WH); solidCol(s, e);
        const p = axis === 'x' ? [[s, 0.9, fixed], [e, 0.9, fixed], [e, 2.1, fixed], [s, 2.1, fixed]] : [[fixed, 0.9, s], [fixed, 0.9, e], [fixed, 2.1, e], [fixed, 2.1, s]];
        const nA = axis === 'x' ? [0, 0, 1] : [1, 0, 0]; glass.push(...quad(...p, nA), ...quad(...p, nA.map(v => -v))); }
      else blk(s, e, DH, WH);
      cur = e;
    });
    if (cur < b) { blk(cur, b, 0, WH); solidCol(cur, b); }
    add('wall', geoms, col, { solid: false, pick: false, zb: 0.3 });
    if (glass.length) add('glass', [glass], [170, 210, 240], { solid: false, pick: false, alpha: 0.28, glass: true });
  }

  function floorOf(room) {
    if (H.floor === 'tatami') return room === 'living' || room === 'bed1' ? 'tatami' : room === 'bath' || room === 'kitchen' ? 'tile' : 'wood';
    return room === 'bath' || room === 'kitchen' ? 'tile' : H.floor;
  }
  function floors() {
    Object.keys(R).forEach(k => {
      const [x1, z1, x2, z2] = R[k], kind = floorOf(k), fs = [], up = [0, 1, 0], y = 0;
      const rect = (a, b, c, d, col) => { fs.push(...quad([a, y, b], [c, y, b], [c, y, d], [a, y, d], up, col)); };
      if (kind === 'tatami') {
        add('tbase', [quad([x1, 0, z1], [x2, 0, z1], [x2, 0, z2], [x1, 0, z2], [0, 1, 0], [58, 64, 38])], [58, 64, 38], { solid: false, pick: false, zb: 70 });
        for (let i = 0, x = x1; x < x2 - 0.01; x += 0.9, i++) for (let j = 0, z = z1; z < z2 - 0.01; z += 1.8, j++) {
          const sh = (i + j) % 2 ? 0 : 10; fs.push(...quad([x + .02, .004, z + .02], [Math.min(x2, x + .9) - .02, .004, z + .02], [Math.min(x2, x + .9) - .02, .004, Math.min(z2, z + 1.8) - .02], [x + .02, .004, Math.min(z2, z + 1.8) - .02], up, [168 + sh, 178 + sh, 104 + sh]));
        }
      } else {
        const S = kind === 'tile' ? 0.5 : kind === 'parquet' ? 0.5 : 0.4, base = kind === 'tile' ? [[226, 232, 236], [206, 218, 226]] : kind === 'parquet' ? [[190, 146, 92], [172, 128, 78]] : (H.fl || H.wood) && (kind === 'wood' ? [(H.fl || H.wood).map(v => v * 1.0), (H.fl || H.wood).map(v => v * 0.9)] : [H.wood, H.wood.map(v => v * 0.9)]);
        for (let i = 0, x = x1; x < x2 - 0.01; x += S, i++) for (let j = 0, z = z1; z < z2 - 0.01; z += S, j++) {
          const c = kind === 'wood' ? base[i % 2] : base[(i + j) % 2];
          fs.push(...quad([x, y, z], [Math.min(x2, x + S), y, z], [Math.min(x2, x + S), y, Math.min(z2, z + S)], [x, y, Math.min(z2, z + S)], up, c));
        }
      }
      add('floor', [fs], [200, 200, 200], { solid: false, pick: false, zb: 60 });
      const cs = []; const cc = H.ceil || [244, 242, 238];
      for (let x = x1; x < x2 - 0.01; x += 2) for (let z = z1; z < z2 - 0.01; z += 2) { const a = Math.min(x2, x + 2), b = Math.min(z2, z + 2); cs.push(...quad([x, WH, z], [a, WH, z], [a, WH, b], [x, WH, b], [0, -1, 0], cc)); }
      add('ceil', [cs], cc, { solid: false, pick: false, zb: 60 });
    });
  }

  // ---------- 家具 ----------
  const chair = col => [Bx(-.21, .43, -.21, .21, .47, .21), Bx(-.21, .47, -.21, .21, .95, -.17), Bx(-.2, 0, -.2, -.16, .43, -.16), Bx(.16, 0, -.2, .2, .43, -.16), Bx(-.2, 0, .16, -.16, .43, .2), Bx(.16, 0, .16, .2, .43, .2)];
  const tbl = (w, d, h) => [Bx(-w / 2, h - .05, -d / 2, w / 2, h, d / 2), Bx(-w / 2 + .05, 0, -d / 2 + .05, -w / 2 + .1, h - .05, -d / 2 + .1), Bx(w / 2 - .1, 0, -d / 2 + .05, w / 2 - .05, h - .05, -d / 2 + .1), Bx(-w / 2 + .05, 0, d / 2 - .1, -w / 2 + .1, h - .05, d / 2 - .05), Bx(w / 2 - .1, 0, d / 2 - .1, w / 2 - .05, h - .05, d / 2 - .05)];
  function bed(x, z, f, fr, matt, blk, pil) {
    const w = 1.5, l = 2.0;
    f = 'N'; z = 8.88;
    put('bed', [[...Bx(-w / 2, .12, -l / 2, w / 2, .34, l / 2), ...Bx(-w / 2, 0, -l / 2 - .05, w / 2, .95, -l / 2 + .03)]], fr, x, z, f, { tip: H.tips.bed });
    put('bed', [Bx(-w / 2 + .03, .34, -l / 2 + .04, w / 2 - .03, .52, l / 2)], matt, x, z, f, { solid: false, tip: H.tips.bed });
    put('bed', [Bx(-w / 2 + .03, .52, -l / 2 + .65, w / 2 - .03, .58, l / 2 + .02)], blk, x, z, f, { solid: false, tip: H.tips.bed });
    put('bed', [Bx(-w / 2 + .1, .52, -l / 2 + .08, -.05, .62, -l / 2 + .5), Bx(.05, .52, -l / 2 + .08, w / 2 - .1, .62, -l / 2 + .5)], pil, x, z, f, { solid: false });
  }
  function bookshelf(x, z, f, w, h) {
    put('shelf', [[Bx(-w / 2, 0, -.14, -w / 2 + .03, h, .14), Bx(w / 2 - .03, 0, -.14, w / 2, h, .14), Bx(-w / 2, 0, -.14, w / 2, .03, .14), Bx(-w / 2, h - .03, -.14, w / 2, h, .14), Bx(-w / 2, 0, -.14, w / 2, h, -.12), ...[1, 2, 3].map(r => Bx(-w / 2, .02 + r * (h - .1) / 4, -.14, w / 2, .05 + r * (h - .1) / 4, .14))]], H.wood, x, z, f);
    const books = [], pal = [[200, 60, 60], [60, 110, 190], [230, 190, 70], [70, 150, 100], [150, 80, 170], [230, 130, 60]];
    for (let r = 0; r < 4; r++) { let bx = -w / 2 + .05, i = r; while (bx < w / 2 - .09) { const bw = .03 + ((i * 7) % 3) * .012, bh = .22 + ((i * 5) % 4) * .03; books.push(tint(Bx(bx, .05 + r * (h - .1) / 4 + .0, -.1, bx + bw, .05 + r * (h - .1) / 4 + bh, .1), pal[(i * 3 + r) % pal.length])); bx += bw + .004; i++; } }
    put('books', books, [200, 200, 200], x, z, f, { solid: false });
  }
  function plant(x, z, h) { add('plant', [Cy(x, 0, z, .17, .3, 8, .12)], [170, 100, 70], {}); add('leaf', [Sp(x, .3 + h * .55, z, .32, h * .45, .32, 8)], [60, 130, 70], { solid: false }); addCol(x - .24, z - .24, x + .24, z + .24); }
  function lamp(x, y, z, r, big) { add('lamp', [Sp(x, y, z, r, r * .6, r, 8)], [255, 244, 200], { solid: false, pick: false, glow: 0.35, lamp: 1 }); }

  function furnish() {
    const wood = H.wood, wall = H.wall, acc = H.accent, white = [236, 236, 232], dark = [40, 42, 50];
    // 吊灯
    [[3, 2.6], [7.7, 2.6], [11.7, 2.6], [7, 5.8], [2.1, 8.2], [6.2, 8.2], [9.9, 8.2], [12.8, 8.2]].forEach(([x, z]) => lamp(x, WH - .05, z, .2));
    // ---- 客厅 ----
    add('rug', [quad([1.6, .012, 2.1], [4.8, .012, 2.1], [4.8, .012, 5.0], [1.6, .012, 5.0], [0, 1, 0], H.floor === 'tatami' ? [150, 60, 55] : [acc[0] * .8 + 40, acc[1] * .8 + 40, acc[2] * .8 + 40])], [180, 90, 80], { solid: false, pick: false, zb: 59 });
    const sofaG = w => [Bx(-w / 2, 0, -.45, w / 2, .4, .45), Bx(-w / 2, .4, -.45, w / 2, .88, -.27), Bx(-w / 2, .4, -.45, -w / 2 + .18, .64, .45), Bx(w / 2 - .18, .4, -.45, w / 2, .64, .45)];
    const sofaCol = cid === 'newyork' ? [120, 70, 44] : cid === 'paris' ? [92, 110, 140] : cid === 'shanghai' ? [150, 40, 40] : [120, 130, 140];
    if (cid === 'tokyo') { // 低座椅 + 被炉
      put('sofa', [Bx(-.5, 0, -.35, .5, .3, .35), Bx(-.5, .3, -.35, .5, .62, -.2)].map(g => g), [128, 136, 146], 3.9, 3.8, 'W');
      put('kotatsu', [[Bx(-.5, .3, -.5, .5, .36, .5), Bx(-.45, 0, -.45, -.4, .3, -.4), Bx(.4, 0, -.45, .45, .3, -.4), Bx(-.45, 0, .4, -.4, .3, .45), Bx(.4, 0, .4, .45, .3, .45)]], [140, 100, 64], 2.7, 3.8, 0, { tip: H.tips.floor });
      put('kotatsu', [Bx(-.6, .28, -.6, .6, .31, .6)], [190, 80, 70], 2.7, 3.8, 0, { solid: false });
      addCol(2.1, 3.2, 3.3, 4.4); [[2.7, 4.7], [2.7, 2.9]].forEach(([x, z]) => add('cushion', [Bx(x - .22, 0, z - .22, x + .22, .08, z + .22)], [200, 170, 90], { solid: false }));
    } else {
      put('sofa', [sofaG(1.9)], sofaCol, 4.2, 3.8, 'W', { tip: H.tips.floor });
      if (cid !== 'paris') put('sofa2', [sofaG(1.2)], sofaCol, 2.3, 4.6, 'N');
      put('ctable', [tbl(.9, .6, .4)], wood, 2.9, 3.4, 0);
    }
    // 电视柜(西墙)
    put('tvunit', [Bx(-.25, 0, -.8, .25, .5, .8)], wood, .32, 3.8, 0);
    add('tv', [Bx(.1, .52, 3.25, .16, 1.25, 4.35)], [20, 22, 28], { solid: false });
    add('tvs', [quad([.17, .56, 3.3], [.17, .56, 4.3], [.17, 1.2, 4.3], [.17, 1.2, 3.3], [1, 0, 0], [30, 60, 110])], [30, 60, 110], { solid: false, pick: false, glow: .25 });
    plant(5.5, 4.7, 1.2);
    // 小鸟栖木(西北 → 东北角)
    add('perch', [Cy(5.3, 0, .9, .16, .04, 10), Cy(5.3, 0, .9, .018, 1.45, 6), Bx(5.13, 1.45, .86, 5.47, 1.48, .94)], [110, 80, 50], { solid: false });
    addCol(5.15, .75, 5.45, 1.05);
    // 钢琴在 play.js 里造
    // 墙饰
    if (cid === 'tokyo') add('scroll', [quad([.7, 1.0, .07], [1.2, 1.0, .07], [1.2, 2.0, .07], [.7, 2.0, .07], [0, 0, 1], [240, 230, 200])], [240, 230, 200], { solid: false, pick: false, zb: 0.1 });
    if (cid === 'shanghai') { [[2.2, 2.1], [3.0, 2.1], [3.8, 2.1]].forEach(([x, y]) => add('lantern', [Sp(x, y, 1.2, .16, .2, .16, 8)], [200, 30, 30], { solid: false, glow: .3 })); add('fu', [quad([3.3, 1.35, 5.13], [3.8, 1.35, 5.13], [3.8, 1.85, 5.13], [3.3, 1.85, 5.13], [0, 0, -1], [200, 30, 30])], [200, 30, 30], { solid: false, pick: false }); }
    if (cid === 'newyork') { // 红砖墙(客厅西墙)+ 管线
      const br = []; for (let r = 0; r < 20; r++) for (let c = 0; c < 10; c++) { const z0 = 0.2 + c * .48 + (r % 2 ? .24 : 0), y0 = .1 + r * .125; if (z0 + .46 > 5.1) continue; br.push(...quad([.07, y0, z0], [.07, y0, z0 + .46], [.07, y0 + .11, z0 + .46], [.07, y0 + .11, z0], [1, 0, 0], [150 + (r * 7 + c * 13) % 30, 70 + (c * 5) % 20, 55])); }
      add('brick', [br], [160, 76, 56], { solid: false, pick: false, zb: .1, tip: H.tips.floor });
      add('pipe', [M3D.cyl([.3, 2.5, .3], [5.8, 2.5, .3], .05, .05, 6), M3D.cyl([.3, 2.45, 2.6], [5.8, 2.45, 2.6], .04, .04, 6)], [120, 120, 124], { solid: false, pick: false });
    }
    if (cid === 'paris') { // 壁炉 + 镜子 + 吊灯 + 窗帘
      add('fireplace', [Bx(.6, 0, 4.7, 2.6, 1.15, 5.14), Bx(.5, 1.15, 4.65, 2.7, 1.22, 5.14)], [246, 242, 232], { tip: H.tips.floor });
      add('fireplace', [quad([1.0, .1, 4.69], [2.2, .1, 4.69], [2.2, .9, 4.69], [1.0, .9, 4.69], [0, 0, -1], [30, 24, 22])], [30, 24, 22], { solid: false, pick: false, zb: -.2 });
      add('mirror', [quad([.9, 1.4, 5.13], [2.3, 1.4, 5.13], [2.3, 2.4, 5.13], [.9, 2.4, 5.13], [0, 0, -1], [170, 205, 225])], [170, 205, 225], { solid: false, pick: false, glow: .2, zb: -.2 });
      add('chandelier', [Sp(3, 2.2, 2.6, .35, .25, .35, 8), Cy(3, 2.35, 2.6, .02, .35, 4)], [210, 170, 70], { solid: false, glow: .3 });
      [[1.4, 1.3], [4.7, 1.3]].forEach(([x, w]) => (add('curtain', [Bx(x - .15, .1, .07, x + .15, 2.55, .22)], [120, 140, 170], { solid: false }), addCol(x - .15, .07, x + .15, .22)));
    }
    // ---- 餐厅 ----
    if (cid === 'shanghai') { add('rtable', [Cy(7.75, .68, 2.4, .9, .06, 16), Cy(7.75, 0, 2.4, .1, .68, 8)], wood, {}); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; put('chair', [chair()], wood, 7.75 + Math.sin(a) * 1.15, 2.4 + Math.cos(a) * 1.15, a + Math.PI, {}); } }
    else { put('dtable', [tbl(1.7, .9, .76)], wood, 7.75, 2.4, 0); [[-.5, -.8, 0], [.5, -.8, 0], [-.5, .8, Math.PI], [.5, .8, Math.PI]].forEach(([dx, dz, f]) => put('chair', [chair()], wood, 7.75 + dx, 2.4 + dz, f)); put('chair', [chair()], wood, 6.75, 2.4, -Math.PI / 2 + Math.PI); put('chair', [chair()], wood, 8.75, 2.4, Math.PI / 2 + Math.PI); }
    put('side', [Bx(-.7, 0, -.22, .7, .85, .22)], wood, 7.6, .35, 0);
    // ---- 厨房 ----
    const cab = cid === 'newyork' ? [90, 96, 104] : cid === 'paris' ? [232, 236, 240] : cid === 'tokyo' ? [244, 240, 232] : [236, 226, 206];
    add('cab', [Bx(9.7, 0, .06, 13.0, .88, .66)], cab, {}); add('top', [Bx(9.7, .88, .06, 13.0, .92, .7)], [70, 72, 78], { solid: false });
    add('ucab', [Bx(12.68, 1.5, .06, 13.15, 2.3, .4), Bx(13.2, 1.95, .06, 13.88, 2.5, .6)], cab, { solid: false }); add('hood', [Bx(9.9, 1.65, .06, 10.9, 2.1, .5)], [180, 184, 190], { solid: false });
    add('burner', [Cy(10.2, .92, .36, .13, .012), Cy(10.6, .92, .36, .13, .012)], [20, 20, 22], { solid: false });
    add('sink', [Bx(11.5, .9, .15, 12.4, .93, .6)], [190, 196, 204], { solid: false }); add('tap', [Cy(11.95, .93, .12, .02, .25, 6)], [200, 200, 204], { solid: false });
    add('fridge', [Bx(13.2, 0, .1, 13.88, 1.85, .8)], [226, 230, 234], {}); add('fridge', [Bx(13.17, 1.0, .65, 13.2, 1.5, .7)], [120, 124, 130], { solid: false });
    add('island', [Bx(10.6, 0, 2.3, 12.6, .88, 3.1)], cab, {}); add('itop', [Bx(10.5, .88, 2.2, 12.7, .93, 3.2)], [90, 80, 72], { solid: false });
    if (cid === 'tokyo') add('ricecooker', [Cy(10.85, .93, 2.6, .13, .22, 10)], [240, 240, 240], { solid: false });
    if (cid === 'newyork') [[11.0, 3.6], [11.6, 3.6], [12.2, 3.6]].forEach(([x, z]) => add('stool', [Cy(x, 0, z, .16, .65, 8, .1)], [60, 60, 64], {}));
    if (cid === 'shanghai') add('wok', [Sp(10.6, .96, .36, .16, .06, .16, 8)], [30, 30, 34], { solid: false });
    // ---- 卧室 ----
    const linen = cid === 'shanghai' ? [200, 40, 44] : cid === 'paris' ? [110, 130, 165] : cid === 'newyork' ? [130, 130, 136] : [236, 236, 230];
    if (cid === 'tokyo') { addCol(.5, 8.0, 1.9, 10); add('futon', [Bx(.5, .02, 8.0, 1.9, .16, 10)], [244, 244, 240], { solid: false, tip: H.tips.bed }); add('futon', [Bx(.5, .16, 8.9, 1.9, .2, 10)], [90, 110, 150], { solid: false }); add('pillow', [Bx(.7, .16, 9.5, 1.7, .26, 9.95)], [250, 250, 250], { solid: false });
      add('closet', [Bx(3.6, 0, 7.0, 4.08, 2.1, 9.0)], [236, 226, 200], { tip: H.tips.floor }); add('closet', [Bx(3.55, .05, 7.05, 3.6, 2.05, 8.0), Bx(3.55, .05, 8.05, 3.6, 2.05, 8.95)], [200, 170, 130], { solid: false }); }
    else bed(1.15, 9.0, 0, wood, [250, 250, 248], linen, [255, 255, 255]);
    if (cid !== 'tokyo') { put('night', [Bx(-.2, 0, -.2, .2, .5, .2)], wood, 2.1, 9.7, 0); add('wardrobe', [Bx(3.55, 0, 7.0, 4.08, 2.1, 8.8)], wood, {}); }
    bed(5.35, 9.0, 0, wood, [250, 250, 248], linen, [255, 255, 255]);
    put('night', [Bx(-.2, 0, -.2, .2, .5, .2)], wood, 6.4, 9.7, 0); add('wardrobe', [Bx(7.55, 0, 7.0, 8.08, 2.1, 8.8)], wood, {});
    // ---- 书房 ----
    put('desk', [[Bx(-.85, .7, -.35, .85, .75, .35), Bx(-.85, 0, -.35, -.8, .7, .35), Bx(.8, 0, -.35, .85, .7, .35), Bx(-.8, .05, .3, .8, .7, .35)]], wood, 9.75, 9.56, 0);
    put('chair', [chair()], dark, 9.75, 8.72, 0);
    bookshelf(11.4, 8.0, 'W', 2.0, 2.1); add('lampd', [Cy(10.4, .75, 9.75, .03, .35, 6), Sp(10.4, 1.15, 9.75, .09, .06, .09, 8)], [60, 60, 64], { solid: false, pick: false });
    // ---- 洗手间 ----
    add('tub', [Bx(13.15, 0, 7.1, 13.9, .55, 9.9)], [244, 246, 248], {}); add('water', [quad([13.25, .556, 7.2], [13.8, .556, 7.2], [13.8, .556, 9.8], [13.25, .556, 9.8], [0, 1, 0], [120, 180, 220])], [120, 180, 220], { solid: false, pick: false, zb: -.1 });
    add('toilet', [Cy(12.2, 0, 9.5, .2, .4, 10, .16), Bx(12.0, .4, 9.7, 12.4, .85, 9.94)], [248, 248, 250], {});
    add('vanity', [Bx(11.7, 0, 7.1, 12.25, .85, 8.3)], [210, 190, 160], {}); add('basin', [Cy(12.0, .85, 7.7, .2, .04, 10)], [244, 246, 248], { solid: false });
    add('mirror', [quad([11.67, 1.1, 7.2], [11.67, 1.1, 8.2], [11.67, 1.95, 8.2], [11.67, 1.95, 7.2], [1, 0, 0], [180, 215, 235])], [180, 215, 235], { solid: false, pick: false, glow: .2, zb: -.2 });
    // ---- 走廊 ----
    plant(13.3, 5.8, 1.0); add('console', [Bx(.1, 0, 5.3, .5, .8, 6.3)], wood, {});
  }

  // ---------- 窗外 ----------
  function scenery() {
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, sc = { solid: false, pick: false, zb: 800, scen: 1 };
    add('ground', [quad([-300, -.05, -300], [300, -.05, -300], [300, -.05, 300], [-300, -.05, 300], [0, 1, 0])], cid === 'paris' ? [150, 150, 140] : [112, 116, 118], { ...sc, zb: 900 });
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = 34 + rnd() * 80, x = 7 + Math.cos(a) * d, z = 5 + Math.sin(a) * d, w = 10 + rnd() * 16, h = (cid === 'paris' ? 18 : cid === 'tokyo' ? 22 : 28) + rnd() * (cid === 'newyork' ? 90 : 36); const g = 150 + rnd() * 70; add('bld', [Bx(x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2)], cid === 'paris' ? [g + 20, g + 10, g - 20] : [g, g, g + 8], sc); }
    const L = (id, g, c) => add(id, g, c, { ...sc, zb: 700, landmark: 1 });
    if (cid === 'tokyo') { L('ttw', [M3D.frustum(3, 0, -75, 22, 22, 60, 5, 5), M3D.frustum(3, 60, -75, 5, 5, 30, 1.2, 1.2), Cy(3, 90, -75, .3, 15, 4)], [220, 70, 40]); }
    if (cid === 'shanghai') { L('pearl', [Cy(4, 0, -80, 3, 90, 10), Sp(4, 70, -80, 9, 9, 9, 12), Sp(4, 105, -80, 5, 5, 5, 10), Cy(4, 110, -80, .5, 40, 4)], [200, 190, 200]); L('shtw', [M3D.frustum(-28, 0, -85, 18, 18, 110, 8, 8)], [150, 180, 200]); }
    if (cid === 'newyork') { L('esb', [Bx(-6, 0, -90, 14, 150, -70), Bx(-3, 150, -87, 11, 220, -73), Bx(0, 220, -84, 8, 280, -76), M3D.frustum(4, 280, -80, 4, 4, 40, .5, .5)], [196, 192, 184]); }
    if (cid === 'paris') { L('eif', [M3D.frustum(3, 0, -90, 50, 50, 45, 18, 18), M3D.frustum(3, 45, -90, 18, 18, 55, 6, 6), M3D.frustum(3, 100, -90, 6, 6, 60, 1, 1)], [110, 96, 82]); }
  }

  // ---------- 构建 ----------
  function build(id) {
    cid = id; H = HOMES[id]; parts = []; cols = []; IN.pianoParts = null;
    floors(); furnish(); scenery();
    const wc = H.wall, win = (a, b) => [a, b, 'win'];
    const wideN = cid === 'newyork' ? [[1.0, 5.0, 'win'], [7, 9, 'win'], [11, 12.6, 'win']] : [win(1.5, 4.5), win(7, 8.8), win(11, 12.6)];
    wall('x', 0, 0, 14, wideN, wc); wall('x', 10, 0, 14, [win(2.6, 3.6), win(6.6, 7.8), win(9.0, 10.8)], wc);
    wall('z', 0, 0, 10, [], wc); wall('z', 14, 0, 10, [win(5.4, 6.2), win(7.6, 8.6)], wc);
    wall('x', 5.2, 0, 14, [[4.6, 5.8, 'arch'], [7.2, 8.8, 'arch'], [11, 12.2, 'door']], wc);
    wall('x', 6.4, 0, 14, [[1.6, 2.6, 'door'], [5.6, 6.6, 'door'], [9.4, 10.4, 'door'], [12.5, 13.5, 'door']], wc);
    wall('z', 4.2, 6.4, 10, [], wc); wall('z', 8.2, 6.4, 10, [], wc); wall('z', 11.6, 6.4, 10, [], wc); wall('z', 9.5, 0, 5.2, [[1.5, 3.7, 'arch']], wc);
    avatar = add('avatar', [[]], [214, 70, 70], { solid: false, pick: false, ghost: 1 }); shadow = add('shadow', [[]], [0, 0, 0], { solid: false, pick: false, ghost: 1, alpha: .28 });
    if (IN.buildPlay) IN.buildPlay();
    updateSky();
    cam.pos = [4.4, 1.6, 2.3]; cam.yaw = -Math.PI / 2; cam.pitch = -0.1; { const q = freeNear(cam.pos[0], cam.pos[2]); cam.pos[0] = q[0]; cam.pos[2] = q[1]; } body.yaw = cam.yaw;
    ui();
  }

  // ---------- 昼夜 ----------
  const tzHour = () => { try { const p = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: 'numeric', hour12: false, timeZone: CITIES.find(c => c[0] === cid)[2] }).formatToParts(new Date()); return +p.find(x => x.type === 'hour').value % 24 + +p.find(x => x.type === 'minute').value / 60; } catch (e) { return 12; } };
  function updateSky() {
    const h = tzHour(); night = sky === 'night' || (sky === 'live' && (h < 6 || h >= 18.5));
    parts.forEach(p => {
      if (p.scen) p.color = p.base.map(v => night ? v * .3 : v);
      if (p.glass) { p.color = night ? [20, 30, 60] : [170, 210, 240]; p.alpha = night ? .5 : .25; }
      if (p.lamp) p.glow = night ? .5 : .12;
    });
  }


  // ---------- 跟拍视角:小人 ----------
  const OUTFIT = { tokyo: { top: [74, 118, 176], pants: [70, 74, 86], shoe: [214, 72, 66], mark: [250, 214, 90] }, shanghai: { top: [206, 62, 58], pants: [58, 76, 116], shoe: [60, 64, 76], mark: [250, 206, 90] },
    newyork: { top: [84, 92, 104], pants: [62, 88, 136], shoe: [232, 160, 50], mark: [240, 120, 60] }, paris: { top: [52, 74, 122], pants: [178, 156, 124], shoe: [120, 76, 50], mark: [230, 90, 90] } };
  const MOODS = ['auto', 'smile', 'happy', 'wow', 'sad', 'sleepy'], MICON = { auto: '🎭', smile: '🙂', happy: '😄', wow: '😮', sad: '😢', sleepy: '😪' }; let mood = 'auto';
  const HEAD = 1.42;
  // 镜头碰撞:从头部朝镜头方向发 5 条射线,碰到墙或家具就停在前面(不再穿进去)
  const camOK = p => !p.ghost && !p.scen;
  function reach(o, d, r, u, far) { let m = far; [[0, 0], [.13, .09], [-.13, .09], [.13, -.09], [-.13, -.09]].forEach(([a, b]) => { const e = M3D.norm([0, 1, 2].map(i => d[i] * far + r[i] * a + u[i] * b)), h = GL3D.ray(parts, o, e, far + .15, camOK); if (h) m = Math.min(m, h.t - .12); }); return Math.max(.05, m); }
  const orbit = (yaw, pitch) => ({ yaw, pitch, b: M3D.camBasis({ yaw, pitch }) });
  function renderCam(dt) {
    if (view === 'first' || mode !== 'walk') { avatar.visible = shadow.visible = false; return cam; }
    const o = [cam.pos[0], view === 'front' ? HEAD - .1 : HEAD - .17, cam.pos[2]], yaw = view === 'front' ? cam.yaw + Math.PI : cam.yaw, far = view === 'front' ? 1.25 : 2.4, base = Math.max(-1.25, Math.min(.9, cam.pitch - (view === 'front' ? 0 : .08)));
    const at = el => { const q = orbit(yaw, Math.max(-1.3, base - el)); return [q, reach(o, q.b.fwd.map(v => -v), q.b.right, q.b.up, far)]; };
    let bestEl = 0, bd = 0; for (const el of view === 'front' ? [0] : [0, .28, .56, .84]) { const d = at(el)[1]; if (d > bd + .12) { bd = d; bestEl = el; } if (d > 1.45) break; }   // 身后太挤时,镜头抬高从上往下看
    camS.el += (bestEl - camS.el) * Math.min(1, dt * 5); const [q, d] = at(camS.el);
    camS.d = d < camS.d ? d : camS.d + (d - camS.d) * Math.min(1, dt * 4);
    avatar.visible = shadow.visible = camS.d > .5;
    if (!avatar.visible) return { pos: o, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov, near: cam.near };
    return { pos: o.map((v, i) => v - q.b.fwd[i] * camS.d), yaw: q.yaw, pitch: q.pitch, fov: cam.fov, near: cam.near };
  }
  function updateAvatar(dt) {
    const b = body, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); b.t += dt; b.sp += ((moving ? 1 : 0) - b.sp) * Math.min(1, dt * 8); if (b.sp < .01) b.sp = 0;
    b.ph += dt * (keys.Shift ? 13 : 9) * (moving ? b.dir || 1 : .0001); b.yaw += wrap(cam.yaw + b.face - b.yaw) * Math.min(1, dt * 10);
    b.bump = Math.max(0, b.bump - dt); b.blink -= dt; if (b.blink < -.16) b.blink = 1.8 + Math.random() * 3;
    if (!avatar.visible) return;
    // 看向附近的小鸟;表情:撞到东西→惊讶,小鸟在旁边→大笑,站久了→困
    let look = [Math.sin(b.t * .5) * .35 * (1 - b.sp), 0], m = 'smile'; const p = IN.bird && IN.bird.pos;
    if (p) { const dx = p[0] - cam.pos[0], dz = p[2] - cam.pos[2], d = Math.hypot(dx, dz), a = wrap(Math.atan2(dx, dz) - b.yaw); if (d < 3 && Math.abs(a) < 1.7) { look = [Math.max(-1, Math.min(1, a / 1.1)), Math.max(-1, Math.min(1, (p[1] - 1.4) / d))]; if (d < 2.2) m = 'happy'; } }
    b.still = moving || m === 'happy' ? 0 : (b.still || 0) + dt; if (b.still > 25) m = 'sleepy'; if (b.bump > 0) m = 'wow';
    b.lk = b.lk || [0, 0]; b.lk = b.lk.map((v, i) => v + (look[i] - v) * Math.min(1, dt * 5));
    avatar.faces = AVATAR.build({ x: cam.pos[0], z: cam.pos[2], yaw: b.yaw, phase: b.ph, speed: b.sp, t: b.t, look: b.lk, mood: mood === 'auto' ? m : mood, blink: b.blink < 0 ? 1 - Math.abs(b.blink + .08) / .08 : 0, fit: OUTFIT[cid] });
    const x = cam.pos[0], z = cam.pos[2], y = cid === 'tokyo' ? .016 : .014; shadow.faces = [{ v: Array.from({ length: 18 }, (_, i) => [x + Math.cos(i / 18 * 6.2832) * .24, y, z + Math.sin(i / 18 * 6.2832) * .24]), n: [0, 1, 0], c: [x, y, z] }];
  }
  function drawLabels(rc) {
    if (GLR) ctx.clearRect(0, 0, ov.width, ov.height); if (mode !== 'walk') return;
    const W = cv.width, Hh = cv.height, f = Hh / 2 / Math.tan(rc.fov / 2), { fwd, right, up } = M3D.camBasis(rc), d = cv.width / innerWidth;
    ctx.font = (13 * d) + 'px system-ui,sans-serif'; ctx.textAlign = 'center';
    const items = [[IN.lapPos, T('lapName')], [IN.pianoPos, T('pnoName')], [IN.bird && IN.bird.pos.map((v, i) => i === 1 ? v + .45 : v), T('birdName')]];
    items.forEach(([p, s]) => { if (!p) return; const q = [p[0] - rc.pos[0], p[1] - rc.pos[1], p[2] - rc.pos[2]], z = q[0] * fwd[0] + q[1] * fwd[1] + q[2] * fwd[2]; if (z < .4 || Math.hypot(q[0], q[2]) > 9 || roomAt(p[0], p[2]) !== roomAt(cam.pos[0], cam.pos[2])) return;
      const x = W / 2 + (q[0] * right[0] + q[1] * right[1] + q[2] * right[2]) / z * f, y = Hh / 2 - (q[0] * up[0] + q[1] * up[1] + q[2] * up[2]) / z * f, tw = ctx.measureText(s).width + 12 * d;
      ctx.fillStyle = '#fffd'; ctx.fillRect(x - tw / 2, y - 18 * d, tw, 20 * d); ctx.fillStyle = '#1b2440'; ctx.fillText(s, x, y - 4 * d); });
  }
  // ---------- 平面图(点击瞬移)----------
  const mini = $('mini'), mctx = mini.getContext('2d'), MK = 20;
  function drawMini() {
    mctx.clearRect(0, 0, 280, 200); mctx.fillStyle = night ? '#141824ee' : '#f2f4f8ee'; mctx.fillRect(0, 0, 280, 200);
    const fillC = { living: '#f6e9c8', dining: '#f3dcc0', kitchen: '#dbe8f2', hall: '#e8e8e8', bed1: '#e4dcf3', bed2: '#dcecdc', study: '#f2e0e0', bath: '#d0ecf0' };
    mctx.font = '11px system-ui,sans-serif'; mctx.textAlign = 'center';
    Object.keys(R).forEach(k => { const r = R[k]; mctx.fillStyle = fillC[k]; mctx.fillRect(r[0] * MK, r[1] * MK, (r[2] - r[0]) * MK, (r[3] - r[1]) * MK); mctx.strokeStyle = '#556'; mctx.lineWidth = 1.5; mctx.strokeRect(r[0] * MK, r[1] * MK, (r[2] - r[0]) * MK, (r[3] - r[1]) * MK);
      if (k !== 'hall') { mctx.fillStyle = '#334'; mctx.fillText(P(IUI.room[k]), (r[0] + r[2]) / 2 * MK, (r[1] + r[3]) / 2 * MK - 6); } });
    mctx.font = '15px system-ui,sans-serif'; mctx.fillText('💻', 9.7 * MK, 9.4 * MK); if (IN.pianoPos) mctx.fillText('🎹', IN.pianoPos[0] * MK + 6, IN.pianoPos[2] * MK + 5); if (IN.bird) mctx.fillText('🐤', IN.bird.pos[0] * MK, IN.bird.pos[2] * MK + 5);
    const x = cam.pos[0] * MK, y = cam.pos[2] * MK, a = cam.yaw; mctx.fillStyle = '#e0392e'; mctx.strokeStyle = '#fff'; mctx.lineWidth = 2; mctx.beginPath();
    mctx.moveTo(x + Math.sin(a) * 9, y + Math.cos(a) * 9); mctx.lineTo(x + Math.sin(a + 2.5) * 6, y + Math.cos(a + 2.5) * 6); mctx.lineTo(x + Math.sin(a - 2.5) * 6, y + Math.cos(a - 2.5) * 6); mctx.closePath(); mctx.fill(); mctx.stroke();
  }
  mini.addEventListener('click', e => { if (mode !== 'walk') return; const r = mini.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 14, z = (e.clientY - r.top) / r.height * 10; teleport(x, z); });
  function freeNear(x, z) { for (let r = 0; r < 2; r += .2) for (let a = 0; a < 6.3; a += .6) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!blocked(px, pz)) return [px, pz]; } return [x, z]; }
  function teleport(x, z, look, after) { const [px, pz] = freeNear(x, z), yaw = look ? Math.atan2(look[0] - px, look[1] - pz) : cam.yaw; flyTo([px, 1.6, pz], yaw, -0.12, after, 1.0); }
  const GOTO = [['living', 4.6, 4.3, [0.4, 1.4]], ['dining', 7.7, 4.4, [7.7, 2.4]], ['kitchen', 11.6, 4.3, [11.6, 0.3]], ['bed1', 2.6, 7.2, [1.2, 9.5]], ['bed2', 6.3, 7.2, [5.4, 9.5]], ['study', 9.3, 7.7, [9.75, 9.6]], ['bath', 12.75, 7.4, [12.6, 9.8]]];
  function fillGoto() {
    const sel = $('goto'); sel.innerHTML = '<option value="">' + T('goto') + '…</option>' + GOTO.map((g, i) => `<option value="r${i}">${P(IUI.room[g[0]])}</option>`).join('') + `<option value="lap">${T('lapName').replace(/\(.*\)/, '')}</option><option value="pno">${T('pnoName').replace(/\(.*\)/, '')}</option><option value="bird">${T('birdName')}</option>`;
    sel.onchange = e => { const v = e.target.value; e.target.value = ''; e.target.blur(); if (mode !== 'walk') return; if (v[0] === 'r') { const g = GOTO[+v.slice(1)]; teleport(g[1], g[2], g[3]); }
      else if (v === 'lap') teleport(9.2, 8.5, [9.7, 9.55], () => IN.enterLaptop && IN.enterLaptop()); else if (v === 'pno') teleport(IN.pianoPos[0] + .9, IN.pianoPos[2], [IN.pianoPos[0], IN.pianoPos[2]], () => IN.enterPiano && IN.enterPiano());
      else if (v === 'bird') { const b = IN.bird.pos; teleport(b[0] - 1.4, b[2] - 1.4, [b[0], b[2]]); } };
  }

  // ---------- 绘制 ----------
  function resize() { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = innerWidth * d; cv.height = innerHeight * d; ov.width = cv.width; ov.height = cv.height; }
  addEventListener('resize', resize); resize();
  function drawSky(cam) {
    const W = cv.width, Hh = cv.height, f = Hh / 2 / Math.tan(cam.fov / 2), hy = Hh / 2 + Math.tan(cam.pitch) * f;
    const top = night ? '#050a1c' : '#5aa6ee', fog = night ? '#1a2038' : '#cfe3f4';
    const g = ctx.createLinearGradient(0, hy - Hh, 0, hy); g.addColorStop(0, top); g.addColorStop(1, fog);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
  }
  function frame(dt) {
    const rc = rcLast = renderCam(dt); updateAvatar(dt);
    if (GLR) GLR.render(parts, rc, night ? { ambient: .62, top: [.02, .04, .11], low: [.1, .125, .22] } : { ambient: .7, top: [.35, .65, .93], low: [.81, .89, .96] });
    else { drawSky(rc); M3D.render(ctx, parts, rc, { ambient: night ? 0.62 : 0.7, headlight: true }); }
    drawLabels(rc); drawMini();
  }

  // ---------- 移动 ----------
  const BR = .27;   // 人的半径(肩宽 + 手臂)
  const blocked = (x, z) => x < 0.34 || x > 13.66 || z < 0.34 || z > 9.66 || cols.some(b => x > b[0] - BR && x < b[2] + BR && z > b[1] - BR && z < b[3] + BR);
  function step(dt) {
    if (fly || mode !== 'walk') moving = false;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / (fly.dur || 1.1)); const e = fly.t < .5 ? 2 * fly.t * fly.t : 1 - Math.pow(-2 * fly.t + 2, 2) / 2;
      cam.pos = fly.a.pos.map((v, i) => v + (fly.b.pos[i] - v) * e);
      let dy = fly.b.yaw - fly.a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cam.yaw = fly.a.yaw + dy * e; cam.pitch = fly.a.pitch + (fly.b.pitch - fly.a.pitch) * e;
      if (fly.t >= 1) { const cb = fly.cb; fly = null; if (cb) cb(); }
      return;
    }
    if (mode !== 'walk') return;
    const sp = (keys.Shift ? 4.5 : 2.0) * dt; let f = 0, s = 0, t = 0;
    if (keys.w || keys.ArrowUp || keys.fwd) f++; if (keys.s || keys.ArrowDown || keys.back) f--; if (keys.a) s--; if (keys.d) s++;
    if (keys.ArrowLeft || keys.left) t--; if (keys.ArrowRight || keys.right) t++;
    cam.yaw += t * 1.5 * dt;
    moving = !!(f || s); if (moving) { body.dir = f < 0 ? -1 : 1; body.face = f < 0 ? Math.atan2(-s, 1) * .6 : Math.atan2(s, f || .35); } else body.face = 0;
    if (f || s) {
      const nx = cam.pos[0] + (Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * s) * sp, nz = cam.pos[2] + (Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * s) * sp;
      if (!blocked(nx, nz)) { cam.pos[0] = nx; cam.pos[2] = nz; } else if (!blocked(nx, cam.pos[2])) cam.pos[0] = nx; else if (!blocked(cam.pos[0], nz)) cam.pos[2] = nz; else { body.bump = .7; moving = false; }
    }
  }
  function flyTo(pos, yaw, pitch, cb, dur) { fly = { t: 0, dur, cb, a: { pos: cam.pos.slice(), yaw: cam.yaw, pitch: cam.pitch }, b: { pos, yaw, pitch } }; }

  // ---------- 提示 ----------
  let toastT = 0;
  function toast(s, ms) { const c = $('card'); c.hidden = false; c.innerHTML = '<p style="margin:0">' + s + '</p>'; clearTimeout(toastT); toastT = setTimeout(() => c.hidden = true, ms || 4200); }
  function hud() {
    $('hud').style.display = mode === 'walk' ? '' : 'none'; roomNow = roomAt(cam.pos[0], cam.pos[2]);
    const cn = CITIES.find(c => c[0] === cid)[1];
    $('hud').innerHTML = '<b>' + P(cn) + ' · ' + P(IUI.room[roomNow]) + '</b><br>' + T('help') + (IN.audioOn ? '' : '<br>' + T('sound'));
  }

  // ---------- 输入 ----------
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; cv.setPointerCapture(e.pointerId); if (IN.unlock) IN.unlock(); });
  cv.addEventListener('pointermove', e => { if (!drag || fly || mode === 'laptop') return; cam.yaw -= (e.clientX - drag.x) * 0.004; cam.pitch = Math.max(-1.3, Math.min(1.2, cam.pitch + (e.clientY - drag.y) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; });
  cv.addEventListener('pointerup', e => {
    if (drag && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) { const d = cv.width / innerWidth, p = (GLR || M3D).pick(e.clientX * d, e.clientY * d); if (p) onPick(p); }
    drag = null;
  });
  function onPick(p) { if (IN.onPick && IN.onPick(p)) return; if (p.tip) toast(P(p.tip)); }
  addEventListener('keydown', e => {
    if (IN.onKey && IN.onKey(e, true)) return;
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'v' && mode === 'walk') nextView(); keys[k] = true; if (k.startsWith('Arrow') || k === ' ') e.preventDefault();
  });
  addEventListener('keyup', e => { if (IN.onKey && IN.onKey(e, false)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = false; });
  addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));
  document.querySelectorAll('#touch button').forEach(b => { const on = e => { e.preventDefault(); keys[b.dataset.k] = true; }, off = () => { keys[b.dataset.k] = false; }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); });

  const nextView = () => { view = { third: 'front', front: 'first', first: 'third' }[view]; camS.d = .6; ui(); };
  // ---------- 界面 ----------
  function ui() {
    document.documentElement.lang = LANG; $('ttl').textContent = T('title'); $('back').textContent = T('back'); $('back').href = 'index.html#' + cid;
    document.title = T('title') + ' · ' + P(CITIES.find(c => c[0] === cid)[1]);
    document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === LANG));
    $('cities').innerHTML = CITIES.map(c => `<button data-c="${c[0]}" class="${c[0] === cid ? 'on' : ''}">${P(c[1])}</button>`).join('');
    $('cities').querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.c === 'tokyo') { location.href = 'house.html?city=tokyo'; return; } if (IN.closeAll) IN.closeAll(); build(b.dataset.c); location.hash = b.dataset.c; });
    $('skies').innerHTML = ['live', 'day', 'night'].map(k => `<button data-s="${k}" class="${k === sky ? 'on' : ''}">${T('sky' + k[0].toUpperCase() + k.slice(1))}</button>`).join('');
    $('skies').querySelectorAll('button').forEach(b => b.onclick = () => { sky = b.dataset.s; updateSky(); ui(); });
    $('vw').textContent = T({ third: 'view3', front: 'viewF', first: 'view1' }[view]); $('vw').onclick = nextView; $('md').textContent = MICON[mood] + ' ' + T('mood'); $('md').onclick = () => { mood = MOODS[(MOODS.indexOf(mood) + 1) % MOODS.length]; ui(); }; fillGoto();
    if (IN.uiPlay) IN.uiPlay();
  }
  document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { LANG = b.dataset.l; try { localStorage.setItem('ts-lang', LANG); } catch (e) {} ui(); });

  // ---------- 开始 ----------
  Object.assign(IN, { debug: { blocked, renderCam, camS, setView: v => { view = v; } }, Bx, Cy, Sp, obox, tint, rotF, quad, add, put, addCol, FACE, WH, ui, hud, updateSky });
  addEventListener('load', () => {
    build(cid);
    let last = performance.now(), acc = 0;
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      step(dt); if (IN.tick) IN.tick(dt, now / 1000); frame(dt); if (IN.after) IN.after();
      acc += dt; if (acc > 0.4) { acc = 0; hud(); updateSky(); }
      requestAnimationFrame(loop);
    }
    hud(); requestAnimationFrame(loop);
  });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (HOMES[h] && h !== cid) { if (IN.closeAll) IN.closeAll(); build(h); } });
})();
