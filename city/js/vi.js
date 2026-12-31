/**
 * city/js/vi.js — 东京住宅里的人 Vi:按日记里的"日期 + 时间 + 地点 + 动作"安排
 * 依赖:house.js、house-extra.js(window.House、HouseExtra)、house-actors.js(走路路线)
 * 数据:公开仓库 zhixing101/Anna 的 3_act.txt,打开页面时读一次,之后每 5 分钟再读;读不到就用下面的 SAVED。
 * 只识别并显示"时间、房间、动作"三样,日记里的其他内容不显示、不保存。
 * 能识别的写法(房间写在时间后面):
 *   Z026/12/31(四)                    日期行,Z026 = 2026 年;Z02X 是模板,跳过
 *   00:30 五大同,看 伊甸园之东,4集      → 二楼靠西的大卧室,拿笔记本电脑看《伊甸园之东》第 4 集
 *   04:30 五大同, 睡下                  → 在大卧室睡觉
 *   05:07 梦,五大同,…                  → 在大卧室,刚做完梦(不显示梦的内容)
 *   05:30 五成都,梦,…                  → 五成都 = 二楼小卧室
 *   18:10 五大竹,吃鸡蛋饼,…            → 五大竹 = 厨房;吃东西、做饭
 *   只写了房间、没有认出动作               → 在那个房间休息(不显示后面写的内容)
 * 没有日程的时间:从 FREE 里随机挑事做(看书、弹琴、看电视、做饭、洗衣晾衣、逗小鸟……);你按方向键就由你控制,停下两分钟后 Vi 自己继续。
 * 新增房间:在 PLACE 里加一项。新增动作:在 action() 里加识别,在 KIND 和 applyPose() 里加做法。
 */
const Vi = (function () {
  const T = THREE, $ = id => document.getElementById(id), HS = () => window.House, F2 = 2.9;
  const SRC = 'https://raw.githubusercontent.com/zhixing101/Anna/master/Documentation/6_per/Z0241119_Vi/3_act.txt', PAGE = 'https://github.com/zhixing101/Anna/blob/master/Documentation/6_per/Z0241119_Vi/3_act.txt';
  // 床:x 床中线,hip 坐着时胯的 [z, 高],lie 躺下时脚的 z,head 枕头 z,side 下床站的地方,yaw 跟拍角度,light 房间灯的编号
  const BIG = { x: 2.4, hip: [6.62, F2 + 0.67], lie: 8.02, head: 6.5, side: [3.5, 6.9], node: 'bigMid', yaw: -2.25, light: 4, quilt: [7.48, 2.6, 0x8fb3d9], foot: [3.02, 8.0] };
  const SMALL = { x: 10.8, hip: [5.52, F2 + 0.65], lie: 6.86, head: 5.32, side: [9.9, 6.0], node: 'smallMid', yaw: 2.35, light: 5, quilt: [6.32, 2.25, 0xf3b6cc], foot: [11.12, 6.75] };
  const PLACE = { 大同: { n: '二楼靠西的大卧室', bed: BIG }, 成都: { n: '二楼小卧室', bed: SMALL }, 大竹: { n: '厨房', spot: { eat: ['aisle', 3.0, 1.14], cook: ['stove', 3.9, 1.05], stay: ['aisle', 2.6, 1.14] } },
    书房: { n: '书房', spot: { stay: ['desk', 10.1, 1.45, 2] } }, 客厅: { n: '客厅', spot: { tv: ['sofaFront', 9.05, 6.4], bird: ['cage', 10.6, 8.0], stay: ['livWin', 8.6, 8.5] } }, 和室: { n: '和室', spot: { stay: ['bench', 1.2, 6.0] } }, 洗衣: { n: '洗衣机旁', spot: { stay: ['washer', 9.3, 1.3] } }, 阳台: { n: '二楼阳台', spot: { stay: ['bal1', 3.4, 9.5, 2] } } };
  const DIARY = ['大同', '成都', '大竹'];   // 日记里会写到的房间
  // 没有日程时随机做的事:[房间, 动作, 名称, 分钟, 什么时候可以做]
  const FREE = [['书房', 'read', '', 3], ['和室', 'piano', '', 2, () => navigator.userActivation && navigator.userActivation.hasBeenActive && !HouseContent.Tune.cur()], ['客厅', 'tv', '', 3], ['客厅', 'bird', '', 1], ['客厅', 'stay', '', 1], ['大竹', 'cook', '', 2.5, () => !['cook', 'dish'].includes(H.robot.task)], ['大竹', 'eat', '水果', 1.5], ['洗衣', 'laundry', '', 1, () => H.robot.task !== 'laundry'], ['大同', 'stay', '', 2]];
  const ROOM = Object.fromEntries(DIARY.map(k => [k, PLACE[k].n])), MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
  const SAVED = 'Z026/12/31\n00:30 大同,看 伊甸园之东,4集\n01:30 大同,看 伊甸园之东,5集\n02:30 大同,看 伊甸园之东,6集\n03:30 大同,看 伊甸园之东,7集\n04:30 大同,睡下\nZ026/12/30\n21:30 大同,看 伊甸园之东,1集\n22:30 大同,看 伊甸园之东,2集\n23:30 大同,看 伊甸园之东,3集';

  /* ---------------- 1. 识别记录 ---------------- */
  function action(rest) {
    const w = /看\s*[《]?\s*([^，,、。》]+?)\s*[》]?\s*[，,、\s]\s*第?\s*(\d+)\s*集/.exec(rest); if (w) return { kind: 'watch', title: w[1], ep: +w[2] };
    if (/睡下|睡觉|就寝|入睡/.test(rest)) return { kind: 'sleep' };
    if (/(^|[，,、\s])梦/.test(rest)) return { kind: 'dream' };
    const e = /(?:^|[，,、\s])(?:吃|喝)\s*([^，,、。\s]{1,8})/.exec(rest); if (e) return { kind: 'eat', title: e[1] };
    if (/做饭|煮|炒|做菜|烧菜/.test(rest)) return { kind: 'cook' };
    return { kind: 'stay' };
  }
  /** 全文 → [{ t(东京时间的毫秒数), day:'12/31', hm:'00:30', room, kind, title, ep }],按时间排好 */
  function parse(text) {
    let d = null; const out = [];
    text.split(/\r?\n/).forEach(l => {
      const h = /^\s*Z0(\d\d|\d?X)\s*[/／]\s*(\d{1,2})\s*[/／]\s*(\d{1,2})/i.exec(l); if (h) { d = /X/i.test(h[1]) ? null : [2000 + +h[1], +h[2], +h[3]]; return; }
      if (/^\s*Z0/.test(l)) { d = null; return; }
      const m = /^\s*(\d{1,2})\s*[:\uff1a]\s*(\d[\dxX])\s*(.*)$/.exec(l); if (!m || !d || +m[1] > 23) return;
      const head = m[3].split(/[，,、\s]+/).filter(Boolean).slice(0, 2), room = Object.keys(ROOM).find(k => head.some(x => x.replace(/^五/, '') === k)); if (!room) return;
      const a = action(m[3]), mi = +m[2].replace(/x/gi, '0'); if (mi > 59) return;
      out.push({ t: Date.UTC(d[0], d[1] - 1, d[2], +m[1], mi), day: `${d[1]}/${d[2]}`, hm: m[1].padStart(2, '0') + ':' + String(mi).padStart(2, '0'), room, ...a });
    });
    return out.sort((a, b) => a.t - b.t);
  }
  let recs = parse(SAVED), fetched = null, failed = false;
  /** 每条记录持续多久:到下一条为止;看剧最多 1 小时,睡觉最多 8 小时,做梦之后 40 分钟 */
  const lenOf = i => { const r = recs[i], n = recs[i + 1], max = r.kind === 'watch' ? HOUR : r.kind === 'sleep' ? 8 * HOUR : r.kind === 'stay' ? 30 * MIN : 40 * MIN; return n ? Math.min(max, n.t - r.t) : max; };
  const nowJ = () => Date.now() + 9 * HOUR;
  /** 某个时刻 Vi 在做什么:先找当天的记录;没有就参照最近一次作息的同一时刻 */
  function at(t) {
    const hit = x => { for (let i = recs.length - 1; i >= 0; i--) if (recs[i].t <= x) return x < recs[i].t + lenOf(i) ? { ...recs[i], from: recs[i].t, len: lenOf(i) } : null; return null; };
    const live = hit(t); if (live) return { ...live, live: true }; if (!recs.length) return null;
    let a = recs.length - 1; while (a > 0 && recs[a].t - recs[a - 1].t <= 6 * HOUR) a--;          // 最近一次连续的作息
    const t0 = recs[a].t, t1 = recs[recs.length - 1].t + lenOf(recs.length - 1), n = Math.ceil((t - t1) / DAY + 1e-9); if (n < 1) return null; const x = t - n * DAY;
    if (x < t0) return null; const h = hit(x); return h ? { ...h, from: h.from + n * DAY, live: false, ref: `${recs[a].day}–${recs[recs.length - 1].day}` } : null;
  }
  const actName = r => ({ watch: `用笔记本电脑看《${r.title}》第 ${r.ep} 集`, sleep: '睡觉', dream: '刚做完梦,还躺着', eat: `吃${r.title}`, cook: '做饭', stay: '休息', read: '看书', piano: '弹钢琴', tv: '看电视', bird: '逗小鸟', laundry: '洗衣服', hang: '晾衣服' })[r.kind];
  // 每种动作在床上 / 厨房里用的姿势
  const KIND = r => PLACE[r.room].bed ? { watch: 'lap', sleep: 'lie', dream: 'lie' }[r.kind] || 'rest' : { eat: 'eat', cook: 'cook', read: 'study', piano: 'sit', tv: 'sofa', laundry: 'wash', hang: 'hang' }[r.kind] || 'idle';

  /* ---------------- 2. 名字牌、被子、电脑画面 ---------------- */
  function tag(text, bg) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d'); g.font = 'bold 42px system-ui, sans-serif'; const w = Math.min(248, g.measureText(text).width + 36);
    g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(128 - w / 2, 6, w, 60, 18) : g.rect(128 - w / 2, 6, w, 60); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 38);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(0.5, 0.14, 1); return s;
  }
  let BED = BIG, dish, bookM;
  let H, P, me, scene, viTag, zTag, dTag, quilt, glow, eyes = [], shoes = [], cv, cx, tex, scr, scrMat0, home, lapScr;
  function setup() {
    H = HS(); P = H.P; me = H.me; scene = H.scene;
    viTag = tag('Vi', 'rgba(229,57,53,0.92)'); scene.add(viTag); zTag = tag('💤 Zzz', 'rgba(30,63,176,0.8)'); scene.add(zTag); dTag = tag('💭', 'rgba(90,100,130,0.7)'); scene.add(dTag);
    H.robots.forEach(r => { r.tag = tag(Robots.name(r.no, 'zh'), 'rgba(30,63,176,0.92)'); scene.add(r.tag); });
    quilt = new T.Mesh(new T.CapsuleGeometry(0.2, 1.15, 6, 20), new T.MeshLambertMaterial({ color: 0x8fb3d9 })); quilt.rotation.x = Math.PI / 2; quilt.scale.set(2.6, 1, 0.95); quilt.position.set(2.4, F2 + 0.62, 7.48); quilt.visible = false; scene.add(quilt);
    dish = new T.Group(); dish.add(new T.Mesh(new T.CylinderGeometry(0.13, 0.09, 0.02, 24), new T.MeshLambertMaterial({ color: 0xffffff })), new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.018, 20), new T.MeshLambertMaterial({ color: 0xf2c14e }))); dish.children[1].position.y = 0.018; dish.position.set(3.0, 0.935, 1.72); dish.visible = false; scene.add(dish);
    bookM = new T.Group(); [-1, 1].forEach(k => { const c = new T.Mesh(new T.BoxGeometry(0.15, 0.008, 0.21), new T.MeshLambertMaterial({ color: 0x1e5a8a })), w = new T.Mesh(new T.BoxGeometry(0.14, 0.01, 0.2), new T.MeshLambertMaterial({ color: 0xfdf8ea })); c.position.x = w.position.x = k * 0.072; c.rotation.z = w.rotation.z = k * 0.16; w.position.y = 0.007; bookM.add(c, w); }); bookM.position.set(10.1, F2 + 0.98, 0.72); bookM.rotation.x = -0.75; bookM.rotation.y = Math.PI; bookM.visible = false; scene.add(bookM);
    glow = new T.PointLight(0xbfd8ff, 0, 4, 1.6); glow.position.set(2.4, F2 + 1.05, 6.95); scene.add(glow);
    me.userData.head.children.forEach(o => { const r = o.geometry && o.geometry.parameters && o.geometry.parameters.radius; if (r === 0.017) eyes.push(o); });
    [me.userData.kneeL, me.userData.kneeR].forEach(k => shoes.push(k.children[k.children.length - 1]));
    lapScr = H.H.laptopScr; scrMat0 = lapScr.material; cv = document.createElement('canvas'); cv.width = 512; cv.height = 330; cx = cv.getContext('2d'); tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; scr = new T.MeshBasicMaterial({ map: tex });
    const l = H.H.laptop; home = { p: l.position.clone(), r: l.rotation.y };
    P.apply = applyPose;
  }
  /** 电脑画面:原创的风景动画(萨利纳斯河谷的意象:山、麦田、橡树、兄弟俩),不是剧集画面 */
  function drawShow(r, now) {
    const g = cx, W = 512, HH = 330, t = now / 1000, k = Math.max(0, Math.min(1, r.p)), warm = (r.ep || 1) % 3;
    const sk = g.createLinearGradient(0, 0, 0, 200); [['#f6b26b', '#fde7c0'], ['#7fb7e6', '#e8f3fb'], ['#394a7a', '#e39a72']][warm].forEach((c, i) => sk.addColorStop(i, c)); g.fillStyle = sk; g.fillRect(0, 0, W, HH);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(380 - Math.sin(t / 20) * 30, 92, 26, 0, 7); g.fill();
    for (const [y, a, c, s] of [[150, 34, '#8a7a9c', 0.012], [180, 22, '#6f7f5a', 0.02]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, HH); for (let x = 0; x <= W; x += 8) g.lineTo(x, y - Math.abs(Math.sin(x * s + y) * a) - Math.sin(x * s * 2.7) * 6); g.lineTo(W, HH); g.fill(); }
    g.fillStyle = '#d9b44a'; g.fillRect(0, 205, W, HH); g.strokeStyle = '#b98f2f'; for (let i = 0; i < 90; i++) { const x = (i * 37) % W, y = 215 + (i * 53) % 100, w = Math.sin(t * 1.5 + x * 0.03) * 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - 8, x + w, y - 16); g.stroke(); }
    g.fillStyle = '#4b3524'; g.fillRect(96, 132, 14, 84); g.fillStyle = '#4c6b35'; for (const [x, y, r2] of [[103, 118, 38], [74, 134, 26], [134, 134, 28], [103, 92, 26]]) { g.beginPath(); g.arc(x + Math.sin(t + x) * 1.5, y, r2, 0, 7); g.fill(); }
    const px = 250 + Math.sin(t / 6) * 60; for (const [dx, c, h] of [[0, '#2b2b33', 44], [34, '#5b3a2a', 40]]) { const st = Math.sin(t * 3 + dx) * 5, x = px + dx; g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 238 - h * 0.45); g.lineTo(x - st, 240); g.moveTo(x, 238 - h * 0.45); g.lineTo(x + st, 240); g.stroke(); g.fillStyle = c; g.fillRect(x - 6, 238 - h, 12, h * 0.6); g.beginPath(); g.arc(x, 238 - h - 7, 7, 0, 7); g.fill(); } g.lineWidth = 1;
    g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(0, HH - 58, W, 58); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = 'bold 24px serif'; g.fillText(`${r.title}  第 ${r.ep} 集`, 14, HH - 28); g.font = '13px sans-serif'; g.textAlign = 'right'; const mn = Math.floor(k * r.len / MIN); g.fillText(`${mn} / ${Math.round(r.len / MIN)} 分钟`, W - 14, HH - 30); g.fillText('原创动画示意', W - 14, 18);
    g.fillStyle = '#555'; g.fillRect(14, HH - 14, W - 28, 5); g.fillStyle = '#e50914'; g.fillRect(14, HH - 14, (W - 28) * k, 5); tex.needsUpdate = true;
  }

  /* ---------------- 3. 动作 ---------------- */
  let auto = false, now = null, demo = null, q = [], doing = '';
  const inBedP = p => p === 'lap' || p === 'lie' || p === 'rest';
  /** 摆姿势(house.js 每帧在走路动画之后调用) */
  function applyPose() {
    const u = me.userData, p = P.pose, bed = inBedP(p); shoes.forEach(s => s.visible = !bed); eyes.forEach(e => e.scale.y = p === 'lie' ? 0.15 : 1); quilt.visible = p === 'lie'; dish.visible = p === 'eat'; bookM.visible = p === 'study'; P.eye = null; if (!p) { me.rotation.x = 0; u.upper.rotation.x = 0; u.armL.rotation.z = u.armR.rotation.z = 0; return; }
    const tm = performance.now() / 1000; me.rotation.x = 0; const [bz, by] = BED.hip;
    if (p === 'lap' || p === 'rest') {
      me.position.set(BED.x, by - 0.846, bz); me.rotation.y = 0; u.legL.rotation.x = u.legR.rotation.x = -1.56; u.kneeL.rotation.x = u.kneeR.rotation.x = 0.12; u.upper.rotation.x = -0.16; u.upper.position.y = 0.95 + Math.sin(tm * 1.4) * 0.003;
      if (p === 'lap') { const ty = Math.sin(tm * 0.35) > 0.82 ? Math.sin(tm * 11) * 0.05 : 0; u.armL.rotation.set(-0.72, 0, 0.12); u.armR.rotation.set(-0.72 + ty, 0, -0.12); u.elbowL.rotation.x = u.elbowR.rotation.x = -0.75; }
      else { u.armL.rotation.set(-0.5, 0, 0.16); u.armR.rotation.set(-0.5, 0, -0.16); u.elbowL.rotation.x = u.elbowR.rotation.x = -0.5; }
      u.head.rotation.x = p === 'lap' ? 0.3 + Math.sin(tm * 0.5) * 0.03 : Math.sin(tm * 0.4) * 0.06; P.eye = [BED.x, by + 0.7, bz + 0.04];
    } else if (p === 'lie') {
      me.position.set(BED.x, F2 + 0.7, BED.lie); me.rotation.set(-Math.PI / 2, 0, 0); u.legL.rotation.x = u.legR.rotation.x = u.kneeL.rotation.x = u.kneeR.rotation.x = 0; u.upper.rotation.x = 0.06; u.armL.rotation.set(-0.15, 0, -0.06); u.armR.rotation.set(-0.15, 0, 0.06); u.elbowL.rotation.x = u.elbowR.rotation.x = -0.2; u.head.rotation.x = 0.12; quilt.scale.z = 0.95 + Math.sin(tm * 1.3) * 0.03; P.eye = [BED.x, F2 + 0.95, BED.head + 0.1];
    } else if (p === 'eat') {   // 站在半岛台前吃东西:右手送到嘴边
      const k = Math.max(0, Math.sin(tm * 1.6)); me.position.set(P.x, P.y, P.z); me.rotation.y = 0; u.armL.rotation.set(-0.75, 0, 0.1); u.elbowL.rotation.x = -0.5; u.armR.rotation.set(-0.7 - k * 0.35, 0, 0.12 * k); u.elbowR.rotation.x = -0.6 - k * 1.45; u.upper.rotation.x = 0.06; P.eye = [P.x, P.y + 1.56, P.z + 0.05];
    } else if (p === 'cook') {   // 站在灶台前翻炒
      me.position.set(P.x, P.y, P.z); me.rotation.y = Math.PI; u.armL.rotation.set(-0.7, 0, 0.1); u.elbowL.rotation.x = -0.7; u.armR.rotation.set(-0.95 + Math.sin(tm * 5) * 0.12, Math.cos(tm * 5) * 0.15, -0.05); u.elbowR.rotation.x = -0.6; u.upper.rotation.x = 0.08; P.eye = [P.x, P.y + 1.56, P.z - 0.05];
    } else if (p === 'study' || p === 'sofa') {   // 书桌前看书 / 沙发上看电视
      const st = p === 'study'; me.position.set(st ? 10.1 : 8.36, (st ? F2 + 0.53 : 0.57) - 0.846, st ? 1.12 : 6.4); me.rotation.y = st ? Math.PI : Math.PI / 2; u.legL.rotation.x = u.legR.rotation.x = -1.45; u.kneeL.rotation.x = u.kneeR.rotation.x = 1.4; u.upper.rotation.x = st ? 0.08 : -0.12; u.armL.rotation.set(st ? -0.85 : -0.5, 0, st ? 0.16 : 0.05); u.armR.rotation.set(st ? -0.85 : -0.5, 0, st ? -0.16 : -0.05); u.elbowL.rotation.x = u.elbowR.rotation.x = st ? -0.75 : -0.55; P.eye = st ? [10.1, F2 + 1.26, 1.05] : [8.44, 1.32, 6.4];
    } else if (p === 'wash' || p === 'hang') {
      const h = p === 'hang'; me.position.set(P.x, P.y, P.z); me.rotation.y = h ? 0 : Math.PI / 2; u.armL.rotation.set(h ? -2.5 : -0.95 + Math.sin(tm * 3) * 0.1, 0, 0); u.armR.rotation.set(h ? -2.5 : -0.95 - Math.sin(tm * 3) * 0.1, 0, 0); u.elbowL.rotation.x = u.elbowR.rotation.x = h ? -0.2 : -0.35; u.upper.rotation.x = h ? -0.05 : 0.3; P.eye = [P.x, P.y + 1.56, P.z];
    } else if (p === 'idle') {
      me.position.set(P.x, P.y, P.z); me.rotation.y = P.face || 0; u.armL.rotation.set(-0.9, 0, -0.12); u.armR.rotation.set(-0.9, 0, 0.12); u.elbowL.rotation.x = u.elbowR.rotation.x = -1.0; u.head.rotation.y = Math.sin(tm * 0.5) * 0.4; P.eye = [P.x, P.y + 1.56, P.z + 0.05];
    } else if (p === 'sit') {   // 坐在琴凳上弹琴
      me.position.set(1.12, 0.36 - 0.846, 6.0); me.rotation.y = -Math.PI / 2; u.legL.rotation.x = u.legR.rotation.x = -1.35; u.kneeL.rotation.x = u.kneeR.rotation.x = 1.35 * 0.9; u.upper.rotation.x = 0.08;
      const k = P.hands || [0, 0]; u.armL.rotation.set(-1.0, 0, 0.1 + k[0]); u.armR.rotation.set(-1.0, 0, -0.1 + k[1]); u.elbowL.rotation.x = u.elbowR.rotation.x = -0.45; P.eye = [1.24, 1.22, 6.0];
    }
    if (!bed) u.head.rotation.x = p === 'study' ? 0.4 : p === 'hang' ? -0.3 : ['idle', 'sofa'].includes(p) ? 0 : 0.25; if (p !== 'idle') u.head.rotation.y = 0;
  }
  const lapHome = () => { const l = H.H.laptop; l.visible = true; l.position.copy(home.p); l.rotation.y = home.r; lapScr.material = scrMat0; lapScr.parent.rotation.x = -0.28; };
  let lapBed = null;   // 电脑现在放在哪张床上(null = 在书桌上或拿在手里)
  /** 电脑放在床上:open = 打开放在腿上;否则合上,放在床尾 */
  const lapOnBed = open => { const l = H.H.laptop, [bz, by] = BED.hip; lapBed = BED; l.visible = true; l.position.set(open ? BED.x : BED.foot[0], open ? by + 0.09 : F2 + 0.655, open ? bz + 0.44 : BED.foot[1]); l.rotation.y = open ? Math.PI : 0.2; lapScr.material = open ? scr : scrMat0; lapScr.parent.rotation.x = open ? -0.28 : 1.56; };
  const lapWhere = () => H.H.laptop.position.distanceTo(home.p) < 0.05 ? 'desk' : H.H.laptop.visible ? 'bed' : 'hand';
  const walk = node => HouseActors.route(P.x, P.z, P.fl, node).map(n => ({ to: n }));
  const spot = (x, z, fl) => ({ to: [x, z, fl] }), run = f => ({ f }), rest = s => ({ s });
  /** 摆好姿势,并把镜头转到能看见的角度 */
  function pose(p) {
    P.pose = p; P.asleep = p === 'lie'; P.bedLight = BED.light;
    if (inBedP(p)) { [P.x, P.z] = BED.side; P.fl = 2; P.y = F2; quilt.position.set(BED.x, F2 + 0.62, BED.quilt[0]); quilt.scale.x = BED.quilt[1]; quilt.material.color.setHex(BED.quilt[2]); glow.position.set(BED.x, F2 + 1.05, BED.hip[0] + 0.33); if (H.view === 'follow') { P.yaw = BED.yaw; P.pitch = -0.1; } else { P.yaw = 0; P.pitch = p === 'lap' ? -0.42 : p === 'lie' ? 0.5 : -0.05; } }
    else { P.y = P.fl === 2 ? F2 : 0; const f = { cook: Math.PI, study: Math.PI, sofa: Math.PI / 2, sit: -Math.PI / 2, wash: Math.PI / 2 }[p] || (p === 'idle' ? P.face || 0 : 0); if (H.view === 'follow') { P.yaw = { cook: 0.5, study: 1.25, sofa: -2.0, sit: 0.5, wash: 0.25, hang: 1.9 }[p] ?? (now && now.room === '客厅' && now.kind === 'stay' ? 0.9 : null) ?? f + Math.PI - 0.5; P.pitch = -0.12; } else { P.yaw = f; P.pitch = p === 'sofa' || p === 'idle' ? -0.08 : -0.35; } if (p === 'cook') { H.H.flames[0].visible = true; H.world.steam(true); } }
    H.relight();
  }
  /* ---- 没有日程时的随机活动 ---- */
  let fr = null, freeAt = 0, recent = [], playing = false, manual = false, lastIn = Date.now();
  function free() {
    const t = nowJ(); if (!freeAt) freeAt = t + 15000; if (t < freeAt) return null; if (fr && t < fr.from + fr.len) return fr;
    if (fr && fr.kind === 'laundry') { fr = { room: '阳台', kind: 'hang', title: '', ep: 0, from: t, len: 1.3 * MIN, free: true }; return fr; }
    const L = FREE.filter(f => !recent.includes(f[1] + f[0]) && (!f[4] || f[4]())), f = L[Math.random() * L.length | 0]; recent = [f[1] + f[0], ...recent].slice(0, 4); fr = { room: f[0], kind: f[1], title: f[2], ep: 0, from: t, len: (f[3] * (0.8 + Math.random() * 0.5) + 0.4) * MIN, free: true }; if (H.view === 'first' && H.who === 'me') H.setView('follow'); return fr;
  }
  function stopPiano() { playing = false; HouseContent.Tune.stop(); PianoStage.strip(false); for (let m = 21; m <= 108; m++) H.H.pressKey(m, false); }
  /** 就位以后开始做(打开电视、弹琴、晾衣服……) */
  function begin(r) {
    if (r.kind === 'tv') H.setTV(true); if (r.kind === 'laundry') H.world.washer(true); if (r.kind === 'bird') H.world.birdInvite();
    if (r.kind === 'hang') { q = []; for (let i = 0; i < 5; i++) q.push(spot(3.1 + i * 1.3, 9.45, 2), run(() => { P.pose = 'hang'; }), rest(1.6), run(() => { H.world.hangCloth(i); P.pose = null; })); q.push(run(() => { P.face = 0; pose('idle'); })); }
    if (r.kind === 'piano') { const L = HouseContent.Tune.LIST(), s = L[Math.random() * Math.min(8, L.length) | 0]; playing = true; P.hands = [0, 0]; HouseContent.Tune.onEnd = () => { if (fr) fr.len = 0; }; HouseContent.Tune.play(s.id, (m, d) => { if (!playing) return; H.H.pressKey(m, true); P.hands[m >= 60 ? 1 : 0] = Math.max(-0.35, Math.min(0.35, (m - (m >= 60 ? 72 : 48)) / 40)); setTimeout(() => H.H.pressKey(m, false), Math.max(110, Math.min(2500, d * 850))); }, false); PianoStage.strip(true, '🎹 Vi · ' + s.n); if (fr) fr.len = 4 * MIN + nowJ() - fr.from; }
  }
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { lastIn = Date.now(); }, true));
  function stand() { const p = P.pose; if (inBedP(p)) { [P.x, P.z] = BED.side; P.fl = 2; } if (p === 'cook') { H.H.flames[0].visible = false; H.world.steam(false); } if (p === 'sofa') H.setTV(false); if (p === 'wash') H.world.washer(false); if (playing) stopPiano(); P.pose = null; P.asleep = false; H.relight(); }
  const via = (x, z, fl, node) => HouseActors.route(x, z, fl, node).map(n => ({ to: n }));
  /** 按一条记录行动;instant = 打开页面时直接就位,不走过去 */
  function apply(r, instant) {
    const same = now && r && now.kind === r.kind && now.title === r.title && now.room === r.room, was = P.pose; now = r; panel();
    if (!r) { if (auto) { q = []; if (was) { const lap = was === 'lap'; q = [run(() => { stand(); if (lap) lapOnBed(false); })]; q.push(...(P.fl === 2 ? via(...BED.side, 2, 'land') : via(P.x, P.z, 1, 'din2'))); } } return; }
    if (same && (was || q.length)) return; q = [];
    const pl = PLACE[r.room], ps = KIND(r), from = BED, icon = { watch: '📺', sleep: '🌙', dream: '💭', eat: '🍽', cook: '🍳', stay: '🏠', read: '📖', piano: '🎹', tv: '📺', bird: '🐦', laundry: '👕', hang: '👕' }[r.kind];
    const go = run(() => { if (ps === 'lap') lapOnBed(true); else if (was === 'lap' && lapBed === BED && inBedP(ps)) lapOnBed(false); P.face = r.kind === 'bird' ? 1.1 : 0; pose(ps); begin(r); say(`${icon} Vi 在${pl.n}:${actName(r)}`); });
    if (pl.bed && inBedP(was) && from === pl.bed && (ps !== 'lap' || lapBed === pl.bed)) { q.push(go); return; }
    if (was) { stand(); if (was === 'lap') lapOnBed(false); }
    if (instant) { if (pl.bed) BED = pl.bed; else { const k = pl.spot[r.kind] || pl.spot.stay; P.x = k[1]; P.z = k[2]; P.fl = k[3] || 1; P.y = P.fl === 2 ? F2 : 0; } q.push(go); return; }
    let at0 = [P.x, P.z, P.fl]; const to = (node, end) => { q.push(...via(...at0, node)); const n = HouseActors.N[node]; at0 = [n[0], n[1], n[2]]; if (end) { q.push(spot(...end)); at0 = end; } };
    if (ps === 'lap' && lapWhere() === 'desk') { to('desk'); q.push(run(() => { P.yaw = Math.PI; H.H.laptop.visible = false; say('💻 去书房拿笔记本电脑'); }), rest(0.8)); }
    else if (ps === 'lap' && lapBed && lapBed !== pl.bed) { to(lapBed.node, [...lapBed.side, 2]); q.push(run(() => { H.H.laptop.visible = false; }), rest(0.6)); to(lapBed.node); }
    if (pl.bed) { to(pl.bed.node, [...pl.bed.side, 2]); q.push(run(() => { BED = pl.bed; }), go); }
    else { const k = pl.spot[r.kind] || pl.spot.stay; to(k[0], [k[1], k[2], k[3] || 1]); q.push(go); }
  }
  function say(s) { if (Date.now() - t0 > 1500) H.toast(s); }
  const t0 = Date.now();
  /** 你按方向键或点平面图时,由你来控制 Vi */
  function release(quiet) { fr = null; if (!auto && !P.pose) return; const was = auto; auto = false; P.auto = false; demo = null; q = []; if (P.pose) { if (P.pose === 'lap') lapOnBed(false); stand(); } if (was && !quiet) H.toast('🕹 现在由你控制 Vi;点上面的"📅 日程"可以让 Vi 回到自己的作息', 3600); panel(); }
  function follow(instant) { manual = false; freeAt = 1; auto = true; P.auto = true; demo = null; now = null; H.setWho('me'); tick(instant); panel(); }
  function play(r) { auto = true; P.auto = true; demo = { ...r, from: nowJ(), len: r.len, live: false }; now = null; H.setWho('me'); if (H.view === 'god') H.setView('follow'); apply(demo); }
  function tick(instant) { if (!auto) return; const sch = demo || at(nowJ()), r = sch || free(); if (sch) fr = null; if (demo && nowJ() > demo.from + demo.len) { demo = null; return; } const k = r && r.room + r.kind + r.title + r.ep, k0 = now && now.room + now.kind + now.title + now.ep; if (k !== k0 || !now) apply(r, instant); else if (r) now = r; }

  /* ---------------- 4. 每帧:走路、画面、名字牌 ---------------- */
  let last = performance.now(), dT = 0, kT = 0;
  function loop(ts) {
    requestAnimationFrame(loop); const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (auto && q.length) {
      const s = q[0];
      if (s.f) { q.shift(); s.f(); }
      else if (s.s != null) { if ((s.s -= dt) <= 0) q.shift(); }
      else {
        const [x, z, fl] = s.to, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), sp = 1.25 * dt * Math.min(4, H.speed);
        if (d <= sp) { P.x = x; P.z = z; P.fl = fl; q.shift(); }
        else { P.x += dx / d * sp; P.z += dz / d * sp; const w = Math.atan2(dx, dz) - P.yaw; P.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 9); P.pitch += (-0.05 - P.pitch) * Math.min(1, dt * 2); P.walk = (P.walk || 0) + dt * 8; if (H.inStairs(P.x, P.z)) P.fl = H.heightAt(P.x, P.z, P.fl) > F2 / 2 ? 2 : 1; }
      }
      if (!q.length) P.walk = 0;
    }
    const w = P.pose === 'lap' && now && now.kind === 'watch'; glow.intensity = w ? 0.7 + Math.sin(ts / 700) * 0.1 : 0;
    if (w && ts - dT > 110) { dT = ts; drawShow({ ...now, p: (nowJ() - now.from) / now.len }, ts); }
    const first = H.view === 'first' && H.who === 'me', lie = P.pose === 'lie', sitB = P.pose === 'lap' || P.pose === 'rest';
    viTag.visible = !first; viTag.position.set(sitB || lie ? BED.x : me.position.x, lie ? F2 + 1.25 : P.pose === 'sit' ? 1.45 : sitB ? BED.hip[1] + 1.02 : P.y + 1.86, lie ? BED.head : me.position.z);
    zTag.visible = lie && (!now || now.kind !== 'dream') && !first; dTag.visible = lie && !!now && now.kind === 'dream' && !first; zTag.position.set(BED.x + 0.35, F2 + 1.48 + Math.sin(ts / 600) * 0.05, BED.head); dTag.position.copy(zTag.position);
    H.robots.forEach(r => { r.tag.visible = !(H.view === 'first' && H.who === 'robot'); r.tag.position.set(r.x, r.y + (r.sitY != null ? 1.25 : 1.62), r.z); });
    if (ts - kT > 1000) { kT = ts; if (!auto && !manual && Date.now() - lastIn > 2 * MIN && $('card').hidden && !PianoStage.isOpen() && !Bookshelf.isOpen()) follow(false); tick(); chip(); }
  }

  /* ---------------- 5. 日程面板 ---------------- */
  function chip() { const b = $('vibtn'); if (!b) return; const i = !auto ? '🕹' : !now ? '🧒' : ({ watch: '💻', sleep: '💤', dream: '💭', eat: '🍽', cook: '🍳', stay: '🏠', read: '📖', piano: '🎹', tv: '📺', bird: '🐦', laundry: '👕', hang: '👕' })[now.kind]; b.innerHTML = `📅<span class="lt"> Vi 日程</span> ${i}`; b.classList.toggle('on', auto); }
  let open = false;
  function panel() {
    if (!open || $('card').hidden || !$('vicard')) return; const r = demo || (auto ? now : at(nowJ())), fmt = t => { const d = new Date(t); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
    const list = recs.map((x, i) => ({ ...x, len: lenOf(i) })).slice(-14).reverse(), jn = nowJ();
    $('vicard').innerHTML = `<p class="st"><b>现在(东京 ${fmt(jn)}):</b>${r ? `${PLACE[r.room].n} · ${actName(r)}<br><small>${r.free ? '这个时间没有日程,Vi 自己随便做点事' : demo ? '正在演示这一条记录' : r.live ? '来自这个时间的记录' : `这个时间没有新记录,参照 ${r.ref} 的作息`}</small>` : '没有安排,自由活动'}</p>
      <div class="row"><button id="viauto" class="${auto && !demo ? 'on' : ''}">📅 按日程行动</button> <button id="viman" class="${auto ? '' : 'on'}">🕹 我来控制</button> <button id="virel">🔄 重新读取</button></div>
      <div class="vilist">${list.map((x, i) => `<button data-i="${i}" class="${r && x.t === r.t ? 'on' : ''}"><b>${x.day} ${x.hm}</b> ${ROOM[x.room]} · ${actName(x)}</button>`).join('')}</div>
      <small>点一条记录,马上演示。数据来自 <a href="${PAGE}" target="_blank" rel="noopener">3_act.txt</a>(${failed ? '这次没读到,用的是上次保存的记录' : fetched ? '已读取 ' + fmt(fetched) : '读取中…'}),每 5 分钟更新;只取时间、房间和动作。</small>`;
    $('viauto').onclick = () => follow(false); $('viman').onclick = () => { manual = true; release(); }; $('virel').onclick = () => load(true);
    $('vicard').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { play(list[+b.dataset.i]); $('card').hidden = true; });
  }
  function show() { open = true; H.card('<button class="x">✕</button><h3>📅 Vi 的日程</h3><div id="vicard"></div>'); panel(); }
  async function load(say2) {
    try { const res = await fetch(SRC, { cache: 'no-cache' }); if (!res.ok) throw 0; const r = parse(await res.text()); if (r.length) recs = r; fetched = nowJ(); failed = false; if (say2) H.toast(`📅 读到 ${recs.length} 条能识别的记录`); }
    catch (e) { failed = true; if (say2) H.toast('📅 没读到,先用保存的记录'); }
    tick(Date.now() - t0 < 6000); panel();
  }
  function init() {
    setup(); $('vibtn').onclick = show; requestAnimationFrame(loop); const r = at(nowJ());
    if (r) { auto = true; P.auto = true; H.setView('follow'); apply(r, true); } else { auto = true; P.auto = true; }
    chip(); load(); setInterval(load, 5 * MIN);
  }
  return { parse, at, show, play, release, follow, get auto() { return auto; }, get now() { return now; }, get recs() { return recs; }, get busy() { return q.length > 0; }, tryFree(k) { const f = FREE.find(x => x[1] === k && (k !== 'stay' || x[0] === '客厅')); auto = P.auto = true; freeAt = 1; fr = { room: f[0], kind: k, title: f[2], ep: 0, from: nowJ(), len: f[3] * MIN, free: true }; tick(); }, pose, stand, init };
})();
window.ViCtl = Vi; Vi.init();
