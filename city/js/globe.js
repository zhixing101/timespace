/**
 * city/js/globe.js — 3D 地球:按时间轴上的年份画出当时的国家、朝代和疆域,标国名 + ISO 代码、省州名、城市当时的名字;放大到城市上空自动"降落"进 3D 城市
 * 依赖:lib/three.min.js、lib/ts3d.js、geo.js(GEO:居民点)、js/history.js(Hist:历史疆域和地名)、data.js / data-world.js(CITIES);geo-admin.js(省州名)放大时才加载
 * 提供(全局 Globe):
 *   Globe.init(canvas)  Globe.show()  Globe.hide()  Globe.flyTo(纬, 经, 高度km)  Globe.setYear(年)
 *   Globe.on.enter({ city | place })   缩放到很低时触发(city = 有景点数据的城市;place = GEO 里的普通城市)
 *   Globe.on.pick(place)                点到某个城市时(显示信息卡)
 *   Globe.on.pick({ ll, unit })         点到空地时(unit = 小地区代码,海上是 null)
 *   Globe.on.hud({ lat, lon, alt, unit })     每 0.2 秒(unit = 镜头正下方的小地区)
 *   Globe.on.change({ 新出现: [政权], 消失: [政权], year })   拖时间轴、版图变化的时候
 * 地球半径 = 1;高度 alt 用公里。疆域由现代省州拼成,是示意。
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

  /* ---------- 贴图:当年各国的疆域 + 国界 + 经纬网 ---------- */
  const NONE = '#cbc6b6', ICE = '#eef3f6';
  let own = null;      // 当前年份的版图 { sig, by: Map(政权 → [小地区]), of: { 小地区: 政权 } }
  function owners(y) { const o = Hist.owners(y); o.sig += y >= Hist.ISO0; o.of = {}; o.by.forEach((us, p) => us.forEach(u => { o.of[u] = p; })); return o; }
  /** 把经纬度范围 [lon0, lat0, lon1, lat1] 画到画布上(等距圆柱投影) */
  function paint(g, W, H, box, lw) {
    const [L0, A0, L1, A1] = box, Q = Hist.Q, kx = W / (L1 - L0), ky = H / (A1 - A0), X = lon => (lon - L0) * kx, Y = lat => (A1 - lat) * ky;
    const sea = g.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#2f6696'); sea.addColorStop(1, '#245b8c');
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = sea; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
    [-360, 0, 360].forEach(off => {      // 局部地图可能跨过 180° 经线
      const l0 = L0 - off, l1 = L1 - off; if (l1 < -180 || l0 > 180) return;
      const vis = b => b[2] >= l0 * Q && b[0] <= l1 * Q && b[3] >= A0 * Q && b[1] <= A1 * Q, M = { a: kx / Q, b: 0, c: 0, d: -ky / Q, e: -l0 * kx, f: A1 * ky };
      g.setTransform(M.a, 0, 0, M.d, M.e, M.f);
      const fill = (us, c) => { let path = null; us.forEach(u => { const U = Hist.unit[u]; if (!vis(U.b)) return; path = path || new Path2D(); path.addPath(U.path); }); if (path) { g.fillStyle = c; g.fill(path); } };
      fill(Hist.units.filter(u => !own.of[u]), NONE);
      own.by.forEach((us, p) => fill(us, p.iso === 'AQ' ? ICE : p.css));
      // 边界:两边主人不同 = 国界(粗),相同 = 内部界线(淡),只有一边 = 海岸线
      const line = [new Path2D(), new Path2D(), new Path2D()], mt = new DOMMatrix([M.a, 0, 0, M.d, M.e, M.f]);
      Hist.arcs.forEach(a => { if (!vis(a.b)) return; const k = a.u.length < 2 ? 0 : own.of[a.u[0]] === own.of[a.u[1]] ? 1 : 2; line[k].addPath(a.path, mt); });
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.strokeStyle = 'rgba(40,60,80,0.55)'; g.lineWidth = lw * 0.8; g.stroke(line[0]);
      g.strokeStyle = 'rgba(70,60,40,0.16)'; g.lineWidth = lw * 0.7; g.stroke(line[1]);
      g.strokeStyle = 'rgba(120,30,30,0.75)'; g.lineWidth = lw * 1.25; g.stroke(line[2]);
    });
    const step = (L1 - L0) > 90 ? 15 : (L1 - L0) > 20 ? 5 : 1;
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
    for (let lo = Math.ceil(L0 / step) * step; lo <= L1; lo += step) { g.beginPath(); g.moveTo(X(lo), 0); g.lineTo(X(lo), H); g.stroke(); }
    for (let la = Math.ceil(A0 / step) * step; la <= A1; la += step) { g.beginPath(); g.moveTo(0, Y(la)); g.lineTo(W, Y(la)); g.stroke(); }
  }
  /** 全球贴图:拖时间轴时先画小的(快),停下来再画大的。手机显存小,4096 的大贴图有时上传失败,地球会变黑,只用 2048 */
  const tex = {}; let bigTimer = 0;
  function sheet(W) {
    let t = tex[W]; if (!t) { const c = document.createElement('canvas'); c.width = W; c.height = W / 2; t = tex[W] = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; }
    if (t.userData.sig !== own.sig) { t.userData.sig = own.sig; paint(t.image.getContext('2d'), W, W / 2, [-180, -90, 180, 90], W > 3000 ? 1.4 : 1); t.needsUpdate = true; }
    return t;
  }
  const bigOK = () => R && R.capabilities.maxTextureSize >= 8192 && !matchMedia('(pointer: coarse)').matches;
  /** 版图变了 → 重画贴图和国名 */
  let paintT = 0, waiting = 0;
  function repaint(now) {
    const gap = 110 - (performance.now() - paintT); if (!now && gap > 0) { if (!waiting) waiting = setTimeout(() => { waiting = 0; repaint(true); }, gap); return; }
    const o = owners(year); if (own && o.sig === own.sig) return; const old = own; own = o; paintT = performance.now();
    earth.material.map = sheet(2048); patchKey = ''; makeNations();
    clearTimeout(bigTimer); if (bigOK()) bigTimer = setTimeout(() => { earth.material.map = sheet(4096); }, old ? 350 : 0);
    if (old && on.change) { const km = m => p => m.by.get(p).reduce((s, u) => s + Hist.unit[u].km, 0), diff = (a, b) => [...a.by.keys()].filter(p => !b.by.has(p) && !p.base).sort((x, y) => km(a)(y) - km(a)(x)); on.change({ born: diff(o, old), gone: diff(old, o), year }); }
  }
  /** 放大以后:在镜头下方贴一块高清的局部地图 */
  let patch = null, patchKey = '';
  function updatePatch() {
    if (st.alt > 3600) { if (patch) patch.visible = false; return; }
    const span = Math.max(1.2, Math.min(40, st.alt / 111 * 2.6)), lvl = Math.round(Math.log2(span) * 2) / 2, sp = Math.pow(2, lvl);
    const cLat = Math.round(st.lat / (sp / 4)) * (sp / 4), cLon = Math.round(st.lon / (sp / 4)) * (sp / 4), key = lvl + '/' + cLat + '/' + cLon;
    if (patch) patch.visible = true;
    if (key === patchKey) return; patchKey = key;
    const kLat = Math.max(0.2, Math.cos(Math.min(80, Math.abs(cLat)) * D2R)), A0 = Math.max(-89, cLat - sp / 2), A1 = Math.min(89, cLat + sp / 2), L0 = cLon - sp / kLat / 2, L1 = cLon + sp / kLat / 2;
    const c = patch ? patch.userData.canvas : document.createElement('canvas'); if (!patch) c.width = c.height = 2048;
    paint(c.getContext('2d'), 2048, 2048, [L0, A0, L1, A1], 2);
    const phi0 = (L0 + 180) / 360 * Math.PI * 2, phiL = (L1 - L0) / 360 * Math.PI * 2, th0 = (90 - A1) * D2R, thL = (A1 - A0) * D2R;
    const geo = new T.SphereGeometry(1.00004, 96, 96, phi0, phiL, th0, thL);
    if (!patch) { const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; patch = new T.Mesh(geo, new T.MeshPhongMaterial({ map: tx, shininess: 12, specular: 0x223344, polygonOffset: true, polygonOffsetFactor: -2 })); patch.userData.canvas = c; scene.add(patch); }
    else { patch.geometry.dispose(); patch.geometry = geo; patch.material.map.needsUpdate = true; }
  }

  function init(canvas) {
    cv = canvas; R = TS3D.renderer(canvas, { logDepth: true });
    cam = new T.PerspectiveCamera(45, 1, 0.0005, 100);
    scene = new T.Scene(); scene.background = new T.Color(0x02040c);
    scene.add(new T.AmbientLight(0xffffff, 1.5));
    sunL = new T.DirectionalLight(0xfff4e0, 1.6); scene.add(sunL);
    own = owners(year);
    earth = new T.Mesh(new T.SphereGeometry(1, 128, 64), new T.MeshPhongMaterial({ map: sheet(bigOK() ? 4096 : 2048), shininess: 12, specular: 0x223344 }));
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
    makePlaces(); makeNations();
    controls();
    // 手机切到 3D 城市再回来时,浏览器可能回收地球的 WebGL 资源;恢复后重新上传贴图
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { Object.values(tex).forEach(t => { t.needsUpdate = true; }); dropLabels(); if (patch) { patch.material.map.needsUpdate = true; patchKey = ''; } });
  }

  /* ---------- 标签:用到时才做,太久不用就删(手机显存小) ---------- */
  const cache = new Map(); let frame = 0, budget = 0;
  const LAB = {
    /** 国名、省名:不带底框的地图字,深色描边 */
    map(o) {
      const L = TS3D.LANG, n = o.n, iso = o.iso ? ' ' + o.iso : '', a = L === 'ja' ? n[1] : L === 'en' ? n[2] : n[0], sub = L === 'all' ? (n[1] === n[0] ? n[2] : n[1] + ' · ' + n[2]) : '', fs = 30, dim = o.p && o.p.base, c = document.createElement('canvas'), g = c.getContext('2d'), fam = 'px system-ui,"PingFang SC","Hiragino Sans","Microsoft YaHei",sans-serif';
      const f1 = 'bold ' + fs + fam, f2 = fs * 0.62 + fam; g.font = f1; const wa = g.measureText(a).width, wi = iso ? g.measureText(iso).width : 0; g.font = f2; const w = Math.max(wa + wi, sub ? g.measureText(sub).width : 0) + 14, h = fs * 1.3 + (sub ? fs * 0.85 : 0) + 8;
      c.width = Math.ceil(w); c.height = Math.ceil(h); g.lineJoin = 'round'; g.textBaseline = 'top'; const put = (t, x, y, col, lw) => { g.strokeStyle = o.kind === 'adm' || dim ? 'rgba(20,40,60,0.8)' : 'rgba(30,14,8,0.88)'; g.lineWidth = lw; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
      const x0 = (w - wa - wi) / 2; g.font = f1; put(a, x0, 6, dim ? '#d5d9dc' : o.kind === 'adm' ? '#dff0ff' : '#fff6dc', 6); if (iso) put(iso, x0 + wa, 6, '#ffd54a', 6); if (sub) { g.font = f2; put(sub, (w - g.measureText(sub).width) / 2, 6 + fs * 1.22, dim ? '#b5bcc2' : o.kind === 'adm' ? '#bcd8ee' : '#f0dcb0', 5); }
      const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.minFilter = T.LinearFilter; const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true, sizeAttenuation: false })), k = o.size / (fs * 1.25); s.scale.set(c.width * k, c.height * k, 1); s.renderOrder = 998; return s;
    },
    place(o) { const s = TS3D.label(TS3D.langLines(o.now), { size: o.cap ? 0.02 : 0.017, icon: o.star ? '★' : o.old ? '🏛' : '•', bg: o.star ? 'rgba(60,20,20,0.72)' : 'rgba(10,20,40,0.6)', fs: 28 }); s.center.set(0.08, 0.5); return s; },
    city(o) { const s = TS3D.label(TS3D.langLines(o.now), { size: 0.022, icon: o.flag, bg: 'rgba(150,100,0,0.85)', border: '#ffd54a', fs: 30 }); s.center.set(0.08, 0.5); s.renderOrder = 1000; return s; }
  };
  /** 取一个标签(没有就做);一帧里最多新做几个,免得卡 */
  function sprite(o) {
    if (o.s && o.sk === o.key) { o.s.userData.used = frame; return o.s; }
    const k = o.key + '|' + TS3D.LANG; let s = cache.get(k);
    if (!s) { if (budget <= 0) { if (o.s) o.s.visible = false; o.s = null; return null; } budget--; s = LAB[o.kind === 'adm' || o.kind === 'nat' ? 'map' : o.kind](o); s.visible = false; scene.add(s); cache.set(k, s); }
    if (o.s && o.s !== s) o.s.visible = false; o.s = s; o.sk = o.key; s.userData.used = frame; s.position.copy(o.pos); return s;
  }
  function kill(k, s) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); cache.delete(k); s.userData.dead = true; }
  function dropLabels() { cache.forEach((s, k) => kill(k, s)); [...places, ...cityMarks, ...nations, ...regions].forEach(o => { o.s = null; }); }
  function trim() { if (cache.size < 420) return; [...cache].filter(e => frame - e[1].userData.used > 240).forEach(e => kill(e[0], e[1])); [...places, ...cityMarks, ...nations, ...regions].forEach(o => { if (o.s && o.s.userData.dead) o.s = null; }); }

  /* ---------- 国名:每个政权一个,写在领土中间;被挡住就换到旁边的备选位置 ---------- */
  let nations = [], regions = [];
  function makeNations() {
    nations.forEach(o => { if (o.s) o.s.visible = false; }); nations = [];
    own.by.forEach((us, p) => {
      const q = Hist.places(us), n = Hist.label(p), iso = Hist.iso(p, year), big = Math.sqrt(q.km);
      if (p.iso === 'AQ') q.at = [[90, -78]];
      nations.push({ kind: 'nat', p, n, iso, km: q.km, r: big * 31.6, size: p.base ? 0.016 : big > 40 ? 0.027 : big > 14 ? 0.022 : 0.018, key: 'n' + p.id + iso, alts: q.at.map(c => ({ v: P(c[1], c[0]), pos: P(c[1], c[0], 1.0012) })), pos: P(q.at[0][1], q.at[0][0], 1.0012), v: P(q.at[0][1], q.at[0][0]) });
    });
    nations.sort((a, b) => b.km - a.km);
  }

  /* ---------- 省、州:现代的行政区,放大后才加载;历史年代里不显示 ---------- */
  let adm = null, admLoading = false, admT = 0;
  function loadAdm() { if (admLoading) return; admLoading = true; const s = document.createElement('script'); s.src = 'geo-admin.js'; s.onload = () => { adm = GEOA.map((a, i) => ({ kind: 'adm', n: [a[0], a[1], a[2]], iso: a[3], r: Math.sqrt(a[6] * 1000), size: 0.016, key: 'a' + i, v: P(a[5], a[4]), pos: P(a[5], a[4], 1.001) })); }; s.onerror = () => { admLoading = false; }; document.head.append(s); }
  function pickRegions() {
    const A = st.alt, ok = year >= 2000 && A < 2600; regions.forEach(o => { if (o.s) o.s.visible = false; });
    if (!ok) { regions = []; return; } if (!adm) { loadAdm(); regions = []; return; }
    const c = P(st.lat, st.lon), lim = Math.min(0.6, A / RE * 1.3 + 0.01); regions = adm.filter(o => o.r / A > 0.13 && o.v.distanceTo(c) < lim).slice(0, 70);
  }

  /* ---------- 首都、城市、历史名城、有 3D 数据的城市 ---------- */
  const FLAG = { cn: 1949.75, jp: 1870.2, gb: 1801, fr: 1830.6, nl: 1660, us: 1777.5 };
  function makePlaces() {
    const supported = new Set(CITIES.map(c => c.n[2].toLowerCase())), ll = (lat, lon, r) => ({ lat, lon, v: P(lat, lon), pos: P(lat, lon, r) });
    places = GEO.P.filter(p => !supported.has(p[2].toLowerCase())).map(p => { const co = GEO.C[p[7]]; return { kind: 'place', en: p[2], n: [p[0], p[1], p[2]], cap: p[5] === 1, pop: p[6], country: co ? co.slice(0, 3) : ['', '', ''], ...ll(p[3], p[4], 1.001) }; });
    Hist.OLD.forEach(p => places.push({ kind: 'place', old: true, en: p.n[2], n: p.n, cap: false, pop: 0.6, country: Hist.label(Hist.today(Hist.cityUnit(p.n[2]))), ...ll(p.lat, p.lon, 1.001) }));
    places.sort((a, b) => (b.cap - a.cap) || (b.pop - a.pop));
    cityMarks = CITIES.map(c => ({ kind: 'city', c, en: c.n[2], n: c.n, ...ll(c.ll0[0], c.ll0[1], 1.002) }));
    renames();
  }
  /** 每座城市换成当年的名字 */
  function renames() {
    places.forEach(o => { const h = Hist.city(o.en, year, o.n); o.now = h.n; o.alive = h.alive; o.star = o.cap && h.p && (h.p.modern || h.p.b > 9000); o.key = 'p' + o.en + h.n[0] + (o.star ? '*' : ''); });
    cityMarks.forEach(o => { const h = Hist.city(o.en, year, o.n); o.now = h.n; o.alive = h.alive; o.flag = flagOf(o.c, h.p, year); o.key = 'c' + o.en + h.n[0] + o.flag; });
  }
  /** 现代国旗只在它启用以后、而且城市属于这个国家时才用 */
  function flagOf(c, p, y) { const k = Object.keys(FLAG).find(k => p && p.col === k); return k && y >= FLAG[k] && Hist.today(Hist.cityUnit(c.n[2])).col === k ? c.flag : '🏯'; }
  function relabel() { dropLabels(); }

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
    const test = (o, kind) => { if (!o.s || !o.s.visible) return; const p = o.s.position.clone().project(cam), x = (p.x + 1) / 2 * r.width, y = (1 - p.y) / 2 * r.height, d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = { kind, o }; } };
    cityMarks.forEach(o => test(o, 'city')); places.forEach(o => test(o, 'place'));
    if (best && on.pick) { on.pick(best.kind === 'city' ? { city: best.o.c } : { place: best.o }); return; }
    const ll = hit(e); if (ll && on.pick) on.pick({ ll, unit: Hist.unitAt(ll[1], ll[0]) });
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
    const cp = cam.position, A = st.alt, face = v => v.x * (cp.x - v.x) + v.y * (cp.y - v.y) + v.z * (cp.z - v.z) > 0; frame++; budget = 14;
    if ((admT -= dt) <= 0) { admT = 0.3; pickRegions(); trim(); }
    places.forEach(p => { const show = p.alive && (p.old ? A < 5000 : A < 2500 ? true : A < 7000 ? (p.cap && p.pop > 0.8) || p.pop > 8 : (p.cap && p.pop > 6) || p.pop > 15); p.want = show && face(p.v) && (A > 30 || Math.hypot(p.lat - st.lat, (p.lon - st.lon) * Math.cos(st.lat * D2R)) < 3); });
    cityMarks.forEach(m => { m.want = face(m.v); });
    nations.forEach(o => { o.want = o.r / A > (o.p.base ? 0.12 : 0.06) || (A < 500 && o.r / A > 0.02); }); regions.forEach(o => { o.want = face(o.v); });
    declutter();
    R.render(scene, cam);
    // 自动降落:在 3D 城市(或任何城市)上空足够低的地方
    if (!entering && st.alt < 22 && !st.fly) {
      let best = null, bd = 40;
      cityMarks.forEach(m => { const d = gdist(m.lat, m.lon); if (d < bd) { bd = d; best = { city: m.c }; } });
      if (!best) places.forEach(p => { const d = gdist(p.lat, p.lon); if (d < Math.min(bd, 25)) { bd = d; best = { place: p }; } });
      if (best && on.enter) { entering = true; on.enter(best); }
    }
    hudT -= dt; if (hudT <= 0 && on.hud) { hudT = 0.2; on.hud({ lat: st.lat, lon: st.lon, alt: st.alt, unit: Hist.unitAt(st.lon, st.lat) }); }
  }
  /** 标签互相重叠时,只保留优先级高的(3D 城市 > 国名 > 首都 > 人口多的城市 > 省州) */
  function declutter() {
    const W = cv.clientWidth, H = cv.clientHeight, k = H / (2 * Math.tan(cam.fov * D2R / 2)), boxes = [], v = new T.Vector3(), cp = cam.position;
    const fits = (s, pos, pad) => {
      v.copy(pos).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) return false;
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, w = s.scale.x * k, h = s.scale.y * k, x0 = x - w * s.center.x, y0 = y - h / 2;
      for (const b of boxes) if (x0 < b[2] + pad && x0 + w + pad > b[0] && y0 < b[3] + pad && y0 + h + pad > b[1]) return false;
      boxes.push([x0, y0, x0 + w, y0 + h]); return true;
    };
    const seen = o => { v.copy(o.pos).project(cam); return v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15; };
    const place = (o, pad) => { if (!o.want || !seen(o)) { if (o.s) o.s.visible = false; return; } const s = sprite(o); if (s) s.visible = fits(s, o.pos, pad); };
    cityMarks.forEach(o => { place(o, 2); if (o.s) o.s.material.opacity = o.alive ? 1 : 0.45; });
    nations.forEach(o => {
      const cand = o.want ? o.alts.filter(a => a.v.dot(cp.clone().sub(a.v)) > 0.02) : []; if (!cand.length) { if (o.s) o.s.visible = false; return; }
      if (!cand.some(a => seen(a))) { if (o.s) o.s.visible = false; return; } const s = sprite(o); if (!s) return; s.visible = false;
      if (o.last && cand.includes(o.last)) cand.unshift(o.last); for (const a of cand) if (fits(s, a.pos, 3)) { s.position.copy(a.pos); o.last = a; s.visible = true; break; }
    });
    places.forEach(o => place(o, 4)); regions.forEach(o => place(o, 5));
  }
  const gdist = (lat, lon) => { const a = P(lat, lon), b = P(st.lat, st.lon); return a.distanceTo(b) * RE; };

  return {
    init, on, st, flyTo, relabel, P,
    show() { if (running) return; running = true; entering = false; clock.getDelta(); repaint(true); loop(); },
    hide() { running = false; cancelAnimationFrame(raf); },
    /** 从城市里缩小回来:放到城市上空,然后慢慢升高 */
    leave(lat, lon) { st.lat = st.tLat = lat; st.lon = st.tLon = lon; st.alt = 18; st.tAlt = 18; entering = true; st.fly = { a: [lat, lon, 18], b: [lat, lon, 1800], t: 0 }; setTimeout(() => { entering = false; }, 2500); },
    /** 换年份:城市改名,版图变了就重画 */
    setYear(y) { year = y; if (!earth) return; renames(); if (running) repaint(); },
    flagOf,
    get running() { return running; },
    zoom
  };
})();
