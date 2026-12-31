/**
 * city/js/models-world.js — 欧美和中国北方城市的景点模型(哥特教堂、圆顶、钟楼、摩天楼、古城墙、石窟……)
 * 依赖:js/models.js(CityModels,在它之后加载)。把新类型加到 CityModels.LANDMARK 里。
 * 每个函数 (o, L) => { g: 组, h: 高度 };原点在景点中心,y = 0 为地面,单位米。
 * g.userData.yearParts = [{ o: 物体, y0: 出现的年份, y1: 消失的年份 }] —— 时间轴会按年份显示/隐藏这些部件(例如卢浮宫金字塔 1989 年才有)。
 */
(function () {
  const T = THREE, C = CityModels, M = TS3D.mat, { box, cyl, sph, roof, hall, ground, water, forest, scatter, mesh, at, add, latticeMat, person } = C;
  const STONE = 0xd9cfb8, PALE = 0xe8e2d4, SLATE = 0x5a6068, BRICK = 0x9a4a32, GREEN = 0x5f9e8a, GOLD = 0xd4a937;

  /** 两坡屋顶(三角形截面沿 z 方向拉伸):宽 w、高 h、长 len,底在 y */
  function gable(w, h, len, c, y, x, z) {
    const sh = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]);
    const geo = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); geo.translate(0, 0, -len / 2);
    const m = mesh(geo, c, { flat: true }); m.position.set(x || 0, y || 0, z || 0); return m;
  }
  /** 方尖顶 / 尖塔 */
  const spire = (r, h, c, x, y, z, sides) => { const m = at(mesh(new T.ConeGeometry(r, h, sides || 4), c, { flat: true }), x, y + h / 2, z); if ((sides || 4) === 4) m.rotation.y = Math.PI / 4; return m; };
  /** 带窗户格子的材质 */
  const _win = {};
  function winMat(base, glass, rx, ry, o) {
    const k = base + glass + (o && o.vert ? 'v' : '');
    let tex = _win[k];
    if (!tex) {
      const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
      g.fillStyle = '#' + base.toString(16).padStart(6, '0'); g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#' + glass.toString(16).padStart(6, '0');
      if (o && o.vert) g.fillRect(6, 0, 20, 32); else g.fillRect(6, 8, 20, 16);
      tex = _win[k] = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.colorSpace = T.SRGBColorSpace;
    }
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
    return new T.MeshLambertMaterial({ map: t });
  }
  const winBox = (w, h, d, base, glass, x, y, z, fl, o) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), winMat(base, glass, Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / (fl || 3.8))), o)); m.position.set(x || 0, (y || 0) + h / 2, z || 0); return m; };
  const disc = (r, c, x, y, z, ry) => { const m = at(mesh(new T.CircleGeometry(r, 24), c, { basic: true }), x, y, z); m.rotation.y = ry || 0; return m; };
  const tube = (pts, r, c) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, r, 5), c);
  const V = (x, y, z) => new T.Vector3(x, y, z);

  const L = C.LANDMARK;
  Object.assign(L, {
    /* ---------- 教堂 ---------- */
    gothic(o) {
      const g = new T.Group(), len = o.len || 100, W = o.chapel ? 24 : len * 0.3, H = o.chapel ? 29 : len * 0.26, c = o.brick ? BRICK : o.chapel ? 0xe6dcc4 : STONE, rc = o.brick ? 0x6b3a2a : SLATE;
      add(g, ground(W * 3.2, len * 1.6, 0xcfc6b2));
      add(g, box(W, H, len, c, 0, 0, 0), gable(W, H * 0.45, len, rc, H));
      if (!o.chapel) { add(g, box(W * 1.7, H * 0.55, len * 0.7, c, 0, 0, -len * 0.05), box(W * 2.6, H * 0.85, W * 0.9, c, 0, 0, -len * 0.08), gable(W * 0.9, H * 0.4, W * 2.6, rc, H * 0.85, 0, -len * 0.08)); g.children.slice(-1)[0].rotation.y = Math.PI / 2; }
      // 扶壁与尖顶小塔
      const nb = Math.round(len / 9);
      for (let i = 0; i <= nb; i++) for (const s of [-1, 1]) { const z = -len / 2 + i * len / nb; add(g, box(1.6, H * (o.chapel ? 1.15 : 0.7), 3, c, s * (W / 2 + (o.chapel ? 1 : W * 0.4)), 0, z)); if (o.chapel || i % 2 === 0) add(g, spire(1.1, 4, c, s * (W / 2 + (o.chapel ? 1 : W * 0.4)), H * (o.chapel ? 1.15 : 0.7), z)); }
      for (let i = 0; i < nb; i++) for (const s of [-1, 1]) add(g, box(0.3, H * 0.6, 3.5, 0x5b6f86, s * (W / 2 + 0.05), H * 0.2, -len / 2 + (i + 0.5) * len / nb));
      if (o.chapel) for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, cyl(1.6, 1.6, H + 8, c, x * W / 2, 0, z * len / 2, 8), spire(2, 7, c, x * W / 2, H + 8, z * len / 2, 8));
      const tw = o.tower || 0, th = H * (tw === 1 ? 2.6 : 1.75);
      if (tw === 1) { add(g, box(W * 0.55, th, W * 0.55, c, 0, 0, len / 2 + W * 0.2), spire(W * 0.45, th * 0.45, o.brick ? 0x3a3f46 : 0x4d5a56, 0, th, len / 2 + W * 0.2, 8)); for (let k = 0; k < 4; k++) add(g, disc(2.2, 0xf5f5f0, (k - 1.5) * 0, th * 0.82, len / 2 + W * 0.48 + 0.1)); }
      if (tw === 2) for (const s of [-1, 1]) { add(g, box(W * 0.5, th, W * 0.5, c, s * W * 0.42, 0, len / 2 + W * 0.15)); if (!o.rose) add(g, spire(W * 0.3, H * 0.4, c, s * W * 0.42, th, len / 2 + W * 0.15)); }
      if (tw === 2) add(g, box(W * 0.4, th * 0.85, W * 0.45, c, 0, 0, len / 2 + W * 0.15));
      if (o.rose) add(g, disc(W * 0.17, 0x3a4a8a, 0, H * 1.1, len / 2 + W * 0.4));
      if (o.spire) { const sp = spire(2.5, H * 1.4, 0x5a5650, 0, H * 1.45, -len * 0.08, 8); g.add(sp); g.userData.yearParts = [{ o: sp, y0: 1859, y1: 2019.29 }, { o: sp, y0: 2024 }, { o: sp, y0: 1250, y1: 1786 }]; }
      return { g, h: tw ? th + (o.rose ? 0 : H * 0.4) : H * 1.6 };
    },
    roundchurch() {
      const g = new T.Group();
      add(g, ground(60, 60, 0xa8c48a, true), cyl(8, 8, 9, 0xd6ccb0, 0, 0, 0, 16), cyl(5, 5, 5, 0xd6ccb0, 0, 9, 0, 16), at(mesh(new T.ConeGeometry(6, 5, 16), 0x6b6a68), 0, 16.5, 0), box(8, 7, 12, 0xd6ccb0, 0, 0, -12), gable(8, 3.5, 12, 0x6b6a68, 7, 0, -12));
      return { g, h: 20 };
    },
    dome(o) {
      const g = new T.Group(), H = o.h || 100, c = o.white ? 0xf4f1ea : STONE, dc = o.gold ? 0x8b8f7a : o.white ? 0xf4f1ea : 0x8a948f, R = H * 0.17;
      let base = 0;
      if (o.hill) { base = 28; const hill = at(mesh(new T.SphereGeometry(120, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x7da35c), 0, 0, 0); hill.scale.y = base / 120; g.add(hill); for (let k = 0; k < 6; k++) add(g, box(14, base * (k + 1) / 6, 4, 0xd8d0c0, 0, 0, 110 - k * 16)); }
      const b = new T.Group(); b.position.y = base; g.add(b);
      add(b, ground(R * 9, R * 9, 0xd8d0c0));
      add(b, box(R * 2.8, H * 0.28, R * 5.5, c, 0, 0, 0), gable(R * 2.8, H * 0.08, R * 5.5, SLATE, H * 0.28), box(R * 5, H * 0.24, R * 2.4, c, 0, 0, 0));
      add(b, cyl(R * 1.05, R * 1.1, H * 0.18, c, 0, H * 0.28, 0, 24));
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; add(b, cyl(0.5, 0.5, H * 0.16, 0xffffff, Math.cos(a) * R * 1.12, H * 0.29, Math.sin(a) * R * 1.12, 6)); }
      add(b, at(mesh(new T.SphereGeometry(R, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dc, { phong: true }), 0, H * 0.46, 0));
      if (o.gold) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const rib = at(mesh(new T.TorusGeometry(R * 1.001, 0.5, 4, 20, Math.PI / 2), GOLD, { phong: true }), 0, H * 0.46, 0); rib.rotation.set(0, a, Math.PI / 2); b.add(rib); }
      add(b, cyl(R * 0.18, R * 0.2, H * 0.12, c, 0, H * 0.46 + R * 0.95, 0, 12), sph(R * 0.2, o.gold ? GOLD : c, 0, H * 0.58 + R * 0.95, 0), cyl(0.4, 0.4, H * 0.06, GOLD, 0, H * 0.6 + R * 0.95, 0, 6));
      if (o.portico) { for (let i = 0; i < 6; i++) add(b, cyl(1, 1, H * 0.22, 0xf8f6f0, -R * 1.1 + i * R * 0.44, 0, R * 2.9, 10)); add(b, gable(R * 2.6, H * 0.07, 4, c, H * 0.22, 0, R * 2.9)); }
      if (o.towers) for (const s of [-1, 1]) add(b, box(R * 0.7, H * 0.5, R * 0.7, c, s * R * 1.1, 0, R * 2.8), cyl(R * 0.3, R * 0.35, H * 0.12, c, s * R * 1.1, H * 0.5, R * 2.8, 8), sph(R * 0.3, dc, s * R * 1.1, H * 0.64, R * 2.8));
      if (o.white && o.hill) for (const s of [-1, 1]) add(b, cyl(R * 0.3, R * 0.3, H * 0.4, c, s * R * 1.6, 0, R * 1.6, 12), sph(R * 0.33, c, s * R * 1.6, H * 0.42, R * 1.6));
      return { g, h: H + base };
    },
    /* ---------- 钟楼 / 国会大厦 ---------- */
    clocktower(o) {
      const g = new T.Group(), c = o.small ? BRICK : 0xcdb98a;
      if (o.small) {
        add(g, box(9, 18, 9, BRICK, 0, 0, 0), cyl(4, 4.5, 8, 0xf0ead8, 0, 18, 0, 8), at(mesh(new T.ConeGeometry(4.6, 8, 8), 0x3a3f46), 0, 30, 0));
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(g, disc(1.8, 0xf5f5f0, Math.sin(a) * 4.3, 21, Math.cos(a) * 4.3, a)); }
        add(g, ground(40, 40, 0x9a9a92));
        return { g, h: 34 };
      }
      // 国会大厦沿河(x 方向)展开:北端钟楼,南端维多利亚塔
      add(g, ground(300, 120, 0x9ab07a));
      add(g, box(26, 22, 260, c, 0, 0, 0), gable(26, 8, 260, 0x4e5a56, 22));
      for (let i = 0; i < 26; i++) for (const s of [-1, 1]) add(g, box(0.4, 12, 4, 0x5b6f86, s * 13.1, 5, -125 + i * 10), spire(0.8, 4, c, s * 13, 22, -125 + i * 10));
      add(g, box(24, 98, 24, c, 0, 0, -165), spire(12, 16, 0x4e5a56, 0, 98, -165));
      // 伊丽莎白塔(大本钟)
      const T0 = V(0, 0, 140); add(g, box(12, 55, 12, c, T0.x, 0, T0.z), box(13, 9, 13, c, T0.x, 55, T0.z), box(11, 8, 11, 0xb89a5a, T0.x, 64, T0.z), spire(8, 24, 0x4e5a56, T0.x, 72, T0.z));
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(g, disc(3.5, 0xfdfbf0, T0.x + Math.sin(a) * 6.6, 59.5, T0.z + Math.cos(a) * 6.6, a)); const hand = box(0.3, 2.8, 0.1, 0x111111, T0.x + Math.sin(a) * 6.7, 59.5, T0.z + Math.cos(a) * 6.7); hand.rotation.y = a; g.add(hand); }
      return { g, h: 96 };
    },
    /* ---------- 摩天轮 ---------- */
    wheel(o) {
      const g = new T.Group(), R = (o.d || 120) / 2, y0 = R + 8, rim = at(mesh(new T.TorusGeometry(R, 0.9, 6, 64), 0xf0f0f0), 0, y0, 0);
      rim.rotation.y = Math.PI / 2; g.add(rim);
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const sp = tube([V(0, y0, 0), V(0, y0 + Math.sin(a) * R, Math.cos(a) * R)], 0.15, 0xdddddd); g.add(sp); }
      for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, s = sph(2.2, 0xb3e5fc, 2.5, y0 + Math.sin(a) * R, Math.cos(a) * R, { phong: true, opacity: 0.85 }); s.scale.set(1, 0.8, 1.6); g.add(s); }
      add(g, tube([V(-25, 0, -20), V(0, y0, 0), V(-25, 0, 20)], 1.2, 0xeeeeee), cyl(2, 2, 4, 0xcccccc, 0, y0 - 2, 0, 12), ground(80, 60, 0xb0b0a8));
      return { g, h: y0 + R };
    },
    /* ---------- 博物馆 ---------- */
    museum(o) {
      const g = new T.Group();
      if (o.brick) {        // 荷兰国立博物馆:红砖 + 两座塔
        add(g, ground(220, 180, 0x8fb070), box(140, 24, 50, BRICK, 0, 0, 0), gable(50, 14, 140, 0x3a3f46, 24));
        g.children.slice(-1)[0].rotation.y = Math.PI / 2;
        for (const x of [-22, 22]) add(g, box(14, 44, 14, BRICK, x, 0, 26), spire(10, 18, 0x3a3f46, x, 44, 26), sph(1, GOLD, x, 63, 26));
        add(g, box(14, 6, 52, 0x333333, 0, 0, 0));   // 自行车穿过的通道
        for (let i = 0; i < 12; i++) add(g, box(4, 10, 0.3, 0xe8e2d4, -66 + i * 12, 8, 25.2));
        add(g, water(70, 30).translateZ(70));
        return { g, h: 63 };
      }
      if (o.clock) {        // 奥赛:旧火车站
        add(g, ground(220, 100, 0xbdb6a6), box(180, 28, 60, PALE, 0, 0, 0));
        const vault = at(mesh(new T.CylinderGeometry(28, 28, 175, 24, 1, false, 0, Math.PI), 0x8ea0a8, { phong: true }), 0, 28, 0); vault.rotation.z = Math.PI / 2; vault.rotation.y = 0; g.add(vault);
        for (const x of [-84, 84]) add(g, box(14, 34, 62, PALE, x, 0, 0), disc(5, 0xfdfbf0, x, 28, 31.1));
        return { g, h: 56 };
      }
      if (o.opera) {
        add(g, ground(160, 200, 0xbdb6a6), box(100, 32, 150, STONE, 0, 0, 0), box(100, 12, 18, 0xe8d8a0, 0, 32, 60), at(mesh(new T.SphereGeometry(26, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), GREEN), 0, 32, -5), gable(70, 22, 40, GREEN, 32, 0, -50));
        for (let i = 0; i < 14; i++) add(g, cyl(0.8, 0.8, 14, 0xf0ead8, -42 + i * 6.5, 14, 75.5, 8));
        for (const x of [-48, 48]) add(g, sph(3, GOLD, x, 46, 66));
        return { g, h: 60 };
      }
      const n = o.cols || 8, W = n * 9;
      add(g, ground(W * 2.4, W * 1.8, 0xcfc6b2), box(W * 1.9, 20, W * 0.9, STONE, 0, 0, -W * 0.25), box(W + 10, 4, 30, 0xd8d0c0, 0, 0, W * 0.25));
      for (let i = 0; i < n; i++) add(g, cyl(1.6, 1.8, 18, 0xf2eee4, -W / 2 + 4.5 + i * 9, 4, W * 0.25 + 8, 14));
      add(g, box(W + 4, 3, 22, PALE, 0, 22, W * 0.25 + 2), gable(W + 4, 8, 22, PALE, 25, 0, W * 0.25 + 2));
      return { g, h: 34 };
    },
    modernmuseum() {
      const g = new T.Group();
      add(g, ground(160, 120, 0x9ab07a), box(50, 20, 40, 0xf2f2ee, -20, 0, 0), winBox(48, 3, 0.4, 0xf2f2ee, 0x445566, -20, 16, 20.2));
      const wing = at(mesh(new T.CylinderGeometry(22, 22, 14, 32), 0x9ab0c0, { phong: true, opacity: 0.85 }), 35, 7, 10); wing.scale.z = 0.6; g.add(wing);
      return { g, h: 25 };
    },
    louvre() {
      const g = new T.Group(), c = 0xe3d6b8;
      add(g, ground(420, 320, 0xd8ccb0));
      add(g, box(380, 24, 32, c, 0, 0, -120), box(32, 24, 220, c, -175, 0, -10), box(32, 24, 220, c, 175, 0, -10), box(240, 24, 32, c, 0, 0, -10));
      add(g, gable(32, 10, 380, SLATE, 24, 0, -120)); g.children.slice(-1)[0].rotation.y = Math.PI / 2;
      for (const x of [-175, 175]) add(g, gable(32, 10, 220, SLATE, 24, x, -10));
      for (const x of [-120, 0, 120]) add(g, box(28, 34, 34, c, x, 0, -120), box(22, 8, 28, SLATE, x, 34, -120));
      const pyr = at(mesh(new T.ConeGeometry(25, 21.6, 4), 0x9fc9e0, { phong: true, shininess: 120, opacity: 0.75 }), 0, 10.8, 80); pyr.rotation.y = Math.PI / 4; g.add(pyr);
      const pool = water(90, 90).translateZ(80); g.add(pool);
      g.userData.yearParts = [{ o: pyr, y0: 1988.5 }, { o: pool, y0: 1988.5 }];
      return { g, h: 34 };
    },
    pompidou() {
      const g = new T.Group();
      add(g, ground(170, 120, 0xc8b89a), winBox(160, 42, 60, 0xd8dee4, 0x8fa8b8, 0, 0, 0, 7, { vert: true }));
      const cols = [0x1e88e5, 0x43a047, 0xfdd835, 0xe53935];
      for (let i = 0; i < 16; i++) { const p = cyl(1.4, 1.4, 42, cols[i % 4], -75 + i * 10, 0, 32, 10); g.add(p); }
      for (let k = 0; k < 6; k++) add(g, cyl(1.8, 1.8, 30, cols[k % 4], -60 + k * 24, 42, -26, 10));
      const esc = box(3, 3, 3, 0xe53935, 0, 0, -32); esc.scale.set(1, 1, 1); g.add(esc);
      const tubeE = tube([V(-70, 4, -33), V(0, 22, -33), V(70, 40, -33)], 1.8, 0xe53935); g.add(tubeE);
      return { g, h: 48 };
    },
    nemo() {
      const g = new T.Group();
      const sh = new T.Shape([new T.Vector2(-60, 0), new T.Vector2(60, 0), new T.Vector2(60, 34), new T.Vector2(-20, 34), new T.Vector2(-60, 6)]);
      const geo = new T.ExtrudeGeometry(sh, { depth: 40, bevelEnabled: false }); geo.translate(0, 0, -20); geo.rotateY(Math.PI / 2);
      g.add(mesh(geo, 0x2e8b6a, { flat: true }));
      return { g, h: 34 };
    },
    powerstation() {
      const g = new T.Group();
      add(g, ground(220, 140, 0x9a9a92), winBox(200, 30, 60, 0x8a4a32, 0x5a3a2a, 0, 0, 0, 10, { vert: true }), box(16, 99, 16, 0x8a4a32, 0, 0, 0), box(17, 4, 17, 0xd0d8e0, 0, 99, 0, { opacity: 0.7 }));
      return { g, h: 103 };
    },
    /* ---------- 宫殿 ---------- */
    palaceeu(o) {
      const g = new T.Group(), Wd = o.long ? 108 : 80, c = o.long ? 0xe8e0cc : 0xd8cbb0;
      add(g, ground(Wd * 2, Wd * 1.6, 0xd0c8b8), winBox(Wd, 24, 30, c, 0x5a6878, 0, 0, 0, 5), box(Wd, 2, 30, 0x8a8478, 0, 24, 0));
      if (o.long) {
        add(g, box(30, 4, 1, c, 0, 24, 15.5), gable(30, 6, 3, c, 26, 0, 15));
        for (let i = 0; i < 6; i++) add(g, cyl(1, 1, 16, 0xf4f0e6, -12.5 + i * 5, 6, 16.5, 10));
        add(g, cyl(0.3, 0.3, 10, 0x666666, 0, 26, 0), box(4, 2.5, 0.1, 0xc62828, 2, 33, 0));
        add(g, cyl(5, 6, 8, 0xf2efe8, 0, 0, 90, 16), cyl(1.6, 2, 10, 0xf2efe8, 0, 8, 90, 12), sph(2.2, GOLD, 0, 20, 90, { phong: true }));
        for (let i = 0; i < 30; i++) add(g, box(0.15, 2.5, 0.15, 0x222222, -60 + i * 4.1, 0, 45));
        const r = TS3D.rng(5); for (let i = 0; i < 6; i++) { const p = person(0xc62828, 0x222222); p.position.set(-30 + i * 12, 0, 40); p.scale.setScalar(1.1); add(p, cyl(0.25, 0.25, 0.5, 0x111111, 0, 1.75, 0, 8)); g.add(p); }
      } else {
        add(g, gable(Wd * 0.4, 6, 4, c, 24, 0, 15), cyl(4, 4, 6, c, 0, 26, 0, 8), sph(4.2, GREEN, 0, 32, 0), cyl(0.4, 0.4, 6, GOLD, 0, 35, 0));
        for (let k = 0; k < 8; k++) { const p = person([0x5d4037, 0x1565c0, 0xc62828, 0x2e7d32][k % 4], 0x333333); p.position.set(-30 + k * 8, 0, 50 + (k % 3) * 6); g.add(p); }
        add(g, cyl(2.5, 3, 22, 0xe8e2d4, 40, 0, 60, 12));
      }
      return { g, h: o.long ? 34 : 38 };
    },
    column(o) {
      const g = new T.Group(), H = o.h || 40;
      add(g, ground(150, 120, 0xcfc6b2), water(26, 18, true).translateX(-30).translateZ(-15), water(26, 18, true).translateX(30).translateZ(-15));
      if (o.obelisk) { add(g, box(5, 4, 5, 0x8a8478, 0, 0, 0), cyl(0.9, 1.7, H, 0xd8b88a, 0, 4, 0, 4), spire(1.2, 2.2, GOLD, 0, 4 + H, 0)); return { g, h: H + 6 }; }
      add(g, box(9, 10, 9, 0xbfb8a8, 0, 0, 0), cyl(1.8, 2.1, H - 16, 0xd8d0c0, 0, 10, 0, 16), cyl(2.6, 2.2, 2, 0xc9b87a, 0, H - 6, 0, 12), person(0x6b6b6b, 0x6b6b6b));
      g.children.slice(-1)[0].position.set(0, H - 4, 0); g.children.slice(-1)[0].scale.setScalar(2.6);
      if (o.lions) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, lx = Math.cos(a) * 11, lz = Math.sin(a) * 11; add(g, box(4, 3, 4, 0xbfb8a8, lx, 0, lz)); const lion = C.quad({ c: 0x3e3a34, bw: 0.6, bl: 1.6, lh: 0.5, lw: 0.25, nl: 0.4, nk: -0.2, hl: 0.7 }); lion.scale.setScalar(2.2); lion.position.set(lx, 3 + 1.2, lz); lion.rotation.y = a + Math.PI / 2; g.add(lion); }
      return { g, h: H };
    },
    arch() {
      const g = new T.Group(), c = 0xe8e0cc;
      add(g, ground(240, 240, 0xd0c8b8, true));
      add(g, box(16, 30, 22, c, -15.5, 0, 0), box(16, 30, 22, c, 15.5, 0, 0), box(47, 20, 22, c, 0, 30, 0), box(48, 3, 23, 0xd8d0b8, 0, 47, 0));
      const a = at(mesh(new T.CylinderGeometry(7.5, 7.5, 22, 20, 1, false, 0, Math.PI), c), 0, 30, 0); a.rotation.x = Math.PI / 2; a.rotation.z = Math.PI / 2; g.add(a);
      for (let i = 0; i < 12; i++) { const ang = i / 12 * Math.PI * 2; add(g, box(4, 0.1, 110, 0x777777, Math.cos(ang) * 60, 0.05, Math.sin(ang) * 60)); g.children.slice(-1)[0].rotation.y = -ang + Math.PI / 2; }
      return { g, h: 50 };
    },
    fortress() {
      const g = new T.Group(), c = 0xd8cfb8;
      add(g, ground(230, 230, 0x7aa05a));
      for (const [w, d] of [[200, 200], [140, 140]]) { add(g, box(w, w === 200 ? 8 : 12, 4, c, 0, 0, -d / 2), box(w, w === 200 ? 8 : 12, 4, c, 0, 0, d / 2), box(4, w === 200 ? 8 : 12, d, c, -w / 2, 0, 0), box(4, w === 200 ? 8 : 12, d, c, w / 2, 0, 0)); for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, cyl(5, 5, w === 200 ? 11 : 16, c, x * w / 2, 0, z * d / 2, 12)); }
      add(g, box(36, 27, 32, 0xefe9da, 0, 0, 0));
      for (const x of [-1, 1]) for (const z of [-1, 1]) { const tw = x === 1 && z === -1 ? cyl(4.5, 4.5, 34, 0xefe9da, x * 18, 0, z * 16, 14) : box(7, 32, 7, 0xefe9da, x * 18, 0, z * 16); g.add(tw); add(g, at(mesh(new T.SphereGeometry(4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x6b6f70), x * 18, 34, z * 16)); }
      return { g, h: 38 };
    },
    college() {
      const g = new T.Group(), c = 0xd8c9a6;
      add(g, ground(190, 190, 0xcfc6b2), ground(110, 110, 0x7cb342));
      for (const [x, z, w, d] of [[0, -70, 150, 22], [0, 70, 150, 22], [-70, 0, 22, 120], [70, 0, 22, 120]]) add(g, box(w, 14, d, c, x, 0, z), gable(Math.min(w, d), 6, Math.max(w, d), 0x6b6a68, 14, x, z));
      g.children.filter(m => m.geometry && m.geometry.type === 'ExtrudeGeometry').slice(0, 2).forEach(m => { m.rotation.y = Math.PI / 2; });
      add(g, box(20, 24, 24, c, 0, 0, 70)); for (const x of [-9, 9]) for (const z of [60, 80]) add(g, cyl(2, 2, 28, c, x, 0, z, 8));
      add(g, cyl(5, 5, 4, 0xbfb8a8, 0, 0, 0, 8), cyl(3, 3, 3, 0xbfb8a8, 0, 4, 0, 8), at(mesh(new T.ConeGeometry(4, 3, 8), 0x6b6a68), 0, 8.5, 0));
      const tree = C.tree('round', 1); tree.position.set(14, 0, 82); g.add(tree);
      return { g, h: 28 };
    },
    canalrow(o) {
      const g = new T.Group(), r = TS3D.rng(o.church ? 3 : 7), cols = [0x5a3428, 0x7a4a34, 0x3f2a22, 0x8a5a44, 0x4a3a30, 0x9a6a4a];
      for (let i = 0; i < 10; i++) {
        const x = -45 + i * 9.5, h = 13 + r() * 6, c = cols[i % cols.length];
        add(g, winBox(8.6, h, 12, c, 0xe8e8e0, x, 0, 0, 3.2), gable(8.6, 4, 1, c, h, x, 6));
        if (i % 3 === 0) add(g, box(4, 3, 1, 0xf2efe6, x, h + 2, 6.4)); else add(g, gable(8.6, 4, 12, 0x3a3f46, h, x, 0));
      }
      add(g, water(110, 22).translateZ(22), ground(110, 8, 0x8a8478).translateZ(9));
      if (o.church) { const t = new T.Group(); add(t, box(30, 22, 60, BRICK, 0, 0, 0), gable(30, 10, 60, 0x3a3f46, 22), box(12, 50, 12, 0xa85a3a, 0, 0, 34), cyl(5, 5, 14, 0x3a6aa8, 0, 50, 34, 8), at(mesh(new T.ConeGeometry(5, 18, 8), 0x3a6aa8), 0, 73, 34)); t.position.set(10, 0, -70); g.add(t); }
      return { g, h: o.church ? 82 : 22 };
    },
    windmill() {
      const g = new T.Group();
      add(g, ground(60, 60, 0x7cb342, true), cyl(4.5, 7, 6, 0xa08a6a, 0, 0, 0, 8), cyl(3, 5, 14, 0x6a4a2e, 0, 6, 0, 8), at(mesh(new T.SphereGeometry(3.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x5a3e2a), 0, 20, 0));
      const sails = new T.Group(); sails.position.set(0, 20.5, 4);
      for (let k = 0; k < 4; k++) { const s = new T.Group(); s.rotation.z = k * Math.PI / 2 + 0.3; add(s, box(0.4, 12, 0.3, 0x5a3e2a, 0, 0, 0), box(2.4, 10, 0.1, 0xe8e2d4, 1.3, 2, 0, { opacity: 0.9 })); sails.add(s); }
      g.add(sails); g.userData.spin = sails;
      return { g, h: 33 };
    },
    /* ---------- 桥 ---------- */
    towerbridge(o) {
      const g = new T.Group(), len = o.len || 260, c = 0xd8d0c0;
      add(g, box(14, 1.5, len, 0x4a6a8a, 0, 9, 0));
      for (const z of [-40, 40]) {
        add(g, box(20, 9, 24, 0xa8a090, 0, 0, z), box(16, 56, 18, c, 0, 9, z));
        for (const x of [-7, 7]) for (const zz of [-8, 8]) add(g, spire(1.8, 9, 0x5a6068, x, 65, z + zz, 8));
        add(g, spire(6, 12, 0x5a6068, 0, 65, z));
      }
      add(g, box(4, 4, 62, 0x4a6a8a, -4, 52, 0), box(4, 4, 62, 0x4a6a8a, 4, 52, 0));
      for (const s of [-1, 1]) add(g, tube([V(-6, 52, s * 49), V(-6, 26, s * 85), V(-6, 11, s * len / 2)], 0.6, 0x4a6a8a), tube([V(6, 52, s * 49), V(6, 26, s * 85), V(6, 11, s * len / 2)], 0.6, 0x4a6a8a));
      return { g, h: 76 };
    },
    suspbridge(o) {
      const g = new T.Group(), len = o.len || 1000, c = 0xc8b89a, deck = 40;
      add(g, box(26, 2, len, 0x6a6a6a, 0, deck, 0));
      for (const z of [-len * 0.24, len * 0.24]) {
        add(g, box(30, deck + 45, 16, c, 0, 0, z));
        for (const x of [-7, 7]) add(g, box(6, 22, 16.2, 0x2a2a2a, x, deck + 6, z));
      }
      for (const x of [-12, 12]) {
        const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, z = -len / 2 + t * len, span = Math.abs(z) < len * 0.24 ? (z / (len * 0.24)) ** 2 : ((Math.abs(z) - len * 0.24) / (len * 0.26)); pts.push(V(x, Math.abs(z) < len * 0.24 ? deck + 8 + 37 * span : deck + 45 - 40 * span, z)); }
        g.add(tube(pts, 0.6, 0x555555));
        for (let i = 0; i < 40; i++) { const z = -len * 0.48 + i * len * 0.024; const p = pts[Math.round((z + len / 2) / len * 24)]; add(g, box(0.15, Math.max(1, p.y - deck), 0.15, 0x777777, x, deck, z)); }
      }
      return { g, h: deck + 45 };
    },
    /* ---------- 雕像 ---------- */
    statue() {
      const g = new T.Group(), gr = 0x6fb59a, st = 0xc8bca8;
      add(g, ground(170, 140, 0x7cb342), cyl(26, 28, 8, st, 0, 0, 0, 11), box(18, 27, 18, st, 0, 8, 0), box(14, 20, 14, 0xd8ccb8, 0, 35, 0));
      const s = new T.Group(); s.position.y = 55; g.add(s);
      add(s, cyl(3.2, 6, 26, gr, 0, 0, 0, 12), cyl(2.2, 3.4, 6, gr, 0, 26, 0, 12), sph(2.6, gr, 0, 34, 0));
      for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.35; const ray = at(mesh(new T.ConeGeometry(0.35, 3, 4), gr), Math.sin(a) * 2.4, 36.5 + Math.cos(a) * 0.6, Math.cos(a) * 0.2 + 1); ray.rotation.z = -a; ray.rotation.x = -0.3; s.add(ray); }
      add(s, tube([V(2.5, 29, 0), V(4, 34, 0), V(4.2, 42, 0)], 0.9, gr), cyl(1.2, 0.6, 3, gr, 4.2, 42, 0, 8), sph(1.4, 0xffc107, 4.2, 46, 0, { basic: true }));
      add(s, box(1.5, 3.5, 0.7, gr, -3, 22, 1.8));
      return { g, h: 93 };
    },
    /* ---------- 摩天楼 ---------- */
    skyscraper(o) {
      const g = new T.Group(), H = o.h;
      if (o.kind === 'twin') {
        add(g, ground(300, 300, 0xb8b4aa));
        for (const [x, z, h] of [[-40, -40, 417], [40, 40, 415]]) { add(g, winBox(63, h, 63, 0xc8ced6, 0x6a7888, x, 0, z, 6, { vert: true })); if (h > 416) add(g, cyl(0.8, 1.6, 110, 0xdddddd, x, h, z, 6)); }
        for (let i = 0; i < 5; i++) add(g, winBox(40, 30 + i * 6, 40, 0x9aa0a8, 0x5a6878, -120 + i * 55, 0, 120));
        return { g, h: H };
      }
      if (o.kind === 'one') {
        const geo = new T.CylinderGeometry(15, 42, H * 0.76, 4, 8); geo.rotateY(Math.PI / 4);
        const m = new T.Mesh(geo, new T.MeshPhongMaterial({ color: 0x9ec2dc, shininess: 120, specular: 0xffffff })); m.position.y = 60 + H * 0.38; g.add(m);
        add(g, box(60, 60, 60, 0xb8c4cc, 0, 0, 0, { phong: true }), cyl(1.2, 2.5, H * 0.17, 0xeeeeee, 0, H * 0.83 - 15, 0, 8));
        const pools = []; for (const [x, z] of [[-30, -170], [70, -170]]) { const p = water(60, 60).translateX(x).translateZ(z); g.add(p); pools.push(p); add(g, box(66, 0.6, 3, 0x333333, x, 0, z - 31), box(66, 0.6, 3, 0x333333, x, 0, z + 31)); }
        g.userData.yearParts = pools.map(p => ({ o: p, y0: 2011.69 }));
        return { g, h: H };
      }
      if (o.kind === 'shard') {
        const geo = new T.CylinderGeometry(1.5, 40, H, 4, 1); geo.rotateY(Math.PI / 4);
        const m = new T.Mesh(geo, new T.MeshPhongMaterial({ color: 0xb8d4e8, shininess: 140, specular: 0xffffff, flatShading: true })); m.position.y = H / 2; g.add(m);
        return { g, h: H };
      }
      if (o.kind === 'flatiron') {
        const geo = new T.CylinderGeometry(30, 30, H, 3, 1); const m = new T.Mesh(geo, winMat(0xd8c8a8, 0x6a6a6a, 18, 22)); m.position.y = H / 2; m.scale.z = 0.45; m.rotation.y = -0.45; g.add(m);
        return { g, h: H };
      }
      if (o.kind === 'empire') {
        let y = 0; for (const [w, h] of [[110, 25], [70, 255], [50, 40], [30, 30], [12, 20]]) { g.add(winBox(w, h, w * 0.8, 0xd0c8b8, 0x5a5a5a, 0, y, 0, 4, { vert: true })); y += h; }
        add(g, cyl(2, 4, 60, 0xdddddd, 0, y, 0, 8));
        return { g, h: y + 60 };
      }
      if (o.kind === 'chrysler') {
        add(g, winBox(60, 60, 60, 0xd8d8d8, 0x4a4a4a, 0, 0, 0, 4), winBox(40, 180, 40, 0xe0e0e0, 0x4a4a4a, 0, 60, 0, 4, { vert: true }));
        for (let k = 0; k < 6; k++) add(g, cyl(18 - k * 3, 20 - k * 3, 9, 0xd8dee6, 0, 240 + k * 9, 0, 8, { phong: true, shininess: 150 }));
        add(g, cyl(0.6, 2.5, 25, 0xe8eef6, 0, 294, 0, 8, { phong: true }));
        return { g, h: H };
      }
      // rock:洛克菲勒中心
      add(g, winBox(60, H, 30, 0xc8beac, 0x4a4a4a, 0, 0, 0, 4, { vert: true }), ground(60, 40, 0xe8f4fa).translateZ(55));
      for (let i = 0; i < 6; i++) add(g, winBox(30, 40 + i * 12, 30, 0xc8beac, 0x4a4a4a, -90 + (i % 3) * 45, 0, i < 3 ? 90 : -70));
      const tr = at(mesh(new T.ConeGeometry(6, 22, 10), 0x2e7d32), 0, 11, 40); g.add(tr); g.userData.yearParts = [{ o: tr, y0: 1931.9 }];
      return { g, h: H };
    },
    /* ---------- 中国北方 ---------- */
    citywall(o) {
      const g = new T.Group(), W = o.w || 1800, D = o.d || 1800, c = 0x8f8676, h = 14;
      for (const [x, z, w, d] of [[0, -D / 2, W, 16], [0, D / 2, W, 16], [-W / 2, 0, 16, D], [W / 2, 0, 16, D]]) add(g, box(w, h, d, c, x, 0, z));
      for (let i = 0; i <= 20; i++) for (const s of [-1, 1]) { add(g, box(10, 4, 18, c, -W / 2 + i * W / 20, h, s * D / 2 - 8 * s + 8 * s)); add(g, box(18, 4, 10, c, s * W / 2, h, -D / 2 + i * D / 20)); }
      for (const [x, z, ry] of [[0, -D / 2, 0], [0, D / 2, 0], [-W / 2, 0, Math.PI / 2], [W / 2, 0, Math.PI / 2]]) { const gt = hall(30, 14, 9, 0xa83a2a, 0x3b3f46, { two: true, cols: 0x8e2a1e }); gt.position.set(x, h, z); gt.rotation.y = ry; g.add(gt); }
      for (const x of [-1, 1]) for (const z of [-1, 1]) { const t = hall(18, 18, 8, 0x8f8676, 0x3b3f46); t.position.set(x * W / 2, h, z * D / 2); g.add(t); }
      return { g, h: h + 30 };
    },
    dragonwall() {
      const g = new T.Group(), cols = [0xf2c12e, 0x2a6fb5, 0x3a9a5a, 0xe85a2a, 0x9a4ab5];
      add(g, ground(110, 70, 0xbdb6a6), box(46, 1.6, 3, 0x8a8478, 0, 0, 0), box(45.5, 6, 2, 0x2a7a6a, 0, 1.6, 0), roof(50, 1.6, 4, 0xe8b830, 7.6));
      for (let k = 0; k < 9; k++) { const x = -20 + k * 5, c = cols[k % cols.length]; const d = tube([V(x - 2, 2.5, 1.2), V(x - 0.5, 4.8, 1.4), V(x + 1, 3.2, 1.3), V(x + 2, 5.6, 1.2)], 0.45, c); g.add(d); add(g, sph(0.8, c, x + 2, 5.8, 1.3)); }
      const hall0 = hall(36, 18, 8, 0xa83a2a, 0x3b3f46, { cols: 0x8e2a1e }); hall0.position.z = -40; g.add(hall0);
      return { g, h: 14 };
    },
    gatetower() {
      const g = new T.Group();
      add(g, ground(60, 60, 0x9a9a92), box(22, 6, 22, 0x8f8676, 0, 0, 0));
      const a = hall(16, 16, 6, 0xa83a2a, 0x3b3f46, { cols: 0x8e2a1e, two: true }); a.position.y = 6; g.add(a);
      const b = hall(10, 10, 4, 0xa83a2a, 0x3b3f46); b.position.y = 22; g.add(b);
      return { g, h: 32 };
    },
    grotto() {
      const g = new T.Group(), c = 0xb89a6a, r = TS3D.rng(460);
      add(g, ground(900, 240, 0xc8b48a), box(800, 32, 60, c, 0, 0, -60, { flat: true }), box(800, 10, 70, 0x8a9a5a, 0, 32, -65));
      for (let i = 0; i < 45; i++) { const x = -380 + i * 17.5, big = i === 20, w = big ? 18 : 4 + r() * 6, h = big ? 24 : 6 + r() * 12; add(g, box(w, h, 2, 0x3a2a1a, x, big ? 3 : 4 + r() * 10, -29.5)); }
      const B = new T.Group(); B.position.set(-380 + 20 * 17.5, 3, -29); g.add(B);
      add(B, cyl(5, 7, 10, 0xd0b88a, 0, 0, 0, 12), cyl(3, 4.5, 6, 0xd0b88a, 0, 10, 0, 12), sph(2.8, 0xd0b88a, 0, 18.5, 0), cyl(5.5, 5.5, 1.4, 0xb89a6a, 0, 0.5, 2, 16));
      add(g, forest(scatter(60, 380, 30, 461).map(p => [p[0], p[1] - 70, p[2]]), 'round').translateY(42));
      add(g, hall(30, 14, 7, 0xa83a2a, 0x3b3f46, { cols: 0x8e2a1e }).translateZ(60));
      return { g, h: 50 };
    },
    roundsq() {
      const g = new T.Group(), r = TS3D.rng(1899);
      add(g, ground(213, 213, 0xd8d2c4, true), ground(120, 120, 0x7cb342, true), water(20, 20, true));
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + 0.31, x = Math.cos(a) * 150, z = Math.sin(a) * 150, b = new T.Group();
        add(b, winBox(48, 18 + r() * 8, 28, [0xe8dcc0, 0xd8c8a8, 0xc8b898, 0xe0d0b8][i % 4], 0x5a6878, 0, 0, 0, 5));
        if (i % 3 === 0) add(b, cyl(6, 6, 6, 0xe8dcc0, 0, 24, 0, 12), sph(6, GREEN, 0, 30, 0));
        b.position.set(x, 0, z); b.rotation.y = -a + Math.PI / 2; g.add(b);
      }
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const s = box(10, 0.1, 80, 0x555555, 0, 0.1, 0); const p = new T.Group(); p.add(s); s.position.z = 145; p.rotation.y = a; g.add(p); }
      return { g, h: 36 };
    },
    beach(o) {
      const g = new T.Group();
      add(g, ground(300, 120, 0xe8d8a8).translateZ(40), winBox(70, 18, 40, 0xe8f0f4, 0x4a90c0, -60, 0, -50), at(mesh(new T.SphereGeometry(20, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x8fc8e8, { phong: true, opacity: 0.8 }), 40, 0, -50));
      if (o.tigers) for (let k = 0; k < 6; k++) { const t = C.quad({ c: 0xe08a2a, bw: 0.5, bl: 1.4, lh: 0.6, lw: 0.2, nl: 0.4, nk: -0.2, hl: 0.6 }); t.scale.setScalar(3); t.position.set(-20 + k * 7, 3, 10 + (k % 2) * 5); t.rotation.y = k * 0.6; g.add(t); }
      add(g, box(12, 4, 12, 0x8a8478, 0, 0, 12));
      return { g, h: 22 };
    },
    port() {
      const g = new T.Group();
      add(g, ground(260, 160, 0x9a9a92), winBox(80, 20, 30, 0xe8e8e0, 0x4a6a8a, -60, 0, -40));
      for (const x of [-40, 30, 90]) { const cr = new T.Group(); add(cr, box(2, 40, 2, 0xd84315, -8, 0, 0), box(2, 40, 2, 0xd84315, 8, 0, 0), box(2, 2, 60, 0xd84315, 0, 40, 10)); cr.position.set(x, 0, 30); g.add(cr); }
      for (const [x, c] of [[-10, 0xc62828], [70, 0x1565c0]]) { add(g, box(16, 8, 90, c, x, 0, 110), box(12, 10, 20, 0xf5f5f5, x, 8, 130)); }
      return { g, h: 50 };
    },

    /* ---------- 可以进去的家:住宅小区,最前面一栋亮着暖黄色的窗,楼前有"家"的牌子 ---------- */
    homeblk(o) {
      const g = new T.Group(), old = o.style === 'yulin', fl = old ? 7 : 16, H = fl * 3.1, W = old ? 46 : 26, D = 13; add(g, ground(150, 130, 0x9fae88, true), box(8, 0.3, 120, 0xb9b2a4, 0, 0, 6));
      const block = (x, z, c, main) => {
        add(g, winBox(W, H, D, c, main ? 0xffd98a : 0x6f8494, x, 0, z, 3.1), box(W + 1.5, 1, D + 1.5, old ? 0x8a4a38 : 0xd8d4cc, x, H, z)); const n = old ? 6 : 3;
        for (let f = 1; f < fl; f++) for (let k = 0; k < n; k++) { const bx = x - W / 2 + (k + 0.5) * W / n; add(g, box(W / n * 0.66, 1, 1.6, old ? 0xe4dcc8 : 0xf2f0ea, bx, f * 3.1, z + D / 2 + 0.8)); if ((f + k) % 2 === 0) add(g, box(W / n * 0.55, 0.6, 0.5, [0x4f9a4a, 0xd85a7a, 0x6fae52, 0xf2b84a][(f * 3 + k) % 4], bx, f * 3.1 + 1, z + D / 2 + 1.3)); }
        for (let k = 0; k < (old ? 3 : 1); k++) add(g, box(2.4, 2.8, 0.6, 0x5a4636, x - W / 2 + (k + 0.5) * W / (old ? 3 : 1), 0, z + D / 2 + 0.2));
      };
      block(-34, -38, old ? 0xd9c8a6 : 0xd8dcd8, false); block(34, -38, old ? 0xc98f72 : 0xc8d2d8, false); block(-38, 14, old ? 0xc9a184 : 0xe2ddd0, false); block(36, 14, old ? 0xe6d2a0 : 0xf0e2c4, true);
      // 小区大门和红色的屋顶牌子
      add(g, box(2, 6, 2, 0xc9b79a, -8, 0, 62), box(2, 6, 2, 0xc9b79a, 8, 0, 62), box(20, 2.2, 1.4, 0xc23a2e, 0, 5.4, 62)); const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c23a2e'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffe9a8'; x.font = 'bold 84px sans-serif'; x.textAlign = 'center'; x.fillText(old ? '🏠 玉 林' : '🏠 簇 桥', 256, 96);
      const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; for (const [px, py, pz, w] of [[0, 6.5, 62.8, 16], [36, H + 6, 14, old ? 30 : 24]]) { const p = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide })); p.position.set(px, py, pz); g.add(p); } add(g, cyl(0.3, 0.3, 5, 0x666666, 26, H, 14, 6), cyl(0.3, 0.3, 5, 0x666666, 46, H, 14, 6));
      add(g, forest(scatter(old ? 34 : 22, 66, 56, old ? 71 : 73, (a, b) => Math.abs(a) < 7 || (Math.abs(Math.abs(a) - 35) < W / 2 + 4 && (Math.abs(b + 38) < 12 || Math.abs(b - 14) < 12))), 'round')); return { g, h: H + 10 };
    },

    /* ---------- 上海 ---------- */
    /** 东方明珠:三根斜撑 + 三根直柱 + 11 个球 + 天线 */
    pearltower() {
      const g = new T.Group(), PK = 0xb84a6a, CO = 0xc9ccd2; add(g, ground(150, 150, 0xb8c4a8, true));
      for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5, c = Math.cos(a), s = Math.sin(a), st = mesh(new T.CylinderGeometry(3.4, 3.4, 116, 12), CO); st.position.set(c * 34, 48, s * 34); st.quaternion.setFromUnitVectors(V(0, 1, 0), V(-c * 58, 100, -s * 58).normalize()); g.add(st); add(g, cyl(4.2, 4.2, 286, CO, c * 9, 0, s * 9, 12), sph(6, PK, c * 58, 6, s * 58)); }
      add(g, sph(25, PK, 0, 93, 0), sph(22.5, PK, 0, 272, 0), sph(7, PK, 0, 342, 0), cyl(3.6, 4.4, 60, CO, 0, 284, 0, 12), cyl(0.4, 2.2, 120, 0xe8e8ec, 0, 348, 0, 8));
      for (let k = 0; k < 5; k++) add(g, sph(6, PK, 0, 138 + k * 24, 0)); for (const [y, r] of [[93, 25.2], [272, 22.7]]) add(g, at(mesh(new T.CylinderGeometry(r, r, 5, 32, 1, true), 0x5a7890), 0, y, 0));
      return { g, h: 468 };
    },
    /** 上海中心:圆角三角形截面,越高越小,一共转 120 度 */
    twisttower() {
      const g = new T.Group(), H = 610, N = 60, M2 = 36, pos = [], idx = [], uv = [];
      for (let i = 0; i <= N; i++) { const t = i / N, R = 42 * (1 - 0.45 * t), tw = t * Math.PI * 2 / 3; for (let j = 0; j <= M2; j++) { const a = j / M2 * Math.PI * 2, r = R * (0.9 + 0.13 * Math.cos(3 * a)) * (Math.abs(a - 0.3) < 0.1 ? 0.86 : 1); pos.push(Math.cos(a + tw) * r, t * H + (i === N ? Math.cos(a) * 14 : 0), Math.sin(a + tw) * r); uv.push(j / M2 * 20, t * 90); } }
      for (let i = 0; i < N; i++) for (let j = 0; j < M2; j++) { const a = i * (M2 + 1) + j, b = a + M2 + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = winMat(0xa9c4d6, 0x7fa3bd, 1, 1), mat = new T.MeshPhongMaterial({ map: m.map, shininess: 110, specular: 0x99aabb, side: T.DoubleSide }); add(g, new T.Mesh(geo, mat), cyl(20, 21, 600, 0x8fa9ba, 0, 0, 0, 16), box(110, 24, 80, 0x9fb2be, 0, 0, 0)); return { g, h: 632 };
    },
    /** 金茂大厦:层层收进的宝塔 */
    jinmao() {
      const g = new T.Group(); let y = 0, w = 54; const hs = [52, 45, 42, 40, 37, 34, 30, 26, 22, 18, 14]; hs.forEach((h, i) => { add(g, winBox(w, h, w, 0xc6ccc4, 0x7c8a90, 0, y, 0, 4, { vert: true }), box(w + 3, 1.6, w + 3, 0xe2e6e0, 0, y + h - 1.6, 0)); y += h; w *= i < 6 ? 0.955 : 0.86; });
      add(g, spire(w * 0.7, 22, 0xd8dcd6, 0, y, 0, 8), cyl(0.5, 1, 38, 0xe8e8e8, 0, y + 18, 0, 6), box(90, 18, 70, 0xb8beb8, 0, 0, 0)); return { g, h: 421 };
    },
    /** 环球金融中心:方形底座向上收成一条边,顶上有梯形洞 */
    opener() {
      const g = new T.Group(), geo = new T.BoxGeometry(58, 420, 58, 1, 14, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 210) / 420; p.setZ(i, p.getZ(i) * (1 - 0.72 * t)); p.setX(i, p.getX(i) * (1 - 0.06 * t)); } geo.computeVertexNormals();
      const m = new T.Mesh(geo, winMat(0x8fb0c6, 0x5d8099, 14, 90)); m.position.y = 210; add(g, m, box(9, 62, 15, 0x86a7bd, -22.5, 420, 0), box(9, 62, 15, 0x86a7bd, 22.5, 420, 0), box(54, 12, 14, 0x86a7bd, 0, 480, 0), box(42, 5, 14, 0x9ab8ca, 0, 418, 0), box(100, 16, 80, 0xa8b4bc, 0, 0, 0)); return { g, h: 492 };
    },
    /** 外滩:一排老洋楼,中间是海关钟楼、汇丰圆顶、和平饭店绿尖顶;正面朝东 */
    bund() {
      const g = new T.Group(), C2 = [0xd6cab0, 0xc9bca0, 0xe0d6c0, 0xbdb098], hs = [26, 34, 30, 42, 28, 36, 32, 40, 30, 27, 35, 31]; let z = -215;
      hs.forEach((h, i) => { const d = 30 + (i * 7) % 9, x = -4 + (i % 3); add(g, winBox(34, h, d, C2[i % 4], 0x5b6670, x, 0, z + d / 2, 4.6), box(36, 1.6, d + 1, 0xe8dfca, x, h - 1, z + d / 2)); if (i === 2) add(g, sph(9, 0xbfb59c, x, h, z + d / 2)); if (i === 5) { add(g, box(13, 24, 13, C2[1], x, h, z + d / 2), spire(9, 9, 0x8a8472, x, h + 24, z + d / 2)); for (const a of [0, 1, 2, 3]) { const q = a * Math.PI / 2; add(g, disc(4.6, 0xfaf6e6, x + Math.sin(q) * 6.6, h + 15, z + d / 2 + Math.cos(q) * 6.6, q)); } } if (i === 8) add(g, spire(12, 19, 0x4f8a6a, x, h, z + d / 2)); if (i === 1 || i === 10) for (let k = -1; k <= 1; k++) add(g, cyl(1, 1, h * 0.5, 0xeee6d2, x + 18, h * 0.12, z + d / 2 + k * 7, 8)); z += d + 3; });
      add(g, ground(30, 440, 0xcfc8b8).translateX(38)); for (let i = 0; i < 12; i++) add(g, cyl(0.15, 0.2, 5, 0x333333, 48, 0, -200 + i * 36, 6), sph(0.6, 0xfff3c4, 48, 5.3, -200 + i * 36)); return { g, h: 78 };
    },
    /** 豫园:湖心亭、九曲桥、翘角楼阁 */
    yuyuan() {
      const g = new T.Group(), RD = 0x9a3a2a, RF = 0x34383c; add(g, ground(170, 170, 0xb9b09a), water(92, 74).translateX(-10));
      const pv = (x, z, w, d, h, two) => { const q = hall(w, d, h, RD, RF, { two }); q.position.set(x, 0, z); g.add(q); }; pv(-10, 0, 20, 16, 7, true); for (const [x, z] of [[-24, -9], [4, 9]]) { add(g, cyl(5, 5, 6, RD, x, 0, z, 6), spire(8.5, 7, RF, x, 6, z, 6)); }
      const pts = [[36, 30], [26, 22], [30, 14], [18, 10], [21, 2], [9, 0]]; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]), m = box(3.4, 1.2, L2 + 3, 0xd9d2c2, (a[0] + b[0]) / 2, 0.6, (a[1] + b[1]) / 2); m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); g.add(m); }
      pv(58, -45, 30, 20, 10, true); pv(58, 48, 30, 20, 10, true); pv(-66, 0, 18, 40, 9, true); pv(-10, -62, 44, 16, 9, true); pv(-14, 62, 40, 16, 8, false); for (let i = 0; i < 7; i++) add(g, at(C.tree(i % 2 ? 'willow' : 'round', 1), -62 + i * 17, 0, i % 2 ? 42 : -42)); return { g, h: 26 };
    },
    /** 上海博物馆:方形底座 + 圆顶盘 + 四个拱耳 */
    dingmuseum() {
      const g = new T.Group(), S2 = 0xd8c6a4; add(g, ground(170, 170, 0xb4c49a, true), box(84, 9, 84, S2, 0, 0, 0), box(70, 7, 70, 0xe2d2b2, 0, 9, 0), cyl(36, 30, 9, S2, 0, 16, 0, 40), cyl(40, 40, 3.5, 0xe8dcc2, 0, 25, 0, 40), sph(16, 0x9fb8c8, 0, 24, 0));
      for (const a of [0, 1, 2, 3]) { const q = at(mesh(new T.TorusGeometry(10, 2, 8, 20, Math.PI), S2), Math.sin(a * Math.PI / 2) * 37, 27, Math.cos(a * Math.PI / 2) * 37); q.rotation.y = a * Math.PI / 2; g.add(q); } return { g, h: 40 };
    },
    /** 张江科学会堂:大块头白色会堂,外墙是一片片三角形陶瓷板(明暗交错),屋顶有花园,门口有大屏幕(简化示意) */
    scihall() {
      const g = new T.Group(), r = TS3D.rng(31), W = 150, D = 84, H = 30, tri = { a: [], b: [], c: [] }; add(g, ground(230, 170, 0xc9cdc6, true), box(W - 3, H, D - 3, 0x8fa9bb, 0, 0, 0), box(W + 2, 1.2, D + 2, 0xf4f4f0, 0, H, 0), box(W + 1, 0.8, D + 1, 0xf4f4f0, 0, 0, 0));
      const face = (w, f) => { const n = Math.round(w / 6), q = 5, dw = w / n, dh = H / q; for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const x = -w / 2 + i * dw, y = j * dh, up = (i + j) % 2; [[[x, y], [x + dw, y], up ? [x, y + dh] : [x + dw, y + dh]], [up ? [x + dw, y] : [x, y], [x + dw, y + dh], [x, y + dh]]].forEach(t => { const k = r(); if (k < 0.24 || (f === 0 && Math.abs(x + dw / 2) < 24 && j < 3)) return; tri[k < 0.5 ? 'a' : k < 0.78 ? 'b' : 'c'].push(...t.flatMap(([u, v]) => f === 0 ? [u, v, D / 2] : f === 1 ? [-u, v, -D / 2] : f === 2 ? [W / 2, v, -u] : [-W / 2, v, u])); }); } };
      face(W, 0); face(W, 1); face(D, 2); face(D, 3); [['a', 0xf7f6f1], ['b', 0xdedcd4], ['c', 0xc6c8c6]].forEach(([k, c]) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(tri[k], 3)); q.computeVertexNormals(); const m = mesh(q, c); m.material = m.material.clone(); m.material.side = T.DoubleSide; g.add(m); });
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 200; const c = cv.getContext('2d'), lg = c.createLinearGradient(0, 0, 512, 200); lg.addColorStop(0, '#0a2a66'); lg.addColorStop(1, '#0e6aa8'); c.fillStyle = lg; c.fillRect(0, 0, 512, 200); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 58px sans-serif'; c.fillText('张江科学会堂', 256, 84); c.fillStyle = '#7fe9ff'; c.font = 'bold 44px sans-serif'; c.fillText('AI SUMMIT', 256, 152); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const sc = new T.Mesh(new T.PlaneGeometry(34, 13.3), new T.MeshBasicMaterial({ map: tx })); sc.position.set(0, 22.5, D / 2 + 0.6); g.add(sc);
      add(g, box(46, 1, 14, 0xf4f4f0, 0, 14.5, D / 2 + 6), box(44, 13.6, 0.6, 0x5f8fb0, 0, 0, D / 2 + 0.2)); for (const x of [-20, -10, 10, 20]) add(g, cyl(0.5, 0.5, 14.5, 0xf0efe9, x, 0, D / 2 + 12, 10)); for (let i = 0; i < 4; i++) add(g, box(40 - i * 2, 0.35, 3, 0xd9d8d2, 0, i * 0.35, D / 2 + 17 - i * 2));
      for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * (W - 16), z = (r() - 0.5) * (D - 14); add(g, sph(1.6 + r() * 1.4, [0x5f9a4c, 0x76ad58, 0xc85a78, 0x4f8a46][i % 4], x, H + 1.6, z)); } add(g, box(W - 12, 0.4, D - 12, 0x86ab66, 0, H + 1.2, 0)); for (let i = 0; i < 12; i++) { const x = -88 + i * 16; if (Math.abs(x) > 28) add(g, cyl(0.4, 0.5, 5, 0x7a5a3c, x, 0, D / 2 + 22, 6), sph(3.4, 0x6aa04e, x, 7, D / 2 + 22)); }
      return { g, h: 40 };
    },
    /** 武康大楼:船头一样的尖角公寓 */
    wedge() {
      const g = new T.Group(), sh = (k, h, c, y) => { const s = new T.Shape(); s.moveTo(-14 * k, 26); s.lineTo(-4.5 * k, -27); s.quadraticCurveTo(0, -31 * k, 4.5 * k, -27); s.lineTo(14 * k, 26); s.lineTo(-14 * k, 26); const e = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); e.rotateX(-Math.PI / 2); const m = mesh(e, c); m.position.y = y; return m; };
      add(g, ground(90, 90, 0xbab4a8), sh(1, 9, 0xd9d0bc, 0), sh(0.98, 17, 0xa85f45, 9), sh(1.06, 1, 0xe6dfcf, 26), sh(0.98, 4, 0xd9d0bc, 27), sh(1.05, 0.9, 0xe6dfcf, 31), sh(1.04, 0.8, 0xe6dfcf, 9));
      for (let f = 0; f < 5; f++) for (let k = 0; k < 8; k++) for (const s of [-1, 1]) { const t = k / 7.6, z = 22 - t * 44, x = s * (4.7 + t * 9.1), w = box(0.5, 2, 3, 0x3f4a55, x, 10.4 + f * 3.3, z); w.rotation.y = s * 0.175; g.add(w); } return { g, h: 34 };
    }
  });
})();
