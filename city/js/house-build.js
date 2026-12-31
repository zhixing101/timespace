/**
 * city/js/house-build.js — 日本两层住宅:墙、门窗、窗帘、家具、镜子、院子
 * 依赖:lib/three.min.js
 * 提供(全局 HouseBuild):
 *   HouseBuild.build(scene) → { walls, boxes, doors, curtains, mirrors, items, spots, lights, groups }
 * 坐标(米):x 由西向东 0–12,z 由北向南 0–9(北 = −z),1 楼地面 y = 0,2 楼地面 y = F2。
 * 平面:
 *  1F  玄关(东)→ 走廊向西;走廊北侧:洗面所(洗脸台 + 镜子)→ 浴室(浴缸、西侧小窗、北墙镜子)、厕所、储物间;
 *      走廊南侧:楼梯;推拉门 → 餐厅,右(北)开放式厨房,左(南)大客厅,对面和室(西南)。
 *      客厅、和室南面落地窗(浅蓝 / 浅绿窗帘 + 白纱),和室西侧小窗,旁边是电钢琴。窗外两棵苹果树。
 *  2F  南面两间卧室(白纱 + 遮光帘,通阳台);大卧室西窗浅黄窗帘、北侧衣柜;小卧室东侧小窗粉色窗帘;
 *      书房北面大窗、东面四个十字方窗俯瞰停车场;小卧室和书房之间是厕所,然后是楼梯。
 */
const HouseBuild = (function () {
  const T = THREE, F2 = 2.9, H = 2.6, TH = 0.12;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const mats = {};
  function mat(c, o) {
    o = o || {}; const k = c + JSON.stringify(o); if (mats[k]) return mats[k];
    const m = o.basic ? new T.MeshBasicMaterial({ color: c, transparent: !!o.op, opacity: o.op ?? 1, side: o.ds ? T.DoubleSide : T.FrontSide, map: o.map || null })
      : new T.MeshLambertMaterial({ color: c, transparent: !!o.op, opacity: o.op ?? 1, side: o.ds ? T.DoubleSide : T.FrontSide, map: o.map || null, emissive: o.em || 0 });
    if (o.phong) { const p = new T.MeshPhongMaterial({ color: c, shininess: o.phong, specular: 0x666666, transparent: !!o.op, opacity: o.op ?? 1, side: o.ds ? T.DoubleSide : T.FrontSide, map: o.map || null }); return (mats[k] = p); }
    if (o.op) m.depthWrite = false;
    return (mats[k] = m);
  }
  const mk = (g, c, o) => new T.Mesh(g, c && c.isMaterial ? c : mat(c, o));
  /** 盒子:给最小角和尺寸(x0,y0,z0,w,h,d) */
  function bx(x0, y0, z0, w, h, d, c, o) { const m = mk(new T.BoxGeometry(Math.max(w, 0.001), Math.max(h, 0.001), Math.max(d, 0.001)), c, o); m.position.set(x0 + w / 2, y0 + h / 2, z0 + d / 2); return m; }
  /** 盒子:给中心 */
  function bc(x, y, z, w, h, d, c, o) { const m = mk(new T.BoxGeometry(w, h, d), c, o); m.position.set(x, y, z); return m; }
  function cy(x, y, z, r1, r2, h, c, seg, o) { const m = mk(new T.CylinderGeometry(r1, r2, h, seg || 20), c, o); m.position.set(x, y, z); return m; }
  function sp(x, y, z, r, c, o) { const m = mk(new T.SphereGeometry(r, 18, 12), c, o); m.position.set(x, y, z); return m; }
  const add = (g, ...a) => { a.forEach(m => g.add(m)); return g; };
  /** 画布贴图 */
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  const texWood = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c9a27a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c49c73' : '#cfa982'; g.fillRect(0, i * 32, w, 31); g.fillStyle = 'rgba(90,60,30,0.25)'; g.fillRect(((i * 97) % 200), i * 32, 1, 31); g.fillRect(((i * 53) % 200) + 30, i * 32, 1, 31); } });
  texWood.wrapS = texWood.wrapT = T.RepeatWrapping;
  const texTile = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e8e7e2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#bdbcb5'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
  texTile.wrapS = texTile.wrapT = T.RepeatWrapping;
  const texTatami = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#c9c48a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,120,60,0.35)'; for (let i = 0; i < h; i += 4) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.fillStyle = '#2f4a2a'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); });
  function floorMat(tex, rx, rz) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, rz); return new T.MeshLambertMaterial({ map: t }); }

  const out = { walls: { 1: [], 2: [] }, boxes: { 1: [], 2: [] }, doors: [], curtains: [], mirrors: [], items: [], spots: {}, lights: [], groups: { 1: null, 2: null, roof: null, out: null }, F2 };
  let G = null, FL = 1;
  /** 碰撞:墙段 */
  const seg = (x0, z0, x1, z1) => out.walls[FL].push([x0, z0, x1, z1]);
  /** 碰撞:家具盒子(xz 范围) */
  const solid = (x0, z0, x1, z1, fl) => out.boxes[fl || FL].push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  /** 可以点击的东西 */
  const item = (obj, kind, data) => { obj.userData.item = { kind, ...(data || {}) }; out.items.push(obj); return obj; };

  /**
   * 墙:从 (x0,z0) 到 (x1,z1),只能是水平或竖直。ops = 开口 [{ a: 开口中心离起点距离, w 宽, k: 'door'|'slide'|'open'|'win'|'floor'|'cross', sill 窗台高, h 高, cur: 窗帘 }]
   * ext: 外墙(外面贴一层外墙板),值 = 外侧方向 +1/−1(相对墙的法线)
   */
  function wall(x0, z0, x1, z1, ops, ext) {
    ops = (ops || []).slice().sort((a, b) => a.a - b.a);
    const y0 = FL === 1 ? -0.25 : F2, top = FL === 1 ? F2 : F2 + H, along = x1 !== x0 ? 'x' : 'z', L = Math.abs(along === 'x' ? x1 - x0 : z1 - z0), dir = Math.sign(along === 'x' ? x1 - x0 : z1 - z0);
    const piece = (s0, s1, ya, yb, c, o, collide) => {
      if (s1 - s0 < 0.005 || yb - ya < 0.005) return;
      const a = Math.min(s0, s1), b = Math.max(s0, s1);
      let m;
      if (along === 'x') m = bx(x0 + dir * (dir > 0 ? a : b), ya, z0 - TH / 2, b - a, yb - ya, TH, c, o);
      else m = bx(x0 - TH / 2, ya, z0 + dir * (dir > 0 ? a : b), TH, yb - ya, b - a, c, o);
      G.add(m);
      if (ext) {   // 外墙板
        const sk = m.clone(); sk.material = mat(0xd9cfbd); if (along === 'x') { sk.scale.z = 0.25; sk.position.z += ext * (TH / 2 + 0.012); } else { sk.scale.x = 0.25; sk.position.x += ext * (TH / 2 + 0.012); } G.add(sk);
      }
      if (collide) { if (along === 'x') seg(x0 + dir * a, z0, x0 + dir * b, z0); else seg(x0, z0 + dir * a, x0, z0 + dir * b); }
      return m;
    };
    const wallC = 0xf3f0e8;
    let s = 0;
    const H2 = top - (FL === 1 ? 0 : F2);   // 楼层地面到墙顶
    const fy = FL === 1 ? 0 : F2;
    ops.forEach(op => {
      const a = op.a - op.w / 2, b = op.a + op.w / 2;
      piece(s, a, y0, top, wallC, null, true);
      const isWin = op.k === 'win' || op.k === 'cross', sill = isWin ? op.sill ?? 0.9 : 0, hh = op.h ?? (isWin ? 1.0 : 2.05);
      if (sill > 0) piece(a, b, y0, fy + sill, wallC, null, true);
      else if (op.k !== 'floor' && op.k !== 'open' && op.k !== 'door' && op.k !== 'slide') piece(a, b, y0, fy + sill, wallC, null, true);
      if (isWin) { /* 窗户算墙(走不过去) */ if (sill <= 0) { if (along === 'x') seg(x0 + dir * a, z0, x0 + dir * b, z0); else seg(x0, z0 + dir * a, x0, z0 + dir * b); } }
      piece(a, b, fy + sill + hh, top, wallC, null, false);
      // 开口中心的世界坐标
      const cx = along === 'x' ? x0 + dir * op.a : x0, cz = along === 'z' ? z0 + dir * op.a : z0, ry = along === 'x' ? 0 : Math.PI / 2;
      opening(op, cx, cz, fy, sill, hh, ry, ext);
      s = b;
    });
    piece(s, L, y0, top, wallC, null, true);
  }
  /** 门 / 窗 / 窗帘 */
  function opening(op, cx, cz, fy, sill, hh, ry, ext) {
    const g = new T.Group(); g.position.set(cx, fy, cz); g.rotation.y = ry; G.add(g);
    const w = op.w, frameC = op.k === 'win' || op.k === 'cross' || op.k === 'floor' ? 0xe8e8e8 : 0x9a7a55;
    // 框
    add(g, bc(-w / 2 - 0.03, sill + hh / 2, 0, 0.06, hh + 0.06, TH + 0.04, frameC), bc(w / 2 + 0.03, sill + hh / 2, 0, 0.06, hh + 0.06, TH + 0.04, frameC), bc(0, sill + hh + 0.03, 0, w + 0.12, 0.06, TH + 0.04, frameC));
    if (sill > 0) add(g, bc(0, sill - 0.02, 0.02, w + 0.16, 0.04, TH + 0.12, frameC));
    if (op.k === 'win' || op.k === 'cross' || op.k === 'floor') {
      const glass = bc(0, sill + hh / 2, 0, w, hh, 0.012, 0xcfe6f5, { op: 0.22, phong: 120 }); g.add(glass);
      if (op.k === 'cross') add(g, bc(0, sill + hh / 2, 0.01, 0.04, hh, 0.03, frameC), bc(0, sill + hh / 2, 0.01, w, 0.04, 0.03, frameC));
      else add(g, bc(0, sill + hh / 2, 0.01, 0.05, hh, 0.04, frameC));
      if (op.k === 'floor') { const pane = bc(w / 4, sill + hh / 2, -0.025, w / 2, hh, 0.02, 0xcfe6f5, { op: 0.2 }); g.add(pane); out.doors.push({ g: pane, x: cx, z: cz, fl: FL, axisLen: w / 2, base: w / 4, open: 0, auto: true, r: 1.2, slideTo: -w / 4 }); }
      if (op.cur) curtain(op, cx, cz, fy, sill, hh, ry, ext);
    } else if (op.k === 'slide' || op.k === 'door') {
      const panelC = op.fusuma ? 0xf1ead6 : 0xb08a5e, panel = bc(0, hh / 2, 0, w, hh, 0.04, panelC); g.add(panel);
      if (op.fusuma) { add(panel, bc(0, 0, 0.025, w * 0.08, hh * 0.08, 0.01, 0x333333)); }
      else add(panel, bc(w * 0.38, 0, 0.03, 0.03, 0.18, 0.02, 0x666666), bc(w * 0.38, 0, -0.03, 0.03, 0.18, 0.02, 0x666666));
      out.doors.push({ g: panel, x: cx, z: cz, fl: FL, base: 0, slideTo: w * 0.92, open: 0, auto: true, r: 1.3 });
    }
  }
  /** 窗帘:左右两片,可以拖动。cur = { c: 颜色, sheer: 是否加白纱 } */
  function curtain(op, cx, cz, fy, sill, hh, ry, ext) {
    const w = op.w + 0.3, top = sill + hh + 0.12, len = op.k === 'floor' ? hh + 0.08 : hh + 0.35, g = new T.Group();
    g.position.set(cx, fy, cz); g.rotation.y = ry; G.add(g);
    const inSide = -(ext || 1);   // 窗帘挂在室内一侧
    add(g, cy(0, top + 0.05, inSide * 0.16, 0.015, 0.015, w + 0.1, 0xb0a48a, 8)).children.slice(-1)[0].rotation.z = Math.PI / 2;
    const layers = [];
    if (op.cur.sheer) layers.push({ c: 0xffffff, op: 0.55, z: inSide * 0.1, sheer: true });
    layers.push({ c: op.cur.c, op: 1, z: inSide * 0.18 });
    layers.forEach(L => {
      for (const side of [-1, 1]) {
        const geo = new T.PlaneGeometry(1, len, 24, 1), p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.5; p.setZ(i, Math.sin(x * Math.PI * 12) * 0.035); p.setX(i, -x * side); }
        geo.computeVertexNormals();
        const m = new T.Mesh(geo, mat(L.c, { op: L.op < 1 ? L.op : undefined, ds: true }));
        m.position.set(side * w / 2, top - len / 2, L.z);
        g.add(m);
        const cu = { m, side, w: w / 2, open: L.sheer ? 0.02 : 0.15, sheer: !!L.sheer, g, color: L.c };
        setCurtain(cu, cu.open); item(m, 'curtain', { cu }); out.curtains.push(cu);
      }
    });
  }
  /** open = 0(全拉开,收在两边)… 1(全拉上) */
  function setCurtain(cu, open) { cu.open = Math.max(0.06, Math.min(1, open)); cu.m.scale.x = cu.w * cu.open; }

  /* ---------------- 平面镜(浴室、洗脸台) ---------------- */
  function mirror(cx, y, cz, w, h, ry) {
    const rt = new T.WebGLRenderTarget(512, Math.round(512 * h / w), { samples: 0 });
    const m = new T.ShaderMaterial({
      uniforms: { tex: { value: rt.texture }, tm: { value: new T.Matrix4() } },
      vertexShader: 'uniform mat4 tm; varying vec4 vUv; void main(){ vUv = tm * modelMatrix * vec4(position,1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tex; varying vec4 vUv; void main(){ vec4 c = texture2DProj(tex, vUv); gl_FragColor = vec4(c.rgb * 0.92 + vec3(0.03,0.04,0.05), 1.0); }'
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m); mesh.position.set(cx, y, cz); mesh.rotation.y = ry; G.add(mesh);
    const frame = bc(cx, y, cz, w + 0.06, h + 0.06, 0.02, 0xd8d8d8); frame.rotation.y = ry; frame.position.add(V(0, 0, 0).set(-Math.sin(ry) * 0.012, 0, -Math.cos(ry) * 0.012)); G.add(frame);
    out.mirrors.push({ mesh, rt, cam: new T.PerspectiveCamera(), fl: FL });
    item(mesh, 'mirror', {});
  }

  /* ---------------- 家具 ---------------- */
  function kitchen() {
    const g = G;
    // 北墙一排橱柜:冰箱 | 台面 + 水槽 | 燃气灶 | 台面
    const fr = new T.Group(); fr.position.set(0.55, 0, 0.42); g.add(fr);
    add(fr, bc(0, 0.9, 0, 0.72, 1.8, 0.7, 0xf2f4f5, { phong: 60 }), bc(0.3, 1.25, 0.36, 0.03, 0.35, 0.03, 0x9aa0a6), bc(0.3, 0.55, 0.36, 0.03, 0.25, 0.03, 0x9aa0a6));
    const door = new T.Group(); door.position.set(-0.36, 0, 0.36); fr.add(door); add(door, bc(0.36, 1.3, 0.02, 0.72, 0.98, 0.04, 0xf7f8f9, { phong: 60 }));
    out.fridge = { g: fr, door, open: 0 }; item(door.children[0], 'fridge'); solid(0.15, 0.05, 0.95, 0.8, 1);
    // 冰箱里的食物(打开门才看得见)
    const food = new T.Group(); food.position.set(0, 0, 0); fr.add(food); out.fridge.food = food;
    [[0x2e7d32, -0.2, 1.5], [0xf9a825, 0, 1.5], [0xc62828, 0.2, 1.5], [0xffffff, -0.15, 1.15], [0xff8a65, 0.12, 1.15], [0x8d6e63, -0.1, 0.8], [0xffcc80, 0.15, 0.8]].forEach(([c, x, y]) => add(food, bc(x, y, 0.2, 0.14, 0.12, 0.14, c)));
    add(g, bx(1.0, 0, 0.05, 4.8, 0.85, 0.62, 0xe9e4da), bx(1.0, 0.85, 0.03, 4.8, 0.04, 0.66, 0x8a8f96, { phong: 80 }));
    add(g, bx(1.7, 0.84, 0.15, 0.8, 0.06, 0.42, 0x9aa3ad, { phong: 120 }), cy(2.1, 1.05, 0.12, 0.015, 0.015, 0.4, 0xb0b6bc, 8));
    // 燃气灶(3 个灶眼,做饭时冒火)
    out.flames = [];
    [[3.65, 0.25], [4.15, 0.25], [3.9, 0.48]].forEach(([x, z]) => { add(g, cy(x, 0.9, z, 0.11, 0.11, 0.02, 0x222222, 16)); const f = cy(x, 0.94, z, 0.07, 0.09, 0.05, 0x3b6dff, 16, { basic: true, op: 0.8 }); f.visible = false; g.add(f); out.flames.push(f); });
    add(g, bx(3.35, 0.86, 0.07, 1.1, 0.03, 0.56, 0x2a2a2a, { phong: 60 }));
    const pan = new T.Group(); pan.position.set(3.65, 0.94, 0.25); add(pan, cy(0, 0.04, 0, 0.14, 0.12, 0.07, 0x3a3a3a, 20), bc(0.25, 0.06, 0, 0.22, 0.02, 0.03, 0x222222)); g.add(pan); out.pan = pan;
    const pot = new T.Group(); pot.position.set(4.15, 0.94, 0.25); add(pot, cy(0, 0.09, 0, 0.13, 0.12, 0.18, 0xb0b6bc, 20, { phong: 80 }), cy(0, 0.19, 0, 0.135, 0.135, 0.02, 0x9aa0a6, 20)); g.add(pot);
    add(g, bx(1.0, 1.55, 0.05, 4.8, 0.7, 0.35, 0xf0ebe0));   // 吊柜
    add(g, bx(3.4, 1.55, 0.05, 1.0, 0.12, 0.5, 0x9aa0a6));  // 抽油烟机
    solid(1.0, 0.05, 5.8, 0.7, 1);
    // 半岛台(朝餐厅的开放式台面)
    add(g, bx(1.2, 0, 1.6, 3.4, 0.88, 0.55, 0xd9cdb6), bx(1.15, 0.88, 1.55, 3.5, 0.04, 0.65, 0xf2efe8, { phong: 60 }));
    solid(1.15, 1.55, 4.65, 2.2, 1);
    // 碗架
    add(g, bx(2.6, 0.9, 0.12, 0.5, 0.18, 0.35, 0xb0b6bc, { op: 0.6 })); out.rack = V(2.85, 1.0, 0.3);
    out.spots.stove = [3.9, 0.95, 1]; out.spots.sink = [2.1, 0.95, 1]; out.spots.fridge = [0.55, 1.25, 1]; out.spots.rack = [2.85, 0.95, 1];
  }
  function dining() {
    const g = G, tx = 3.0, tz = 3.45;
    add(g, bc(tx, 0.72, tz, 1.6, 0.05, 0.9, 0xb08a5e, { phong: 30 }));
    for (const [x, z] of [[-0.72, -0.38], [0.72, -0.38], [-0.72, 0.38], [0.72, 0.38]]) add(g, bc(tx + x, 0.36, tz + z, 0.06, 0.72, 0.06, 0x8a6a45));
    for (const [x, z, r] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, Math.PI], [0.45, 0.75, Math.PI]]) { const c = chair(); c.position.set(tx + x, 0, tz + z); c.rotation.y = r; g.add(c); }
    solid(tx - 0.8, tz - 0.45, tx + 0.8, tz + 0.45, 1);
    // 吊灯
    add(g, cy(tx, 2.25, tz, 0.25, 0.32, 0.22, 0xfff3d6, 24, { em: 0x665533 }), cy(tx, 2.6, tz, 0.005, 0.005, 0.35, 0x333333, 4));
    out.spots.table = [tx, tz, 1]; out.table = { x: tx, z: tz, y: 0.75 };
  }
  function chair() { const g = new T.Group(); add(g, bc(0, 0.44, 0, 0.42, 0.04, 0.42, 0xb08a5e), bc(0, 0.7, 0.19, 0.42, 0.5, 0.04, 0xb08a5e)); for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) add(g, bc(x, 0.22, z, 0.04, 0.44, 0.04, 0x8a6a45)); return g; }
  function living() {
    const g = G;
    // 电视柜 + 电视(东墙)
    add(g, bx(11.45, 0, 5.4, 0.45, 0.45, 2.0, 0x6d5a46));
    const tv = new T.Group(); tv.position.set(11.62, 1.08, 6.4); tv.rotation.y = -Math.PI / 2; g.add(tv);
    add(tv, bc(0, 0, -0.03, 1.46, 0.86, 0.05, 0x111111, { phong: 80 }), bc(0, -0.55, 0.05, 0.3, 0.2, 0.15, 0x222222));
    const scr = new T.Mesh(new T.PlaneGeometry(1.38, 0.78), new T.MeshBasicMaterial({ color: 0x000000 })); scr.position.z = 0.0; tv.add(scr);
    out.tv = { g: tv, screen: scr }; item(scr, 'tv'); solid(11.4, 5.4, 11.95, 7.4, 1);
    // 沙发(朝东看电视)
    const so = new T.Group(); so.position.set(8.3, 0, 6.4); g.add(so);
    add(so, bc(0, 0.22, 0, 0.9, 0.44, 2.2, 0x6f8fae), bc(-0.38, 0.6, 0, 0.18, 0.5, 2.2, 0x6f8fae), bc(0, 0.38, -1.05, 0.9, 0.3, 0.14, 0x6f8fae), bc(0, 0.38, 1.05, 0.9, 0.3, 0.14, 0x6f8fae));
    for (const z of [-0.5, 0.5]) add(so, bc(0.05, 0.5, z, 0.7, 0.12, 0.95, 0x86a5c2));
    solid(7.85, 5.25, 8.75, 7.55, 1); out.spots.sofa = [8.95, 6.4, 1]; out.sofaSeat = V(8.35, 0.5, 6.4);
    // 茶几 + 遥控器
    add(g, bc(9.6, 0.38, 6.4, 0.6, 0.05, 1.1, 0x9a7a55), bc(9.6, 0.18, 6.4, 0.5, 0.36, 1.0, 0x8a6a45));
    const rc = bc(9.55, 0.42, 6.2, 0.06, 0.02, 0.18, 0x222222); g.add(rc); item(rc, 'tvremote'); solid(9.3, 5.85, 9.9, 6.95, 1);
    // 地毯
    add(g, bc(9.4, 0.01, 6.4, 2.4, 0.01, 2.6, 0xe6dcc8));
    // 名画(北墙,楼梯下面的墙上)
    const art = new T.Mesh(new T.PlaneGeometry(1.3, 0.88), new T.MeshLambertMaterial({ map: HouseContent.paintingTex() })); art.position.set(9.0, 1.55, 4.07); g.add(art);
    add(g, bc(9.0, 1.55, 4.05, 1.4, 0.98, 0.03, 0x3a2a1a)); item(art, 'painting');
    // 鸟笼(靠南窗)
    const cage = birdCage(); cage.position.set(11.3, 0, 8.35); g.add(cage); out.cage = cage; solid(10.95, 8.0, 11.65, 8.7, 1);
    out.spots.cage = [10.7, 8.0, 1]; out.spots.tv = [10.2, 6.4, 1];
    // 观叶植物 + 机器人充电座
    add(g, cy(6.6, 0.25, 8.5, 0.2, 0.16, 0.5, 0xe0d8c8, 16)); add(g, sp(6.6, 0.85, 8.5, 0.38, 0x4f8a3a));
    solid(6.35, 8.25, 6.85, 8.75, 1);
    const dock = new T.Group(); dock.position.set(11.55, 0, 4.5); add(dock, bc(0, 0.04, 0, 0.6, 0.08, 0.5, 0xdfe6ee), bc(0.22, 0.4, 0, 0.1, 0.8, 0.4, 0xdfe6ee), bc(0.17, 0.62, 0, 0.02, 0.08, 0.2, 0x2bd96b, { basic: true })); g.add(dock); out.dock = dock;
    out.spots.dock = [11.35, 4.5, 1];
    // 吸顶灯
    add(g, cy(9, 2.82, 6.5, 0.4, 0.4, 0.06, 0xfff6e0, 24, { em: 0x776644 }));
  }
  function birdCage() {
    const g = new T.Group(), R = 0.32, H0 = 0.75, Hc = 0.62;
    add(g, cy(0, 0.37, 0, 0.04, 0.05, 0.74, 0x777777, 8), bc(0, 0.02, 0, 0.5, 0.04, 0.5, 0x777777), cy(0, H0, 0, R + 0.02, R + 0.02, 0.06, 0xe9e2d0, 24));
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; add(g, cy(Math.cos(a) * R, H0 + Hc / 2, Math.sin(a) * R, 0.004, 0.004, Hc, 0xd8d8d8, 4)); }
    const dome = mk(new T.SphereGeometry(R, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xd8d8d8, { op: 0.35, ds: true }); dome.position.y = H0 + Hc; dome.scale.y = 0.5; g.add(dome);
    add(g, cy(0, H0 + Hc + R * 0.5 + 0.05, 0, 0.01, 0.01, 0.1, 0xd8d8d8, 6), cy(0, H0 + 0.3, 0, 0.012, 0.012, 0.6, 0xa0784a, 8));
    g.children.slice(-1)[0].rotation.z = Math.PI / 2;
    // 水杯和食盆
    add(g, cy(-0.18, H0 + 0.08, 0.18, 0.05, 0.04, 0.09, 0x90caf9, 16, { op: 0.7 }), cy(-0.18, H0 + 0.1, 0.18, 0.045, 0.045, 0.01, 0x4fc3f7, 16), cy(0.18, H0 + 0.06, 0.18, 0.06, 0.045, 0.05, 0xffffff, 16), sp(0.18, H0 + 0.09, 0.18, 0.04, 0xd4b06a));
    const door = bc(0, H0 + 0.2, R, 0.16, 0.22, 0.01, 0xd8d8d8, { op: 0.4 }); g.add(door);
    g.userData = { perch: V(0, H0 + 0.31, 0), door, top: H0 + Hc };
    item(g.children[3], 'cage');
    return g;
  }
  function tatami() {
    const g = G;
    // 榻榻米 8 张(和室 x 0–6、z 5.2–9)
    const m = floorMat(texTatami, 1, 1);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const t = new T.Mesh(new T.PlaneGeometry(1.45, 1.85), m); t.rotation.x = -Math.PI / 2; t.position.set(0.1 + 0.75 + i * 1.47, 0.035, 5.3 + 0.925 + j * 1.87); g.add(t); }
    // 矮桌 + 坐垫
    add(g, bc(3.4, 0.33, 7.2, 1.1, 0.04, 0.75, 0x7a4f2a), bc(3.4, 0.16, 7.2, 1.0, 0.3, 0.65, 0x6a4423));
    for (const [x, z] of [[3.4, 6.5], [3.4, 7.9], [2.6, 7.2]]) add(g, bc(x, 0.06, z, 0.55, 0.08, 0.55, 0x9c3b3b));
    solid(2.85, 6.8, 3.95, 7.6, 1);
    // 壁龛(床之间)+ 挂轴
    add(g, bx(4.6, 0, 8.4, 1.3, 0.12, 0.5, 0x6a4423));
    const scroll = new T.Mesh(new T.PlaneGeometry(0.45, 1.2), new T.MeshLambertMaterial({ map: HouseContent.scrollTex() })); scroll.position.set(5.25, 1.35, 8.86); scroll.rotation.y = Math.PI; g.add(scroll); item(scroll, 'scroll');
    // 卡西欧 PX-760 电钢琴(西墙小窗旁边,面朝东)
    const pi = new T.Group(); pi.position.set(0.42, 0, 6.0); pi.rotation.y = Math.PI / 2; g.add(pi);
    add(pi, bc(0, 0.39, -0.02, 1.36, 0.78, 0.04, 0x1c1c1c), bc(-0.66, 0.4, 0.12, 0.04, 0.8, 0.32, 0x1c1c1c), bc(0.66, 0.4, 0.12, 0.04, 0.8, 0.32, 0x1c1c1c));
    add(pi, bc(0, 0.82, 0.12, 1.36, 0.1, 0.36, 0x1c1c1c, { phong: 60 }), bc(0, 0.97, -0.05, 1.36, 0.22, 0.05, 0x1c1c1c, { phong: 60 }), bc(0, 0.06, 0.2, 0.4, 0.04, 0.12, 0x333333));
    const keys = []; out.pianoKeys = keys;
    for (let i = 0; i < 52; i++) { const k = bc(-0.63 + i * (1.26 / 51), 0.885, 0.24, 0.022, 0.02, 0.14, 0xf8f8f8); pi.add(k); keys.push(k); }
    const blacks = {};   // 白键 0 = A0;第 n 个白键后面有没有黑键:B、E 后面没有
    for (let i = 0; i < 51; i++) { const n = i % 7; if (n === 1 || n === 4) continue; blacks[i] = bc(-0.63 + (i + 0.5) * (1.26 / 51), 0.9, 0.21, 0.013, 0.02, 0.085, 0x111111); pi.add(blacks[i]); }
    // midi 音高 → 琴键模型;pressKey(midi, 按下?)
    const WI = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
    out.pressKey = (m, down) => { const o = Math.floor(m / 12) - 1, w = o * 7 + WI[m % 12] - 5, bk = [1, 3, 6, 8, 10].includes(m % 12), k = bk ? blacks[w] : keys[w]; if (k) k.position.y = (bk ? 0.9 : 0.885) - (down ? 0.012 : 0); };
    const lbl = new T.Mesh(new T.PlaneGeometry(0.4, 0.05), new T.MeshBasicMaterial({ map: canvasTex(256, 32, (c, w, h) => { c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ddd'; c.font = 'bold 20px sans-serif'; c.fillText('CASIO  PRIVIA PX-760', 6, 23); }) })); lbl.position.set(-0.4, 1.0, -0.02 + 0.027); pi.add(lbl);
    // 琴凳
    add(g, bc(1.15, 0.24, 6.0, 0.36, 0.06, 0.7, 0x1c1c1c), bc(1.15, 0.12, 6.0, 0.3, 0.24, 0.6, 0x222222));
    solid(0.15, 5.3, 0.75, 6.7, 1); out.piano = pi; item(pi.children[3], 'piano'); out.spots.piano = [1.25, 6.0, 1];
    out.spots.tatami = [3.4, 5.9, 1];
  }
  function washroom() {
    const g = G;
    // 洗脸台 + 镜子(北墙)
    add(g, bx(8.7, 0, -2.15, 1.2, 0.82, 0.55, 0xf2f2f2), bx(8.65, 0.82, -2.18, 1.3, 0.05, 0.62, 0xffffff, { phong: 100 }), cy(9.3, 0.85, -1.9, 0.2, 0.16, 0.05, 0xe0e6ea, 24));
    add(g, cy(9.3, 1.0, -2.08, 0.012, 0.012, 0.25, 0xb0b6bc, 8));
    mirror(9.3, 1.5, -2.13, 1.0, 0.75, 0); solid(8.65, -2.2, 9.95, -1.55, 1);
    out.spots.basin = [9.3, -1.3, 1];
    // 洗衣机
    const wm = new T.Group(); wm.position.set(10.0, 0, 1.3); add(wm, bc(0, 0.45, 0, 0.6, 0.9, 0.6, 0xf5f5f5, { phong: 60 }), cy(0, 0.5, -0.305, 0.2, 0.2, 0.02, 0x8fb7d9, 24)); wm.children[1].rotation.x = Math.PI / 2; g.add(wm);
    out.washer = wm; solid(9.68, 0.98, 10.35, 1.62, 1); out.spots.washer = [9.4, 1.3, 1];
    add(g, bc(9.0, 0.25, 1.4, 0.45, 0.3, 0.35, 0xc9b28a));   // 洗衣篮
    out.basket = g.children.slice(-1)[0];
  }
  function bath() {
    const g = G;
    // 浴缸(靠西墙)+ 水
    add(g, bx(6.08, -0.1, -2.12, 0.85, 0.65, 1.6, 0xf4f6f8, { phong: 100 }), bx(6.16, 0.35, -2.04, 0.69, 0.04, 1.44, 0x7fc8e8, { op: 0.75, phong: 150 }));
    solid(6.05, -2.15, 6.95, -0.5, 1);
    // 北墙镜子 + 淋浴
    mirror(7.6, 1.3, -2.13, 0.5, 0.8, 0); add(g, cy(7.6, 1.95, -2.05, 0.06, 0.06, 0.03, 0xb0b6bc, 12), bc(7.6, 0.25, -1.6, 0.3, 0.25, 0.3, 0xe8e8e8));
    out.spots.bath = [7.5, -1.0, 1];
  }
  function toilet(x, z, ry) {
    const g = new T.Group(); g.position.set(x, FL === 1 ? 0 : F2, z); g.rotation.y = ry; G.add(g);
    add(g, bc(0, 0.2, 0.05, 0.36, 0.4, 0.5, 0xf8f8f8, { phong: 80 }), bc(0, 0.41, 0.07, 0.4, 0.03, 0.48, 0xf0f0f0), bc(0, 0.6, -0.22, 0.42, 0.45, 0.18, 0xf8f8f8, { phong: 80 }));
    add(g, bc(0.3, 0.7, 0.1, 0.12, 0.14, 0.1, 0xdddddd));
    solid(x - 0.25, z - 0.35, x + 0.25, z + 0.35);
  }
  function genkan() {
    const g = G;
    add(g, bx(10.4, -0.24, 0.0, 1.6, 0.02, 2.6, 0x8f8a82));   // 土间(比室内低一阶)
    add(g, bx(11.55, -0.22, 0.08, 0.4, 1.0, 0.75, 0xb08a5e));    // 鞋柜
    solid(11.5, 0.05, 12, 0.85, 1);
    for (let i = 0; i < 3; i++) add(g, bc(10.9 + i * 0.25, -0.17, 2.2, 0.1, 0.08, 0.26, [0x333333, 0xa83232, 0xffffff][i]));
    out.spots.genkan = [10.9, 1.6, 1];
  }
  function stairs1() {
    // 楼梯:x 从 10.0(下,y=0)到 7.2(上,y=F2),z 3.0–4.0;下端平台 x 10.0–10.4
    const g = G, n = 14, x0 = 10.0, x1 = 7.2, run = (x0 - x1) / n, rise = F2 / n;
    for (let i = 0; i < n; i++) add(g, bx(x0 - (i + 1) * run, 0, 3.02, run + 0.01, rise * (i + 1), 0.96, 0xb08a5e));
    add(g, bx(x0, 0, 3.02, 0.4, 0.02, 0.96, 0xb08a5e));
    out.stairs = { x0, x1, z0: 3.0, z1: 4.0 };
    // 扶手
    for (let i = 0; i <= 6; i++) { const x = x0 - i * (x0 - x1) / 6; add(g, cy(x, (i / 6) * F2 + 0.45, 3.9, 0.015, 0.015, 0.9, 0x8a6a45, 6)); }
    const hr = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, Math.hypot(x0 - x1, F2), 8), mat(0x8a6a45)); hr.position.set((x0 + x1) / 2, F2 / 2 + 0.9, 3.9); hr.rotation.z = Math.atan2(x0 - x1, F2); hr.rotation.z = -Math.PI / 2 + Math.atan2(F2, x0 - x1); hr.rotation.z = Math.PI / 2 - Math.atan2(F2, x0 - x1); g.add(hr);
  }
  function study() {
    const g = G, y = F2;
    // 书桌(面朝北窗)+ 椅子 + 台灯
    add(g, bc(10.1, y + 0.72, 0.5, 1.4, 0.04, 0.7, 0x9a7a55), bc(9.45, y + 0.36, 0.5, 0.04, 0.72, 0.65, 0x8a6a45), bc(10.75, y + 0.36, 0.5, 0.04, 0.72, 0.65, 0x8a6a45));
    const c = chair(); c.position.set(10.1, y, 1.15); c.rotation.y = Math.PI; g.add(c); solid(9.4, 0.15, 10.8, 0.85, 2);
    add(g, cy(10.6, y + 0.95, 0.4, 0.012, 0.012, 0.4, 0x333333, 6), cy(10.6, y + 1.16, 0.4, 0.06, 0.1, 0.1, 0xffe9a8, 12, { em: 0x554411 }));
    // 笔记本电脑(点它可以开机上网)
    const lap = new T.Group(); lap.position.set(9.72, y + 0.74, 0.55); lap.rotation.y = 0.15; g.add(lap);
    add(lap, bc(0, 0.01, 0, 0.34, 0.02, 0.24, 0x9aa0a8), bc(0, 0.021, 0.02, 0.29, 0.002, 0.12, 0x2a2d33), bc(0, 0.021, 0.085, 0.09, 0.002, 0.05, 0x7a8088));
    const scrG = new T.Group(); scrG.position.set(0, 0.02, -0.12); scrG.rotation.x = -0.28; lap.add(scrG);
    add(scrG, bc(0, 0.115, 0, 0.34, 0.23, 0.012, 0x9aa0a8));
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 160; const sg = sc.getContext('2d'), gr = sg.createLinearGradient(0, 0, 256, 160); gr.addColorStop(0, '#1e3fb0'); gr.addColorStop(1, '#4fc3f7'); sg.fillStyle = gr; sg.fillRect(0, 0, 256, 160);
    sg.fillStyle = '#fff'; sg.font = 'bold 22px sans-serif'; sg.fillText('💻 点我开机', 60, 88); const st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace;
    const scr = new T.Mesh(new T.PlaneGeometry(0.31, 0.2), new T.MeshBasicMaterial({ map: st })); scr.position.set(0, 0.115, 0.007); scrG.add(scr);
    item(lap, 'laptop'); out.laptop = lap; out.laptopScr = scr;
    out.desk = V(10.1, y + 0.76, 0.5); out.spots.desk = [10.1, 1.25, 2]; out.studyChair = V(10.1, y + 0.45, 1.15);
    // 书架(西墙),书由 HouseContent 填
    const sh = new T.Group(); sh.position.set(8.42, y, 1.2); sh.rotation.y = Math.PI / 2; g.add(sh);
    add(sh, bc(0, 1.0, -0.12, 2.0, 2.0, 0.03, 0x8a6a45), bc(-1.0, 1.0, 0.03, 0.03, 2.0, 0.32, 0x8a6a45), bc(1.0, 1.0, 0.03, 0.03, 2.0, 0.32, 0x8a6a45));
    for (let i = 0; i < 6; i++) add(sh, bc(0, 0.02 + i * 0.39, 0.03, 2.0, 0.025, 0.32, 0x8a6a45));
    solid(8.25, 0.15, 8.62, 2.25, 2); out.shelf = sh; item(sh.children[0], 'shelf'); out.spots.shelf = [8.95, 1.2, 2];
    // 挂钟(南墙内侧,门上方旁边)
    const clock = new T.Group(); clock.position.set(11.0, y + 1.95, 2.33); g.add(clock);
    add(clock, cy(0, 0, 0, 0.22, 0.22, 0.04, 0x5a3b22, 32), cy(0, 0, -0.022, 0.2, 0.2, 0.01, 0xfaf7ee, 32));
    clock.children[0].rotation.x = Math.PI / 2; clock.children[1].rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(clock, bc(Math.sin(a) * 0.17, Math.cos(a) * 0.17, -0.03, i % 3 ? 0.012 : 0.02, i % 3 ? 0.03 : 0.05, 0.005, 0x222222)); clock.children.slice(-1)[0].rotation.z = -a; }
    const hand = (len, w, c) => { const h = new T.Group(); h.position.z = -0.035; add(h, bc(0, len / 2, 0, w, len, 0.006, c)); clock.add(h); return h; };
    out.clock = { g: clock, h: hand(0.1, 0.018, 0x222222), m: hand(0.15, 0.012, 0x222222), s: hand(0.16, 0.004, 0xc62828) };
    item(clock.children[1], 'clock');
  }
  function bedroom(big) {
    const g = G, y = F2;
    if (big) {
      // 双人床 + 床头柜
      add(g, bc(2.4, y + 0.22, 7.2, 1.6, 0.44, 2.1, 0x9a7a55), bc(2.4, y + 0.5, 7.25, 1.5, 0.18, 1.95, 0xffffff), bc(2.4, y + 0.62, 7.6, 1.5, 0.06, 1.2, 0x8fb3d9), bc(2.4, y + 0.66, 6.45, 1.2, 0.12, 0.35, 0xf5f5f5), bc(2.4, y + 0.7, 6.2, 1.6, 0.9, 0.08, 0x8a6a45));
      solid(1.6, 6.15, 3.2, 8.25, 2); out.bigBed = V(2.4, y + 0.66, 7.2);
      // 北侧衣柜(推拉门,里面有挂着的衣服)
      add(g, bx(0.2, y, 4.08, 4.0, 2.3, 0.62, 0xe9e2d2));
      const cl = new T.Group(); g.add(cl); out.closet = { g: cl, rod: [0.4, y + 1.85, 4.4], clothes: [] };
      for (let i = 0; i < 9; i++) { const c = cloth([0x5c7cfa, 0xffffff, 0xe57373, 0x81c784, 0xfff176, 0x8d6e63, 0x90a4ae, 0xf06292, 0x4db6ac][i]); c.position.set(0.5 + i * 0.42, y + 1.85, 4.72); g.add(c); out.closet.clothes.push(c); item(c, 'cloth', { home: c.position.clone() }); }
      add(g, cy(2.2, y + 1.88, 4.6, 0.012, 0.012, 3.9, 0xb0b6bc, 6)); g.children.slice(-1)[0].rotation.z = Math.PI / 2;
      solid(0.2, 4.05, 4.2, 4.55, 2); out.spots.closet = [2.2, 5.0, 2]; out.spots.bigBed = [3.5, 6.0, 2];
    } else {
      add(g, bc(10.8, y + 0.22, 6.0, 1.0, 0.44, 2.0, 0xd8c3a5), bc(10.8, y + 0.5, 6.05, 0.95, 0.16, 1.9, 0xffffff), bc(10.8, y + 0.6, 6.4, 0.95, 0.06, 1.1, 0xf8bbd0), bc(10.8, y + 0.64, 5.25, 0.8, 0.12, 0.3, 0xffffff));
      solid(10.3, 5.0, 11.3, 7.0, 2); out.smallBed = V(10.8, y + 0.64, 6.0);
      add(g, bc(8.8, y + 0.72, 4.45, 1.0, 0.04, 0.55, 0xd8c3a5), bc(8.8, y + 0.36, 4.45, 0.9, 0.7, 0.5, 0xc9b28a)); solid(8.3, 4.15, 9.3, 4.75, 2);
      out.spots.smallBed = [9.3, 6.0, 2];
    }
  }
  /** 一件挂着的衣服(T 恤形状) */
  function cloth(c) {
    const g = new T.Group(), s = new T.Shape();
    s.moveTo(-0.08, 0); s.lineTo(-0.2, -0.08); s.lineTo(-0.24, -0.22); s.lineTo(-0.16, -0.24); s.lineTo(-0.15, -0.62); s.lineTo(0.15, -0.62); s.lineTo(0.16, -0.24); s.lineTo(0.24, -0.22); s.lineTo(0.2, -0.08); s.lineTo(0.08, 0); s.lineTo(-0.08, 0);
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), mat(c)); m.rotation.y = Math.PI / 2; g.add(m);
    add(g, bc(0, 0.04, 0, 0.01, 0.08, 0.3, 0x999999));
    return g;
  }
  /** 院子:草地、苹果树、围栏、停车位(东)、道路(南) */
  function yard(scene) {
    const g = new T.Group(); scene.add(g); out.groups.out = g;
    const grass = new T.Mesh(new T.PlaneGeometry(60, 60), mat(0x7fae5a)); grass.rotation.x = -Math.PI / 2; grass.position.set(6, -0.3, 5); g.add(grass);
    add(g, bx(-1, -0.29, -3.5, 19, 0.02, 16.5, 0x8fbe68));
    add(g, bx(12.2, -0.28, -1, 4.2, 0.03, 7.5, 0x9a9a96), bx(-8, -0.28, 14.2, 34, 0.03, 6, 0x4a4d52));   // 停车位 / 道路
    for (let i = 0; i < 6; i++) add(g, bx(-6 + i * 5, -0.25, 16.9, 2.4, 0.01, 0.15, 0xf2f2e8));
    for (const x0 of [12.3, 16.3]) add(g, bx(x0, -0.25, -0.8, 0.08, 0.01, 7, 0xffffff));
    // 停着的家用车
    const car = CityModels.vehicle('suv'); car.position.set(15.1, -0.28, 2.8); car.rotation.y = Math.PI; g.add(car);
    out.boxes[1].push([14.15, 0.65, 16.05, 4.95]);   // 车占的地方,人走不过去
    // 围栏
    const fence = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25); for (let i = 0; i <= n; i++) add(g, bc(x0 + (x1 - x0) * i / n, 0.25, z0 + (z1 - z0) * i / n, 0.06, 1.1, 0.06, 0xe9e2d0)); add(g, bc((x0 + x1) / 2, 0.7, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.06, 0.06, Math.abs(z1 - z0) + 0.06, 0xe9e2d0)); };
    fence(-1, 13.6, 11.8, 13.6); fence(-1, -3.4, -1, 13.6); fence(-1, -3.4, 12.0, -3.4);
    // 两棵苹果树:客厅窗外约 1 米(分枝多),和室窗外约 2 米(笔直)
    out.trees = [appleTree(9.2, 10.55, true), appleTree(3.0, 11.3, false)];
    out.trees.forEach(t => g.add(t));
    // 门口小路
    add(g, bx(12.0, -0.27, 0.9, 0.9, 0.03, 1.0, 0xb8b2a6));
  }
  function appleTree(x, z, branchy) {
    const g = new T.Group(); g.position.set(x, -0.3, z);
    const bark = 0x6b4a2e, leaf = [0x4f8a3a, 0x5c9a44, 0x6aa84f];
    add(g, cy(0, branchy ? 0.75 : 1.0, 0, 0.11, 0.16, branchy ? 1.5 : 2.0, bark, 10));
    const br = (a, tilt, len, y) => { const b = cy(0, 0, 0, 0.05, 0.08, len, bark, 8); b.geometry = b.geometry.clone(); b.geometry.translate(0, len / 2, 0); b.position.set(0, y, 0); b.rotation.set(0, a, tilt); g.add(b); const tip = V(0, len, 0).applyEuler(b.rotation).add(b.position); return tip; };
    const tips = [];
    if (branchy) { for (let i = 0; i < 6; i++) tips.push(br(i * 1.05, 0.85 + (i % 2) * 0.25, 1.1 + (i % 3) * 0.15, 0.9 + (i % 3) * 0.2)); tips.push(V(0, 2.1, 0)); }
    else { add(g, cy(0, 2.6, 0, 0.07, 0.1, 1.4, bark, 8)); tips.push(V(0, 3.3, 0), V(0.4, 2.8, 0.2), V(-0.35, 2.6, -0.2)); }
    tips.forEach((t, i) => { const c = mk(new T.IcosahedronGeometry(branchy ? 0.75 : 0.85, 1), leaf[i % 3], { flat: true }); c.position.copy(t); g.add(c); for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, r = branchy ? 0.65 : 0.75; add(g, sp(t.x + Math.cos(a) * r * 0.8, t.y - 0.2 + (k % 2) * 0.3, t.z + Math.sin(a) * r * 0.8, 0.06, 0xd32f2f)); } });
    out.boxes[1].push([x - 0.25, z - 0.25, x + 0.25, z + 0.25]);
    return g;
  }
  /** 屋顶(上帝视角时可以隐藏) */
  function roof(scene) {
    const g = new T.Group(); scene.add(g); out.groups.roof = g;
    const y = F2 + H, ov = 0.5, W = 12 + ov * 2, D = 9 + ov * 2, h = 2.0, c = 0x3d4148;
    const s = new T.Shape(); s.moveTo(-D / 2, 0); s.lineTo(D / 2, 0); s.lineTo(0, h); s.lineTo(-D / 2, 0);
    const geo = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); geo.translate(0, 0, -W / 2); geo.rotateY(Math.PI / 2);
    const m = new T.Mesh(geo, mat(c, { phong: 20 })); m.position.set(6, y + 0.14, 4.5); g.add(m);
    add(g, bx(-ov, y + 0.025, -ov, W, 0.12, D, 0x2f3338));
    // 附属屋(浴室、洗面所)的单坡屋顶
    const r2 = bx(5.8, F2 - 0.1, -2.5, 4.8, 0.14, 2.6, c); r2.rotation.x = -0.12; g.add(r2);
    // 阳台
    out.balcony = { x0: 0.4, x1: 11.6, z0: 9.0, z1: 10.3 };
  }

  function build(scene) {
    // ===== 1 楼 =====
    G = new T.Group(); scene.add(G); out.groups[1] = G; FL = 1;
    const fm = floorMat(texWood, 6, 4.5), fl1 = new T.Mesh(new T.PlaneGeometry(12, 9), fm); fl1.rotation.x = -Math.PI / 2; fl1.position.set(6, 0.001, 4.5); G.add(fl1);
    const tile = floorMat(texTile, 4.2, 4); { const tm = new T.Mesh(new T.PlaneGeometry(4.4, 4.0), tile); tm.position.set(8.2, 0.004, -0.2); tm.rotation.x = -Math.PI / 2; G.add(tm); }
    add(G, bx(6, -0.3, -2.2, 4.4, 0.3, 2.2, 0xdedcd4));
    add(G, bx(-0.2, -0.3, -0.2, 12.4, 0.3, 9.4, 0xa9a49a));   // 基础
    // 外墙
    wall(0, 0, 6, 0, [{ a: 2.1, w: 1.2, k: 'win', sill: 1.05, h: 0.8 }], -1);
    wall(6, 0, 6, -2.2, [{ a: 1.2, w: 0.6, k: 'win', sill: 1.45, h: 0.5 }], -1);             // 浴室西侧小窗
    wall(6, -2.2, 10.4, -2.2, [{ a: 1.6, w: 0.5, k: 'win', sill: 1.8, h: 0.4 }], -1);
    wall(10.4, -2.2, 10.4, 0, [], 1);
    wall(10.4, 0, 12, 0, [], -1);
    wall(12, 0, 12, 9, [{ a: 1.4, w: 0.95, k: 'door' }, { a: 3.5, w: 0.5, k: 'win', sill: 1.5, h: 0.5 }, { a: 8.0, w: 1.0, k: 'win', sill: 0.9, h: 1.1 }], 1);
    wall(0, 9, 12, 9, [{ a: 3.0, w: 2.6, k: 'floor', cur: { c: 0xbfe3c0, sheer: true } }, { a: 9.0, w: 3.2, k: 'floor', cur: { c: 0xb7d6f2, sheer: true } }], 1);
    wall(0, 0, 0, 9, [{ a: 3.3, w: 1.2, k: 'win', sill: 0.9, h: 1.0 }, { a: 7.3, w: 0.7, k: 'win', sill: 1.0, h: 0.7, cur: { c: 0xbfe3c0 } }], -1);
    // 内墙
    wall(8.2, -2.2, 8.2, 0, [{ a: 1.2, w: 0.75, k: 'slide' }]);         // 浴室 | 洗面所
    wall(6, 0, 8.2, 0, []);                                              // 浴室南墙
    wall(8.2, 1.8, 10.4, 1.8, [{ a: 1.1, w: 0.8, k: 'slide' }]);         // 洗面所门(走廊北侧)
    wall(8.2, 0, 8.2, 1.8, []); wall(7.0, 0, 7.0, 1.8, []);
    wall(7.0, 1.8, 8.2, 1.8, [{ a: 0.6, w: 0.7, k: 'door' }]);           // 厕所
    wall(6.0, 1.8, 7.0, 1.8, [{ a: 0.5, w: 0.6, k: 'door' }]);           // 储物间
    wall(6.0, 0, 6.0, 1.8, []);
    wall(10.4, 0, 10.4, 1.8, []);
    wall(6.0, 1.8, 6.0, 3.0, [{ a: 0.6, w: 1.0, k: 'slide' }]);          // 走廊 → 餐厅的推拉门
    wall(6.0, 3.0, 10.4, 3.0, [{ a: 0.6, w: 0.7, k: 'door' }, { a: 4.1, w: 0.62, k: 'open' }]);   // 走廊南侧:楼梯下储物、楼梯口
    wall(6.0, 3.0, 6.0, 4.0, []); wall(7.2, 3.0, 7.2, 4.0, []);
    wall(6.0, 4.0, 12, 4.0, []);                                         // 楼梯 | 客厅
    wall(10.4, 3.0, 12, 3.0, []); wall(10.4, 3.0, 10.4, 4.0, []);
    wall(0, 5.2, 6.0, 5.2, [{ a: 4.0, w: 1.6, k: 'slide', fusuma: true }]);   // 餐厅 | 和室
    wall(6.0, 5.2, 6.0, 9.0, [{ a: 1.2, w: 1.8, k: 'slide', fusuma: true }]);   // 和室 | 客厅
    kitchen(); dining(); living(); tatami(); washroom(); bath(); genkan(); stairs1();
    toilet(7.6, 0.55, 0);
    out.spots.toilet1 = [7.6, 1.3, 1];
    // 1 楼天花板
    out.groups.ceil1 = new T.Group(); G.add(out.groups.ceil1);   // 一楼天花板,楼梯口留空
    [[0, 0, 12, 3.0], [0, 3.0, 7.2, 1.0], [10.4, 3.0, 1.6, 1.0], [0, 4.0, 12, 5.0]].forEach(([x, z, w, d]) => out.groups.ceil1.add(bx(x, F2 - 0.3, z, w, 0.02, d, 0xfaf8f2)));
    // ===== 2 楼 =====
    G = new T.Group(); scene.add(G); out.groups[2] = G; FL = 2;
    const fm2 = floorMat(texWood, 6, 4.5);
    // 楼板(楼梯口 x 7.2–10.4、z 3.0–4.0 留空)
    const slab = (x0, z0, x1, z1) => { const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), fm2); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, F2 + 0.001, (z0 + z1) / 2); G.add(m); add(G, bx(x0, F2 - 0.3, z0, x1 - x0, 0.3, z1 - z0, 0xe6e0d4)); };
    slab(0, 0, 12, 3.0); slab(0, 3.0, 7.2, 4.0); slab(10.4, 3.0, 12, 4.0); slab(0, 4.0, 12, 9.0);
    // 外墙
    wall(0, 0, 12, 0, [{ a: 2.0, w: 0.8, k: 'win', sill: 1.0, h: 0.8 }, { a: 6.0, w: 1.6, k: 'win', sill: 0.9, h: 1.2 }, { a: 10.1, w: 2.4, k: 'win', sill: 0.8, h: 1.3, cur: { c: 0xd9cbb0 } }], -1);
    wall(12, 0, 12, 9, [{ a: 0.42, w: 0.45, k: 'cross', sill: 1.0, h: 0.45 }, { a: 0.94, w: 0.45, k: 'cross', sill: 1.0, h: 0.45 }, { a: 1.46, w: 0.45, k: 'cross', sill: 1.0, h: 0.45 }, { a: 1.98, w: 0.45, k: 'cross', sill: 1.0, h: 0.45 }, { a: 3.2, w: 0.45, k: 'win', sill: 1.4, h: 0.45 }, { a: 6.5, w: 0.8, k: 'win', sill: 1.0, h: 0.8, cur: { c: 0xf8c8dc } }], 1);
    wall(0, 9, 12, 9, [{ a: 3.1, w: 2.6, k: 'floor', cur: { c: 0xe8e0d0, sheer: true } }, { a: 9.1, w: 2.6, k: 'floor', cur: { c: 0xe8e0d0, sheer: true } }], 1);
    wall(0, 0, 0, 9, [{ a: 2.0, w: 0.6, k: 'win', sill: 1.2, h: 0.6 }, { a: 6.6, w: 1.4, k: 'win', sill: 0.9, h: 1.1, cur: { c: 0xfff3b0 } }], -1);
    // 内墙
    wall(4.0, 0, 4.0, 3.0, [{ a: 2.2, w: 0.8, k: 'door' }]);                  // 储藏室
    wall(0, 4.0, 6.2, 4.0, [{ a: 5.4, w: 0.8, k: 'door' }]);                  // 大卧室门
    wall(6.2, 4.0, 12, 4.0, [{ a: 0.5, w: 0.8, k: 'door' }]);                 // 小卧室门
    wall(6.2, 4.0, 6.2, 9.0, []);
    wall(8.2, 0, 8.2, 2.4, []); wall(8.2, 2.4, 12, 2.4, [{ a: 0.8, w: 0.8, k: 'door' }]);   // 书房
    wall(10.4, 2.4, 10.4, 4.0, [{ a: 0.35, w: 0.6, k: 'door' }]);             // 2 楼厕所(书房和东卧室之间)
    // 楼梯口栏杆
    for (let i = 0; i <= 16; i++) add(G, cy(7.2 + i * 0.2, F2 + 0.45, 3.0, 0.012, 0.012, 0.9, 0x8a6a45, 6));
    add(G, bx(7.2, F2 + 0.88, 2.98, 3.2, 0.05, 0.05, 0x8a6a45)); out.walls[2].push([7.2, 3.0, 10.4, 3.0]);
    study(); bedroom(true); bedroom(false); toilet(11.2, 3.5, -Math.PI / 2);
    out.spots.toilet2 = [10.0, 2.7, 2]; out.spots.hall2 = [5.5, 1.5, 2]; out.spots.landing = [6.6, 3.5, 2];
    // 阳台
    add(G, bx(0.4, F2 - 0.15, 9.0, 11.2, 0.15, 1.3, 0xd8d2c6));
    for (let i = 0; i <= 56; i++) add(G, cy(0.4 + i * 0.2, F2 + 0.5, 10.28, 0.012, 0.012, 1.0, 0xe9e9e9, 6));
    add(G, bx(0.4, F2 + 0.98, 10.25, 11.2, 0.05, 0.06, 0xe9e9e9));
    out.walls[2].push([0.4, 10.3, 11.6, 10.3], [0.4, 9.0, 0.4, 10.3], [11.6, 9.0, 11.6, 10.3]);
    // 晾衣杆
    for (const x of [1.0, 11.0]) add(G, cy(x, F2 + 1.0, 9.65, 0.02, 0.02, 2.0, 0xb0b6bc, 8));
    add(G, cy(6.0, F2 + 1.9, 9.65, 0.02, 0.02, 10, 0xb0b6bc, 8)); G.children.slice(-1)[0].rotation.z = Math.PI / 2;
    out.pole = { y: F2 + 1.9, z: 9.65, x0: 1.4, x1: 10.6 }; out.spots.balcony = [6.0, 9.6, 2]; out.spots.bal1 = [3.1, 9.55, 2]; out.spots.bal2 = [9.1, 9.55, 2];
    // 2 楼天花板
    out.groups.ceil2 = bx(0, F2 + H, 0, 12, 0.02, 9, 0xfaf8f2); G.add(out.groups.ceil2);
    roof(scene); yard(scene);
    // 灯光(每层几盏点光源)
    [[3, 2.4, 3.2, 1], [9, 2.4, 6.5, 1], [3, 2.4, 7, 1], [9, 2.4, 0, 1], [3, F2 + 2.3, 6.5, 2], [9, F2 + 2.3, 6.5, 2], [10, F2 + 2.3, 1.2, 2], [6, F2 + 2.3, 1.5, 2]].forEach(([x, y, z, f]) => { const l = new T.PointLight(0xfff1d8, 0, 9, 1.5); l.position.set(x, y, z); scene.add(l); out.lights.push({ l, f }); });
    return out;
  }
  return { build, setCurtain, cloth, F2, mat, bc, bx, cy, sp, canvasTex };
})();
