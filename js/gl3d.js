/**
 * gl3d.js — 带深度缓冲的 WebGL 渲染器(室内用;解决“穿模”)
 * 与 mini3d.js 用同一种 part / faces 数据;面可带 vn(逐顶点法线)得到圆滑的人物。
 * GL3D.create(canvas) → { render(parts, cam, o), pick(x, y) },浏览器不支持 WebGL 时返回 null
 * GL3D.ray(parts, 起点, 单位方向, 最远, 过滤) → { t, p } 或 null(点选与镜头碰撞共用)
 */
const GL3D = (() => {
  const VS = `attribute vec3 p,n,c;attribute vec2 e;uniform vec3 P,R,U,F;uniform vec4 K;varying vec3 vn,vc,vw;varying vec2 ve;
    void main(){vec3 d=p-P;float z=dot(d,F);gl_Position=vec4(dot(d,R)*K.x,dot(d,U)*K.y,z*K.z+K.w,z);vn=n;vc=c;vw=d;ve=e;}`;
  const FS = `precision mediump float;varying vec3 vn,vc,vw;varying vec2 ve;uniform float amb;
    void main(){vec3 n=normalize(vn),v=normalize(-vw);if(ve.y<.99&&dot(n,v)<0.)discard;
    float l=amb*(.86+.14*n.y)+.32*max(dot(n,vec3(.355,.862,.406)),0.)+.16*max(dot(n,v),0.);
    gl_FragColor=vec4(min(vc*l+ve.x*.35,1.),ve.y);}`;
  const SV = 'attribute vec2 p;varying float y;void main(){y=p.y;gl_Position=vec4(p,0.,1.);}';
  const SF = 'precision mediump float;varying float y;uniform float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,clamp((y-h)*.5,0.,1.)),1.);}';
  const N = 11;

  // 每个 part 的外接盒(faces 换了才重算)
  function bbox(p) {
    if (p._bf === p.faces) return p._bb;
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const q of p.faces) for (const v of q.v) for (let i = 0; i < 3; i++) { if (v[i] < b[i]) b[i] = v[i]; if (v[i] > b[i + 3]) b[i + 3] = v[i]; }
    p._bf = p.faces; return p._bb = b;
  }
  function hitBox(b, o, d, far) {
    let t0 = 0, t1 = far;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < b[i] - 1e-4 || o[i] > b[i + 3] + 1e-4) return false; continue; }
      let a = (b[i] - 1e-4 - o[i]) / d[i], c = (b[i + 3] + 1e-4 - o[i]) / d[i]; if (a > c) { const t = a; a = c; c = t; }
      if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return false;
    }
    return true;
  }
  function ray(parts, o, d, far, ok) {
    let best = far, hit = null;
    for (const p of parts) {
      if (!p.visible || !p.faces.length || (ok && !ok(p)) || !hitBox(bbox(p), o, d, best)) continue;
      for (const q of p.faces) {
        const n = q.n, dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (Math.abs(dn) < 1e-7) continue;
        const a = q.v[0], t = ((a[0] - o[0]) * n[0] + (a[1] - o[1]) * n[1] + (a[2] - o[2]) * n[2]) / dn; if (t <= 1e-4 || t >= best) continue;
        const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t; let s = 0, inside = true;
        for (let i = 0; i < q.v.length; i++) {
          const u = q.v[i], w = q.v[(i + 1) % q.v.length], ex = w[0] - u[0], ey = w[1] - u[1], ez = w[2] - u[2], px = x - u[0], py = y - u[1], pz = z - u[2];
          const c = (ey * pz - ez * py) * n[0] + (ez * px - ex * pz) * n[1] + (ex * py - ey * px) * n[2];
          if (Math.abs(c) < 1e-12) continue; if (s && c * s < 0) { inside = false; break; } s = c;
        }
        if (inside) { best = t; hit = p; }
      }
    }
    return hit && { t: best, p: hit };
  }

  function create(cv) {
    const gl = cv.getContext('webgl', { antialias: true, alpha: false }); if (!gl) return null;
    const prog = (v, f) => { const P = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); }); gl.linkProgram(P); return P; };
    let A, S, buf, sb, stb, U, SU, at, stat = [], frameNo = 0;   // stb/stat:很久没变过的物体放在一个固定缓冲区里,不用每帧重新上传
    function init() {
      A = prog(VS, FS); S = prog(SV, SF); buf = gl.createBuffer(); sb = gl.createBuffer(); stb = gl.createBuffer(); stat = [];
      gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      U = {}; ['P', 'R', 'U', 'F', 'K', 'amb'].forEach(k => U[k] = gl.getUniformLocation(A, k)); SU = {}; ['h', 'a', 'b'].forEach(k => SU[k] = gl.getUniformLocation(S, k));
      at = ['p', 'n', 'c', 'e'].map(k => gl.getAttribLocation(A, k));
    }
    init();
    cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', init);
    let big = new Float32Array(1 << 18), last = null;

    // part → 顶点数组(没变化就用缓存)
    function arr(p) {
      if (p._f === p.faces && p._c === p.color && p._g === p.glow && p._a === p.alpha) return p._arr;
      let n = 0; for (const q of p.faces) n += (q.v.length - 2) * 3;
      const out = new Float32Array(n * N); let k = 0;
      for (const q of p.faces) {
        const c = q.col || p.color;
        const put = i => { const v = q.v[i], m = q.vn ? q.vn[i] : q.n; out[k++] = v[0]; out[k++] = v[1]; out[k++] = v[2]; out[k++] = m[0]; out[k++] = m[1]; out[k++] = m[2]; out[k++] = c[0] / 255; out[k++] = c[1] / 255; out[k++] = c[2] / 255; out[k++] = p.glow; out[k++] = p.alpha; };
        for (let i = 1; i < q.v.length - 1; i++) { put(0); put(i); put(i + 1); }
      }
      p._f = p.faces; p._c = p.color; p._g = p.glow; p._a = p.alpha; return p._arr = out;
    }

    function render(parts, cam, o) {
      last = { parts, cam }; const W = cv.width, H = cv.height, f = 1 / Math.tan(cam.fov / 2), b = M3D.camBasis(cam), nr = 0.04, fr = 600;
      gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
      gl.useProgram(S); gl.bindBuffer(gl.ARRAY_BUFFER, sb); const sp = gl.getAttribLocation(S, 'p'); gl.enableVertexAttribArray(sp); gl.vertexAttribPointer(sp, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(SU.h, -Math.tan(cam.pitch) * f); gl.uniform3fv(SU.a, o.top); gl.uniform3fv(SU.b, o.low); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(sp);
      const list = parts.filter(p => p.visible && p.faces.length), solid = list.filter(p => p.alpha >= 1);
      const D = p => { const q = bbox(p); return Math.hypot((q[0] + q[3]) / 2 - cam.pos[0], (q[1] + q[4]) / 2 - cam.pos[1], (q[2] + q[5]) / 2 - cam.pos[2]); };
      const clear = list.filter(p => p.alpha < 1).sort((x, y) => D(y) - D(x));
      // 最近几秒动过的(人、机器人、按下的琴键)每帧上传;其余的只在有变化时上传一次
      frameNo++; const still = [], move = [];
      for (const p of solid) { const a0 = p._arr, a = arr(p); if (a0 && a !== a0) p._t = frameNo; (p._t && frameNo - p._t < 300 ? move : still).push(p); }
      let same = still.length === stat.length; for (let i = 0; same && i < still.length; i++) if (stat[i][0] !== still[i] || stat[i][1] !== still[i]._arr) same = false;
      const fill = as => { let n = 0; as.forEach(a => n += a.length); if (big.length < n) big = new Float32Array(n * 1.3 | 0); let k = 0; as.forEach(a => { big.set(a, k); k += a.length; }); return k; };
      if (!same) { stat = still.map(p => [p, p._arr]); stat.n = fill(still.map(p => p._arr)); gl.bindBuffer(gl.ARRAY_BUFFER, stb); gl.bufferData(gl.ARRAY_BUFFER, big.subarray(0, stat.n), gl.STATIC_DRAW); }
      const cut = move.reduce((n, p) => n + p._arr.length, 0), k = fill(move.concat(clear).map(arr));
      const bind = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[0, 3], [3, 3], [6, 3], [9, 2]].forEach(([s, c], i) => { gl.enableVertexAttribArray(at[i]); gl.vertexAttribPointer(at[i], c, gl.FLOAT, false, N * 4, s * 4); }); };
      gl.useProgram(A);
      gl.uniform3fv(U.P, cam.pos); gl.uniform3fv(U.R, b.right); gl.uniform3fv(U.U, b.up); gl.uniform3fv(U.F, b.fwd); gl.uniform1f(U.amb, o.ambient);
      gl.uniform4f(U.K, f * H / W, f, (fr + nr) / (fr - nr), -2 * fr * nr / (fr - nr));
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); if (stat.n) { bind(stb); gl.drawArrays(gl.TRIANGLES, 0, stat.n / N); }
      if (k) { bind(buf); gl.bufferData(gl.ARRAY_BUFFER, big.subarray(0, k), gl.DYNAMIC_DRAW); if (cut) gl.drawArrays(gl.TRIANGLES, 0, cut / N); }
      if (k > cut) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, cut / N, (k - cut) / N); gl.depthMask(true); }
    }
    function pick(x, y) {
      if (!last) return null; const { cam, parts } = last, b = M3D.camBasis(cam), t = Math.tan(cam.fov / 2), a = (x / cv.width * 2 - 1) * t * cv.width / cv.height, c = (1 - y / cv.height * 2) * t;
      const h = ray(parts, cam.pos, M3D.norm(b.fwd.map((v, i) => v + b.right[i] * a + b.up[i] * c)), 60, p => !p.ghost && p.alpha >= 1); return h && h.p.pick ? h.p : null;
    }
    return { render, pick };
  }
  return { create, ray };
})();
