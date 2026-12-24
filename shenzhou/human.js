/**
 * shenzhou/human.js — 人物细节:可塑形的头(五官、眼皮、眉毛、会动的嘴)与带手掌手指的手(示意人物,不是任何人的肖像)
 * 头的坐标:原点=脖子,z=正面,单位米。手的坐标:原点=手腕,y=手指方向,z=掌心朝向,右手拇指在 +x,左手为镜像。
 * 依赖:lib/three.min.js。提供(全局):HUMAN = { hand(pose, side, low), face(opt), headLow(), handLow(side), merge }
 */
const HUMAN = (() => {
  const mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const k = cl((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const F3 = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n);
  const std = (color, rough, o) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness: 0, roughness: rough }, o || {}));
  /** 合并若干 { g 几何, m 矩阵, c 顶点色 } 为一个几何 */
  function merge(parts, colored) {
    const P = [], N = [], C = [], I = []; let base = 0; const v = V3();
    for (const { g, m, c } of parts) { const p = g.attributes.position, n = g.attributes.normal, mm = m || new THREE.Matrix4(), flip = mm.determinant() < 0; const nm = mm.clone().invert().transpose(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mm); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).transformDirection(nm); N.push(v.x, v.y, v.z); if (colored) C.push(...(c || [1, 1, 1])); } const ix = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i); for (let i = 0; i < ix.length; i += 3) I.push(base + ix[i], base + ix[i + (flip ? 2 : 1)], base + ix[i + (flip ? 1 : 2)]); base += p.count; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', F3(P, 3)); o.setAttribute('normal', F3(N, 3)); if (colored) o.setAttribute('color', F3(C, 3)); o.setIndex(I); return o;
  }

  // ==================== 手 ====================
  // 手指弯曲 [掌指关节, 中间关节](食指→小指)、张开程度、拇指 [外展, 弯曲, 压向掌心]
  const HP = {
    rest: { f: [[0.30, 0.40], [0.38, 0.48], [0.44, 0.52], [0.50, 0.55]], s: 0.05, t: [0.55, 0.25, 0.35] }, open: { f: [[0.02, 0.06], [0, 0.05], [0.02, 0.07], [0.05, 0.10]], s: 0.14, t: [0.95, 0.08, 0.10] },
    flat: { f: [[0.10, 0.16], [0.10, 0.16], [0.11, 0.17], [0.13, 0.20]], s: 0.05, t: [0.60, 0.15, 0.25] }, shake: { f: [[0.42, 0.34], [0.46, 0.38], [0.52, 0.42], [0.58, 0.46]], s: 0.02, t: [0.85, 0.35, 0.85] },
    grip: { f: [[1.12, 1.45], [1.15, 1.50], [1.18, 1.52], [1.22, 1.55]], s: 0.0, t: [0.62, 0.55, 1.25] }, fist: { f: [[1.45, 1.65], [1.48, 1.66], [1.50, 1.66], [1.52, 1.66]], s: 0.0, t: [0.42, 0.85, 1.30] },
    cup: { f: [[0.32, 0.22], [0.30, 0.22], [0.30, 0.24], [0.34, 0.28]], s: 0.07, t: [0.95, 0.10, 0.45] }, type: { f: [[0.42, 0.72], [0.38, 0.70], [0.42, 0.72], [0.50, 0.74]], s: 0.08, t: [0.55, 0.35, 0.45] },
    ok: { f: [[0.92, 0.95], [0.16, 0.18], [0.08, 0.12], [0.04, 0.10]], s: 0.13, t: [0.62, 0.55, 0.95] }, thumb: { f: [[1.45, 1.65], [1.48, 1.66], [1.50, 1.66], [1.52, 1.66]], s: 0.0, t: [1.35, -0.15, 0.05] }
  };
  const cache = {}, capsule = n => new THREE.SphereGeometry(1, n, Math.max(5, n - 2));
  function hand(pose, side, low) {
    const key = pose + side + (low ? 'l' : ''); if (cache[key]) return cache[key]; const H = HP[pose] || HP.rest, n = low ? 5 : 10, parts = [], up = V3(0, 1, 0), sph = capsule(n);
    const bone = (a, b, r0, r1) => { const d = b.clone().sub(a), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), g = new THREE.CylinderGeometry(r1, r0, L, n, 1, true); parts.push({ g, m: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V3(1, 1, 1)) }); parts.push({ g: sph, m: new THREE.Matrix4().compose(b, q, V3(r1, r1 * 1.05, r1)) }); };
    // 手掌:略扁的圆角块 + 拇指根的肌肉
    const palm = new THREE.SphereGeometry(1, low ? 8 : 20, low ? 6 : 14), pp = palm.attributes.position; for (let i = 0; i < pp.count; i++) { const f = x => Math.sign(x) * Math.pow(Math.abs(x), 0.62); pp.setXYZ(i, f(pp.getX(i)) * (0.037 + 0.004 * pp.getY(i)), 0.040 + f(pp.getY(i)) * 0.043, f(pp.getZ(i)) * 0.0125); } palm.computeVertexNormals(); parts.push({ g: palm });
    parts.push({ g: sph, m: new THREE.Matrix4().compose(V3(0.022, 0.030, 0.009), new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), -0.35), V3(0.015, 0.028, 0.012)) }); parts.push({ g: sph, m: new THREE.Matrix4().compose(V3(0, 0.004, 0), new THREE.Quaternion(), V3(0.027, 0.022, 0.017)) });
    const X = [0.0295, 0.0100, -0.0097, -0.0285], Y = [0.076, 0.080, 0.076, 0.068], L = [[0.040, 0.025, 0.019], [0.045, 0.028, 0.020], [0.041, 0.026, 0.019], [0.032, 0.020, 0.017]], R = [0.0103, 0.0105, 0.0101, 0.0089];
    for (let k = 0; k < 4; k++) { let a = H.f[k][0], p = V3(X[k], Y[k], 0.001); const sp = (1.4 - k) * H.s, c2 = H.f[k][1]; [a, a + c2, a + c2 * 1.62].forEach((q, j) => { const d = V3(Math.sin(sp) * Math.cos(q), Math.cos(sp) * Math.cos(q), Math.sin(q)), e = p.clone().addScaledVector(d, L[k][j]); if (!j) parts.push({ g: sph, m: new THREE.Matrix4().compose(p, new THREE.Quaternion(), V3(R[k] * 1.1, R[k] * 1.1, R[k] * 1.1)) }); bone(p, e, R[k] * (1 - j * 0.08), R[k] * (0.93 - j * 0.09)); p = e; }); }
    { const [ab, fl, op] = H.t; let p = V3(0.024, 0.020, 0.006), a = ab; const LL = [0.036, 0.030, 0.023], r = [0.0130, 0.0116, 0.0106, 0.0094]; for (let j = 0; j < 3; j++) { const d = V3(Math.sin(a) * Math.cos(op), Math.cos(a), Math.sin(a) * Math.sin(op)).normalize(), e = p.clone().addScaledVector(d, LL[j]); bone(p, e, r[j], r[j + 1]); p = e; a -= fl; } }
    let g = merge(parts); if (side === 'L') g = merge([{ g, m: new THREE.Matrix4().makeScale(-1, 1, 1) }]); return cache[key] = g;
  }

  // ==================== 头 ====================
  const A = 0.0765, BH = 0.116, CZ = 0.095, CY = 0.197, G2 = (x, sx, y, sy) => Math.exp(-(x * x) / (sx * sx) - (y * y) / (sy * sy));
  function sculpt(o) {
    const nose = o.nose || 1, jaw = o.jaw || 1, ch = o.cheek || 1, nar = dy => 1 - 0.30 / jaw * sm(-0.12, -1.0, dy) - 0.05 * sm(0.2, 1, dy);
    const bump = (x, y) => { const ax = Math.abs(x); return -0.0080 * G2(ax - 0.031, 0.017, y - 0.010, 0.013) + 0.0030 * G2(ax - 0.028, 0.022, y - 0.031, 0.009) + nose * (0.0060 * G2(x, 0.0085, y - 0.004, 0.018) + 0.0115 * G2(x, 0.0095, y + 0.012, 0.015) + 0.0085 * G2(x, 0.0110, y + 0.0215, 0.0085) + 0.0050 * G2(ax - 0.0115, 0.0060, y + 0.0225, 0.0070)) + 0.0040 * ch * G2(ax - 0.043, 0.020, y + 0.016, 0.020) + 0.0050 * G2(x, 0.026, y + 0.047, 0.015) - 0.0030 * G2(x, 0.020, y + 0.066, 0.007) + 0.0085 * G2(x, 0.021, y + 0.087, 0.016); };
    const pos = (dx, dy, dz) => { const x = A * dx * nar(dy), y = BH * dy; let z = CZ * dz * (1 - 0.10 * sm(-0.2, -1, dy) * (dz > 0 ? 0 : 3)); if (dz > 0) z += bump(x, y) * sm(0.10, 0.55, dz); return [x, y, z]; };
    const surf = (x, y) => { const dy = y / BH, dx = x / (A * nar(dy)), dz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)); return CZ * dz + bump(x, y) * sm(0.10, 0.55, dz); };
    return { pos, surf };
  }
  // 经线在正面更密:五官处约 2 毫米一格
  function shell(fn, nu, nv, col) {
    const P = [], C = [], I = []; for (let j = 0; j <= nv; j++) { const ph = j / nv * Math.PI, dy = Math.cos(ph), s = Math.sin(ph); for (let i = 0; i <= nu; i++) { const u = (i / nu * 2 - 1) * Math.PI, a = u - 0.52 * Math.sin(u), d = [Math.sin(a) * s, dy, Math.cos(a) * s], p = fn(d[0], d[1], d[2], a); P.push(p[0], p[1], p[2]); if (col) C.push(...col(p[0], p[1], p[2], d)); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', F3(P, 3)); if (col) g.setAttribute('color', F3(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const hairFn = (S, o) => (dx, dy, dz, a) => { const w = Math.abs(a), front = o.long ? 0.44 : 0.56, line = w < 1.0 ? mix(front, front - 0.10, sm(0.3, 1.0, w)) : w < 1.75 ? mix(front - 0.10, -0.16, sm(0.95, 1.55, w)) : mix(-0.16, -0.62, sm(1.75, 2.5, w)), k = sm(-0.05, 0.07, dy - line), t = mix(-0.010, (o.long ? 0.010 : 0.009) + 0.006 * sm(0.2, 1, dy), k), p = S.pos(dx, dy, dz); return [p[0] + dx * t, p[1] + dy * t, p[2] + dz * t]; };
  /** 一张脸:返回 { g, hair, set({ open, wide, smile, brow, blink, look }) } */
  function face(o) {
    const S = sculpt(o), g = new THREE.Group(), c = new THREE.Group(); c.position.set(0, CY, 0.003); g.add(c); const skin = o.skinM, add = (ge, m, x, y, z, p) => { const q = new THREE.Mesh(ge, m); q.position.set(x || 0, y || 0, z || 0); (p || c).add(q); return q; }, ball = new THREE.SphereGeometry(1, 20, 14);
    const sk2 = std(skin.color, 0.58, { vertexColors: true }), head = shell(S.pos, 84, 72, (x, y, z) => { const b = z > 0 ? 0.55 * G2(Math.abs(x) - 0.042, 0.020, y + 0.018, 0.018) + 0.30 * G2(x, 0.012, y + 0.02, 0.012) : 0; return [1, 1 - 0.16 * b, 1 - 0.18 * b]; });
    { const p = head.attributes.position, d = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = sm(-0.045, -0.062, y) * sm(-0.01, 0.05, z); d[i * 3 + 1] = -0.0105 * k; d[i * 3 + 2] = -0.0035 * k; } head.morphAttributes.position = [F3(d, 3)]; head.morphTargetsRelative = true; } const hm = add(head, sk2); hm.castShadow = true; hm.morphTargetInfluences = [0];
    { const n = add(new THREE.CylinderGeometry(0.043, 0.053, 0.15, 24), skin, 0, 0.035, -0.012, g); n.castShadow = true; } for (const s of [1, -1]) { const e = add(ball, skin, s * 0.0765, -0.006, -0.006); e.scale.set(0.010, 0.028, 0.017); e.rotation.set(0.15, s * 0.35, -s * 0.08); const e2 = add(ball, std(new THREE.Color(o.skin).multiplyScalar(0.78), 0.7), s * 0.0815, -0.004, -0.001); e2.scale.set(0.0055, 0.018, 0.009); e2.rotation.copy(e.rotation); }
    const hair = new THREE.Group(); c.add(hair); { const q = add(shell(hairFn(S, o), 108, 56), o.hairM, 0, 0, 0, hair); q.castShadow = true; if (o.long) { const b = add(ball, o.hairM, 0, 0.052, -0.118, hair); b.scale.set(0.040, 0.038, 0.036); const t = add(new THREE.TorusGeometry(0.030, 0.006, 8, 24), std(0x2b3350, 0.8), 0, 0.045, -0.094, hair); t.rotation.x = 0.3; } }
    // 眼睛:眼球、虹膜、瞳孔、高光、上下眼皮
    const eyes = []; const white = std(0xf4f2ee, 0.25), iris = std(o.iris || 0x3a2416, 0.25), pupil = std(0x070505, 0.15), glint = new THREE.MeshBasicMaterial({ color: 0xffffff }), lash = std(0x17110e, 0.8), up = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), dn = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), R = 0.0122;
    for (const s of [1, -1]) { const e = new THREE.Group(); e.position.set(s * 0.0310, 0.0100, S.surf(s * 0.031, 0.010) - 0.0062); e.rotation.y = s * 0.16; c.add(e); const eb = new THREE.Group(); e.add(eb); add(ball, white, 0, 0, 0, eb).scale.setScalar(R); const ir = add(new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, 0.46), iris, 0, 0, 0, eb); ir.scale.setScalar(R * 1.012); ir.rotation.x = Math.PI / 2; const pu = add(new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, 0.21), pupil, 0, 0, 0, eb); pu.scale.setScalar(R * 1.024); pu.rotation.x = Math.PI / 2; add(ball, glint, R * 0.28, R * 0.30, R * 0.93, eb).scale.setScalar(R * 0.085);
      const lu = new THREE.Group(), ld = new THREE.Group(); e.add(lu, ld); add(up, skin, 0, 0, 0, lu).scale.set(R * 1.10, R * 1.09, R * 1.09); const la = add(new THREE.TorusGeometry(R * 1.075, R * 0.060, 6, 24, Math.PI), lash, 0, 0, 0, lu); la.rotation.x = Math.PI / 2; add(dn, skin, 0, 0, 0, ld).scale.set(R * 1.09, R * 1.08, R * 1.08); eyes.push({ eb, lu, ld, s }); }
    const brows = [1, -1].map(s => { const b = new THREE.Group(); c.add(b); for (let i = 0; i < 5; i++) { const x = 0.017 + i * 0.0068, y = 0.0315 + 0.0030 * Math.sin((i + 0.6) / 5 * Math.PI) - (i > 3 ? 0.0018 : 0), q = add(ball, o.hairM, s * x, y, S.surf(s * x, y) + 0.0003, b); q.scale.set(0.0074, (o.long ? 0.0017 : 0.0025) * (1 - i * 0.10), 0.0022); q.rotation.z = s * (0.28 - i * 0.15); } return b; });
    // 嘴:上下唇、牙齿、口腔,每帧按嘴形重算
    const N = 18, RW = 4, lipM = std(o.lip, 0.45, { side: THREE.DoubleSide }), mk = (rows, m) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * rows * 3), 3).setUsage(THREE.DynamicDrawUsage)); ge.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * rows * 3), 3)); const I = []; for (let r = 0; r < rows - 1; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } ge.setIndex(I); const q = add(ge, m); q.frustumCulled = false; return ge.attributes.position; }, UL = mk(RW, lipM), LL = mk(RW, lipM), CA = mk(2, new THREE.MeshBasicMaterial({ color: 0x2a0b0b, side: THREE.DoubleSide })), TE = mk(2, std(0xf6f3ea, 0.35, { side: THREE.DoubleSide, emissive: 0x6b675e, emissiveIntensity: 0.25 }));
    let key = '';
    function set(q) {
      const op = cl(q.open || 0, 0, 1), wd = cl(q.wide || 0, -1, 1), sl = cl(q.smile || 0, -1, 1), k = [op, wd, sl].map(v => Math.round(v * 40)).join(); hm.morphTargetInfluences[0] = op;
      if (k !== key) { key = k; const hw = 0.0235 * (1 + 0.20 * wd * (wd < 0 ? 1.6 : 1) + 0.13 * sl), pout = wd < 0 ? -wd * 0.0045 : 0; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, x = u * hw, au = Math.abs(u), s = Math.pow(Math.max(0, 1 - Math.pow(au, 2.3)), 0.75), cy = -0.0475 + 0.0058 * sl * au * au - 0.0010 * sl, iu = cy + op * 0.0030 * s, il = cy - op * 0.0150 * s, cup = 0.0066 + 0.0012 * Math.cos(Math.min(1, au * 2.6) * Math.PI * 2 - Math.PI) * (au < 0.4 ? 1 : 0), sz = y => { const k = sm(-0.045, -0.062, y + 0.008 * op) * op; return S.surf(x, Math.max(y + 0.0105 * k, -0.08)) - 0.0035 * k; }, st = (at, r, y, dz) => at.setXYZ(r * (N + 1) + i, x, y, Math.max(sz(y), y < -0.055 && op > 0.1 ? S.surf(x, y) - 0.0035 * op : 0) + dz + 0.0007);
        st(UL, 0, iu + cup * s + 0.0002, 0); st(UL, 1, iu + cup * 0.52 * s, 0.0026 * s + pout * 0.7 * s); st(UL, 2, iu + 0.0009 * s, 0.0030 * s + pout * s); st(UL, 3, iu - 0.0006 * s, 0.0008 * s + pout * 0.4 * s); st(LL, 0, il + 0.0006 * s, 0.0008 * s + pout * 0.4 * s); st(LL, 1, il - 0.0012 * s, 0.0034 * s + pout * s); st(LL, 2, il - 0.0052 * s, 0.0034 * s + pout * 0.6 * s); st(LL, 3, il - 0.0090 * s, 0.0002); st(CA, 0, iu, 0.0004); st(CA, 1, il, 0.0004); const tw = Math.min(op * 0.9, 0.34) * 0.0150; st(TE, 0, iu, 0.0009); st(TE, 1, iu - tw * s * (au < 0.86 ? 1 : 0), 0.0009); }
        UL.needsUpdate = LL.needsUpdate = CA.needsUpdate = TE.needsUpdate = true; for (const m of c.children) if (m.geometry && [UL, LL, TE].includes(m.geometry.attributes.position)) m.geometry.computeVertexNormals(); }
      const bl = cl(q.blink || 0, 0, 1), L = q.look || [0, 0]; for (const e of eyes) { e.eb.rotation.set(L[1], L[0], 0); e.lu.rotation.x = mix(-0.42 + 0.16 * Math.max(0, sl) + L[1] * 0.5, 0.52, bl); e.ld.rotation.x = 0.46 - 0.14 * Math.max(0, sl) - 0.10 * bl; } brows.forEach((b, i) => { b.position.y = 0.0045 * (q.brow || 0); b.position.z = 0.0006 * (q.brow || 0); });
    }
    set({}); return { g, hair, set };
  }
  // 地面人员用的简化头、手(实例化绘制;顶点色乘以肤色)
  let hl = null; function headLow() { if (hl) return hl; const S = sculpt({}), sc = new THREE.Matrix4().makeScale(1 / A, 1 / BH, 1 / CZ), at = (x, y, dz, sx, sy, sz) => new THREE.Matrix4().multiplyMatrices(sc, new THREE.Matrix4().compose(V3(x, y, S.surf(x, y) + dz), new THREE.Quaternion(), V3(sx, sy, sz))), b = new THREE.SphereGeometry(1, 8, 6), P = [{ g: shell(S.pos, 26, 22), m: sc }]; for (const s of [1, -1]) P.push({ g: b, m: at(s * 0.031, 0.010, -0.003, 0.0115, 0.0058, 0.005), c: [1.25, 1.35, 1.45] }, { g: b, m: at(s * 0.031, 0.010, 0.0004, 0.0052, 0.0054, 0.003), c: [0.10, 0.08, 0.07] }, { g: b, m: at(s * 0.030, 0.031, 0, 0.0165, 0.0027, 0.0025), c: [0.14, 0.11, 0.10] }, { g: b, m: new THREE.Matrix4().multiplyMatrices(sc, new THREE.Matrix4().compose(V3(s * 0.077, -0.006, -0.006), new THREE.Quaternion(), V3(0.010, 0.028, 0.017))) }); P.push({ g: b, m: at(0, -0.047, 0.0005, 0.0225, 0.0055, 0.0032), c: [0.82, 0.52, 0.50] }); return hl = merge(P, true); }
  const lowH = {}; function handLow(side) { return lowH[side] || (lowH[side] = merge([{ g: hand('rest', side, true), m: new THREE.Matrix4().makeTranslation(0, -0.5, 0).multiply(new THREE.Matrix4().makeRotationY(side === 'R' ? Math.PI / 2 : -Math.PI / 2)) }])); }
  return { hand, face, headLow, handLow, merge, sm };
})();
