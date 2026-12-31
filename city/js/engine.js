/**
 * city/js/engine.js — 城市漫游 3D 引擎
 * 依赖:lib/three.min.js、lib/ts3d.js、data.js(CITIES, VEHICLES)、js/models.js(CityModels)
 * 提供(全局 City):
 *   City.init(canvas, minimapCanvas)  City.load(cityId)  City.start(vehicleId, opts)  City.stop()
 *   City.setView('follow'|'first'|'god')  City.setMode('auto'|'free')  City.goTo(landmarkId)  City.setTimeX(x)
 *   City.setYear(年份,可带小数)  时间轴:景点按 data-world.js 里的 y 字段出现/建造中/消失,楼房高度和数量随年代变化
 *   City.loadGeneric({ n, ll, pop })  没有景点数据的城市:按人口生成示意街区,自由驾驶
 *   回调 City.on.zoomOut():在上帝/跟拍视角缩到最远后继续缩小 → 回到地球
 *   City.keys(按键状态)  City.paused(弹出问答时暂停)  回调:City.on.landmark(L) / City.on.hud(s) / City.on.done()
 * 交通:按当地习惯靠左(日本、英国)或靠右行驶;主干道路口有红绿灯和斑马线,自己、路上的车和行人都会红灯停、绿灯行;
 *       去岛上(如自由女神像)要在码头换乘渡轮,只有无人机能直接飞过去。回调 City.on.rule(文字, 类别) 用来提示交通规则。
 * 世界坐标:1 单位 = 1 米;x 向东,z 向南(北 = −z);由真实经纬度换算,所以景点距离与现实一致。
 * 生成步骤:① 经纬度 → 米  ② 栅格(8 米一格)记录水面/建筑,用来做碰撞  ③ 棋盘路网(120 米一格,宽水面上不修路)
 *          ④ 桥/堤/景点连接到路网 → 用 A* 自动规划巡游路线  ⑤ 实例化网格画上万栋楼  ⑥ 景点模型与三语标签
 */
const City = (function () {
  const T = THREE, M = TS3D.mat, V3 = (x, y, z) => new T.Vector3(x, y, z);
  const RES = 8, S = 120;                                 // 栅格分辨率(米)、路网间距(米)
  let R, scene, cam, cv, mm, mmCtx, city, world, player, clock = new T.Clock(), running = false, raf = 0;
  const st = { year: 2026, view: 'follow', mode: 'auto', timeX: 10, v: 0, h: 0, x: 0, z: 0, sim: 0, dist: 0, path: null, pi: 0, target: null, visited: new Set(), score: 0, lookYaw: 0, lookPitch: 0, userOrbitT: -9 };
  const keys = {}, on = { landmark: null, hud: null, done: null, announce: null, zoomOut: null, rule: null };
  let world_sky = 0x9cc9ef, scaffoldMat = null;
  let veh = null, VEH = null, orbit, paused = false, hudT = 0, labels = [], npc = null, peds = null, traffic = null, boat = null, walkT = 0;

  /* ================= ① 坐标换算 ================= */
  function proj(c) { const k = Math.cos(c.ll0[0] * Math.PI / 180); return ll => [(ll[1] - c.ll0[1]) * 111320 * k, -(ll[0] - c.ll0[0]) * 110574]; }

  /* ================= 初始化 ================= */
  function init(canvas, minimap) {
    cv = canvas; mm = minimap; mmCtx = mm.getContext('2d');
    R = TS3D.renderer(canvas, { logDepth: true });   // 对数深度:远处的路面和地面不会互相闪烁
    cam = new T.PerspectiveCamera(60, 1, 0.3, 14000);
    orbit = TS3D.Orbit(canvas, { dist: 45, pitch: 0.45, min: 6, max: 2500, minPitch: 0.05, maxPitch: 1.5, pan: false });
    orbit.onUser = () => { st.userOrbitT = clock.elapsedTime; };
    orbit.onLimit = d => { if (d < 0 && on.zoomOut) on.zoomOut(); };
    // 第一人称:拖动转头
    let fp = null;
    canvas.addEventListener('pointerdown', e => { if (st.view === 'first') fp = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointermove', e => { if (fp && st.view === 'first') { st.lookYaw -= (e.clientX - fp.x) * 0.005; st.lookPitch = Math.max(-0.8, Math.min(0.8, st.lookPitch - (e.clientY - fp.y) * 0.004)); fp = { x: e.clientX, y: e.clientY }; } });
    addEventListener('pointerup', () => { fp = null; });
    mm.addEventListener('click', e => {                   // 点小地图上的景点 → 前往
      if (!world) return; const r = mm.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * mm.width, my = (e.clientY - r.top) / r.height * mm.height;
      let best = null, bd = 18; world.L.forEach(L => { if (!exists(L)) return; const p = mmPt(L.x, L.z), d = Math.hypot(p[0] - mx, p[1] - my); if (d < bd) { bd = d; best = L; } });
      if (best) goTo(best.id);
    });
  }

  /* ================= ② 栅格 ================= */
  function Grid(b) {
    const nx = Math.ceil((b.x1 - b.x0) / RES), nz = Math.ceil((b.z1 - b.z0) / RES);
    return { nx, nz, b, water: new Uint8Array(nx * nz), wide: new Uint8Array(nx * nz), blk: new Uint8Array(nx * nz), road: new Uint8Array(nx * nz), ferry: new Uint8Array(nx * nz) };
  }
  const gi = (G, x, z) => { const i = Math.floor((x - G.b.x0) / RES), j = Math.floor((z - G.b.z0) / RES); return (i < 0 || j < 0 || i >= G.nx || j >= G.nz) ? -1 : j * G.nx + i; };
  function fillPoly(G, poly, arr, val) {                 // 扫描线填充多边形
    let zmin = Infinity, zmax = -Infinity; poly.forEach(p => { zmin = Math.min(zmin, p[1]); zmax = Math.max(zmax, p[1]); });
    for (let j = Math.max(0, Math.floor((zmin - G.b.z0) / RES)); j <= Math.min(G.nz - 1, Math.ceil((zmax - G.b.z0) / RES)); j++) {
      const z = G.b.z0 + (j + 0.5) * RES, xs = [];
      for (let k = 0; k < poly.length; k++) { const a = poly[k], c = poly[(k + 1) % poly.length]; if ((a[1] <= z) !== (c[1] <= z)) xs.push(a[0] + (z - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.floor((xs[k] - G.b.x0) / RES)); i <= Math.min(G.nx - 1, Math.floor((xs[k + 1] - G.b.x0) / RES)); i++) arr[j * G.nx + i] = val;
    }
  }
  function fillSeg(G, a, c, w, arr, val, cond) {          // 胶囊形(线段 + 宽度)
    const x0 = Math.min(a[0], c[0]) - w, x1 = Math.max(a[0], c[0]) + w, z0 = Math.min(a[1], c[1]) - w, z1 = Math.max(a[1], c[1]) + w;
    const dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1;
    for (let z = z0; z <= z1; z += RES) for (let x = x0; x <= x1; x += RES) {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
      if (d <= w / 2) { const i = gi(G, x, z); if (i >= 0 && (!cond || cond(i))) arr[i] = val; }
    }
  }
  const isWater = (x, z) => { const i = gi(world.G, x, z); return i >= 0 && world.G.water[i] === 1; };
  const isFerry = (x, z) => { const i = gi(world.G, x, z); return i >= 0 && world.G.ferry[i] === 1; };
  const isWide = (x, z) => { const i = gi(world.G, x, z); return i >= 0 && world.G.wide[i] === 1; };
  function walkable(x, z) {
    const G = world.G, i = gi(G, x, z); if (i < 0) return false;
    if (G.road[i]) return true; if (G.water[i] || G.blk[i]) return false; return true;
  }

  /* ================= 生成城市 ================= */
  function load(id) {
    if (world) dispose();
    city = typeof id === 'object' ? id : CITIES.find(c => c.id === id) || CITIES[0];
    const P = proj(city);
    scene = new T.Scene();
    const sky = { tokyo: 0x9cc9ef, kyoto: 0xa9cfe8, chengdu: 0xb8c8d6, hangzhou: 0xa8d0e6, shanghai: 0xaccbe2, datong: 0xb9cfe4, dalian: 0x9ccbef, amsterdam: 0xaec6dc, london: 0xb4c2d0, cambridge: 0xb4c8dc, paris: 0xa9c8e6, newyork: 0x9cc4ea }[city.style] || 0x9cc9ef;
    scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, 400, 5200); world_sky = sky;
    scene.add(new T.HemisphereLight(0xffffff, 0x6b7a5a, 1.1));
    const sun = new T.DirectionalLight(0xfff1dd, 1.6); sun.position.set(-1200, 2000, 900); scene.add(sun);

    // 景点坐标
    const L = city.landmarks.map(l => { const p = P(l.ll), s = l.stop ? P(l.stop) : p; return Object.assign({}, l, { x: p[0], z: p[1], sx: s[0], sz: s[1], eras: eras(l.y) }); });
    const pts = L.map(l => [l.x, l.z]);
    if (!pts.length) { const R0 = city.radius || 2600; pts.push([-R0, -R0], [R0, R0]); }
    (city.bridges || []).forEach(bb => { if (!bb.pts && bb.at) bb.pts = autoBridge(city, bb); bb.pts.forEach(q => pts.push(P(q))); });
    let b = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
    pts.forEach(p => { b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.z0 = Math.min(b.z0, p[1]); b.z1 = Math.max(b.z1, p[1]); });
    const pad = 900; b = { x0: Math.floor((b.x0 - pad) / S) * S, x1: Math.ceil((b.x1 + pad) / S) * S, z0: Math.floor((b.z0 - pad) / S) * S, z1: Math.ceil((b.z1 + pad) / S) * S };
    const G = Grid(b);
    world = { P, L, G, b, groups: [], left: city.drive === 'left' || ['tokyo', 'kyoto', 'london', 'cambridge'].includes(city.id) };

    // —— 水面 ——
    const waterMat = M(0x3f86b5, { phong: true, shininess: 80 }), wg = new T.Group(); scene.add(wg);
    city.water.forEach(w => {
      if (w.t === 'lake') {
        const poly = w.poly.map(P); fillPoly(G, poly, G.water, 1); fillPoly(G, poly, G.wide, 1);
        const sh = new T.Shape(poly.map(p => new T.Vector2(p[0], -p[1]))), m = new T.Mesh(new T.ShapeGeometry(sh), waterMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.2; wg.add(m);
        w._c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]);
      } else if (w.t === 'river') {
        const p = w.pts.map(P); for (let k = 0; k + 1 < p.length; k++) { fillSeg(G, p[k], p[k + 1], w.w, G.water, 1); if (w.w >= 300) fillSeg(G, p[k], p[k + 1], w.w, G.wide, 1); }
        wg.add(ribbon(p, w.w, 0.2, waterMat)); w._c = p[Math.floor(p.length / 2)];
      } else if (w.t === 'moat') {
        const c = P(w.ring), seg = 64, p = []; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; p.push([c[0] + Math.cos(a) * w.rx, c[1] + Math.sin(a) * w.rz]); }
        for (let k = 0; k < seg; k++) fillSeg(G, p[k], p[k + 1], w.w, G.water, 1);
        wg.add(ribbon(p, w.w, 0.2, waterMat)); w._c = p[Math.floor(seg * 0.6)];
      }
    });
    (city.islands || []).forEach(isl => { const poly = isl.map(P); fillPoly(G, poly, G.water, 0); fillPoly(G, poly, G.wide, 0);
      const sh = new T.Shape(poly.map(p => new T.Vector2(p[0], -p[1]))), m = new T.Mesh(new T.ShapeGeometry(sh), M({ tokyo: 0xb9b8ae, paris: 0xc4bfb2 }[city.style] || 0x9fae88)); m.rotation.x = -Math.PI / 2; m.position.y = 0.3; wg.add(m); });

    // —— 地面 ——
    const gc = { tokyo: 0xb9b8ae, kyoto: 0xc4bba6, chengdu: 0xbdb7a8, hangzhou: 0xb7bba5, shanghai: 0xb8b8b2, datong: 0xc2b9a4, dalian: 0xbab8b0, amsterdam: 0xb3b0a6, london: 0xb4b2aa, cambridge: 0xb5b8a4, paris: 0xc4bfb2, newyork: 0xb0b0ac }[city.style] || 0xb9b8ae;
    const gnd = new T.Mesh(new T.PlaneGeometry(40000, 40000), M(0x7e9a62)); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -1; scene.add(gnd);
    const city0 = new T.Mesh(new T.PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0), M(gc)); city0.rotation.x = -Math.PI / 2; city0.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2); scene.add(city0);

    // —— 景点模型先做出来,量出占地(实心建筑不让路穿过) ——
    const OPEN = /^(park|square|crossing|beach|willows|bamboo|toriis|oldstreet|shops|market|roundsq|citywall|port|canalrow|pandabase|santan)$|bridge/;
    L.forEach(l => {
      if (/bridge/.test(l.t) && l.o && l.o.along) { const a = P(l.o.along); l.rot = Math.atan2(a[0] - l.x, a[1] - l.z); }
      const r = CityModels.landmark(l); l.h = r.h; l.mesh = r.g; r.g.position.set(l.x, 0, l.z); if (l.rot != null) r.g.rotation.y = l.rot; r.g.updateMatrixWorld(true);
      if (r.g.userData.people) l.people = r.g.userData.people;
      l.parts = r.g.userData.yearParts || null; l.spin = r.g.userData.spin || null; l.state = 'done';
      if (OPEN.test(l.t)) return;
      const bb = new T.Box3(), tb = new T.Box3();
      r.g.traverse(o => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (tb.max.y > 1.5 && tb.max.x - tb.min.x < 900 && tb.max.z - tb.min.z < 900) bb.union(tb); } });
      if (!bb.isEmpty()) l.solid = [bb.min.x - 3, bb.min.z - 3, bb.max.x + 3, bb.max.z + 3];
    });
    const SOLID = L.filter(l => l.solid);
    const inSolid = (x, z) => SOLID.some(l => x > l.solid[0] && x < l.solid[2] && z > l.solid[1] && z < l.solid[3]);
    const segSolid = (a, c) => { const n = Math.max(2, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 4)); for (let k = 0; k <= n; k++) if (inSolid(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n)) return true; return false; };
    // 停靠点在建筑里面 → 挪到建筑外面最近的地方
    SOLID.forEach(l => {
      if (!inSolid(l.sx, l.sz)) return; const b2 = l.solid, cands = [[b2[0] - 6, l.sz], [b2[2] + 6, l.sz], [l.sx, b2[1] - 6], [l.sx, b2[3] + 6]].filter(p => !inSolid(p[0], p[1]));
      cands.sort((p, q) => Math.hypot(p[0] - l.sx, p[1] - l.sz) - Math.hypot(q[0] - l.sx, q[1] - l.sz)); if (cands[0]) { l.sx = cands[0][0]; l.sz = cands[0][1]; }
    });
    world.inSolid = inSolid;

    // —— ③ 路网 ——
    const nx = (b.x1 - b.x0) / S, nz = (b.z1 - b.z0) / S, node = (i, j) => j * (nx + 1) + i;
    const N = [], adj = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { N.push([b.x0 + i * S, b.z0 + j * S]); adj.push([]); }
    const segs = [];
    const link = (a, c, w, kind) => { const d = Math.hypot(N[a][0] - N[c][0], N[a][1] - N[c][1]); adj[a].push([c, d]); adj[c].push([a, d]); segs.push({ a: N[a], b: N[c], w, kind }); };
    const crossesWide = (a, c) => { for (let k = 0; k <= 6; k++) { const t = k / 6; if (isWide(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)) return true; } return false; };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const inPark = (a, c) => L.some(l => l.o && l.o.long && footD(l, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2) < -30) || segSolid(a, c);
      if (i < nx && !crossesWide(N[node(i, j)], N[node(i + 1, j)]) && !inPark(N[node(i, j)], N[node(i + 1, j)])) link(node(i, j), node(i + 1, j), j % 4 === 0 ? 26 : 13, j % 4 === 0 ? 'main' : 'st');
      if (j < nz && !crossesWide(N[node(i, j)], N[node(i, j + 1)]) && !inPark(N[node(i, j)], N[node(i, j + 1)])) link(node(i, j), node(i, j + 1), i % 4 === 0 ? 26 : 13, i % 4 === 0 ? 'main' : 'st');
    }
    function nearestNode(x, z, filter) { let best = -1, bd = Infinity; for (let k = 0; k < N.length; k++) { const d = (N[k][0] - x) ** 2 + (N[k][1] - z) ** 2; if (d >= bd || !adj[k].length) continue; if (filter && !filter(k)) continue; bd = d; best = k; } return best; }
    function addNode(x, z) { N.push([x, z]); adj.push([]); return N.length - 1; }
    // —— ④ 桥、堤 ——
    const bridgeList = (city.bridges || []).map(bb => ({ w: bb.w, pts: bb.pts.map(P), n: bb.n, willow: bb.willow, suspension: bb.suspension, ferry: bb.ferry }));
    L.filter(l => /bridge/.test(l.t) && l.o && l.o.along).forEach(l => {
      const a = P(l.o.along), dx = a[0] - l.x, dz = a[1] - l.z, d = Math.hypot(dx, dz), h = l.o.len / 2 + 25;
      bridgeList.push({ w: 10, pts: [[l.x - dx / d * h, l.z - dz / d * h], [l.x + dx / d * h, l.z + dz / d * h]], lm: true });
    });
    const bridgeG = new T.Group(); scene.add(bridgeG);
    bridgeList.forEach(bb => {
      let prev = -1, first = -1;
      for (let k = 0; k + 1 < bb.pts.length; k++) {
        const a = bb.pts[k], c = bb.pts[k + 1], n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 40));
        for (let s = (k ? 1 : 0); s <= n; s++) {
          const id = addNode(a[0] + (c[0] - a[0]) * s / n, a[1] + (c[1] - a[1]) * s / n);
          if (prev >= 0) { const d = Math.hypot(N[id][0] - N[prev][0], N[id][1] - N[prev][1]); adj[id].push([prev, d]); adj[prev].push([id, d]); }
          else first = id; prev = id;
        }
      }
      bb.nodes = [first, prev];
      for (let k = 0; k + 1 < bb.pts.length; k++) { fillSeg(G, bb.pts[k], bb.pts[k + 1], bb.w, G.road, 1); if (bb.ferry) fillSeg(G, bb.pts[k], bb.pts[k + 1], bb.w + 10, G.ferry, 1); }
      if (!bb.lm) bridgeG.add(bb.ferry ? ribbon(bb.pts, 1.2, 0.35, M(0xffffff, { opacity: 0.55 })) : ribbon(bb.pts, bb.w, bb.suspension ? 0.9 : 0.6, M(bb.willow ? 0x9a9a6a : 0x8c8c8c)));
      if (bb.willow) bridgeG.add(ribbon(bb.pts, bb.w * 0.35, 0.7, M(0xc9bfa6)));
      if (bb.suspension) { const m = bb.pts[1]; for (const o of [-0.25, 0.25]) { const t = bb.pts[0], q = bb.pts[2], x = m[0] + (o < 0 ? t[0] - m[0] : q[0] - m[0]) * 0.5, z = m[1] + (o < 0 ? t[1] - m[1] : q[1] - m[1]) * 0.5; const tw = CityModels.box(10, 120, 6, 0xeeeeee, x, 0, z); bridgeG.add(tw); } }
      // 两端接到最近的路口(避开刚加的桥节点)
      [first, prev].forEach(id => {
        const k = nearestNode(N[id][0], N[id][1], q => q < (nx + 1) * (nz + 1) && !isWide(N[q][0], N[q][1]) && !crossesWide(N[q], N[id]) && !segSolid(N[q], N[id]));
        if (k >= 0) { const d = Math.hypot(N[k][0] - N[id][0], N[k][1] - N[id][1]); adj[k].push([id, d]); adj[id].push([k, d]); segs.push({ a: N[k], b: N[id], w: 10, kind: 'path' }); }
      });
    });
    // 景点停靠点接入路网
    L.forEach(l => {
      const id = addNode(l.sx, l.sz); let k = nearestNode(l.sx, l.sz, q => q !== id && !crossesWide(N[q], [l.sx, l.sz]) && !segSolid(N[q], [l.sx, l.sz]));
      if (k < 0) k = nearestNode(l.sx, l.sz, q => q !== id && !crossesWide(N[q], [l.sx, l.sz]));
      if (k >= 0) { const d = Math.hypot(N[k][0] - l.sx, N[k][1] - l.sz); adj[k].push([id, d]); adj[id].push([k, d]); segs.push({ a: N[k], b: N[id], w: 9, kind: 'path' }); }
      l.node = id;
    });
    world.N = N; world.adj = adj; world.segs = segs; world.bridges = bridgeList;
    segs.forEach(s => fillSeg(G, s.a, s.b, s.w, G.road, 1, i => !G.wide[i] || s.kind === 'path'));
    // 路面网格(实例化平面)
    const roadMesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0xffffff }), segs.length), m4 = new T.Matrix4(), q = new T.Quaternion();
    segs.forEach((s, k) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], len = Math.hypot(dx, dz); q.setFromAxisAngle(V3(0, 1, 0), Math.atan2(dx, dz)); m4.compose(V3((s.a[0] + s.b[0]) / 2, isWater((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2) ? 0.7 : 0.1 + (s.kind === 'main' ? 0.02 : 0), (s.a[1] + s.b[1]) / 2), q, V3(s.w, 1, len + s.w * 0.5)); roadMesh.setMatrixAt(k, m4); roadMesh.setColorAt(k, new T.Color(s.kind === 'path' ? 0xa8a090 : s.kind === 'main' ? 0x4a4d52 : 0x606368)); });
    scene.add(roadMesh); world.roadMesh = roadMesh;
    // 主干道中心线
    const lines = segs.filter(s => s.kind === 'main'), lm = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M(0xf2f2e8), lines.length);
    lines.forEach((s, k) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1]; q.setFromAxisAngle(V3(0, 1, 0), Math.atan2(dx, dz)); m4.compose(V3((s.a[0] + s.b[0]) / 2, 0.16, (s.a[1] + s.b[1]) / 2), q, V3(0.4, 1, Math.hypot(dx, dz) * 0.92)); lm.setMatrixAt(k, m4); });
    scene.add(lm); world.lineMesh = lm;

    // —— ⑤ 建筑 ——
    buildBlocks(L, nx, nz);
    // —— ⑥ 景点 ——
    L.forEach(l => { scene.add(l.mesh); if (l.solid) fillPoly(G, [[l.solid[0], l.solid[1]], [l.solid[2], l.solid[1]], [l.solid[2], l.solid[3]], [l.solid[0], l.solid[3]]], G.blk, 1); });
    // 实心景点范围内的路面格子去掉,自由驾驶也开不进去(连接小路除外)
    segs.forEach(sg => { if (sg.kind === 'path') fillSeg(G, sg.a, sg.b, sg.w, G.road, 1); });
    scenery();
    world.labelState = '';
    applyYear(true);
    npcCars(); buildTraffic(); pedestrians();
    boat = CityModels.boat(); boat.visible = false; scene.add(boat);
    prerenderMap();
    return world;
  }

  /** 沿折线生成带状网格(河流、桥) */
  function ribbon(p, w, y, mat) {
    const pos = [], idx = [];
    for (let k = 0; k < p.length; k++) {
      const a = p[Math.max(0, k - 1)], c = p[Math.min(p.length - 1, k + 1)], dx = c[0] - a[0], dz = c[1] - a[1], d = Math.hypot(dx, dz) || 1, nx = -dz / d * w / 2, nz = dx / d * w / 2;
      pos.push(p[k][0] + nx, y, p[k][1] + nz, p[k][0] - nx, y, p[k][1] - nz);
      if (k) { const o = (k - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.material.side = T.DoubleSide; return m;
  }

  /** 景点占地:到占地边缘的距离(负数 = 在里面)。长方形公园(中央公园)按矩形算 */
  function footD(l, x, z) {
    if (l.o && l.o.long) return Math.max(Math.abs(x - l.x) - 400, Math.abs(z - l.z) - 750);
    return Math.hypot(l.x - x, l.z - z) - (l.r || 100);
  }
  function segD(sg, x, z) { const dx = sg.b[0] - sg.a[0], dz = sg.b[1] - sg.a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - sg.a[0]) * dx + (z - sg.a[1]) * dz) / L2)); return Math.hypot(x - sg.a[0] - t * dx, z - sg.a[1] - t * dz); }
  /** 街区里的楼:每个街区切成若干块地,高度由城市风格和"中心区"决定 */
  function buildBlocks(L, nx, nz) {
    const G = world.G, b = world.b, rnd = TS3D.rng(city.id.length * 977 + 13), style = city.style, P = world.P;
    const hubs = (city.hubs || []).map(h => { const p = P(h); return [p[0], p[1], h[2]]; });
    const box = [], roofs = [], parks = [], trees = [], pathSegs = world.segs.filter(sg => sg.kind === 'path');
    const pal = { tokyo: [0xd9d6cf, 0xbfc4c9, 0xa9b1b8, 0xe6e1d6, 0x8e979f, 0xc9c1b4], kyoto: [0x6b5444, 0x7a6352, 0xd8d0c0, 0x5d4a3c, 0xc8bca8], chengdu: [0xd8d2c8, 0xb9bfc4, 0xc9b9a6, 0x9fa9b2, 0xe0dbd2], hangzhou: [0xf1efe8, 0xdcdad3, 0xc8ccd0, 0xe6e2d6, 0xa9b4bc],
      shanghai: [0xe2ddd2, 0xc4ccd4, 0xb48a74, 0xa3b0bc, 0xd8d2c4, 0x9aa8b6], datong: [0x9a948a, 0xb8b0a2, 0xc8c0b0, 0xa8a49c, 0xd0ccc0], dalian: [0xe0dcd4, 0xc8ccd0, 0xb0bcc8, 0xd8d0c4, 0xa0aab4], amsterdam: [0x6a3a2a, 0x8a4a34, 0x4a3028, 0x9a6a50, 0xd8d0c0, 0x5a4a40], london: [0xd8ccb4, 0x9a5a44, 0xc8c0b0, 0xb0b4b8, 0xe0d8c8, 0x8a8f96],
      cambridge: [0xd8c9a6, 0xc8b894, 0xa86a4a, 0xe0d4b8], paris: [0xe6dcc6, 0xdcd2bc, 0xd0c6b0, 0xece4d2], newyork: [0xc8beac, 0xa8a49c, 0x8a8f96, 0xd8d0c0, 0x9a5a44, 0x6e7781], generic: [0xd0ccc4, 0xbfc4c9, 0xa9b1b8, 0xe0dcd2, 0x9aa0a6] }[style] || [0xd0ccc4, 0xbfc4c9, 0xa9b1b8, 0xe0dcd2];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x0 = b.x0 + i * S, z0 = b.z0 + j * S, cx = x0 + S / 2, cz = z0 + S / 2;
      const rw0 = (i % 4 === 0 ? 26 : 13) / 2 + 4, rw1 = ((i + 1) % 4 === 0 ? 26 : 13) / 2 + 4, rz0 = (j % 4 === 0 ? 26 : 13) / 2 + 4, rz1 = ((j + 1) % 4 === 0 ? 26 : 13) / 2 + 4;
      if (isWater(cx, cz)) continue;
      if (L.some(l => footD(l, cx, cz) < 40 || Math.hypot(l.sx - cx, l.sz - cz) < 70)) continue;
      if (L.some(l => l.t === 'citywall' && ((Math.abs(Math.abs(cx - l.x) - l.o.w / 2) < 75 && Math.abs(cz - l.z) < l.o.d / 2 + 75) || (Math.abs(Math.abs(cz - l.z) - l.o.d / 2) < 75 && Math.abs(cx - l.x) < l.o.w / 2 + 75)))) continue;
      if (world.bridges.some(bb => bb.pts.some(p => Math.hypot(p[0] - cx, p[1] - cz) < 90))) continue;
      if (city.thin && cx > city.thin.x && !L.some(l => Math.hypot(l.x - cx, l.z - cz) < city.thin.near) && rnd() > city.thin.keep) continue;   // 市区到远处景点之间:楼少一些,手机不卡
      let hub = 0; hubs.forEach(h => { hub = Math.max(hub, h[2] * Math.exp(-Math.hypot(h[0] - cx, h[1] - cz) / 700)); });
      const distC = Math.hypot(cx, cz), edge = Math.min(1, distC / 7000);
      if (rnd() < 0.07 + edge * 0.1) { parks.push([cx, cz]); for (let k = 0; k < 6; k++) trees.push([x0 + rw0 + rnd() * (S - rw0 - rw1), z0 + rz0 + rnd() * (S - rz0 - rz1), 0.8 + rnd() * 0.5]); continue; }
      const div = style === 'kyoto' || style === 'amsterdam' || style === 'cambridge' ? 3 : (hub > 0.4 ? 1 : 2) + (rnd() < 0.3 ? 1 : 0);
      const W = S - rw0 - rw1, D = S - rz0 - rz1;
      for (let a = 0; a < div; a++) for (let c = 0; c < div; c++) {
        if (rnd() < 0.08 + edge * 0.15) continue;
        const lw = W / div, ld = D / div, bx = x0 + rw0 + lw * (a + 0.5), bz = z0 + rz0 + ld * (c + 0.5);
        let near = 1e9; L.forEach(l => { near = Math.min(near, footD(l, bx, bz) - Math.max(lw, ld) * 0.7); });
        if (pathSegs.some(sg => segD(sg, bx, bz) < Math.max(lw, ld) * 0.72 + 6)) continue;   // 景点连接小路不能穿过楼
        if (near < 12) continue;
        if (isWater(bx - lw / 2, bz - ld / 2) || isWater(bx + lw / 2, bz + ld / 2) || isWater(bx + lw / 2, bz - ld / 2) || isWater(bx - lw / 2, bz + ld / 2)) continue;
        let h;
        if (style === 'tokyo') h = 10 + rnd() * 25 + hub * (40 + rnd() * 170) * (rnd() < 0.7 ? 1 : 0.3);
        else if (style === 'kyoto') h = 5 + rnd() * 6 + (hub > 0.2 ? rnd() * 20 : 0);
        else if (style === 'chengdu') h = 12 + rnd() * 40 + hub * (rnd() * 180) + (rnd() < 0.15 ? 60 + rnd() * 60 : 0);
        else if (style === 'hangzhou') { const lakeD = isWide(bx - 600, bz) || isWide(bx + 600, bz) || isWide(bx, bz - 600) || isWide(bx, bz + 600); h = lakeD ? 6 + rnd() * 10 : 12 + rnd() * 40 + hub * (rnd() * 200); }
        else if (style === 'shanghai') h = 12 + rnd() * 34 + hub * rnd() * 210 + (rnd() < 0.12 ? 45 + rnd() * 60 : 0);
        else if (style === 'datong') h = 6 + rnd() * 12 + hub * rnd() * 90;
        else if (style === 'dalian') h = 15 + rnd() * 45 + hub * rnd() * 200;
        else if (style === 'amsterdam') h = 10 + rnd() * 9 + hub * rnd() * 60;
        else if (style === 'london') h = 14 + rnd() * 18 + hub * (rnd() < 0.5 ? rnd() * 200 : 0);
        else if (style === 'cambridge') h = 7 + rnd() * 8;
        else if (style === 'paris') h = 17 + rnd() * 7 + hub * rnd() * 150;
        else if (style === 'newyork') h = 20 + rnd() * 50 + hub * rnd() * 280;
        else h = 10 + rnd() * 30 + hub * (rnd() * 140);
        h *= (1 - edge * 0.5); h = Math.min(h, 22 + near * 0.45);   // 景点旁边的楼压低,别挡住景点
        const fw = lw - 5 - rnd() * 4, fd = ld - 5 - rnd() * 4;
        box.push([bx, bz, fw, h, fd, pal[Math.floor(rnd() * pal.length)], rnd(), rnd()]);
        if (h < 14 && (style !== 'tokyo' || rnd() < 0.15) && style !== 'newyork') roofs.push([bx, bz, fw, h, fd, box.length - 1]);
        fillPoly(G, [[bx - fw / 2, bz - fd / 2], [bx + fw / 2, bz - fd / 2], [bx + fw / 2, bz + fd / 2], [bx - fw / 2, bz + fd / 2]], G.blk, 1);
      }
    }
    // 实例化:楼体(带窗户的着色器)
    const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const mat = new T.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp4 = modelMatrix * instanceMatrix * vec4(position,1.0); vWp = wp4.xyz; vUp = abs(normal.y);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying float vUp;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vUp < 0.5 && vWp.y > 2.0) { float wy = step(0.42, fract(vWp.y / 3.6)); float wx = step(0.35, fract((vWp.x + vWp.z) / 3.4)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22,0.3,0.38), wy * wx * 0.75); } else if (vUp > 0.5) { diffuseColor.rgb *= 0.82; }');
    };
    const im = new T.InstancedMesh(geo, mat, box.length), m4 = new T.Matrix4(), q = new T.Quaternion(), col = new T.Color();
    box.forEach((bb, k) => { m4.compose(V3(bb[0], 0, bb[1]), q, V3(bb[2], bb[3], bb[4])); im.setMatrixAt(k, m4); im.setColorAt(k, col.setHex(bb[5])); });
    scene.add(im); world.buildings = box.length; world.box = box; world.im = im;
    if (roofs.length) {
      const rg = CityModels.roof(2, 1, 2, 0x3b3f46, 0).geometry, rm = new T.InstancedMesh(rg, M(style === 'kyoto' ? 0x3a3d42 : 0x55595e, { flat: true }), roofs.length);
      roofs.forEach((r, k) => { m4.compose(V3(r[0], r[3], r[1]), q, V3(r[2] * 0.55, Math.min(3.5, r[2] * 0.22), r[4] * 0.55)); rm.setMatrixAt(k, m4); });
      scene.add(rm); world.roofs = roofs; world.rm = rm;
    }
    if (parks.length) {
      const pm = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M(0x6aa84f), parks.length);
      parks.forEach((p, k) => { m4.compose(V3(p[0], 0.06, p[1]), q, V3(S - 30, 1, S - 30)); pm.setMatrixAt(k, m4); });
      scene.add(pm); scene.add(CityModels.forest(trees, 'round', [0x4f8a3a, 0x5c9a44, 0x6aa84f]));
    }
  }

  /** 远山、富士山、天空 */
  function scenery() {
    const b = world.b, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, rx = (b.x1 - b.x0) / 2 + 1500, rz = (b.z1 - b.z0) / 2 + 1500, rnd = TS3D.rng(5);
    const open = { kyoto: [Math.PI * 0.25, Math.PI * 0.75], hangzhou: [-Math.PI * 0.6, Math.PI * 0.2], datong: [Math.PI * 0.3, Math.PI * 0.9], dalian: [-Math.PI * 0.2, Math.PI * 0.9] }[city.style] || [-7, 7];
    const geo = new T.ConeGeometry(1, 1, 7), mat = new T.MeshLambertMaterial({ color: 0x5f7f5a, flatShading: true });
    const list = [];
    for (let k = 0; k < 70; k++) {
      const a = k / 70 * Math.PI * 2; if (a - Math.PI > open[0] && a - Math.PI < open[1]) continue;
      if (city.style === 'shanghai') continue;   // 上海是平原,看不到山
      if (!['kyoto', 'hangzhou', 'datong', 'dalian'].includes(city.style)) { if (rnd() < (['tokyo', 'chengdu'].includes(city.style) ? 0.7 : 0.92)) continue; }
      list.push([cx + Math.cos(a) * rx * (1 + rnd() * 0.25), cz + Math.sin(a) * rz * (1 + rnd() * 0.25), 200 + rnd() * 450, 900 + rnd() * 900]);
    }
    const im = new T.InstancedMesh(geo, mat, list.length), m4 = new T.Matrix4(), q = new T.Quaternion();
    list.forEach((p, k) => { m4.compose(V3(p[0], p[2] / 2 - 20, p[1]), q, V3(p[3], p[2], p[3])); im.setMatrixAt(k, m4); });
    scene.add(im);
    if (city.fuji) {      // 真实方位:东京站西南西约 100 公里;按比例缩小放到 12 公里处
      const p = world.P([35.3606, 138.7274]), d = Math.hypot(p[0], p[1]), k = 12000 / d, h = 3776 * k;
      const f = new T.Group(); f.add(new T.Mesh(new T.ConeGeometry(h * 2.6, h, 48, 1, true), new T.MeshBasicMaterial({ color: 0x6d7f9a, fog: false })));
      const cap = new T.Mesh(new T.ConeGeometry(h * 2.6 * 0.3, h * 0.3, 48), new T.MeshBasicMaterial({ color: 0xf4f7fb, fog: false })); cap.position.y = h * 0.35; f.add(cap);
      f.position.set(p[0] * k, h / 2 - 10, p[1] * k); scene.add(f);
      world.fuji = [p[0] * k, h + 60, p[1] * k];
    }
  }

  /* ================= 交通:红绿灯、斑马线、车辆、行人 ================= */
  // 主干道相交的路口有红绿灯。南北向(沿 z)和东西向(沿 x)轮流放行:绿 12 秒、黄 3 秒
  const CYCLE = 30;
  function lightOf(axis) {       // axis 'ns' | 'ew' → 'g' | 'y' | 'r'
    const t = (clock.elapsedTime + 4) % CYCLE;
    if (axis === 'ns') return t < 12 ? 'g' : t < 15 ? 'y' : 'r';
    return t < 15 ? 'r' : t < 27 ? 'g' : t < 30 ? 'y' : 'r';
  }
  const nodeKey = (x, z) => Math.round(x) + ',' + Math.round(z);
  const axisOf = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? 'ew' : 'ns';
  const TLS = 1.45;   // 红绿灯放大一些,走路和开车时都看得清
  function buildTraffic() {
    const b = world.b, nx = (b.x1 - b.x0) / S, nz = (b.z1 - b.z0) / S, list = [], set = new Map();
    for (let j = 4; j < nz; j += 4) for (let i = 4; i < nx; i += 4) {
      const x = b.x0 + i * S, z = b.z0 + j * S, k = j * (nx + 1) + i;
      if (isWater(x, z) || world.adj[k].filter(a => a[0] < (nx + 1) * (nz + 1)).length < 3) continue;
      list.push([x, z]); set.set(nodeKey(x, z), list.length - 1);
    }
    const grp = new T.Group(); scene.add(grp);
    // 灯杆(合并几何体,实例化)
    const C = CityModels, M4 = C.M4;
    const poleGeo = C.merge([[new T.CylinderGeometry(0.12, 0.15, 5.6, 8), M4(0, 2.8, 0), 0x4a4f57], [new T.BoxGeometry(0.55, 1.5, 0.45), M4(0, 5.0, 0), 0x22262c],
      [new T.CylinderGeometry(0.17, 0.17, 0.06, 12), M4(0, 5.45, 0.24, Math.PI / 2), 0x3a1010], [new T.CylinderGeometry(0.17, 0.17, 0.06, 12), M4(0, 5.0, 0.24, Math.PI / 2), 0x3a3010], [new T.CylinderGeometry(0.17, 0.17, 0.06, 12), M4(0, 4.55, 0.24, Math.PI / 2), 0x103a18],
      [new T.BoxGeometry(0.7, 0.08, 0.3), M4(0, 5.8, 0.1), 0x22262c]]);
    const n = list.length * 4, poles = new T.InstancedMesh(poleGeo, new T.MeshLambertMaterial({ vertexColors: true }), n);
    const lamps = new T.InstancedMesh(new T.SphereGeometry(0.2, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff }), n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = V3(0, 1, 0), info = [];
    const H = 15.5;   // 路口中心到灯杆的距离(主干道半宽 13 + 人行道)
    list.forEach((p, li) => {
      // 四个角:每根灯杆朝向驶来的车辆。face 是灯面朝向
      [[H, H, 0, 'ns'], [-H, -H, Math.PI, 'ns'], [H, -H, Math.PI / 2, 'ew'], [-H, H, -Math.PI / 2, 'ew']].forEach(([ox, oz, ry, ax], c) => {
        const k = li * 4 + c; q.setFromAxisAngle(up, ry); m4.compose(V3(p[0] + ox, 0, p[1] + oz), q, V3(TLS, TLS, TLS)); poles.setMatrixAt(k, m4);
        info.push({ x: p[0] + ox, z: p[1] + oz, ry, ax });
      });
    });
    poles.instanceMatrix.needsUpdate = true; grp.add(poles, lamps);
    // 斑马线 + 停止线
    const stripes = [];
    list.forEach(p => {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const d0 = 13.6, along = dx !== 0;   // 路口外 13.6 米开始画斑马线
        for (let s2 = -11.5; s2 <= 11.5; s2 += 1.25) stripes.push([p[0] + dx * (d0 + 1.6) + (along ? 0 : s2), p[1] + dz * (d0 + 1.6) + (along ? s2 : 0), along ? 3 : 0.6, along ? 0.6 : 3]);
        stripes.push([p[0] + dx * (d0 + 4.3) + (along ? 0 : (world.left ? -1 : 1) * dz * -6.5), p[1] + dz * (d0 + 4.3) + (along ? (world.left ? -1 : 1) * dx * 6.5 : 0), along ? 0.45 : 12, along ? 12 : 0.45]);
      }
    });
    const zebra = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0xf4f4ee }), stripes.length);
    stripes.forEach((z, k) => { m4.compose(V3(z[0], 0.17, z[1]), new T.Quaternion(), V3(z[2], 1, z[3])); zebra.setMatrixAt(k, m4); });
    zebra.instanceMatrix.needsUpdate = true; grp.add(zebra);
    traffic = { list, set, info, poles, lamps, zebra, grp, key: '' };
    world.traffic = traffic;
    updateLights();
  }
  function updateLights() {
    if (!traffic) return; const ns = lightOf('ns'), ew = lightOf('ew'), key = ns + ew; if (key === traffic.key) return; traffic.key = key;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = V3(0, 1, 0), col = new T.Color(), Y = { r: 5.45, y: 5.0, g: 4.55 }, CO = { r: 0xff2b2b, y: 0xffc400, g: 0x2bff6a };
    traffic.info.forEach((f, k) => {
      const s2 = f.ax === 'ns' ? ns : ew, off = V3(0, Y[s2] * TLS, 0.29 * TLS).applyAxisAngle(up, f.ry);
      m4.compose(V3(f.x + off.x, off.y, f.z + off.z), q, V3(TLS, TLS, TLS)); traffic.lamps.setMatrixAt(k, m4); traffic.lamps.setColorAt(k, col.setHex(CO[s2]));
    });
    traffic.lamps.instanceMatrix.needsUpdate = true; traffic.lamps.instanceColor.needsUpdate = true;
  }
  /** 车道偏移:按道路宽度和交通工具决定离道路中线多远,靠左还是靠右 */
  function laneOffset(x, z, h) {
    if (VEH.fly || st.boat) return 0;
    const b = world.b, ew = Math.abs(Math.sin(h)) > Math.abs(Math.cos(h)), c = ew ? (z - b.z0) / S : (x - b.x0) / S, line = Math.round(c);
    const onGrid = Math.abs(c - line) * S < 2.5, w = onGrid ? (line % 4 === 0 ? 26 : 13) : 9;
    const side = world.left ? -1 : 1;
    if (VEH.id === 'walk') return side * (w / 2 + (onGrid ? 2 : 0.5));
    if (VEH.id === 'bike') return side * (w / 2 - 1.4);
    return side * Math.max(2, w / 4);
  }
  /** 路上的其它车辆:主干道上来回开,靠当地的那一边,遇到红灯会停 */
  function npcCars() {
    const rows = world.segs.filter(s => s.kind === 'main'), rnd = TS3D.rng(77);
    const n = Math.min(320, rows.length * 2), im = new T.InstancedMesh(CityModels.npcCarGeo(), new T.MeshPhongMaterial({ vertexColors: true, shininess: 80 }), n), col = new T.Color(), cars = [];
    const pal = [0xffffff, 0x2b2b2b, 0xc62828, 0x1565c0, 0xb0bec5, 0xf9a825, 0x2e7d32, 0xff7043, 0x8e24aa];
    for (let k = 0; k < n; k++) { const s = rows[Math.floor(rnd() * rows.length)]; cars.push({ s, t: rnd(), sp: 8 + rnd() * 6, dir: rnd() < 0.5 ? 1 : -1, lane: rnd() < 0.5 ? 1 : 2 }); im.setColorAt(k, col.setHex(pal[k % pal.length])); }
    scene.add(im); npc = { im, cars };
  }
  /** 沿路段走到头:找同方向的下一段;没有就掉头 */
  function nextSeg(c, kinds) {
    const end = c.t > 1 ? c.s.b : c.s.a, dx = (c.s.b[0] - c.s.a[0]) * c.dir, dz = (c.s.b[1] - c.s.a[1]) * c.dir;
    if (!world.segAt) { world.segAt = new Map(); world.segs.forEach(sg => [sg.a, sg.b].forEach(p => { const k = nodeKey(p[0], p[1]), l = world.segAt.get(k); l ? l.push(sg) : world.segAt.set(k, [sg]); })); }
    const cand = (world.segAt.get(nodeKey(end[0], end[1])) || []).filter(s => kinds.includes(s.kind) && s !== c.s && ((s.a[0] === end[0] && s.a[1] === end[1]) || (s.b[0] === end[0] && s.b[1] === end[1])));
    // 大多直行,有时转弯
    let pick = cand.find(s => { const f = s.a[0] === end[0] && s.a[1] === end[1], ex = (s.b[0] - s.a[0]) * (f ? 1 : -1), ez = (s.b[1] - s.a[1]) * (f ? 1 : -1); return Math.sign(ex) === Math.sign(dx) && Math.sign(ez) === Math.sign(dz); });
    if ((!pick || Math.random() < 0.2) && cand.length) pick = cand[Math.floor(Math.random() * cand.length)];
    if (pick) { const f = pick.a[0] === end[0] && pick.a[1] === end[1]; c.s = pick; c.dir = f ? 1 : -1; c.t = f ? 0 : 1; }
    else { c.dir *= -1; c.t = Math.max(0, Math.min(1, c.t)); }
  }
  /** 走到路段尽头前是否要等红灯 */
  function mustWait(c, len, stopAt) {
    const end = c.dir > 0 ? c.s.b : c.s.a; if (!traffic || !traffic.set.has(nodeKey(end[0], end[1]))) return false;
    const remain = (c.dir > 0 ? 1 - c.t : c.t) * len, ax = axisOf(c.s.b[0] - c.s.a[0], c.s.b[1] - c.s.a[1]), l = lightOf(ax);
    return l !== 'g' && remain > stopAt - 2 && remain < stopAt + (l === 'y' ? 4 : 30);
  }
  /** 离自己太远的车和行人搬到附近的路上(这样身边总是有车有人) */
  let nearT = 0, nearSegs = null;
  function recycle(list, R, kinds) {
    nearT -= 0; if (!nearSegs || clock.elapsedTime - nearT > 2) { nearT = clock.elapsedTime; const px = st.px ?? st.x, pz = st.pz ?? st.z; nearSegs = world.segs.filter(sg => sg.kind !== 'path' && Math.hypot((sg.a[0] + sg.b[0]) / 2 - px, (sg.a[1] + sg.b[1]) / 2 - pz) < 420); }
    const px = st.px ?? st.x, pz = st.pz ?? st.z;
    for (let n = 0; n < 6; n++) {
      const c = list[Math.floor(Math.random() * list.length)], cx = c.s.a[0] + (c.s.b[0] - c.s.a[0]) * c.t, cz = c.s.a[1] + (c.s.b[1] - c.s.a[1]) * c.t;
      if (Math.hypot(cx - px, cz - pz) < R) continue;
      const cand = nearSegs.filter(sg => kinds.includes(sg.kind)); if (!cand.length) return;
      const sg = cand[Math.floor(Math.random() * cand.length)], t = Math.random(), lenS = Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]) || 1;
      if (list.some(o => o.s === sg && o.dir === c.dir && o.lane === c.lane && o.side === c.side && Math.abs(o.t - t) * lenS < 12)) continue;   // 不要叠在别的车上
      c.s = sg; c.t = t;
    }
  }
  /* ---- 不相撞:行人和车辆的位置网格(每帧更新),车辆前方有人或车就停下来礼让 ---- */
  const HC = 8, hkey = (x, z) => Math.floor(x / HC) * 100003 + Math.floor(z / HC);
  let pedHash = new Map(), carHash = new Map();
  function hashPut(h, x, z, o) { const k = hkey(x, z), a = h.get(k); a ? a.push(o) : h.set(k, [o]); }
  /** 从 (x,z) 朝 (fx,fz) 看,前方 0–dist 米、左右 halfW 米内有没有行人 / 车 */
  function blockedAhead(x, z, fx, fz, dist, halfW, self, cars) {
    const r = Math.ceil(dist / HC);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const k = (Math.floor(x / HC) + i) * 100003 + Math.floor(z / HC) + j;
      for (const h of cars ? [pedHash, carHash] : [pedHash]) { const a = h.get(k); if (!a) continue;
        for (const o of a) { if (o === self) continue; const dx = o.x - x, dz = o.z - z, f = dx * fx + dz * fz; if (f < 0.5 || f > dist) continue; if (Math.abs(dx * fz - dz * fx) < halfW) return o; } }
    }
    return null;
  }
  function updateNpc(dt) {
    if (!npc) return;
    if (!VEH.fly && st.view !== 'god') { recycle(npc.cars, 700, ['main']); if (peds) recycle(peds.list, 450, ['main', 'st']); } const m4 = new T.Matrix4(), q = new T.Quaternion(), up = V3(0, 1, 0), k0 = Math.min(st.timeX, 10) * 0.3, side = world.left ? -1 : 1;
    const carHash2 = new Map();
    const bySeg = new Map(); npc.cars.forEach(c => { const a = bySeg.get(c.s); a ? a.push(c) : bySeg.set(c.s, [c]); });
    if (npc.im.visible) npc.cars.forEach((c, k) => {
      const len = Math.hypot(c.s.b[0] - c.s.a[0], c.s.b[1] - c.s.a[1]) || 1;
      // 跟车:同一车道前面 9 米内有车就等一等
      const ahead = (bySeg.get(c.s) || []).some(o => o !== c && o.dir === c.dir && o.lane === c.lane && (o.t - c.t) * c.dir > 0 && (o.t - c.t) * c.dir * len < 9);
      // 前面斑马线上有行人、或者是我的车,就停下来等
      const fx0 = (c.s.b[0] - c.s.a[0]) * c.dir / len, fz0 = (c.s.b[1] - c.s.a[1]) * c.dir / len;
      const yieldP = c.x != null && (blockedAhead(c.x, c.z, fx0, fz0, 8, 1.7, c, false) || (!VEH.fly && Math.hypot((st.px ?? st.x) - c.x, (st.pz ?? st.z) - c.z) < 12 && ((st.px ?? st.x) - c.x) * fx0 + ((st.pz ?? st.z) - c.z) * fz0 > 0.5 && Math.abs(((st.px ?? st.x) - c.x) * fz0 - ((st.pz ?? st.z) - c.z) * fx0) < 2.2));
      if (!ahead && !yieldP && !mustWait(c, len, 20)) c.t += c.sp / len * dt * c.dir * k0;
      if (c.t > 1 || c.t < 0) nextSeg(c, ['main']);
      const L2 = Math.hypot(c.s.b[0] - c.s.a[0], c.s.b[1] - c.s.a[1]) || 1, dx = (c.s.b[0] - c.s.a[0]) * c.dir / L2, dz = (c.s.b[1] - c.s.a[1]) * c.dir / L2, off = side * (c.lane === 1 ? 3.3 : 9.5);
      const x = c.s.a[0] + (c.s.b[0] - c.s.a[0]) * c.t - dz * off, z = c.s.a[1] + (c.s.b[1] - c.s.a[1]) * c.t + dx * off;
      c.x = x; c.z = z; hashPut(carHash2, x, z, c);
      q.setFromAxisAngle(up, Math.atan2(dx, dz)); m4.compose(V3(x, isWater(x, z) ? 0.85 : 0.14, z), q, V3(1, 1, 1)); npc.im.setMatrixAt(k, m4);
    });
    carHash = carHash2;
    npc.im.instanceMatrix.needsUpdate = true;
    if (peds && peds.a.visible) updatePeds(dt);
    updateLights();
  }
  /** 行人:走在人行道上(路边),到路口按信号灯过马路;两种步态交替显示 */
  function pedestrians() {
    const rows = world.segs.filter(s => s.kind === 'main' || s.kind === 'st'), rnd = TS3D.rng(91), n = Math.min(700, rows.length);
    const mat = new T.MeshLambertMaterial({ vertexColors: true }), a = new T.InstancedMesh(CityModels.pedGeo(0), mat, n), b2 = new T.InstancedMesh(CityModels.pedGeo(1), mat, n), col = new T.Color(), list = [];
    const pal = [0xe57373, 0x64b5f6, 0xffb74d, 0x81c784, 0xf3f5f8, 0xba68c8, 0x4db6ac, 0xfff176, 0x90a4ae, 0xf06292];
    for (let k = 0; k < n; k++) { list.push({ s: rows[Math.floor(rnd() * rows.length)], t: rnd(), dir: rnd() < 0.5 ? 1 : -1, side: rnd() < 0.5 ? 1 : -1, sp: 1.1 + rnd() * 0.5, ph: rnd() }); col.setHex(pal[k % pal.length]); a.setColorAt(k, col); b2.setColorAt(k, col); }
    scene.add(a, b2); peds = { a, b: b2, list };
  }
  function updatePeds(dt) {
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = V3(0, 1, 0), k0 = Math.min(st.timeX, 10) * 0.3, zero = V3(0.0001, 0.0001, 0.0001), one = V3(1, 1, 1), pos = V3(0, 0, 0);
    const hash2 = new Map(), bySeg = new Map(); peds.list.forEach(p => { const a = bySeg.get(p.s); a ? a.push(p) : bySeg.set(p.s, [p]); });
    peds.list.forEach((p, k) => {
      const len = Math.hypot(p.s.b[0] - p.s.a[0], p.s.b[1] - p.s.a[1]) || 1, w = p.s.kind === 'main' ? 26 : 13;
      const wait = mustWait(p, len, 17);
      // 同一条人行道、同方向前面 1.2 米内有人就放慢跟着走,不会穿过别人
      const close = (bySeg.get(p.s) || []).some(o => o !== p && o.side === p.side && o.dir === p.dir && (o.t - p.t) * p.dir > 0 && (o.t - p.t) * p.dir * len < 1.2);
      const remain = (p.dir > 0 ? 1 - p.t : p.t) * len, crossing = remain < 16;   // 正在过斑马线:走快一点
      if (!wait && !close) { const v = p.sp * (crossing ? 1.7 : 1); p.t += v / len * dt * p.dir * k0; p.ph += v * dt * k0 * 0.9; }
      if (p.t > 1 || p.t < 0) nextSeg(p, ['main', 'st']);
      const L2 = Math.hypot(p.s.b[0] - p.s.a[0], p.s.b[1] - p.s.a[1]) || 1, w2 = p.s.kind === 'main' ? 26 : 13, dx = (p.s.b[0] - p.s.a[0]) * p.dir / L2, dz = (p.s.b[1] - p.s.a[1]) * p.dir / L2, off = p.side * (w2 / 2 + 2 + (p.dir > 0 ? 0.45 : -0.45));
      pos.set(p.s.a[0] + (p.s.b[0] - p.s.a[0]) * p.t - dz * off, 0.12, p.s.a[1] + (p.s.b[1] - p.s.a[1]) * p.t + dx * off);
      p.x = pos.x; p.z = pos.z; hashPut(hash2, pos.x, pos.z, p);
      q.setFromAxisAngle(up, Math.atan2(dx, dz)); const stepA = wait || close || (Math.floor(p.ph * 2) % 2 === 0);
      m4.compose(pos, q, stepA ? one : zero); peds.a.setMatrixAt(k, m4); m4.compose(pos, q, stepA ? zero : one); peds.b.setMatrixAt(k, m4);
    });
    pedHash = hash2;
    peds.a.instanceMatrix.needsUpdate = peds.b.instanceMatrix.needsUpdate = true;
  }
  /** 自己的交通规则检查:自动巡游时红灯停;自由驾驶闯红灯扣分 */
  let ruleT = {}, lastLight = null;
  function rule(key, text, cls, cool) { const now = clock.elapsedTime; if (ruleT[key] && now - ruleT[key] < (cool || 25)) return; ruleT[key] = now; if (on.rule) on.rule(text, cls); }
  function redAhead() {
    if (!traffic || VEH.fly || st.boat || traffic.grp.visible === false || !st.path) return null;
    const p = st.path[st.pi]; if (!p || !traffic.set.has(nodeKey(p[0], p[1]))) return null;
    const dx = p[0] - st.x, dz = p[1] - st.z, d = Math.hypot(dx, dz), l = lightOf(axisOf(dx, dz)), stopD = VEH.id === 'walk' ? 15 : 20;
    return { d, l, stopD, key: nodeKey(p[0], p[1]) };
  }


  /* ================= 时间轴 ================= */
  /** y 字段 → [[开工, 完工, 消失?], …] */
  function eras(y) { if (!y) return null; return Array.isArray(y[0]) ? y : [y]; }
  function stateAt(l, Y) {
    if (!l.eras) return ['done', 1];
    let r = ['none', 0];
    l.eras.forEach(e => { if (Y >= e[0]) r = Y < e[1] ? ['build', (Y - e[0]) / Math.max(0.01, e[1] - e[0])] : (e[2] == null || Y < e[2]) ? ['done', 1] : ['gone', 0]; });
    return r;
  }
  const exists = l => l.state === 'done' || l.state === 'build';
  /** 不同年代的楼房:最高能盖多高(米)、有多少比例的地块已经盖了房子 */
  function capH(Y) {
    if (city.style === 'newyork' && Y >= 1880 && Y < 1975) return Y < 1931 ? 24 + (Y - 1880) / 51 * 360 : 384;
    return Y < 1850 ? 14 : Y < 1890 ? 14 + (Y - 1850) / 4 : Y < 1930 ? 24 + (Y - 1890) : Y < 1960 ? 64 + (Y - 1930) * 1.3 : Y < 1990 ? 103 + (Y - 1960) * 4 : Y < 2012 ? 223 + (Y - 1990) * 10 : 1e9;
  }
  function density(Y) {
    const f = city.founded == null ? -3000 : city.founded; if (Y < f) return 0;
    const a = Math.min(1, (Y - f) / 150) * 0.25;
    return Y < 1800 ? 0.05 + a : Y < 1950 ? 0.05 + a + (Y - 1800) / 150 * 0.45 : Math.min(1, 0.5 + a + (Y - 1950) / 60 * 0.25);
  }
  function applyYear(force) {
    const Y = st.year; let changed = force, lab = '';
    world.L.forEach(l => {
      const [s, p] = stateAt(l, Y), was = l.state; l.state = s; l.prog = p;
      if (was !== s || force) changed = true;
      lab += s + (s === 'build' ? Math.floor(p * 10) : '') + ',';
      l.mesh.visible = s === 'done' || s === 'build';
      l.mesh.scale.y = s === 'build' ? Math.max(0.06, p) : 1;
      if (s === 'build') {
        if (!l.scaf) {
          const bb = new T.Box3().setFromObject(l.mesh), sz = bb.getSize(V3(0, 0, 0)), w = Math.min(sz.x, 160), d = Math.min(sz.z, 160);
          scaffoldMat = scaffoldMat || new T.MeshBasicMaterial({ map: CityModels.lattice('#d98a1a'), transparent: true, alphaTest: 0.4, side: T.DoubleSide });
          l.scaf = new T.Mesh(new T.BoxGeometry(w + 4, 1, d + 4), scaffoldMat); l.scaf.geometry.translate(0, 0.5, 0); l.scaf.position.set(l.x, 0, l.z); scene.add(l.scaf);
          const cr = new T.Group(), H = Math.max(30, l.h * 1.1); cr.add(CityModels.box(1.5, H, 1.5, 0xf2b01e, 0, 0, 0), CityModels.box(1.2, 1.2, H * 0.6, 0xf2b01e, 0, H, H * 0.2), CityModels.box(3, 3, 3, 0x555555, 0, H - 3, -H * 0.08));
          cr.position.set(l.x + w / 2 + 6, 0, l.z - d / 2); scene.add(cr); l.crane = cr;
        }
        l.scaf.visible = l.crane.visible = true; l.scaf.scale.y = Math.max(4, l.h * Math.max(0.06, p) + 3);
      } else if (l.scaf) { l.scaf.visible = l.crane.visible = false; }
      if (l.parts) { const vis = new Map(); l.parts.forEach(q => { const on = Y >= q.y0 && (q.y1 == null || Y < q.y1); vis.set(q.o, (vis.get(q.o) || false) || on); }); vis.forEach((v, o) => { o.visible = v; }); }
      if (st.target === l && !exists(l)) { st.target = null; st.path = null; }
    });
    // 楼房
    const cap = capH(Y), den = density(Y), key = Math.round(cap) + '/' + Math.round(den * 200);
    if (world.box && (key !== world.boxKey || force)) {
      world.boxKey = key; const m4 = new T.Matrix4(), q = new T.Quaternion();
      world.box.forEach((bb, k) => { const on = bb[6] < den, h = on ? Math.min(bb[3], cap * (0.55 + 0.45 * bb[7])) : 0.001; bb.eh = h; m4.compose(V3(bb[0], 0, bb[1]), q, V3(on ? bb[2] : 0.001, h, on ? bb[4] : 0.001)); world.im.setMatrixAt(k, m4); });
      world.im.instanceMatrix.needsUpdate = true;
      if (world.roofs) { world.roofs.forEach((r, k) => { const bb = world.box[r[5]], on = bb.eh > 0.01; m4.compose(V3(r[0], bb.eh, r[1]), q, on ? V3(r[2] * 0.55, Math.min(3.5, r[2] * 0.22), r[4] * 0.55) : V3(0.001, 0.001, 0.001)); world.rm.setMatrixAt(k, m4); }); world.rm.instanceMatrix.needsUpdate = true; }
    }
    if (npc) npc.im.visible = Y >= 1910;
    if (traffic) { traffic.poles.visible = traffic.lamps.visible = Y >= 1920; traffic.zebra.visible = Y >= 1950; traffic.grp.visible = Y >= 1920; }
    if (peds) peds.a.visible = peds.b.visible = density(Y) > 0;
    if (world.roadMesh) world.roadMesh.material.color.setHex(Y < 1850 ? 0xd9b98f : Y < 1910 ? 0xc8c0b0 : 0xffffff);
    if (world.lineMesh) world.lineMesh.visible = Y >= 1920;
    world.shown = world.L.filter(exists).length;
    if (world.roadMesh) { world.roadMesh.visible = den > 0; if (den <= 0) world.lineMesh.visible = false; }
    if (changed || lab !== world.labelState) { world.labelState = lab; makeLabels(); }
  }
  /** 只给了桥的中点:找最近的河段,让桥垂直于河流 */
  function autoBridge(c, bb) {
    let best = null, bd = Infinity;
    c.water.forEach(w => { if (w.t !== 'river') return; for (let k = 0; k + 1 < w.pts.length; k++) { const a = w.pts[k], b = w.pts[k + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(m[0] - bb.at[0], (m[1] - bb.at[1]) * Math.cos(bb.at[0] * Math.PI / 180)); if (d < bd) { bd = d; best = [a, b]; } } });
    if (!best) return [bb.at, bb.at];
    const k = Math.cos(bb.at[0] * Math.PI / 180), dx = (best[1][1] - best[0][1]) * k, dy = best[1][0] - best[0][0], L0 = Math.hypot(dx, dy) || 1, h = (bb.len || 300) / 2 / 110574;
    const nx = -dy / L0, ny = dx / L0;   // 垂直方向(以纬度为单位)
    return [[bb.at[0] - ny * h, bb.at[1] - nx * h / k], [bb.at[0] + ny * h, bb.at[1] + nx * h / k]];
  }
  function viewDefaults() {
    if (st.view === 'god') { orbit.pitch = 1.05; orbit.dist = 650; orbit.max = 9000; orbit.min = 40; orbit.maxPitch = 1.5; }
    else { orbit.yaw = st.h + Math.PI; orbit.pitch = VEH.fly ? 0.5 : 0.32; orbit.dist = VEH.fly ? 30 : { walk: 14, bus: 34, ox: 18 }[VEH.id] || 20; orbit.max = 2500; orbit.min = 4; }
  }

  /* ================= 标签 ================= */
  const ICON = { station: '🚉', palace: '🏯', shops: '🛍', market: '🐟', tower: '🗼', skytree: '📡', modern: '🏙', park: '🌳', temple: '🏮', shrine: '⛩', crossing: '🚦', twin: '🏢', homeblk: '🏠', bund: '🏛', pearltower: '🗼', twisttower: '🏙', jinmao: '🏙', opener: '🏙', yuyuan: '🏮', dingmuseum: '🏛', scihall: '🎤', wedge: '🏠', kiyomizu: '🍁', toriis: '⛩', oldstreet: '🏮', castle: '🏯', kinkaku: '✨', bamboo: '🎋', bridge: '🌉', square: '☀', cottage: '📜', octagon: '☯', willows: '🌿', santan: '🌕', pagoda: '🛕', pandabase: '🐼',
    citywall: '🏯', dragonwall: '🐉', gatetower: '🥁', grotto: '🗿', roundsq: '⭕', beach: '🐯', port: '⚓', palaceeu: '🏰', canalrow: '🏘', gothic: '⛪', roundchurch: '⛪', clocktower: '🕰', museum: '🏛', modernmuseum: '🖼', windmill: '🌬', nemo: '🔬', wheel: '🎡', column: '🗿', dome: '🕌', powerstation: '🏭', skyscraper: '🏙', fortress: '🏰', towerbridge: '🌉', suspbridge: '🌉', college: '🎓', arch: '🏛', louvre: '🖼', pompidou: '🎨', statue: '🗽' };
  const BUILD = ['🏗 建造中', '🏗 建設中', '🏗 under construction'];
  function makeLabels() {
    labels.forEach(l => scene && scene.remove(l.s)); labels = [];
    if (world.fuji) { const lb = TS3D.label(TS3D.langLines(['富士山(实际在约 100 公里外)', '富士山(実際は約100km先)', 'Mt Fuji (really ~100 km away)']), { size: 0.03 }); lb.position.set(...world.fuji); scene.add(lb); labels.push({ s: lb, far: 1e9, fixed: true }); }
    world.L.forEach((l, k) => {
      if (!exists(l)) return;
      const nm = l.state === 'build' ? l.n.map((t, i) => t + ' · ' + BUILD[i] + ' ' + Math.round(l.prog * 100) + '%') : l.n;
      const s = TS3D.label(TS3D.langLines(nm), { size: 0.034, icon: l.state === 'build' ? '🏗' : ICON[l.t] || '📍', anchorBottom: true, bg: l.state === 'build' ? 'rgba(120,70,0,0.82)' : undefined }); const ly = Math.min(l.h, 70) + 14; s.position.set(l.x, ly, l.z); scene.add(s); labels.push({ s, L: l, far: 6500 });
      const lineGeo = new T.BufferGeometry().setFromPoints([V3(l.x, Math.min(l.h, 70) * 0.6, l.z), V3(l.x, ly, l.z)]); const ln = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0xffffff })); scene.add(ln); labels.push({ s: ln, L: l, far: 6500 });
    });
    city.water.forEach(w => { if (!w._c || !w.n) return; const s = TS3D.label(TS3D.langLines(w.n), { size: 0.026, bg: 'rgba(20,70,110,0.7)' }); s.position.set(w._c[0], 25, w._c[1]); scene.add(s); labels.push({ s, far: 3500 }); });
    (city.bridges || []).forEach(bb => { const p = world.P(bb.pts[Math.floor(bb.pts.length / 2)]); const s = TS3D.label(TS3D.langLines(bb.n), { size: 0.024, bg: 'rgba(60,60,60,0.7)' }); s.position.set(p[0], 20, p[1]); scene.add(s); labels.push({ s, far: 3000 }); });
  }
  function relabel() { if (world) makeLabels(); }

  /* ================= 小地图 ================= */
  let mmBase = null, mmK = 1, mmOx = 0, mmOz = 0;
  function mmPt(x, z) { return [(x - mmOx) * mmK, (z - mmOz) * mmK]; }
  function prerenderMap() {
    const b = world.b, W = mm.width, H = mm.height; mmK = Math.min(W / (b.x1 - b.x0), H / (b.z1 - b.z0)); mmOx = b.x0 - (W / mmK - (b.x1 - b.x0)) / 2; mmOz = b.z0 - (H / mmK - (b.z1 - b.z0)) / 2;
    mmBase = document.createElement('canvas'); mmBase.width = W; mmBase.height = H; const g = mmBase.getContext('2d'), G = world.G;
    g.fillStyle = '#2a3326'; g.fillRect(0, 0, W, H);
    const img = g.getImageData(0, 0, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = mmOx + x / mmK, wz = mmOz + y / mmK, i = gi(G, wx, wz); if (i < 0) continue;
      const c = G.road[i] ? [150, 150, 150] : G.water[i] ? [63, 134, 181] : G.blk[i] ? [96, 96, 92] : [74, 92, 66], o = (y * W + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  function drawMap() {
    if (!mmBase) return; const g = mmCtx; g.drawImage(mmBase, 0, 0);
    if (st.path) { g.strokeStyle = '#ffd54a'; g.lineWidth = 2; g.beginPath(); st.path.forEach((p, k) => { const q = mmPt(p[0], p[1]); k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); }
    world.L.forEach((l, k) => { if (!exists(l)) return; const p = mmPt(l.x, l.z); g.fillStyle = st.visited.has(l.id) ? '#4ddc8f' : st.target === l ? '#ffd54a' : '#ff7a7a'; g.beginPath(); g.arc(p[0], p[1], st.target === l ? 5 : 3.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '10px sans-serif'; g.fillText(l.n[TS3D.LANG === 'ja' ? 1 : TS3D.LANG === 'en' ? 2 : 0], p[0] + 5, p[1] - 3); });
    const p = mmPt(st.x, st.z); g.save(); g.translate(p[0], p[1]); g.rotate(-st.h + Math.PI); g.fillStyle = '#5bc0ff'; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke(); g.restore();
  }

  /* ================= 路线规划(A*) ================= */
  function route(fromX, fromZ, L) {
    const N = world.N, adj = world.adj, goal = L.node;
    let s = -1, bd = Infinity; for (let k = 0; k < N.length; k++) { if (!adj[k].length) continue; const d = (N[k][0] - fromX) ** 2 + (N[k][1] - fromZ) ** 2; if (d < bd && !crossLine(fromX, fromZ, N[k])) { bd = d; s = k; } }
    if (s < 0) return [[fromX, fromZ], [L.sx, L.sz]];
    const g = new Float64Array(N.length).fill(Infinity), prev = new Int32Array(N.length).fill(-1), done = new Uint8Array(N.length), heap = [[0, s]]; g[s] = 0;
    const h = k => Math.hypot(N[k][0] - N[goal][0], N[k][1] - N[goal][1]);
    const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === goal) break;
      for (const [n, d] of adj[k]) { const ng = g[k] + d; if (ng < g[n]) { g[n] = ng; prev[n] = k; push(ng + h(n), n); } }
    }
    const out = []; for (let k = goal; k >= 0; k = prev[k]) out.unshift(N[k].slice());
    if (out.length < 2 && goal !== s) return [[fromX, fromZ], [L.sx, L.sz]];
    out.unshift([fromX, fromZ]); return out;
  }
  function crossLine(x, z, p) { for (let k = 1; k <= 8; k++) { const t = k / 8; if (!walkable(x + (p[0] - x) * t, z + (p[1] - z) * t)) return true; } return false; }
  function pathLen(p) { let d = 0; for (let k = 1; k < p.length; k++) d += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); return d; }

  /** 巡游顺序:从当前位置开始,每次去最近的未到访景点 */
  function nextTarget() {
    const left = world.L.filter(l => exists(l) && !st.visited.has(l.id)); if (!left.length) return null;
    left.sort((a, c) => Math.hypot(a.sx - st.x, a.sz - st.z) - Math.hypot(c.sx - st.x, c.sz - st.z)); return left[0];
  }
  function goTo(id) {
    const L = world.L.find(l => l.id === id); if (!L) return;
    st.target = L; st.path = VEH.fly ? [[st.x, st.z], [L.x, L.z]] : route(st.x, st.z, L); st.pi = 1; st.mode = 'auto';
    const km = pathLen(st.path) / 1000, min = km / VEH.kmh * 60;
    if (on.announce) on.announce(L, km, min);
  }

  /* ================= 开始 / 结束 ================= */
  function start(vehId, opts) {
    opts = opts || {}; VEH = VEHICLES.find(v => v.id === vehId) || VEHICLES[0];
    if (veh) scene.remove(veh); veh = CityModels.vehicle(VEH.id); scene.add(veh);
    st.timeX = opts.timeX || VEH.x; st.view = opts.view || 'follow'; st.mode = opts.mode || 'auto'; st.visited = new Set(); st.score = 0; st.sim = 0; st.dist = 0; st.v = 0;
    const L0 = world.L.find(exists) || { sx: 0, sz: 0, none: true }; st.x = L0.sx + 30; st.z = L0.sz + 30;
    // 起点放在离第一个景点最近、可以走的路上
    let k = -1, bd = 1e12; world.adj.forEach((a, i) => { if (!a.length) return; const d = Math.hypot(world.N[i][0] - L0.sx, world.N[i][1] - L0.sz); if (d < bd && d < 600 && walkable(world.N[i][0], world.N[i][1])) { bd = d; k = i; } });
    if (k >= 0) { st.x = world.N[k][0]; st.z = world.N[k][1]; }
    st.h = 0; st.target = null; st.path = null; paused = false; st.boat = false; st.lane = 0; st.px = st.x; st.pz = st.z; st.alt = VEH.eye; if (boat) boat.visible = false;
    ruleT = {}; setTimeout(() => rule('side', world.left ? '🚗 在这里车辆靠左行驶(日本、英国等),过马路先看右边' : '🚗 在这里车辆靠右行驶(中国、美国、欧洲大陆等),过马路先看左边', 'info', 9999), 1500);
    if (L0.none) st.mode = 'free';
    if (st.mode === 'auto') goTo(L0.id);
    viewDefaults();
    running = true; clock.getDelta(); cancelAnimationFrame(raf); loop();
  }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function dispose() {
    if (!scene) return;
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); });
    labels = []; world = null; npc = null; veh = null; peds = null; traffic = null; boat = null;
  }

  /* ================= 主循环 ================= */
  function loop() {
    if (!running) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    TS3D.fit(R, cam);
    if (!paused) update(dt);
    camUpdate(dt);
    const farK = st.view === 'god' ? 2.2 : 1;
    labels.forEach(l => { const d = l.fixed ? 0 : Math.hypot(l.s.position.x - cam.position.x, l.s.position.z - cam.position.z); l.s.visible = d < l.far * farK && !(st.view === 'first' && d < 20); });
    world.L.forEach(l => { if (l.people && Math.hypot(l.x - st.x, l.z - st.z) < 600) animPeople(l.people, clock.elapsedTime); if (l.spin) l.spin.rotation.z += dt * 0.9; });
    R.render(scene, cam);
    drawMap();
    hudT -= dt; if (hudT <= 0 && on.hud) { hudT = 0.2; on.hud(hud()); }
  }
  function animPeople(im, t) {   // 涩谷路口的行人:绿灯时斜着过马路
    const m4 = new T.Matrix4(), phase = (t % 20) < 10;
    for (let i = 0; i < im.count; i++) { const a = (i * 2.399) % (Math.PI * 2), r = (i * 7.3) % 25, k = phase ? ((t * 0.08 + i * 0.013) % 1) : 0; const x = Math.cos(a) * (r - 25 + k * 50) * (i % 2 ? 1 : 0.7), z = Math.sin(a) * (r - 25 + k * 50); m4.makeTranslation(x, 0.8, z); im.setMatrixAt(i, m4); }
    im.instanceMatrix.needsUpdate = true;
  }
  /** 我的车前面有行人或车:停车礼让(步行、无人机、渡轮不用) */
  function yieldAhead() {
    if (VEH.fly || st.boat || VEH.id === 'walk' || !peds) return false;
    const len = { bus: 7, car: 4, tractor: 4, ox: 4, horse: 3 }[VEH.id] || 3, fx = Math.sin(st.h), fz = Math.cos(st.h);
    const o = blockedAhead(st.px ?? st.x, st.pz ?? st.z, fx, fz, len + 5, VEH.id === 'bus' ? 2.0 : 1.6, null, true);
    if (o) { st.yieldT = (st.yieldT || 0) + 1 / 60; if (st.yieldT > 10) { if (st.yieldT > 12) st.yieldT = 0; return false; } } else st.yieldT = 0;   // 万一一直被挡住,10 秒后慢慢绕过去
    if (o) rule('yield', o.sp && o.sp < 3 ? '🚸 前面有行人在过马路,停车等他们走过去' : '🚗 前面有车,保持车距,不要撞上', 'red', 30);
    return !!o;
  }
  function update(dt) {
    const vmax = (st.boat ? 25 : VEH.kmh) / 3.6 * st.timeX;           // 游戏里的速度(米/秒);渡轮约 25 km/h
    const manual = keys.up || keys.down || keys.left || keys.right;
    if (manual && st.mode === 'auto') { st.mode = 'free'; }
    let mv = 0;
    if (st.mode === 'auto' && st.path) {
      const p = st.path[st.pi];
      if (!p) { st.path = null; }
      else {
        const dx = p[0] - st.x, dz = p[1] - st.z, d = Math.hypot(dx, dz);
        const want = Math.atan2(dx, dz); let dh = want - st.h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
        st.h += dh * Math.min(1, dt * 6);
        st.v += (vmax * (Math.abs(dh) > 1.2 ? 0.3 : 1) - st.v) * Math.min(1, dt * 2);
        mv = Math.min(d, st.v * dt);
        const ra = redAhead();
        if (ra && ra.d > ra.stopD - 1 && ra.d < ra.stopD + 40 && (ra.l === 'r' || (ra.l === 'y' && ra.d > ra.stopD + 6))) {
          mv = Math.max(0, Math.min(mv, ra.d - ra.stopD)); if (ra.d - ra.stopD < 6) st.v *= Math.max(0, 1 - dt * 6);
          if (ra.d - ra.stopD < 3) { lastLight = ra.key; rule('red', VEH.id === 'walk' ? '🔴 红灯亮了:站在斑马线前等一等,不要跑过去' : '🔴 红灯停!车停在停止线后面,让行人先走', 'red', 40); }
        } else if (ra && lastLight === ra.key && ra.l === 'g') { lastLight = null; rule('green', VEH.id === 'walk' ? '🟢 绿灯行:走斑马线,先看左右有没有转弯的车' : '🟢 绿灯行:慢慢起步,注意过马路的行人', 'green', 40); }
        if (yieldAhead()) { mv = 0; st.v *= Math.max(0, 1 - dt * 8); }
        if (d > 0.01) { st.x += dx / d * mv; st.z += dz / d * mv; }
        if (d - mv < 0.5) st.pi++;
        if (st.pi >= st.path.length) { st.path = null; st.v = 0; }
      }
    } else if (st.mode === 'free') {
      const turn = { drone: 1.6, walk: 2.4, horse: 1.8, bike: 1.8, ox: 0.9, tractor: 1.0, moto: 1.6, car: 1.3, bus: 0.8 }[VEH.id] || 1.4;
      if (keys.up) st.v += (vmax - st.v) * Math.min(1, dt * 1.5); else if (keys.down) st.v -= vmax * dt * 1.5; else st.v *= Math.max(0, 1 - dt * 1.5);
      st.v = Math.max(-vmax * 0.3, Math.min(vmax, st.v));
      const turnK = VEH.id === 'walk' ? 1 : Math.min(1, Math.abs(st.v) / (vmax * 0.3 + 0.01));
      if (keys.left) st.h += turn * dt * turnK * (st.v < 0 ? -1 : 1); if (keys.right) st.h -= turn * dt * turnK * (st.v < 0 ? -1 : 1);
      if (st.v > 0 && yieldAhead()) st.v = 0;   // 自由驾驶也不能撞人、撞车
      const nx = st.x + Math.sin(st.h) * st.v * dt, nz = st.z + Math.cos(st.h) * st.v * dt, look = Math.sign(st.v) * 2;
      if (VEH.fly) { mv = Math.hypot(nx - st.x, nz - st.z); st.x = Math.max(world.b.x0, Math.min(world.b.x1, nx)); st.z = Math.max(world.b.z0, Math.min(world.b.z1, nz)); }
      else if (walkable(nx + Math.sin(st.h) * look, nz + Math.cos(st.h) * look)) { mv = Math.hypot(nx - st.x, nz - st.z); st.x = nx; st.z = nz; }
      else if (walkable(nx, st.z)) { mv = Math.abs(nx - st.x); st.x = nx; st.v *= 0.9; }
      else if (walkable(st.x, nz)) { mv = Math.abs(nz - st.z); st.z = nz; st.v *= 0.9; }
      else { if (Math.abs(st.v) > vmax * 0.3 && typeof Music !== 'undefined') Music.sfx('bump', 0.4); st.v = 0; }
    }
    st.dist += mv; st.sim += dt * st.timeX;
    st.speedReal = Math.abs(st.v) / st.timeX;
    if (st.mode === 'free' && traffic && traffic.grp.visible && !VEH.fly && !st.boat && Math.abs(st.v) > 0.5) {
      const b = world.b, gx = Math.round((st.x - b.x0) / S), gz = Math.round((st.z - b.z0) / S), nxp = b.x0 + gx * S, nzp = b.z0 + gz * S, key = nodeKey(nxp, nzp);
      if (traffic.set.has(key) && Math.hypot(st.x - nxp, st.z - nzp) < 11 && lightOf(axisOf(Math.sin(st.h), Math.cos(st.h))) === 'r' && st.redKey !== key) { st.redKey = key; st.score = Math.max(0, st.score - 5); rule('run' + key, '🚨 闯红灯了!这样很危险,扣 5 分。红灯停、绿灯行、黄灯等一等', 'bad', 5); }
      if (Math.hypot(st.x - nxp, st.z - nzp) > 30) st.redKey = null;
    }
    // 渡轮:到码头换乘
    const onBoat = !VEH.fly && isFerry(st.x, st.z);
    if (onBoat !== !!st.boat) {
      st.boat = onBoat; boat.visible = onBoat; veh.visible = !onBoat;
      rule(onBoat ? 'boat1' : 'boat0', onBoat ? '⛴ 到码头了:这里没有桥,换乘渡轮过去(只有无人机能直接飞过去)' : '🛬 船靠岸了,换回' + VEH.n[0] + '继续前进', 'boat', 5);
    }
    // 到访景点
    world.L.forEach(l => {
      if (st.visited.has(l.id) || !exists(l)) return;
      const d = Math.min(Math.hypot(l.x - st.x, l.z - st.z), Math.hypot(l.sx - st.x, l.sz - st.z));
      if (d < Math.max(60, Math.min(l.r, 220)) + 25 || (st.target === l && !st.path)) {
        st.visited.add(l.id); paused = true; st.v = 0; if (st.target === l) st.path = null;
        if (on.landmark) on.landmark(l);
      }
    });
    // 位置与动画
    // 无人机:飞到附近最高的楼上方
    if (VEH.fly) { st.altT = (st.altT || 0) - dt; if (st.altT <= 0) { st.altT = 0.25; st.altWant = Math.max(VEH.eye, skyline(st.x, st.z, 70) + 25); } st.alt = (st.alt || VEH.eye) + ((st.altWant || VEH.eye) - (st.alt || VEH.eye)) * Math.min(1, dt * 1.5); }
    st.lane = (st.lane || 0) + (laneOffset(st.x, st.z, st.h) - (st.lane || 0)) * Math.min(1, dt * 3);
    st.px = st.x - Math.cos(st.h) * st.lane; st.pz = st.z + Math.sin(st.h) * st.lane;
    const y = VEH.fly ? st.alt + Math.sin(clock.elapsedTime * 1.3) * 0.6 : isWater(st.px, st.pz) ? 0.75 : 0.14;
    veh.position.set(st.px, y, st.pz); veh.rotation.y = st.h;
    if (st.boat) { boat.position.set(st.x, 0.2, st.z); boat.rotation.y = st.h; boat.userData.anim(clock.elapsedTime); }
    if (VEH.fly) { veh.rotation.x = Math.min(0.25, Math.abs(st.v) / (VEH.kmh / 3.6 * st.timeX + 1) * 0.25); }
    const vis = Math.abs(st.v) / st.timeX * 3;          // 画面上轮子/腿的速度(按现实速度放大 3 倍,看得清)
    if (vis > 0.05) walkT += dt;
    veh.userData.anim(walkT, vis, dt);
    updateNpc(dt);
  }
  /** 附近楼房和景点的最高高度(无人机避让) */
  function skyline(x, z, r) {
    let h = 0; if (world.box) for (const bb of world.box) { if (Math.abs(bb[0] - x) < r && Math.abs(bb[1] - z) < r && bb.eh > h) h = bb.eh; }
    world.L.forEach(l => { if ((l.state === 'done' || l.state === 'build') && footD(l, x, z) < r) h = Math.max(h, l.h * (l.state === 'build' ? l.prog : 1)); });
    return h;
  }
  /** 继续巡游(问答结束后调用) */
  function resume() {
    paused = false;
    if (st.mode === 'auto' && (!st.path || !st.target || st.visited.has(st.target.id))) {
      const t = nextTarget();
      if (t) goTo(t.id); else if (on.done) on.done(summary());
    } else if (world.L.length && st.visited.size >= world.L.filter(exists).length && on.done) on.done(summary());
  }
  function summary() { return { visited: st.visited.size, total: world.L.filter(exists).length, km: st.dist / 1000, min: st.sim / 60, score: st.score }; }

  /* ================= 相机 ================= */
  const tmp = V3(0, 0, 0);
  function camUpdate(dt) {
    if (!veh) return;
    const vy = VEH.fly ? veh.position.y : st.boat ? 5 : 2, px = st.px ?? st.x, pz = st.pz ?? st.z;
    scene.fog.far = st.view === 'god' ? 12000 : 5200;
    if (st.view === 'god') {
      orbit.enabled = true;
      orbit.target.lerp(tmp.set(px, vy, pz), Math.min(1, dt * 8));
      orbit.apply(cam); cam.near = 2; veh.visible = !st.boat;
    } else if (st.view === 'follow') {
      orbit.enabled = true;
      orbit.target.lerp(tmp.set(px, vy, pz), Math.min(1, dt * 8));
      if (clock.elapsedTime - st.userOrbitT > 3 && Math.abs(st.v) > 0.5) { let d = (st.h + Math.PI) - orbit.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; orbit.yaw += d * Math.min(1, dt * 1.2); }
      orbit.apply(cam); cam.near = 0.5; veh.visible = !st.boat;
      // 镜头碰到楼:拉近到楼前面
      const tx = orbit.target.x, ty = orbit.target.y, tz = orbit.target.z;
      for (let k = 1; k <= 12; k++) { const f = k / 12, x = tx + (cam.position.x - tx) * f, y = ty + (cam.position.y - ty) * f, z = tz + (cam.position.z - tz) * f; if (y < 45 && !walkable(x, z) && !isWater(x, z)) { const g = Math.max(0.15, (k - 1.5) / 12); cam.position.set(tx + (cam.position.x - tx) * g, ty + (cam.position.y - ty) * g + 2, tz + (cam.position.z - tz) * g); cam.lookAt(tx, ty, tz); break; } }
    } else {
      orbit.enabled = false;
      const eye = VEH.eye, yaw = st.h + st.lookYaw, fwd = VEH.id === 'bus' ? 4.8 : VEH.id === 'ox' ? 2.6 : VEH.id === 'walk' ? 0.25 : 0.2;
      cam.position.set(px + Math.sin(st.h) * fwd, (VEH.fly ? veh.position.y - 1.2 : st.boat ? 4.8 : 0.14 + eye) + (VEH.id === 'walk' ? Math.abs(Math.sin(walkT * 7)) * 0.05 : 0), pz + Math.cos(st.h) * fwd);
      cam.lookAt(cam.position.x + Math.sin(yaw) * 10, cam.position.y + Math.tan(st.lookPitch) * 10 - (VEH.fly ? 4 : 0.6), cam.position.z + Math.cos(yaw) * 10);
      cam.near = 0.1; veh.visible = VEH.id !== 'walk' && !VEH.fly && !st.boat;
      if (Math.abs(st.v) > 1) st.lookYaw *= Math.max(0, 1 - dt * 0.6);
    }
    cam.updateProjectionMatrix();
  }

  function hud() {
    const t = st.target, dt = t ? Math.hypot(t.sx - st.x, t.sz - st.z) : 0;
    return { city, veh: VEH, kmh: Math.abs(st.v) / st.timeX * 3.6, timeX: st.timeX, sim: st.sim, km: st.dist / 1000, target: t, tdist: dt, visited: st.visited.size, total: world.L.filter(exists).length, mode: st.mode, view: st.view, score: st.score, buildings: world.buildings, year: st.year, shown: world.shown, building: world.L.filter(l => l.state === 'build'), founded: city.founded, boat: !!st.boat };
  }

  return {
    init, load, start, stop, resume, goTo, relabel, keys, on, st, summary,
    setView(v) { st.view = v; st.lookYaw = 0; st.lookPitch = 0; if (VEH) viewDefaults(); },
    setYear(y) { st.year = y; if (world) applyYear(false); },
    swapVehicle(id) { if (!running) return; VEH = VEHICLES.find(v => v.id === id) || VEH; scene.remove(veh); veh = CityModels.vehicle(VEH.id); scene.add(veh); veh.visible = !st.boat; st.alt = VEH.eye; st.timeX = VEH.x; st.v = 0; if (st.target && st.mode === 'auto') goTo(st.target.id); viewDefaults(); },
    loadGeneric(o) { return load({ id: 'gen', generic: true, drive: o.drive, n: o.n, flag: '📍', ll0: o.ll, style: 'generic', water: [], landmarks: [], founded: -3000, radius: Math.min(4200, 1800 + (o.pop || 1) * 260), hubs: [[o.ll[0], o.ll[1], Math.min(1, 0.25 + (o.pop || 1) / 12)]], desc: '' }); },
    get city() { return city; }, camPos: () => cam.position,
    setMode(m) { st.mode = m; if (m === 'auto') { const t = st.target && !st.visited.has(st.target.id) ? st.target : nextTarget(); if (t) goTo(t.id); } else { st.path = null; } },
    setTimeX(x) { st.timeX = x; },
    pause(p) { paused = p; }, isPaused: () => paused,
    addScore(n) { st.score += n; },
    zoom(f) { orbit.zoom(f); },
    get world() { return world; }, get npc() { return npc; }, get peds() { return peds; }, get running() { return running; }, lightOf,
    _tick(n, dt) { for (let k = 0; k < n && !paused; k++) update(dt || 0.05); },   // 测试用:快速推进模拟
    _orbit: () => orbit, _walkable: (x, z) => walkable(x, z), _route: (x, z, L) => route(x, z, L)
  };
})();
