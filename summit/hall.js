/**
 * summit/hall.js — 3D 会场:舞台、大屏幕、观众席、主持人 / 演讲者 / 圆桌嘉宾,以及机位
 * 坐标:米;x 向右(从观众席看),y 向上,z 向观众席;舞台前沿 z = 0,舞台面高 SY。人物都是示意形象,不是任何人的肖像。
 * 依赖:lib/three.min.js、../shenzhou/human.js(HUMAN 头和手)、slides.js(两侧竖屏)。
 * 提供(全局):HALL = {
 *   init(画布, { audience 人数, title }) → Promise,  resize(w, h, 像素比),
 *   scr { g, tex } 大屏幕画布(1600×900),  wings [{ g, tex }],
 *   actor(id, 外观) → 人物(见 Actor),  chairs(n) 摆 n 把圆桌椅,  seatAt(i, n) 第 i 把椅子的位置和朝向,
 *   clap 0~1 观众鼓掌,  shot(机位名, 上下文) → { pos, look, fov },  render(机位, 时间, dt),  project(点) → 屏幕坐标 }
 */
const HALL = (() => {
  const T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, UP = V(0, 1, 0);
  const SY = 0.9, SCR = { w: 11.2, h: 6.3, y: 5.35, z: -6.7 }, POD = { x: 4.3, z: -1.9 }, HOST = { x: -4.4, z: -1.5 }, ROW0 = 3.4, ROWD = 1.02;
  const rng = s0 => { let s = s0; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  let R, scene, cam, W = 1, H = 1, S = {}, crowd = null, chairG = null, tableG = null; const actors = {}, api = {};
  const std = (color, rough, o) => new T3.MeshStandardMaterial(Object.assign({ color, roughness: rough == null ? 0.7 : rough, metalness: 0 }, o || {})), basic = (color, o) => new T3.MeshBasicMaterial(Object.assign({ color, toneMapped: false }, o || {}));
  const box = (w, h, d, m, x, y, z, p) => { const q = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); q.position.set(x || 0, y || 0, z || 0); (p || scene).add(q); return q; };
  function canvasTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), tex: t }; }

  /* ==================== 会场 ==================== */
  function build(opt) {
    const wall = std(0x16233f, 0.9), dark = std(0x0b1326, 0.95), rib = std(0x223358, 0.8), glow = basic(0x4fd8ff), warm = basic(0xffd9a0), metal = std(0x2a3140, 0.45, { metalness: 0.6 });
    // 地面、墙、天花板
    const fl = new T3.Mesh(new T3.PlaneGeometry(30, 34), std(0x1b2745, 0.95)); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 9); fl.receiveShadow = true; scene.add(fl);
    box(30, 10, 0.3, dark, 0, 5, -8.2); box(30, 10, 0.3, wall, 0, 5, 24); for (const s of [-1, 1]) { box(0.3, 10, 34, wall, s * 13.6, 5, 8); }
    const ribs = new T3.InstancedMesh(new T3.BoxGeometry(0.16, 8.4, 0.34), rib, 60), m = new T3.Matrix4(); for (let i = 0; i < 60; i++) { const s = i < 30 ? -1 : 1; m.makeTranslation(s * 13.35, 4.5, -7 + (i % 30) * 1.04); ribs.setMatrixAt(i, m); } scene.add(ribs);
    box(30, 0.3, 34, dark, 0, 10, 8); for (let i = 0; i < 5; i++) { box(17 - i * 0.6, 0.05, 0.16, i % 2 ? warm : glow, 0, 9.78, 2.5 + i * 4); } for (const s of [-1, 1]) for (const y of [0.35, 8.9]) box(0.06, 0.06, 30, glow, s * 13.2, y, 8.4);
    // 舞台:深色亮面地板,下面放一块倒过来的屏幕当倒影
    const st = box(21, SY, 7.6, std(0x0a1122, 0.35), 0, SY / 2 - 0.01, -3.8); st.receiveShadow = true; box(21.05, 0.05, 0.05, glow, 0, SY - 0.03, 0.02); box(21.05, 0.04, 0.05, glow, 0, 0.1, 0.02);
    const top = new T3.Mesh(new T3.PlaneGeometry(21, 7.6), std(0x101a33, 0.22, { transparent: true, opacity: 0.8, metalness: 0.1 })); top.rotation.x = -Math.PI / 2; top.position.set(0, SY + 0.004, -3.8); top.receiveShadow = true; top.renderOrder = 3; scene.add(top);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(1.5, 0.18, 0.32, std(0x141d36, 0.6), s * 9.1, 0.81 - i * 0.2 - 0.09, 0.16 + i * 0.32);
    // 大屏幕、两侧竖屏
    S.scr = canvasTex(1600, 900); const sm1 = basic(0xffffff, { map: S.scr.tex }), q = new T3.Mesh(new T3.PlaneGeometry(SCR.w, SCR.h), sm1); q.position.set(0, SCR.y, SCR.z); scene.add(q); box(SCR.w + 0.24, SCR.h + 0.24, 0.16, metal, 0, SCR.y, SCR.z - 0.1);
    const rf = new T3.Mesh(new T3.PlaneGeometry(SCR.w, SCR.h), basic(0x5a6a88, { map: S.scr.tex, side: T3.DoubleSide })); rf.scale.y = -1; rf.position.set(0, 2 * SY - SCR.y, SCR.z); const cut = new T3.Mesh(new T3.PlaneGeometry(21, 7.6), basic(0x070c1a)); cut.rotation.x = -Math.PI / 2; cut.position.set(0, SY + 0.001, -3.8); scene.add(cut); S.refl = rf;
    S.wings = [-1, 1].map(s => { const w = canvasTex(512, 960), p = new T3.Mesh(new T3.PlaneGeometry(3.36, 6.3), basic(0xffffff, { map: w.tex })), g = new T3.Group(); g.position.set(s * 7.75, SCR.y, SCR.z + 0.62); g.rotation.y = -s * 0.36; g.add(p); box(3.5, 6.44, 0.12, metal, 0, 0, -0.08, g); scene.add(g); return w; });
    // 舞台前沿的会议名
    { const b = canvasTex(1600, 90), c = b.g; c.fillStyle = '#071736'; c.fillRect(0, 0, 1600, 90); c.fillStyle = '#e8f6ff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 50px ${SLIDES.F}`; c.fillText(opt.title || '', 800, 48); const p = new T3.Mesh(new T3.PlaneGeometry(12, 0.675), basic(0xffffff, { map: b.tex })); p.position.set(0, 0.47, 0.03); scene.add(p); }
    // 讲台 + 话筒
    { const g = new T3.Group(); g.position.set(POD.x, SY, POD.z); scene.add(g); S.pod = g; const body = new T3.Mesh(new T3.CylinderGeometry(0.36, 0.27, 1.06, 4, 1), std(0x1c2c55, 0.35, { flatShading: true })); body.rotation.y = Math.PI / 4; body.scale.set(1.15, 1, 0.72); body.position.y = 0.53; body.castShadow = true; g.add(body); const t = box(0.82, 0.045, 0.5, std(0x27376a, 0.4), 0, 1.09, 0, g); t.rotation.x = -0.16; box(0.5, 0.03, 0.02, glow, 0, 0.78, 0.2, g);
      const mic = new T3.Mesh(new T3.TorusGeometry(0.24, 0.007, 6, 16, 1.3), metal); mic.position.set(-0.02, 1.13, -0.03); mic.rotation.set(0, Math.PI / 2, 0.25); g.add(mic); const h = new T3.Mesh(new T3.SphereGeometry(0.02, 10, 8), std(0x111111, 0.8)); h.position.set(0, 1.35, -0.1); g.add(h); box(0.3, 0.012, 0.2, std(0xf5f5f0, 0.8), 0.12, 1.12, -0.02, g).rotation.x = -0.16; }
    // 灯架
    for (const z of [1.2, -4.6]) { box(20, 0.09, 0.09, metal, 0, 8.7, z); box(20, 0.09, 0.09, metal, 0, 9.05, z); for (let i = 0; i < 9; i++) { const l = new T3.Mesh(new T3.CylinderGeometry(0.1, 0.16, 0.34, 12), metal); l.position.set(-8.8 + i * 2.2, 8.45, z); l.rotation.x = z > 0 ? 0.5 : -0.2; scene.add(l); const e = new T3.Mesh(new T3.CircleGeometry(0.13, 14), basic(0xfff2d8)); e.position.set(-8.8 + i * 2.2, 8.29, z - (z > 0 ? 0.08 : -0.04)); e.rotation.x = Math.PI / 2 + (z > 0 ? 0.5 : -0.2); scene.add(e); } }
    // 摄像机位(过道里)
    { const g = new T3.Group(); g.position.set(0, 0, 11.4); scene.add(g); for (let i = 0; i < 3; i++) { const l = new T3.Mesh(new T3.CylinderGeometry(0.02, 0.02, 1.5, 6), metal), a = i * 2.094; l.position.set(Math.sin(a) * 0.24, 0.72, Math.cos(a) * 0.24); l.rotation.set(-Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32); g.add(l); } box(0.22, 0.24, 0.46, std(0x181b22, 0.5), 0, 1.55, 0, g); const le = new T3.Mesh(new T3.CylinderGeometry(0.08, 0.09, 0.26, 14), std(0x0c0d10, 0.3)); le.rotation.x = Math.PI / 2; le.position.set(0, 1.55, -0.34); g.add(le); box(0.03, 0.03, 0.02, basic(0xff3b30), 0.08, 1.7, -0.22, g); S.tripod = g; }
    // 灯光(decay 0:亮度不随距离变,好调)
    scene.add(new T3.HemisphereLight(0xbcd2ff, 0x36406a, 1.7)); const sp = (x, y, z, tx, i, c, sh) => { const l = new T3.SpotLight(c, i, 0, 0.62, 0.6, 0); l.position.set(x, y, z); l.target.position.set(tx, SY + 1, -2.4); scene.add(l, l.target); if (sh) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; l.shadow.camera.near = 4; l.shadow.camera.far = 22; } return l; };
    sp(-6, 8.6, 8, -0.5, 2.3, 0xfff0dc, true); sp(6.5, 8.6, 8, 1, 1.9, 0xeaf2ff); const b = new T3.DirectionalLight(0x6fb8ff, 0.7); b.position.set(0, 6, -8); scene.add(b); S.fill = new T3.PointLight(0x7fc4ff, 0.5, 26, 0); S.fill.position.set(0, 5, -4); scene.add(S.fill); const back = new T3.DirectionalLight(0xd6e2ff, 0.7); back.position.set(0, 8, 20); scene.add(back);
    audience(opt.audience || 200);
  }

  /* ==================== 观众席(实例化) ==================== */
  function audience(n) {
    const r = rng(77), seats = [], cols = [-11, -10.3, -9.6, -8.9, -8.2, -7.5, -6.8, -6.1, -4.4, -3.7, -3, -2.3, -1.6, 1.6, 2.3, 3, 3.7, 4.4, 6.1, 6.8, 7.5, 8.2, 8.9, 9.6, 10.3, 11]; for (let i = 0; i < 18; i++) for (const x of cols) seats.push([x, i * 0.13, ROW0 + i * ROWD, i]);
    const rows = Math.min(18, Math.ceil(n / cols.length / 0.86)), all = seats.filter(s => s[3] < rows), ppl = all.filter(s => !(Math.abs(s[0]) < 5 && s[3] === 0 && false) && r() < 0.88); S.rows = rows; S.cols = cols;
    // 阶梯地面
    for (let i = 1; i < rows + 3; i++) { const b = box(27, 0.13, 40 - i * ROWD, std(i % 2 ? 0x1b2745 : 0x1d2a4b, 0.95), 0, i * 0.13 - 0.066, ROW0 + i * ROWD - 0.55 + (40 - i * ROWD) / 2); b.receiveShadow = false; }
    const tm = (x, y, z, rx, sx, sy, sz) => new T3.Matrix4().compose(V(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx || 0, 0, 0)), V(sx || 1, sy || 1, sz || 1)), bx = new T3.BoxGeometry(1, 1, 1), sph = new T3.SphereGeometry(1, 10, 8), inst = (g, m, k) => { const q = new T3.InstancedMesh(g, m, k); q.frustumCulled = false; scene.add(q); return q; };
    const seat = inst(HUMAN.merge([{ g: bx, m: tm(0, 0.42, 0, 0, 0.52, 0.12, 0.5) }, { g: bx, m: tm(0, 0.76, 0.27, 0.16, 0.54, 0.7, 0.09) }, { g: bx, m: tm(-0.29, 0.56, 0.03, 0, 0.06, 0.06, 0.42) }, { g: bx, m: tm(0.29, 0.56, 0.03, 0, 0.06, 0.06, 0.42) }, { g: bx, m: tm(0, 0.2, 0.1, 0, 0.1, 0.4, 0.2) }]), std(0x2b3f78, 0.85), all.length);
    // 坐着的人:朝 −z(舞台)
    const M = new T3.Matrix4(), at = s => tm(s[0], s[1], s[2]); all.forEach((s, i) => seat.setMatrixAt(i, at(s))); const chest = new T3.LatheGeometry([[0.13, -0.3], [0.17, -0.24], [0.165, -0.05], [0.2, 0.14], [0.2, 0.22], [0.13, 0.29], [0.055, 0.32], [0.05, 0.38]].map(p => new T3.Vector2(p[0], p[1])), 14);
    const torso = inst(HUMAN.merge([{ g: chest, m: tm(0, 0.8, 0.08, -0.06, 1.05, 1, 0.72) }]), std(0xffffff, 0.85), ppl.length), legs = inst(HUMAN.merge([-1, 1].flatMap(k => [{ g: new T3.CylinderGeometry(0.065, 0.085, 0.46, 8), m: tm(k * 0.1, 0.55, -0.2, Math.PI / 2) }, { g: new T3.CylinderGeometry(0.05, 0.065, 0.46, 8), m: tm(k * 0.1, 0.29, -0.42) }, { g: bx, m: tm(k * 0.1, 0.05, -0.48, 0, 0.09, 0.08, 0.24) }])), std(0xffffff, 0.9), ppl.length);
    const seg = (a, b, r0) => { const d = b.clone().sub(a), L = d.length(); return { g: new T3.CylinderGeometry(r0 * 0.85, r0, L, 7), m: new T3.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new T3.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1)) }; };
    const arms = pose => HUMAN.merge([-1, 1].flatMap(k => { const a = V(k * 0.22, 1.0, 0.08), e = pose ? V(k * 0.27, 0.78, -0.1) : V(k * 0.27, 0.74, 0.02), h = pose ? V(k * 0.035, 0.98, -0.3) : V(k * 0.09, 0.64, -0.2); return [seg(a, e, 0.052), seg(e, h, 0.042), { g: sph, m: tm(h.x, h.y, h.z, 0, 0.035, 0.05, 0.04) }]; })), rest = inst(arms(0), std(0xffffff, 0.85), ppl.length), clapM = inst(arms(1), rest.material, ppl.length); clapM.visible = false;
    const head = inst(HUMAN.headLow(), std(0xffffff, 0.7, { vertexColors: true }), ppl.length), hair = inst(new T3.SphereGeometry(1, 14, 8, 0, 6.2832, 0, 1.9), std(0xffffff, 0.95), ppl.length), back = inst(sph, hair.material, ppl.length), phone = inst(bx, basic(0x9fd0ff), ppl.length);
    const C = c => new T3.Color(c), pk = a => a[Math.floor(r() * a.length)], skins = [0xf0c8a4, 0xe7b98f, 0xe9c19c, 0xd9a47c, 0xf2d0b0], hairs = [0x15110f, 0x1f1713, 0x2b1d15, 0x4a3322, 0x8b8b88], tops = [0x2c3e66, 0x20262f, 0x6b7280, 0xe8e6df, 0x7a2f36, 0x3f6b57, 0x8a6d4a, 0x4a5f8f, 0xb7c3d6, 0x5b4a78], pants = [0x1c2230, 0x2b3550, 0x3b3a3c, 0x54504a];
    const P = ppl.map((s, i) => { const skin = C(pk(skins)), hc = C(pk(hairs)), top = C(pk(tops)); torso.setMatrixAt(i, at(s)); legs.setMatrixAt(i, at(s)); rest.setMatrixAt(i, at(s)); torso.setColorAt(i, top); legs.setColorAt(i, C(pk(pants))); rest.setColorAt(i, top); clapM.setColorAt(i, top); head.setColorAt(i, skin); hair.setColorAt(i, hc); back.setColorAt(i, hc); return { s, ph: r() * 6.28, sp: 0.5 + r(), long: r() < 0.4, yaw: (-s[0] * 0.028) + (r() - 0.5) * 0.25, phone: r() < 0.12, h: 0.96 + r() * 0.08 }; });
    const E = new T3.Euler(0, 0, 0, 'YXZ'), Q = new T3.Quaternion(), Qb = new T3.Quaternion(), pp = V(0, 0, 0), sc = V(1, 1, 1), Z = new T3.Matrix4().makeScale(0, 0, 0);
    function update(t, clap) {
      clapM.visible = clap > 0.05; rest.visible = !clapM.visible;
      P.forEach((p, i) => { const s = p.s, x = s[0], y = s[1] + 1.215 * p.h, z = s[2] + 0.07, yw = Math.PI + p.yaw + Math.sin(t * 0.23 * p.sp + p.ph) * 0.12, nod = Math.sin(t * 0.7 * p.sp + p.ph) * 0.035 + (p.phone && !clap ? 0.42 : 0); E.set(nod, yw, 0); Q.setFromEuler(E); pp.set(x, y + 0.12, z); head.setMatrixAt(i, M.compose(pp, Q, sc.set(0.0765, 0.116, 0.095)));
        E.set(nod - 0.62, yw, 0, 'YXZ'); Qb.setFromEuler(E); pp.set(x - Math.sin(yw) * 0.012, y + 0.138, z - Math.cos(yw) * 0.012); hair.setMatrixAt(i, M.compose(pp, Qb, sc.set(0.0855, 0.118, 0.101))); if (p.long) { pp.set(x + Math.sin(yw) * -0.045, y + 0.03, z - Math.cos(yw) * 0.045); back.setMatrixAt(i, M.compose(pp, Q, sc.set(0.078, 0.15, 0.06))); } else back.setMatrixAt(i, Z);
        if (clapM.visible) { const b = Math.sin(t * (17 + p.sp * 5) + p.ph) * 0.03 * clap; clapM.setMatrixAt(i, M.makeTranslation(x, s[1] + b, z - 0.07 + b)); } if (p.phone && !clap) { pp.set(x, s[1] + 0.79, z - 0.3); E.set(-0.9, 0, 0); Q.setFromEuler(E); phone.setMatrixAt(i, M.compose(pp, Q, sc.set(0.07, 0.14, 0.008))); } else phone.setMatrixAt(i, Z); });
      [head, hair, back, phone, clapM].forEach(q => { q.instanceMatrix.needsUpdate = true; });
    }
    crowd = { update, n: P.length }; update(0, 0);
  }

  /* ==================== 人物 ==================== */
  const FACE = {};
  /** 西装(或外套)的贴图:正面中间是衬衫、领带、翻领、胸牌 */
  function suitTex(o) {
    const { c, g, tex } = canvasTex(512, 512), hex = v => '#' + new T3.Color(v).getHexString(), S0 = new T3.Color(o.suit), dk = '#' + S0.clone().multiplyScalar(0.72).getHexString(), lt = '#' + S0.clone().lerp(new T3.Color(0xffffff), 0.12).getHexString(); g.fillStyle = hex(o.suit); g.fillRect(0, 0, 512, 512); const X = 256;
    if (o.top === 'tee') { g.fillStyle = hex(o.shirt); g.fillRect(X - 62, 0, 124, 512); g.strokeStyle = dk; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X + s * 62, 0); g.lineTo(X + s * 58, 512); g.stroke(); } }
    else { g.fillStyle = hex(o.shirt); g.beginPath(); g.moveTo(X - 46, 0); g.lineTo(X, 300); g.lineTo(X + 46, 0); g.fill(); if (o.tie) { g.fillStyle = hex(o.tie); g.beginPath(); g.moveTo(X - 9, 60); g.lineTo(X + 9, 60); g.lineTo(X + 14, 250); g.lineTo(X, 284); g.lineTo(X - 14, 250); g.fill(); } for (const s of [-1, 1]) { g.fillStyle = lt; g.beginPath(); g.moveTo(X + s * 46, 0); g.lineTo(X + s * 84, 120); g.lineTo(X + s * 58, 138); g.lineTo(X + s * 66, 156); g.lineTo(X, 304); g.fill(); g.strokeStyle = dk; g.lineWidth = 2.5; g.stroke(); } g.strokeStyle = dk; g.lineWidth = 3; g.beginPath(); g.moveTo(X, 304); g.lineTo(X + 4, 512); g.stroke(); g.fillStyle = dk; for (const y of [326, 388]) { g.beginPath(); g.arc(X - 9, y, 6, 0, 7); g.fill(); } g.fillRect(X + 60, 200, 34, 6); for (const s of [-1, 1]) g.fillRect(X + s * 78 - 24, 408, 48, 7); }
    if (o.badge !== false) { g.strokeStyle = '#2f7de0'; g.lineWidth = 6; g.beginPath(); g.moveTo(X - 42, 20); g.lineTo(X, 330); g.lineTo(X + 42, 20); g.stroke(); g.fillStyle = '#f7fbff'; g.fillRect(X - 25, 322, 50, 62); g.fillStyle = '#2f7de0'; g.fillRect(X - 25, 322, 50, 16); g.fillStyle = '#445'; g.fillRect(X - 16, 350, 32, 5); g.fillRect(X - 12, 362, 24, 4); }
    tex.needsUpdate = true; return tex;
  }
  let torsoG = null; function torso() {
    if (torsoG) return torsoG; const L = [[-0.17, 0.176, 0.122], [-0.06, 0.170, 0.118], [0.08, 0.156, 0.108], [0.2, 0.168, 0.116], [0.32, 0.188, 0.124], [0.4, 0.194, 0.12], [0.45, 0.176, 0.108], [0.49, 0.125, 0.092], [0.52, 0.074, 0.074], [0.545, 0.062, 0.064]], NU = 40, P = [], U = [], I = [], y0 = L[0][0], y1 = L[L.length - 1][0];
    L.forEach(([y, a, b], j) => { for (let i = 0; i <= NU; i++) { const u = i / NU, t = (u - 0.5) * Math.PI * 2, f = v => Math.sign(v) * Math.pow(Math.abs(v), 0.88); P.push(a * f(Math.sin(t)), y, b * f(Math.cos(t))); U.push(u, (y - y0) / (y1 - y0)); } }); for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return torsoG = g;
  }
  // 手势:手腕位置 [右x, y, z, 左x, y, z](身体坐标,胯为原点;右手在 −x 侧,因为人面朝观众)、手形
  const G = {
    rest: [-0.25, -0.06, 0.06, 0.25, -0.06, 0.06, 'rest', 'rest'], lectern: [-0.22, 0.2, 0.33, 0.22, 0.2, 0.33, 'flat', 'flat'], open: [-0.33, 0.3, 0.3, 0.33, 0.3, 0.3, 'open', 'open'], right: [-0.3, 0.43, 0.3, 0.22, 0.2, 0.33, 'open', 'flat'], left: [-0.22, 0.2, 0.33, 0.3, 0.43, 0.3, 'flat', 'open'],
    point: [-0.52, 0.5, -0.02, 0.22, 0.18, 0.3, 'open', 'flat'], count: [-0.2, 0.46, 0.3, 0.2, 0.2, 0.33, 'ok', 'flat'], close: [-0.1, 0.27, 0.3, 0.1, 0.27, 0.3, 'cup', 'cup'], mic: [-0.075, 0.45, 0.185, 0.2, 0.12, 0.28, 'grip', 'flat'], micopen: [-0.075, 0.45, 0.185, 0.34, 0.3, 0.26, 'grip', 'open'], micrest: [-0.17, 0.16, 0.25, 0.2, 0.14, 0.26, 'grip', 'flat'], card: [-0.075, 0.45, 0.185, 0.14, 0.24, 0.26, 'grip', 'grip'], cardrest: [-0.16, 0.18, 0.26, 0.14, 0.2, 0.26, 'grip', 'grip'],
    sit: [-0.13, 0.05, 0.34, 0.13, 0.05, 0.34, 'flat', 'flat'], sitmic: [-0.08, 0.44, 0.19, 0.15, 0.06, 0.34, 'grip', 'flat'], sitopen: [-0.08, 0.44, 0.19, 0.33, 0.26, 0.3, 'grip', 'open'], clap: [-0.035, 0.34, 0.27, 0.035, 0.34, 0.27, 'flat', 'flat']
  };
  function actor(id, o) {
    if (actors[id]) return actors[id]; o = Object.assign({ suit: 0x26345a, shirt: 0xf4f6fa, pants: 0x1d2743, skin: 0xe9bd98, hair: 0x16110f }, o || {});
    const g = new T3.Group(), hip = new T3.Group(), skin = std(o.skin, 0.6), hairM = std(o.hair, 0.8), suit = std(0xffffff, 0.82, { map: suitTex(o) }), sleeve = std(o.suit, 0.82), pants = std(o.pants, 0.86), shoe = std(0x15130f, 0.35); g.add(hip); scene.add(g);
    const b = new T3.Mesh(torso(), suit); b.castShadow = true; hip.add(b); const col = new T3.Mesh(new T3.TorusGeometry(0.062, 0.014, 8, 24), std(o.top === 'tee' ? o.shirt : o.shirt, 0.8)); col.rotation.x = Math.PI / 2 - 0.22; col.position.set(0, 0.535, 0.004); hip.add(col);
    const face = HUMAN.face({ skin: o.skin, skinM: skin, hairM, lip: o.long ? 0xb5574f : 0xb07a68, long: !!o.long, nose: o.nose, jaw: o.jaw, cheek: o.cheek }), neck = new T3.Group(); neck.position.y = 0.488; neck.add(face.g); hip.add(neck);
    if (o.long === 'down') { const q = new T3.Mesh(new T3.SphereGeometry(1, 20, 14), hairM); q.scale.set(0.088, 0.15, 0.045); q.position.set(0, 0.12, -0.078); neck.add(q); }
    if (o.glasses) { const gm = std(0x15171c, 0.35), cc = new T3.Group(); cc.position.set(0, 0.197, 0.003); neck.add(cc); for (const s of [1, -1]) { const t = new T3.Mesh(new T3.TorusGeometry(0.0195, 0.0016, 8, 26), gm); t.scale.set(1.12, 0.88, 1); t.position.set(s * 0.0312, 0.008, 0.1035); t.rotation.y = s * 0.16; cc.add(t); const tm = new T3.Mesh(new T3.BoxGeometry(0.002, 0.003, 0.1), gm); tm.position.set(s * 0.066, 0.011, 0.048); tm.rotation.y = -s * 0.22; cc.add(tm); } const br = new T3.Mesh(new T3.BoxGeometry(0.018, 0.0022, 0.002), gm); br.position.set(0, 0.011, 0.109); cc.add(br); }
    const seg = (r0, r1, m) => { const q = new T3.Mesh(new T3.CylinderGeometry(r1, r0, 1, 14), m); q.castShadow = true; g.add(q); return q; }, ball = (r, m) => { const q = new T3.Mesh(new T3.SphereGeometry(r, 14, 10), m); g.add(q); return q; };
    const arm = [-1, 1].map(() => ({ u: seg(0.058, 0.047, sleeve), f: seg(0.046, 0.034, sleeve), s: ball(0.06, sleeve), e: ball(0.047, sleeve), c: seg(0.0345, 0.033, std(o.shirt, 0.8)), h: null, k: '' })), leg = [-1, 1].map(() => ({ u: seg(0.084, 0.06, pants), f: seg(0.058, 0.046, pants), s: ball(0.082, pants), e: ball(0.06, pants), h: (() => { const q = new T3.Mesh(new T3.SphereGeometry(1, 16, 10), shoe); q.scale.set(0.048, 0.042, 0.13); q.castShadow = true; g.add(q); return q; })() }));
    const mic = new T3.Group(); { const m = new T3.Mesh(new T3.CylinderGeometry(0.014, 0.011, 0.17, 12), std(0x17191f, 0.4)); m.position.y = 0.03; mic.add(m); const h = new T3.Mesh(new T3.SphereGeometry(0.024, 14, 10), std(0x55585e, 0.6, { metalness: 0.5 })); h.position.y = 0.13; mic.add(h); g.add(mic); mic.visible = false; } const card = new T3.Mesh(new T3.BoxGeometry(0.15, 0.1, 0.004), std(0xf4f7ff, 0.8)); g.add(card); card.visible = false;
    const st = { id, g, x: 0, y: SY, z: 0, yaw: 0, sit: 0, walk: 0, ph: 0, talk: 0, mouth: [0, 0], smile: 0.25, look: [0, 0], gest: 'rest', mic: 0, card: 0, blink: 0, sc: o.sc || 1, seed: [...id].reduce((s, c) => s + c.charCodeAt(0), 0) }, cur = G.rest.slice(0, 6), lk = [0, 0], tmp = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], Qh = new T3.Quaternion();
    const put = (q, a, c) => { const d = tmp[3].copy(c).sub(a), L = d.length() || 1e-4; q.position.copy(a).addScaledVector(d, 0.5); q.scale.set(1, L, 1); q.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / L)); };
    st.update = (t, dt) => {
      const k = 1 - Math.exp(-dt * 7), sit = st.sit, P = G[st.gest] || G.rest, sway = st.walk ? 0 : 1; for (let i = 0; i < 6; i++) cur[i] = mix(cur[i], P[i], k); lk[0] = mix(lk[0], st.look[0], k * 0.7); lk[1] = mix(lk[1], st.look[1], k * 0.7);
      g.position.set(st.x, st.y, st.z); g.rotation.y = st.yaw; g.scale.setScalar(st.sc); const br = Math.sin(t * 1.5 + st.seed) * 0.003, bob = st.walk * Math.abs(Math.sin(st.ph)) * 0.022, hy = mix(0.92, 0.5, sit) + bob; hip.position.set(Math.sin(t * 0.55 + st.seed) * 0.012 * sway * (1 - sit), hy + br, sit * -0.06); hip.rotation.set(mix(0, -0.07, sit) + st.talk * 0.03 + st.walk * 0.05, lk[0] * 0.22, 0);
      hip.updateMatrix(); const toG = v => v.applyMatrix4(hip.matrix); st.ph += dt * 5.4 * st.walk;
      const tb = (t + st.seed * 0.37) % 4.3, bl = tb < 0.14 ? Math.sin(tb / 0.14 * Math.PI) : 0; neck.rotation.set(lk[1] + (st.talk ? Math.sin(t * 2.3 + st.seed) * 0.035 : 0), lk[0] * 0.78 + Math.sin(t * 0.43 + st.seed) * 0.05, Math.sin(t * 0.8 + st.seed) * 0.015); face.set({ open: st.mouth[0], wide: st.mouth[1], smile: st.smile * (1 - st.mouth[0] * 0.5), brow: st.talk ? 0.35 + 0.35 * Math.sin(t * 1.7 + st.seed) : 0, blink: bl, look: [0, 0] });
      arm.forEach((a, i) => {
        const s = i ? 1 : -1, sw = st.walk * Math.sin(st.ph) * 0.16 * -s, sh = toG(tmp[0].set(s * 0.198, 0.425, 0)).clone(), w = tmp[1].set(cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2] + sw); if (st.gest === 'clap') w.x += s * (0.05 + 0.05 * Math.sin(t * 17 + st.seed)); else if (st.talk && P[6 + i] !== 'grip') { w.y += Math.sin(t * 3.1 + i * 1.3 + st.seed) * 0.018; w.x += Math.sin(t * 2.2 + i) * 0.012; } toG(w); const L1 = 0.275, L2 = 0.25, d = tmp[2].copy(w).sub(sh); let D = d.length(); if (D > L1 + L2 - 0.004) { w.copy(sh).addScaledVector(d, (L1 + L2 - 0.004) / D); D = L1 + L2 - 0.004; } d.normalize();
        const ca = cl((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), pole = tmp[4].set(s * 0.55, -1, -0.45); pole.addScaledVector(d, -pole.dot(d)).normalize(); const e = sh.clone().addScaledVector(d, L1 * ca).addScaledVector(pole, L1 * Math.sqrt(1 - ca * ca)); put(a.u, sh, e); put(a.f, e, w); a.s.position.copy(sh); a.e.position.copy(e); const fd = w.clone().sub(e).normalize(); put(a.c, w.clone().addScaledVector(fd, -0.012), w.clone().addScaledVector(fd, 0.012));
        const hp = P[6 + i]; if (a.k !== hp) { a.k = hp; if (a.h) g.remove(a.h); a.h = new T3.Mesh(HUMAN.hand(hp, i ? 'L' : 'R'), skin); a.h.castShadow = true; g.add(a.h); } a.h.position.copy(w); const y = fd, pn = V(-s * 0.7, hp === 'open' ? 0.75 : -0.5, 0.2); if (hp === 'flat' && st.gest !== 'clap') pn.set(0, -1, 0.1); if (st.gest === 'clap') pn.set(-s, 0, 0); if (hp === 'grip') pn.set(-s * 0.9, 0, -0.3); pn.addScaledVector(y, -pn.dot(y)).normalize(); a.h.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(y.clone().cross(pn), y, pn));
        if (!i) { mic.visible = !!st.mic; if (st.mic) { mic.position.copy(w).addScaledVector(y, 0.055).addScaledVector(pn, 0.03); const up = P === G.mic || P === G.micopen || P === G.sitmic || P === G.sitopen || P === G.card; mic.quaternion.setFromUnitVectors(UP, V(0.12, 1, up ? -0.42 : 0.5).normalize()); } } else { card.visible = !!st.card; if (st.card) { card.position.copy(w).addScaledVector(y, 0.09); card.rotation.set(-0.9, 0, 0); } }
      });
      leg.forEach((a, i) => { const s = i ? 1 : -1, q = st.walk ? Math.sin(st.ph + (i ? Math.PI : 0)) : 0, th = mix(q * 0.42 * st.walk, -1.5, sit), kn = mix(st.walk * Math.max(0, Math.sin(st.ph + (i ? Math.PI : 0) + 1.9)) * 0.75, 1.42 - (i ? 0.1 : 0), sit), h = V(s * 0.088, hy - 0.05, sit * -0.06), n = h.clone().add(V(s * 0.012 * (1 + sit * 3), -Math.cos(th) * 0.43, -Math.sin(th) * 0.43)), f = n.clone().add(V(0, -Math.cos(th + kn) * 0.4, -Math.sin(th + kn) * 0.4)); put(a.u, h, n); put(a.f, n, f); a.s.position.copy(h); a.e.position.copy(n); a.h.position.set(f.x, Math.max(0.045, f.y - 0.01), f.z + 0.055); });
    };
    st.head = () => { const v = V(0, 0.2, 0.05); neck.updateWorldMatrix(true, false); return v.applyMatrix4(neck.matrixWorld); }; st.show = v => { g.visible = v; }; st.show(false); return actors[id] = st;
  }

  /* ==================== 圆桌椅 ==================== */
  /** 第 i 把椅子(共 n 把):浅浅的弧形,都微微朝向中间 */
  function seatAt(i, n) { const k = n > 1 ? i / (n - 1) - 0.5 : 0, w = Math.min(9.6, (n - 1) * 1.55), x = k * w; return { x, z: -3.0 - Math.cos(k * 2.2) * 0.75 + 0.45, yaw: -k * 0.75 }; }
  let nCh = -1; function chairs(n) {
    if (n === nCh) return; nCh = n; if (chairG) scene.remove(chairG); chairG = null; S.pod.visible = !n; if (!n) return; chairG = new T3.Group(); scene.add(chairG); const m = std(0xe8edf6, 0.75), l = std(0x9aa6bd, 0.4, { metalness: 0.5 }), wood = std(0x9b7a55, 0.6);
    for (let i = 0; i < n; i++) { const p = seatAt(i, n), g = new T3.Group(); g.position.set(p.x, SY, p.z); g.rotation.y = p.yaw; chairG.add(g); const q = (w, h, d, x, y, z, rx) => { const b = box(w, h, d, m, x, y, z, g); b.castShadow = true; if (rx) b.rotation.x = rx; }; q(0.6, 0.15, 0.56, 0, 0.36, 0.02); q(0.62, 0.56, 0.12, 0, 0.64, -0.28, -0.16); q(0.09, 0.28, 0.5, -0.33, 0.5, -0.02); q(0.09, 0.28, 0.5, 0.33, 0.5, -0.02); const s = new T3.Mesh(new T3.CylinderGeometry(0.04, 0.24, 0.29, 16), l); s.position.y = 0.145; g.add(s);
      if (i < n - 1 && i % 2 === 0) { const a = seatAt(i, n), b = seatAt(i + 1, n), t = new T3.Mesh(new T3.CylinderGeometry(0.2, 0.2, 0.03, 20), wood); t.position.set((a.x + b.x) / 2, SY + 0.44, (a.z + b.z) / 2 + 0.34); chairG.add(t); const leg = new T3.Mesh(new T3.CylinderGeometry(0.02, 0.12, 0.44, 12), l); leg.position.set(t.position.x, SY + 0.22, t.position.z); chairG.add(leg); for (const s2 of [-1, 1]) { const w = new T3.Mesh(new T3.CylinderGeometry(0.028, 0.03, 0.2, 12), std(0xbfe6ff, 0.15, { transparent: true, opacity: 0.6 })); w.position.set(t.position.x + s2 * 0.07, SY + 0.555, t.position.z); chairG.add(w); } } }
  }

  /* ==================== 机位 ==================== */
  /** 机位;c = { sp 正在讲的人(actor), t 时间, yaw, pitch, zoom 手动转动, row, col 观众席座位, panel 是否圆桌 } */
  function shot(name, c) {
    const asp = W / H, tall = asp < 1, hf = f => tall ? cl(2 * Math.atan(Math.tan(f * Math.PI / 360) / Math.max(0.62, asp)) * 180 / Math.PI, f, 72) : f, s = c.sp, P = (x, y, z, a, b, d, f) => ({ pos: V(x, y, z), look: V(a, b, d), fov: hf(f) }), t = c.t; let o;
    if (name === 'screen') {      // 大屏幕放在顶部按钮和底部字幕之间的空处(c.top / c.bot = 被界面占掉的像素)
      const f = 40, k = Math.tan(f * Math.PI / 360), top = c.top || 0, bot = c.bot || 0, av = Math.max(H * 0.45, H - top - bot), d = Math.max(SCR.h / 2 / (k * av / H), (SCR.w / 2 + 0.12) / (k * asp)), y = SCR.y + (top + av / 2 - H / 2) * 2 * d * k / H; o = { pos: V(0, y, SCR.z + d), look: V(0, y, SCR.z), fov: f, free: 1 }; }
    else if (name === 'close' && s) { const h = s.head(), a = s.yaw + (c.side || -1) * 0.42; o = P(h.x + Math.sin(a) * 2.5, h.y - 0.02, h.z + Math.cos(a) * 2.5, h.x, h.y - 0.16, h.z, 30); if (tall) { o.look.y = h.y + 0.12; o.fov = 50; } }
    else if (name === 'mid' && s) { const h = s.head(), k = s.x > 0 ? 1 : -1; o = P(h.x * 0.55 - k * 1.5 + Math.sin(t * 0.05) * 0.4, 2.75, 7.2, mix(h.x, 0, 0.42), 3.75, -3.5, 48); if (tall) o = P(h.x * 0.8, 2.6, 5.2, h.x * 0.85, 3.1, -3, 40); }
    else if (name === 'panel') { o = P(Math.sin(t * 0.07) * 1.8, 2.6, 5, 0, 3, -3, 46); if (tall) { o = P(0, 3, 9.2, 0, 3.6, -3, 46); o.fov = 62; } }
    else if (name === 'podium' && s) { const h = s.head(); o = P(h.x - Math.sin(s.yaw + 0.5) * 1.5, h.y + 0.28, h.z - Math.cos(s.yaw + 0.5) * 1.5, h.x * 0.4, 1.3, 9, 56); }
    else if (name === 'crowd') o = P(-7.6 + Math.sin(t * 0.06), 2.9, 0.6, 3.5, 1.2, 9.5, 52);
    else if (name === 'seat') { const i = cl(c.row || 0, 0, S.rows - 1), x = S.cols[cl(c.col == null ? 15 : c.col, 0, S.cols.length - 1)]; o = { pos: V(x, i * 0.13 + 1.3, ROW0 + i * ROWD - 0.05), look: V(x * 0.25, 3.5, -5), fov: hf(tall ? 50 : 56) }; }
    else if (name === 'god') o = P(0, 7.6, 17.5, 0, 2.2, -1, 50);
    else o = P(Math.sin(t * 0.045) * 3.2, 4.4, 15.2, 0, 3.7, -4, 44);
    if (c.yaw || c.pitch || (c.zoom && c.zoom !== 1)) {
      const d = o.look.clone().sub(o.pos), first = name === 'seat' || name === 'podium'; if (first) { d.applyAxisAngle(UP, c.yaw || 0); d.y += (c.pitch || 0) * d.length(); o.look = o.pos.clone().add(d); o.fov = cl(o.fov * (c.zoom || 1), 14, 85); }
      else { const v = o.pos.clone().sub(o.look), r = v.length() * (c.zoom || 1), a = Math.atan2(v.x, v.z) - (c.yaw || 0), e = cl(Math.asin(v.y / v.length()) + (c.pitch || 0), -0.1, 1.3); o.pos.set(o.look.x + Math.sin(a) * Math.cos(e) * r, o.look.y + Math.sin(e) * r, o.look.z + Math.cos(a) * Math.cos(e) * r); }
    }
    o.pos.set(cl(o.pos.x, -12.9, 12.9), cl(o.pos.y, o.pos.z < 0.5 ? SY + 0.35 : 0.9, 9.5), o.free ? o.pos.z : cl(o.pos.z, -6.2, 23)); return o;
  }

  async function init(canvas, opt) {
    R = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; scene = new T3.Scene(); scene.background = new T3.Color(0x050914); scene.fog = new T3.Fog(0x070d1d, 24, 60); cam = new T3.PerspectiveCamera(45, 1, 0.08, 80); build(opt || {}); Object.assign(api, { scr: S.scr, wings: S.wings, rows: S.rows, cols: S.cols, crowd: crowd.n });
    canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { [S.scr, ...S.wings].forEach(q => { q.tex.needsUpdate = true; }); });
  }
  function resize(w, h, p) { W = w; H = h; R.setPixelRatio(p); R.setSize(w, h, false); }
  function render(o, t, dt) {
    for (const k in actors) if (actors[k].g.visible) actors[k].update(t, dt); crowd.update(t, api.clap); S.tripod.visible = o.name !== 'seat' && o.name !== 'screen';
    cam.position.copy(o.pos); cam.up.copy(UP); cam.lookAt(o.look); cam.fov = o.fov; cam.aspect = W / H; cam.updateProjectionMatrix(); R.render(scene, cam);
  }
  const pv = V(0, 0, 0); function project(p) { pv.copy(p).project(cam); return pv.z > 1 ? null : [(pv.x + 1) / 2 * W, (1 - pv.y) / 2 * H]; }
  return Object.assign(api, { init, resize, render, shot, actor, chairs, seatAt, project, clap: 0, SY, POD, HOST, actors, info: () => R.info.render });
})();
