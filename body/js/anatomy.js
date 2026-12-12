/**
 * body/js/anatomy.js — 人体探秘的 3D 模型(全部程序生成)
 * 依赖:lib/three.min.js、lib/ts3d.js
 * 提供(全局 Anatomy):
 *   body()                 全身:皮肤(半透明)、骨骼、器官、血管、神经;返回 { g, sys: {系统名: 组}, organs: {器官: 网格} }
 *   detail(part, level)    放大后的场景:level 1 = 器官结构,2 = 组织/细胞,3 = 分子
 *                          返回 { g, labels: [{p:[x,y,z], n:[中,日,EN]}], size(场景大小), anim(t, dt), path(可选:分子视角的路线) }
 *   traveler(kind)         旅行者模型(水分子、葡萄糖、氧气、红细胞、神经信号…)
 *   varTube(pts, rFn, …)   粗细可变的管子(食道、胃、肠、血管)
 * 全身坐标:1 单位 = 1 厘米,身高约 170;x 向身体左侧(看模型时在右边),z 向前,y 向上。
 */
const Anatomy = (function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  function M(color, o) {          // 每次新建材质(器官要单独高亮/变透明)
    o = o || {};
    const m = new T.MeshPhongMaterial({ color, shininess: o.shininess == null ? 30 : o.shininess, side: o.side || T.FrontSide, flatShading: !!o.flat });
    if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = o.opacity > 0.6; }
    if (o.emissive) m.emissive = new T.Color(o.emissive);
    if (o.vc) m.vertexColors = true;
    return m;
  }
  const mesh = (g, c, o) => new T.Mesh(g, c && c.isMaterial ? c : M(c, o));
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const sph = (r, c, x, y, z, o, sx, sy, sz) => { const m = at(mesh(new T.SphereGeometry(r, 28, 20), c, o), x, y, z); if (sx) m.scale.set(sx, sy, sz); return m; };
  const add = (g, ...a) => { a.forEach(m => g.add(m)); return g; };
  function rod(a, b, r, c, o, r2) {        // 两点之间的圆柱
    const d = b.clone().sub(a), m = mesh(new T.CylinderGeometry(r2 == null ? r : r2, r, d.length(), 10), c, o);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
  }
  /** 粗细可变的管子。pts: [[x,y,z]…] 或 Vector3;r: 数字或函数(t → 半径);o.arc 只画一部分圆周(剖开看里面) */
  function varTube(pts, r, o) {
    o = o || {}; const curve = pts.getPointAt ? pts : new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), !!o.closed);
    const n = o.seg || Math.max(24, (pts.points || pts).length * 12), rs = o.rs || 14, arc = o.arc || Math.PI * 2, fr = curve.computeFrenetFrames(n, !!o.closed);
    const pos = [], nor = [], idx = [], P = new T.Vector3(), N = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n; curve.getPointAt(t, P); const rr = typeof r === 'function' ? r(t) : r;
      for (let j = 0; j <= rs; j++) {
        const a = (o.a0 || 0) + j / rs * arc, c = Math.cos(a), s = Math.sin(a);
        N.set(0, 0, 0).addScaledVector(fr.normals[i], c).addScaledVector(fr.binormals[i], s).normalize();
        pos.push(P.x + N.x * rr, P.y + N.y * rr, P.z + N.z * rr); nor.push(N.x, N.y, N.z);
        if (i < n && j < rs) { const k = i * (rs + 1) + j; idx.push(k, k + rs + 1, k + 1, k + 1, k + rs + 1, k + rs + 2); }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    g.userData.curve = curve; return g;
  }
  const tube = (pts, r, c, o) => { const m = mesh(varTube(pts, r, o), c, Object.assign({ side: T.DoubleSide }, o)); m.userData.curve = m.geometry.userData.curve; return m; };
  /** 随机数 */
  const rng = s => TS3D.rng(s);

  /* =================================================================== 全身 */
  const P = {      // 全身上重要的位置(厘米)
    mouth: [0, 151, 8.5], nose: [0, 156, 10], pharynx: [0, 148, 3], esoTop: [0, 145, 0], cardia: [2.5, 110, 1], stomach: [6, 107, 3], pylorus: [1.5, 103.5, 5],
    duo: [-2, 101, 3], jejunum: [2, 96, 5], ileum: [-3, 88, 4], cecum: [-8, 86, 3], colonA: [-9, 100, 3], colonT: [9, 101, 4], colonD: [9, 86, 2], sigmoid: [4, 80, 0], rectum: [0, 76, -3],
    liver: [-6, 109, 2], gall: [-4, 104.5, 6.5], pancreas: [1, 102, -2], spleen: [11, 107, -3], kidneyL: [6, 101, -6], kidneyR: [-6, 100, -6], bladder: [0, 81, 4],
    heart: [2.5, 123, 4], lungL: [8.5, 125, 0], lungR: [-8.5, 125, 0], trachea: [0, 140, 2], brain: [0, 162, 0], eyeL: [3.2, 158, 8.3], eyeR: [-3.2, 158, 8.3],
    femur: [9, 65, 0.5], thigh: [9.5, 66, 3], handL: [24, 82, 3], marrow: [9, 70, 0.5], skinArm: [21.5, 100, 4]
  };
  function bodyModel() {
    const g = new T.Group(), sys = {}, organs = {};
    const S = k => (sys[k] = sys[k] || new T.Group());
    /* 皮肤 */
    const skin = M(0xf2c2a0, { opacity: 0.16, side: T.DoubleSide, shininess: 10 });
    const torso = new T.LatheGeometry([[0, 76], [11, 77], [15, 84], [15.5, 90], [13.5, 98], [14, 106], [15.5, 116], [17, 126], [17.5, 134], [15.5, 139], [9, 142], [5.5, 144]].map(p => new T.Vector2(p[0], p[1])), 32);
    const tm = mesh(torso, skin); tm.scale.set(1, 1, 0.62); S('skin').add(tm);
    S('skin').add(sph(10, skin, 0, 159, 0.5, null, 0.85, 1.1, 1.05), rod(V(0, 141, 0), V(0, 151, 0.5), 5.2, skin));
    for (const s of [-1, 1]) {
      S('skin').add(rod(V(s * 17.5, 137, 0), V(s * 21, 110, 1), 4.3, skin, null, 3.8), rod(V(s * 21, 110, 1), V(s * 23.5, 87, 2.5), 3.6, skin, null, 2.8), sph(3, skin, s * 24, 81, 3, null, 0.8, 1.6, 0.5));
      S('skin').add(rod(V(s * 8.5, 84, 0), V(s * 9.5, 47, 1), 7.5, skin, null, 5), rod(V(s * 9.5, 47, 1), V(s * 10, 8, -0.5), 5, skin, null, 3.4), sph(3.5, skin, s * 10, 3, 4, null, 0.9, 0.6, 2.4));
      for (const p of [[s * 17.5, 137, 0], [s * 21, 110, 1], [s * 9.5, 47, 1]]) S('skin').add(sph(p[1] === 47 ? 5 : 3.9, skin, ...p));
    }
    /* 骨骼 */
    const bone = M(0xf1ead8, { shininess: 20 }), B = S('bone');
    B.add(sph(9, M(0xf1ead8, { opacity: 0.18 }), 0, 161, -0.5, null, 0.85, 1.0, 1.05), at(mesh(new T.BoxGeometry(11, 4, 7), bone), 0, 150.5, 4.5));
    for (let y = 100; y <= 148; y += 2.6) B.add(at(mesh(new T.CylinderGeometry(1.6, 1.6, 1.8, 10), bone), 0, y, -8 + Math.sin((y - 100) / 48 * Math.PI) * -0.8));
    for (let k = 0; k < 11; k++) {          // 肋骨:从脊柱绕到胸前
      const y = 136 - k * 2.6, w = 9 + Math.sin(Math.min(1, k / 6) * Math.PI / 2) * 5.5, d = 8.5, front = k < 7 ? 1.35 : 0.9;
      for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + 0.25 + i / 10 * (Math.PI / 2 + front - 0.25); pts.push([s * w * Math.cos(a), y - 3 * (Math.sin(a) + 1) / 2, -1 + d * Math.sin(a)]); } B.add(tube(pts, 0.35, bone)); }
    }
    B.add(at(mesh(new T.BoxGeometry(2.5, 16, 1), bone), 0, 126, 9.5), rod(V(-2, 140, 5), V(-15, 139, 0), 0.8, bone), rod(V(2, 140, 5), V(15, 139, 0), 0.8, bone));
    for (const s of [-1, 1]) { const w = sph(1, bone, s * 6.5, 90, -2, null, 5.5, 5, 1.6); w.rotation.y = s * 0.6; B.add(w); }
    B.add(sph(1, bone, 0, 88, -7, null, 3, 5, 1.5), tube([[-7, 84, 2], [-3, 81, 5], [3, 81, 5], [7, 84, 2]], 1, bone));
    for (const s of [-1, 1]) {
      B.add(rod(V(s * 17.5, 137, -1), V(s * 21, 110, 0.5), 1.2, bone), rod(V(s * 21, 110, 0.5), V(s * 23.5, 87, 2.5), 0.9, bone), rod(V(s * 21.6, 110, 1), V(s * 24, 87, 3.2), 0.7, bone));
      const fem = rod(V(s * 8.5, 86, 0), V(s * 9.5, 48, 1), 1.6, bone); fem.userData.part = 'bone'; B.add(fem); organs['bone' + (s > 0 ? '' : 'R')] = fem;
      B.add(sph(2.2, bone, s * 8, 87, 0), rod(V(s * 9.5, 46, 1), V(s * 10, 8, -0.5), 1.4, bone), rod(V(s * 11.5, 46, 0), V(s * 11.5, 8, -1), 0.7, bone), sph(2.2, bone, s * 9.5, 47.5, 3.5, null, 1, 1, 0.5));
    }
    /* 器官(每个有 userData.part,可以点选) */
    const O = (part, m, sysName) => { m.userData.part = part; organs[part] = organs[part] || m; S(sysName).add(m); return m; };
    // 神经系统
    const brain = O('brain', sph(1, M(0xf0a8b4, { shininess: 15 }), 0, 162, 0, null, 7, 6, 8.5), 'nerve');
    brain.geometry = gyri(new T.SphereGeometry(1, 64, 48), 0.025, 17);
    O('brain', sph(1, M(0xe08a9a), 0, 156, -5.8, null, 4.5, 2.4, 3), 'nerve');
    O('eye', sph(1.25, M(0xffffff, { shininess: 80 }), ...P.eyeL), 'nerve'); O('eye', sph(1.25, M(0xffffff, { shininess: 80 }), ...P.eyeR), 'nerve');
    for (const e of [P.eyeL, P.eyeR]) S('nerve').add(sph(0.55, 0x3a6ea5, e[0], e[1], e[2] + 1.0, null, 1, 1, 0.4));
    const cord = [[0, 153, -3], [0, 146, -5], [0, 130, -7], [0, 112, -7.5], [0, 100, -7.8]];
    S('nerve').add(tube(cord, 0.7, 0xf7d046));
    const nerveC = 0xf7d046;
    for (const s of [-1, 1]) {
      S('nerve').add(tube([[0, 136, -6], [s * 10, 136, -3], [s * 18, 135, -1], [s * 21.5, 112, 0.5], [s * 23.5, 88, 2.5], [s * 24, 80, 3.2]], 0.25, nerveC));
      S('nerve').add(tube([[0, 101, -7.5], [s * 4, 92, -6], [s * 8.5, 80, -2], [s * 9.5, 48, -1], [s * 10, 10, -1.5]], 0.35, nerveC));
    }
    // 呼吸系统
    S('air').add(tube([[0, 150, 3], [0, 141, 2.5], [0, 130, 1.5]], 0.9, 0xcfe8f5, { opacity: 0.7 }));
    for (const s of [-1, 1]) S('air').add(tube([[0, 130, 1.5], [s * 3.5, 127.5, 0.8], [s * 6, 125.5, 0]], 0.65, 0xcfe8f5, { opacity: 0.7 }));
    O('lung', sph(1, M(0xf2a0a8, { opacity: 0.55 }), ...P.lungL, null, 6.3, 11, 7.5), 'air'); O('lung', sph(1, M(0xf2a0a8, { opacity: 0.55 }), ...P.lungR, null, 7, 11, 7.5), 'air');
    // 循环系统
    const heart = O('heart', sph(1, M(0xc0392b, { shininess: 50 }), ...P.heart, null, 4.6, 6, 4.2), 'blood'); heart.rotation.z = -0.45;
    const art = 0xd8322a, vein = 0x3a5fcd, A = (pts, r) => S('blood').add(tube(pts, r, art)), Vn = (pts, r) => S('blood').add(tube(pts, r, vein));
    A([[3, 127, 3.5], [2, 132, 1.5], [0.5, 131, -2.5], [1, 124, -5.5], [1, 110, -5.5], [0.5, 100, -5], [0, 89, -3]], 1.1);
    for (const s of [-1, 1]) {
      A([[0, 89, -3], [s * 4, 84, -1], [s * 8.5, 72, 1], [s * 9.5, 48, 0], [s * 10, 12, -1]], 0.55);
      A([[1.5, 132, 1], [s * 2.5, 140, 2], [s * 2.5, 150, 1.5], [s * 2, 157, 0]], 0.4);
      A([[1.5, 132, 0.5], [s * 10, 135, -0.5], [s * 18, 135.5, 0.3], [s * 21.2, 112, 1.6], [s * 23.6, 88, 3.3], [s * 24, 81, 3.6]], 0.35);
      A([[1, 101, -5.5], [s * 3.5, 101, -5.8], [s * 5.2, 101, -6]], 0.35);
      A([[2.5, 126, 3], [s * 4, 126.5, 1.5], [s * 7, 126, 0]], 0.5);
      Vn([[s * 3.5, 152, 1.5], [s * 3, 140, 2.5], [-1.5, 133, 2.5]], 0.45);
      Vn([[s * 10, 12, 0.5], [s * 9, 48, 1.5], [s * 8, 72, 2], [s * 3.5, 84, 0], [-1.5, 90, -2.5]], 0.5);
    }
    Vn([[-1.5, 90, -2.5], [-2, 104, -4], [-2, 113, -2.5], [0.5, 121, 3]], 1.0); Vn([[-1.5, 133, 2.5], [-1, 127, 3], [0.5, 123, 3.5]], 0.85);
    S('blood').add(tube([[0, 94, 3], [-2, 100, 2], [-4, 105, 1.5], [-5, 108, 2]], 0.55, 0x6a4fb5));                // 门静脉
    S('blood').add(tube([[9, 70, 0.4], [9, 60, 0.4]], 0.9, 0xb02a3a, { opacity: 0.8 }));                         // 骨髓(示意)
    // 消化系统
    const dg = 0xf08a8a, D = S('digest');
    D.add(tube([P.mouth, P.pharynx, P.esoTop, [0, 130, -2], [0.6, 118, -1.2], P.cardia], 0.7, 0xe89090, { opacity: 0.9 }));
    const st = O('stomach', tube([P.cardia, [5, 112, 1], [8.5, 109, 2.5], [8.5, 104.5, 4], [5, 102.5, 5.5], P.pylorus], t => 1.2 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 2.6, 0xf2908a, { rs: 18 }), 'digest');
    D.add(tube([P.pylorus, [-1, 103.5, 4.5], P.duo, [-1.5, 98.5, 2], [1.5, 99, 2]], 0.8, 0xf4a08a));
    const coil = [[1.5, 99, 2]], r1 = rng(5); for (let k = 0; k < 22; k++) { const a = k * 1.9, rr = 4 + (k % 3); coil.push([Math.cos(a) * rr * 1.2 + (r1() - 0.5) * 2, 97 - k * 0.45 + Math.sin(a * 0.5), 4.5 + Math.sin(a) * 2.5]); }
    coil.push(P.ileum, P.cecum);
    O('intestine', tube(coil, 0.75, 0xf6b08f), 'digest');
    O('colon', tube([P.cecum, [-9, 93, 3], P.colonA, [-4, 102, 5], [3, 101.5, 5.5], P.colonT, [10, 94, 2.5], P.colonD, [7, 82, 1], P.sigmoid, P.rectum], 1.4, 0xd99a7a, { rs: 14 }), 'digest');
    const liv = O('liver', sph(1, M(0x8b2c24, { shininess: 40 }), ...P.liver, null, 10.5, 5.5, 7.5), 'digest'); liv.rotation.z = 0.25;
    D.add(sph(1, M(0x4f9a3a), ...P.gall, null, 1.1, 1.8, 1.1));
    const pan = O('pancreas', sph(1, M(0xf0c27a), ...P.pancreas, null, 7, 1.4, 1.9), 'digest'); pan.rotation.z = 0.15;
    D.add(sph(1, M(0x7a3b6a), ...P.spleen, null, 2, 3.5, 2.5));
    // 泌尿系统
    const U = S('urine');
    O('kidney', sph(1, M(0x9b3b3b, { shininess: 40 }), ...P.kidneyL, null, 2.8, 5, 2.4), 'urine'); O('kidney', sph(1, M(0x9b3b3b, { shininess: 40 }), ...P.kidneyR, null, 2.8, 5, 2.4), 'urine');
    for (const k of [P.kidneyL, P.kidneyR]) U.add(tube([[k[0] * 0.75, k[1] - 1, k[2] + 0.5], [k[0] * 0.55, 92, -2], [k[0] * 0.3, 84, 1], [k[0] * 0.15, 82, 3]], 0.25, 0xf2d27a));
    O('bladder', sph(3.4, M(0xf3c56a, { opacity: 0.85 }), ...P.bladder), 'urine');
    // 肌肉(大腿,半透明红)
    for (const s of [-1, 1]) { const mu = O('muscle', rod(V(s * 9, 82, 3), V(s * 9.8, 51, 3.5), 4.8, M(0xc0504a, { opacity: 0.45 }), null, 3.2), 'muscle'); }
    // 皮肤“采样点”:手臂上一小块
    O('skin', sph(1.6, M(0xf0b89a, { opacity: 0.9 }), ...P.skinArm, null, 1, 1, 0.4), 'skin');
    Object.values(sys).forEach(s => g.add(s));
    return { g, sys, organs };
  }
  /** 给球面加上起伏,像大脑的沟回 */
  function gyri(geo, amp, f) {
    const p = geo.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * f) * Math.sin(v.y * f * 1.3) * Math.sin(v.z * f * 0.9) + 0.5 * Math.sin((v.x + v.z) * f * 2.1); v.multiplyScalar(1 + n * amp); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeVertexNormals(); return geo;
  }

  /* =================================================================== 旅行者 */
  function atom(el, r) { const C = { O: 0xe53935, H: 0xf5f5f5, C: 0x333333, N: 0x3f6fd8, P: 0xf39c12, S: 0xf1c40f, Ca: 0x4caf50, Fe: 0xb5651d, Na: 0x8e7cc3, Cl: 0x26a69a }; return sph(r || ({ H: 0.3 }[el] || 0.5), M(C[el] || 0x999999, { shininess: 80 }), 0, 0, 0); }
  /** 分子:atoms = [[元素, x, y, z]…], bonds = [[i, j]…] */
  function molecule(atoms, bonds, s) {
    const g = new T.Group(); s = s || 1;
    atoms.forEach(a => { const m = atom(a[0], a[4]); m.position.set(a[1] * s, a[2] * s, a[3] * s); m.scale.multiplyScalar(s); g.add(m); });
    (bonds || []).forEach(b => { const p = V(atoms[b[0]][1], atoms[b[0]][2], atoms[b[0]][3]).multiplyScalar(s), q = V(atoms[b[1]][1], atoms[b[1]][2], atoms[b[1]][3]).multiplyScalar(s); g.add(rod(p, q, 0.12 * s, 0xbbbbbb)); });
    return g;
  }
  const MOL = {
    water: () => molecule([['O', 0, 0, 0], ['H', 0.76, 0.59, 0], ['H', -0.76, 0.59, 0]], [[0, 1], [0, 2]]),
    o2: () => molecule([['O', -0.6, 0, 0], ['O', 0.6, 0, 0]], [[0, 1]]),
    co2: () => molecule([['C', 0, 0, 0], ['O', -1.16, 0, 0], ['O', 1.16, 0, 0]], [[0, 1], [0, 2]]),
    glucose: () => {            // 吡喃环(5 个 C + 1 个 O)+ 5 个 -OH
      const a = [], b = [];
      for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2; a.push([k === 5 ? 'O' : 'C', Math.cos(t) * 1.4, Math.sin(t) * 1.4, k % 2 ? 0.25 : -0.25]); b.push([k, (k + 1) % 6]); }
      for (let k = 0; k < 5; k++) { const t = k / 6 * Math.PI * 2, z = k % 2 ? 0.8 : -0.8; a.push(['O', Math.cos(t) * 2.5, Math.sin(t) * 2.5, z, 0.42]); b.push([k, 6 + k]); }
      for (let k = 0; k < 5; k++) { const t = k / 6 * Math.PI * 2, z = k % 2 ? 1.2 : -1.2; a.push(['H', Math.cos(t) * 3.2, Math.sin(t) * 3.2, z]); b.push([6 + k, 11 + k]); }
      return molecule(a, b); },
    amino: () => molecule([['N', -1.6, 0.3, 0], ['C', -0.4, -0.3, 0], ['C', 0.9, 0.4, 0], ['O', 0.9, 1.6, 0], ['O', 2.0, -0.3, 0], ['H', -1.6, 1.3, 0], ['H', -2.4, -0.2, 0], ['C', -0.4, -1.8, 0.4]], [[0, 1], [1, 2], [2, 3], [2, 4], [0, 5], [0, 6], [1, 7]]),
    ca: () => { const g = new T.Group(); g.add(atom('Ca', 0.9)); return g; },
    fe: () => { const g = new T.Group(); g.add(atom('Fe', 0.8)); return g; },
    rbc: () => { const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16, r = t * 3.8; pts.push(new T.Vector2(r, (0.35 + 1.1 * t * t * (1 - t) * 3) * (1 - Math.pow(t, 8)))); } const prof = pts.concat(pts.slice().reverse().map(p => new T.Vector2(p.x, -p.y))); const m = mesh(new T.LatheGeometry(prof, 32), M(0xd32f2f, { shininess: 60 })); const g = new T.Group(); g.add(m); return g; },
    spark: () => { const g = new T.Group(); g.add(sph(0.8, M(0xfff176, { emissive: 0xffd600 }), 0, 0, 0)); for (let k = 0; k < 6; k++) { const r = rod(V(0, 0, 0), V(Math.cos(k) * 2, Math.sin(k * 2) * 2, Math.sin(k) * 2), 0.12, M(0xffee58, { emissive: 0xffc400 })); g.add(r); } return g; },
    atp: () => molecule([['N', -3, 0.6, 0], ['C', -2.2, 1.3, 0], ['N', -1.3, 0.6, 0], ['C', -1.6, -0.6, 0], ['C', -2.8, -0.6, 0], ['O', 0.2, 0, 0.4], ['C', 1, 0.6, 0], ['P', 2.3, 0, 0, 0.65], ['P', 3.6, 0.5, 0, 0.65], ['P', 4.9, 0, 0, 0.65], ['O', 2.3, -1.2, 0], ['O', 3.6, 1.7, 0], ['O', 4.9, -1.2, 0], ['O', 6.0, 0.5, 0]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5], [5, 6], [6, 7], [7, 8], [8, 9], [7, 10], [8, 11], [9, 12], [9, 13]]),
    urea: () => molecule([['C', 0, 0, 0], ['O', 0, 1.25, 0], ['N', -1.15, -0.65, 0], ['N', 1.15, -0.65, 0], ['H', -2, -0.2, 0], ['H', -1.15, -1.65, 0], ['H', 2, -0.2, 0], ['H', 1.15, -1.65, 0]], [[0, 1], [0, 2], [0, 3], [2, 4], [2, 5], [3, 6], [3, 7]]),
    dopamine: () => {           // 苯环 + 两个 -OH + -CH2-CH2-NH2
      const a = [], b = [];
      for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2; a.push(['C', Math.cos(t) * 1.4, Math.sin(t) * 1.4, 0]); b.push([k, (k + 1) % 6]); }
      a.push(['O', 2.8, 0, 0], ['O', 1.4, 2.42, 0], ['C', -2.8, 0, 0], ['C', -3.5, 1.2, 0], ['N', -4.9, 1.2, 0]);
      b.push([0, 6], [1, 7], [3, 8], [8, 9], [9, 10]);
      return molecule(a, b); }
  };
  function traveler(kind) {
    const g = new T.Group(), f = MOL[kind] || MOL.water; const m = f(); g.add(m);
    const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: { water: 0x66ccff, o2: 0xff6666, glucose: 0xffee88, amino: 0x99ff99, ca: 0x88ff88, fe: 0xffaa66, rbc: 0xff5555, spark: 0xffff66 }[kind] || 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    glow.scale.setScalar(9); g.add(glow); return g;
  }
  let _glow = null;
  function glowTex() { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (_glow = new T.CanvasTexture(c)); }

  /* =================================================================== 放大场景 */
  /** 一群沿曲线流动的小粒子(血细胞、氧气、信号…) */
  function flow(curve, n, make, speed) {
    const g = new T.Group(), items = [];
    for (let k = 0; k < n; k++) { const m = make(k); g.add(m); items.push({ m, t: k / n }); }
    g.userData.anim = (t, dt) => { items.forEach(it => { it.t = (it.t + dt * speed) % 1; curve.getPointAt(it.t, it.m.position); it.m.rotation.x += dt; it.m.rotation.y += dt * 0.7; }); };
    return g;
  }
  const lab = (p, n) => ({ p, n });
  const D = {};

  /* ---------- 大脑 ---------- */
  D['brain:1'] = () => {
    const g = new T.Group(), lobes = [[0x6fa8dc, 'front'], [0xffd966, 'par'], [0x93c47d, 'temp'], [0xe06666, 'occ']];
    for (const s of [-1, 1]) {
      const geo = gyri(new T.SphereGeometry(1, 96, 64), 0.035, 21), col = [], p = geo.attributes.position, c = new T.Color();
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = z > 0.35 ? 0 : z < -0.55 ? 3 : (y < -0.05 && Math.abs(x) > 0.3 ? 2 : 1); c.setHex(lobes[k][0]); col.push(c.r, c.g, c.b); }
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      const h = mesh(geo, M(0xffffff, { vc: true, opacity: s > 0 ? 0.35 : 1, shininess: 15 })); h.scale.set(3.4, 5.6, 8.4); h.position.set(s * 3.5, 1, 0); g.add(h);
    }
    const cb = mesh(gyri(new T.SphereGeometry(1, 48, 32), 0.05, 40), M(0xc27ba0)); cb.scale.set(5, 2.6, 3); cb.position.set(0, -3.8, -6); g.add(cb);
    g.add(rod(V(0, -2, -2.5), V(0, -9, -3.5), 1.3, 0xd5a6bd));
    const cc = mesh(new T.TorusGeometry(4.2, 0.55, 10, 40, Math.PI * 0.95), M(0xf3f3f3)); cc.rotation.y = Math.PI / 2; cc.position.set(0.6, 1.4, -0.3); cc.rotation.z = 0.05; g.add(cc);
    g.add(sph(1.1, 0x8e7cc3, 0.9, 0.3, -0.8), sph(0.55, 0xf6b26b, 0.6, -1.5, 1.2), sph(0.45, 0xe69138, 0.6, -2.5, 1.5));
    const hip = tube([[2, -1, -2], [2.6, -1.8, 0], [2.3, -1.9, 2]], 0.45, 0xb4a7d6); g.add(hip);
    return { g, size: 22, labels: [
      lab([-3.5, 4, 6], ['额叶(思考、计划)', '前頭葉(考える・計画)', 'Frontal lobe (thinking)']), lab([-3.5, 5.5, -2.5], ['顶叶(触觉)', '頭頂葉(触覚)', 'Parietal lobe (touch)']), lab([-6.2, -1.6, 2.5], ['颞叶(听觉、记忆)', '側頭葉(聴覚・記憶)', 'Temporal lobe (hearing)']),
      lab([-3, 1.5, -7.6], ['枕叶(视觉)', '後頭葉(視覚)', 'Occipital lobe (vision)']), lab([0, -4.2, -7.5], ['小脑(平衡)', '小脳(バランス)', 'Cerebellum (balance)']), lab([0, -8, -3.4], ['脑干(呼吸、心跳)', '脳幹(呼吸・心拍)', 'Brainstem (breathing)']),
      lab([0.6, 5.5, -0.5], ['胼胝体(连接左右脑)', '脳梁(左右をつなぐ)', 'Corpus callosum']), lab([0.9, 0.3, -0.8], ['丘脑(信息中转站)', '視床(中継所)', 'Thalamus (relay)']), lab([0.6, -1.5, 1.2], ['下丘脑(体温、饥饿)', '視床下部(体温・空腹)', 'Hypothalamus']),
      lab([2.4, -1.8, 0], ['海马(记忆)', '海馬(記憶)', 'Hippocampus (memory)'])] };
  };
  D['brain:2'] = () => {
    const g = new T.Group(), r = rng(3);
    const neuron = (x, y, z, c, s) => {
      const n = new T.Group(); n.add(sph(2 * s, c, 0, 0, 0, { shininess: 60 }));
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + r(), e = r() - 0.3, pts = [[0, 0, 0]]; let p = V(0, 0, 0), d = V(Math.cos(a), e, Math.sin(a)).normalize(); for (let j = 0; j < 4; j++) { p = p.clone().addScaledVector(d, 3 * s); d.x += (r() - 0.5) * 0.6; d.y += (r() - 0.5) * 0.6; pts.push(p.toArray()); } n.add(tube(pts, t => 0.5 * s * (1 - t * 0.8), c, { rs: 6 })); }
      n.position.set(x, y, z); return n;
    };
    const A = neuron(-14, 4, 0, 0x9fc5e8, 1); g.add(A);
    const ax = [[-12, 3, 0], [-5, 2, 1], [3, 0, 0], [10, -1, -1], [15, -2, 0]];
    const axC = new T.CatmullRomCurve3(ax.map(p => V(...p)));
    g.add(tube(ax, 0.35, 0xcfe2f3));
    for (let k = 0; k < 6; k++) { const t0 = 0.1 + k * 0.14, m = tube(Array.from({ length: 5 }, (_, i) => axC.getPointAt(t0 + i * 0.022).toArray()), 0.9, 0xf3f3f3, { rs: 12 }); g.add(m); }
    for (let k = 0; k < 4; k++) g.add(tube([[15, -2, 0], [17, -2 + (k - 1.5) * 1.5, (k - 1.5)], [18.5, -2 + (k - 1.5) * 2.2, (k - 1.5) * 1.6]], 0.25, 0xcfe2f3), sph(0.7, 0x6fa8dc, 18.5, -2 + (k - 1.5) * 2.2, (k - 1.5) * 1.6));
    g.add(neuron(23, -2, 0, 0xb4a7d6, 0.9), neuron(4, 12, -6, 0xd9d2e9, 0.7), neuron(-4, -11, 5, 0xd9d2e9, 0.7));
    for (let k = 0; k < 12; k++) g.add(sph(0.9 + r(), 0xf9cb9c, (r() - 0.5) * 50, (r() - 0.5) * 30, (r() - 0.5) * 20, { opacity: 0.6 }));
    const sig = flow(axC, 4, () => sph(0.6, M(0xfff176, { emissive: 0xffd600 }), 0, 0, 0), 0.35); g.add(sig);
    return { g, size: 45, anim: sig.userData.anim, path: axC, labels: [
      lab([-14, 4, 0], ['细胞体(神经元)', '細胞体(ニューロン)', 'Cell body (neuron)']), lab([-16, 9, 3], ['树突(接收信号)', '樹状突起(受け取る)', 'Dendrites (receive)']), lab([-2, 2, 1], ['轴突(传送电信号)', '軸索(電気信号を送る)', 'Axon (sends signals)']),
      lab([3, 0, 0], ['髓鞘(绝缘层,让信号更快)', '髄鞘(信号を速くする)', 'Myelin sheath']), lab([18.5, 1, 2], ['突触(和下一个神经元相连)', 'シナプス(次の神経へ)', 'Synapse']), lab([12, 14, 0], ['大脑约有 860 亿个神经元', '脳には約860億個のニューロン', '~86 billion neurons in the brain'])] };
  };
  D['brain:3'] = () => {
    const g = new T.Group(), r = rng(9);
    const pre = mesh(new T.SphereGeometry(10, 40, 30, 0, Math.PI * 2, 0, Math.PI / 2), M(0x9fc5e8, { opacity: 0.45, side: T.DoubleSide })); pre.position.y = 3; g.add(pre);
    const post = mesh(new T.CylinderGeometry(12, 12, 2, 40), M(0xb4a7d6, { opacity: 0.6 })); post.position.y = -4; g.add(post);
    for (let k = 0; k < 7; k++) { const v = sph(1.4, M(0xd9ead3, { opacity: 0.6 }), (r() - 0.5) * 12, 6 + r() * 3, (r() - 0.5) * 12); g.add(v); for (let j = 0; j < 4; j++) { const d = MOL.dopamine(); d.scale.setScalar(0.18); d.position.copy(v.position).add(V((r() - 0.5) * 1.4, (r() - 0.5) * 1.4, (r() - 0.5) * 1.4)); g.add(d); } }
    const floaters = [], fg = new T.Group(); for (let k = 0; k < 14; k++) { const d = MOL.dopamine(); d.scale.setScalar(0.3); d.position.set((r() - 0.5) * 14, (r() - 0.5) * 4, (r() - 0.5) * 14); fg.add(d); floaters.push({ d, v: 0.5 + r() }); } g.add(fg);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.add(rod(V(Math.cos(a) * 6, -3, Math.sin(a) * 6), V(Math.cos(a) * 6, -1.5, Math.sin(a) * 6), 0.8, 0xe69138)); }
    const big = MOL.dopamine(); big.position.set(0, -0.5, 9); big.scale.setScalar(0.8); g.add(big);
    return { g, size: 30, anim: (t, dt) => { floaters.forEach(f => { f.d.position.y -= dt * f.v; if (f.d.position.y < -2.5) f.d.position.y = 1.5; f.d.rotation.y += dt; }); big.rotation.y += dt * 0.5; }, labels: [
      lab([0, 12, 0], ['上一个神经元的末梢', '前のニューロンの末端', 'Axon terminal']), lab([4, 7, 4], ['囊泡(装着神经递质)', 'シナプス小胞', 'Vesicles']), lab([0, 0.5, 0], ['突触间隙(约 20 纳米)', 'シナプス間隙(約20nm)', 'Synaptic cleft (~20 nm)']),
      lab([6, -2, 0], ['受体(接收化学信号)', '受容体', 'Receptors']), lab([0, -0.5, 9], ['多巴胺分子 C₈H₁₁NO₂(快乐、动力)', 'ドーパミン(やる気)', 'Dopamine (motivation)']), lab([0, -6, 0], ['下一个神经元', '次のニューロン', 'Next neuron'])] };
  };

  /* ---------- 眼睛 ---------- */
  D['eye:1'] = () => {
    const g = new T.Group();
    g.add(mesh(new T.SphereGeometry(12, 48, 32, Math.PI * 0.5, Math.PI * 1.5), M(0xf8f8f8, { side: T.DoubleSide })));
    const ret = mesh(new T.SphereGeometry(11.4, 48, 32, Math.PI * 0.5, Math.PI * 1.5, Math.PI * 0.25, Math.PI * 0.75), M(0xe06c3a, { side: T.DoubleSide })); ret.rotation.x = Math.PI / 2; g.add(ret);
    const cor = mesh(new T.SphereGeometry(6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 3), M(0xbfe8ff, { opacity: 0.35, side: T.DoubleSide })); cor.rotation.x = Math.PI / 2; cor.position.z = 8; g.add(cor);
    const iris = mesh(new T.RingGeometry(2, 5.2, 40), M(0x3d85c6, { side: T.DoubleSide })); iris.position.z = 10.4; g.add(iris);
    const lens = sph(1, M(0xfff2cc, { opacity: 0.7 }), 0, 0, 9, null, 4.3, 4.3, 2); g.add(lens);
    g.add(rod(V(0, -1, -11.5), V(0, -2, -22), 2, 0xf1c232));
    g.add(sph(11.2, M(0xcfe2f3, { opacity: 0.08 }), 0, 0, 0));
    const rays = new T.Group(); for (const y of [-3, 0, 3]) { rays.add(rod(V(0, y, 30), V(0, y * 0.8, 9), 0.08, M(0xffeb3b, { emissive: 0xffd600 })), rod(V(0, y * 0.8, 9), V(0, -y * 0.6, -11), 0.08, M(0xffeb3b, { emissive: 0xffd600 }))); } g.add(rays);
    return { g, size: 30, labels: [lab([0, 5, 12.5], ['角膜(透明的窗)', '角膜', 'Cornea']), lab([0, 4, 10.4], ['虹膜(眼睛的颜色)', '虹彩', 'Iris']), lab([0, 0, 10.6], ['瞳孔(光的入口)', '瞳孔', 'Pupil']), lab([0, -3.5, 9], ['晶状体(像放大镜一样对焦)', '水晶体(ピント合わせ)', 'Lens (focus)']),
      lab([0, 0, 0], ['玻璃体(透明的胶冻)', '硝子体', 'Vitreous body']), lab([-6, -8, -7], ['视网膜(感光,像相机底片)', '網膜(カメラのフィルム)', 'Retina (light sensor)']), lab([0, -2, -20], ['视神经(把画面送到大脑)', '視神経', 'Optic nerve'])] };
  };
  D['eye:2'] = () => {
    const g = new T.Group(), r = rng(13);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const cone = j === 2 && i % 2 === 0; const x = i * 2.4 - 10, z = j * 2.4 - 5; if (cone) g.add(at(mesh(new T.ConeGeometry(0.9, 4, 10), M([0xe06666, 0x6aa84f, 0x3d85c6][(i + j) % 3])), x, -6, z), rod(V(x, -4, z), V(x, 2, z), 0.5, 0xd5a6bd)); else g.add(rod(V(x, -9, z), V(x, 2, z), 0.45, 0x8e7cc3), at(mesh(new T.CylinderGeometry(0.45, 0.45, 5, 8), M(0x674ea7)), x, -6.5, z)); }
    for (let k = 0; k < 10; k++) g.add(sph(0.9, 0xf6b26b, k * 2.4 - 11, 5, (r() - 0.5) * 8));
    for (let k = 0; k < 6; k++) g.add(sph(1.4, 0xffd966, k * 4 - 10, 10, (r() - 0.5) * 6)), g.add(rod(V(k * 4 - 10, 11, 0), V(k * 4 - 10, 16, 0), 0.3, 0xffe599));
    g.add(at(mesh(new T.BoxGeometry(26, 1.5, 14), M(0x5b3a29)), 0, -12, 0));
    const photons = flow(new T.CatmullRomCurve3([V(0, 22, 4), V(0, 6, 2), V(0, -5, 0)]), 6, () => sph(0.5, M(0xffff00, { emissive: 0xffee00 }), 0, 0, 0), 0.4); g.add(photons);
    return { g, size: 32, anim: photons.userData.anim, labels: [lab([-10, -3, -5], ['视杆细胞(暗处看黑白,约 1.2 亿个)', '桿体細胞(暗い所)', 'Rods (dim light)']), lab([-6, -6, 0], ['视锥细胞(红绿蓝三种,看颜色)', '錐体細胞(色を見る)', 'Cones (colour: R G B)']),
      lab([-11, 5, 0], ['双极细胞', '双極細胞', 'Bipolar cells']), lab([-10, 10, 0], ['神经节细胞 → 视神经', '神経節細胞', 'Ganglion cells']), lab([0, -12, 6], ['色素上皮', '色素上皮', 'Pigment epithelium']), lab([0, 20, 4], ['光从这边进来', '光はこちらから', 'Light comes in'])] };
  };
  D['eye:3'] = () => {
    const g = new T.Group(), chain = [];
    for (let k = 0; k < 20; k++) chain.push(['C', k * 1.25 - 12, (k % 2) * 0.7, 0, 0.45]);
    chain.push(['O', 13.5, 0.7, 0]);
    const ring = []; for (let k = 0; k < 6; k++) { const t = k / 6 * Math.PI * 2; ring.push(['C', -15 + Math.cos(t) * 1.4, 0.3 + Math.sin(t) * 1.4, 0]); }
    const all = chain.concat(ring), bonds = []; for (let k = 0; k < 20; k++) bonds.push([k, k + 1]); for (let k = 0; k < 6; k++) bonds.push([21 + k, 21 + (k + 1) % 6]); bonds.push([0, 21]);
    const mol = molecule(all, bonds, 1); g.add(mol);
    const prot = new T.Group(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; prot.add(rod(V(Math.cos(a) * 9, -10, Math.sin(a) * 6), V(Math.cos(a) * 9, 10, Math.sin(a) * 6), 2.2, M(0xb4a7d6, { opacity: 0.35 }))); } g.add(prot);
    return { g, size: 32, anim: (t) => { mol.rotation.x = Math.sin(t) * 0.2; }, labels: [lab([0, 2, 0], ['视黄醛(来自维生素 A)', 'レチナール(ビタミンA由来)', 'Retinal (from vitamin A)']), lab([9, 10, 0], ['视紫红质蛋白(7 根螺旋)', 'ロドプシン', 'Rhodopsin protein']),
      lab([-15, 3, 0], ['光一照,视黄醛就会"伸直",产生视觉信号', '光で形が変わり、信号が生まれる', 'Light straightens it → a nerve signal']), lab([13.5, 2, 0], ['胡萝卜里的维生素 A 能帮助夜里看东西', 'ニンジンのビタミンAが夜の視力を助ける', 'Carrots give vitamin A for night vision'])] };
  };

  /* ---------- 心脏 ---------- */
  D['heart:1'] = () => {
    const g = new T.Group();
    const wall = M(0xb22222, { opacity: 0.4, side: T.DoubleSide });
    g.add(sph(1, wall, 0, 0, 0, null, 7, 8.5, 6));
    g.add(sph(1, M(0x3a5fcd, { opacity: 0.85 }), -2.8, 3.5, 0.5, null, 2.6, 2.4, 2.6), sph(1, M(0x2f4fb0, { opacity: 0.85 }), -2.6, -2.2, 1, null, 3, 4.2, 3.2));
    g.add(sph(1, M(0xe53935, { opacity: 0.85 }), 2.8, 3.5, -0.5, null, 2.5, 2.3, 2.5), sph(1, M(0xc62828, { opacity: 0.85 }), 2.6, -2.4, 0, null, 3.2, 4.6, 3.2));
    g.add(at(mesh(new T.BoxGeometry(0.8, 9, 5), M(0x8b1a1a)), 0, -1.5, 0.5));
    const aorta = tube([[1.5, 4, -0.5], [1.5, 9, 0], [-1, 12, -1], [-3, 9, -3], [-3, -4, -4]], 1.3, 0xe53935); g.add(aorta);
    const pa = tube([[-0.5, 4, 2], [0, 8, 2.5], [3, 9, 1], [8, 8, 0]], 1.1, 0x5c6bc0); g.add(pa, tube([[0, 8, 2.5], [-6, 8.5, 1]], 1, 0x5c6bc0));
    g.add(tube([[-3.5, 13, 0], [-3.5, 5.5, 0.5]], 1.1, 0x3a5fcd), tube([[-3.5, -12, -1], [-3.2, -5, 0.5]], 1.2, 0x3a5fcd));
    g.add(tube([[7, 5, 0], [3.5, 4, -0.5]], 0.7, 0xe57373), tube([[7, 3, -1.5], [3.5, 3.4, -1]], 0.7, 0xe57373));
    for (const p of [[-2.6, 1.2, 1], [2.6, 1.2, 0], [1.5, 4.5, -0.5], [-0.5, 4.5, 2]]) { const v = mesh(new T.TorusGeometry(1, 0.2, 8, 20), M(0xfff2cc)); v.position.set(...p); v.rotation.x = Math.PI / 2; g.add(v); }
    g.add(tube([[2, 4.5, 3.5], [4, 0, 5], [3, -5, 5]], 0.25, 0xff7043), tube([[-1, 4.5, 4], [-4, 0, 5], [-3, -5, 5]], 0.25, 0xff7043));
    const bluePath = new T.CatmullRomCurve3([V(-3.5, 12, 0), V(-2.8, 3.5, 0.5), V(-2.6, -2, 1), V(-0.5, 4, 2), V(0, 8, 2.5), V(8, 8, 0)]);
    const redPath = new T.CatmullRomCurve3([V(7, 4, 0), V(2.8, 3.5, -0.5), V(2.6, -2.4, 0), V(1.5, 4, -0.5), V(1.5, 9, 0), V(-1, 12, -1), V(-3, 9, -3), V(-3, -4, -4)]);
    const f1 = flow(bluePath, 10, () => sph(0.35, 0x5c6bc0, 0, 0, 0), 0.25), f2 = flow(redPath, 12, () => sph(0.35, 0xff5252, 0, 0, 0), 0.25); g.add(f1, f2);
    const all = new T.CatmullRomCurve3(bluePath.points.concat([V(4, 6, -1)]).concat(redPath.points));
    return { g, size: 30, path: all, anim: (t, dt) => { f1.userData.anim(t, dt); f2.userData.anim(t, dt); const s = 1 + Math.max(0, Math.sin(t * 7.5)) * 0.04; g.children[0].scale.set(7 * s, 8.5 * s, 6 * s); }, labels: [
      lab([-2.8, 4, 2.5], ['右心房(收集全身回来的血)', '右心房', 'Right atrium']), lab([-2.6, -3, 3.5], ['右心室(把血送到肺)', '右心室(肺へ)', 'Right ventricle → lungs']), lab([2.8, 4, 2], ['左心房(收集肺里来的新鲜血)', '左心房', 'Left atrium']),
      lab([2.6, -3, 3], ['左心室(最有力,把血送到全身)', '左心室(全身へ)', 'Left ventricle → body']), lab([-1, 12, -1], ['主动脉(最粗的动脉)', '大動脈', 'Aorta']), lab([3, 9, 1], ['肺动脉(含氧少,蓝色表示)', '肺動脈', 'Pulmonary artery']),
      lab([-3.5, 12, 0], ['上腔静脉', '上大静脈', 'Superior vena cava']), lab([-3.5, -11, -1], ['下腔静脉', '下大静脈', 'Inferior vena cava']), lab([2.6, 1.2, 0], ['瓣膜(单向门,"扑通"声来自它)', '弁(ドキンの音)', 'Valves (the "lub-dub")']), lab([4, 0, 5], ['冠状动脉(给心脏自己供血)', '冠動脈', 'Coronary artery'])] };
  };
  D['heart:2'] = () => {
    const g = new T.Group(), r = rng(21);
    for (let k = 0; k < 6; k++) {
      const c = new T.Group(), y = (k % 3) * 7 - 7, z = Math.floor(k / 3) * 8 - 4;
      for (let s = 0; s < 14; s++) { const band = at(mesh(new T.CylinderGeometry(2.2, 2.2, 0.9, 16), M(s % 2 ? 0xc0504d : 0xe6a19e)), 0, 0, 0); band.rotation.z = Math.PI / 2; band.position.x = s * 0.95 - 6.5; c.add(band); }
      c.add(sph(1, M(0x8e7cc3), 0, 0, 2.1, null, 1, 0.8, 0.4), at(mesh(new T.CylinderGeometry(2.3, 2.3, 0.3, 16), M(0x444444)), 7, 0, 0)).children.slice(-1)[0].rotation.z = Math.PI / 2;
      c.position.set((k % 2) * 2, y, z); c.rotation.y = (r() - 0.5) * 0.3; g.add(c);
    }
    const cap = new T.CatmullRomCurve3([V(-14, -12, 6), V(-4, -11, 4), V(6, -11, 6), V(14, -12, 3)]);
    g.add(tube(cap, 1.3, M(0xff8a80, { opacity: 0.3, side: T.DoubleSide })));
    const rbc = flow(cap, 6, () => { const m = MOL.rbc(); m.scale.setScalar(0.3); return m; }, 0.15); g.add(rbc);
    for (let k = 0; k < 10; k++) g.add(sph(0.5, M(0x93c47d), (r() - 0.5) * 12, (r() - 0.5) * 16, (r() - 0.5) * 8 + 2.5, null, 1.6, 0.8, 0.8));
    return { g, size: 32, path: cap, anim: rbc.userData.anim, labels: [lab([0, 7, 2], ['心肌细胞(有条纹,一辈子不停跳)', '心筋細胞', 'Heart muscle cells']), lab([0, 0, 3], ['细胞核', '細胞核', 'Nucleus']), lab([7, 7, 0], ['闰盘(把细胞连成一体同时收缩)', '介在板', 'Intercalated discs']),
      lab([3, 2, 4], ['线粒体(能量工厂,心肌里特别多)', 'ミトコンドリア', 'Mitochondria']), lab([0, -11, 6], ['毛细血管里的红细胞', '毛細血管と赤血球', 'Red blood cells in a capillary'])] };
  };
  D['heart:3'] = () => {
    const g = new T.Group(), a = MOL.atp(); a.scale.setScalar(1.4); a.position.set(-3, 3, 0); g.add(a);
    const hb = new T.Group(); [[0xe57373, -3, 0, -3], [0xf06292, 3, 0, -3], [0xe57373, -3, 0, 3], [0xf06292, 3, 0, 3]].forEach(s => { hb.add(sph(1, M(s[0], { opacity: 0.7 }), s[1], s[2], s[3], null, 3.2, 3.6, 3)); hb.add(sph(0.7, M(0xb5651d, { emissive: 0x331100 }), s[1] * 1.2, s[2] + 1.5, s[3] * 1.2)); });
    hb.position.set(0, -8, 0); g.add(hb);
    const o2s = []; for (let k = 0; k < 4; k++) { const o = MOL.o2(); o.position.set([-3.6, 3.6, -3.6, 3.6][k], -6.5, [-3.6, -3.6, 3.6, 3.6][k]); g.add(o); o2s.push(o); }
    return { g, size: 28, anim: (t) => { a.rotation.y = t * 0.6; hb.rotation.y = t * 0.3; o2s.forEach((o, k) => { o.position.y = -6.5 + Math.sin(t * 2 + k) * 0.6; }); }, labels: [lab([-3, 6, 0], ['ATP:细胞的"充电电池",心脏每天用掉约 6 公斤', 'ATP:細胞の電池', 'ATP: the cell\'s battery']), lab([7, 3, 0], ['三个磷酸(P)断开一个就放出能量', 'リン酸が外れるとエネルギー', 'Breaking a phosphate releases energy']),
      lab([0, -13, 0], ['血红蛋白(4 条链,每条有 1 个铁)', 'ヘモグロビン(鉄を4つ)', 'Haemoglobin (4 irons)']), lab([4, -6, 4], ['氧气分子 O₂ 抓在铁(Fe)上', '酸素が鉄にくっつく', 'O₂ binds to iron'])] };
  };

  /* ---------- 肺 ---------- */
  D['lung:1'] = () => {
    const g = new T.Group(), c = M(0xdfeef7);
    const branch = (p, d, len, r, depth) => { const q = p.clone().addScaledVector(d, len); g.add(rod(p, q, r, c, null, r * 0.8)); if (depth <= 0) { g.add(sph(r * 2.2, 0xf4b6c2, q.x, q.y, q.z)); return; } for (const s of [-1, 1]) { const nd = d.clone().applyAxisAngle(V(0, 0, 1), s * 0.5).applyAxisAngle(V(0, 1, 0), s * 0.7 + depth); branch(q, nd, len * 0.72, r * 0.7, depth - 1); } };
    g.add(rod(V(0, 18, 0), V(0, 6, 0), 1.3, c));
    for (let k = 0; k < 8; k++) g.add(at(mesh(new T.TorusGeometry(1.35, 0.2, 6, 16), M(0xffffff)), 0, 7 + k * 1.4, 0)).children.slice(-1)[0].rotation.x = Math.PI / 2;
    branch(V(0, 6, 0), V(1, -0.6, 0).normalize(), 5, 0.9, 5); branch(V(0, 6, 0), V(-1, -0.6, 0).normalize(), 5, 0.95, 5);
    g.add(sph(1, M(0xf2a0a8, { opacity: 0.25 }), 8, -3, 0, null, 7, 12, 6.5), sph(1, M(0xf2a0a8, { opacity: 0.25 }), -8.5, -3, 0, null, 7.5, 12, 6.5));
    const dia = mesh(new T.SphereGeometry(18, 32, 12, 0, Math.PI * 2, 0, Math.PI / 4), M(0xc0504d, { opacity: 0.5, side: T.DoubleSide })); dia.position.y = -27; g.add(dia);
    const air = flow(new T.CatmullRomCurve3([V(0, 20, 0), V(0, 6, 0), V(4, 3, 0), V(8, -3, 1)]), 8, () => sph(0.35, 0x9fd8ff, 0, 0, 0), 0.3); g.add(air);
    return { g, size: 38, anim: (t, dt) => { air.userData.anim(t, dt); const s = 1 + Math.sin(t * 1.3) * 0.05; g.children.filter(m => m.material && m.material.opacity === 0.25).forEach(m => m.scale.x = (m.position.x > 0 ? 7 : 7.5) * s); dia.position.y = -27 - Math.sin(t * 1.3) * 1; }, path: air.children.length ? new T.CatmullRomCurve3([V(0, 20, 0), V(0, 6, 0), V(5, 2, 0), V(9, -4, 1), V(11, -9, 2)]) : null, labels: [
      lab([0, 16, 0], ['气管(有 C 形软骨环)', '気管', 'Trachea']), lab([4, 4, 0], ['支气管(像倒长的树)', '気管支', 'Bronchi']), lab([10, -8, 0], ['右边是左肺(2 叶)', '左肺(2葉)', 'Left lung (2 lobes)']), lab([-10, -8, 0], ['右肺(3 叶)', '右肺(3葉)', 'Right lung (3 lobes)']),
      lab([0, -9, 0], ['膈肌(往下拉,空气就吸进来)', '横隔膜', 'Diaphragm']), lab([-12, 10, 0], ['肺泡约 3–5 亿个,展开像半个网球场', '肺胞は約3〜5億個', '300–500 million alveoli'])] };
  };
  D['lung:2'] = () => {
    const g = new T.Group(), r = rng(31), al = [];
    g.add(rod(V(0, 18, 0), V(0, 6, 0), 1.3, M(0xdfeef7)));
    for (let k = 0; k < 18; k++) { const a = k * 2.4, y = 5 - (k % 6) * 2.2, rr = 4 + (k % 3) * 1.5; const p = V(Math.cos(a) * rr, y, Math.sin(a) * rr); g.add(sph(2.3, M(0xf8c9d0, { opacity: 0.45 }), p.x, p.y, p.z)); al.push(p); }
    const capR = new T.CatmullRomCurve3(al.slice(0, 10).map(p => p.clone().multiplyScalar(1.25))), capB = new T.CatmullRomCurve3(al.slice(8).map(p => p.clone().multiplyScalar(1.3)));
    g.add(tube(capR, 0.45, 0xe53935), tube(capB, 0.45, 0x3949ab));
    const o = flow(new T.CatmullRomCurve3([V(0, 18, 0), V(0, 6, 0), al[3], al[3].clone().multiplyScalar(1.25)]), 6, () => MOL.o2(), 0.2);
    const c = flow(new T.CatmullRomCurve3([al[12].clone().multiplyScalar(1.3), al[12], V(0, 6, 0), V(0, 18, 0)]), 5, () => MOL.co2(), 0.2);
    o.children.forEach(m => m.scale.setScalar(0.5)); c.children.forEach(m => m.scale.setScalar(0.45)); g.add(o, c);
    const rb = flow(capR, 5, () => { const m = MOL.rbc(); m.scale.setScalar(0.12); return m; }, 0.12); g.add(rb);
    return { g, size: 30, path: capR, anim: (t, dt) => { o.userData.anim(t, dt); c.userData.anim(t, dt); rb.userData.anim(t, dt); }, labels: [lab([0, 15, 0], ['细支气管', '細気管支', 'Bronchiole']), lab([5, 6, 2], ['肺泡(壁只有一个细胞那么薄)', '肺胞(壁は細胞1個分)', 'Alveoli (one cell thin)']),
      lab([5, -4, 5], ['毛细血管(红:刚装满氧气)', '毛細血管(酸素たっぷり)', 'Capillary (oxygen-rich)']), lab([-5, -4, -5], ['蓝:带着二氧化碳来的血', '二酸化炭素を運ぶ血', 'Blood bringing CO₂']), lab([0, 9, 4], ['O₂ 进去,CO₂ 出来 —— 气体交换', 'ガス交換', 'Gas exchange: O₂ in, CO₂ out'])] };
  };
  D['lung:3'] = () => {
    const g = new T.Group(), list = [];
    for (let k = 0; k < 10; k++) { const m = k % 2 ? MOL.co2() : MOL.o2(); m.scale.setScalar(1.3); m.position.set((k % 5) * 5 - 10, k < 5 ? 5 : -5, 0); g.add(m); list.push(m); }
    const w = MOL.water(); w.scale.setScalar(1.6); w.position.set(0, 0, 4); g.add(w);
    return { g, size: 30, anim: t => list.forEach((m, k) => { m.rotation.y = t + k; m.rotation.z = t * 0.5; }), labels: [lab([-10, 7.5, 0], ['氧气 O₂(两个氧原子)', '酸素 O₂', 'Oxygen O₂']), lab([-5, -7.5, 0], ['二氧化碳 CO₂(一个碳两个氧)', '二酸化炭素 CO₂', 'Carbon dioxide CO₂']),
      lab([0, 2.5, 4], ['呼出的气里还有水蒸气 H₂O(冬天哈气会变白)', '吐く息には水蒸気も', 'Exhaled breath has water vapour']), lab([0, -11, 0], ['人每天呼吸约 2 万次', '1日に約2万回呼吸', '~20,000 breaths a day'])] };
  };

  /* ---------- 胃 ---------- */
  D['stomach:1'] = () => {
    const g = new T.Group(), pts = [[-6, 14, 0], [-3, 8, 0], [3, 7, 1], [7, 3, 2], [6.5, -4, 3], [1, -7, 4], [-6, -6, 4], [-10, -3, 3]], rf = t => 2 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 6;
    const outer = mesh(varTube(pts, rf, { rs: 28, arc: Math.PI * 1.3, a0: Math.PI * 0.85 }), M(0xf4a29a, { side: T.DoubleSide })); g.add(outer);
    const inner = mesh(varTube(pts, t => rf(t) * 0.9, { rs: 28, arc: Math.PI * 1.3, a0: Math.PI * 0.85 }), M(0xd9534f, { side: T.DoubleSide })); g.add(inner);
    const curve = outer.geometry.userData.curve;
    for (let k = 0; k < 14; k++) { const t = 0.15 + k * 0.05, p = curve.getPointAt(t), tg = curve.getTangentAt(t), m = mesh(new T.TorusGeometry(rf(t) * 0.85, 0.25, 6, 24, Math.PI * 1.2), M(0xb03a2e)); m.position.copy(p); m.lookAt(p.clone().add(tg)); g.add(m); }
    const acid = new T.Group(), r = rng(41); for (let k = 0; k < 40; k++) { const p = curve.getPointAt(0.3 + r() * 0.45); acid.add(sph(0.25, M(0xd9f99d, { emissive: 0x335500 }), p.x + (r() - 0.5) * 6, p.y + (r() - 0.5) * 4 - 1, p.z + (r() - 0.5) * 4)); } g.add(acid);
    g.add(tube([[-10, -3, 3], [-13, -2, 2], [-14, 2, 1]], 1.6, 0xf4b183));
    return { g, size: 36, path: curve, anim: t => { g.children[0].scale.setScalar(1 + Math.sin(t * 2) * 0.015); acid.rotation.y = Math.sin(t) * 0.05; }, labels: [lab([-6, 14, 0], ['食道 → 贲门(入口)', '食道 → 噴門', 'Oesophagus → cardia']), lab([4, 9, 1], ['胃底', '胃底部', 'Fundus']), lab([7, 0, 2], ['胃体(约能装 1.5 升)', '胃体部(約1.5L)', 'Body (~1.5 L)']),
      lab([-6, -8, 4], ['幽门(出口,一点点放食物出去)', '幽門(出口)', 'Pylorus (exit)']), lab([1, -2, 4], ['皱襞(胃壁的褶子,能撑大)', 'ひだ', 'Rugae (folds)']), lab([2, 2, 2], ['胃酸 pH 1–2,能杀细菌', '胃酸 pH1〜2', 'Stomach acid pH 1–2']), lab([-14, 2, 1], ['十二指肠', '十二指腸', 'Duodenum'])] };
  };
  D['stomach:2'] = () => {
    const g = new T.Group(), r = rng(43);
    g.add(at(mesh(new T.BoxGeometry(30, 3, 14), M(0xc0504d)), 0, -12, 0), at(mesh(new T.BoxGeometry(30, 4, 14), M(0xe69a8f)), 0, -8.5, 0));
    for (let i = 0; i < 5; i++) { const x = i * 6 - 12; g.add(at(mesh(new T.CylinderGeometry(1.2, 1.6, 14, 12, 1, true), M(0xf4cccc, { side: T.DoubleSide, opacity: 0.6 })), x, -1, 0));
      for (let k = 0; k < 8; k++) { const y = -6 + k * 1.6, a = k * 1.7; const isP = k % 3 === 1, isC = k < 2; g.add(sph(0.8, isP ? 0xff6f91 : isC ? 0x8e7cc3 : 0xfff2cc, x + Math.cos(a) * 1.9, y, Math.sin(a) * 1.9)); } }
    const mucus = mesh(new T.BoxGeometry(30, 1.2, 14), M(0xd9ead3, { opacity: 0.45 })); mucus.position.y = 6.6; g.add(mucus);
    const ions = new T.Group(); for (let k = 0; k < 30; k++) ions.add(sph(0.3, k % 2 ? 0xd9f99d : 0x76a5af, (r() - 0.5) * 28, 8 + r() * 6, (r() - 0.5) * 12)); g.add(ions);
    return { g, size: 32, anim: (t) => { ions.children.forEach((m, k) => { m.position.y = 8 + ((t * 0.8 + k * 0.37) % 6); }); }, labels: [lab([-12, 7, 0], ['胃小凹(胃腺的开口)', '胃小窩', 'Gastric pits']), lab([-10, 1, 2], ['壁细胞(粉红):分泌盐酸', '壁細胞:塩酸', 'Parietal cells: acid']),
      lab([-10, -5, 2], ['主细胞(紫):分泌胃蛋白酶原', '主細胞:ペプシノゲン', 'Chief cells: pepsinogen']), lab([8, 7.5, 0], ['黏液层(保护胃不被自己消化)', '粘液(胃を守る)', 'Mucus layer (self-protection)']), lab([0, -12, 7], ['肌肉层(搅拌食物)', '筋層(かき混ぜる)', 'Muscle layer (churns food)'])] };
  };
  D['stomach:3'] = () => {
    const g = new T.Group(), r = rng(47), chain = [];
    for (let k = 0; k < 18; k++) { const p = sph(0.8, [0xe06666, 0x93c47d, 0x6fa8dc, 0xffd966, 0xc27ba0][k % 5], k * 1.7 - 15, Math.sin(k * 0.8) * 2, Math.cos(k * 0.6) * 1.5); g.add(p); chain.push(p); }
    for (let k = 0; k + 1 < chain.length; k++) g.add(rod(chain[k].position, chain[k + 1].position, 0.2, 0xcccccc));
    const pep = sph(1, M(0xa4c2f4, { opacity: 0.8 }), 0, 6, 0, null, 5, 4, 4); g.add(pep);
    const ions = []; for (let k = 0; k < 16; k++) { const m = sph(k % 2 ? 0.5 : 0.3, k % 2 ? 0x26a69a : 0xffffff, (r() - 0.5) * 30, (r() - 0.5) * 16, (r() - 0.5) * 10); g.add(m); ions.push(m); }
    return { g, size: 32, anim: t => { pep.position.x = Math.sin(t * 0.5) * 8; ions.forEach((m, k) => m.position.y += Math.sin(t * 2 + k) * 0.01); }, labels: [lab([0, 10.5, 0], ['胃蛋白酶(剪刀一样剪断蛋白质)', 'ペプシン(タンパク質を切る)', 'Pepsin cuts proteins']), lab([-12, 3, 0], ['蛋白质 = 一串氨基酸(像珠子项链)', 'タンパク質=アミノ酸の鎖', 'Protein = chain of amino acids']),
      lab([10, -6, 0], ['H⁺ 和 Cl⁻:盐酸(HCl)', '塩酸 HCl', 'HCl: H⁺ and Cl⁻'])] };
  };

  /* ---------- 小肠 ---------- */
  D['intestine:1'] = () => {
    const g = new T.Group(), r = rng(51);
    const coil = []; for (let k = 0; k < 40; k++) { const a = k * 0.9; coil.push([Math.cos(a) * (8 + (k % 4)), 8 - k * 0.45, Math.sin(a) * 6]); }
    g.add(tube(coil, 1.2, M(0xf6b08f, { opacity: 0.5 })));
    const seg = mesh(new T.CylinderGeometry(6, 6, 6, 40, 1, true, 0, Math.PI * 1.5), M(0xf4a29a, { side: T.DoubleSide })); seg.position.set(0, -14, 8); seg.rotation.x = Math.PI / 2; g.add(seg);
    const seg2 = mesh(new T.CylinderGeometry(5.2, 5.2, 6, 40, 1, true, 0, Math.PI * 1.5), M(0xc76b5a, { side: T.DoubleSide })); seg2.position.copy(seg.position); seg2.rotation.copy(seg.rotation); g.add(seg2);
    const vill = new T.InstancedMesh(new T.CapsuleGeometry(0.22, 1.2, 2, 6), M(0xf9cb9c), 260), m4 = new T.Matrix4(), q = new T.Quaternion();
    for (let k = 0; k < 260; k++) { const a = r() * Math.PI * 1.5, z = (r() - 0.5) * 5.6, n = V(Math.cos(a), 0, Math.sin(a)); const p = V(0, -14, 8).add(V(Math.cos(a) * 4.5, z, Math.sin(a) * 4.5).applyAxisAngle(V(1, 0, 0), Math.PI / 2)); q.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a), 0, -Math.sin(a)).applyAxisAngle(V(1, 0, 0), Math.PI / 2)); m4.compose(p, q, V(1, 1, 1)); vill.setMatrixAt(k, m4); }
    g.add(vill);
    return { g, size: 40, path: new T.CatmullRomCurve3(coil.map(p => V(...p))), labels: [lab([9, 6, 0], ['小肠盘在肚子里,长约 6 米', '小腸は約6m', 'Small intestine ~6 m long']), lab([0, -14, 14], ['剖面:肠壁里面', '断面', 'Cross-section']),
      lab([4, -14, 8], ['绒毛(约 1 毫米高的"小手指")', '絨毛(小さな指)', 'Villi (tiny fingers)']), lab([-8, -5, 0], ['展开面积约 30 平方米(半个羽毛球场)', '表面積は約30㎡', 'Surface ~30 m²'])] };
  };
  D['intestine:2'] = () => {
    const g = new T.Group(), r = rng(53);
    const vil = mesh(new T.CapsuleGeometry(5, 16, 8, 24), M(0xf9cb9c, { opacity: 0.45 })); g.add(vil);
    const lact = rod(V(0, -10, 0), V(0, 9, 0), 1, M(0xfff2cc)); g.add(lact);
    const cap = new T.CatmullRomCurve3(Array.from({ length: 30 }, (_, k) => V(Math.cos(k * 1.2) * 3.4, -11 + k * 0.75, Math.sin(k * 1.2) * 3.4))); g.add(tube(cap, 0.35, 0xe53935));
    for (let k = 0; k < 70; k++) { const a = (k % 14) / 14 * Math.PI * 2, y = Math.floor(k / 14) * 4 - 8; const c = sph(1, M(0xf6b26b), Math.cos(a) * 5.1, y, Math.sin(a) * 5.1, null, 0.5, 1.6, 0.5); g.add(c); }
    const nut = flow(new T.CatmullRomCurve3([V(14, 8, 2), V(5.5, 4, 1), V(3.4, 3, 0.5), V(3.4, -8, 0.5), V(0, -15, 0)]), 8, k => k % 2 ? MOL.glucose() : MOL.amino(), 0.15); nut.children.forEach(m => m.scale.setScalar(0.35)); g.add(nut);
    return { g, size: 34, path: cap, anim: nut.userData.anim, labels: [lab([6, 9, 0], ['上皮细胞(表面有微绒毛,像刷子)', '上皮細胞(微絨毛)', 'Epithelial cells (brush border)']), lab([3.4, 0, 0], ['毛细血管:吸收糖和氨基酸 → 门静脉 → 肝', '毛細血管 → 門脈 → 肝臓', 'Capillaries → portal vein → liver']),
      lab([0, -10, 0], ['乳糜管:吸收脂肪', '乳び管:脂肪', 'Lacteal: absorbs fat']), lab([14, 8, 2], ['葡萄糖、氨基酸从这里进入身体', 'ブドウ糖・アミノ酸が入る', 'Glucose & amino acids enter here'])] };
  };
  D['intestine:3'] = () => {
    const g = new T.Group(), gl = MOL.glucose(); gl.scale.setScalar(1.6); gl.position.set(-8, 3, 0); g.add(gl);
    const am = MOL.amino(); am.scale.setScalar(2); am.position.set(8, 3, 0); g.add(am);
    const starch = new T.Group(); for (let k = 0; k < 6; k++) { const m = MOL.glucose(); m.scale.setScalar(0.6); m.position.set(k * 4.2 - 10.5, -8, Math.sin(k) * 1.5); starch.add(m); } g.add(starch);
    return { g, size: 32, anim: t => { gl.rotation.y = t * 0.6; am.rotation.y = -t * 0.6; starch.rotation.x = Math.sin(t) * 0.2; }, labels: [lab([-8, 8, 0], ['葡萄糖 C₆H₁₂O₆(最主要的能量)', 'ブドウ糖(エネルギー源)', 'Glucose (main fuel)']), lab([8, 7, 0], ['氨基酸(长身体的材料,共 20 种)', 'アミノ酸(体をつくる材料)', 'Amino acid (building block)']),
      lab([0, -11.5, 0], ['淀粉 = 很多葡萄糖连起来(米饭、面包)', 'でんぷん=ブドウ糖のつながり', 'Starch = many glucoses (rice, bread)'])] };
  };

  /* ---------- 肝脏 ---------- */
  D['liver:1'] = () => {
    const g = new T.Group();
    const L1 = sph(1, M(0x8b2c24, { shininess: 50 }), -4, 0, 0, null, 12, 7, 8); const L2 = sph(1, M(0x9b3a30, { shininess: 50 }), 8, 1, 0, null, 7, 5, 6); g.add(L1, L2);
    g.add(sph(1, M(0x4f9a3a), -2, -6, 5, null, 1.8, 3, 1.8), tube([[-2, -3.5, 5], [0, -5, 3], [1, -9, 1]], 0.4, 0x6aa84f));
    g.add(tube([[0, -14, -1], [-1, -6, 0], [-3, -2, 0]], 1.3, 0x6a4fb5), tube([[3, -14, -2], [1, -6, 0.5], [0, -2, 0.5]], 0.6, 0xe53935), tube([[-6, -14, -5], [-6, 0, -5], [-6, 12, -5]], 1.5, 0x3a5fcd));
    return { g, size: 34, labels: [lab([-6, 5, 5], ['肝右叶', '肝臓右葉', 'Right lobe']), lab([9, 5, 3], ['肝左叶', '左葉', 'Left lobe']), lab([-2, -6, 7], ['胆囊(储存胆汁,帮助消化脂肪)', '胆のう(胆汁)', 'Gallbladder (bile)']),
      lab([0, -12, 0], ['门静脉(从肠子带来营养)', '門脈(腸から栄養)', 'Portal vein (nutrients from gut)']), lab([4, -12, -2], ['肝动脉(带来氧气)', '肝動脈', 'Hepatic artery']), lab([-6, 10, -5], ['下腔静脉(处理好的血回心脏)', '下大静脈', 'Inferior vena cava']),
      lab([10, -6, 0], ['肝脏:人体最大的"化工厂",做 500 多种工作', '体の化学工場', 'The body\'s chemical factory'])] };
  };
  D['liver:2'] = () => {
    const g = new T.Group();
    const hex = mesh(new T.CylinderGeometry(12, 12, 6, 6, 1, true), M(0x9b3a30, { opacity: 0.25, side: T.DoubleSide })); g.add(hex);
    g.add(at(mesh(new T.CylinderGeometry(1.2, 1.2, 7, 16), M(0x3a5fcd)), 0, 0, 0));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const x = Math.cos(a) * 12, z = Math.sin(a) * 12; g.add(at(mesh(new T.CylinderGeometry(0.9, 0.9, 7, 10), M(0x6a4fb5)), x, 0, z), at(mesh(new T.CylinderGeometry(0.5, 0.5, 7, 8), M(0xe53935)), x * 0.93 + 1, 0, z * 0.93), at(mesh(new T.CylinderGeometry(0.35, 0.35, 7, 8), M(0x6aa84f)), x * 0.93 - 1, 0, z * 0.93 + 0.5));
      for (let j = 0; j < 8; j++) { const b = a + (j - 3.5) * 0.08; for (let i = 1; i < 6; i++) g.add(at(mesh(new T.BoxGeometry(1.5, 1.4, 1.5), M(0xb45f4f)), Math.cos(b) * i * 2, (j % 3 - 1) * 1.6, Math.sin(b) * i * 2)); } }
    const fl = flow(new T.CatmullRomCurve3([V(12, 0, 0), V(8, 0, 0.5), V(4, 0, -0.3), V(0, 0, 0)]), 6, () => sph(0.4, 0xb4a7d6, 0, 0, 0), 0.2); g.add(fl);
    return { g, size: 34, anim: fl.userData.anim, path: new T.CatmullRomCurve3([V(12, 3, 0), V(6, 1, 1), V(0, 4, 0), V(-6, 1, -1), V(-12, 3, 0)]), labels: [lab([0, 4.5, 0], ['中央静脉', '中心静脈', 'Central vein']), lab([12, 4.5, 0], ['门管区:门静脉 + 肝动脉 + 胆管', '門脈域(三つ組)', 'Portal triad']),
      lab([5, 1.5, 3], ['肝细胞:把葡萄糖存成糖原、解毒、做蛋白质', '肝細胞:糖をためる・解毒', 'Hepatocytes: store sugar, detox']), lab([-6, -4, 0], ['肝小叶(六边形,约 1 毫米,肝里有 100 万个)', '肝小葉(約100万個)', 'Lobule (~1 mm, a million of them)'])] };
  };
  D['liver:3'] = () => {
    const g = new T.Group(), gl = [];
    const add1 = (p, depth, dir) => { if (depth <= 0) return; let q = p; for (let k = 0; k < 4; k++) { const m = MOL.glucose(); m.scale.setScalar(0.4); q = q.clone().add(dir.clone().multiplyScalar(2)); m.position.copy(q); g.add(m); gl.push(m); if (k === 2) add1(q, depth - 1, dir.clone().applyAxisAngle(V(0, 0, 1), 0.9)); } };
    add1(V(0, 0, 0), 4, V(1, 0.2, 0)); add1(V(0, 0, 0), 4, V(-1, 0.3, 0)); add1(V(0, 0, 0), 3, V(0, -1, 0.3));
    g.add(sph(1.2, M(0xffd966, { emissive: 0x332200 }), 0, 0, 0));
    return { g, size: 30, anim: t => { g.rotation.y = t * 0.2; }, labels: [lab([0, 3, 0], ['糖原:很多葡萄糖连成树枝状', 'グリコーゲン', 'Glycogen: branched glucose']), lab([10, 6, 0], ['饿的时候拆开变回葡萄糖', 'お腹が空くとブドウ糖に戻す', 'Broken back into glucose when hungry']),
      lab([0, -9, 2], ['肝能储存约 100 克糖原', '肝臓に約100g', 'Liver stores ~100 g'])] };
  };

  /* ---------- 肾脏 ---------- */
  D['kidney:1'] = () => {
    const g = new T.Group();
    const cortex = mesh(new T.SphereGeometry(1, 40, 30, 0, Math.PI), M(0x9b3b3b, { side: T.DoubleSide })); cortex.scale.set(6, 11, 4); g.add(cortex);
    const cap = mesh(new T.CircleGeometry(1, 40), M(0xc27b6b, { side: T.DoubleSide })); cap.scale.set(6, 11, 1); cap.rotation.y = Math.PI / 2; g.add(cap);
    for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.4, m = mesh(new T.ConeGeometry(1.4, 4, 10), M(0x7a2e2e)); m.position.set(0.1, Math.sin(a) * 6, -Math.cos(a) * 1.5 + 1); m.rotation.x = Math.PI / 2 + a * 0.2; m.rotation.z = Math.PI / 2; m.position.x = 0.2; m.lookAt(V(0.2, 0, 4)); m.rotateX(Math.PI / 2); g.add(m); }
    g.add(sph(1, M(0xf2d27a), 0.2, 0, 2.6, null, 0.6, 3.5, 1.5), tube([[0.2, -1, 3.5], [0, -8, 5], [0, -16, 4]], 0.6, 0xf2d27a));
    g.add(tube([[0, 2, 9], [0, 1.5, 4]], 0.8, 0xe53935), tube([[0, -1.5, 4], [0.5, -1.5, 9]], 0.9, 0x3a5fcd));
    return { g, size: 32, path: new T.CatmullRomCurve3([V(0, 2, 10), V(0.3, 1.5, 3), V(0.3, 5, -1), V(0.3, 0, 1), V(0.2, -1, 3), V(0, -8, 5), V(0, -16, 4)]), labels: [lab([0.3, 8, -2.5], ['肾皮质(过滤器在这里)', '皮質(ろ過する所)', 'Cortex (filters)']), lab([0.3, -4, -1], ['肾髓质(肾锥体)', '髄質', 'Medulla (pyramids)']),
      lab([0.2, 0, 3], ['肾盂(收集尿液)', '腎盂', 'Renal pelvis']), lab([0, -14, 4], ['输尿管 → 膀胱', '尿管 → 膀胱', 'Ureter → bladder']), lab([0, 2.5, 9], ['肾动脉(脏血进来)', '腎動脈', 'Renal artery']), lab([0.5, -2, 9], ['肾静脉(干净血出去)', '腎静脈', 'Renal vein']),
      lab([-4, 10, 0], ['两个肾每天过滤约 180 升血浆,只排出约 1.5 升尿', '1日180Lをろ過し尿は1.5L', 'Filters ~180 L a day, makes ~1.5 L urine'])] };
  };
  D['kidney:2'] = () => {
    const g = new T.Group(), r = rng(61);
    const bc = mesh(new T.SphereGeometry(4, 30, 20), M(0xf4cccc, { opacity: 0.35, side: T.DoubleSide })); bc.position.set(-10, 8, 0); g.add(bc);
    const glo = []; for (let k = 0; k < 40; k++) glo.push([-10 + Math.cos(k * 1.7) * 2.5 * r(), 8 + Math.sin(k * 2.3) * 2.5 * r(), Math.sin(k * 1.1) * 2.5 * r()]); g.add(tube(glo, 0.3, 0xe53935));
    g.add(tube([[-18, 10, 0], [-14, 9, 0], [-11, 8, 0]], 0.5, 0xe53935));
    const tub = [[-7, 8, 0], [-4, 10, 2], [-2, 7, -2], [0, 10, 1], [2, 7, 0], [3, 4, 0], [3, -12, 0], [5, -14, 0], [6, -12, 0], [6, 3, 0], [8, 6, 2], [10, 4, -1], [12, 7, 0], [15, 6, 0], [16, 0, 0], [16, -16, 0]];
    const tc = new T.CatmullRomCurve3(tub.map(p => V(...p))); g.add(tube(tc, 0.7, M(0xf9cb9c, { opacity: 0.7 })));
    const fl = flow(tc, 14, k => k % 3 === 0 ? MOL.urea() : MOL.water(), 0.08); fl.children.forEach(m => m.scale.setScalar(0.35)); g.add(fl);
    return { g, size: 40, path: tc, anim: fl.userData.anim, labels: [lab([-10, 12.5, 0], ['肾小球(毛细血管团,像筛子)', '糸球体(ふるい)', 'Glomerulus (sieve)']), lab([-14, 4, 0], ['肾小囊', 'ボーマン嚢', "Bowman's capsule"]), lab([0, 11, 0], ['近曲小管(把有用的糖、盐、水吸回去)', '近位尿細管(再吸収)', 'Proximal tubule (reabsorbs)']),
      lab([4.5, -15, 0], ['髓袢(亨利氏袢)', 'ヘンレループ', 'Loop of Henle']), lab([10, 7, 0], ['远曲小管', '遠位尿細管', 'Distal tubule']), lab([16, -14, 0], ['集合管 → 尿', '集合管 → 尿', 'Collecting duct → urine']), lab([-14, -6, 0], ['一个肾约有 100 万个肾单位', '腎臓1つに約100万個', '~1 million nephrons per kidney'])] };
  };
  D['kidney:3'] = () => {
    const g = new T.Group(), r = rng(67), list = [];
    for (let k = 0; k < 18; k++) { const kind = k < 9 ? 'water' : k < 13 ? 'urea' : 'ion'; let m; if (kind === 'ion') { m = sph(k % 2 ? 0.9 : 0.7, k % 2 ? 0x26a69a : 0x8e7cc3, 0, 0, 0); } else m = MOL[kind](); m.position.set((r() - 0.5) * 24, (r() - 0.5) * 16, (r() - 0.5) * 8); g.add(m); list.push(m); }
    return { g, size: 30, anim: (t, dt) => list.forEach((m, k) => { m.rotation.y += dt * (0.5 + k * 0.05); m.position.y += Math.sin(t + k) * 0.01; }), labels: [lab([-8, 10, 0], ['水 H₂O:人体约 60% 是水', '水:体の約60%', 'Water: ~60% of the body']), lab([8, 10, 0], ['尿素:蛋白质用完后的废物', '尿素:タンパク質の廃物', 'Urea: waste from proteins']),
      lab([0, -10, 0], ['钠离子 Na⁺(紫)和氯离子 Cl⁻(青):盐', 'ナトリウムと塩化物イオン', 'Na⁺ and Cl⁻ (salt)'])] };
  };

  /* ---------- 骨骼 ---------- */
  D['bone:1'] = () => {
    const g = new T.Group();
    const sh = mesh(new T.CylinderGeometry(3, 3, 30, 32, 1, true, 0, Math.PI * 1.4), M(0xf1ead8, { side: T.DoubleSide })); g.add(sh);
    g.add(at(mesh(new T.CylinderGeometry(1.9, 1.9, 28, 24, 1, false, 0, Math.PI * 1.4), M(0xffe599)), 0, 0, 0));
    for (const y of [-1, 1]) { const head = mesh(new T.SphereGeometry(5, 32, 20, 0, Math.PI * 1.4), M(0xe6b8a2, { side: T.DoubleSide })); head.position.y = y * 17; g.add(head); const cart = mesh(new T.SphereGeometry(5.2, 32, 20, 0, Math.PI * 1.4, y > 0 ? 0 : Math.PI * 0.6, Math.PI * 0.4), M(0xcfe2f3, { side: T.DoubleSide })); cart.position.y = y * 17; g.add(cart);
      const r = rng(70 + y); for (let k = 0; k < 40; k++) g.add(rod(V((r() - 0.5) * 6, y * 17 + (r() - 0.5) * 6, (r() - 0.5) * 6), V((r() - 0.5) * 6, y * 17 + (r() - 0.5) * 6, (r() - 0.5) * 6), 0.15, 0xf1ead8)); g.add(sph(3.6, M(0xc0392b, { opacity: 0.5 }), 0, y * 17, 0)); }
    g.add(tube([[6, 4, 2], [3.2, 2, 1], [1.5, 0, 0.5]], 0.35, 0xe53935));
    return { g, size: 44, path: new T.CatmullRomCurve3([V(6, 4, 2), V(1.5, 0, 0.5), V(0, -10, 0), V(0, -17, 0), V(0, 10, 0), V(0, 17, 0)]), labels: [lab([3, 6, 0], ['骨密质(很硬,像钢筋混凝土)', '緻密骨', 'Compact bone']), lab([0, -6, 0], ['黄骨髓(储存脂肪)', '黄色骨髄', 'Yellow marrow']), lab([0, 17, 0], ['骨松质 + 红骨髓(造血)', '海綿骨 + 赤色骨髄(血をつくる)', 'Spongy bone + red marrow (makes blood)']),
      lab([0, 22, 0], ['关节软骨(光滑的垫子)', '関節軟骨', 'Cartilage']), lab([6, 4, 2], ['营养血管', '栄養血管', 'Nutrient artery']), lab([-8, 0, 0], ['大腿骨(股骨)是人体最长最结实的骨头', '大腿骨は一番長い骨', 'The femur is the longest bone'])] };
  };
  D['bone:2'] = () => {
    const g = new T.Group(), r = rng(73);
    for (let k = 0; k < 6; k++) g.add(mesh(new T.CylinderGeometry(9 - k * 1.3, 9 - k * 1.3, 20, 40, 1, true, 0, Math.PI * 1.5), M([0xf1ead8, 0xe6dcc4][k % 2], { side: T.DoubleSide })));
    g.add(at(mesh(new T.CylinderGeometry(1.2, 1.2, 22, 16), M(0xe53935)), 0.8, 0, 0), at(mesh(new T.CylinderGeometry(1, 1, 22, 16), M(0x3a5fcd)), -0.8, 0, 0));
    for (let k = 0; k < 24; k++) { const a = r() * Math.PI * 1.5, rr = 3 + r() * 5; g.add(sph(0.6, M(0x8e7cc3), Math.cos(a) * rr, (r() - 0.5) * 18, Math.sin(a) * rr, null, 1.4, 0.7, 0.7)); }
    const cells = new T.Group(); for (let k = 0; k < 16; k++) { const m = k % 4 ? MOL.rbc() : sph(1.2, 0xf3f3f3, 0, 0, 0); if (k % 4) m.scale.setScalar(0.35); m.position.set(14 + (r() - 0.5) * 6, (r() - 0.5) * 16, (r() - 0.5) * 6); cells.add(m); } g.add(cells);
    return { g, size: 36, anim: (t, dt) => cells.children.forEach((m, k) => { m.position.y += dt * 1.5; if (m.position.y > 9) m.position.y = -9; m.rotation.x += dt; }), labels: [lab([0, 11, 0], ['哈弗斯管(骨单位中间的血管通道)', 'ハバース管', 'Haversian canal']), lab([6, 8, 0], ['骨板(一圈一圈,像树的年轮)', '骨層板(年輪のよう)', 'Lamellae (like tree rings)']),
      lab([4, -6, 3], ['骨细胞(住在小洞里)', '骨細胞', 'Osteocytes']), lab([14, 10, 0], ['红骨髓每秒造出约 200 万个红细胞', '赤色骨髄は毎秒約200万個の赤血球をつくる', 'Red marrow makes ~2 million RBCs per second'])] };
  };
  D['bone:3'] = () => {
    const g = new T.Group();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const x = i * 4 - 6, y = j * 4 - 4, z = k * 4 - 4; g.add(sph(0.9, 0x4caf50, x, y, z)); if ((i + j + k) % 2 === 0) { const p = new T.Group(); p.add(sph(0.6, 0xf39c12, 0, 0, 0)); for (const d of [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]) p.add(sph(0.45, 0xe53935, d[0] * 0.8, d[1] * 0.8, d[2] * 0.8)); p.position.set(x + 2, y + 2, z + 2); g.add(p); } }
    return { g, size: 30, anim: t => { g.rotation.y = t * 0.2; }, labels: [lab([-6, 7, 0], ['钙 Ca²⁺(绿)', 'カルシウム', 'Calcium Ca²⁺']), lab([6, 7, 0], ['磷酸根 PO₄³⁻', 'リン酸', 'Phosphate']), lab([0, -9, 0], ['羟基磷灰石:骨头和牙齿的"砖块"', 'ヒドロキシアパタイト', 'Hydroxyapatite: bricks of bone']),
      lab([0, 11, 0], ['牛奶、豆腐、小鱼里有很多钙;晒太阳产生的维生素 D 帮助吸收', '牛乳・豆腐・小魚+日光のビタミンD', 'Milk, tofu, small fish + sunshine (vit. D)'])] };
  };

  /* ---------- 皮肤 ---------- */
  D['skin:1'] = () => {
    const g = new T.Group(), r = rng(81);
    g.add(at(mesh(new T.BoxGeometry(30, 1.5, 20), M(0xf2c9a8)), 0, 9.25, 0), at(mesh(new T.BoxGeometry(30, 8, 20), M(0xf4b6b6)), 0, 4.5, 0), at(mesh(new T.BoxGeometry(30, 8, 20), M(0xffe9a8, { opacity: 0.6 })), 0, -3.5, 0));
    for (let k = 0; k < 14; k++) g.add(sph(1.6, 0xffe08a, (r() - 0.5) * 26, -3.5 + (r() - 0.5) * 5, (r() - 0.5) * 16));
    for (let k = 0; k < 3; k++) { const x = k * 9 - 9; g.add(rod(V(x, 2, 0), V(x + 1, 9, 0), 0.9, M(0xd5a6bd, { opacity: 0.8 })), rod(V(x + 1, 3, 0), V(x + 3, 20, 0), 0.2, 0x3b2a1a), sph(0.6, 0xfff2cc, x + 1.5, 4, 1)); }
    const sw = []; for (let k = 0; k < 20; k++) sw.push([5 + Math.cos(k) * 1.2, -1 + Math.sin(k * 1.3) * 0.8, 4 + Math.sin(k) * 1.2]); sw.push([5, 4, 4], [5.5, 10.2, 4]); g.add(tube(sw, 0.3, 0x6fa8dc));
    g.add(tube([[-15, 2, 6], [-5, 6, 6], [5, 2, 6], [15, 5, 6]], 0.4, 0xe53935), tube([[-15, 1, -6], [-5, 5, -6], [5, 1, -6], [15, 4, -6]], 0.4, 0x3a5fcd), tube([[-15, 0, -2], [-8, 7.5, -2]], 0.2, 0xf7d046));
    return { g, size: 36, labels: [lab([-12, 10.5, 8], ['表皮(最外层,约 0.1 毫米)', '表皮', 'Epidermis']), lab([-12, 5, 8], ['真皮(有血管、神经、汗腺)', '真皮', 'Dermis']), lab([-12, -4, 8], ['皮下脂肪(保暖、缓冲)', '皮下脂肪', 'Subcutaneous fat']),
      lab([0, 16, 0], ['毛发和毛囊', '毛と毛包', 'Hair & follicle']), lab([5, -1, 4], ['汗腺(出汗降温)', '汗腺(体温調節)', 'Sweat gland (cooling)']), lab([-8, 7.5, -2], ['神经末梢(感觉冷热痛)', '神経終末', 'Nerve endings (feel)']), lab([10, 12, 0], ['皮肤是人体最大的器官', '皮膚は最大の臓器', 'Skin is the largest organ'])] };
  };
  D['skin:2'] = () => {
    const g = new T.Group(), r = rng(83);
    for (let l = 0; l < 6; l++) for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const flat = l / 5; const m = sph(1, M(new T.Color().setHSL(0.07, 0.5 - flat * 0.3, 0.75 + flat * 0.1).getHex()), i * 3 - 12 + (l % 2) * 1.5, l * 2.5 - 6, k * 3 - 4.5, null, 1.3 + flat, 1.2 - flat * 0.9, 1.3 + flat); g.add(m); }
    const mel = sph(1.2, 0x5b3a29, 0, -7, 0); g.add(mel); for (let k = 0; k < 5; k++) g.add(rod(V(0, -7, 0), V((k - 2) * 3, -3, (k % 2) * 2), 0.2, 0x5b3a29));
    const flakes = []; for (let k = 0; k < 6; k++) { const m = sph(1, M(0xe6d5c3), (r() - 0.5) * 20, 8, (r() - 0.5) * 8, null, 2, 0.15, 2); g.add(m); flakes.push(m); }
    return { g, size: 32, anim: (t, dt) => flakes.forEach((m, k) => { m.position.y = 8 + ((t * 0.5 + k) % 6); m.rotation.z = t + k; }), labels: [lab([-12, -6, 6], ['基底层:新细胞在这里诞生', '基底層:新しい細胞', 'Basal layer: new cells born']), lab([0, -7, 3], ['黑色素细胞(防紫外线)', 'メラニン細胞', 'Melanocyte (UV shield)']),
      lab([12, 6, 6], ['越往上越扁,最后变成死皮掉落', '上に行くほど平たく、垢になる', 'Cells flatten and flake off']), lab([0, 13, 0], ['表皮大约 4 周换一次新', '約4週間で生まれ変わる', 'Renews about every 4 weeks'])] };
  };
  D['skin:3'] = () => {
    const g = new T.Group(); for (let h = 0; h < 2; h++) { const pts = []; for (let k = 0; k < 60; k++) { const a = k * 0.6; pts.push(sph(0.55, [0xf6b26b, 0x93c47d][h], Math.cos(a) * 1.8 + h * 4 - 2, k * 0.35 - 10, Math.sin(a) * 1.8)); } pts.forEach(p => g.add(p)); }
    const w = MOL.water(); w.scale.setScalar(1.5); w.position.set(8, 4, 0); g.add(w); const na = sph(0.9, 0x8e7cc3, 9, -2, 0), cl = sph(1.1, 0x26a69a, 11, -2, 0); g.add(na, cl);
    return { g, size: 30, anim: t => { g.children[0].parent.rotation.y = t * 0.2; }, labels: [lab([0, 12, 0], ['角蛋白(螺旋状):做成皮肤、头发、指甲', 'ケラチン(らせん)', 'Keratin helix: skin, hair, nails']), lab([8, 7, 0], ['汗 = 水 + 一点点盐', '汗=水+少しの塩', 'Sweat = water + a little salt']),
      lab([10, -5, 0], ['Na⁺ Cl⁻', 'Na⁺ Cl⁻', 'Na⁺ Cl⁻'])] };
  };

  /* ---------- 肌肉 ---------- */
  D['muscle:1'] = () => {
    const g = new T.Group();
    const outer = mesh(new T.CylinderGeometry(9, 7, 30, 40, 1, true, 0, Math.PI * 1.5), M(0xd9a8a0, { side: T.DoubleSide, opacity: 0.6 })); g.add(outer);
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 1.4, rr = k === 0 ? 0 : 4.5; const f = at(mesh(new T.CylinderGeometry(2.4, 2, 29, 20), M(0xc0504d)), Math.cos(a) * rr, 0, Math.sin(a) * rr); g.add(f); }
    g.add(rod(V(0, 15, 0), V(0, 26, 0), 2, 0xf3f3f3, null, 1.4), rod(V(0, -15, 0), V(0, -26, 0), 2, 0xf3f3f3, null, 1.4));
    return { g, size: 44, labels: [lab([10, 6, 0], ['肌外膜', '筋外膜', 'Epimysium']), lab([4.5, 2, 3], ['肌束(一捆一捆)', '筋束', 'Fascicles (bundles)']), lab([0, 22, 0], ['肌腱(连接骨头)', '腱(骨につながる)', 'Tendon (to bone)']), lab([-10, -8, 0], ['人体有 600 多块肌肉', '筋肉は600以上', '600+ muscles in the body'])] };
  };
  D['muscle:2'] = () => {
    const g = new T.Group(), r = rng(91);
    for (let k = 0; k < 5; k++) { const z = (k - 2) * 3.2; for (let s = 0; s < 22; s++) { const band = mesh(new T.CylinderGeometry(1.4, 1.4, 1, 14), M(s % 2 ? 0xa83232 : 0xf2a7a0)); band.rotation.z = Math.PI / 2; band.position.set(s * 1 - 11, 0, z); g.add(band); } }
    for (let k = 0; k < 12; k++) g.add(sph(1, M(0x93c47d), (r() - 0.5) * 20, (r() - 0.5) * 2 + 2.2, (r() - 0.5) * 14, null, 1.6, 0.6, 0.6));
    return { g, size: 30, labels: [lab([-8, 2.5, -6.4], ['肌原纤维(深浅条纹 = 肌节)', '筋原線維(しま模様)', 'Myofibrils (striped sarcomeres)']), lab([0, 4.5, 0], ['线粒体(把葡萄糖和氧变成 ATP)', 'ミトコンドリア(ATPをつくる)', 'Mitochondria make ATP']), lab([0, -4, 6], ['一根肌纤维就是一个很长的细胞', '筋線維は長い細胞', 'A muscle fibre is one long cell'])] };
  };
  D['muscle:3'] = () => {
    const g = new T.Group(), heads = [];
    for (const y of [-3, 3]) { const act = new T.Group(); for (let k = 0; k < 30; k++) act.add(sph(0.6, 0x6fa8dc, k * 0.9 - 13, y + Math.sin(k * 0.8) * 0.3, Math.cos(k * 0.8) * 0.3)); g.add(act); }
    g.add(rod(V(-8, 0, 0), V(8, 0, 0), 0.8, 0xe69138));
    for (let k = 0; k < 8; k++) { const h = new T.Group(); h.add(rod(V(0, 0, 0), V(0.8, 1.8, 0), 0.25, 0xf6b26b), sph(0.6, 0xf6b26b, 0.8, 2, 0)); h.position.set(k * 2 - 7, 0, 0); if (k % 2) h.rotation.z = Math.PI; g.add(h); heads.push(h); }
    const atp = MOL.atp(); atp.scale.setScalar(0.5); atp.position.set(0, 7, 0); g.add(atp);
    return { g, size: 30, anim: t => { heads.forEach((h, k) => { h.rotation.y = Math.sin(t * 4 + k) * 0.5; }); g.children[0].position.x = Math.sin(t * 2) * 0.8; g.children[1].position.x = -Math.sin(t * 2) * 0.8; atp.rotation.y = t; }, labels: [lab([-12, 4.5, 0], ['肌动蛋白(细丝)', 'アクチン', 'Actin']), lab([0, -1.5, 0], ['肌球蛋白(粗丝,有"小手")', 'ミオシン', 'Myosin']), lab([0, 9, 0], ['ATP 给能量,小手拉动细丝 → 肌肉收缩', 'ATPで引っぱる → 筋肉が縮む', 'ATP powers the pull → contraction'])] };
  };
  D['colon:1'] = D['intestine:1']; D['colon:2'] = D['intestine:2']; D['colon:3'] = D['kidney:3'];
  D['bladder:1'] = D['kidney:1']; D['bladder:2'] = D['kidney:2']; D['bladder:3'] = D['kidney:3'];
  D['pancreas:1'] = D['stomach:1']; D['pancreas:2'] = D['intestine:2']; D['pancreas:3'] = D['intestine:3'];

  function detail(part, level) { const f = D[part + ':' + level]; return f ? f() : null; }
  return { body: bodyModel, detail, traveler, MOL, P, varTube, tube, rod, sph, molecule, has: (p, l) => !!D[p + ':' + l] };
})();
