/**
 * starship/people.js — 人群(观众 / SpaceX 员工 / 地面人员 / 搜救人员):低多边形小人,实例化绘制
 * 每人由 腿×2、躯干、头、头发(或安全帽)、上臂×2、前臂×2、手机 组成;面朝局部 +z,姿势由时间与欢呼强度直接算出。
 * 依赖:lib/three.min.js。提供(全局):PEOPLE = { make(n, opt) } → { g, update(real, cheer) }
 */
const PEOPLE = (() => {
  const rng = s0 => { let s = s0; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  let limb, chest, ball, cap, slab;
  function geos() {
    if (limb) return; const p = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push(new THREE.Vector2(Math.sin(a), -0.5 + 0.12 * (1 - Math.cos(a)))); } for (let i = 5; i >= 0; i--) { const a = i / 5 * Math.PI / 2; p.push(new THREE.Vector2(Math.sin(a) * 0.92, 0.5 - 0.12 * (1 - Math.cos(a)))); }
    limb = new THREE.LatheGeometry(p, 9); chest = new THREE.LatheGeometry([[0, -0.5], [0.72, -0.48], [0.84, -0.38], [0.80, -0.12], [0.90, 0.12], [1, 0.30], [0.95, 0.38], [0.74, 0.44], [0.40, 0.47], [0.27, 0.54], [0.25, 0.62]].map(q => new THREE.Vector2(q[0], q[1])), 14); ball = new THREE.SphereGeometry(1, 12, 9); cap = new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, 0, 1.75); slab = new THREE.BoxGeometry(1, 1, 1);
  }
  const M = () => new THREE.Matrix4();
  /** opt: seed, spots:[[x,z,朝向]] 或 w/d(排成人群), shirts, pants, helmet(安全帽), film(举手机比例), kit(更细的头和手:{ head, hand(L|R) }) */
  function make(n, opt) {
    geos(); const r = rng(opt.seed || 9), g = new THREE.Group(), mat = c => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
    const inst = (geo, k, m) => { const q = new THREE.InstancedMesh(geo, m || mat(), n * k); q.castShadow = true; q.receiveShadow = true; q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(q); return q; };
    const legs = inst(limb, 2), torso = inst(chest, 1), head = inst(opt.kit ? opt.kit.head : ball, 1, opt.kit ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, vertexColors: true }) : null), hands = opt.kit ? ['L', 'R'].map(s => inst(opt.kit.hand(s), 1)) : [], hair = inst(opt.helmet ? cap : cap, 1), arms = inst(limb, 4), phone = inst(slab, 1, new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.3, emissive: 0x3d6f9c, emissiveIntensity: 0.25 }));
    const C = c => new THREE.Color(c), pick = a => a[Math.floor(r() * a.length)], skins = [0xf0c8a4, 0xd9a47c, 0xb97e56, 0x8a5a3a, 0x5d3c28, 0xe7b98f], hairs = [0x1b1512, 0x2e1f15, 0x5b3d22, 0x8a6a3c, 0x9b9b98, 0x15161a];
    const P = Array.from({ length: n }, (_, i) => {
      const s = opt.spots ? opt.spots[i % opt.spots.length] : (() => { const row = Math.floor(Math.pow(r(), 0.8) * opt.d); return [(r() - 0.5) * opt.w, -row - r() * 0.6, (r() - 0.5) * 0.4]; })();
      const kid = !opt.helmet && !opt.staff && r() < 0.13, skin = C(pick(skins)), shirt = C(pick(opt.shirts)), pants = C(pick(opt.pants)), bare = r() < 0.6 && !opt.helmet, q = r();
      hands.forEach(q => q.setColorAt(i, skin)); legs.setColorAt(i * 2, pants); legs.setColorAt(i * 2 + 1, pants); torso.setColorAt(i, shirt); head.setColorAt(i, skin); hair.setColorAt(i, opt.helmet ? C(pick([0xf4f4f0, 0xf4f4f0, 0x2f6fd0])) : C(r() < 0.22 && !opt.staff ? pick([0xc43a32, 0x24406e, 0xe9e4d8]) : pick(hairs)));
      for (const k of [0, 1]) { arms.setColorAt(i * 4 + k * 2, opt.helmet ? C(0x39424f) : shirt); arms.setColorAt(i * 4 + k * 2 + 1, bare ? skin : opt.helmet ? C(0x39424f) : shirt); }
      return { x: s[0], z: s[1], yaw: s[2] || 0, h: kid ? 0.62 + r() * 0.14 : 0.93 + r() * 0.14, ph: r() * 6.28, sp: 0.8 + r() * 0.5, pose: q < (opt.film == null ? 0.45 : opt.film) ? 1 : q < 0.92 ? 0 : 2, jump: r(), late: r() * 0.35, w: 0.92 + r() * 0.2 };
    });
    // 一段肢体:从 a 到 b,半径 rx / rz(直接写矩阵,避免每帧分配)
    const m = M(), e = m.elements; let O = null, cs = 1, sn = 0;
    function put(im, i, ax, ay, az, bx, by, bz, rx, rz) {
      let yx = bx - ax, yy = by - ay, yz = bz - az; const L = Math.hypot(yx, yy, yz) || 1e-3, ux = yx / L, uy = yy / L, uz = yz / L; let zx = -ux * uz, zy = -uy * uz, zz = 1 - uz * uz; const zl = Math.hypot(zx, zy, zz); if (zl < 0.05) { zx = 0; zy = 1; zz = 0; } else { zx /= zl; zy /= zl; zz /= zl; }
      const xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx, s = O.h, rot = (k, x, y, z, f) => { e[k] = (x * cs + z * sn) * f; e[k + 1] = y * f; e[k + 2] = (-x * sn + z * cs) * f; e[k + 3] = 0; };
      rot(0, xx, xy, xz, rx * s); rot(4, ux, uy, uz, L * s); rot(8, zx, zy, zz, rz * s); const cx = (ax + bx) / 2 * s, cy = (ay + by) / 2 * s, cz = (az + bz) / 2 * s; e[12] = O.X + cx * cs + cz * sn; e[13] = O.Y + cy; e[14] = O.Z - cx * sn + cz * cs; e[15] = 1; im.setMatrixAt(i, m);
    }
    function update(tt, cheer, walk) {
      P.forEach((p, i) => {
        const c = Math.max(0, Math.min(1, cheer * 1.35 - p.late)), t = tt * p.sp, film = p.pose === 1 && !(c > 0.8 && p.jump > 0.72), up = film ? c * 0.15 : c, hop = up > 0.3 && p.jump > 0.35 ? Math.abs(Math.sin(t * 7 + p.ph)) * 0.16 * up : 0, sway = Math.sin(t * 1.1 + p.ph) * 0.025 + Math.sin(t * 6 + p.ph) * 0.04 * up;
        O = { h: p.h, X: p.x, Y: hop, Z: p.z }; const yaw = p.yaw + Math.sin(t * 0.4 + p.ph) * 0.08; cs = Math.cos(yaw); sn = Math.sin(yaw); const st = walk || p.walk ? Math.sin(tt * 5 + p.ph) * 0.2 : 0, w = p.w;
        put(legs, i * 2, -0.10, 0, st, -0.09, 0.84, 0, 0.085, 0.09); put(legs, i * 2 + 1, 0.10, 0, -st, 0.09, 0.84, 0, 0.085, 0.09);
        put(torso, i, 0, 0.78, 0, sway, 1.44, 0, 0.215 * w, 0.13 * w); put(head, i, sway * 1.4, 1.60 - 0.5, 0.015, sway * 1.4, 1.60 + 0.5, 0.015, 0.098, 0.108); { const y = 1.625; put(hair, i, sway * 1.4, y - 0.5, -0.008, sway * 1.4, y + 0.5, -0.008, opt.helmet ? 0.135 : 0.108, opt.helmet ? 0.15 : 0.118); }
        // 头和头发是球体:把 y 方向的缩放改回半径大小
        fixBall(head, i, opt.kit ? 0.118 : 0.128); fixBall(hair, i, opt.helmet ? 0.125 : 0.122);
        let px = 0, py = -9, pz = 0;
        for (const k of [0, 1]) { const s = k ? 1 : -1, sx = s * 0.205 * w + sway, sy = 1.355; let ex, ey, ez, hx, hy, hz;
          if (p.reach) { ex = s * 0.27; ey = (1.355 + p.reach) / 2 - 0.1; ez = 0.2; hx = s * 0.17; hy = p.reach; hz = 0.46; }   // 双手前伸:搀扶、递话筒
          else if (film) { ex = s * 0.25; ey = 1.24 + up * 0.2; ez = 0.24; hx = s * 0.05; hy = 1.58 + up * 0.25 + Math.sin(t + p.ph) * 0.01; hz = 0.40; }
          else if (p.pose === 2 && c < 0.3 && k) { ex = 0.42; ey = 1.45; ez = 0.14; hx = 0.12; hy = 1.69; hz = 0.15; }
          else { const wv = Math.sin(t * 9 + p.ph + k * 1.7), dn = 1 - up; ex = s * (0.29 + 0.08 * up); ey = 1.09 * dn + (1.60 + 0.05 * wv) * up; ez = -0.02 + 0.06 * up + (walk ? -st * s * 0.7 : 0); hx = s * (0.27 * dn + (0.30 + 0.10 * wv) * up); hy = 0.83 * dn + (1.90 + 0.05 * wv) * up; hz = 0.07 + 0.04 * up + (walk ? -st * s : 0); }
          put(arms, i * 4 + k * 2, sx, sy, 0, ex, ey, ez, 0.056, 0.056); put(arms, i * 4 + k * 2 + 1, ex, ey, ez, hx, hy, hz, 0.045, 0.045); if (hands.length) { const dx = hx - ex, dy = hy - ey, dz = hz - ez, L = Math.hypot(dx, dy, dz) || 1, a = 0.02 / L, b = 1 / L; put(hands[k ? 0 : 1], i, hx - dx * a, hy - dy * a, hz - dz * a, hx + dx * (b - a), hy + dy * (b - a), hz + dz * (b - a), 1, 1); } if (film) { px = 0; py = hy + 0.05; pz = hz + 0.03; } }
        put(phone, i, px - 0.08, py, pz, px + 0.08, py, pz, film ? 0.085 : 0, film ? 0.012 : 0);
      });
      for (const q of [legs, torso, head, hair, arms, phone, ...hands]) q.instanceMatrix.needsUpdate = true;
    }
    function fixBall(im, i, ry) { const a = im.instanceMatrix.array, k = i * 16 + 4, L = Math.hypot(a[k], a[k + 1], a[k + 2]) || 1, f = ry * O.h / L; a[k] *= f; a[k + 1] *= f; a[k + 2] *= f; }
    for (const q of [legs, torso, head, hair, arms, ...hands]) if (q.instanceColor) q.instanceColor.needsUpdate = true; return { g, update, P };
  }
  return { make };
})();
