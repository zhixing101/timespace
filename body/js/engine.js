/**
 * body/js/engine.js — 人体探秘 3D 引擎
 * 依赖:lib/three.min.js、lib/ts3d.js、data.js、js/anatomy.js
 * 提供(全局 Body):
 *   Body.init(canvas)
 *   Body.explore(partId)            探访某个部位(全身里高亮,并飞过去)
 *   Body.setLevel(0|1|2|3)          0 全身 · 1 器官 · 2 组织细胞 · 3 分子;滚轮/双指放大到底也会自动进入下一级
 *   Body.journey(travelerId)        开始旅程:旅行者沿消化道/血管/神经移动,到站会停下
 *   Body.resume()  Body.setView('god'|'ride')  Body.setSpeed(x)  Body.toggleSys(id, on)  Body.relabel()
 *   回调 Body.on.station(站, 序号, 总数) / on.level(级别, 部位) / on.hud(状态) / on.done() / on.fade(开始?)
 * 两种视角:god = 上帝视角(拖动旋转、滚轮缩放);ride = 分子/细胞本身的视角(骑在旅行者身上,沿管道前进)。
 */
const Body = (function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  let R, cam, orbit, cv, clock = new T.Clock(), raf = 0;
  let bodyScene, body, bodyLabels = [], cur = null, level = 0, part = null, view = 'god', mode = 'explore', speed = 1;
  let J = null, travelerObj = null, routeGroup = null, rideU = 0, rideCurve = null, hudT = 0, pulse = 0;
  const on = { station: null, level: null, hud: null, done: null, fade: null };
  const ANCHOR = { brain: 'brain', eye: 'eyeL', heart: 'heart', lung: 'lungL', stomach: 'stomach', intestine: 'jejunum', liver: 'liver', kidney: 'kidneyL', bone: 'femur', muscle: 'thigh', skin: 'skinArm' };
  const SYSC = { digest: 0xff9a8a, air: 0xbfe6ff, art: 0xff4040, vein: 0x4d6dff, portal: 0x9a6aff, nerve: 0xffe040, urine: 0xffd24a };
  const SYSR = { digest: 1.15, air: 1.0, art: 0.75, vein: 0.75, portal: 0.7, nerve: 0.45, urine: 0.5 };
  const LI = () => ({ zh: 0, ja: 1, en: 2 }[TS3D.LANG] ?? 0);

  /* ================= 初始化 ================= */
  function lights(sc, bg) {
    sc.background = new T.Color(bg);
    sc.add(new T.HemisphereLight(0xffffff, 0x334466, 1.1));
    const d = new T.DirectionalLight(0xffffff, 1.4); d.position.set(30, 60, 50); sc.add(d);
    const d2 = new T.DirectionalLight(0x99bbff, 0.6); d2.position.set(-40, -20, -30); sc.add(d2);
  }
  function init(canvas) {
    cv = canvas; R = TS3D.renderer(canvas);
    cam = new T.PerspectiveCamera(50, 1, 0.05, 3000);
    orbit = TS3D.Orbit(canvas, { dist: 260, pitch: 0.12, min: 8, max: 420, minPitch: -1.4, maxPitch: 1.4 });
    orbit.target.set(0, 100, 0);
    orbit.onLimit = dir => { if (view !== 'god') return; if (dir > 0 && level < 3 && part) setLevel(level + 1); else if (dir < 0 && level > 0) setLevel(level - 1); };
    bodyScene = new T.Scene(); lights(bodyScene, 0x0a1428);
    // 地面的圆盘和刻度
    const disc = new T.Mesh(new T.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x15264a, transparent: true, opacity: 0.6 })); bodyScene.add(disc);
    body = Anatomy.body(); bodyScene.add(body.g);
    makeBodyLabels();
    // 点选器官
    const ray = new T.Raycaster(), mp = new T.Vector2();
    canvas.addEventListener('click', e => {
      if (level !== 0 || orbit.lastClickMoved > 6) return;
      const r = canvas.getBoundingClientRect(); mp.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(mp, cam);
      const hits = ray.intersectObjects(body.g.children, true).filter(h => h.object.visible && h.object.parent.visible && h.object.userData.part && PARTS.some(p => p.id === h.object.userData.part));
      if (hits.length) { explore(hits[0].object.userData.part); if (on.pick) on.pick(hits[0].object.userData.part); }
    });
    cur = { scene: bodyScene, labels: bodyLabels, size: 170 };
    loop();
  }

  /* ================= 标签 ================= */
  function makeLabel(scene, list, anchor, names, side, o) {
    o = o || {};
    const s = TS3D.label(TS3D.langLines(names), { size: o.size || 0.03, border: o.border });
    const pos = anchor.clone().add(side); s.position.copy(pos); scene.add(s);
    const ln = TS3D.leader(anchor, pos, o.color || 0xffffff); scene.add(ln);
    const dot = new T.Mesh(new T.SphereGeometry(o.dot || 0.25, 10, 8), new T.MeshBasicMaterial({ color: o.color || 0xffffff, depthTest: false })); dot.position.copy(anchor); dot.renderOrder = 997; scene.add(dot);
    const L = { s, ln, dot, anchor, names, part: o.part }; list.push(L); return L;
  }
  function clearLabels(scene, list) { list.forEach(l => { scene.remove(l.s, l.ln, l.dot); l.s.material.map.dispose(); }); list.length = 0; }
  function makeBodyLabels() {
    clearLabels(bodyScene, bodyLabels);
    PARTS.forEach(p => {
      const a = V(...Anatomy.P[ANCHOR[p.id]]), side = V(a.x >= 0 ? 1 : -1, 0, 0).multiplyScalar(30 - Math.abs(a.x)).add(V(0, p.id === 'eye' ? 6 : 0, 4));
      if (p.id === 'liver') side.y += 4; if (p.id === 'kidney') side.y -= 4; if (p.id === 'intestine') side.y -= 6; if (p.id === 'stomach') side.y += 3;
      makeLabel(bodyScene, bodyLabels, a, [p.icon + ' ' + p.n[0], p.n[1], p.n[2]], side, { part: p.id, size: 0.026, dot: 0.6 });
    });
  }
  function relabel() {
    makeBodyLabels();
    if (level > 0 && cur.detail) { clearLabels(cur.scene, cur.labels); detailLabels(cur); }
    if (J) markStationsLabels();
  }
  function detailLabels(c) {
    const ctr = new T.Box3().setFromObject(c.detail.g).getCenter(V(0, 0, 0));
    c.detail.labels.forEach((l, k) => {
      const a = V(...l.p), d = a.clone().sub(ctr); d.y *= 0.5; if (d.length() < 0.01) d.set(1, 0, 0);
      const side = d.normalize().multiplyScalar(c.size * 0.3).add(V(0, ((k % 4) - 1.5) * c.size * 0.05, 0));
      makeLabel(c.scene, c.labels, a, l.n, side, { size: 0.024, dot: c.size * 0.008 });
    });
  }

  /* ================= 级别切换(放大 / 缩小) ================= */
  const cache = {};
  function setLevel(lv, force) {
    lv = Math.max(0, Math.min(3, lv));
    if (lv > 0 && (!part || !Anatomy.has(part, lv))) return;
    if (lv === level && !force) return;
    fade(() => {
      const prev = level; level = lv;
      if (lv === 0) {
        cur = { scene: bodyScene, labels: bodyLabels, size: 170 };
        const a = part ? V(...Anatomy.P[ANCHOR[part]]) : V(0, 100, 0);
        orbit.min = 8; orbit.max = 420; orbit.target.copy(a); orbit.dist = prev > 0 ? 10 : (part ? 45 : 260);
        if (J) { orbit.target.copy(travelerObj.position); }
      } else {
        const key = part + ':' + lv;
        if (!cache[key]) {
          const d = Anatomy.detail(part, lv), sc = new T.Scene(); lights(sc, [0, 0x0b1a2e, 0x160d26, 0x04141c][lv]);
          sc.add(d.g); bg(sc, lv);
          const c = { scene: sc, labels: [], size: d.size, detail: d, path: d.path || null };
          detailLabels(c);
          if (!c.path) { const pts = d.labels.map(l => V(...l.p)); if (pts.length >= 3) c.path = new T.CatmullRomCurve3(pts, true, 'centripetal'); }
          cache[key] = c;
        }
        cur = cache[key];
        const ctr = new T.Box3().setFromObject(cur.detail.g).getCenter(V(0, 0, 0));
        orbit.target.copy(ctr); orbit.min = cur.size * 0.3; orbit.max = cur.size * 2.6; orbit.dist = prev < lv ? cur.size * 1.5 : cur.size * 0.9;
        rideU = 0;
      }
      if (on.level) on.level(level, part);
    });
  }
  function bg(sc, lv) {      // 背景里漂浮的小颗粒,让人感觉到“尺度”
    const n = 300, pos = new Float32Array(n * 3), r = TS3D.rng(lv * 7 + 1);
    for (let i = 0; i < n * 3; i++) pos[i] = (r() - 0.5) * 160;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    sc.add(new T.Points(g, new T.PointsMaterial({ color: [0, 0x6fa8dc, 0xc27ba0, 0x76d7c4][lv], size: 0.5, transparent: true, opacity: 0.6 })));
  }
  function fade(fn) { if (on.fade) on.fade(true); setTimeout(() => { fn(); if (on.fade) on.fade(false); }, 260); }

  /* ================= 探访部位 ================= */
  function highlight(id) {
    body.g.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { const h = id && o.userData.part === id; o.material.emissive.setHex(h ? 0x553311 : 0x000000); o.userData.hl = h; } });
    bodyLabels.forEach(l => { l.s.material.opacity = !id || l.part === id ? 1 : 0.45; });
  }
  function explore(id) {
    stopJourney(); mode = 'explore'; part = id; highlight(id);
    if (level !== 0) { setLevel(0, true); return; }
    const a = V(...Anatomy.P[ANCHOR[id]]);
    flyTo(a, id === 'bone' || id === 'muscle' ? 60 : 40);
    if (on.level) on.level(level, part);
  }
  let fly = null;
  function flyTo(target, dist) { fly = { t: 0, a: orbit.target.clone(), b: target.clone(), d0: orbit.dist, d1: dist }; }

  /* ================= 旅程 ================= */
  function journey(id) {
    stopJourney();
    const tr = TRAVELERS.find(t => t.id === id); if (!tr) return;
    mode = 'journey'; part = null; highlight(null);
    if (level !== 0) { level = 0; cur = { scene: bodyScene, labels: bodyLabels, size: 170 }; if (on.level) on.level(0, null); }
    const pts = [], sys = [], stations = [];
    tr.route.forEach(r => { if (Array.isArray(r)) { pts.push(V(r[0], r[1], r[2])); sys.push(r[3]); } else { stations.push({ st: r, i: pts.length }); pts.push(V(...r.p)); sys.push(r.sys); } });
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal'), len = curve.getLength();
    // 每个点在曲线上的位置(0–1)
    const N = 1500, samp = []; for (let k = 0; k <= N; k++) samp.push(curve.getPointAt(k / N));
    const uOf = p => { let best = 0, bd = Infinity; samp.forEach((q, k) => { const d = q.distanceToSquared(p); if (d < bd) { bd = d; best = k; } }); return best / N; };
    let lastU = 0; const ptU = pts.map(p => { const u = Math.max(lastU, uOf(p)); lastU = u; return u; });
    stations.forEach(s => { s.u = ptU[s.i]; });
    // 管道:按系统分段,颜色不同(消化道粉、动脉红、静脉蓝、神经黄…)
    routeGroup = new T.Group(); bodyScene.add(routeGroup);
    let a = 0;
    for (let k = 1; k <= pts.length; k++) {
      if (k === pts.length || sys[k] !== sys[a]) {
        const u0 = ptU[Math.max(0, a - (a ? 1 : 0))], u1 = ptU[Math.min(pts.length - 1, k)], seg = [];
        for (let u = u0; u <= u1 + 1e-6; u += 0.004) seg.push(curve.getPointAt(Math.min(1, u)));
        if (seg.length >= 2) {
          const s = sys[a], m = new T.Mesh(Anatomy.varTube(seg, SYSR[s] || 0.8, { rs: 16, seg: seg.length * 2 }), new T.MeshPhongMaterial({ color: SYSC[s] || 0xffffff, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, emissive: new T.Color(SYSC[s] || 0xffffff).multiplyScalar(0.15) }));
          routeGroup.add(m);
          const inner = new T.Mesh(m.geometry, new T.MeshBasicMaterial({ color: SYSC[s] || 0xffffff, wireframe: true, transparent: true, opacity: 0.12 })); routeGroup.add(inner);
        }
        a = k;
      }
    }
    travelerObj = Anatomy.traveler(tr.kind); travelerObj.scale.setScalar(tr.kind === 'rbc' ? 0.22 : tr.kind === 'glucose' ? 0.28 : 0.45); bodyScene.add(travelerObj);
    J = { tr, curve, len, stations, next: 0, u: 0, paused: false, done: false };
    travelerObj.position.copy(curve.getPointAt(0));
    markStationsLabels();
    orbit.target.copy(travelerObj.position); orbit.dist = 55; orbit.min = 4;
    // 起点就是第一站
    if (stations.length && stations[0].u < 0.002) arrive(0);
  }
  let stLabels = [];
  function markStationsLabels() {
    clearLabels(bodyScene, stLabels); if (!J) return;
    J.stations.forEach((s, k) => { const a = V(...s.st.p), side = V(a.x >= 0 ? -1 : 1, 0.2, 0.4).normalize().multiplyScalar(14); makeLabel(bodyScene, stLabels, a, [(k + 1) + '. ' + s.st.n[0], s.st.n[1], s.st.n[2]], side, { size: 0.022, color: SYSC[s.st.sys], dot: 0.5 }); });
    bodyLabels.forEach(l => { l.s.visible = l.ln.visible = l.dot.visible = false; });
  }
  function stopJourney() {
    if (routeGroup) { bodyScene.remove(routeGroup); routeGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); routeGroup = null; }
    if (travelerObj) { bodyScene.remove(travelerObj); travelerObj = null; }
    clearLabels(bodyScene, stLabels); bodyLabels.forEach(l => { l.s.visible = l.ln.visible = l.dot.visible = true; });
    J = null; mode = 'explore';
  }
  function arrive(k) {
    const s = J.stations[k]; J.paused = true; J.next = k + 1;
    stLabels.forEach((l, i) => { l.s.material.opacity = i === k ? 1 : i < k ? 0.5 : 0.8; });
    if (on.station) on.station(s.st, k, J.stations.length);
  }
  function resume() {
    if (!J) return;
    if (level !== 0) { setLevel(0, true); }
    J.paused = false;
    if (J.next >= J.stations.length && J.u >= 0.999) { J.done = true; if (on.done) on.done(J.tr); }
  }
  /** 从旅程的站点放大去看对应部位;返回旅程时自动回到全身 */
  function zoomStation(st) { part = st.part; setLevel(st.lv || 1, true); }

  /* ================= 主循环 ================= */
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0);
  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    TS3D.fit(R, cam);
    // 旅程前进
    if (J && !J.paused && level === 0) {
      J.u = Math.min(1, J.u + dt * 9 * speed / J.len);
      if (J.next < J.stations.length && J.u >= J.stations[J.next].u) { J.u = J.stations[J.next].u; arrive(J.next); }
      else if (J.u >= 1 && !J.done) { J.done = true; if (on.done) on.done(J.tr); }
      J.curve.getPointAt(J.u, travelerObj.position);
    }
    if (travelerObj) { travelerObj.rotation.y += dt * 0.8; travelerObj.rotation.x += dt * 0.3; }
    // 器官高亮闪烁
    pulse += dt; if (level === 0 && part) body.g.traverse(o => { if (o.userData.hl) o.material.emissive.setRGB(0.25 + Math.sin(pulse * 4) * 0.15, 0.15, 0.05); });
    if (cur.detail && cur.detail.anim) cur.detail.anim(t, dt);
    // 相机
    if (fly) { fly.t = Math.min(1, fly.t + dt * 1.5); const k = fly.t * fly.t * (3 - 2 * fly.t); orbit.target.lerpVectors(fly.a, fly.b, k); orbit.dist = fly.d0 + (fly.d1 - fly.d0) * k; if (fly.t >= 1) fly = null; }
    if (view === 'ride') ride(dt);
    else {
      orbit.enabled = true;
      if (J && level === 0 && !fly) orbit.target.lerp(travelerObj.position, Math.min(1, dt * 3));
      orbit.apply(cam); cam.near = Math.max(0.05, orbit.dist * 0.01);
    }
    cam.updateProjectionMatrix();
    // 标签:离相机太近的隐藏,保持清爽
    cur.labels.concat(level === 0 ? stLabels : []).forEach(l => { if (!l.s.parent) return; const d = cam.position.distanceTo(l.s.position); const vis = view === 'ride' ? d < cur.size * 0.5 : true; l.s.visible = vis && (level > 0 || !J || stLabels.includes(l) || false); });
    R.render(cur.scene, cam);
    hudT -= dt; if (hudT <= 0 && on.hud) { hudT = 0.25; on.hud(hud()); }
  }
  /** 分子视角:沿旅程(或细节场景的路线)前进,镜头看向前方 */
  function ride(dt) {
    orbit.enabled = false;
    let curve, u;
    if (level === 0 && J) { curve = J.curve; u = J.u; }
    else {
      curve = level === 0 ? bodyTour() : cur.path;
      if (!curve) { orbit.enabled = true; orbit.apply(cam); return; }
      rideU = (rideU + dt * 0.02 * speed * (level === 0 ? 0.5 : 1)) % 1; u = rideU;
    }
    const back = level === 0 ? 3 / curve.getLength() : 0.01;
    curve.getPointAt(Math.max(0, Math.min(1, u - back)), tmpA); curve.getPointAt(Math.min(1, u + 0.004 + back), tmpB);
    if (tmpA.distanceTo(tmpB) < 1e-4) tmpB.add(V(0, 0, 0.01));
    const up = V(0, 1, 0); cam.position.lerp(tmpA.clone().add(up.clone().multiplyScalar(level === 0 ? 0.35 : cur.size * 0.01)), Math.min(1, dt * 6));
    cam.lookAt(tmpB); cam.near = 0.03;
  }
  let _tour = null;
  function bodyTour() {      // 全身"游览"路线:依次经过各个器官
    if (_tour) return _tour;
    _tour = new T.CatmullRomCurve3(['brain', 'eyeL', 'trachea', 'lungL', 'heart', 'liver', 'stomach', 'jejunum', 'kidneyL', 'bladder', 'thigh', 'femur', 'handL', 'lungR', 'brain'].map(k => V(...Anatomy.P[k]).add(V(0, 0, 2))), true, 'centripetal');
    return _tour;
  }
  function nearestLabel() {
    if (J && level === 0) return stLabels[Math.max(0, Math.min(stLabels.length - 1, J.paused ? J.next - 1 : J.next))] || null;
    let best = null, bd = Infinity; const list = level === 0 ? (J ? stLabels : bodyLabels) : cur.labels;
    list.forEach(l => { const d = (view === 'ride' ? cam.position : orbit.target).distanceTo(l.anchor); if (d < bd) { bd = d; best = l; } });
    return best && bd < (level === 0 ? 25 : cur.size * 0.5) ? best : null;
  }
  function hud() {
    return { level, part, view, mode, journey: J ? { tr: J.tr, u: J.u, next: J.next, n: J.stations.length, paused: J.paused } : null, near: nearestLabel(), dist: orbit.dist, size: cur.size };
  }

  return {
    init, explore, setLevel, journey, resume, zoomStation, relabel, stopJourney, on,
    setView(v) { view = v; if (v === 'god') { orbit.enabled = true; } },
    setSpeed(s) { speed = s; },
    toggleSys(id, show) { if (body.sys[id]) body.sys[id].visible = show; },
    zoom(f) { orbit.zoom(f); },
    get level() { return level; }, get part() { return part; }, get view() { return view; }, get J() { return J; },
    _orbit: () => orbit
  };
})();
