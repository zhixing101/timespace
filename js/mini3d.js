/**
 * mini3d.js — 极简 3D 渲染器(纯 Canvas 2D,无外部依赖,离线可用)
 * 用法:造几何体(box / frustum / sphere / cyl / prism)→ 组成 part → render(ctx, parts, cam)
 * 画法:画家算法(按深度从远到近填充多边形)+ 近裁剪面 + 背面剔除 + 平行光着色 + 雾。
 * 每个几何体自身是凸的,构造时按其中心自动把法线朝外,所以不用操心顶点顺序。
 * 提供(全局):M3D = { box, frustum, sphere, cyl, part, render, pick, camBasis }
 * 被 city/ 与 body/ 使用。
 */
const M3D = (() => {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const avg = vs => { const c = [0, 0, 0]; vs.forEach(v => { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; }); return c.map(x => x / vs.length); };

  // 把一组多边形整理成朝外的面(center = 该凸体的中心)
  function faces(polys, center) {
    return polys.map(v => {
      let n = norm(cross(sub(v[1], v[0]), sub(v[2], v[0])));
      const c = avg(v);
      if (dot(n, sub(c, center)) < 0) { v = v.slice().reverse(); n = n.map(x => -x); }
      return { v, n, c };
    });
  }

  // 方台:底面中心 (x,y,z),底宽 w×d,顶宽 tw×td,高 h(tw=td=0 即金字塔)
  function frustum(x, y, z, w, d, h, tw, td) {
    if (tw == null) tw = w; if (td == null) td = d;
    const b = [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]];
    const t = [[x - tw / 2, y + h, z - td / 2], [x + tw / 2, y + h, z - td / 2], [x + tw / 2, y + h, z + td / 2], [x - tw / 2, y + h, z + td / 2]];
    const P = [b.slice()];
    const apex = tw < 1e-6 && td < 1e-6;
    if (!apex) P.push(t.slice());
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.push(apex ? [b[i], b[j], t[0]] : [b[i], b[j], t[j], t[i]]); }
    return faces(P, [x, y + h / 3, z]);
  }
  const box = (x, y, z, w, d, h) => frustum(x, y, z, w, d, h, w, d);

  // 椭球:中心 (x,y,z),半轴 rx ry rz;seg 经线数
  function sphere(x, y, z, rx, ry, rz, seg) {
    seg = seg || 12; const lat = Math.max(4, seg >> 1), P = [];
    const pt = (i, j) => { const th = Math.PI * i / lat, ph = 2 * Math.PI * j / seg; return [x + rx * Math.sin(th) * Math.cos(ph), y + ry * Math.cos(th), z + rz * Math.sin(th) * Math.sin(ph)]; };
    for (let i = 0; i < lat; i++) for (let j = 0; j < seg; j++) {
      const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j);
      P.push(i === 0 ? [a, c, d] : i === lat - 1 ? [a, b, c] : [a, b, c, d]);
    }
    return faces(P, [x, y, z]);
  }

  // 圆柱/圆台:从点 a 到点 b,两端半径 r1 r2
  function cyl(a, b, r1, r2, seg) {
    seg = seg || 8; if (r2 == null) r2 = r1;
    const ax = norm(sub(b, a)), up = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(ax, up)), w = cross(ax, u);
    const ring = (p, r) => Array.from({ length: seg }, (_, j) => { const t = 2 * Math.PI * j / seg, c = Math.cos(t) * r, s = Math.sin(t) * r; return [p[0] + u[0] * c + w[0] * s, p[1] + u[1] * c + w[1] * s, p[2] + u[2] * c + w[2] * s]; });
    const A = ring(a, r1), B = ring(b, r2), P = [];
    if (r1 > 1e-6) P.push(A.slice()); if (r2 > 1e-6) P.push(B.slice());
    for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; P.push(r2 > 1e-6 ? [A[j], A[k], B[k], B[j]] : [A[j], A[k], B[0].map((_, i) => b[i])]); }
    return faces(P, avg([a, b]));
  }

  // part:一个可点选的物体 = 若干几何体 + 颜色
  function part(id, geoms, color, opt) {
    const f = [].concat(...geoms), all = [];
    f.forEach(q => all.push(q.c));
    return Object.assign({ id, faces: f, color, alpha: 1, s: 1, c: avg(all), visible: true, pick: true, glow: 0 }, opt || {});
  }

  // 相机:pos, yaw(绕 y,0 = 看向 +z), pitch(抬头为正), fov(弧度)
  function camBasis(cam) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const fwd = [sy * cp, sp, cy * cp], right = [cy, 0, -sy], up = cross(fwd, right);
    return { fwd, right, up };
  }

  const LIGHT = norm([0.35, 0.85, 0.4]);
  let drawn = [];   // 最近一帧画出的面(供点选)

  function render(ctx, parts, cam, o) {
    o = o || {};
    const W = ctx.canvas.width, H = ctx.canvas.height, f = H / 2 / Math.tan((cam.fov || 1) / 2), near = cam.near || 0.05;
    const { fwd, right, up } = camBasis(cam), P = cam.pos, fogFar = o.fogFar || 0, fog = o.fog || [0, 0, 0];
    const amb = o.ambient == null ? 0.42 : o.ambient, list = [];
    for (const p of parts) {
      if (!p.visible) continue;
      const s = p.s, c = p.c;
      for (const q of p.faces) {
        const qc = s === 1 ? q.c : [c[0] + (q.c[0] - c[0]) * s, c[1] + (q.c[1] - c[1]) * s, c[2] + (q.c[2] - c[2]) * s];
        if (dot(q.n, sub(P, qc)) <= 0) continue;                 // 背面
        const cv = q.v.map(v => {
          const w = s === 1 ? v : [c[0] + (v[0] - c[0]) * s, c[1] + (v[1] - c[1]) * s, c[2] + (v[2] - c[2]) * s];
          const d = sub(w, P); return [dot(d, right), dot(d, up), dot(d, fwd)];
        });
        // 近平面裁剪(Sutherland–Hodgman,z >= near)
        let poly = cv;
        if (cv.some(v => v[2] < near)) {
          poly = [];
          for (let i = 0; i < cv.length; i++) {
            const a = cv[i], b = cv[(i + 1) % cv.length], ia = a[2] >= near, ib = b[2] >= near;
            if (ia) poly.push(a);
            if (ia !== ib) { const t = (near - a[2]) / (b[2] - a[2]); poly.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]); }
          }
          if (poly.length < 3) continue;
        }
        let z = 0, out = 0; const sp = poly.map(v => { z += v[2]; const x = W / 2 + v[0] / v[2] * f, y = H / 2 - v[1] / v[2] * f; if (x < -W || x > 2 * W || y < -H || y > 2 * H) out++; return [x, y]; });
        if (out === sp.length && poly.length === cv.length) { // 全部远在屏幕外,粗略跳过
          let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9; sp.forEach(([x, y]) => { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); });
          if (maxx < 0 || minx > W || maxy < 0 || miny > H) continue;
        }
        z /= poly.length;
        if (fogFar && z > fogFar) continue;
        const lit = amb + (1 - amb) * Math.max(0, dot(q.n, LIGHT)) + (o.headlight ? 0.25 * Math.max(0, -dot(q.n, fwd)) : 0);
        let col = (q.col || p.color).map(x => Math.min(255, x * lit + p.glow * 90));
        if (fogFar) { const t = Math.min(1, Math.pow(z / fogFar, 1.4)); col = col.map((x, i) => x + (fog[i] - x) * t); }
        list.push({ z: z + (p.zb || 0), sp, col, a: p.alpha, p });   // p.zb:深度偏移(室内的地板/墙面/远景排在家具后面)
      }
    }
    list.sort((a, b) => b.z - a.z);
    for (const it of list) {
      ctx.beginPath(); it.sp.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
      const rgb = 'rgb(' + (it.col[0] | 0) + ',' + (it.col[1] | 0) + ',' + (it.col[2] | 0) + ')';
      ctx.globalAlpha = it.a; ctx.fillStyle = rgb; ctx.fill();
      if (it.a >= 1) { ctx.strokeStyle = rgb; ctx.lineWidth = 0.6; ctx.stroke(); }   // 盖住面与面之间的细缝
    }
    ctx.globalAlpha = 1;
    drawn = list;
    return list.length;
  }

  // 点选:返回最前面的 part(只算 pick=true 的;透明物体排在不透明物体之后)
  function pick(x, y, preferOpaque) {
    const inside = sp => { let c = false; for (let i = 0, j = sp.length - 1; i < sp.length; j = i++) { const [xi, yi] = sp[i], [xj, yj] = sp[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    let soft = null;
    for (let i = drawn.length - 1; i >= 0; i--) {
      const it = drawn[i]; if (!it.p.pick || !inside(it.sp)) continue;
      if (preferOpaque && it.a < 1) { soft = soft || it.p; continue; }
      return it.p;
    }
    return soft;
  }

  return { box, frustum, sphere, cyl, part, render, pick, camBasis, norm };
})();
