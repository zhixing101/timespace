/**
 * city/js/vehicles.js — 交通工具和人物(玩具车风格:圆润、亮色、带灯)
 * 依赖:lib/three.min.js、lib/ts3d.js、js/models.js(在它之后加载,替换 CityModels.vehicle)
 * 提供:
 *   CityModels.vehicle(id)   车头朝 +z,轮子正好落在 y = 0;userData.anim(t, 速度, dt)
 *   CityModels.crew(o)       穿航天员服装的人(有手、有脚、有鞋),关节可以摆姿势
 *   CityModels.boat()        渡轮
 *   CityModels.merge(parts)  把多个几何体合成一个(带顶点颜色),给路上的行人和车辆做实例化
 *   CityModels.npcCarGeo() / pedGeo(phase)  路上的车和行人
 * 单位:米。
 */
(function () {
  const T = THREE, CM = CityModels, V = (x, y, z) => new T.Vector3(x, y, z);
  const matCache = {};
  /** 有光泽的材质(玩具塑料感) */
  function P(c, o) {
    o = o || {}; const k = c + JSON.stringify(o); if (matCache[k]) return matCache[k];
    const m = o.basic ? new T.MeshBasicMaterial({ color: c, transparent: !!o.opacity, opacity: o.opacity || 1 })
      : new T.MeshPhongMaterial({ color: c, shininess: o.shin ?? 70, specular: o.spec ?? 0x555555, transparent: !!o.opacity, opacity: o.opacity || 1, side: o.side || T.FrontSide, map: o.map || null, flatShading: !!o.flat });
    return (matCache[k] = m);
  }
  const mk = (geo, c, o) => new T.Mesh(geo, c && c.isMaterial ? c : P(c, o));
  const put = (m, x, y, z, rx, ry, rz) => { m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; return m; };
  const add = (g, ...a) => { a.forEach(m => g.add(m)); return g; };
  const box = (w, h, d, c, x, y, z, o) => put(mk(new T.BoxGeometry(w, h, d), c, o), x, y, z);   // 中心在 (x,y,z)
  const cyl = (r1, r2, h, c, seg, o) => mk(new T.CylinderGeometry(r1, r2, h, seg || 24), c, o);
  const ball = (r, c, x, y, z, o) => put(mk(new T.SphereGeometry(r, 24, 16), c, o), x, y, z);
  const caps = (r, len, c, o) => mk(new T.CapsuleGeometry(r, len, 6, 16), c, o);
  /** 从 a 到 b 的圆管 */
  function rod(a, b, r, c, seg) { const d = b.clone().sub(a), m = cyl(r, r, d.length(), c, seg || 10); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }
  /** 侧面轮廓(z 向前、y 向上)沿 x 方向挤出,带圆角 */
  function profile(pts, width, c, bevel, o) {
    const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
    const b = bevel ?? 0.08, g = new T.ExtrudeGeometry(s, { depth: width - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 12 });
    g.translate(0, 0, -(width - b * 2) / 2); g.rotateY(-Math.PI / 2); g.computeVertexNormals();
    return mk(g, c, o);
  }
  /** 写字的贴片(车身标志) */
  const texCache = {};
  function decal(key, w, h, draw) {
    let t = texCache[key];
    if (!t) { const c = document.createElement('canvas'); c.width = Math.round(w * 128); c.height = Math.round(h * 128); draw(c.getContext('2d'), c.width, c.height); t = texCache[key] = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; }
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshPhongMaterial({ map: t, transparent: true, shininess: 60, specular: 0x444444, polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  /** 汽车轮胎:圆(48 边),带轮毂;中心在原点,轴沿 x */
  function tire(r, w, rim) {
    const g = new T.Group();
    const t = mk(new T.CylinderGeometry(r, r, w, 48), 0x1d1d1f, { shin: 10 }); t.rotation.z = Math.PI / 2;
    const sideG = new T.TorusGeometry(r * 0.86, r * 0.14, 10, 48);
    for (const s of [-1, 1]) { const tr = mk(sideG, 0x26262a, { shin: 10 }); tr.rotation.y = Math.PI / 2; tr.position.x = s * w * 0.42; g.add(tr); }
    const hub = mk(new T.CylinderGeometry(r * 0.62, r * 0.62, w * 1.04, 32), rim || 0xe8eaee, { shin: 120 }); hub.rotation.z = Math.PI / 2;
    const cap = mk(new T.CylinderGeometry(r * 0.2, r * 0.2, w * 1.1, 16), 0x9aa3ad, { shin: 120 }); cap.rotation.z = Math.PI / 2;
    add(g, t, hub, cap);
    for (let i = 0; i < 5; i++) { const sp = box(w * 1.06, r * 0.5, r * 0.1, 0x8f99a3, 0, 0, 0); sp.rotation.x = i * Math.PI * 2 / 5; sp.geometry = sp.geometry.clone(); sp.geometry.translate(0, r * 0.22, 0); g.add(sp); }
    g.userData.r = r; return g;
  }
  /** 自行车 / 摩托 / 牛车的辐条轮:圆环 + 辐条;中心在原点,轴沿 x */
  function spokes(r, tube, n, c, spokeC, hubR) {
    const g = new T.Group();
    const rimM = mk(new T.TorusGeometry(r - tube, tube, 12, 64), c, { shin: 30 }); rimM.rotation.y = Math.PI / 2; g.add(rimM);
    const hub = mk(new T.CylinderGeometry(hubR || r * 0.08, hubR || r * 0.08, Math.max(0.08, r * 0.18), 16), spokeC || 0xb0b6bc, { shin: 100 }); hub.rotation.z = Math.PI / 2; g.add(hub);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = rod(V(0, 0, 0), V(0, Math.cos(a) * (r - tube), Math.sin(a) * (r - tube)), Math.max(0.006, r * 0.012), spokeC || 0xb0b6bc, 5); g.add(s); }
    g.userData.r = r; return g;
  }
  const spinW = (ws, d) => ws.forEach(w => { w.rotation.x += d; });
  /** 红蓝警灯(交替闪) */
  function lightbar(w, d) {
    const g = new T.Group(), red = box(w * 0.42, 0.11, d, 0xff2a2a, -w * 0.25, 0.08, 0, { basic: true }), blue = box(w * 0.42, 0.11, d, 0x2a6bff, w * 0.25, 0.08, 0, { basic: true });
    add(g, box(w, 0.06, d * 1.2, 0x202226, 0, 0, 0), red, blue);
    red.material = red.material.clone(); blue.material = blue.material.clone();
    g.userData.blink = t => { const on = (t * 3) % 1 < 0.5; red.material.color.setHex(on ? 0xff2a2a : 0x551010); blue.material.color.setHex(on ? 0x10204f : 0x2a6bff); };
    return g;
  }

  /* ================= 人:航天员服装 ================= */
  /**
   * o.suit 衣服颜色(默认白色舱内服) o.trim 蓝色饰条 o.helmet 头盔颜色 o.kid 小朋友(缩小) o.hair 发色
   * userData: upper(上身,绕腰前倾) armL/armR(肩) elbowL/elbowR legL/legR(髋) kneeL/kneeR
   */
  function crew(o) {
    o = o || {}; const suit = o.suit ?? 0xf3f5f8, trim = o.trim ?? 0x1f5fbf, skin = o.skin ?? 0xf2cba6, boot = o.boot ?? 0xffffff;
    const g = new T.Group(), up = new T.Group(); up.position.y = 0.95; g.add(up);
    // 上身
    const torso = caps(0.16, 0.3, suit); torso.scale.set(1.2, 1, 0.78); torso.position.y = 0.27; up.add(torso);
    add(up, put(cyl(0.2, 0.19, 0.07, trim), 0, 0.04, 0));                                        // 腰带
    add(up, put(cyl(0.035, 0.035, 0.36, trim, 8), 0, 0.3, 0.125));                               // 胸前拉链条
    const flag = box(0.09, 0.06, 0.01, 0xde2910, 0.1, 0.42, 0.12, { basic: true }); up.add(flag); // 胸前国旗
    add(up, box(0.02, 0.02, 0.012, 0xffde00, 0.075, 0.435, 0.127, { basic: true }));
    add(up, put(cyl(0.07, 0.08, 0.06, suit), 0, 0.57, 0));                                         // 领口
    // 头
    const head = new T.Group(); head.position.y = 0.72; up.add(head);
    add(head, ball(0.13, skin, 0, 0, 0));
    const hair = put(mk(new T.SphereGeometry(0.135, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), o.hair ?? 0x1c140e), 0, 0.012, -0.012); hair.rotation.x = -0.25; head.add(hair);
    for (const s of [-1, 1]) { add(head, ball(0.017, 0x1a1a1a, s * 0.045, 0.01, 0.118), ball(0.02, skin, s * 0.128, 0, 0)); }
    add(head, box(0.05, 0.012, 0.01, 0xc0645a, 0, -0.05, 0.123));
    if (o.helmet) { const hm = put(mk(new T.SphereGeometry(0.165, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), o.helmet), 0, 0.02, -0.01); head.add(hm); add(head, put(mk(new T.SphereGeometry(0.168, 20, 10, -0.9, 1.8, 1.1, 0.75), 0x22324a, { opacity: 0.75, shin: 120 }), 0, 0.02, 0)); }
    // 手臂
    const arm = s => {
      const sh = new T.Group(); sh.position.set(s * 0.25, 0.47, 0); up.add(sh);
      add(sh, ball(0.075, suit, 0, 0, 0), put(caps(0.058, 0.2, suit), 0, -0.15, 0), put(cyl(0.062, 0.062, 0.03, trim), 0, -0.04, 0));
      const el = new T.Group(); el.position.y = -0.29; sh.add(el);
      add(el, put(caps(0.052, 0.18, suit), 0, -0.13, 0), put(cyl(0.058, 0.058, 0.04, trim), 0, -0.22, 0));
      const hand = new T.Group(); hand.position.y = -0.28; el.add(hand);
      add(hand, ball(0.05, o.glove ?? 0xe9edf2, 0, -0.02, 0.005), put(caps(0.017, 0.035, o.glove ?? 0xe9edf2), s * -0.035, -0.015, 0.03, 0.6));
      sh.userData.el = el; return sh;
    };
    const armL = arm(-1), armR = arm(1);
    // 腿
    const leg = s => {
      const hip = new T.Group(); hip.position.set(s * 0.1, 0.92, 0); g.add(hip);
      add(hip, put(caps(0.078, 0.3, suit), 0, -0.2, 0));
      const kn = new T.Group(); kn.position.y = -0.43; hip.add(kn);
      add(kn, ball(0.07, suit, 0, 0, 0), put(caps(0.066, 0.28, suit), 0, -0.2, 0));
      const shoe = new T.Group(); shoe.position.y = -0.43; kn.add(shoe);
      const sb = caps(0.06, 0.12, boot); sb.rotation.x = Math.PI / 2; sb.scale.set(1.15, 1, 0.8); sb.position.set(0, -0.01, 0.05); shoe.add(sb);
      add(shoe, box(0.13, 0.025, 0.25, trim, 0, -0.055, 0.05));
      hip.userData.kn = kn; return hip;
    };
    const legL = leg(-1), legR = leg(1);
    g.userData = { upper: up, armL, armR, elbowL: armL.userData.el, elbowR: armR.userData.el, legL, legR, kneeL: legL.userData.kn, kneeR: legR.userData.kn, head };
    if (o.kid) g.scale.setScalar(0.65);
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return g;
  }
  /** 走路动画:髋、膝、手臂一起摆 */
  function walk(p, t, amp) {
    const u = p.userData, a = Math.sin(t) * amp;
    u.legL.rotation.x = a; u.legR.rotation.x = -a;
    u.kneeL.rotation.x = Math.max(0, -Math.sin(t + 1.2)) * amp * 1.4; u.kneeR.rotation.x = Math.max(0, Math.sin(t + 1.2)) * amp * 1.4;
    u.armL.rotation.x = -a * 0.8; u.armR.rotation.x = a * 0.8; u.elbowL.rotation.x = -0.25 - Math.max(0, a) * 0.5; u.elbowR.rotation.x = -0.25 - Math.max(0, -a) * 0.5;
    u.upper.position.y = 0.95 + Math.abs(Math.cos(t)) * amp * 0.03;
  }
  /** 坐姿 */
  function sit(p, knee) { const u = p.userData; u.legL.rotation.x = u.legR.rotation.x = -1.45; u.kneeL.rotation.x = u.kneeR.rotation.x = knee ?? 1.45; }
  /** 双手向前握住把手:肩前举 sh、肘弯 el、手臂向内收 inw */
  function grip(p, sh, el, inw) { const u = p.userData; u.armL.rotation.x = u.armR.rotation.x = sh; u.elbowL.rotation.x = u.elbowR.rotation.x = el; u.armL.rotation.z = -(inw || 0); u.armR.rotation.z = inw || 0; }

  /* ================= 交通工具 ================= */
  const veh = {};
  /** 警车(白色车身 + 蓝色条纹 + 警灯) */
  veh.car = function () {
    const g = new T.Group(), W = 1.82;
    const lower = profile([[-2.2, 0.28], [2.12, 0.28], [2.26, 0.5], [2.24, 0.78], [1.95, 0.9], [0.95, 0.98], [-1.55, 1.0], [-2.16, 0.92], [-2.26, 0.62]], W, 0xf6f7f9, 0.1, { shin: 110, spec: 0x777777 });
    const glass = profile([[0.95, 0.96], [0.12, 1.4], [-1.0, 1.4], [-1.62, 0.98]], W - 0.18, 0x1d3550, 0.05, { opacity: 0.82, shin: 140, spec: 0xaaaaaa });
    const roofM = profile([[0.18, 1.38], [0.1, 1.44], [-0.98, 1.44], [-1.05, 1.38]], W - 0.14, 0xf6f7f9, 0.03, { shin: 110 });
    add(g, lower, glass, roofM);
    add(g, box(W - 0.2, 0.05, 0.75, 0x1d3550, 0, 1.415, -0.42, { opacity: 0.0001 }));
    // 车身侧面:蓝色腰线 + "POLICE 警察" 字样
    for (const s of [-1, 1]) {
      const d = decal('police-side', 3.8, 0.42, (c, w, h) => { c.fillStyle = '#1747b8'; c.fillRect(0, h * 0.3, w, h * 0.42); c.fillStyle = '#0e2a75'; c.fillRect(0, h * 0.72, w, h * 0.1); c.fillStyle = '#fff'; c.font = `bold ${h * 0.34}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('警察   POLICE   110', w / 2, h * 0.52); });
      d.position.set(s * (W / 2 + 0.004), 0.66, 0.0); d.rotation.y = s * Math.PI / 2; if (s < 0) d.scale.x = 1; g.add(d);
    }
    const hood = decal('police-hood', 1.0, 0.5, (c, w, h) => { c.fillStyle = '#1747b8'; c.font = `bold ${h * 0.5}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('警察', w / 2, h / 2); });
    hood.rotation.x = -Math.PI / 2 + 0.08; hood.rotation.z = Math.PI; hood.position.set(0, 0.95, 1.45); hood.rotation.set(-Math.PI / 2 + 0.08, 0, 0); g.add(hood);
    // 前脸、灯
    add(g, box(1.5, 0.16, 0.06, 0x23262b, 0, 0.42, 2.25), box(0.9, 0.12, 0.05, 0x3a3f46, 0, 0.62, 2.24));
    for (const s of [-1, 1]) {
      add(g, put(mk(new T.SphereGeometry(0.11, 16, 10), 0xfffbe0, { basic: true }), s * 0.64, 0.72, 2.18), box(0.32, 0.12, 0.05, 0xd81b1b, s * 0.62, 0.78, -2.24, { basic: true }));
      const mirror = box(0.06, 0.1, 0.16, 0xf6f7f9, s * 0.98, 1.02, 0.85); g.add(mirror);
    }
    add(g, box(1.7, 0.14, 0.1, 0x23262b, 0, 0.36, -2.26));
    const bar = lightbar(1.15, 0.26); bar.position.set(0, 1.46, -0.38); g.add(bar);
    // 车轮
    const ws = []; for (const [x, z] of [[-0.8, 1.32], [0.8, 1.32], [-0.8, -1.32], [0.8, -1.32]]) { const w = tire(0.34, 0.24); w.position.set(x, 0.34, z); g.add(w); ws.push(w); }
    for (const z of [1.32, -1.32]) add(g, box(W + 0.02, 0.18, 0.86, 0x2c2f35, 0, 0.36, z));
    // 司机
    const p = crew({ suit: 0x2b4d8f, trim: 0xf5f5f5 }); sit(p); grip(p, -1.0, -0.6, 0.1); p.position.set(-0.38, -0.32, -0.2); p.scale.setScalar(0.9); g.add(p);
    const wheelS = put(mk(new T.TorusGeometry(0.17, 0.025, 8, 24), 0x222222), -0.38, 1.0, 0.42, -1.0); g.add(wheelS);
    return { g, anim: (t, v, dt) => { spinW(ws, v * dt / 0.34); bar.userData.blink(t + performance.now() / 1000); } };
  };
  /** 小排量城市越野车(亮黄色,方正车身、黑色护板、车顶行李架、后挂备胎),停在家门口用 */
  veh.suv = function () {
    const g = new T.Group(), W = 1.74, Y = 0xffd21f, K = 0x26282c;
    const lower = profile([[-1.95, 0.36], [1.9, 0.36], [2.02, 0.56], [2.0, 0.92], [1.72, 1.02], [1.0, 1.08], [-1.85, 1.1], [-2.0, 1.0], [-2.02, 0.6]], W, Y, 0.1, { shin: 120, spec: 0x888866 });
    const glass = profile([[1.0, 1.06], [0.55, 1.62], [-1.7, 1.64], [-1.86, 1.08]], W - 0.16, 0x1f3348, 0.05, { opacity: 0.85, shin: 140, spec: 0xaaaaaa });
    const roofM = profile([[0.6, 1.6], [0.55, 1.68], [-1.72, 1.7], [-1.78, 1.62]], W - 0.12, Y, 0.03, { shin: 120 });
    add(g, lower, glass, roofM);
    for (const s of [-1, 1]) {   // 车顶行李架、侧面黑色护板和轮眉、门把手、后视镜
      add(g, box(0.05, 0.05, 2.1, K, s * 0.68, 1.76, -0.55), box(0.05, 0.08, 0.05, K, s * 0.68, 1.72, 0.45), box(0.05, 0.08, 0.05, K, s * 0.68, 1.72, -1.55));
      add(g, box(0.04, 0.16, 3.6, K, s * (W / 2 + 0.01), 0.48, 0), box(0.03, 0.05, 0.14, 0xdddddd, s * (W / 2 + 0.01), 0.98, 0.25), box(0.03, 0.05, 0.14, 0xdddddd, s * (W / 2 + 0.01), 0.98, -0.75));
      add(g, box(0.07, 0.12, 0.18, Y, s * 0.94, 1.14, 0.85));
      for (const z of [1.28, -1.28]) { const fl = mk(new T.TorusGeometry(0.44, 0.06, 6, 24, Math.PI), K, { shin: 10 }); fl.rotation.y = Math.PI / 2; fl.position.set(s * (W / 2 + 0.02), 0.4, z); g.add(fl); }
      add(g, put(mk(new T.SphereGeometry(0.12, 16, 10), 0xfffbe0, { basic: true }), s * 0.6, 0.82, 1.96), box(0.12, 0.3, 0.05, 0xd81b1b, s * 0.76, 0.86, -2.02, { basic: true }));
    }
    add(g, box(1.5, 0.2, 0.12, K, 0, 0.45, 2.0), box(1.0, 0.18, 0.05, 0x3a3f46, 0, 0.7, 2.01), box(1.6, 0.2, 0.12, K, 0, 0.45, -2.02));
    const spare = tire(0.33, 0.22, Y); spare.rotation.y = Math.PI / 2; spare.position.set(0, 0.9, -2.16); g.add(spare);
    const ws = []; for (const [x, z] of [[-0.78, 1.28], [0.78, 1.28], [-0.78, -1.28], [0.78, -1.28]]) { const w = tire(0.38, 0.26); w.position.set(x, 0.38, z); g.add(w); ws.push(w); }
    return { g, anim: (t, v, dt) => spinW(ws, v * dt / 0.38) };
  };
  /** 警用摩托 */
  veh.moto = function () {
    const g = new T.Group();
    const ws = [spokes(0.33, 0.07, 10, 0x1c1c1e, 0xd9dde2, 0.06), spokes(0.33, 0.07, 10, 0x1c1c1e, 0xd9dde2, 0.06)];
    ws[0].position.set(0, 0.33, 0.72); ws[1].position.set(0, 0.33, -0.72); add(g, ...ws);
    for (const w of ws) { const ring = mk(new T.CylinderGeometry(0.18, 0.18, 0.06, 24), 0xc9ced4, { shin: 120 }); ring.rotation.z = Math.PI / 2; w.add(ring); }
    add(g, rod(V(0, 0.33, 0.72), V(0, 1.0, 0.5), 0.035, 0xc0c6cc), rod(V(0, 0.33, -0.72), V(0, 0.55, -0.1), 0.04, 0x30343a));
    const tank = ball(0.22, 0xf6f7f9, 0, 0.78, 0.12, { shin: 120 }); tank.scale.set(0.95, 0.75, 1.5); g.add(tank);
    const fair = ball(0.3, 0xf6f7f9, 0, 0.92, 0.55, { shin: 120 }); fair.scale.set(1.05, 0.95, 0.75); g.add(fair);
    add(g, box(0.5, 0.1, 0.4, 0x1747b8, 0, 0.82, 0.6));
    const scr = put(mk(new T.SphereGeometry(0.32, 20, 10, 0, Math.PI * 2, 0, 0.9), 0xbfe3ff, { opacity: 0.45, shin: 150 }), 0, 1.0, 0.62, 0.9); scr.scale.set(0.9, 1, 0.5); g.add(scr);
    add(g, box(0.28, 0.12, 0.62, 0x1b1b1d, 0, 0.83, -0.32), box(0.3, 0.28, 0.36, 0x9ea6ae, 0, 0.42, 0.05, { shin: 120 }));
    add(g, rod(V(0.14, 0.38, -0.1), V(0.16, 0.45, -0.85), 0.045, 0xd0d4d8));
    // 后备箱 + 字样
    add(g, box(0.5, 0.36, 0.42, 0xf6f7f9, 0, 1.05, -0.78, { shin: 100 }));
    const tb = decal('moto-box', 0.48, 0.2, (c, w, h) => { c.fillStyle = '#1747b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `bold ${h * 0.6}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POLICE', w / 2, h / 2); });
    tb.position.set(0, 1.06, -1.0); tb.rotation.y = Math.PI; g.add(tb);
    for (const s of [-1, 1]) { const sd = decal('moto-side', 0.6, 0.16, (c, w, h) => { c.fillStyle = '#1747b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `bold ${h * 0.7}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('110', w / 2, h / 2); }); sd.position.set(s * 0.29, 0.92, 0.5); sd.rotation.y = s * Math.PI / 2; g.add(sd); }
    // 警灯(两根杆)
    const lr = ball(0.06, 0xff2a2a, -0.22, 1.42, -0.85, { basic: true }), lb = ball(0.06, 0x2a6bff, 0.22, 1.42, -0.85, { basic: true }); lr.material = lr.material.clone(); lb.material = lb.material.clone();
    add(g, rod(V(-0.22, 1.0, -0.85), V(-0.22, 1.38, -0.85), 0.015, 0x888888), rod(V(0.22, 1.0, -0.85), V(0.22, 1.38, -0.85), 0.015, 0x888888), lr, lb);
    add(g, rod(V(-0.36, 1.1, 0.48), V(0.36, 1.1, 0.48), 0.02, 0x2a2a2a), ball(0.07, 0xfffbe0, 0, 0.9, 0.82, { basic: true }));
    // 骑手:双手握把,脚踩踏板
    const p = crew({ suit: 0x2b4d8f, trim: 0xf5f5f5, helmet: 0xffffff }); p.position.set(0, 0.0, -0.22); sit(p, 1.75);
    p.userData.upper.rotation.x = 0.32; grip(p, -1.05, -0.45, 0.25); p.userData.legL.rotation.z = -0.15; p.userData.legR.rotation.z = 0.15; g.add(p);
    return { g, anim: (t, v, dt) => { spinW(ws, v * dt / 0.33); const on = (t * 3 + performance.now() / 333) % 1 < 0.5; lr.material.color.setHex(on ? 0xff2a2a : 0x551010); lb.material.color.setHex(on ? 0x10204f : 0x2a6bff); } };
  };
  /** 无人机(玩具直升机造型,无人驾驶) */
  veh.drone = function () {
    const g = new T.Group(), body = new T.Group(); g.add(body);
    const fus = ball(0.75, 0xf6f7f9, 0, 0, 0.1, { shin: 120 }); fus.scale.set(0.9, 0.85, 1.35); body.add(fus);
    const can = put(mk(new T.SphereGeometry(0.76, 24, 14, -1.2, 2.4, 0.35, 1.25), 0x1d3550, { opacity: 0.85, shin: 150, side: T.DoubleSide }), 0, 0.02, 0.12); can.scale.set(0.92, 0.88, 1.38); body.add(can);
    add(body, box(1.36, 0.16, 1.6, 0x1747b8, 0, -0.18, -0.05));
    const boom = cyl(0.1, 0.24, 2.3, 0xf6f7f9, 16, { shin: 120 }); boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.18, -1.9); body.add(boom);
    add(body, box(0.06, 0.6, 0.45, 0x1747b8, 0, 0.45, -3.0), box(0.7, 0.05, 0.3, 0xf6f7f9, 0, 0.2, -2.75));
    const tr = new T.Group(); tr.position.set(0.1, 0.45, -3.05); add(tr, box(0.02, 0.62, 0.07, 0x333333, 0, 0, 0)); body.add(tr);
    for (const s of [-1, 1]) {
      const d = decal('heli-side', 1.2, 0.36, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1747b8'; c.font = `bold ${h * 0.62}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('警察 110', w / 2, h / 2); });
      d.position.set(s * 0.68, 0.0, -0.45); d.rotation.y = s * Math.PI / 2; body.add(d);
      add(body, rod(V(s * 0.35, -0.55, 0.6), V(s * 0.5, -0.95, 0.6), 0.035, 0x40454c), rod(V(s * 0.35, -0.55, -0.6), V(s * 0.5, -0.95, -0.6), 0.035, 0x40454c));
      const sk = cyl(0.045, 0.045, 2.1, 0x40454c, 10); sk.rotation.x = Math.PI / 2; sk.position.set(s * 0.5, -0.97, 0); body.add(sk);
    }
    add(body, put(cyl(0.07, 0.09, 0.42, 0x50555c), 0, 0.72, 0), put(cyl(0.16, 0.16, 0.12, 0x50555c), 0, 0.92, 0));
    const rotor = new T.Group(); rotor.position.y = 0.96; body.add(rotor);
    for (let i = 0; i < 4; i++) { const bl = box(2.3, 0.025, 0.16, 0x2a2d33, 1.15, 0, 0); const arm = new T.Group(); arm.rotation.y = i * Math.PI / 2; arm.add(bl); rotor.add(arm); }
    const disc = put(mk(new T.CircleGeometry(2.3, 40), 0x9aa3ad, { opacity: 0.18, side: T.DoubleSide }), 0, 0.01, 0, -Math.PI / 2); rotor.add(disc);
    const cam = ball(0.13, 0x222222, 0, -0.62, 0.85); body.add(cam); add(body, ball(0.07, 0x4a90e2, 0, -0.64, 0.95, { basic: true }));
    const lr = ball(0.06, 0xff2a2a, -0.3, 0.62, -0.2, { basic: true }), lb = ball(0.06, 0x2a6bff, 0.3, 0.62, -0.2, { basic: true }); lr.material = lr.material.clone(); lb.material = lb.material.clone(); add(body, lr, lb);
    body.position.y = 1.0;
    return { g, anim: (t, v, dt) => { rotor.rotation.y += dt * 30; tr.rotation.x += dt * 40; const on = (performance.now() / 333) % 1 < 0.5; lr.material.color.setHex(on ? 0xff2a2a : 0x551010); lb.material.color.setHex(on ? 0x10204f : 0x2a6bff); } };
  };
  /** 黄色校车 */
  veh.bus = function () {
    const g = new T.Group(), W = 2.45, Y = 0xf7b500;
    add(g, profile([[-5.5, 0.45], [5.45, 0.45], [5.5, 1.55], [4.1, 1.72], [3.85, 3.0], [-5.35, 3.05], [-5.5, 2.85]], W, Y, 0.14, { shin: 90 }));
    const roof = put(cyl(W / 2 - 0.05, W / 2 - 0.05, 9.0, Y, 24, { shin: 90 }), 0, 2.92, -0.75, Math.PI / 2); roof.scale.set(1, 1, 0.18); g.add(roof);
    // 窗户一排
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) { const w = box(0.02, 0.72, 0.92, 0x6f8fae, s * (W / 2 + 0.005), 2.32, 3.2 - i * 1.08, { opacity: 0.4, shin: 150 }); g.add(w); add(g, box(0.04, 0.8, 0.08, 0x1a1a1a, s * (W / 2 + 0.01), 2.32, 3.2 - i * 1.08 + 0.5)); }
      add(g, box(0.03, 0.08, 10.6, 0x1a1a1a, s * (W / 2 + 0.01), 1.35, -0.05), box(0.03, 0.08, 10.6, 0x1a1a1a, s * (W / 2 + 0.01), 1.8, -0.05), box(0.03, 0.06, 9.2, 0x1a1a1a, s * (W / 2 + 0.01), 1.92, -0.75));
      const d = decal('bus-side', 3.2, 0.42, (c, w, h) => { c.fillStyle = '#c62828'; c.font = `bold ${h * 0.82}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL BUS', w / 2, h / 2); });
      d.position.set(s * (W / 2 + 0.02), 1.58, 0.6); d.rotation.y = s * Math.PI / 2; g.add(d);
      add(g, box(0.05, 0.32, 0.12, 0x222222, s * 1.35, 2.1, 3.95), box(0.04, 0.42, 0.3, 0xcfd8dc, s * 1.4, 2.05, 4.05, { shin: 150 }));
    }
    const stop = put(mk(new T.CylinderGeometry(0.28, 0.28, 0.03, 8), 0xd32f2f, { basic: true }), -W / 2 - 0.04, 1.75, 2.9, 0, 0, Math.PI / 2); stop.rotation.y = Math.PI / 8; g.add(stop);
    // 前面:发动机盖、格栅、圆灯、挡风玻璃、"SCHOOL BUS" 牌
    add(g, box(1.35, 0.8, 0.06, 0xb9bec4, 0, 0.98, 5.5, { shin: 140 }));
    for (let i = 0; i < 8; i++) add(g, box(1.25, 0.025, 0.07, 0x6b7178, 0, 0.66 + i * 0.09, 5.52));
    for (const s of [-1, 1]) { const hl = put(cyl(0.16, 0.16, 0.06, 0xd0d4d8, 24), s * 0.95, 1.1, 5.48, Math.PI / 2); g.add(hl); add(g, put(cyl(0.12, 0.12, 0.07, 0xfffbe0, 24, { basic: true }), s * 0.95, 1.1, 5.5, Math.PI / 2)); }
    add(g, box(W - 0.3, 1.0, 0.04, 0x1d3550, 0, 2.38, 3.93, { opacity: 0.85, shin: 150 }), box(2.4, 0.4, 0.1, Y, 0, 2.95, 3.92));
    const fr = decal('bus-front', 1.5, 0.28, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7b500'; c.font = `bold ${h * 0.7}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL BUS', w / 2, h / 2); });
    fr.position.set(0, 2.97, 3.98); g.add(fr);
    const bk = decal('bus-back', 1.5, 0.28, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7b500'; c.font = `bold ${h * 0.7}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL BUS', w / 2, h / 2); });
    bk.position.set(0, 2.75, -5.52); bk.rotation.y = Math.PI; g.add(bk);
    const flash = []; for (const [x, z, c] of [[-0.85, 3.98, 0xff6d00], [0.85, 3.98, 0xff6d00], [-0.85, -5.52, 0xd50000], [0.85, -5.52, 0xd50000]]) { const f = put(cyl(0.11, 0.11, 0.08, c, 16, { basic: true }), x, 3.18, z, Math.PI / 2); f.material = f.material.clone(); flash.push(f); g.add(f); }
    add(g, box(W + 0.05, 0.22, 0.2, 0x1a1a1a, 0, 0.5, 5.6), box(W + 0.05, 0.22, 0.2, 0x1a1a1a, 0, 0.5, -5.55));
    // 车轮
    const ws = []; for (const [x, z] of [[-1.05, 3.8], [1.05, 3.8], [-1.05, -2.9], [1.05, -2.9]]) { const w = tire(0.5, 0.34, 0x9aa3ad); w.position.set(x, 0.5, z); g.add(w); ws.push(w); }
    for (const z of [3.8, -2.9]) add(g, box(W + 0.03, 0.25, 1.25, 0x1a1a1a, 0, 0.55, z));
    // 司机和小朋友(从窗户里露出头)
    const dr = crew({ suit: 0x2b4d8f, trim: 0xf5f5f5 }); sit(dr); grip(dr, -1.0, -0.5, 0.1); dr.position.set(-0.65, 0.65, 3.0); g.add(dr);
    const kidC = [0xe57373, 0xffb74d, 0x64b5f6, 0xba68c8, 0x81c784, 0xf06292, 0x4db6ac];
    for (let i = 0; i < 12; i++) { const k = crew({ kid: true, suit: kidC[i % 7], trim: 0xffffff, hair: i % 3 ? 0x1c140e : 0x6d4c2f }); sit(k); k.position.set(i % 2 ? 0.62 : -0.62, 1.45, 2.4 - Math.floor(i / 2) * 1.35); k.userData.armL.rotation.x = -0.3; g.add(k); }
    return { g, anim: (t, v, dt) => { spinW(ws, v * dt / 0.5); const stopped = v < 0.05, on = (performance.now() / 400) % 1 < 0.5; flash.forEach((f, i) => f.material.color.setHex(stopped && on === (i % 2 === 0) ? (i < 2 ? 0xff6d00 : 0xd50000) : (i < 2 ? 0x5a2a00 : 0x400000))); stop.rotation.x = stopped ? 0 : 0; } };
  };
  /** 牛车(仿汉代青铜牛车:圆拱车篷、大辐条轮、车辕、牛) */
  veh.ox = function () {
    const g = new T.Group(), BR = 0x6f6a4e, BRD = 0x4f4b38, OX = 0x5b4a39;
    const R = 0.95, ws = [spokes(R, 0.07, 16, BRD, BR, 0.13), spokes(R, 0.07, 16, BRD, BR, 0.13)];
    ws[0].position.set(-0.95, R, -0.55); ws[1].position.set(0.95, R, -0.55); add(g, ...ws);
    for (const w of ws) { const hub = mk(new T.CylinderGeometry(0.12, 0.17, 0.42, 16), BR, { shin: 60 }); hub.rotation.z = Math.PI / 2; w.add(hub); }
    add(g, rod(V(-1.15, R, -0.55), V(1.15, R, -0.55), 0.05, BRD));
    // 车厢:底板 + 竖栅栏侧板 + 圆拱篷
    add(g, box(1.5, 0.1, 1.9, BRD, 0, 1.1, -0.45, { shin: 50 }));
    for (const s of [-1, 1]) { add(g, box(0.05, 0.7, 1.9, BR, s * 0.72, 1.5, -0.45, { shin: 50 })); for (let i = 0; i < 7; i++) add(g, box(0.07, 0.72, 0.05, BRD, s * 0.75, 1.5, -1.3 + i * 0.28)); add(g, box(0.06, 0.05, 1.95, BRD, s * 0.75, 1.86, -0.45)); }
    add(g, box(1.5, 0.75, 0.06, BR, 0, 1.5, -1.38));
    const hood = mk(new T.CylinderGeometry(0.85, 0.85, 2.5, 32, 1, true, -Math.PI / 2, Math.PI), BR, { side: T.DoubleSide, shin: 60 });
    hood.rotation.x = -Math.PI / 2; hood.scale.set(1, 1, 0.6); hood.position.set(0, 1.86, -0.4); g.add(hood);
    for (let i = 0; i < 9; i++) { const rib = mk(new T.TorusGeometry(0.86, 0.025, 6, 24, Math.PI), BRD); rib.scale.set(1, 0.6, 1); rib.position.set(0, 1.86, -1.55 + i * 0.29); g.add(rib); }
    // 车辕(两根长杆)+ 轭
    for (const s of [-1, 1]) add(g, rod(V(s * 0.45, 1.1, -0.2), V(s * 0.42, 1.25, 2.6), 0.05, BRD));
    add(g, rod(V(-0.55, 1.62, 2.42), V(0.55, 1.62, 2.42), 0.055, BRD));
    for (const s of [-1, 1]) add(g, rod(V(s * 0.5, 1.62, 2.42), V(s * 0.42, 1.25, 2.6), 0.035, BRD));
    // 牛
    const ox = new T.Group(); ox.position.set(0, 0, 2.55); g.add(ox);
    const body = caps(0.42, 1.05, OX, { shin: 60 }); body.rotation.x = Math.PI / 2; body.position.set(0, 1.1, 0); body.scale.set(1, 1, 1.1); ox.add(body);
    add(ox, ball(0.36, OX, 0, 1.38, 0.5, { shin: 60 }));
    const neck = caps(0.25, 0.3, OX, { shin: 60 }); neck.rotation.x = 1.0; neck.position.set(0, 1.3, 0.95); ox.add(neck);
    const head = new T.Group(); head.position.set(0, 1.18, 1.2); ox.add(head);
    const skull = caps(0.17, 0.28, OX, { shin: 60 }); skull.rotation.x = 1.3; head.add(skull);
    add(head, ball(0.17, 0x7a6750, 0, -0.14, 0.27, { shin: 40 }), ball(0.035, 0x111111, -0.15, 0.05, 0.06), ball(0.035, 0x111111, 0.15, 0.05, 0.06));
    for (const s of [-1, 1]) {
      const horn = mk(new T.TorusGeometry(0.2, 0.04, 8, 16, Math.PI * 0.7), 0xd8c9a2); horn.position.set(s * 0.16, 0.18, -0.05); horn.rotation.set(0, s < 0 ? Math.PI : 0, 0.3); head.add(horn);
      const ear = ball(0.07, OX, s * 0.22, 0.08, -0.06); ear.scale.set(1.6, 0.5, 0.8); head.add(ear);
    }
    const legs = [];
    for (const [x, z] of [[-0.24, 0.5], [0.24, 0.5], [-0.24, -0.5], [0.24, -0.5]]) {
      const l = new T.Group(); l.position.set(x, 0.95, z); ox.add(l);
      add(l, put(caps(0.1, 0.4, OX, { shin: 60 }), 0, -0.3, 0));
      const lo = new T.Group(); lo.position.y = -0.55; l.add(lo); add(lo, put(caps(0.07, 0.25, OX), 0, -0.15, 0), put(cyl(0.08, 0.09, 0.1, 0x2a2018, 10), 0, -0.36, 0));
      l.userData.lo = lo; legs.push(l);
    }
    const tail = rod(V(0, 1.25, -0.72), V(0, 0.6, -0.85), 0.03, OX); ox.add(tail); add(ox, ball(0.06, 0x2a2018, 0, 0.58, -0.86));
    // 赶车人:走在牛的左边,右手扶着车辕
    const p = crew(); p.position.set(-0.95, 0, 2.85); g.add(p);
    add(g, rod(V(-0.62, 1.05, 2.95), V(0, 1.15, 3.85), 0.012, 0x7a5a30));   // 牵牛的绳子
    return {
      g, anim: (t, v, dt) => {
        spinW(ws, v * dt / R); const k = t * 4, amp = v > 0.05 ? 0.35 : 0;
        legs.forEach((l, i) => { const a = Math.sin(k + (i === 0 || i === 3 ? 0 : Math.PI)) * amp; l.rotation.x = a; l.userData.lo.rotation.x = Math.max(0, -a) * 1.2; });
        head.rotation.x = Math.sin(k * 2) * 0.05 * (amp ? 1 : 0); tail.rotation.z = Math.sin(t * 2) * 0.1;
        walk(p, k, amp ? 0.5 : 0); const u = p.userData; u.armR.rotation.x = -0.75; u.armR.rotation.z = 0.75; u.elbowR.rotation.x = -0.5;
      }
    };
  };
  /** 交警电动自行车(白色、红蓝灯、后面的警用箱和红灯杆) */
  veh.bike = function () {
    const g = new T.Group(), R = 0.34, WH = 0xf4f5f7;
    const ws = [spokes(R, 0.032, 20, 0x1a1a1a, 0xc9ced4, 0.035), spokes(R, 0.032, 20, 0x1a1a1a, 0xc9ced4, 0.035)];
    ws[0].position.set(0, R, 0.55); ws[1].position.set(0, R, -0.55); add(g, ...ws);
    const F = (a, b, r, c) => g.add(rod(a, b, r || 0.028, c || WH));
    F(V(0, R, 0.55), V(0, 1.0, 0.42), 0.022, 0xb8bec4);                 // 前叉
    F(V(0, 1.0, 0.42), V(0, 0.45, 0.0), 0.042);                          // 下管(女式车架)
    F(V(0, 0.45, 0.0), V(0, 0.92, -0.22), 0.035);                        // 座管
    F(V(0, 0.45, 0.0), V(0, R, -0.55), 0.022); F(V(0, 0.92, -0.22), V(0, R, -0.55), 0.02);
    add(g, box(0.16, 0.36, 0.12, WH, 0, 0.72, 0.22, { shin: 100 }));     // 电池
    const plate = decal('bike-plate', 0.36, 0.1, (c, w, h) => { c.fillStyle = '#1747b8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `bold ${h * 0.7}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('交通警察', w / 2, h / 2); });
    for (const s of [-1, 1]) { const pl = plate.clone(); pl.position.set(s * 0.085, 0.72, 0.22); pl.rotation.y = s * Math.PI / 2; pl.rotation.z = s * -0.95; g.add(pl); }
    add(g, put(caps(0.06, 0.18, 0x1b1b1d), 0, 0.97, -0.24, Math.PI / 2));   // 车座
    F(V(-0.3, 1.08, 0.4), V(0.3, 1.08, 0.4), 0.018, 0x333333); F(V(0, 1.0, 0.42), V(0, 1.08, 0.4), 0.02, 0x999999);
    for (const s of [-1, 1]) add(g, put(cyl(0.024, 0.024, 0.1, 0x1b1b1d, 10), s * 0.3, 1.08, 0.4, 0, 0, Math.PI / 2));
    // 车头红蓝灯
    const fr = box(0.1, 0.12, 0.06, 0xff2a2a, -0.09, 1.16, 0.46, { basic: true }), fb = box(0.1, 0.12, 0.06, 0x2a6bff, 0.09, 1.16, 0.46, { basic: true }); fr.material = fr.material.clone(); fb.material = fb.material.clone(); add(g, fr, fb);
    add(g, put(cyl(0.05, 0.05, 0.05, 0xfffbe0, 16, { basic: true }), 0, 0.98, 0.5, Math.PI / 2));
    // 后货架 + 警用箱 + 红灯杆
    add(g, box(0.3, 0.025, 0.42, 0xb8bec4, 0, 0.78, -0.48), box(0.36, 0.3, 0.4, WH, 0, 0.95, -0.5, { shin: 100 }));
    const tb = decal('bike-box', 0.34, 0.12, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1747b8'; c.font = `bold ${h * 0.55}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TRAFFIC POLICE', w / 2, h / 2); });
    tb.position.set(0, 1.0, -0.71); tb.rotation.y = Math.PI; g.add(tb);
    add(g, rod(V(-0.16, 0.8, -0.62), V(-0.16, 1.85, -0.62), 0.014, WH));
    const pole = put(cyl(0.06, 0.06, 0.16, 0xff2a2a, 16, { basic: true }), -0.16, 1.93, -0.62); pole.material = pole.material.clone(); add(g, pole, put(cyl(0.065, 0.065, 0.03, 0x222222, 16), -0.16, 1.85, -0.62));
    // 脚踏和曲柄
    const crank = new T.Group(); crank.position.set(0, 0.45, 0.0); g.add(crank);
    add(crank, put(mk(new T.TorusGeometry(0.09, 0.012, 6, 24), 0x888888), 0.06, 0, 0, 0, Math.PI / 2));
    const pedals = []; for (const s of [-1, 1]) { const arm = box(0.02, 0.16, 0.03, 0x777777, s * 0.08, -s * 0.08, 0); const pd = box(0.1, 0.02, 0.06, 0x222222, s * 0.13, -s * 0.16, 0); add(crank, arm, pd); pedals.push(pd); }
    // 骑手:双手握车把,脚踩踏板
    const p = crew({ suit: 0x2b4d8f, trim: 0xf5f5f5 }); p.position.set(0, 0.06, -0.24); g.add(p);
    p.userData.upper.rotation.x = 0.28; grip(p, -1.05, -0.35, 0.18);
    return {
      g, anim: (t, v, dt) => {
        spinW(ws, v * dt / R); crank.rotation.x += v * dt / R * 0.55;
        const a = crank.rotation.x, u = p.userData;
        u.legL.rotation.x = -1.0 + Math.sin(a) * 0.35; u.kneeL.rotation.x = 1.1 + Math.cos(a) * 0.45;
        u.legR.rotation.x = -1.0 - Math.sin(a) * 0.35; u.kneeR.rotation.x = 1.1 - Math.cos(a) * 0.45;
        const on = (performance.now() / 333) % 1 < 0.5; fr.material.color.setHex(on ? 0xff2a2a : 0x551010); fb.material.color.setHex(on ? 0x10204f : 0x2a6bff); pole.material.color.setHex(on ? 0xff2a2a : 0x661111);
      }
    };
  };
  veh.walk = function () {
    const g = new T.Group(), p = crew(); g.add(p);
    return { g, anim: (t, v) => walk(p, t * 7, v > 0.05 ? 0.6 : 0) };
  };
  /** 马(枣红色,鬃毛和尾巴),骑手跨坐、手握缰绳 */
  veh.horse = function () {
    const g = new T.Group(), C = 0x8a4b2a, D = 0x2a1a10, horse = new T.Group(); g.add(horse);
    const body = caps(0.34, 0.95, C, { shin: 70 }); body.rotation.x = Math.PI / 2; body.position.set(0, 1.42, 0); body.scale.set(0.95, 1, 1.05); horse.add(body);
    const neck = caps(0.2, 0.55, C, { shin: 70 }); neck.rotation.x = 0.55; neck.position.set(0, 1.85, 0.72); horse.add(neck);
    const head = new T.Group(); head.position.set(0, 2.18, 0.98); horse.add(head);
    const sk = caps(0.13, 0.42, C, { shin: 70 }); sk.rotation.x = 2.1; sk.position.set(0, -0.08, 0.14); head.add(sk);
    add(head, ball(0.12, 0x6a3a20, 0, -0.26, 0.33), ball(0.03, 0x111111, -0.11, 0.0, 0.1), ball(0.03, 0x111111, 0.11, 0.0, 0.1));
    for (const s of [-1, 1]) { const ear = mk(new T.ConeGeometry(0.045, 0.15, 8), C); ear.position.set(s * 0.07, 0.15, -0.02); head.add(ear); }
    const mane = box(0.07, 0.16, 0.72, D, 0, 1.98, 0.6); mane.rotation.x = 0.55 - Math.PI / 2 + Math.PI / 2; mane.rotation.x = -0.98; horse.add(mane);
    add(horse, box(0.08, 0.1, 0.22, D, 0, 2.26, 0.98));
    const tail = new T.Group(); tail.position.set(0, 1.55, -0.78); horse.add(tail); add(tail, put(caps(0.06, 0.55, D), 0, -0.3, -0.08, 0.3));
    const legs = [];
    for (const [x, z] of [[-0.17, 0.45], [0.17, 0.45], [-0.17, -0.48], [0.17, -0.48]]) {
      const l = new T.Group(); l.position.set(x, 1.25, z); horse.add(l);
      add(l, put(caps(0.085, 0.38, C, { shin: 70 }), 0, -0.25, 0));
      const lo = new T.Group(); lo.position.y = -0.52; l.add(lo); add(lo, put(caps(0.05, 0.42, C), 0, -0.24, 0), put(cyl(0.065, 0.075, 0.09, 0x1a1a1a, 12), 0, -0.53, 0));
      l.userData.lo = lo; legs.push(l);
    }
    // 马鞍、缰绳
    add(horse, box(0.72, 0.08, 0.55, 0x5a2d16, 0, 1.78, -0.02), box(0.2, 0.06, 0.6, 0xc9a227, 0, 1.79, -0.02));
    for (const s of [-1, 1]) add(horse, rod(V(s * 0.36, 1.78, 0), V(s * 0.4, 1.25, 0), 0.01, 0x3a2414), box(0.1, 0.03, 0.14, 0x888888, s * 0.4, 1.24, 0));
    const p = crew({ suit: 0xb33a3a, trim: 0xffd54a }); p.position.set(0, 0.92, -0.08); horse.add(p);
    const u = p.userData; u.legL.rotation.set(-1.25, 0, -0.42); u.legR.rotation.set(-1.25, 0, 0.42); u.kneeL.rotation.x = u.kneeR.rotation.x = 1.55; grip(p, -0.85, -0.7, 0.12); u.upper.rotation.x = 0.1;
    for (const s of [-1, 1]) add(horse, rod(V(s * 0.08, 1.85, 0.42), V(s * 0.1, 2.0, 1.15), 0.008, 0x3a2414));
    return {
      g, anim: (t, v, dt) => {
        const k = t * 9, amp = v > 0.05 ? 0.5 : 0;
        legs.forEach((l, i) => { const a = Math.sin(k + [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][i]) * amp; l.rotation.x = a; l.userData.lo.rotation.x = Math.max(0, a) * 1.1; });
        horse.position.y = amp ? Math.abs(Math.sin(k)) * 0.06 : 0; head.rotation.x = Math.sin(k) * 0.08 * (amp ? 1 : 0); tail.rotation.x = Math.sin(t * 3) * 0.15;
      }
    };
  };
  veh.tractor = function () {
    const g = CM._oldVehicle('tractor'); g.children.forEach(c => { if (c.userData && c.userData.legL && !c.userData.upper) c.visible = false; });
    const p = crew({ suit: 0x2f6f3a, trim: 0xffd54a }); sit(p); grip(p, -1.0, -0.4, 0.1); p.position.set(0, 0.85, -0.55); g.add(p);
    return { g, anim: g.userData.anim };
  };
  /** 渡轮 */
  function boat() {
    const g = new T.Group(), W = 6;
    add(g, profile([[-10, 0.0], [8.5, 0.0], [10.5, 1.4], [10.2, 1.8], [-10.3, 1.8], [-10.5, 1.0]], W, 0x1f4e9e, 0.25, { shin: 80 }));
    add(g, box(W - 0.6, 0.12, 19.5, 0xd8d2c4, 0, 1.85, 0), box(W - 1, 2.0, 12, 0xf6f7f9, 0, 2.9, -1.5, { shin: 90 }), box(W - 1.6, 1.8, 8, 0xf6f7f9, 0, 4.8, -2.5, { shin: 90 }));
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) add(g, box(0.03, 0.8, 0.9, 0x1d3550, s * (W / 2 - 0.48), 3.1, 3.5 - i * 1.25, { opacity: 0.85 })); for (let i = 0; i < 6; i++) add(g, box(0.03, 0.7, 0.9, 0x1d3550, s * (W / 2 - 0.78), 5.0, 0.6 - i * 1.25, { opacity: 0.85 })); }
    add(g, box(W - 0.6, 0.06, 0.06, 0xffffff, 0, 2.6, 8.2), put(cyl(0.25, 0.3, 2.2, 0xd32f2f, 16), 0, 6.8, -4));
    const d = decal('boat-side', 6, 0.8, (c, w, h) => { c.fillStyle = '#fff'; c.font = `bold ${h * 0.7}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FERRY 渡轮', w / 2, h / 2); });
    for (const s of [-1, 1]) { const dd = d.clone(); dd.position.set(s * (W / 2 + 0.02), 1.0, 0); dd.rotation.y = s * Math.PI / 2; g.add(dd); }
    const wake = put(mk(new T.PlaneGeometry(7, 14), 0xffffff, { opacity: 0.35, basic: true }), 0, 0.05, -16, -Math.PI / 2); g.add(wake);
    const ppl = []; for (let i = 0; i < 6; i++) { const p = crew({ suit: [0xe57373, 0x64b5f6, 0xffb74d, 0x81c784, 0xf3f5f8, 0xba68c8][i], trim: 0xffffff }); p.position.set(-1.5 + (i % 3) * 1.5, 1.9, 6.2 + Math.floor(i / 3) * 1.2); p.userData.armR.rotation.x = -2.6 * (i % 2); ppl.push(p); g.add(p); }
    g.userData.anim = (t) => { g.rotation.z = Math.sin(t * 1.3) * 0.02; wake.material.opacity = 0.25 + Math.sin(t * 3) * 0.08; ppl.forEach((p, i) => { if (i % 2) p.userData.armR.rotation.z = Math.sin(t * 4 + i) * 0.4; }); };
    return g;
  }

  /* ================= 合并几何体(实例化用) ================= */
  /** parts: [[geometry, matrix4, color], …] → 一个带顶点颜色的 BufferGeometry */
  function merge(parts) {
    const pos = [], nor = [], col = [], c = new T.Color();
    parts.forEach(([geo, m4, color]) => {
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m4); g.computeVertexNormals();
      const p = g.attributes.position.array, n = g.attributes.normal.array; c.setHex(color);
      for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
      for (let i = 0; i < p.length / 3; i++) col.push(c.r, c.g, c.b);
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return out;
  }
  const M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), V(sx || 1, sy || 1, sz || 1));
  /** 路上的小汽车(车身白色,由实例颜色上色;车窗深色、轮子黑色) */
  function npcCarGeo() {
    const s = new T.Shape(); [[-2.1, 0.3], [2.05, 0.3], [2.15, 0.75], [1.9, 0.88], [0.9, 0.95], [-1.6, 0.97], [-2.15, 0.85]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p));
    const body = new T.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }); body.translate(0, 0, -0.8); body.rotateY(-Math.PI / 2);
    const s2 = new T.Shape(); [[0.9, 0.93], [0.15, 1.38], [-0.95, 1.38], [-1.58, 0.95]].forEach((p, i) => i ? s2.lineTo(...p) : s2.moveTo(...p));
    const cab = new T.ExtrudeGeometry(s2, { depth: 1.5, bevelEnabled: false }); cab.translate(0, 0, -0.75); cab.rotateY(-Math.PI / 2);
    const wheelG = new T.CylinderGeometry(0.33, 0.33, 0.24, 20);
    const parts = [[body, new T.Matrix4(), 0xffffff], [cab, new T.Matrix4(), 0x2a3a50]];
    for (const [x, z] of [[-0.82, 1.3], [0.82, 1.3], [-0.82, -1.3], [0.82, -1.3]]) parts.push([wheelG, M4(x, 0.33, z, 0, 0, Math.PI / 2), 0x1a1a1a]);
    parts.push([new T.BoxGeometry(0.3, 0.12, 0.04), M4(-0.6, 0.7, 2.18), 0xfff6c0], [new T.BoxGeometry(0.3, 0.12, 0.04), M4(0.6, 0.7, 2.18), 0xfff6c0], [new T.BoxGeometry(0.3, 0.12, 0.04), M4(-0.6, 0.75, -2.2), 0xc62828], [new T.BoxGeometry(0.3, 0.12, 0.04), M4(0.6, 0.75, -2.2), 0xc62828]);
    return merge(parts);
  }
  /** 行人(两种步态,轮流显示就像在走路);衣服白色由实例颜色上色 */
  function pedGeo(phase) {
    const a = phase ? 0.4 : -0.4, parts = [], skin = 0xf0c8a0;
    parts.push([new T.CapsuleGeometry(0.16, 0.34, 3, 8), M4(0, 1.22, 0, 0, 0, 0, 1.15, 1, 0.75), 0xffffff]);
    parts.push([new T.SphereGeometry(0.13, 10, 8), M4(0, 1.68, 0), skin], [new T.SphereGeometry(0.135, 10, 6, 0, Math.PI * 2, 0, 1.6), M4(0, 1.7, -0.01), 0x2a1d14]);
    for (const s of [-1, 1]) {
      const la = a * s;
      parts.push([new T.CapsuleGeometry(0.07, 0.7, 3, 8), M4(s * 0.1, 0.48, Math.sin(la) * 0.25, la, 0, 0), 0x2f3a55]);
      parts.push([new T.BoxGeometry(0.12, 0.08, 0.24), M4(s * 0.1, 0.04, Math.sin(la) * 0.46 + 0.04), 0x222222]);
      parts.push([new T.CapsuleGeometry(0.05, 0.5, 3, 8), M4(s * 0.25, 1.15, -Math.sin(la) * 0.15, -la * 0.8, 0, s * 0.08), 0xffffff]);
      parts.push([new T.SphereGeometry(0.05, 8, 6), M4(s * 0.27, 0.86, -Math.sin(la) * 0.3), skin]);
    }
    return merge(parts);
  }

  CM._oldVehicle = CM.vehicle;
  CM.vehicle = function (id) {
    const f = veh[id]; if (!f) return CM._oldVehicle(id);
    const r = f(), g = r.g; g.userData.anim = r.anim || (() => {}); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  };
  Object.assign(CM, { crew, walkCrew: walk, sitCrew: sit, boat, merge, npcCarGeo, pedGeo, M4 });
})();
