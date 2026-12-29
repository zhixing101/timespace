/**
 * city/js/globe.js — 3D 地球:国家、首都和主要城市的三语标注;放大到城市上空自动"降落"进 3D 城市
 * 依赖:lib/three.min.js、lib/ts3d.js、geo.js(GEO:Natural Earth 国家轮廓与居民点)、data.js / data-world.js(CITIES)
 * 提供(全局 Globe):
 *   Globe.init(canvas)  Globe.show()  Globe.hide()  Globe.flyTo(纬, 经, 高度km)  Globe.setYear(年)
 *   Globe.on.enter({ city | place })   缩放到很低时触发(city = 有景点数据的城市;place = GEO 里的普通城市)
 *   Globe.on.pick(place)                点到某个城市时(显示信息卡)
 *   Globe.on.hud({ lat, lon, alt })     每 0.2 秒
 * 地球半径 = 1;高度 alt 用公里。地图是现代国界(示意),历史年代里国界会不同。
 */
const Globe = (function () {
  const T = THREE, RE = 6371, D2R = Math.PI / 180;
  let R, scene, cam, cv, earth, sunL, raf = 0, running = false, clock = new T.Clock(), hudT = 0, year = 2026;
  const st = { lat: 30, lon: 120, alt: 14000, tLat: 30, tLon: 120, tAlt: 14000, fly: null, lastUser: -9 };
  const on = { enter: null, pick: null, hud: null };
  let places = [], cityMarks = [], entering = false;

  /** 经纬度 → 球面坐标(和 three.js SphereGeometry 的贴图方向一致) */
  function P(lat, lon, r) { const a = (lon + 180) / 360 * Math.PI * 2, c = Math.cos(lat * D2R); r = r || 1; return new T.Vector3(-Math.cos(a) * c * r, Math.sin(lat * D2R) * r, Math.sin(a) * c * r); }
  function toLL(v) { const n = v.clone().normalize(); const lat = Math.asin(n.y) / D2R; let a = Math.atan2(n.z, -n.x) / D2R; return [lat, ((a + 360) % 360) - 180]; }

  /* ---------- 贴图:国家着色 + 国界 + 经纬网 ---------- */
  const PAL = ['#c9b98a', '#a8c48a', '#d9c48e', '#b9a978', '#9fbf7a', '#cfb07a', '#b5c99a', '#c4a877'];
  let RINGS = null;      // 解码后的轮廓:{ c: 颜色, p: Float32Array[lon,lat,…], b: [lon0,lat0,lon1,lat1] }
  function rings() {
    if (RINGS) return RINGS; RINGS = [];
    GEO.C.forEach(co => co[6].forEach(enc => {
      const p = new Float32Array(enc.length); let x = 0, y = 0, b = [999, 999, -999, -999];
      for (let i = 0; i < enc.length; i += 2) { x += enc[i]; y += enc[i + 1]; p[i] = x / 40; p[i + 1] = y / 40; b[0] = Math.min(b[0], p[i]); b[2] = Math.max(b[2], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[3] = Math.max(b[3], p[i + 1]); }
      RINGS.push({ c: PAL[(co[3] || 1) % PAL.length], p, b });
    }));
    return RINGS;
  }
  /** 把经纬度范围 [lon0, lat0, lon1, lat1] 画到画布上(等距圆柱投影) */
  function paint(g, W, H, box, lw) {
    const [L0, A0, L1, A1] = box, X = lon => (lon - L0) / (L1 - L0) * W, Y = lat => (A1 - lat) / (A1 - A0) * H;
    const sea = g.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#2f6696'); sea.addColorStop(1, '#245b8c');
    g.fillStyle = sea; g.fillRect(0, 0, W, H);
    rings().forEach(r => {
      if (r.b[2] < L0 || r.b[0] > L1 || r.b[3] < A0 || r.b[1] > A1) return;
      g.beginPath(); let px = null; const p = r.p;
      for (let i = 0; i < p.length; i += 2) { const lx = X(p[i]), ly = Y(p[i + 1]); if (i === 0 || (px != null && Math.abs(p[i] - px) > 180)) g.moveTo(lx, ly); else g.lineTo(lx, ly); px = p[i]; }
      g.closePath(); g.fillStyle = (r.b[1] + r.b[3]) / 2 > 64 || r.b[3] < -60 ? '#eef3f6' : r.c; g.fill();
      g.strokeStyle = 'rgba(70,60,40,0.6)'; g.lineWidth = lw; g.stroke();
    });
    const step = (L1 - L0) > 90 ? 15 : (L1 - L0) > 20 ? 5 : 1;
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
    for (let lo = Math.ceil(L0 / step) * step; lo <= L1; lo += step) { g.beginPath(); g.moveTo(X(lo), 0); g.lineTo(X(lo), H); g.stroke(); }
    for (let la = Math.ceil(A0 / step) * step; la <= A1; la += step) { g.beginPath(); g.moveTo(0, Y(la)); g.lineTo(W, Y(la)); g.stroke(); }
  }
  function texture() {
    // 手机显存小:4096 的大贴图有时上传失败,地球就变成一团黑;手机上用 2048
    const big = R && R.capabilities.maxTextureSize >= 8192 && !matchMedia('(pointer: coarse)').matches;
    const W = big ? 4096 : 2048, H = W / 2, c = document.createElement('canvas'); c.width = W; c.height = H;
    paint(c.getContext('2d'), W, H, [-180, -90, 180, 90], 1.2);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  /** 放大以后:在镜头下方贴一块高清的局部地图 */
  let patch = null, patchKey = '';
  function updatePatch() {
    if (st.alt > 2500) { if (patch) patch.visible = false; return; }
    const span = Math.max(1.2, Math.min(40, st.alt / 111 * 2.6)), lvl = Math.round(Math.log2(span) * 2) / 2, sp = Math.pow(2, lvl);
    const cLat = Math.round(st.lat / (sp / 4)) * (sp / 4), cLon = Math.round(st.lon / (sp / 4)) * (sp / 4), key = lvl + '/' + cLat + '/' + cLon;
    if (patch) patch.visible = true;
    if (key === patchKey) return; patchKey = key;
    const kLat = Math.max(0.2, Math.cos(Math.min(80, Math.abs(cLat)) * D2R)), A0 = Math.max(-89, cLat - sp / 2), A1 = Math.min(89, cLat + sp / 2), L0 = cLon - sp / kLat / 2, L1 = cLon + sp / kLat / 2;
    const c = patch ? patch.userData.canvas : document.createElement('canvas'); c.width = c.height = 2048;
    paint(c.getContext('2d'), 2048, 2048, [L0, A0, L1, A1], 2);
    const phi0 = (L0 + 180) / 360 * Math.PI * 2, phiL = (L1 - L0) / 360 * Math.PI * 2, th0 = (90 - A1) * D2R, thL = (A1 - A0) * D2R;
    const geo = new T.SphereGeometry(1.00004, 96, 96, phi0, phiL, th0, thL);
    if (!patch) { const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; patch = new T.Mesh(geo, new T.MeshPhongMaterial({ map: tex, shininess: 12, specular: 0x223344, polygonOffset: true, polygonOffsetFactor: -2 })); patch.userData.canvas = c; scene.add(patch); }
    else { patch.geometry.dispose(); patch.geometry = geo; patch.material.map.needsUpdate = true; }
  }

  function init(canvas) {
    cv = canvas; R = TS3D.renderer(canvas, { logDepth: true });
    cam = new T.PerspectiveCamera(45, 1, 0.0005, 100);
    scene = new T.Scene(); scene.background = new T.Color(0x02040c);
    scene.add(new T.AmbientLight(0xffffff, 0.6));
    sunL = new T.DirectionalLight(0xfff4e0, 1.6); scene.add(sunL);
    earth = new T.Mesh(new T.SphereGeometry(1, 128, 64), new T.MeshPhongMaterial({ map: texture(), shininess: 12, specular: 0x223344 }));
    scene.add(earth);
    // 大气层光晕
    const atm = new T.Mesh(new T.SphereGeometry(1.025, 64, 32), new T.ShaderMaterial({
      side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vN; void main(){ float k = pow(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.35,0.6,1.0,1.0) * k; }'
    }));
    scene.add(atm);
    // 星空
    const sp = [], rnd = TS3D.rng(7); for (let i = 0; i < 3000; i++) { const v = new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(40 + rnd() * 20); sp.push(v.x, v.y, v.z); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    scene.add(new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false })));
    makePlaces();
    controls();
    // 手机切到 3D 城市再回来时,浏览器可能回收地球的 WebGL 资源;恢复后重新上传贴图
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { earth.material.map.needsUpdate = true; if (patch) { patch.material.map.needsUpdate = true; patchKey = ''; } });
  }

  /* ---------- 首都、城市、有 3D 数据的城市 ---------- */
  function makePlaces() {
    places.forEach(p => scene.remove(p.s)); places = [];
    const supported = new Set(CITIES.map(c => c.n[2].toLowerCase()));
    GEO.P.forEach(p => {
      const co = GEO.C[p[7]] || null, cap = p[5] === 1, isSup = supported.has(p[2].toLowerCase());
      if (isSup) return;   // 有 3D 数据的城市另外画
      const s = TS3D.label(TS3D.langLines([p[0], p[1], p[2]]), { size: cap ? 0.02 : 0.017, icon: cap ? '★' : '•', bg: cap ? 'rgba(60,20,20,0.72)' : 'rgba(10,20,40,0.6)', fs: 28 });
      s.center.set(0.08, 0.5); s.position.copy(P(p[3], p[4], 1.001)); scene.add(s);
      places.push({ s, lat: p[3], lon: p[4], n: [p[0], p[1], p[2]], cap, pop: p[6], country: co ? [co[0], co[1], co[2]] : ['', '', ''], v: P(p[3], p[4]) });
    });
    places.sort((a, b) => (b.cap - a.cap) || (b.pop - a.pop));
    cityMarks.forEach(m => scene.remove(m.s)); cityMarks = [];
    CITIES.forEach(c => {
      const ll = c.ll0, s = TS3D.label(TS3D.langLines(c.n), { size: 0.022, icon: c.flag, bg: 'rgba(150,100,0,0.85)', border: '#ffd54a', fs: 30 });
      s.center.set(0.08, 0.5); s.position.copy(P(ll[0], ll[1], 1.002)); s.renderOrder = 1000; scene.add(s);
      cityMarks.push({ s, c, lat: ll[0], lon: ll[1], v: P(ll[0], ll[1]) });
    });
  }
  function relabel() { makePlaces(); }

  /* ---------- 操作:拖动转地球、滚轮/双指缩放、点击选城市 ---------- */
  function controls() {
    const pts = new Map(); let drag = null, pinch = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag = { x: e.clientX, y: e.clientY, m: 0 }; if (pts.size === 2) { const a = [...pts.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); } st.fly = null; });
    cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p || !drag) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch) zoom(pinch / d); pinch = d; return; }
      const k = Math.min(1.2, st.tAlt / RE) * 0.25 / Math.max(1, cv.clientHeight / 700);
      st.tLon -= dx * k; st.tLat = Math.max(-85, Math.min(85, st.tLat + dy * k)); st.lastUser = clock.elapsedTime;
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size && drag) { if (drag.m < 6) click(e); drag = null; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0015)); }, { passive: false });
    cv.addEventListener('dblclick', e => { const ll = hit(e); if (ll) flyTo(ll[0], ll[1], Math.max(8, st.tAlt * 0.25)); });
  }
  function zoom(f) { st.fly = null; st.tAlt = Math.max(6, Math.min(40000, st.tAlt * f)); st.lastUser = clock.elapsedTime; }
  const ray = new T.Raycaster();
  function hit(e) {
    const r = cv.getBoundingClientRect(), m = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(m, cam); const h = ray.intersectObject(earth)[0]; return h ? toLL(h.point) : null;
  }
  function click(e) {
    // 先看有没有点中标签(屏幕距离 18 像素以内)
    const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = null, bd = 22;
    const test = (o, kind) => { if (!o.s.visible) return; const p = o.s.position.clone().project(cam), x = (p.x + 1) / 2 * r.width, y = (1 - p.y) / 2 * r.height, d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = { kind, o }; } };
    cityMarks.forEach(o => test(o, 'city')); places.forEach(o => test(o, 'place'));
    if (best && on.pick) { on.pick(best.kind === 'city' ? { city: best.o.c } : { place: best.o }); return; }
    const ll = hit(e); if (ll && on.pick) on.pick({ ll });
  }

  /** 飞到某地(高度 km) */
  function flyTo(lat, lon, alt) { st.fly = { a: [st.lat, st.lon, st.alt], b: [lat, lon, alt || 600], t: 0 }; }

  /* ---------- 太阳方向:按时间轴上的日期和 UTC 时刻 ---------- */
  function sunDir() {
    const yr = Math.floor(year), f = year - yr, doy = f * 365.25, hours = (doy % 1) * 24;
    const decl = 23.44 * Math.sin(2 * Math.PI * (doy - 81) / 365), lon = (12 - hours) * 15;
    return P(decl, lon, 10);
  }

  function loop() {
    if (!running) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    TS3D.fit(R, cam);
    if (st.fly) {
      const F = st.fly; F.t = Math.min(1, F.t + dt / 2.2); const k = F.t * F.t * (3 - 2 * F.t);
      let dl = F.b[1] - F.a[1]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
      st.tLat = F.a[0] + (F.b[0] - F.a[0]) * k; st.tLon = F.a[1] + dl * k;
      const up = Math.max(F.a[2], F.b[2], Math.min(9000, Math.hypot(F.b[0] - F.a[0], dl) * 90));      // 远距离先升高再降落
      st.tAlt = Math.exp(Math.log(F.a[2]) * (1 - k) + Math.log(F.b[2]) * k) + Math.sin(k * Math.PI) * (up - Math.max(F.a[2], F.b[2])) * 0.5;
      if (F.t >= 1) st.fly = null;
    }
    const s = Math.min(1, dt * 6); let dl = st.tLon - st.lon; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
    st.lat += (st.tLat - st.lat) * s; st.lon += dl * s; st.alt = Math.exp(Math.log(st.alt) + (Math.log(st.tAlt) - Math.log(st.alt)) * s);
    st.lon = ((st.lon + 540) % 360) - 180; st.tLon = ((st.tLon + 540) % 360) - 180;
    // 相机:在 (lat, lon) 上空,高度越低越倾斜一点,能看到地平线
    const d = 1 + st.alt / RE, tilt = st.alt < 800 ? (1 - st.alt / 800) * 0.6 : 0;
    const pos = P(st.lat - tilt * Math.min(5, st.alt / 60), st.lon, d); cam.position.copy(pos);
    cam.up.set(0, 1, 0); cam.lookAt(P(st.lat, st.lon, 1).multiplyScalar(tilt ? 1 : 0));
    cam.near = Math.max(0.0002, st.alt / RE * 0.1); cam.far = 100; cam.updateProjectionMatrix();
    sunL.position.copy(sunDir()); updatePatch();
    // 标签:背面隐藏;按高度决定显示多少
    const cp = cam.position, A = st.alt;
    places.forEach(p => { const facing = p.v.dot(cp.clone().sub(p.v)) > 0, show = A < 2500 ? true : A < 7000 ? (p.cap && p.pop > 0.8) || p.pop > 8 : (p.cap && p.pop > 6) || p.pop > 15; p.s.visible = facing && show && (A > 30 || Math.hypot(p.lat - st.lat, (p.lon - st.lon) * Math.cos(st.lat * D2R)) < 3); });
    cityMarks.forEach(m => { m.s.visible = m.v.dot(cp.clone().sub(m.v)) > 0; m.s.material.opacity = year < (m.c.founded ?? -3000) ? 0.45 : 1; });
    declutter();
    R.render(scene, cam);
    // 自动降落:在 3D 城市(或任何城市)上空足够低的地方
    if (!entering && st.alt < 22 && !st.fly) {
      let best = null, bd = 40;
      cityMarks.forEach(m => { const d = gdist(m.lat, m.lon); if (d < bd) { bd = d; best = { city: m.c }; } });
      if (!best) places.forEach(p => { const d = gdist(p.lat, p.lon); if (d < Math.min(bd, 25)) { bd = d; best = { place: p }; } });
      if (best && on.enter) { entering = true; on.enter(best); }
    }
    hudT -= dt; if (hudT <= 0 && on.hud) { hudT = 0.2; on.hud({ lat: st.lat, lon: st.lon, alt: st.alt }); }
  }
  /** 标签互相重叠时,只保留优先级高的(3D 城市 > 首都 > 人口多的城市) */
  function declutter() {
    const W = cv.clientWidth, H = cv.clientHeight, k = H / (2 * Math.tan(cam.fov * D2R / 2)), boxes = [], v = new T.Vector3();
    const place = (o, pad) => {
      if (!o.s.visible) return; v.copy(o.s.position).project(cam); if (v.z > 1) { o.s.visible = false; return; }
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, w = o.s.scale.x * k, h = o.s.scale.y * k, x0 = x - w * o.s.center.x, y0 = y - h / 2;
      for (const b of boxes) if (x0 < b[2] + pad && x0 + w + pad > b[0] && y0 < b[3] + pad && y0 + h + pad > b[1]) { o.s.visible = false; return; }
      boxes.push([x0, y0, x0 + w, y0 + h]);
    };
    cityMarks.forEach(o => place(o, 2)); places.forEach(o => place(o, 4));
  }
  const gdist = (lat, lon) => { const a = P(lat, lon), b = P(st.lat, st.lon); return a.distanceTo(b) * RE; };

  return {
    init, on, st, flyTo, relabel, P,
    show() { if (running) return; running = true; entering = false; clock.getDelta(); loop(); },
    hide() { running = false; cancelAnimationFrame(raf); },
    /** 从城市里缩小回来:放到城市上空,然后慢慢升高 */
    leave(lat, lon) { st.lat = st.tLat = lat; st.lon = st.tLon = lon; st.alt = 18; st.tAlt = 18; entering = true; st.fly = { a: [lat, lon, 18], b: [lat, lon, 1800], t: 0 }; setTimeout(() => { entering = false; }, 2500); },
    setYear(y) { year = y; },
    get running() { return running; },
    zoom
  };
})();
