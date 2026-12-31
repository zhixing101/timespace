/**
 * city/js/house.js — 日式两层住宅:漫游、视角、互动(窗帘、电视、书、钟、镜子、冰箱、衣柜)、机器人遥控器、小鸟
 * 依赖:three.min.js、models.js + vehicles.js(人物模型)、house-content.js、house-build.js、house-actors.js
 * 页面:city/house.html?city=tokyo
 * 操作:WASD / 方向键走动,拖动画面转视角,点击物品互动;V 切换视角;1/2/3 切换"我 / 小鸟 / 机器人"。
 */
(function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search), cityId = qs.get('city') || 'tokyo';
  HouseContent.setCity(cityId);
  const L = HouseContent.loc();
  const cityName = ((typeof CITIES !== 'undefined' && (CITIES.find(c => c.id === cityId) || {}).n) || ['东京'])[0];
  $('title').textContent = '🏠 ' + cityName + ' · 日式两层住宅';
  $('backcity').href = 'index.html';

  /* ---------------- 渲染器、场景 ---------------- */
  const canvas = $('c'), renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1, 0.04, 400);
  const hemi = new T.HemisphereLight(0xffffff, 0xb8a888, 0.9), sun = new T.DirectionalLight(0xfff4e0, 0.9), amb = new T.AmbientLight(0xffffff, 0.25);
  sun.position.set(-20, 30, 25); scene.add(hemi, sun, amb);
  const H = HouseBuild.build(scene), F2 = H.F2;
  // 院子外面的围栏也算墙
  H.walls[1].push([-1, 13.6, 11.8, 13.6], [-1, -3.4, -1, 13.6], [-1, -3.4, 12, -3.4]);

  /* ---------------- 额外的物件:书、机器人遥控器、碗盘、水流、蒸汽 ---------------- */
  const books = [];
  function spineTex(b, w, h) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 320; const g = c.getContext('2d');
    g.fillStyle = b.c; g.fillRect(0, 0, 64, 320); g.fillStyle = b.f; g.font = 'bold 26px sans-serif'; g.textAlign = 'center';
    const title = b.t.replace(/[((].*$/, '').slice(0, 11);
    if (/^[\x00-\x7f]/.test(title)) { g.save(); g.translate(40, 12); g.rotate(Math.PI / 2); g.font = 'bold 22px sans-serif'; g.textAlign = 'left'; g.fillText(title.slice(0, 22), 0, 0); g.restore(); }
    else [...title].forEach((ch, i) => g.fillText(ch, 32, 34 + i * 27));
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  /** 封面贴图:书名 + 作者 */
  function coverTex(b) {
    const c = document.createElement('canvas'); c.width = 190; c.height = 270; const g = c.getContext('2d'); g.fillStyle = b.c; g.fillRect(0, 0, 190, 270); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, 14, 270); g.fillStyle = b.f; g.textAlign = 'center';
    const t = CityBooks.title(b, 'zh').replace(/[((].*$/, ''), fs = t.length > 8 ? 26 : 34, n = Math.floor(160 / fs); g.font = `bold ${fs}px serif`; for (let i = 0; i * n < t.length; i++) g.fillText(t.slice(i * n, i * n + n), 102, 60 + i * fs * 1.25);
    g.font = '16px sans-serif'; if (!b.own) g.fillText(b.a.slice(0, 11), 102, 246); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return x;
  }
  (function fillShelf() {
    // 5 层书架(0 在最下面):第 4 层文学名著,第 3 层名人传记 + 当地企业,第 2 层家里原来的书(书脊朝外),其余放装饰用的书;新书封面朝外
    const list = HouseContent.books(), ROW = { lit: [4, -0.42], bio: [3, -0.8], biz: [3, 0.22], home: [2, -0.5] }, pos = {};
    list.forEach((b, i) => {
      const front = b.k !== 'home', w = front ? 0.19 : 0.035 + (i % 3) * 0.012, h = front ? 0.27 : b.h, d = front ? 0.03 : 0.2, mats = Array(6).fill(HouseBuild.mat(new T.Color(b.c).getHex())), [row, x0] = ROW[b.k], x = pos[b.k] === undefined ? x0 : pos[b.k];
      mats[4] = new T.MeshLambertMaterial({ map: front ? coverTex(b) : spineTex(b) });
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mats);
      m.position.set(x + w / 2, 0.035 + row * 0.39 + h / 2, front ? 0.1 : 0.05); pos[b.k] = x + w + (front ? 0.11 : 0.006);
      H.shelf.add(m); m.userData.item = { kind: 'book', book: b }; H.items.push(m); books.push({ m, b, home: m.position.clone(), out: false });
    });
    // 每一类前面的小标签
    Object.keys(ROW).forEach(k => {
      const [row, x0] = ROW[k], c = document.createElement('canvas'); c.width = 256; c.height = 56; const g = c.getContext('2d'); g.fillStyle = '#fff6df'; g.fillRect(0, 0, 256, 56); g.fillStyle = '#5a3b22'; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.fillText(CityBooks.KINDS[k].slice(0, 2).join(' '), 128, 40);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const p = new T.Mesh(new T.PlaneGeometry(0.26, 0.055), new T.MeshLambertMaterial({ map: t })); p.position.set(x0 + 0.13, 0.02 + row * 0.39 - 0.004, 0.195); H.shelf.add(p);
    });
    const rnd = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(7);
    for (let r = 0; r < 2; r++) { let xx = -0.92; while (xx < 0.85) { const th = 0.025 + rnd() * 0.03, h = 0.18 + rnd() * 0.12; const m = HouseBuild.bc(xx + th / 2, 0.035 + r * 0.39 + h / 2, 0.05, th, h, 0.2, new T.Color().setHSL(rnd(), 0.35, 0.45).getHex()); H.shelf.add(m); xx += th + 0.004; if (rnd() < 0.08) xx += 0.12; } }
  })();
  // 机器人遥控器(餐桌上)
  const rremote = new T.Group(); rremote.position.set(3.45, 0.76, 3.25); rremote.rotation.y = 0.3;
  rremote.add(HouseBuild.bc(0, 0.012, 0, 0.07, 0.024, 0.17, 0xffffff, { phong: 80 }));
  for (let i = 0; i < 9; i++) rremote.add(HouseBuild.bc(-0.02 + (i % 3) * 0.02, 0.026, -0.04 + Math.floor(i / 3) * 0.03, 0.013, 0.006, 0.013, 0x1e3fb0));
  rremote.add(HouseBuild.bc(0, 0.026, 0.065, 0.02, 0.006, 0.02, 0xd32f2f));
  scene.add(rremote); rremote.children[0].userData.item = { kind: 'robotremote' }; H.items.push(rremote.children[0]);
  const dishG = new T.Group(); scene.add(dishG);
  function setDishes(n) { dishG.clear(); for (let i = 0; i < n; i++) { const p = new T.Group(); p.position.set(2.6 + i * 0.4, 0.76, 3.45 + (i % 2 ? 0.15 : -0.15)); p.add(HouseBuild.cy(0, 0.012, 0, 0.13, 0.09, 0.025, 0xffffff, 24, { phong: 80 }), HouseBuild.sp(0, 0.04, 0, 0.06, [0xff8a65, 0x81c784, 0xffd54f][i % 3])); dishG.add(p); } dishG.userData.n = n; }
  setDishes(0);
  const rackG = new T.Group(); scene.add(rackG);
  const water = HouseBuild.cy(2.1, 1.0, 0.2, 0.008, 0.008, 0.2, 0x9fd8ff, 8, { op: 0.7 }); water.visible = false; scene.add(water);
  const steam = []; for (let i = 0; i < 8; i++) { const s = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })); s.visible = false; scene.add(s); steam.push(s); }
  let steamOn = false, washerOn = false;
  const hung = new T.Group(); scene.add(hung);
  const drops = [];
  // 玩家模型(航天员服装的人物)
  const me = CityModels.crew({ suit: 0xffffff }); me.scale.setScalar(0.92); scene.add(me);

  /* ---------------- 碰撞、高度 ---------------- */
  const S = H.stairs;
  const inStairs = (x, z) => x > S.x1 - 0.02 && x < 10.42 && z > S.z0 && z < S.z1;
  /** 楼梯台阶的高度(一级一级的,脚不会陷进台阶里) */
  function stairH(x) { const n = 14, run = (S.x0 - S.x1) / n, i = Math.ceil((S.x0 - x) / run - 1e-6); return Math.max(0, Math.min(n, i)) * F2 / n; }
  function heightAt(x, z, fl) {
    if (inStairs(x, z)) return stairH(x);
    if (fl === 2) return F2;
    if (x > 10.4 && x < 12 && z > 0 && z < 1.8) return -0.22;
    if (x < 0 || x > 12 || z < (x > 6 && x < 10.4 ? -2.2 : 0) || z > 9) return -0.28;
    return 0;
  }
  function segDist(px, pz, s) { const [x0, z0, x1, z1] = s, dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz; let t = L2 ? ((px - x0) * dx + (pz - z0) * dz) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - x0 - t * dx, pz - z0 - t * dz); }
  function blocked(x, z, fl, r) {
    for (const s of H.walls[fl]) if (segDist(x, z, s) < r) return true;
    for (const b of H.boxes[fl]) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return true;
    if (x < -0.8 || x > 18 || z < -3.2 || z > 19) return true;
    return false;
  }
  function move(x, z, nx, nz, fl, r) {
    const colF = (xx, zz) => inStairs(xx, zz) ? (heightAt(xx, zz, fl) > F2 / 2 ? 2 : 1) : fl;
    let ox = x, oz = z;
    if (!blocked(nx, nz, colF(nx, nz), r)) { ox = nx; oz = nz; }
    else if (!blocked(nx, z, colF(nx, z), r)) ox = nx;
    else if (!blocked(x, nz, colF(x, nz), r)) oz = nz;
    let f = fl; if (inStairs(ox, oz)) f = heightAt(ox, oz, fl) > F2 / 2 ? 2 : 1;
    return { x: ox, z: oz, fl: f, y: heightAt(ox, oz, f) };
  }
  // 线段和墙相交(跟拍相机防穿墙)
  function rayWall(ax, az, bx, bz, fl) {
    let best = 1;
    for (const s of H.walls[fl]) { const [x0, z0, x1, z1] = s, d = (bx - ax) * (z1 - z0) - (bz - az) * (x1 - x0); if (Math.abs(d) < 1e-9) continue;
      const t = ((x0 - ax) * (z1 - z0) - (z0 - az) * (x1 - x0)) / d, u = ((x0 - ax) * (bz - az) - (z0 - az) * (bx - ax)) / d; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; }
    return best;
  }

  /* ---------------- 玩家 ---------------- */
  const P = { x: 13.2, z: 1.4, fl: 1, y: -0.28, yaw: -1.34, pitch: -0.05, walk: 0 };   // 从玄关外面开始,面朝走廊
  const keys = {};
  let view = 'first', who = 'me', godFloor = 'all', speed = 1;
  const orbit = { th: 0.7, ph: 0.9, r: 22, tx: 6, ty: 1.5, tz: 4.5 };

  /* ---------------- 演员 ---------------- */
  let subtitleT = 0;
  const world = {
    scene, H, heightAt, stairH, stairs: S, move,
    say(text, whoS) { bubble.textContent = text; },
    toast, subtitle(text) { $('sub').textContent = text; $('sub').hidden = !text; subtitleT = text ? 30 : 0; },
    water(v) { water.visible = v; }, steam(v) { steamOn = v; }, washer(v) { washerOn = v; },
    dishes(n) { setDishes(n); }, dishCount: () => dishG.userData.n || 0,
    rack(n) { const p = HouseBuild.cy(2.75 + rackG.children.length * 0.05, 1.02, 0.3, 0.1, 0.1, 0.02, 0xffffff, 20); p.rotation.x = Math.PI / 2; rackG.add(p); if (rackG.children.length > 6) rackG.remove(rackG.children[0]); },
    hangCloth(i) { if (i === 0) hung.clear(); const c = HouseBuild.cloth([0x5c7cfa, 0xffffff, 0xe57373, 0x81c784, 0xfff176, 0xf06292][i % 6]); c.position.set(H.pole.x0 + 0.6 + i * 1.5, H.pole.y - 0.02, H.pole.z); hung.add(c); },
    droppings: () => drops, cleanDropping(d) { scene.remove(d.m); drops.splice(drops.indexOf(d), 1); toast('✨ 擦干净了'); },
    addDropping(x, z, fl) { if (drops.length >= 6) return; const y = heightAt(x, z, fl) + 0.006, m = new T.Mesh(new T.CircleGeometry(0.035, 10), HouseBuild.mat(0xf4f4ee)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); const d2 = new T.Mesh(new T.CircleGeometry(0.015, 8), HouseBuild.mat(0x556b2f)); d2.position.z = 0.002; m.add(d2); scene.add(m); drops.push({ x, z, fl, m }); },
    clothHome(c, home) { if (home) { c.position.copy(c.userData.item.home); c.rotation.set(0, 0, 0); c.userData.out = false; } else { c.visible = true; c.position.set(-10, -10, -10); } },
    booksOut: () => books.some(b => b.out), booksHome() { books.forEach(b => { b.m.position.copy(b.home); b.m.visible = true; b.out = false; }); },
    bookOut(book, out) { const b = books.find(x => x.b === book); if (b) { b.m.visible = !out; b.out = false; } },
    curtainsTidy() { H.curtains.forEach(cu => { if (!cu.sheer) HouseBuild.setCurtain(cu, 0.15); }); },
    curtainOpen(x, v) { H.curtains.forEach(cu => { const wp = cu.g.position; if (Math.abs(wp.x - x) < 2 && wp.z > 8.5 && !cu.sheer) HouseBuild.setCurtain(cu, 0.06); }); },
    birdInvite() { if (!bird.door) bird.setDoor(true); setTimeout(() => bird.invite(), 1200); },
    tvOn(v) { setTV(v); },
    near: (p, r) => camera.position.distanceTo(p) < r,
    isNight: () => { const h = HouseContent.localTime().h; return h < 6 || h >= 20; },
    speed: () => speed, playerPos: () => P
  };
  const A = HouseActors.init(world), robot = A.robot, bird = A.bird, robotName = Robots.name(robot.no, 'zh');
  document.querySelector('[data-w=robot]').textContent = '🤖 ' + robotName;

  /* ---------------- 电视 ---------------- */
  const tvCan = document.createElement('canvas'); tvCan.width = 512; tvCan.height = 288; const tvCtx = tvCan.getContext('2d');
  const tvTex = new T.CanvasTexture(tvCan); tvTex.colorSpace = T.SRGBColorSpace;
  let tvOn = false, tvCh = 0, tvT0 = 0, tvLast = 0;
  function setTV(v) { tvOn = v; H.tv.screen.material = v ? new T.MeshBasicMaterial({ map: tvTex }) : new T.MeshBasicMaterial({ color: 0x050505 }); tvT0 = performance.now(); renderTVPanel(); }

  /* ---------------- 镜子 ---------------- */
  const tmpQ = new T.Quaternion();
  function renderMirror(M) {
    const mesh = M.mesh, mp = V().setFromMatrixPosition(mesh.matrixWorld), n = V(0, 0, 1).applyQuaternion(mesh.getWorldQuaternion(tmpQ));
    const cp = camera.position; if (cp.distanceTo(mp) > 7 || mp.clone().sub(cp).dot(n) > 0) return;
    if ((cp.y > F2 - 0.2) !== (mp.y > F2)) return;
    const vc = M.cam, rot = new T.Matrix4().extractRotation(camera.matrixWorld);
    const view = mp.clone().sub(cp).reflect(n).negate().add(mp);
    const look = V(0, 0, -1).applyMatrix4(rot).add(cp), tgt = mp.clone().sub(look).reflect(n).negate().add(mp);
    vc.position.copy(view); vc.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); vc.lookAt(tgt);
    vc.far = camera.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
    const tm = mesh.material.uniforms.tm.value; tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); tm.multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // 斜裁剪平面:只画镜子前面的东西
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(n, mp); plane.applyMatrix4(vc.matrixWorldInverse);
    const cl = new T.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), pm = vc.projectionMatrix, q = new T.Vector4();
    q.x = (Math.sign(cl.x) + pm.elements[8]) / pm.elements[0]; q.y = (Math.sign(cl.y) + pm.elements[9]) / pm.elements[5]; q.z = -1; q.w = (1 + pm.elements[10]) / pm.elements[14];
    cl.multiplyScalar(2 / cl.dot(q)); pm.elements[2] = cl.x; pm.elements[6] = cl.y; pm.elements[10] = cl.z + 1 - 0.003; pm.elements[14] = cl.w;
    const mv = me.visible; me.visible = true; H.mirrors.forEach(o => o.mesh.visible = false);
    renderer.setRenderTarget(M.rt); renderer.clear(); renderer.render(scene, vc); renderer.setRenderTarget(null);
    H.mirrors.forEach(o => o.mesh.visible = true); me.visible = mv;
  }

  /* ---------------- 界面:提示、气泡 ---------------- */
  const bubble = $('bubble');
  let toastT = null;
  function toast(s, ms) { const e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms || 2600); }
  function card(html) { $('cardin').innerHTML = html; $('card').hidden = false; }
  $('card').onclick = e => { if (e.target.id === 'card' || e.target.classList.contains('x')) $('card').hidden = true; };

  /* 机器人遥控器面板 */
  let minutes = 7;
  function renderRobotPanel() {
    const R = robot, t = R.task ? R.TASKS[R.task] : null, left = R.task ? Math.max(0, R.dur * 60 - (R.simT - R.t0)) : 0;
    $('rp').innerHTML = `<div class="hd">🤖 ${robotName} 遥控器 <button class="x" id="rpx">✕</button></div>
      <div class="row"><button id="rpow" class="${R.on ? 'on' : ''}">⏻ ${R.on ? '关机' : '开机'}</button>
      <span class="bat"><i style="width:${R.bat.toFixed(0)}%;background:${R.bat < 10 ? '#e53935' : R.bat < 30 ? '#fb8c00' : '#43a047'}"></i></span> ${R.bat.toFixed(0)}% ${R.pose === 'charge' ? '⚡充电中' : ''}</div>
      <div class="modes">${Object.entries(R.TASKS).map(([k, v]) => `<button data-m="${k}" class="${R.task === k ? 'on' : ''}">${v.icon}<br>${v.zh}</button>`).join('')}</div>
      <div class="row">时长 <input id="rmin" type="range" min="1" max="30" value="${minutes}"> <b>${minutes}</b> 分钟</div>
      <div class="row st">${t ? `当前:${t.icon}${t.zh} · ${left === Infinity ? '' : '剩余 ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0')} <button id="rstop">⏹ 停止</button>` : R.on ? '待机中,选一个模式吧' : '已关机'}</div>`;
    $('rpx').onclick = () => $('rp').hidden = true;
    $('rpow').onclick = () => { robot.power(); renderRobotPanel(); };
    $('rmin').oninput = e => { minutes = +e.target.value; e.target.nextElementSibling.textContent = minutes; };
    $('rp').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (!robot.on) robot.power(true); setTimeout(() => { robot.start(b.dataset.m, minutes); renderRobotPanel(); }, robot.on ? 0 : 900); });
    const st = $('rstop'); if (st) st.onclick = () => { robot.halt(); renderRobotPanel(); };
  }
  setInterval(() => { if (!$('rp').hidden && !document.activeElement.matches('#rmin')) renderRobotPanel(); }, 1000);
  /* 电视遥控器 */
  function renderTVPanel() {
    $('tp').innerHTML = `<div class="hd">📺 电视遥控器 <button class="x" id="tpx">✕</button></div>
      <div class="row"><button id="tvpow" class="${tvOn ? 'on' : ''}">⏻ ${tvOn ? '关' : '开'}</button> <button id="chm">CH −</button> <button id="chp">CH +</button></div>
      <div class="modes">${HouseContent.TV.CH.map((c, i) => `<button data-c="${i}" class="${tvCh === i && tvOn ? 'on' : ''}">${i + 1}<br>${c.n}</button>`).join('')}</div>
      <div class="films"><b>本地经典电影片单</b>${HouseContent.films().map(f => `<p><b>${f[0]}</b>(${f[1]},${f[2]})<br>${f[3]}</p>`).join('')}<small>电视画面为原创动画示意,不播放原片。</small></div>`;
    $('tpx').onclick = () => $('tp').hidden = true;
    $('tvpow').onclick = () => setTV(!tvOn);
    $('chm').onclick = () => { tvCh = (tvCh + 3) % 4; if (!tvOn) setTV(true); else renderTVPanel(); };
    $('chp').onclick = () => { tvCh = (tvCh + 1) % 4; if (!tvOn) setTV(true); else renderTVPanel(); };
    $('tp').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { tvCh = +b.dataset.c; if (!tvOn) setTV(true); else renderTVPanel(); });
  }
  /* 音乐 */
  function renderMusic() {
    const cur = HouseContent.Tune.cur();
    $('mp').innerHTML = `<div class="hd">🎵 音乐 <button class="x" id="mpx">✕</button></div>` + HouseContent.Tune.LIST().map(s => `<button class="song ${cur && cur.id === s.id ? 'on' : ''}" data-s="${s.id}">${cur && cur.id === s.id ? '⏸' : '▶'} ${s.n}<small>${s.who}</small></button>`).join('') + `<small>全部用浏览器实时合成。德沃夏克、贝多芬和民谣都已进入公有领域;《海边奔跑》是本站原创。</small>`;
    $('mpx').onclick = () => $('mp').hidden = true;
    $('mp').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const c = HouseContent.Tune.cur(); if (c && c.id === b.dataset.s) HouseContent.Tune.stop(); else { if (robot.task === 'piano') robot.stopTask(); HouseContent.Tune.play(b.dataset.s, null, true); } renderMusic(); });
  }
  $('musicbtn').onclick = () => { $('mp').hidden = !$('mp').hidden; renderMusic(); };
  $('bookbtn').onclick = () => openShelf();
  $('robotbtn').onclick = () => { $('rp').hidden = !$('rp').hidden; renderRobotPanel(); };

  /* 书:点书架上的一本就拿下来看;也可以在书架界面里按类别挑 */
  const slide = (b, out) => { const o = books.find(x => x.b === b); if (o) { o.out = out; o.m.position.z = o.home.z + (out ? 0.16 : 0); } };
  function openShelf(b) {
    Bookshelf.open({ city: cityId, name: cityName, ui: 'zh', onTake: x => slide(x, true), onBack: x => slide(x, false),
      robots: [{ name: robotName, read(x) { const off = !robot.on; if (off) robot.power(true); robot.wantBook = x; setTimeout(() => robot.start('read', minutes), off ? 900 : 50); toast(`🤖 ${robotName}去书房拿《${CityBooks.title(x, 'zh')}》,坐下来读给你听`); } }] });
    if (b) Bookshelf.show(b);
  }

  /* ---------------- 点击物品 ---------------- */
  const ray = new T.Raycaster(), mouse = new T.Vector2();
  function pick(ev) {
    const r = canvas.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const targets = H.items.concat([robot.g, bird.g]).filter(o => { let v = true; o.traverseAncestors(a => { if (!a.visible) v = false; }); return v && o.visible; });
    const hits = ray.intersectObjects(targets, true).filter(h => h.distance < (view === 'god' ? 60 : 6));
    // 墙挡住的不算
    const wallHit = ray.intersectObjects([H.groups[1], H.groups[2]], true).find(h => !itemOf(h.object) && h.object.material && !h.object.material.transparent);
    const h = hits[0]; if (!h) return null; if (wallHit && wallHit.distance < h.distance - 0.05 && view !== 'god') return null;
    return { h, it: itemOf(h.object) };
  }
  function itemOf(o) { while (o) { if (o.userData.item) return o.userData.item; if (o === robot.g) return { kind: 'robot' }; if (o === bird.g) return { kind: 'bird' }; o = o.parent; } return null; }
  function interact(p) {
    const it = p.it, k = it.kind;
    if (k === 'curtain') { const cu = it.cu; HouseBuild.setCurtain(cu, cu.open > 0.5 ? 0.06 : 1); toast(cu.sheer ? '白纱窗帘(按住左右拖动可以拉开或拉上)' : '窗帘(按住左右拖动可以拉开或拉上)'); }
    else if (k === 'tv') setTV(!tvOn);
    else if (k === 'tvremote') { $('tp').hidden = false; renderTVPanel(); }
    else if (k === 'robotremote') { $('rp').hidden = false; renderRobotPanel(); }
    else if (k === 'robot') { let o = p.h.object, sw = false; while (o) { if (o === robot.P.sw) sw = true; o = o.parent; } if (sw) { robot.power(); toast('🔘 背后的电源开关'); } else { $('rp').hidden = false; renderRobotPanel(); } }
    else if (k === 'book') openShelf(it.book);
    else if (k === 'shelf') openShelf();
    else if (k === 'painting') { const pt = HouseContent.painting(); card(`<button class="x">✕</button><h3>🖼 ${pt.n}</h3><p><b>${pt.a}</b> · ${pt.y}</p><p>${pt.i}</p><small>墙上是本站程序画的示意图,不是原作照片。</small>`); }
    else if (k === 'clock') { const t = HouseContent.localTime(); card(`<button class="x">✕</button><h3>🕰 挂钟</h3><p>${cityName}当地时间 <b>${String(t.h).padStart(2, '0')}:${String(t.m).padStart(2, '0')}</b>(时区 ${L.tz})</p><p>${HouseContent.greet()}!</p><small>屋外天色和这个时间同步:晚上会天黑、开灯。</small>`); }
    else if (k === 'scroll') card(`<button class="x">✕</button><h3>挂轴 · 一期一会</h3><p>茶道用语:每一次相会都只有一次,要用心对待。挂在和室的"床之间"(壁龛)里。</p>`);
    else if (k === 'fridge') { H.fridge.open = H.fridge.open ? 0 : 1; toast(H.fridge.open ? '🧊 打开冰箱:有蔬菜、鸡蛋、牛奶、肉' : '关上冰箱门,省电'); }
    else if (k === 'cloth') { const c = p.h.object.parent.userData.item ? p.h.object.parent : p.h.object; const g = c.userData.item ? c : c.parent; if (!g.userData.out) { g.position.set(1.9 + Math.random() * 1.0, F2 + 0.7, 6.6 + Math.random() * 1.2); g.rotation.set(-Math.PI / 2, 0, Math.random()); g.userData.out = true; toast('👕 把衣服拿出来放到床上了。让机器人"收拾"会挂回去'); } else { g.position.copy(g.userData.item.home); g.rotation.set(0, 0, 0); g.userData.out = false; } }
    else if (k === 'laptop') HouseExtra.laptop();
    else if (k === 'mirror') toast('🪞 镜子:用第一视角走到镜子前面,就能看到自己');
    else if (k === 'piano') openPiano();
    else if (k === 'cage' || k === 'bird') card(`<button class="x">✕</button><h3>🐦 玄凤鹦鹉(黄化)</h3><p>原产澳大利亚,头上有会竖起来的冠羽,脸颊是橘红色的"腮红"。寿命 15–20 年,会模仿口哨和简单的话。</p><p>笼子里有一杯水、一盆谷子。现在:${{ cage: '在笼子里', fly: '在飞', perch: '停在' + (bird.perch ? bird.perch.n : '外面'), ride: '站在机器人身上' }[bird.state]}</p>
      <div class="row"><button id="bdoor">${bird.door ? '🔒 关笼门(先让它回来)' : '🔓 打开笼门'}</button> <button id="bfeed">🌾 加水加食物</button> <button id="brobot">🤖 飞到机器人身上</button></div>`), $('bdoor').onclick = () => { if (bird.door) { bird.goHome(); setTimeout(() => bird.setDoor(false), 3000); toast('小鸟飞回笼子'); } else { bird.setDoor(true); toast('🔓 笼门开了,小鸟一会儿会飞出来'); } $('card').hidden = true; }, $('bfeed').onclick = () => { toast('🌾 加满了新鲜的水和谷子'); HouseContent.Tune.chirp(3); }, $('brobot').onclick = () => { if (!robot.on) { toast('先打开机器人'); return; } if (robot.fl !== 1) { toast('机器人要在 1 楼'); return; } if (!bird.door) bird.setDoor(true); bird.invite(); $('card').hidden = true; };
  }
/** 坐到琴凳上弹琴:手机横屏全键盘,电脑在下半屏;上面是五线谱和简谱 */
  function openPiano() {
    $('card').hidden = true; if (window.ViCtl) ViCtl.release(true); if (robot.task === 'piano') robot.stopTask(); setWho('me'); const v0 = view; setView('first');   // 第一视角低头看琴键
    Object.assign(P, { x: 1.5, z: 6.0, fl: 1, y: heightAt(1.5, 6.0, 1), yaw: -Math.PI / 2, pitch: -0.45, pose: 'sit', hands: [0, 0] }); let n = 0;
    PianoStage.open({ title: '卡西欧 PX-760(88 键数码钢琴)', lang: 'zh', onKey(m, down) { H.pressKey(m, down); if (down) P.hands[m >= 60 ? 1 : 0] = Math.max(-0.35, Math.min(0.35, (m - (m >= 60 ? 72 : 48)) / 40)) + (n++ % 2) * 0.02; },
      robots: [{ name: robotName, play(id) { if (!robot.on) robot.power(true); robot.wantSong = id; setTimeout(() => robot.start('piano', minutes), 900); } }],
      onClose() { P.pose = null; P.eye = null; P.pitch = -0.05; setView(v0); } });
  }

  /* ---------------- 指针:拖动转视角 / 拖窗帘 / 点击 ---------------- */
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    const p = pick(e);
    drag = { x: e.clientX, y: e.clientY, moved: 0, p };
    if (p && p.it.kind === 'curtain') { const cu = p.it.cu, g = cu.g, a = g.localToWorld(V(0, 1.5, 0)).project(camera), b = g.localToWorld(V(1, 1.5, 0)).project(camera), r = canvas.getBoundingClientRect(); drag.cu = cu; drag.open0 = cu.open; drag.sx = (b.x - a.x) * r.width / 2; drag.sy = -(b.y - a.y) * r.height / 2; }
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    if (drag.cu) { const s2 = drag.sx * drag.sx + drag.sy * drag.sy; if (s2 > 1) { const d = (dx * drag.sx + dy * drag.sy) / s2; HouseBuild.setCurtain(drag.cu, drag.open0 - d * drag.cu.side / drag.cu.w); } return; }
    if (view === 'god') { orbit.th -= (e.movementX || 0) * 0.006; orbit.ph = Math.max(0.15, Math.min(1.45, orbit.ph - (e.movementY || 0) * 0.006)); }
    else { P.yaw -= (e.movementX || 0) * 0.005; P.pitch = Math.max(-1.2, Math.min(1.1, P.pitch - (e.movementY || 0) * 0.004)); }
  });
  canvas.addEventListener('pointerup', e => { if (drag && drag.moved < 6 && drag.p) interact(drag.p); drag = null; });
  canvas.addEventListener('wheel', e => { if (view === 'god') orbit.r = Math.max(6, Math.min(45, orbit.r * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });
  const KM = { ArrowUp: 'f', w: 'f', W: 'f', ArrowDown: 'b', s: 'b', S: 'b', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (KM[e.key]) { keys[KM[e.key]] = true; e.preventDefault(); } if (e.key === 'v' || e.key === 'V') cycleView(); if (e.key === '1') setWho('me'); if (e.key === '2') setWho('bird'); if (e.key === '3') setWho('robot'); });
  addEventListener('keyup', e => { if (KM[e.key]) keys[KM[e.key]] = false; });
  document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k; b.onpointerdown = e => { keys[k] = true; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) {} }; b.oncontextmenu = e => e.preventDefault(); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, () => keys[k] = false)); });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); document.addEventListener('visibilitychange', () => { for (const k in keys) keys[k] = false; });

  /* ---------------- 视角 ---------------- */
  const VIEWS = [['first', '👀 第一视角'], ['follow', '🎥 跟拍'], ['god', '🛰 上帝视角']];
  function cycleView() { const i = VIEWS.findIndex(v => v[0] === view); setView(VIEWS[(i + 1) % 3][0]); }
  function setView(v) { view = v; document.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); $('floors').hidden = v !== 'god'; applyFloor(); }
  function setWho(w) { who = w; P.pitch = P.pose ? P.pitch : -0.05; document.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('on', b.dataset.w === w)); if (w === 'robot' && !robot.on) toast('机器人还没开机:点餐桌上的遥控器,或点机器人身上'); if (w === 'bird') toast('🐦 小鸟视角' + (bird.state === 'cage' ? '(点笼子打开笼门,它就会飞出来)' : '')); }
  function applyFloor() {
    const god = view === 'god';
    H.groups.roof.visible = !god || godFloor === 'all';
    H.groups[2].visible = !god || godFloor !== '1';
    H.groups.ceil1.visible = !god || godFloor === 'all'; H.groups.ceil2.visible = !god || godFloor === 'all';
    if (god && godFloor === '1') orbit.ty = 1.0; else if (god && godFloor === '2') orbit.ty = F2 + 1;
  }
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => setView(b.dataset.v));
  document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => setWho(b.dataset.w));
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { godFloor = b.dataset.f; document.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); applyFloor(); });
  $('spd').onclick = () => { speed = speed === 1 ? 5 : speed === 5 ? 20 : 1; $('spd').textContent = '⏩ ' + speed + '×'; toast(speed === 1 ? '正常速度(机器人按真实时间干活)' : '快进 ' + speed + ' 倍'); };

  /* ---------------- 日夜 ---------------- */
  function daylight() {
    const t = HouseContent.localTime(), h = t.h + t.m / 60, k = Math.max(0, Math.min(1, (Math.sin((h - 6) / 12 * Math.PI) + 0.15) * 1.6));
    const sky = new T.Color(0x0b1430).lerp(new T.Color(0x9cd0f5), k); scene.background = sky;
    sun.intensity = 0.15 + 0.85 * k; hemi.intensity = 0.35 + 0.6 * k; amb.intensity = 0.2;
    const on = k < 0.35; H.lights.forEach(o => o.l.intensity = on ? 1.1 : 0.15); if (P.asleep) H.lights[P.bedLight ?? 4].l.intensity = 0.02;
    const a = (h - 6) / 12 * Math.PI; sun.position.set(-Math.cos(a) * 30, Math.max(5, Math.sin(a) * 30), 25);
    $('clk').textContent = '🕐 ' + String(t.h).padStart(2, '0') + ':' + String(t.m).padStart(2, '0') + ' ' + HouseContent.greet();
  }

  /* ---------------- 主循环 ---------------- */
  let last = performance.now(), dayT = 0, coverH = 0;
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    // 移动:我 / 受控机器人
    const fw = (keys.f ? 1 : 0) - (keys.b ? 1 : 0), tr = (keys.l ? 1 : 0) - (keys.r ? 1 : 0);
    if (who === 'robot' && robot.task === 'manual') robot.drive(fw, tr, dt);
    else if (who === 'me') {
      P.yaw += tr * dt * 1.9;
      if (fw && !PianoStage.isOpen() && (P.auto || P.pose) && window.ViCtl) ViCtl.release();
      if (fw && !P.pose) {
        const sp = 1.6 * dt * fw; let dx = Math.sin(P.yaw) * sp, dz = Math.cos(P.yaw) * sp;
        if (inStairs(P.x, P.z)) { dx = Math.sign(Math.sin(P.yaw) || -1) * Math.abs(sp); dz = (S.z0 + 0.5 - P.z) * Math.min(1, dt * 6); const tg = Math.sign(Math.sin(P.yaw) || -1) * Math.PI / 2 - P.yaw; P.yaw += Math.atan2(Math.sin(tg), Math.cos(tg)) * Math.min(1, dt * 4); }   // 在楼梯上:自动沿楼梯走、居中
        const r = move(P.x, P.z, P.x + dx, P.z + dz, P.fl, 0.24); P.x = r.x; P.z = r.z; P.fl = r.fl;
      }
      if (!P.auto) P.walk = fw ? P.walk + dt * 8 : 0;
    }
    const ty = heightAt(P.x, P.z, P.fl); P.y += (ty - P.y) * Math.min(1, dt * 12);
    me.position.set(P.x, P.y, P.z); me.rotation.y = P.yaw; CityModels.walkCrew(me, P.walk, P.walk ? 0.5 : 0); if (P.apply) P.apply();
    // 演员
    robot.update(dt, speed); bird.update(dt, speed);
    // 门:有人靠近就自动滑开
    const agents = [{ x: P.x, z: P.z, fl: P.fl }, { x: robot.x, z: robot.z, fl: robot.fl }];
    H.doors.forEach(d => { const near = agents.some(a => a.fl === d.fl && Math.hypot(a.x - d.x, a.z - d.z) < d.r); d.open += ((near ? 1 : 0) - d.open) * Math.min(1, dt * 5); d.g.position.x = d.base + (d.slideTo - d.base) * d.open; });
    // 冰箱门
    const fd = H.fridge.door; fd.rotation.y += ((H.fridge.open ? -1.7 : 0) - fd.rotation.y) * Math.min(1, dt * 6);
    // 洗衣机、蒸汽、钟
    if (washerOn) { H.washer.position.x = 10.0 + Math.sin(now / 30) * 0.006; }
    steam.forEach((s, i) => { s.visible = steamOn; if (steamOn) { const k = ((now / 1000 + i / 8) % 1); s.position.set(3.65 + Math.sin(i * 2 + now / 500) * 0.05, 1.05 + k * 0.6, 0.25); s.material.opacity = 0.4 * (1 - k); s.scale.setScalar(1 + k * 2); } });
    const lt = HouseContent.localTime(), sec = lt.s + lt.ms / 1000, mn = lt.m + sec / 60, hr = (lt.h % 12) + mn / 60;
    H.clock.s.rotation.z = sec / 60 * Math.PI * 2; H.clock.m.rotation.z = mn / 60 * Math.PI * 2; H.clock.h.rotation.z = hr / 12 * Math.PI * 2;
    // 电视
    if (tvOn && now - tvLast > 66) { tvLast = now; HouseContent.TV.draw(tvCtx, 512, 288, Math.max(0, now - tvT0) / 1000, HouseContent.TV.CH[tvCh].id, tvCh); tvTex.needsUpdate = true; }
    if ((dayT -= dt) < 0) { dayT = 5; daylight(); }
    // 相机
    me.visible = !(view === 'first' && who === 'me');
    if (view === 'god') {
      camera.position.set(orbit.tx + orbit.r * Math.sin(orbit.ph) * Math.sin(orbit.th), orbit.ty + orbit.r * Math.cos(orbit.ph), orbit.tz + orbit.r * Math.sin(orbit.ph) * Math.cos(orbit.th));
      camera.lookAt(orbit.tx, orbit.ty, orbit.tz);
    } else {
      let ex, ey, ez, yaw, pitch, fl;
      if (who === 'me') { [ex, ey, ez] = P.eye || [P.x, P.y + 1.58, P.z]; yaw = P.yaw; pitch = P.pitch; fl = P.fl; }
      else if (who === 'robot') { const hp = robot.P.head.localToWorld(V(0, 0.07, 0.09)); ex = hp.x; ey = hp.y; ez = hp.z; yaw = robot.h + robot.P.head.rotation.y; pitch = -robot.P.head.rotation.x * 0.8 + P.pitch * 0.5; fl = robot.fl; }
      else { const bp = bird.g.position; ex = bp.x; ey = bp.y + 0.2; ez = bp.z; yaw = bird.g.rotation.y; pitch = -0.15 + P.pitch * 0.5; fl = bird.fl; }
      const fx = Math.sin(yaw) * Math.cos(pitch), fy = Math.sin(pitch), fz = Math.cos(yaw) * Math.cos(pitch);
      if (view === 'first') { camera.position.set(ex + fx * (who === 'robot' ? 0.02 : 0.05), ey, ez + fz * 0.05); camera.lookAt(ex + fx * 5, ey + fy * 5, ez + fz * 5); }
      else {
        const back = who === 'bird' ? 0.7 : P.pose && who === 'me' ? 2.5 : 2.0, up = who === 'bird' ? 0.15 : 0.5;
        let cx = ex - Math.sin(yaw) * back, cz = ez - Math.cos(yaw) * back;
        const k = rayWall(ex, ez, cx, cz, fl); if (k < 1) { cx = ex + (cx - ex) * Math.max(0.05, k - 0.08); cz = ez + (cz - ez) * Math.max(0.05, k - 0.08); }
        camera.position.set(cx, ey + up, cz); camera.lookAt(ex + fx * 2, ey + fy * 2 - 0.1, ez + fz * 2);
      }
    }
    // 钢琴台打开时(电脑),把画面中心移到没被挡住的上半部分
    const cover = PianoStage.isOpen() ? document.getElementById('ps').offsetHeight : 0; if (cover !== coverH) { coverH = cover; if (cover && cover < innerHeight * 0.9) camera.setViewOffset(innerWidth, innerHeight, 0, cover / 2 - 32, innerWidth, innerHeight); else camera.clearViewOffset(); }
    camera.updateMatrixWorld();
    // 镜子
    H.mirrors.forEach(renderMirror);
    renderer.render(scene, camera);
    // 机器人气泡
    if (robot.bubbleT > 0) { const p = robot.P.head.localToWorld(V(0, 0.3, 0)).project(camera); const vis = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 && camera.position.distanceTo(robot.g.position) < 12; bubble.hidden = !vis; if (vis) { bubble.style.left = ((p.x + 1) / 2 * innerWidth) + 'px'; bubble.style.top = ((1 - p.y) / 2 * innerHeight) + 'px'; } } else bubble.hidden = true;
    if (subtitleT > 0 && (subtitleT -= dt) <= 0) $('sub').hidden = true;
    $('rbat').textContent = robot.on ? `🔋 ${robot.bat.toFixed(0)}%${robot.task ? ' ' + robot.TASKS[robot.task].icon : ''}${robot.pose === 'charge' ? '⚡' : ''}` : '🤖 关机';
    requestAnimationFrame(frame);
  }
  if (H.tv && robot.no) { /* 语音遥控:说"知行5号"加动作 */ Voice.init({ robots: () => [robot], lang: L.lang, ui: 'zh', minutes: () => minutes }); }
  setView('first'); setWho('me'); daylight();
  requestAnimationFrame(frame);
  setTimeout(() => robot.enter(), 900);   // 开机、问候、自由活动
  window.House = { inStairs, card, toast, blocked, me, scene, robots: [robot], openPiano, openShelf, relight: () => { dayT = 0; }, get speed() { return speed; }, get who() { return who; }, get godFloor() { return godFloor; }, pick: (x, y) => { const r = pick({ clientX: x, clientY: y }); return r && r.it.kind; }, P, robot, bird, H, setView, setWho, move, heightAt, orbit, world, setTV, set speed(v) { speed = v; }, get view() { return view; } };
})();
