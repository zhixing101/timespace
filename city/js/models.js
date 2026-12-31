/**
 * city/js/models.js — 城市漫游的 3D 模型(全部用基本几何体拼出来,不需要模型文件)
 * 依赖:lib/three.min.js、lib/ts3d.js
 * 提供(全局 CityModels):
 *   vehicle(id)            交通工具 + 骑手。车头朝 +z;group.userData.anim(t, 速度米每秒) 让腿/轮子动起来
 *   landmark(L, city)      景点模型,原点在景点中心,y = 0 为地面;返回 { g: 组, h: 高度 }
 *   roof / pagoda / torii / tree  … 公共小部件
 * 单位:米。
 */
const CityModels = (function () {
  const T = THREE, M = TS3D.mat;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function mesh(geo, color, o) { const m = new T.Mesh(geo, typeof color === 'object' && color.isMaterial ? color : M(color, o)); return m; }
  function at(m, x, y, z, ry) { m.position.set(x || 0, y || 0, z || 0); if (ry) m.rotation.y = ry; return m; }
  const box = (w, h, d, c, x, y, z, o) => at(mesh(new T.BoxGeometry(w, h, d), c, o), x, (y || 0) + h / 2, z);
  const cyl = (rt, rb, h, c, x, y, z, seg, o) => at(mesh(new T.CylinderGeometry(rt, rb, h, seg || 16), c, o), x, (y || 0) + h / 2, z);
  const sph = (r, c, x, y, z, o) => at(mesh(new T.SphereGeometry(r, 16, 12), c, o), x, y, z);
  const add = (g, ...ms) => { ms.forEach(m => g.add(m)); return g; };

  /* ---------- 公共部件 ---------- */
  /** 东亚式屋顶(四角微微上翘):宽 w、深 d、高 h,底部在 y */
  const _roofGeo = {};
  function roofGeo(sides) {
    if (_roofGeo[sides]) return _roofGeo[sides];
    const pts = [V(0.001, 1, 0), V(0.25, 0.72, 0), V(0.55, 0.36, 0), V(0.85, 0.1, 0), V(1.0, 0.0, 0), V(1.02, -0.04, 0)].map(p => new T.Vector2(p.x, p.y)).reverse();
    const g = new T.LatheGeometry(pts, sides); g.rotateY(Math.PI / sides);
    if (sides === 4) g.scale(Math.SQRT2, 1, Math.SQRT2);
    g.computeVertexNormals(); return (_roofGeo[sides] = g);
  }
  function roof(w, h, d, c, y, sides) {
    const m = mesh(roofGeo(sides || 4), c || 0x3b3f46, { flat: true });
    m.scale.set(w / 2, h, d / 2); m.position.y = y; return m;
  }
  /** 一座东亚殿堂:台基 + 柱身 + 屋顶 */
  function hall(w, d, h, wall, roofC, o) {
    o = o || {}; const g = new T.Group();
    add(g, box(w + 2, 1, d + 2, o.base || 0xbfb6a8), box(w, h, d, wall, 0, 1, 0));
    if (o.cols) for (let i = 0; i <= 6; i++) add(g, cyl(0.35, 0.35, h, o.cols, -w / 2 + i * w / 6, 1, d / 2 + 0.3, 8));
    add(g, roof(w * 1.35, h * 0.9, d * 1.45, roofC, h + 1));
    if (o.two) { add(g, box(w * 0.7, h * 0.6, d * 0.7, wall, 0, h + 1 + h * 0.3, 0)); add(g, roof(w * 0.95, h * 0.7, d * 1.0, roofC, h * 1.9 + 1)); }
    return g;
  }
  /** 塔:层数 tiers、边数 sides(4=日式五重塔、8=中式八角塔)、总高 h */
  function pagoda(tiers, sides, h, wall, roofC, o) {
    o = o || {}; const g = new T.Group(), th = h * 0.82 / tiers; let y = 0, r = o.r || h * 0.13;
    add(g, cyl(r * 1.4, r * 1.5, 2, 0xb8b0a0, 0, 0, 0, sides));
    y = 2;
    for (let i = 0; i < tiers; i++) {
      const rr = r * (1 - i * 0.07);
      add(g, cyl(rr, rr, th * 0.62, wall, 0, y, 0, sides));
      const rf = roof(rr * 2 * (sides === 4 ? 1.75 : 1.6), th * 0.42, rr * 2 * (sides === 4 ? 1.75 : 1.6), roofC, y + th * 0.6, sides); add(g, rf);
      y += th;
    }
    add(g, cyl(0.25, 0.35, h - y, o.spire || 0xc8a64a, 0, y, 0, 8));
    for (let k = 0; k < 6; k++) add(g, at(mesh(new T.TorusGeometry(0.9, 0.15, 6, 12), o.spire || 0xc8a64a), 0, y + 1 + k * (h - y) * 0.11, 0)).children.slice(-1)[0].rotation.x = Math.PI / 2;
    return g;
  }
  /** 鸟居 */
  function torii(w, h, c) {
    const g = new T.Group(); c = c || 0xd8452b;
    add(g, cyl(w * 0.05, w * 0.06, h, c, -w * 0.4, 0, 0, 10), cyl(w * 0.05, w * 0.06, h, c, w * 0.4, 0, 0, 10));
    add(g, box(w * 1.2, h * 0.08, w * 0.1, 0x222222, 0, h * 0.95, 0), box(w * 0.98, h * 0.06, w * 0.08, c, 0, h * 0.75, 0));
    return g;
  }
  /** 树:kind = 'round' | 'pine' | 'sakura' | 'willow' | 'bamboo' */
  function tree(kind, s) {
    s = s || 1; const g = new T.Group();
    if (kind === 'bamboo') { for (let i = 0; i < 5; i++) add(g, cyl(0.06 * s, 0.08 * s, 14 * s * (0.7 + i * 0.08), 0x6f9a3c, (i % 3 - 1) * 0.5, 0, ((i * 7) % 3 - 1) * 0.5, 6)); return g; }
    add(g, cyl(0.25 * s, 0.35 * s, 3 * s, 0x6b4a2e, 0, 0, 0, 6));
    if (kind === 'pine') add(g, at(mesh(new T.ConeGeometry(2.4 * s, 6 * s, 7), 0x2f5d34, { flat: true }), 0, 5.5 * s, 0));
    else if (kind === 'willow') { const m = at(mesh(new T.ConeGeometry(2.6 * s, 6 * s, 9, 1, true), 0x8fbf4a, { side: T.DoubleSide }), 0, 4 * s, 0); m.rotation.x = Math.PI; add(g, m, sph(1.6 * s, 0x8fbf4a, 0, 6.6 * s, 0)); }
    else add(g, at(mesh(new T.IcosahedronGeometry(2.4 * s, 0), kind === 'sakura' ? 0xf4b6c9 : 0x4f8a3a, { flat: true }), 0, 4.2 * s, 0));
    return g;
  }
  /** 很多树用实例化网格(性能好)。pts = [[x, z, 缩放], …] */
  function forest(pts, kind, colors) {
    const g = new T.Group(), n = pts.length; if (!n) return g;
    const trunk = new T.InstancedMesh(new T.CylinderGeometry(0.25, 0.35, 3, 5), M(0x6b4a2e), n);
    const crownGeo = kind === 'pine' ? new T.ConeGeometry(2.4, 6, 6) : kind === 'bamboo' ? new T.CylinderGeometry(0.16, 0.2, 1, 5) : new T.IcosahedronGeometry(2.4, 0);
    const crown = new T.InstancedMesh(crownGeo, M(0xffffff, { flat: true }), n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), col = new T.Color();
    pts.forEach((p, i) => {
      const s = p[2] || 1;
      if (kind === 'bamboo') { m4.compose(V(p[0], 0, p[1]), q, V(0.01, 0.01, 0.01)); trunk.setMatrixAt(i, m4); const hh = 12 * s; m4.compose(V(p[0], hh / 2, p[1]), q.setFromAxisAngle(V(1, 0, 0), (p[3] || 0)), V(s, hh, s)); crown.setMatrixAt(i, m4); q.identity(); }
      else { m4.compose(V(p[0], 1.5 * s, p[1]), q, V(s, s, s)); trunk.setMatrixAt(i, m4); m4.compose(V(p[0], (kind === 'pine' ? 5.5 : 4.2) * s, p[1]), q, V(s, s * (kind === 'pine' ? 1 : 0.9), s)); crown.setMatrixAt(i, m4); }
      col.setHex((colors || [0x4f8a3a])[i % (colors || [1]).length]); col.offsetHSL(0, 0, (Math.sin(i * 12.9) * 0.06)); crown.setColorAt(i, col);
    });
    trunk.instanceMatrix.needsUpdate = crown.instanceMatrix.needsUpdate = true;
    return add(g, trunk, crown);
  }
  function scatter(n, rx, rz, seed, avoid) {   // 在椭圆里随机撒点
    const r = TS3D.rng(seed), out = [];
    for (let i = 0; i < n * 3 && out.length < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = Math.cos(a) * rx * d, z = Math.sin(a) * rz * d;
      if (avoid && avoid(x, z)) continue; out.push([x, z, 0.7 + r() * 0.6]);
    }
    return out;
  }
  function water(w, d, round) {
    const g = round ? new T.CircleGeometry(1, 40) : new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const m = mesh(g, 0x3d7fa8, { phong: true, shininess: 90 }); m.scale.set(round ? w / 2 : w, 1, round ? d / 2 : d); m.position.y = 0.15; return m;
  }
  function ground(w, d, c, round) {
    const g = round ? new T.CircleGeometry(1, 40) : new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const m = mesh(g, c); m.scale.set(round ? w / 2 : w, 1, round ? d / 2 : d); m.position.y = 0.08; return m;
  }
  /** 格子纹理(铁塔的钢架、窗户等) */
  const _tex = {};
  function lattice(c1, c2) {
    const k = c1 + '/' + c2; if (_tex[k]) return _tex[k];
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.strokeStyle = c1; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.lineWidth = 3; g.stroke();
    if (c2) { g.fillStyle = c2; g.fillRect(0, 0, 64, 4); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return (_tex[k] = t);
  }
  function latticeMat(color, rx, ry) {
    const t = lattice(color).clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    return new T.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.4, side: T.DoubleSide });
  }

  /* ---------- 人 ---------- */
  function person(shirt, pants, o) {
    o = o || {}; const g = new T.Group(), skin = 0xf1c9a5;
    const legL = new T.Group(), legR = new T.Group(), armL = new T.Group(), armR = new T.Group();
    add(legL, box(0.16, 0.85, 0.18, pants, 0, -0.85, 0)); add(legR, box(0.16, 0.85, 0.18, pants, 0, -0.85, 0));
    legL.position.set(-0.1, 0.9, 0); legR.position.set(0.1, 0.9, 0);
    add(armL, box(0.12, 0.65, 0.14, shirt, 0, -0.65, 0)); add(armR, box(0.12, 0.65, 0.14, shirt, 0, -0.65, 0));
    armL.position.set(-0.26, 1.45, 0); armR.position.set(0.26, 1.45, 0);
    add(g, legL, legR, armL, armR, box(0.42, 0.6, 0.24, shirt, 0, 0.88, 0), sph(0.14, skin, 0, 1.62, 0));
    if (o.helmet) add(g, sph(0.17, o.helmet, 0, 1.66, 0)); else add(g, at(mesh(new T.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x2a1d14), 0, 1.64, -0.01));
    g.userData = { legL, legR, armL, armR };
    if (o.sit) { legL.rotation.x = legR.rotation.x = -1.4; }
    return g;
  }
  function walkAnim(p, t, amp) { const a = Math.sin(t) * amp; p.userData.legL.rotation.x = a; p.userData.legR.rotation.x = -a; p.userData.armL.rotation.x = -a * 0.8; p.userData.armR.rotation.x = a * 0.8; }
  function wheel(r, w, c) { const m = mesh(new T.CylinderGeometry(r, r, w, 18), c || 0x222222); m.rotation.z = Math.PI / 2; const hub = mesh(new T.CylinderGeometry(r * 0.45, r * 0.45, w * 1.05, 8), 0xbbbbbb); hub.rotation.z = Math.PI / 2; const g = new T.Group(); add(g, m, hub); return g; }
  function spokeWheel(r, c) {
    const g = new T.Group(); const t = mesh(new T.TorusGeometry(r, r * 0.07, 6, 24), c || 0x222222); t.rotation.y = Math.PI / 2; g.add(t);
    for (let i = 0; i < 8; i++) { const s = mesh(new T.CylinderGeometry(0.015 + r * 0.02, 0.015 + r * 0.02, r * 2, 4), 0x999999); s.rotation.x = i * Math.PI / 8; g.add(s); }
    return g;
  }
  /** 四足动物(马 / 牛) */
  function quad(o) {
    const g = new T.Group(), legs = [];
    add(g, at(mesh(new T.CapsuleGeometry(o.bw, o.bl, 4, 10), o.c), 0, o.lh + o.bw, 0)).children[0].rotation.x = Math.PI / 2;
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const l = new T.Group(); add(l, box(o.lw, o.lh, o.lw, o.lc || o.c, 0, -o.lh, 0)); l.position.set(x * o.bw * 0.55, o.lh + o.bw * 0.4, z * o.bl * 0.45); g.add(l); legs.push(l);
    }
    const neck = at(mesh(new T.CylinderGeometry(o.bw * 0.45, o.bw * 0.6, o.nl, 8), o.c), 0, o.lh + o.bw + o.nl * 0.35, o.bl * 0.55 + o.nl * 0.25); neck.rotation.x = o.nk; g.add(neck);
    const head = box(o.bw * 0.7, o.bw * 0.7, o.hl, o.c, 0, o.lh + o.bw + o.nl * 0.55, o.bl * 0.55 + o.nl * 0.45 + o.hl * 0.3); g.add(head);
    if (o.horn) add(g, box(o.bw * 1.6, 0.08, 0.08, 0xe8dcc0, 0, head.position.y + o.bw * 0.4, head.position.z - o.hl * 0.3));
    if (o.mane) add(g, box(0.08, o.bw * 0.6, o.nl * 0.9, o.mane, 0, o.lh + o.bw + o.nl * 0.6, o.bl * 0.55 + o.nl * 0.15));
    const tail = box(0.1, o.bw * 1.4, 0.1, o.mane || o.c, 0, o.lh + o.bw * 0.2, -o.bl * 0.62); g.add(tail);
    g.userData.legs = legs; return g;
  }
  function quadAnim(q, t, amp) { const L = q.userData.legs; L[0].rotation.x = L[3].rotation.x = Math.sin(t) * amp; L[1].rotation.x = L[2].rotation.x = -Math.sin(t) * amp; }

  /* ---------- 交通工具 ---------- */
  function vehicle(id) {
    const g = new T.Group(); let anim = () => {};
    const spin = (ws, d) => ws.forEach(w => { w.rotation.x += d; });
    if (id === 'walk') {
      const p = person(0x3a7bd5, 0x2a2f45); g.add(p);
      anim = (t, v, dt) => walkAnim(p, t * 7, v > 0.05 ? 0.6 : 0);
    } else if (id === 'horse') {
      const h = quad({ c: 0x8a5a33, bw: 0.42, bl: 1.3, lh: 1.0, lw: 0.14, nl: 0.9, nk: -0.6, hl: 0.6, mane: 0x2a1a10 }); g.add(h);
      add(g, box(0.7, 0.12, 0.6, 0x5a2d16, 0, 1.85, 0));
      const p = person(0xb33a3a, 0x2a2f45, { sit: true }); p.position.set(0, 1.1, -0.1); g.add(p);
      anim = (t, v) => { quadAnim(h, t * 9, v > 0.05 ? 0.55 : 0); p.position.y = 1.1 + (v > 0.05 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0); };
    } else if (id === 'bike') {
      const w1 = spokeWheel(0.34), w2 = spokeWheel(0.34); w1.position.set(0, 0.34, 0.55); w2.position.set(0, 0.34, -0.55); add(g, w1, w2);
      const fr = (a, b, c) => { const d = b.clone().sub(a), m = mesh(new T.CylinderGeometry(0.025, 0.025, d.length(), 5), c || 0x1f8f6a); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(m); };
      fr(V(0, 0.34, -0.55), V(0, 0.75, -0.1)); fr(V(0, 0.75, -0.1), V(0, 0.8, 0.45)); fr(V(0, 0.34, 0.55), V(0, 0.95, 0.45)); fr(V(0, 0.34, -0.55), V(0, 0.4, 0)); fr(V(0, 0.4, 0), V(0, 0.75, -0.1)); fr(V(-0.25, 0.97, 0.45), V(0.25, 0.97, 0.45), 0x333333);
      const p = person(0xf0a020, 0x2a2f45); p.position.set(0, 0.0, -0.05); p.userData.armL.rotation.x = p.userData.armR.rotation.x = -1.0; g.add(p);
      anim = (t, v, dt) => { spin([w1, w2], v * dt / 0.34); const a = Math.sin(t * 6); p.userData.legL.rotation.x = -0.9 + a * 0.5; p.userData.legR.rotation.x = -0.9 - a * 0.5; };
    } else if (id === 'ox') {
      const ox = quad({ c: 0x3a2a20, bw: 0.55, bl: 1.4, lh: 0.75, lw: 0.2, nl: 0.5, nk: -1.2, hl: 0.6, horn: true }); ox.position.z = 2.2; g.add(ox);
      const ws = [spokeWheel(1.0, 0x3b2a1a), spokeWheel(1.0, 0x3b2a1a)]; ws[0].position.set(-1.0, 1.0, -0.3); ws[1].position.set(1.0, 1.0, -0.3); add(g, ...ws);
      add(g, box(1.7, 1.4, 2.4, 0x2b2b2b, 0, 0.9, -0.3), box(1.9, 0.15, 2.7, 0x1a1a1a, 0, 2.3, -0.3), box(1.2, 0.8, 0.05, 0xc94b3b, 0, 1.2, 0.91));
      add(g, box(0.08, 0.08, 2.6, 0x5a3b22, -0.5, 1.1, 1.8), box(0.08, 0.08, 2.6, 0x5a3b22, 0.5, 1.1, 1.8));
      const p = person(0xe8e0d0, 0x555555); p.position.set(-1.1, 0, 2.0); g.add(p);
      anim = (t, v, dt) => { quadAnim(ox, t * 4, v > 0.05 ? 0.35 : 0); spin(ws, v * dt / 1.0); walkAnim(p, t * 4, v > 0.05 ? 0.5 : 0); };
    } else if (id === 'tractor') {
      const rw = [wheel(0.8, 0.45, 0x1a1a1a), wheel(0.8, 0.45, 0x1a1a1a)], fw = [wheel(0.42, 0.3), wheel(0.42, 0.3)];
      rw[0].position.set(-0.85, 0.8, -0.6); rw[1].position.set(0.85, 0.8, -0.6); fw[0].position.set(-0.7, 0.42, 1.4); fw[1].position.set(0.7, 0.42, 1.4); add(g, ...rw, ...fw);
      add(g, box(0.9, 0.8, 1.9, 0xd03a2a, 0, 0.6, 0.8), box(1.3, 0.2, 1.2, 0xd03a2a, 0, 0.7, -0.6), box(0.5, 0.15, 0.5, 0x333333, 0, 1.4, -0.5));
      add(g, cyl(0.06, 0.06, 1.0, 0x333333, 0.3, 1.4, 1.3, 6), box(1.4, 0.08, 1.4, 0xf0e6d0, 0, 2.6, -0.4));
      for (const [x, z] of [[-0.6, -1], [0.6, -1], [-0.6, 0.2], [0.6, 0.2]]) add(g, cyl(0.03, 0.03, 1.3, 0x333333, x, 1.3, z, 4));
      const p = person(0x2f6f3a, 0x384050, { sit: true }); p.position.set(0, 0.85, -0.55); g.add(p);
      const smoke = []; for (let i = 0; i < 4; i++) { const s = sph(0.15, 0x777777, 0.3, 2.5, 1.3, { opacity: 0.5 }); s.material = s.material.clone(); g.add(s); smoke.push(s); }
      anim = (t, v, dt) => { spin(rw, v * dt / 0.8); spin(fw, v * dt / 0.42); smoke.forEach((s, i) => { const k = ((t * 1.5 + i / 4) % 1); s.position.y = 2.4 + k * 1.5; s.scale.setScalar(0.6 + k * 2); s.material.opacity = 0.5 * (1 - k); }); p.position.y = 0.85 + Math.sin(t * 20) * 0.01; };
    } else if (id === 'moto') {
      const ws = [wheel(0.32, 0.14), wheel(0.32, 0.14)]; ws[0].position.set(0, 0.32, 0.7); ws[1].position.set(0, 0.32, -0.7); add(g, ...ws);
      add(g, box(0.35, 0.35, 1.1, 0x1565c0, 0, 0.45, 0), box(0.3, 0.25, 0.5, 0x1a1a1a, 0, 0.8, -0.2), box(0.6, 0.05, 0.05, 0x333333, 0, 1.0, 0.5), box(0.3, 0.3, 0.2, 0x90caf9, 0, 0.95, 0.65, { opacity: 0.5 }));
      const p = person(0x222222, 0x222244, { sit: true, helmet: 0xd32f2f }); p.position.set(0, 0.25, -0.2); p.userData.armL.rotation.x = p.userData.armR.rotation.x = -1.2; g.add(p);
      anim = (t, v, dt) => { spin(ws, v * dt / 0.32); };
    } else if (id === 'car') {
      const ws = []; for (const [x, z] of [[-0.8, 1.3], [0.8, 1.3], [-0.8, -1.3], [0.8, -1.3]]) { const w = wheel(0.33, 0.22); w.position.set(x, 0.33, z); g.add(w); ws.push(w); }
      add(g, box(1.75, 0.65, 4.3, 0xe53935, 0, 0.35, 0, { phong: true }), box(1.55, 0.6, 2.2, 0x9ad3f5, 0, 1.0, -0.3, { opacity: 0.45 }), box(1.6, 0.06, 2.2, 0xe53935, 0, 1.6, -0.3, { phong: true }));
      add(g, box(0.3, 0.15, 0.05, 0xfff8c0, -0.55, 0.65, 2.16, { basic: true }), box(0.3, 0.15, 0.05, 0xfff8c0, 0.55, 0.65, 2.16, { basic: true }));
      const p = person(0x455a64, 0x263238, { sit: true }); p.position.set(-0.4, 0.15, -0.3); p.scale.setScalar(0.95); g.add(p);
      anim = (t, v, dt) => spin(ws, v * dt / 0.33);
    } else if (id === 'bus') {
      const ws = []; for (const [x, z] of [[-1.2, 3.5], [1.2, 3.5], [-1.2, -3.2], [1.2, -3.2]]) { const w = wheel(0.5, 0.35); w.position.set(x, 0.5, z); g.add(w); ws.push(w); }
      add(g, box(2.5, 2.7, 11, 0x2e7d32, 0, 0.35, 0, { phong: true }), box(2.52, 0.9, 10.2, 0x9ad3f5, 0, 1.6, -0.2, { opacity: 0.55 }), box(2.3, 1.2, 0.05, 0x9ad3f5, 0, 1.4, 5.51, { opacity: 0.55 }));
      add(g, box(2.52, 0.3, 11, 0xfafafa, 0, 1.1, 0), box(1.4, 0.35, 0.06, 0x111111, 0, 2.6, 5.52));
      const p = person(0x1e3a8a, 0x1e293b, { sit: true }); p.position.set(-0.7, 0.6, 4.4); g.add(p);
      for (let i = 0; i < 5; i++) { const q = person([0xe57373, 0xffb74d, 0x64b5f6, 0xba68c8, 0x81c784][i], 0x333333, { sit: true }); q.position.set(i % 2 ? 0.7 : -0.7, 0.6, 2.5 - i * 1.8); g.add(q); }
      anim = (t, v, dt) => spin(ws, v * dt / 0.5);
    } else if (id === 'drone') {
      add(g, box(0.6, 0.18, 0.6, 0xf5f5f5, 0, 0, 0, { phong: true }), sph(0.12, 0x222222, 0, -0.02, 0.3), box(0.3, 0.06, 0.3, 0x1e88e5, 0, 0.18, 0));
      const props = [];
      for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        const arm = box(0.08, 0.05, 0.8, 0x333333, x / 2, 0.08, z / 2); arm.rotation.y = Math.atan2(x, z); g.add(arm);
        add(g, cyl(0.06, 0.06, 0.12, 0x333333, x, 0.08, z, 8));
        const pr = new T.Group(); pr.position.set(x, 0.22, z); add(pr, box(0.7, 0.02, 0.07, 0x90a4ae, 0, 0, 0), box(0.07, 0.02, 0.7, 0x90a4ae, 0, 0, 0)); g.add(pr); props.push(pr);
      }
      add(g, box(0.05, 0.25, 0.05, 0x333333, -0.2, -0.3, 0), box(0.05, 0.25, 0.05, 0x333333, 0.2, -0.3, 0), box(0.04, 0.04, 0.6, 0x333333, -0.2, -0.32, 0), box(0.04, 0.04, 0.6, 0x333333, 0.2, -0.32, 0));
      const led = sph(0.05, 0xff1744, 0, 0.1, -0.32, { basic: true });
      g.add(led); g.scale.setScalar(2.2);
      anim = (t, v, dt) => { props.forEach((p, i) => { p.rotation.y += dt * 40 * (i % 2 ? 1 : -1); }); led.visible = (t * 2 % 1) < 0.5; };
    }
    g.userData.anim = anim; g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  /* ---------- 景点 ---------- */
  const LANDMARK = {
    station(o, L) {
      const g = new T.Group();
      if (o.modern) {
        add(g, box(240, 45, 55, 0x8da4b5, 0, 0, 0, { phong: true }), box(200, 6, 40, 0xd0dde6, 0, 45, 0));
        if (o.tower) { const tw = new T.Group(); add(tw, box(30, 30, 30, 0xf2f2f2, 0, 0, 0), cyl(4, 6, 70, 0xf7f7f7, 0, 30, 0), cyl(9, 7, 10, 0xf7f7f7, 0, 98, 0), cyl(9.2, 9.2, 3, 0xd24b3a, 0, 101, 0), cyl(1, 2, 25, 0xd24b3a, 0, 108, 0)); tw.position.set(0, 0, 110); g.add(tw); }
        return { g, h: o.tower ? 131 : 50 };
      }
      add(g, box(300, 16, 22, o.color, 0, 0, 0), box(300.5, 1.2, 22.5, 0xf0ead8, 0, 6, 0), box(300.5, 1.2, 22.5, 0xf0ead8, 0, 12, 0), box(300, 2, 24, 0x5b5b5b, 0, 16, 0));
      for (const x of [-120, 120]) { add(g, cyl(14, 14, 20, o.color, x, 0, 0, 8)); const d = at(mesh(new T.SphereGeometry(14, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x4c6d57), x, 20, 0); g.add(d); }
      add(g, box(40, 20, 26, o.color, 0, 0, 0), ground(300, 120, 0xcfc8bb).translateZ(70));
      return { g, h: 34 };
    },
    palace(o) {
      const g = new T.Group();
      if (o.kyoto) {
        add(g, ground(480, 700, 0xc9bfa6), box(220, 4, 2, 0xf3efe6, 0, 0, -160), box(220, 4, 2, 0xf3efe6, 0, 0, 160), box(2, 4, 320, 0xf3efe6, -110, 0, 0), box(2, 4, 320, 0xf3efe6, 110, 0, 0));
        const h = hall(40, 22, 9, 0xe9dfc9, 0x6b4f3a, { cols: 0xc0392b }); g.add(h);
        add(g, forest(scatter(80, 230, 340, 11, (x, z) => Math.abs(x) < 120 && Math.abs(z) < 170), 'round'));
        return { g, h: 25 };
      }
      add(g, ground(1100, 940, 0x6f9b4f, true));
      add(g, box(60, 12, 40, 0xb7aea0, 120, 0, 120), box(36, 8, 22, 0xf5f2ea, 120, 12, 120), roof(44, 6, 30, 0x40454c, 20), box(20, 5, 12, 0xf5f2ea, 120, 22, 120));
      g.children.slice(-2)[0].position.set(120, 20, 120);
      add(g, forest(scatter(260, 520, 440, 3), 'pine'));
      add(g, ground(300, 200, 0xd8d2c0).translateX(250).translateZ(-80));
      return { g, h: 30 };
    },
    shops(o) {
      const g = new T.Group(), r = TS3D.rng(7);
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1, z = -150 + Math.floor(i / 2) * 45, h = o.tall ? 30 + r() * 40 : 15 + r() * 25;
        add(g, box(28, h, 30, [0xd7d2c8, 0x9aa5ae, 0xbfb6a6, 0x6e7781][i % 4], side * 28, 0, z, { phong: true }));
        const n = o.neon ? 4 : 1;
        for (let k = 0; k < n; k++) add(g, box(1, 4 + r() * 4, 10, [0xff4081, 0x40c4ff, 0xffeb3b, 0x69f0ae, 0xff6e40][(i + k) % 5], side * 13.5, 6 + k * 7, z + (r() - 0.5) * 10, { basic: true }));
      }
      if (!o.neon) { add(g, cyl(14, 14, 30, 0xcfc5b3, 0, 0, 170, 24), cyl(5, 6, 12, 0xcfc5b3, 0, 30, 170), cyl(3.5, 3.5, 0.6, 0xffffff, 0, 36, 176.2, 20)); g.children.slice(-1)[0].rotation.x = Math.PI / 2; }
      add(g, ground(18, 380, 0x8f8f8f));
      return { g, h: o.tall ? 70 : 45 };
    },
    market(o) {
      const g = new T.Group(), r = TS3D.rng(9);
      for (let i = 0; i < 24; i++) {
        const side = i % 2 ? 1 : -1, z = -130 + Math.floor(i / 2) * 22;
        add(g, box(10, 6 + r() * 4, 18, [0xcbb89a, 0x9b7b5b, 0xe0d6c2][i % 3], side * 9, 0, z));
        const aw = box(4, 0.3, 17, [0xd84315, 0x1e88e5, 0xfdd835, 0x43a047][i % 4], side * 3.5, 3, z); aw.rotation.z = side * 0.3; g.add(aw);
        for (let k = 0; k < 4; k++) add(g, sph(0.4, [0xe53935, 0xffb300, 0x7cb342, 0xf5f5f5][k], side * 4.5, 1.2, z - 6 + k * 4));
      }
      add(g, box(6, 0.3, 270, 0xffffff, 0, 8, 0, { opacity: 0.25 }), ground(10, 280, 0x9e9e9e));
      return { g, h: 15 };
    },
    tower(o) {
      if (o.eiffel) {
        const g = new T.Group(), H = o.h, segs = [[0, 0.06, 64, 52], [0.06, 0.18, 52, 30], [0.18, 0.35, 30, 16], [0.35, 0.6, 16, 8], [0.6, 0.95, 8, 2.5]];
        segs.forEach(s => { const h = (s[1] - s[0]) * H, m = new T.Mesh(new T.CylinderGeometry(s[3], s[2], h, 4, 1, true), latticeMat('#7a6248', 4, h / 8)); m.rotation.y = Math.PI / 4; m.position.y = s[0] * H + h / 2; g.add(m); });
        for (let k = 0; k < 4; k++) { const a = at(mesh(new T.TorusGeometry(19, 3, 6, 16, Math.PI), M(0x7a6248)), 0, 0, 0); a.rotation.y = k * Math.PI / 2; a.position.set(Math.sin(k * Math.PI / 2) * 37, 0, Math.cos(k * Math.PI / 2) * 37); a.rotation.y = k * Math.PI / 2 + Math.PI / 2; g.add(a); }
        add(g, box(62, 4, 62, 0x6e5a43, 0, H * 0.18, 0), box(32, 3, 32, 0x6e5a43, 0, H * 0.35, 0), box(10, 6, 10, 0x6e5a43, 0, H * 0.93, 0), cyl(0.6, 0.8, H * 0.05, 0x999999, 0, H * 0.95, 0, 6), ground(500, 160, 0x7aa85a).translateZ(-200), ground(120, 120, 0xcfc4a8));
        return { g, h: H };
      }
      const g = new T.Group(), H = o.h, segs = [[0, 0.4, 40, 22], [0.4, 0.68, 22, 10], [0.68, 1, 10, 2]];
      segs.forEach((s, i) => {
        const h = (s[1] - s[0]) * H, m = new T.Mesh(new T.CylinderGeometry(s[3], s[2], h, 4, 1, true), latticeMat(i % 2 ? '#ffffff' : '#ff5a1f', 4, h / 8));
        m.rotation.y = Math.PI / 4; m.position.y = s[0] * H + h / 2; g.add(m);
      });
      for (let i = 0; i < 6; i++) { const y = i * H * 0.07; add(g, cyl(0.1, 0.1, 0.1, 0xffffff, 0, y, 0)); }
      add(g, box(30, 12, 30, 0xf2f2f2, 0, H * 0.4, 0), box(13, 6, 13, 0xf2f2f2, 0, H * 0.68, 0), box(68, 18, 30, 0xe0e0e0, 0, 0, 40));
      return { g, h: H };
    },
    skytree(o) {
      const g = new T.Group(), H = o.h;
      const m = new T.Mesh(new T.CylinderGeometry(9, 34, H * 0.55, 6, 1, true), latticeMat('#eef4ff', 6, 40)); m.position.y = H * 0.275; g.add(m);
      add(g, cyl(9, 9, H * 0.2, 0xe8eef6, 0, H * 0.55, 0, 16), cyl(18, 14, 18, 0xdfe8f2, 0, 350, 0, 24), cyl(13, 11, 10, 0xdfe8f2, 0, 445, 0, 24), cyl(3, 6, H - 455, 0xd0d8e2, 0, 455, 0, 12));
      add(g, cyl(18.2, 18.2, 8, 0x5b7a99, 0, 355, 0, 24, { opacity: 0.6 }), box(120, 25, 60, 0xcfd8dc, 70, 0, 0));
      return { g, h: H };
    },
    modern(o) {
      const g = new T.Group(), r = TS3D.rng(o.sunmoon ? 31 : o.panda ? 21 : 13);
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2, d = 60 + r() * 60, h = 40 + r() * 140;
        add(g, box(22 + r() * 15, h, 22 + r() * 15, [0x8fb3c9, 0x6f8fa3, 0xa8c0d0, 0x5d7b8e][i % 4], Math.cos(a) * d, 0, Math.sin(a) * d, { phong: true, shininess: 100 }));
      }
      if (o.sphere) { add(g, box(40, 80, 40, 0xcfd8dc, 0, 0, 0), sph(16, 0xb0bec5, 0, 70, 0, { phong: true }), ground(200, 140, 0xe8d8a8).translateZ(110)); }
      if (o.panda) { add(g, box(40, 140, 40, 0x9fb5c3, 0, 0, 0, { phong: true })); const p = pandaFig(5); p.position.set(14, 128, 21); p.rotation.x = -0.4; g.add(p); add(g, ground(120, 120, 0xb0a48e)); }
      if (o.sunmoon) { add(g, sph(26, 0xe8b830, -60, 30, 0, { phong: true, shininess: 120 })); const mo = at(mesh(new T.TorusGeometry(40, 10, 10, 30, Math.PI), 0xd8dee6), 60, 0, 0); g.add(mo); }
      return { g, h: 190 };
    },
    park(o, L) {
      if (o.long || o.flat) {
        const g = new T.Group(), W = o.long ? 800 : 220, D = o.long ? 1500 : 200;
        add(g, ground(W, D, 0x6aa84f));
        if (o.long) { add(g, water(260, 160, true).translateZ(-120), water(120, 80, true).translateX(-150).translateZ(300)); add(g, forest(scatter(420, W * 0.48, D * 0.48, 101, (x, z) => Math.hypot(x, (z + 120) * 0.6) < 140 || Math.abs(x + 250) < 40 && Math.abs(z) < 300), 'round', [0x4f8a3a, 0x5c9a44, 0x6aa84f])); }
        else { for (let i = 0; i <= 4; i++) add(g, box(0.15, 0.05, D, 0xffffff, -W / 2 + i * W / 4, 0.08, 0)); add(g, forest(scatter(30, W * 0.5, D * 0.5, 103, (x, z) => Math.abs(x) < W * 0.42 && Math.abs(z) < D * 0.42), 'round')); add(g, box(0.15, 2.4, 7.3, 0xffffff, 0, 0, -D * 0.3), box(0.15, 2.4, 7.3, 0xffffff, 0, 0, D * 0.3)); }
        return { g, h: 25 };
      }
      const g = new T.Group(), R = o.obelisk ? 160 : (L && L.r ? Math.max(120, Math.min(380, L.r)) : 300);
      if (o.ball) { const b = sph(9, 0xf5f5f5, 40, 9, -40, { phong: true }); g.add(b); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(g, sph(2.4, 0x111111, 40 + Math.cos(a) * 8.6, 9 + Math.sin(a) * 3.8, -40 + Math.sin(a) * 3.5)); } }
      if (o.glasshouse) add(g, box(60, 10, 14, 0xcfe8f0, 30, 0, -50, { opacity: 0.6 }), at(mesh(new T.CylinderGeometry(7, 7, 60, 12, 1, false, 0, Math.PI), 0xcfe8f0, { opacity: 0.6 }), 30, 10, -50)).children.slice(-1)[0].rotation.z = Math.PI / 2;
      add(g, ground(R * 2, R * 1.7, 0x6aa84f, true), water(R * 0.5, R * 0.35, true).translateX(-R * 0.35).translateZ(R * 0.25));
      add(g, forest(scatter(o.sakura ? 160 : 90, R * 0.9, R * 0.75, 5, (x, z) => Math.hypot(x + R * 0.35, z - R * 0.25) < R * 0.3 || Math.hypot(x - R * 0.2, z + R * 0.2) < R * 0.2), 'round', o.sakura ? [0xf4b6c9, 0xf8c8d8, 0x4f8a3a] : [0x4f8a3a, 0x5c9a44]));
      if (o.museum) { add(g, box(80, 16, 30, 0xd6cbb6, R * 0.2, 0, -R * 0.2), roof(90, 8, 36, 0x3a3f46, 16).translateX(R * 0.2).translateZ(-R * 0.2)); }
      if (o.obelisk) { add(g, box(6, 3, 6, 0xb0a99c, 30, 0, -20), cyl(1.2, 2.2, 28, 0xc8c0b0, 30, 3, -20, 4)); add(g, hall(16, 10, 4, 0x8a5a3a, 0x3d3d3d).translateX(-30).translateZ(-40)); }
      return { g, h: 30 };
    },
    temple(o) {
      const g = new T.Group(), k = o.big ? 1.4 : 1;
      add(g, ground(200 * k, 220 * k, 0xd8cfbd));
      add(g, hall(36 * k, 24 * k, 10 * k, o.red ? 0xb03a2e : 0xb94a35, 0x3b3f46, { cols: 0x8e2a1e, two: o.big }));
      if (o.gate) { const gt = hall(14, 7, 7, 0xc0392b, 0x2f3338); gt.position.z = 80; g.add(gt); if (o.lantern) add(g, at(mesh(new T.SphereGeometry(2.2, 14, 10), 0xd32f2f, { emissive: 0x330000 }), 0, 4.5, 80 + 4)).children.slice(-1)[0].scale.set(1, 1.4, 1); }
      if (o.pagoda) { const p = pagoda(o.pagoda > 7 ? 7 : o.pagoda, o.slim ? 8 : 4, o.slim ? 22 : 53, o.slim ? 0xd9c9a8 : 0xc0392b, 0x2f3338); p.position.set(50 * k, 0, 20); g.add(p); }
      if (o.red) { add(g, box(4, 6, 160, 0xa93226, -30, 0, 0), box(4, 6, 160, 0xa93226, 30, 0, 0)); add(g, forest(scatter(60, 90, 90, 17, (x, z) => Math.abs(x) < 40), 'round', [0x5c9a44, 0x7cb342])); }
      if (o.rocks) { for (let i = 0; i < 9; i++) { const m = at(mesh(new T.DodecahedronGeometry(12 + i % 3 * 6, 0), 0x8d8a80, { flat: true }), -90 + i * 12, 4 + (i % 2) * 8, -110 - (i % 3) * 14); m.rotation.set(i, i * 2, 0); g.add(m); } add(g, forest(scatter(70, 160, 70, 23).map(p => [p[0], p[1] - 150, p[2]]), 'round')); }
      add(g, forest(scatter(30, 100 * k, 100 * k, 19, (x, z) => Math.abs(x) < 50 * k && Math.abs(z) < 90 * k), 'pine'));
      return { g, h: o.pagoda ? 55 : 25 * k };
    },
    shrine(o) {
      const g = new T.Group();
      add(g, ground(800, 800, 0x4a7a3a, true), ground(14, 380, 0xdcd3c0).translateZ(120));
      add(g, hall(30, 20, 7, 0xe8dcc4, 0x4a5a4a, { cols: 0x6b4a2e }));
      for (const z of [80, 200]) { const t = torii(16, 12, 0x8a6a4a); t.position.z = z; g.add(t); }
      add(g, forest(scatter(420, 380, 380, 29, (x, z) => Math.abs(x) < 14 || Math.hypot(x, z) < 40), 'round', [0x2f5d34, 0x3f6f3a, 0x4f7a3a]));
      return { g, h: 25 };
    },
    crossing() {
      const g = new T.Group(), r = TS3D.rng(41);
      add(g, ground(60, 60, 0x3a3a3a));
      for (let i = -3; i <= 3; i++) for (const rot of [0, Math.PI / 2]) { const s = box(2.4, 0.05, 14, 0xffffff, 0, 0.12, 0); const gg = new T.Group(); gg.add(s); s.position.x = i * 4; s.position.z = 0; gg.rotation.y = rot; gg.position.set(Math.cos(rot) * 0, 0, 0); const off = new T.Group(); off.add(gg); g.add(off); gg.position.z = 22; off.rotation.y = rot; }
      for (const rot of [Math.PI / 4, -Math.PI / 4]) for (let i = -5; i <= 5; i++) { const s = box(2, 0.05, 6, 0xffffff, i * 3.5, 0.13, 0); const gg = new T.Group(); gg.add(s); gg.rotation.y = rot; g.add(gg); }
      const corners = [[-45, -45], [45, -45], [-45, 45], [45, 45]];
      corners.forEach((c, i) => { const h = 40 + r() * 40; add(g, box(36, h, 36, [0x7f8c8d, 0x95a5a6, 0x5d6d7e, 0xaab7b8][i], c[0] * 1.2, 0, c[1] * 1.2, { phong: true })); add(g, box(18, 12, 0.6, [0xff4081, 0x40c4ff, 0xffeb3b, 0x69f0ae][i], c[0] * 1.2 - Math.sign(c[0]) * 0, h * 0.6, c[1] * 1.2 - Math.sign(c[1]) * 18.4, { basic: true })); });
      const ppl = new T.InstancedMesh(new T.CapsuleGeometry(0.25, 1.1, 2, 6), M(0xffffff), 160), m4 = new T.Matrix4(), col = new T.Color();
      for (let i = 0; i < 160; i++) { m4.makeTranslation((r() - 0.5) * 50, 0.8, (r() - 0.5) * 50); ppl.setMatrixAt(i, m4); ppl.setColorAt(i, col.setHSL(r(), 0.5, 0.5)); }
      g.add(ppl); g.userData.people = ppl;
      const dog = quad({ c: 0x8c7853, bw: 0.35, bl: 0.6, lh: 0.4, lw: 0.1, nl: 0.35, nk: -0.3, hl: 0.4 }); dog.scale.setScalar(1.6); dog.position.set(-30, 1.2, 30); add(g, box(2.5, 1.2, 2.5, 0x777777, -30, 0, 30), dog);
      return { g, h: 70 };
    },
    twin(o) {
      const g = new T.Group(), H = o.h;
      add(g, box(110, 40, 60, 0x9aa1a8, 0, 0, 0, { phong: true }));
      for (const x of [-25, 25]) { add(g, box(42, H - 40, 50, 0xa7adb3, x, 40, 0, { phong: true }), box(30, 40, 36, 0xa7adb3, x, H - 40, 0, { phong: true })); }
      add(g, box(110, 2, 60, 0x55606a, 0, 40, 0));
      return { g, h: H };
    },
    kiyomizu() {
      const g = new T.Group();
      const hill = at(mesh(new T.SphereGeometry(200, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x5a8a3e), 60, -150, -140); hill.scale.set(1.2, 1, 1); g.add(hill);
      for (let x = -14; x <= 14; x += 3.5) for (let z = 6; z <= 22; z += 4) add(g, cyl(0.35, 0.35, 13, 0x7a5a3a, x, 0, z, 6));
      add(g, box(32, 0.8, 20, 0x9b7a55, 0, 13, 14), box(34, 1, 2, 0x6b4a2e, 0, 13.8, 24));
      const h = hall(36, 26, 9, 0xd8c8a8, 0x6a5848, { cols: 0x7a5a3a }); h.position.set(0, 12, -10); g.add(h);
      const p = pagoda(3, 4, 30, 0xd8452b, 0x2f3338); p.position.set(-40, 10, -40); g.add(p);
      add(g, forest(scatter(80, 140, 100, 37, (x, z) => Math.abs(x) < 40 && z > -40 && z < 30).map(q => [q[0] + 20, q[1] - 60, q[2]]), 'round', [0xd9622b, 0x5c9a44, 0xe58a2f]));
      return { g, h: 45 };
    },
    toriis() {
      const g = new T.Group();
      const hill = at(mesh(new T.ConeGeometry(260, 140, 24), 0x3f6f3a, { flat: true }), 0, 70 - 20, -260); g.add(hill);
      add(g, hall(28, 16, 7, 0xf0e6d6, 0x3b3f46, { cols: 0xd8452b }));
      const big = torii(14, 13); big.position.z = 60; g.add(big);
      for (let i = 0; i < 70; i++) { const t = torii(3.2, 4.2); const a = i * 0.045; t.position.set(Math.sin(a * 3) * 18, Math.max(0, i - 10) * 0.6, -20 - i * 1.8); t.rotation.y = Math.cos(a * 3) * 0.4; g.add(t); }
      for (const x of [-6, 6]) add(g, box(1.2, 1.5, 1.2, 0xcfc8b8, x, 0, 50), box(0.6, 1.4, 1.8, 0xdcd6c8, x, 1.5, 50));
      return { g, h: 30 };
    },
    oldstreet(o) {
      const g = new T.Group(), r = TS3D.rng(o.style === 'grey' ? 51 : o.style === 'lantern' ? 53 : 55);
      if (o.style === 'russian' || o.style === 'market') {
        const ru = o.style === 'russian', cols = ru ? [0xe8d8b0, 0xd8b8a0, 0xc8d8c8, 0xe0c8a0] : [0xd8c8a8, 0xc8b8a0, 0xe0d8c8];
        for (let i = 0; i < (ru ? 16 : 0); i++) {
          const side = i % 2 ? 1 : -1, z = -140 + Math.floor(i / 2) * 36, h = 9 + r() * 5;
          add(g, box(16, h, 26, cols[i % 4], side * 16, 0, z), at(mesh(new T.ConeGeometry(13, 5, 4), 0x3a7a5a, { flat: true }), side * 16, h + 2.5, z)).children.slice(-1)[0].rotation.y = Math.PI / 4;
          if (i % 3 === 0) add(g, cyl(2.4, 2.4, 6, cols[(i + 1) % 4], side * 9, h, z + 10, 8), at(mesh(new T.ConeGeometry(2.8, 6, 8), 0x2e7d5a), side * 9, h + 9, z + 10));
        }
        if (!ru) { for (let i = 0; i < 24; i++) { const x = -36 + (i % 6) * 14, z = -30 + Math.floor(i / 6) * 16; add(g, box(8, 2.4, 6, 0x8d6e63, x, 0, z), at(mesh(new T.ConeGeometry(6, 2, 4), [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047][i % 4], { flat: true }), x, 3.4, z)).children.slice(-1)[0].rotation.y = Math.PI / 4; }
          add(g, box(30, 14, 60, 0xd8ccb0, 0, 0, -80), box(10, 34, 10, 0xd0c4a8, 0, 0, -115)); for (const x of [-4, 4]) for (const z of [-119, -111]) add(g, cyl(0.6, 0.6, 4, 0xd0c4a8, x, 34, z, 6)); }
        add(g, ground(ru ? 12 : 110, ru ? 300 : 90, ru ? 0x8f8a80 : 0xb0a898));
        return { g, h: ru ? 25 : 40 };
      }
      const wall = o.style === 'shikumen' ? 0x9c6b58 : o.style === 'machiya' ? 0x5a3e2b : o.style === 'grey' ? 0x8a8c8e : 0x8a6a4a, rc = o.style === 'machiya' ? 0x2f3338 : 0x3b3f46;
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1, z = -150 + Math.floor(i / 2) * 24, h = 6 + r() * 3;
        const hs = hall(18, 12, h, wall, rc); hs.position.set(side * 13, 0, z); hs.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(hs);
        if (o.style !== 'machiya' && o.style !== 'shikumen') for (let k = 0; k < 2; k++) add(g, at(mesh(new T.SphereGeometry(0.5, 10, 8), 0xe53935, { emissive: 0x551010 }), side * 5.2, 5.5, z - 4 + k * 8)).children.slice(-1)[0].scale.set(1, 1.3, 1);
      }
      add(g, ground(10, 320, o.style === 'grey' ? 0x7a7a74 : 0xbfb29a));
      if (o.gate) { const gt = hall(16, 8, 9, 0xd8452b, 0x2f3338, { two: true }); gt.position.z = 175; g.add(gt); }
      return { g, h: 22 };
    },
    castle() {
      const g = new T.Group();
      add(g, box(400, 8, 6, 0x8e8a80, 0, 0, -170), box(400, 8, 6, 0x8e8a80, 0, 0, 170), box(6, 8, 340, 0x8e8a80, -200, 0, 0), box(6, 8, 340, 0x8e8a80, 200, 0, 0));
      add(g, ground(400, 340, 0xd6cfbf));
      for (let i = 0; i < 4; i++) { const h = hall(40, 22, 7, 0xf3efe6, 0x3b3f46, { cols: 0x6b4a2e }); h.position.set(-60 + i * 30, 0, -20 + i * 22); h.rotation.y = 0.0; g.add(h); }
      const gt = hall(18, 8, 9, 0x2f2a26, 0x2f3338, { cols: 0xc9a227 }); gt.position.set(160, 0, 140); g.add(gt);
      add(g, forest(scatter(70, 180, 150, 59, (x, z) => x > -110 && x < 70 && z > -60 && z < 90), 'pine'));
      return { g, h: 25 };
    },
    kinkaku(o) {
      const g = new T.Group(), gold = o.gold, wall = gold ? 0xe8c547 : 0x4a3a2c, wallM = gold ? M(wall, { phong: true, shininess: 120, emissive: 0x332200 }) : M(wall);
      add(g, water(150, 100, true).translateZ(-55), ground(300, 260, 0x5c8a45, true));
      const b = new T.Group(); b.position.z = 0;
      add(b, box(16, 4.5, 12, gold ? 0xe9dcc0 : wall, 0, 0, 0), roof(21, 1.6, 16, 0x3b2f28, 4.5));
      add(b, at(mesh(new T.BoxGeometry(14, 4, 10.5), wallM), 0, 8.1, 0), roof(18.5, 1.5, 14.5, 0x3b2f28, 10.1));
      if (gold) add(b, at(mesh(new T.BoxGeometry(9, 3.6, 9), wallM), 0, 13.4, 0), roof(12.5, 3.2, 12.5, 0x3b2f28, 15.2), sph(0.8, 0xffd700, 0, 18.8, 0));
      else add(b, sph(0.6, 0xc9a227, 0, 12.5, 0));
      g.add(b);
      if (!gold) add(g, cyl(5, 7, 2.5, 0xf5f2ea, -30, 0, 25, 16), ground(40, 30, 0xf3f0e6).translateX(-30).translateZ(45));
      add(g, forest(scatter(80, 140, 120, gold ? 61 : 63, (x, z) => Math.hypot(x, z + 55) < 80 || Math.hypot(x, z) < 30), 'pine'));
      return { g, h: 25 };
    },
    bamboo() {
      const g = new T.Group(), pts = [], r = TS3D.rng(67);
      for (let i = 0; i < 900; i++) { const z = (r() - 0.5) * 260, x = (r() < 0.5 ? -1 : 1) * (3.5 + r() * 40); pts.push([x + Math.sin(z / 40) * 10, z, 0.7 + r() * 0.8, (r() - 0.5) * 0.08]); }
      add(g, forest(pts, 'bamboo', [0x7cab48, 0x6f9a3c, 0x8bbd52]), ground(7, 270, 0xb8a888));
      for (let i = 0; i < 2; i++) add(g, box(0.15, 1.1, 260, 0x8a6a3a, i ? 3.2 : -3.2, 0, 0));
      return { g, h: 22 };
    },
    bridge(o) {
      const g = new T.Group(), len = o.len, n = o.arches || Math.round(len / 8);
      if (o.lift) { const W = 0xf5f5f0; add(g, box(7, 0.8, len, W, 0, 3.5, 0)); for (const z of [-len / 4, len / 4]) { add(g, box(0.6, 9, 0.6, W, -3.5, 4, z), box(0.6, 9, 0.6, W, 3.5, 4, z), box(7.6, 0.6, 0.8, W, 0, 13, z)); add(g, box(0.3, 0.3, len / 2.2, W, -3.5, 12.5, z * 0.4), box(0.3, 0.3, len / 2.2, W, 3.5, 12.5, z * 0.4)); } return { g, h: 16 }; }
      if (o.wood) { const n2 = 10; for (let i = 0; i <= n2; i++) { const t = i / n2, z = -len / 2 + t * len, y = 2.2 + Math.sin(t * Math.PI) * 2; add(g, box(4, 0.3, len / n2 + 0.3, 0x8a6a42, 0, y, z)); add(g, box(0.15, 1.3, 0.15, 0x6b4a2e, -2, y, z), box(0.15, 1.3, 0.15, 0x6b4a2e, 2, y, z)); } for (let k = 0; k < 2; k++) { const r = box(0.12, 0.12, len, 0x6b4a2e, k ? 2 : -2, 4.6, 0); g.add(r); } return { g, h: 8 }; }
      if (o.covered) { const st = 0xcfc6b2; add(g, box(4, 0.6, len, st, 0, 3, 0), box(4.4, 3, 0.6, st, 0, 3.6, -len / 2), box(4.4, 3, 0.6, st, 0, 3.6, len / 2)); for (let i = 0; i < 5; i++) add(g, box(0.4, 3, len / 6, st, -2.1, 3.6, -len / 2 + (i + 0.5) * len / 5), box(0.4, 3, len / 6, st, 2.1, 3.6, -len / 2 + (i + 0.5) * len / 5)); add(g, roof(6, 1.8, len + 1, 0x5a5650, 6.6)); return { g, h: 10 }; }
      if (o.flat) { add(g, box(6, 0.6, len, 0x7a5a3a, 0, 4, 0)); for (let i = 0; i <= n; i++) add(g, cyl(0.25, 0.25, 4, 0x5a4028, -2.5, 0, -len / 2 + i * len / n, 6), cyl(0.25, 0.25, 4, 0x5a4028, 2.5, 0, -len / 2 + i * len / n, 6)); add(g, box(0.1, 1, len, 0x6b4a2e, -3, 4.6, 0), box(0.1, 1, len, 0x6b4a2e, 3, 4.6, 0)); }
      else {
        const span = len / n;
        for (let i = 0; i < n; i++) { const a = at(mesh(new T.TorusGeometry(span * 0.42, span * 0.12, 6, 14, Math.PI), 0xb8b0a0), 0, 0, -len / 2 + span * (i + 0.5)); a.rotation.y = Math.PI / 2; a.scale.z = 8 / (span * 0.24); g.add(a); }
        const deck = box(8, 1, len, 0xc4bcae, 0, n === 1 ? span * 0.5 : span * 0.48, 0); g.add(deck);
        if (n === 1) deck.scale.y = 1;
      }
      return { g, h: 18 };
    },
    square(o) {
      if (o && o.big) {
        const g = new T.Group(); add(g, ground(800, 600, 0xd8d2c4, true), ground(300, 300, 0x8fbf6a, true).translateZ(-120));
        add(g, cyl(2.2, 2.6, 20, 0xf2efe6, 0, 2, 0, 8), cyl(4, 4, 2, 0xd8d0c0, 0, 0, 0, 8), box(10, 1, 1.2, 0xf2efe6, 0, 16, 0));
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(g, cyl(0.6, 0.6, 6, 0xe0d8c8, Math.cos(a) * 140, 0, Math.sin(a) * 140, 6)); }
        return { g, h: 25 };
      }
      const g = new T.Group();
      add(g, ground(260, 260, 0xd8d2c4, true), water(70, 70, true));
      const sb = new T.Group(); add(sb, at(mesh(new T.TorusGeometry(14, 1.2, 8, 40), 0xe8b830, { phong: true, shininess: 120 }), 0, 0, 0));
      for (let i = 0; i < 12; i++) { const ray = box(1, 9, 0.6, 0xe8b830, 0, 0, 0); ray.position.set(Math.cos(i / 12 * Math.PI * 2) * 6, Math.sin(i / 12 * Math.PI * 2) * 6 - 4.5, 0); ray.rotation.z = i / 12 * Math.PI * 2 - Math.PI / 2; sb.add(ray); }
      sb.position.y = 24; g.add(sb, cyl(1.2, 1.5, 10, 0xb0a890, 0, 0, 0, 12));
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(g, cyl(1.5, 1.8, 16, 0xcfc7b4, Math.cos(a) * 100, 0, Math.sin(a) * 100, 10), sph(2, 0xe8b830, Math.cos(a) * 100, 17, Math.sin(a) * 100)); }
      return { g, h: 30 };
    },
    cottage() {
      const g = new T.Group();
      add(g, ground(340, 300, 0x6aa84f, true), water(80, 50, true).translateX(60).translateZ(40));
      add(g, box(12, 3.5, 8, 0xc8b48a, 0, 0, 0), at(mesh(new T.ConeGeometry(10, 6, 4), 0xd4b46a, { flat: true }), 0, 6.5, 0)).children.slice(-1)[0].rotation.y = Math.PI / 4;
      add(g, forest(scatter(260, 160, 140, 71, (x, z) => Math.hypot(x, z) < 20 || Math.hypot(x - 60, z - 40) < 45).map(p => [p[0], p[1], p[2], (p[0] % 0.1)]), 'bamboo', [0x6f9a3c, 0x7cab48]));
      add(g, hall(24, 12, 6, 0x8a5a3a, 0x3b3f46).translateZ(-60));
      return { g, h: 18 };
    },
    octagon() {
      const g = new T.Group();
      add(g, ground(220, 220, 0xd8cfbd));
      const p = new T.Group(); add(p, cyl(8, 9, 2, 0xb8b0a0, 0, 0, 0, 8), cyl(6, 6, 9, 0x9a3a2a, 0, 2, 0, 8), roof(17, 3.5, 17, 0x2f6a4a, 11, 8), cyl(4.5, 4.5, 4, 0x9a3a2a, 0, 13, 0, 8), roof(12, 4, 12, 0x2f6a4a, 17, 8), sph(0.9, 0xe8b830, 0, 21.5, 0));
      g.add(p);
      const h1 = hall(30, 16, 8, 0xa93226, 0x3b3f46, { cols: 0x7a2a1e }); h1.position.z = -50; g.add(h1);
      const goat = quad({ c: 0x6d5a2b, bw: 0.4, bl: 0.7, lh: 0.5, lw: 0.12, nl: 0.4, nk: -0.5, hl: 0.4, horn: true }); goat.scale.setScalar(1.5); goat.position.set(14, 1.2, 14); add(g, box(3, 1.2, 2, 0x777777, 14, 0, 14), goat);
      add(g, forest(scatter(40, 100, 100, 73, (x, z) => Math.hypot(x, z) < 30 || Math.abs(z + 50) < 20), 'round'));
      return { g, h: 25 };
    },
    willows() {
      const g = new T.Group(), pts = [], r = TS3D.rng(79);
      for (let i = 0; i < 70; i++) pts.push([(i % 2 ? 1 : -1) * (13 + r() * 2), -170 + i * 5, 0.9 + r() * 0.3]);
      for (const p of pts) { const t = tree(r() < 0.25 ? 'sakura' : 'willow', p[2]); t.position.set(p[0], 0, p[1]); g.add(t); }
      for (const z of [-120, 0, 120]) { const a = at(mesh(new T.TorusGeometry(6, 1.2, 6, 14, Math.PI), 0xc4bcae), 0, 0, z); a.rotation.y = Math.PI / 2; a.scale.z = 4; g.add(a); }
      return { g, h: 14 };
    },
    santan() {
      const g = new T.Group();
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, x = Math.cos(a) * 60, z = Math.sin(a) * 60 + 60; add(g, cyl(0.5, 0.7, 2, 0x9a9488, x, 0, z, 8), sph(1.2, 0xb6b0a4, x, 3, z), cyl(0.9, 0.2, 1.5, 0x9a9488, x, 4, z, 8), sph(0.4, 0xb6b0a4, x, 5.8, z)); }
      const isl = at(mesh(new T.CylinderGeometry(70, 75, 1.2, 24), 0x6aa84f), -40, 0, -60); g.add(isl);
      add(g, forest(scatter(40, 60, 60, 83).map(p => [p[0] - 40, p[1] - 60, p[2]]), 'willow'));
      const pv = hall(10, 6, 4, 0xa93226, 0x2f3338); pv.position.set(-40, 1, -60); g.add(pv);
      return { g, h: 12 };
    },
    pagoda(o) {
      const g = new T.Group(), p = pagoda(o.tiers, o.sides, o.h, o.color, o.roof || 0x5a4a3a, { r: o.h * 0.15 });
      add(g, p, ground(160, 160, 0xb8b0a0, true));
      add(g, forest(scatter(60, 110, 110, 89, (x, z) => Math.hypot(x, z) < 35), 'round'));
      return { g, h: o.h };
    },
    pandabase() {
      const g = new T.Group(), r = TS3D.rng(97);
      add(g, ground(640, 560, 0x5f9a45, true));
      const pts = []; for (let i = 0; i < 500; i++) { const a = r() * Math.PI * 2, d = 120 + r() * 170; pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.85, 0.5 + r() * 0.6, (r() - 0.5) * 0.1]); }
      add(g, forest(pts, 'bamboo', [0x6f9a3c, 0x7cab48]));
      for (let i = 0; i < 8; i++) { const p = pandaFig(1); const a = i / 8 * Math.PI * 2; p.position.set(Math.cos(a) * 50, 0, Math.sin(a) * 40); p.rotation.y = a + Math.PI; p.scale.setScalar(1.2); g.add(p); }
      add(g, hall(30, 14, 6, 0xf3efe6, 0x2f6a4a), box(4, 3, 4, 0x8a6a3a, 20, 0, 20));
      return { g, h: 20 };
    }
  };
  /** 熊猫小雕像 */
  function pandaFig(s) {
    const g = new T.Group(), W = 0xf5f5f5, B = 0x1a1a1a;
    add(g, sph(0.55 * s, W, 0, 0.6 * s, 0), sph(0.42 * s, W, 0, 1.25 * s, 0.25 * s));
    for (const x of [-1, 1]) add(g, sph(0.14 * s, B, x * 0.28 * s, 1.6 * s, 0.2 * s), sph(0.1 * s, B, x * 0.15 * s, 1.3 * s, 0.6 * s), sph(0.2 * s, B, x * 0.35 * s, 0.25 * s, 0.25 * s), sph(0.2 * s, B, x * 0.45 * s, 0.85 * s, 0.25 * s));
    add(g, at(mesh(new T.TorusGeometry(0.5 * s, 0.14 * s, 6, 16), B), 0, 0.85 * s, 0)).children.slice(-1)[0].rotation.x = Math.PI / 2;
    return g;
  }
  function landmark(L) {
    const f = LANDMARK[L.t] || LANDMARK.temple, res = f(L.o || {}, L);
    res.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    return res;
  }
  return { vehicle, landmark, roof, hall, pagoda, torii, tree, forest, scatter, person, walkAnim, pandaFig, lattice, latticeMat, box, cyl, sph, mesh, at, add, ground, water, quad, LANDMARK };
})();
