/**
 * city/js/match.js — 1998 年法国世界杯 1/8 决赛:英格兰 2–2 阿根廷(点球 3–4)比赛模拟
 * 依赖:three.min.js、models.js + vehicles.js(人物模型)
 * 页面:city/match.html
 * 史实(1998-06-30,法国圣艾蒂安若弗鲁瓦-吉夏尔球场,主裁判金·米尔顿·尼尔森):
 *   6' 巴蒂斯图塔点球 · 10' 希勒点球 · 16' 欧文个人突破破门 · 45+1' 萨内蒂任意球战术配合破门
 *   47' 贝克汉姆被西蒙尼放倒后踢人被红牌罚下 · 81' 坎贝尔头球入网因希勒犯规被判无效 · 加时赛无进球 · 点球大战阿根廷 4–3 胜
 * 关键事件按史实"重演"(动作是示意),其余时间由程序自动模拟传球跑位;不编造球员原话,解说只描述发生了什么。
 * 坐标:x 沿球场长边 −52.5…52.5,z 沿短边 −34…34。场景坐标以"英格兰向 +x 进攻"写,下半场等自动镜像。
 */
(function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), $ = id => document.getElementById(id);
  const L = 52.5, Wd = 34, GOAL_W = 7.32, GOAL_H = 2.44;
  /* ---------------- 1. 球队和阵型(3-5-2,相对坐标:向 +x 进攻) ---------------- */
  const TEAMS = {
    E: { n: '英格兰', en: 'England', kit: 0xffffff, trim: 0x1a237e, gk: 0xe8d03a, coach: '格伦·霍德尔', players: [
      [1, 'Seaman', '西曼', -49, 0, 1], [2, 'G. Neville', '加里·内维尔', -30, 12], [6, 'Adams', '亚当斯', -32, 0], [12, 'Campbell', '坎贝尔', -30, -12],
      [16, 'Anderton', '安德顿', -6, 26], [7, 'Beckham', '贝克汉姆', -9, 9], [8, 'Ince', '因斯', -13, 0], [14, 'Scholes', '斯科尔斯', -7, -9], [3, 'Le Saux', '勒索', -6, -26],
      [9, 'Shearer', '希勒(队长)', 14, -5], [20, 'Owen', '欧文', 15, 6]] },
    A: { n: '阿根廷', en: 'Argentina', kit: 0x8fcbee, trim: 0xffffff, gk: 0x2e7d32, coach: '丹尼尔·帕萨雷拉', players: [
      [1, 'Roa', '罗阿', -49, 0, 1], [4, 'Vivas', '比瓦斯', -30, 12], [2, 'Ayala', '阿亚拉', -32, 0], [6, 'Chamot', '查莫特', -30, -12],
      [22, 'Zanetti', '萨内蒂', -6, 25], [5, 'Almeyda', '阿尔梅达', -14, 0], [8, 'Simeone', '西蒙尼(队长)', -9, 10], [11, 'Verón', '贝隆', -9, -10], [10, 'Ortega', '奥尔特加', 1, -2],
      [7, 'C. López', '克劳迪奥·洛佩斯', 14, -8], [9, 'Batistuta', '巴蒂斯图塔', 15, 6]] }
  };
  const SUBS = { 'Crespo': '克雷斯波', 'Gallardo': '加利亚多', 'Berti': '贝尔蒂', 'Southgate': '索斯盖特', 'Merson': '默森', 'Batty': '巴蒂' };
  /* ---------------- 2. 赛程(时段)和事件 ---------------- */
  const PER = [{ n: '上半场', from: 0, dur: 47, dE: 1, max: 45 }, { n: '下半场', from: 45, dur: 48, dE: -1, max: 90 }, { n: '加时赛上半场', from: 90, dur: 15, dE: 1, max: 105 }, { n: '加时赛下半场', from: 105, dur: 15, dE: -1, max: 120 }, { n: '点球大战', from: 120, dur: 0, dE: 1, max: 120, pens: true }];
  const EV = [
    { p: 0, m: 0.01, t: '⚽ 比赛开始', d: '1998 年 6 月 30 日晚,法国圣艾蒂安。世界杯 1/8 决赛,英格兰对阿根廷,主裁判是丹麦的金·米尔顿·尼尔森。' },
    { p: 0, m: 5.6, t: "6' 点球!阿根廷 1–0", scene: 'penA', score: 'A', d: '西蒙尼带球冲进禁区,英格兰门将西曼出击把他绊倒,裁判判罚点球。巴蒂斯图塔主罚,西曼扑对了方向、碰到了球,但球还是进了。' },
    { p: 0, m: 9.6, t: "10' 点球!1–1", scene: 'penE', score: 'E', d: '18 岁的欧文冲进禁区被阿根廷门将罗阿碰倒,又是点球。队长希勒一脚打进球门上角。' },
    { p: 0, m: 15.6, t: "16' 欧文世界波!英格兰 2–1", scene: 'owen', score: 'E', d: '贝克汉姆在中场送出直塞,欧文高速带球连过查莫特和阿亚拉,在禁区右侧起脚射进远角。这是世界杯历史上最著名的进球之一。' },
    { p: 0, m: 45.6, t: "45+1' 任意球配合!2–2", scene: 'zanetti', score: 'A', d: '阿根廷在禁区前沿获得任意球。贝隆没有直接射门,而是把球拨给躲在人墙旁边的萨内蒂,萨内蒂转身抽射破门。' },
    { p: 0, m: 46.9, t: '⏸ 上半场结束 2–2', d: '中场休息。' },
    { p: 1, m: 46.6, t: "47' 贝克汉姆红牌!", scene: 'red', red: 'E:Beckham', d: '贝克汉姆被西蒙尼从背后撞倒,倒地时向西蒙尼踢了一脚。裁判给西蒙尼黄牌,把贝克汉姆红牌罚下。英格兰只剩 10 个人。' },
    { p: 1, m: 67.6, t: "68' 换人:克雷斯波、加利亚多上场", sub: [['A', 'Batistuta', 'Crespo'], ['A', 'C. López', 'Gallardo']], d: '阿根廷换下巴蒂斯图塔和克劳迪奥·洛佩斯。' },
    { p: 1, m: 70.6, t: "71' 换人:索斯盖特上场", sub: [['E', 'Le Saux', 'Southgate']], d: '英格兰用后卫索斯盖特换下勒索,加强防守。' },
    { p: 1, m: 77.6, t: "78' 换人:默森上场", sub: [['E', 'Scholes', 'Merson']], d: '默森换下斯科尔斯。' },
    { p: 1, m: 80.6, t: "81' 坎贝尔进球被判无效", scene: 'campbell', d: '安德顿开出角球,坎贝尔头球入网,英格兰球员都去庆祝了。但裁判判希勒在争顶时对门将罗阿犯规,进球无效。阿根廷趁机快速发起反击。' },
    { p: 1, m: 92.9, t: '⏱ 90 分钟结束 2–2,进入加时赛', d: '加时赛实行"金球制":谁先进球谁就直接获胜。' },
    { p: 2, m: 90.6, t: "91' 换人:贝尔蒂上场", sub: [['A', 'Simeone', 'Berti']], d: '阿根廷用贝尔蒂换下西蒙尼。' },
    { p: 2, m: 96.6, t: "97' 换人:巴蒂上场", sub: [['E', 'Anderton', 'Batty']], d: '英格兰用巴蒂换下安德顿。' },
    { p: 3, m: 119.9, t: '⏱ 加时赛结束,点球决胜', d: '120 分钟 2–2,双方进入点球大战。' },
    { p: 4, m: 120, t: '🥅 点球大战', scene: 'pens', d: '阿根廷先罚。' }
  ];
  const PENS = [['A', 'Berti', 1], ['E', 'Shearer', 1], ['A', 'Crespo', 0], ['E', 'Ince', 0], ['A', 'Verón', 1], ['E', 'Merson', 1], ['A', 'Gallardo', 1], ['E', 'Owen', 1], ['A', 'Ayala', 1], ['E', 'Batty', 0]];

  /* ---------------- 3. 场景、灯光、球场 ---------------- */
  const canvas = $('c'), renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(); scene.background = new T.Color(0x0a1530); scene.fog = new T.Fog(0x0a1530, 160, 320);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 600);
  scene.add(new T.HemisphereLight(0xdfe8ff, 0x2a4a2a, 1.0), new T.AmbientLight(0xffffff, 0.3));
  const key = new T.DirectionalLight(0xffffff, 0.8); key.position.set(30, 60, 40); scene.add(key);
  const lam = c => new T.MeshLambertMaterial({ color: c });
  // 草皮 + 白线(画布贴图)
  const pc = document.createElement('canvas'); pc.width = 1260; pc.height = 816; const g = pc.getContext('2d'), S = 1260 / 120, ox = 7.5 * S, oz = 6 * S;
  g.fillStyle = '#3f8f3a'; g.fillRect(0, 0, pc.width, pc.height);
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#3a8636' : '#459a40'; g.fillRect(ox + i * 7.5 * S, oz, 7.5 * S, 68 * S); }
  g.strokeStyle = '#f4f4f0'; g.lineWidth = 0.12 * S * 1.2;
  const X = x => ox + (x + L) * S, Z = z => oz + (z + Wd) * S;
  g.strokeRect(X(-L), Z(-Wd), 105 * S, 68 * S); g.beginPath(); g.moveTo(X(0), Z(-Wd)); g.lineTo(X(0), Z(Wd)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * S, 0, 7); g.stroke();
  for (const s of [-1, 1]) {
    const gx = s * L; g.strokeRect(Math.min(X(gx), X(gx - s * 16.5)), Z(-20.16), 16.5 * S, 40.32 * S); g.strokeRect(Math.min(X(gx), X(gx - s * 5.5)), Z(-9.16), 5.5 * S, 18.32 * S);
    g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(X(gx - s * 11), Z(0), 0.2 * S, 0, 7); g.fill();
    g.beginPath(); g.arc(X(gx - s * 11), Z(0), 9.15 * S, s > 0 ? Math.PI - 0.93 : -0.93, s > 0 ? Math.PI + 0.93 : 0.93); g.stroke();
    for (const t of [-1, 1]) { g.beginPath(); g.arc(X(gx), Z(t * Wd), 1 * S, 0, 7); g.stroke(); }
  }
  g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(X(0), Z(0), 0.25 * S, 0, 7); g.fill();
  const ptex = new T.CanvasTexture(pc); ptex.colorSpace = T.SRGBColorSpace; ptex.anisotropy = 8;
  const pitch = new T.Mesh(new T.PlaneGeometry(120, 80), new T.MeshLambertMaterial({ map: ptex })); pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
  // 球门
  for (const s of [-1, 1]) {
    const gg = new T.Group(), post = new T.MeshPhongMaterial({ color: 0xffffff, shininess: 80 });
    for (const z of [-GOAL_W / 2, GOAL_W / 2]) { const p = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, GOAL_H, 10), post); p.position.set(0, GOAL_H / 2, z); gg.add(p); }
    const bar = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, GOAL_W, 10), post); bar.rotation.x = Math.PI / 2; bar.position.y = GOAL_H; gg.add(bar);
    const net = new T.LineSegments(new T.WireframeGeometry(new T.BoxGeometry(2, GOAL_H, GOAL_W, 6, 8, 20)), new T.LineBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.5 })); net.position.set(s * 1, GOAL_H / 2, 0); gg.add(net);
    gg.position.x = s * L; scene.add(gg);
  }
  // 看台和观众(两队球迷:蓝白 / 白红)
  const crowdGeo = new T.BoxGeometry(0.5, 0.9, 0.5), crowdN = 5200, crowd = new T.InstancedMesh(crowdGeo, new T.MeshLambertMaterial(), crowdN); let ci = 0;
  const M4 = new T.Matrix4(), col = new T.Color();
  function stand(cx, cz, len, ry, rows, roofed) {   // 看台从球场边向外逐排升高(本地 +z 朝外)
    const g2 = new T.Group(); g2.position.set(cx, 0, cz); g2.rotation.y = ry; scene.add(g2); g2.updateMatrixWorld(true);
    for (let r = 0; r < rows; r++) { const st = new T.Mesh(new T.BoxGeometry(len, 0.8 * (r + 1), 1.0), lam(r % 2 ? 0x3a3f4a : 0x444a56)); st.position.set(0, 0.4 * (r + 1), r * 1.0); g2.add(st);
      for (let k = 0; k < len / 0.9 && ci < crowdN; k++) { if (Math.random() < 0.12) continue; const p = V(-len / 2 + 0.45 + k * 0.9, 0.8 * (r + 1) + 0.45, r * 1.0).applyMatrix4(g2.matrixWorld);
        M4.makeTranslation(p.x, p.y, p.z); crowd.setMatrixAt(ci, M4); const arg = p.x < -4 ? true : p.x > 4 ? false : Math.random() < 0.5; col.setHex(arg ? [0x8fcbee, 0xffffff, 0x8fcbee, 0x223355][k % 4] : [0xffffff, 0xd32f2f, 0xffffff, 0x223355][k % 4]); crowd.setColorAt(ci++, col); } }
    if (roofed) { const roof = new T.Mesh(new T.BoxGeometry(len, 0.4, rows + 2), lam(0x2a2e36)); roof.position.set(0, rows * 0.8 + 6, rows / 2); g2.add(roof); }
  }
  stand(0, -38, 116, Math.PI, 18, true); stand(0, 38, 116, 0, 14, false); stand(-58, 0, 76, -Math.PI / 2, 16, true); stand(58, 0, 76, Math.PI / 2, 16, true);
  crowd.count = ci; crowd.instanceMatrix.needsUpdate = true; scene.add(crowd);
  // 灯塔
  for (const [x, z] of [[-66, -48], [66, -48], [-66, 48], [66, 48]]) { const t = new T.Mesh(new T.CylinderGeometry(0.6, 0.9, 40, 8), lam(0x666a72)); t.position.set(x, 20, z); scene.add(t); const p = new T.Mesh(new T.BoxGeometry(6, 4, 1), new T.MeshBasicMaterial({ color: 0xfffbe6 })); p.position.set(x * 0.97, 41, z * 0.97); p.lookAt(0, 0, 0); scene.add(p); }
  // 记分牌
  const sbC = document.createElement('canvas'); sbC.width = 512; sbC.height = 128; const sbG = sbC.getContext('2d'), sbT = new T.CanvasTexture(sbC);
  const sb = new T.Mesh(new T.PlaneGeometry(16, 4), new T.MeshBasicMaterial({ map: sbT })); sb.position.set(0, 22, -58); scene.add(sb);

  /* ---------------- 4. 球员、裁判、球 ---------------- */
  const players = [];
  function label(text) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 8, 256, 48); x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText(text, 128, 44); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(3.2, 0.8, 1); s.position.y = 2.5; s.renderOrder = 5; return s; }
  function setLabel(p) { if (p.lab) p.m.remove(p.lab); p.lab = label(p.num + ' ' + p.zh); p.m.add(p.lab); }
  for (const tk of ['E', 'A']) TEAMS[tk].players.forEach(r => {
    const [num, name, zh, sx, sz, gk] = r, m = CityModels.crew({ suit: gk ? TEAMS[tk].gk : TEAMS[tk].kit, trim: TEAMS[tk].trim, hair: name === 'Batistuta' || name === 'Ortega' ? 0x2a1d14 : name === 'Owen' || name === 'Beckham' ? 0x8a6a3a : 0x1c140e });
    scene.add(m); const p = { team: tk, num, name, zh, slot: [sx, sz], gk: !!gk, m, x: 0, z: 0, h: 0, sp: 0, ph: Math.random() * 6, on: true, pose: null }; setLabel(p); players.push(p);
  });
  const ref = { m: CityModels.crew({ suit: 0x111111, trim: 0xffd600 }), x: 0, z: 8, h: 0, sp: 0, ph: 0, pose: null, zh: '裁判' }; scene.add(ref.m);
  const ball = new T.Mesh(new T.IcosahedronGeometry(0.11, 2), new T.MeshPhongMaterial({ color: 0xffffff, shininess: 60 })); scene.add(ball);
  const ballDots = new T.Mesh(new T.IcosahedronGeometry(0.112, 0), new T.MeshBasicMaterial({ color: 0x222222, wireframe: true })); ball.add(ballDots);
  const P = (tk, name) => players.find(p => p.team === tk && p.name === name);
  const onT = tk => players.filter(p => p.team === tk && p.on);

  /* ---------------- 5. 比赛状态 ---------------- */
  const st = { per: 0, sec: 0, score: { E: 0, A: 0 }, pens: { E: 0, A: 0 }, run: true, speed: 60, scene: null, hold: null, fly: null, passT: 2, evI: 0, labels: true, cam: 'tv', fp: 'E:Owen', done: false, red: [], logShown: -1 };
  const dE = () => PER[st.per].dE, dir = tk => tk === 'E' ? dE() : -dE();
  const goalX = tk => -dir(tk) * L;   // 某队自己的球门
  const minute = () => PER[st.per].from + st.sec / 60;
  function clockStr() { const pr = PER[st.per]; if (pr.pens) return '点球'; const m = Math.floor(minute()); return m >= pr.max ? pr.max + '+' + (m - pr.max + 1) + "'" : (m + 1) + "'"; }
  function place(p, x, z) { p.x = x; p.z = z; }
  function kickoffPositions(teamKick) {
    players.forEach(p => { if (!p.on) return; const d = dir(p.team); let x = p.slot[0] * d * 0.9, z = p.slot[1] * d; if (Math.sign(x) === d && !p.gk) x = -d * 2; if (p.gk) x = -d * 50; place(p, Math.max(-L, Math.min(L, x)), z); p.pose = null; p.m.rotation.set(0, 0, 0); });
    const k = onT(teamKick).filter(p => !p.gk).sort((a, b) => Math.abs(a.x) + Math.abs(a.z) - Math.abs(b.x) - Math.abs(b.z))[0]; place(k, -dir(teamKick) * 0.5, 0);
    st.hold = k; st.fly = null; st.passT = 1.5; ball.position.set(0, 0.11, 0); ref.x = 0; ref.z = 10;
  }
  /** 从头按事件重新计算比分、红牌、换人(跳转用) */
  function rebuild(upTo) {
    st.score = { E: 0, A: 0 }; st.pens = { E: 0, A: 0 };
    TEAMS.E.players.concat(TEAMS.A.players).forEach(() => {}); players.forEach(p => { p.on = true; p.m.visible = true; const orig = TEAMS[p.team].players.find(r => r[0] === p.num); p.name = orig[1]; p.zh = orig[2]; setLabel(p); });
    EV.slice(0, upTo).forEach(applyEffects);
  }
  function applyEffects(e) {
    if (e.score) st.score[e.score]++;
    if (e.red) { const [tk, n] = e.red.split(':'), p = P(tk, n); if (p) { p.on = false; p.m.visible = false; } }
    if (e.sub) e.sub.forEach(([tk, out, inn]) => { const p = P(tk, out); if (p) { p.name = inn; p.zh = SUBS[inn]; setLabel(p); } });
  }
  function jump(i) {
    const e = EV[i]; st.per = e.p; st.sec = Math.max(0, (e.m - PER[e.p].from) * 60 - 4); st.scene = null; st.done = false; HUD.pensRow = null;
    rebuild(i); st.evI = i; kickoffPositions(e.p % 2 ? 'A' : 'E'); st.logShown = -1; renderEvents(); log(e.scene ? '⏩ 跳到:' + e.t : e.t + ' — ' + e.d);
  }

  /* ---------------- 6. 自动模拟(传球、跑位) ---------------- */
  function launch(from, to, spd, lob, recv) { const d = Math.hypot(to.x - from.x, to.z - from.z), dur = Math.max(0.25, d / spd); st.fly = { a: V(from.x, 0.11, from.z), b: V(to.x, to.y ?? 0.11, to.z), t: 0, dur, lob: lob || 0, recv }; st.hold = null; }
  function simStep(dt) {
    const holder = st.hold;
    if (st.fly) { const f = st.fly; f.t += dt / f.dur; const k = Math.min(1, f.t); ball.position.lerpVectors(f.a, f.b, k); ball.position.y = f.a.y + (f.b.y - f.a.y) * k + Math.sin(k * Math.PI) * f.lob;
      if (k >= 1) { st.fly = null; if (f.recv) { st.hold = f.recv; st.passT = 1.2 + Math.random() * 2; } } }
    else if (holder) {
      const d = dir(holder.team), tx = holder.x + d * 3, tz = holder.z * 0.98; moveTo(holder, tx, tz, 4.2, dt);
      ball.position.set(holder.x + Math.sin(holder.h) * 0.6, 0.11, holder.z + Math.cos(holder.h) * 0.6);
      st.passT -= dt;
      if (st.passT <= 0) {
        const mates = onT(holder.team).filter(p => p !== holder), oppGoal = dir(holder.team) * L;
        if (Math.abs(oppGoal - holder.x) < 26 && Math.random() < 0.35) {   // 射门 → 门将扑住
          const gk = onT(holder.team === 'E' ? 'A' : 'E').find(p => p.gk); launch(holder, { x: oppGoal - Math.sign(oppGoal) * 0.8, z: (Math.random() - 0.5) * 5, y: 0.8 + Math.random() }, 24, 0.5, gk); holder.kick = 0.3; return;
        }
        const scored = mates.map(m => ({ m, s: (m.x - holder.x) * d * 0.6 - Math.abs(Math.hypot(m.x - holder.x, m.z - holder.z) - 16) * 0.5 + Math.random() * 12 - (m.gk ? 25 : 0) })).sort((a, b) => b.s - a.s);
        let recv = scored[0].m; const opp = onT(holder.team === 'E' ? 'A' : 'E');
        if (Math.random() < 0.24) { recv = opp.filter(p => !p.gk).sort((a, b) => Math.hypot(a.x - recv.x, a.z - recv.z) - Math.hypot(b.x - recv.x, b.z - recv.z))[0]; }
        const dist = Math.hypot(recv.x - holder.x, recv.z - holder.z); launch(holder, recv, dist > 25 ? 22 : 15, dist > 25 ? 3 : 0, recv); holder.kick = 0.3;
      }
    }
    // 跑位
    const bx = ball.position.x, bz = ball.position.z, poss = st.hold ? st.hold.team : st.fly && st.fly.recv ? st.fly.recv.team : null;
    for (const tk of ['E', 'A']) {
      const d = dir(tk), team = onT(tk), opp = tk === 'E' ? 'A' : 'E';
      const presser = poss === opp ? team.filter(p => !p.gk).sort((a, b) => Math.hypot(a.x - bx, a.z - bz) - Math.hypot(b.x - bx, b.z - bz))[0] : null;
      team.forEach(p => {
        if (p === st.hold || (st.fly && st.fly.recv === p)) { if (st.fly && st.fly.recv === p) moveTo(p, st.fly.b.x, st.fly.b.z, 6.5, dt); return; }
        let tx, tz;
        if (p.gk) { tx = goalX(tk) + d * 2; tz = Math.max(-3, Math.min(3, bz * 0.15)); }
        else if (p === presser) { tx = bx; tz = bz; }
        else { tx = p.slot[0] * d * 0.85 + bx * 0.45 + (poss === tk ? d * 6 : -d * 2); tz = p.slot[1] * d * 0.9 + bz * 0.25; }
        moveTo(p, Math.max(-L + 1, Math.min(L - 1, tx)), Math.max(-Wd + 1, Math.min(Wd - 1, tz)), p === presser ? 6 : 4.5, dt);
      });
    }
    moveTo(ref, bx * 0.8 - 6, bz * 0.6 + 8, 5, dt);
  }
  function moveTo(p, tx, tz, vmax, dt) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d > 0.3) { const s = Math.min(d, vmax * dt); p.x += dx / d * s; p.z += dz / d * s; const th = Math.atan2(dx, dz); let dh = th - p.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.h += dh * Math.min(1, dt * 8); p.sp = s / Math.max(dt, 1e-4); }
    else { p.sp *= 0.8; const th = Math.atan2(ball.position.x - p.x, ball.position.z - p.z); let dh = th - p.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.h += dh * Math.min(1, dt * 4); }
  }

  /* ---------------- 7. 关键事件的重演 ---------------- */
  // tracks: { 'E:Owen': [[t,x,z],...] },ball: [[t,x,y,z],...],act: [[t, fn]];坐标按"英格兰向 +x 进攻"
  function lerpTrack(tr, t) { if (t <= tr[0][0]) return tr[0]; for (let i = 1; i < tr.length; i++) if (t <= tr[i][0]) { const a = tr[i - 1], b = tr[i], k = (t - a[0]) / (b[0] - a[0]); return a.map((v, j) => j === 0 ? t : v + (b[j] - v) * k); } return tr[tr.length - 1]; }
  const fall = (who, t) => [t, () => { const p = typeof who === 'string' ? PK(who) : who; p.pose = { k: 'fall', t: 0 }; }];
  const dive = (who, t, side) => [t, () => { const p = PK(who); p.pose = { k: 'dive', t: 0, side }; }];
  const kick = (who, t) => [t, () => { PK(who).kick = 0.35; }];
  const whistle = t => [t, () => sfx('whistle')];
  const roar = t => [t, () => sfx('roar')];
  const PK = k => { const [tk, n] = k.split(':'); return P(tk, n) || players.find(p => p.team === tk && p.name === n); };
  const SC = {
    penA: () => ({ dur: 11, tracks: { 'A:Simeone': [[0, -26, 9], [2.4, -45, 3], [3, -46, 3]], 'E:Seaman': [[0, -51, 0], [2.3, -46, 3], [4, -46, 3], [5.5, -52, 0], [8, -52, 0]], 'A:Batistuta': [[0, -30, -4], [4, -38, -1], [6.5, -37, -2.5], [7.5, -41.8, -0.3], [9, -40, 0]], 'E:Adams': [[0, -33, 0], [4, -35, 4]], 'E:Campbell': [[0, -32, -10], [4, -35, -6]] },
      ball: [[0, -28, 0.11, 10], [2.3, -45, 0.11, 3.2], [3, -44, 0.11, 2.5], [5.5, -41.5, 0.11, 0], [7.5, -41.5, 0.11, 0], [7.9, -52.6, 0.6, 2.4], [8.4, -53.3, 0.3, 2.6]],
      act: [fall('A:Simeone', 2.4), whistle(2.6), kick('A:Batistuta', 7.5), dive('E:Seaman', 7.55, 1), roar(7.9)] }),
    penE: () => ({ dur: 11, tracks: { 'E:Owen': [[0, 28, -7], [2.3, 44.5, -3], [3, 45.5, -3]], 'A:Roa': [[0, 51, 0], [2.2, 45.5, -3.2], [4, 45.5, -3], [5.5, 52, 0], [8, 52, 0]], 'E:Shearer': [[0, 30, 4], [4, 38, 1], [6.5, 36.5, 2], [7.5, 41.8, 0.3], [9, 40, 0]], 'A:Ayala': [[0, 33, 0], [4, 35, 4]] },
      ball: [[0, 27, 0.11, -7], [2.2, 44.6, 0.11, -3.2], [3, 44, 0.11, -2.5], [5.5, 41.5, 0.11, 0], [7.5, 41.5, 0.11, 0], [7.85, 52.6, 2.15, -2.9], [8.3, 53.4, 1.0, -3.1]],
      act: [fall('E:Owen', 2.3), whistle(2.5), kick('E:Shearer', 7.5), dive('A:Roa', 7.55, 1), roar(7.85)] }),
    owen: () => ({ dur: 10, tracks: { 'E:Beckham': [[0, -6, 9], [1, -5, 9], [3, -2, 8]], 'E:Owen': [[0, 0, 4], [1.6, 3, 6], [3.2, 13, 7], [4.5, 21, 5], [5.6, 29, 1], [6.6, 36, -4], [7.2, 38.5, -6], [9, 41, -8]], 'A:Chamot': [[0, 12, 5], [3.4, 13, 7.3], [4.4, 14, 7.8]], 'A:Ayala': [[0, 26, 0], [5.4, 29.5, 2.2], [6.2, 30, 2]], 'E:Scholes': [[0, 4, -6], [6, 30, -8], [7.4, 34, -9]], 'A:Roa': [[0, 50, 0], [7, 49.5, -1], [7.6, 50.5, 0.5]], 'A:Vivas': [[0, 26, 12], [7, 34, 4]] },
      ball: [[0, -5.5, 0.11, 9], [1, -5.5, 0.11, 9], [1.6, 3.4, 0.11, 6.2], [3.2, 13.6, 0.11, 7], [4.5, 21.6, 0.11, 5], [5.6, 29.6, 0.11, 0.8], [6.6, 36.6, 0.11, -4], [7.2, 39, 0.11, -6], [7.75, 52.7, 1.7, 2.9], [8.2, 53.4, 0.6, 3.1]],
      act: [kick('E:Beckham', 1), kick('E:Owen', 7.2), dive('A:Roa', 7.35, -1), roar(7.75)] }),
    zanetti: () => ({ dur: 11, tracks: { 'A:Verón': [[0, -26, 5], [3, -25.5, 6.5], [4.2, -29.5, 7.6], [6, -30, 7]], 'A:Zanetti': [[0, -36.6, 13], [4.3, -36.6, 13], [4.8, -35.8, 12.4], [5.4, -35.5, 12], [8, -38, 10]], 'E:Adams': [[0, -40.4, 5]], 'E:Ince': [[0, -40.4, 6]], 'E:Scholes': [[0, -40.4, 7]], 'E:Beckham': [[0, -40.4, 8], [4.6, -40.4, 8], [5.4, -38, 10.5]], 'E:Seaman': [[0, -51.5, -1], [5.4, -51.5, -0.5], [6, -51.8, -2]], 'A:Batistuta': [[0, -45, 0], [6, -46, 2]] },
      ball: [[0, -30.2, 0.11, 7.5], [4.25, -30.2, 0.11, 7.5], [4.8, -35.9, 0.11, 12.5], [5.4, -35.9, 0.11, 12.3], [5.85, -52.6, 1.9, -2.6], [6.2, -53.4, 1.0, -2.9]],
      act: [kick('A:Verón', 4.25), kick('A:Zanetti', 5.4), dive('E:Seaman', 5.5, -1), roar(5.85)] }),
    red: () => ({ dur: 10, tracks: { 'E:Beckham': [[0, -4, 12], [1.2, -1, 11], [1.5, -0.6, 11], [6, -0.6, 11], [7, 0, 16], [10, 2, 34]], 'A:Simeone': [[0, -7, 13], [1.4, -1.2, 11.5], [2.2, -0.2, 12.2], [5, 0, 12]] },
      ball: [[0, -3.5, 0.11, 12], [1.3, -0.4, 0.11, 11], [2.5, 3, 0.11, 10], [4, 4, 0.11, 10]],
      act: [fall('E:Beckham', 1.5), [2.0, () => { PK('E:Beckham').kick = 0.4; }], fall('A:Simeone', 2.2), whistle(2.3), [3.6, () => card('yellow', 'A:Simeone')], [4.8, () => card('red', 'E:Beckham')], [5.6, () => { PK('E:Beckham').pose = null; PK('E:Beckham').m.rotation.set(0, 0, 0); PK('A:Simeone').pose = null; PK('A:Simeone').m.rotation.set(0, 0, 0); }]] }),
    campbell: () => ({ dur: 11, tracks: { 'E:Anderton': [[0, 51, 33.2], [1, 51.5, 33.5]], 'E:Campbell': [[0, 40, -2], [1.9, 46.5, 1.5], [2.4, 47.3, 1.8], [4.5, 40, 25], [6, 36, 30]], 'E:Shearer': [[0, 44, 4], [1.9, 49.6, 0.8], [2.5, 50, 1]], 'A:Roa': [[0, 51.5, 0], [1.9, 50.2, 1.2], [2.5, 50.4, 1.4]], 'E:Owen': [[0, 42, -6], [4.5, 38, 22], [6, 34, 29]], 'E:Ince': [[0, 35, 6], [4.5, 36, 24]] },
      ball: [[0, 52.2, 0.11, 33.6], [1, 52.2, 0.11, 33.6], [2.3, 47.4, 2.0, 1.8], [2.7, 52.7, 0.8, -1], [3.2, 53.2, 0.4, -1.2], [6.5, 46.5, 0.11, 1.0], [8.2, 25, 0.11, -6]],
      act: [kick('E:Anderton', 1), fall('A:Roa', 2.4), roar(2.7), [4.6, () => { sfx('whistle'); log("81' 裁判示意:希勒对门将犯规,进球无效!"); }], [6.5, () => { PK('A:Roa').pose = null; PK('A:Roa').m.rotation.set(0, 0, 0); PK('A:Roa').kick = 0.3; }]] })
  };
  function card(kind, who) { const p = PK(who); p.card = { kind, t: 0 }; sfx('whistle'); }
  /** 开始重演:冻结自动模拟,按轨迹摆放;结束后执行效果并重新开球 */
  function startScene(e) {
    let def;
    if (e.scene === 'pens') { def = pensScene(); }
    else def = SC[e.scene]();
    const s = dE();   // 下半场镜像
    st.scene = { e, def, t: 0, fired: new Set(), s }; st.hold = null; st.fly = null; showSceneTitle(e);
  }
  function sceneStep(dt) {
    const sc = st.scene, def = sc.def, s = sc.s; sc.t += dt;
    for (const k in def.tracks) { const p = PK(k); if (!p || !p.on && !k.includes('Beckham')) continue; const v = lerpTrack(def.tracks[k], sc.t), nx = v[1] * s, nz = v[2] * s; const dx = nx - p.x, dz = nz - p.z, d = Math.hypot(dx, dz); if (d > 0.01) { p.h = Math.atan2(dx, dz); p.sp = d / Math.max(dt, 1e-4); } else p.sp *= 0.8; p.x = nx; p.z = nz; }
    if (def.ball) { const b = lerpTrack(def.ball, sc.t); ball.position.set(b[1] * s, b[2], b[3] * s); }
    (def.act || []).forEach((a, i) => { if (!sc.fired.has(i) && sc.t >= a[0]) { sc.fired.add(i); a[1](); } });
    // 其他球员向球靠拢但保持阵型
    const bx = ball.position.x, bz = ball.position.z;
    players.forEach(p => { if (!p.on || def.tracks[p.team + ':' + p.name]) return; const d = dir(p.team); let tx = p.slot[0] * d * 0.8 + bx * 0.5, tz = p.slot[1] * d * 0.8 + bz * 0.3; if (p.gk) { tx = goalX(p.team) + d * 1.5; tz = bz * 0.1; } if (def.freeze) { tx = p.x; tz = p.z; } moveTo(p, tx, tz, 3, dt); });
    if (!def.noRef) moveTo(ref, bx - 5 * s, bz + 6, 5, dt);
    if (def.step) def.step(sc.t, dt);
    if (sc.t >= def.dur) endScene();
  }
  function endScene() {
    const e = st.scene.e; st.scene = null;
    players.forEach(p => { if (p.pose) { p.pose = null; p.m.rotation.set(0, 0, 0); } p.card = null; });
    if (e.scene === 'pens') { st.done = true; log('🏁 点球大战结束:阿根廷 4–3 英格兰。阿根廷晋级八强(随后 1/4 决赛 1–2 输给荷兰)。'); return; }
    if (e.score) kickoffPositions(e.score === 'E' ? 'A' : 'E');
    else if (e.scene === 'campbell') { st.hold = PK('A:Roa'); st.passT = 0.3; }
    else { st.hold = PK('A:Simeone') && PK('A:Simeone').on ? PK('A:Simeone') : onT('A')[3]; st.passT = 1; }
  }
  /** 点球大战:十个点球依次重演 */
  function pensScene() {
    const each = 6.5, tracks = {}, ballT = [], act = [], gx = L;
    const gkE = 'E:Seaman', gkA = 'A:Roa';
    tracks[gkE] = []; tracks[gkA] = [];
    PENS.forEach(([tk, name, ok], i) => {
      const t0 = i * each, sh = tk + ':' + name, keeper = tk === 'E' ? gkA : gkE, other = tk === 'E' ? gkE : gkA, side = i % 2 ? 1 : -1;
      tracks[sh] = (tracks[sh] || []).concat([[t0, 4, -14 + (i % 5) * 1.2], [t0 + 2.2, gx - 15, -1.5], [t0 + 3.4, gx - 11.4, -0.3], [t0 + 5.5, gx - 20, -6 + i * 0.3], [t0 + 6.4, 4, -14 + (i % 5) * 1.2]]);
      tracks[keeper].push([t0, gx - 0.3, 0], [t0 + 5.9, gx - 0.3, 0]); tracks[other].push([t0, gx - 18, 22], [t0 + 5.9, gx - 18, 22]);
      ballT.push([t0, gx - 11, 0.11, 0], [t0 + 3.4, gx - 11, 0.11, 0]);
      if (ok) ballT.push([t0 + 3.8, gx + 0.2, 0.5 + (i % 3) * 0.6, side * 2.6], [t0 + 4.4, gx + 1.4, 0.3, side * 2.8], [t0 + 5.9, gx + 1.4, 0.11, side * 2.8]);
      else ballT.push([t0 + 3.8, gx - 0.6, 0.6, side * 1.8], [t0 + 4.6, gx - 6, 0.11, side * 6], [t0 + 5.9, gx - 6, 0.11, side * 6]);
      act.push(kick(sh, t0 + 3.4), dive(keeper, t0 + 3.45, ok ? -side : side), [t0 + 3.9, () => { if (ok) { st.pens[tk]++; sfx('roar'); } else sfx('ooh'); log(`🥅 第 ${i + 1} 罚 ${TEAMS[tk].n} ${PK(sh).zh}:${ok ? '罚进 ✅' : '被' + PK(keeper).zh + '扑出 ❌'}(点球 英 ${st.pens.E}–${st.pens.A} 阿)`); HUD.pensRow = true; }], [t0 + 5.9, () => { PK(keeper).pose = null; PK(keeper).m.rotation.set(0, 0, 0); }]);
    });
    // 其余球员在中圈手拉手看
    return { dur: PENS.length * each + 2, tracks, ball: ballT, act, freeze: false, noRef: true, step: () => { players.forEach(p => { if (!p.on || tracks[p.team + ':' + p.name]) return; const i = onT(p.team).indexOf(p); p.x += ((p.team === 'E' ? -2 : 2) + Math.cos(i) * 0.8 - p.x) * 0.05; p.z += (-10 + i * 1.1 - p.z) * 0.05; p.h = Math.PI / 2; }); ref.x += (gx - 12 - ref.x) * 0.05; ref.z += (6 - ref.z) * 0.05; } };
  }

  /* ---------------- 8. 声音(合成) ---------------- */
  let ac = null;
  function sfx(k) {
    try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime;
      if (k === 'whistle') { const o = ac.createOscillator(), g2 = ac.createGain(); o.frequency.value = 2900; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 30; lg.gain.value = 120; lfo.connect(lg); lg.connect(o.frequency); g2.gain.setValueAtTime(0.08, t); g2.gain.setValueAtTime(0.08, t + 0.5); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g2); g2.connect(ac.destination); o.start(t); lfo.start(t); o.stop(t + 0.7); lfo.stop(t + 0.7); }
      else { const len = k === 'roar' ? 2.5 : 1.2, b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g2 = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = k === 'roar' ? 900 : 500; g2.gain.value = k === 'roar' ? 0.35 : 0.2; s.connect(f); f.connect(g2); g2.connect(ac.destination); s.start(t); }
    } catch (e) {}
  }

  /* ---------------- 9. 界面 ---------------- */
  const HUD = { pensRow: null };
  function log(s) { $('log').textContent = s; }
  function showSceneTitle(e) { const b = $('banner'); b.innerHTML = `<b>${e.t}</b><span>${e.d}</span>`; b.hidden = false; clearTimeout(b._t); b._t = setTimeout(() => b.hidden = true, 9000); log(e.t + ' — ' + e.d); }
  function renderEvents() { $('evs').innerHTML = EV.map((e, i) => `<button data-e="${i}" class="${i < st.evI ? 'past' : ''}">${e.t}</button>`).join(''); $('evs').querySelectorAll('[data-e]').forEach(b => b.onclick = () => jump(+b.dataset.e)); }
  function drawBoard() {
    const sc = `${st.score.E} – ${st.score.A}` + (HUD.pensRow ? `  (点球 ${st.pens.E}–${st.pens.A})` : '');
    $('score').innerHTML = `<span class="tE">🏴 英格兰</span> <b>${sc}</b> <span class="tA">阿根廷 🇦🇷</span> <i>${clockStr()} ${PER[st.per].n}</i>`;
    sbG.fillStyle = '#111'; sbG.fillRect(0, 0, 512, 128); sbG.fillStyle = '#ffd54f'; sbG.font = 'bold 44px monospace'; sbG.textAlign = 'center'; sbG.fillText(`ENG ${st.score.E}-${st.score.A} ARG`, 256, 60); sbG.font = '30px monospace'; sbG.fillStyle = '#fff'; sbG.fillText(clockStr() + (HUD.pensRow ? `  PEN ${st.pens.E}-${st.pens.A}` : ''), 256, 108); sbT.needsUpdate = true;
  }
  $('play').onclick = () => { st.run = !st.run; $('play').textContent = st.run ? '⏸ 暂停' : '▶ 继续'; };
  $('spd').onchange = e => { st.speed = +e.target.value; };
  document.querySelectorAll('[data-cam]').forEach(b => b.onclick = () => { st.cam = b.dataset.cam; document.querySelectorAll('[data-cam]').forEach(x => x.classList.toggle('on', x === b)); $('fpsel').hidden = st.cam !== 'fp'; });
  $('fpsel').innerHTML = players.map(p => `<option value="${p.team}:${p.num}">${TEAMS[p.team].n} ${p.num} ${p.zh}</option>`).join('');
  $('fpsel').value = 'E:20'; $('fpsel').onchange = e => { st.fp = e.target.value; };
  $('labels').onclick = () => { st.labels = !st.labels; $('labels').classList.toggle('on', st.labels); };
  $('info').onclick = () => { $('cardin').innerHTML = `<button class="x">✕</button><h3>⚽ 1998 世界杯 1/8 决赛</h3><p>1998 年 6 月 30 日 · 法国圣艾蒂安 若弗鲁瓦-吉夏尔球场 · 主裁判 金·米尔顿·尼尔森(丹麦)</p>
      <p><b>英格兰</b>(主教练 ${TEAMS.E.coach}):${TEAMS.E.players.map(r => r[0] + ' ' + r[2]).join('、')};替补上场:索斯盖特、默森、巴蒂</p>
      <p><b>阿根廷</b>(主教练 ${TEAMS.A.coach}):${TEAMS.A.players.map(r => r[0] + ' ' + r[2]).join('、')};替补上场:克雷斯波、加利亚多、贝尔蒂</p>
      <p>比分 2–2(加时赛无进球),点球大战阿根廷 4–3 获胜。</p><small>球员是统一风格的卡通人物;关键事件按史实重演,动作细节是示意;其余时间的传球跑位由程序自动模拟。</small>`; $('card').hidden = false; };
  $('card').onclick = e => { if (e.target.id === 'card' || e.target.classList.contains('x')) $('card').hidden = true; };

  /* ---------------- 10. 相机 ---------------- */
  const orbit = { th: 0.5, ph: 0.9, r: 95 };
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag || st.cam !== 'god') return; orbit.th -= (e.movementX || 0) * 0.005; orbit.ph = Math.max(0.1, Math.min(1.45, orbit.ph - (e.movementY || 0) * 0.005)); });
  canvas.addEventListener('pointerup', () => drag = null);
  canvas.addEventListener('wheel', e => { orbit.r = Math.max(20, Math.min(200, orbit.r * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });
  const camT = V(0, 0, 0);
  function updateCamera(dt) {
    const b = ball.position;
    camT.lerp(V(b.x, 0, b.z), Math.min(1, dt * 3));
    if (st.cam === 'tv') { camera.position.set(camT.x * 0.8, 21, 54); camera.lookAt(camT.x, 0, camT.z * 0.5); camera.fov = 30; }
    else if (st.cam === 'god') { camera.position.set(orbit.r * Math.sin(orbit.ph) * Math.sin(orbit.th), orbit.r * Math.cos(orbit.ph), orbit.r * Math.sin(orbit.ph) * Math.cos(orbit.th)); camera.lookAt(0, 0, 0); camera.fov = 50; }
    else if (st.cam === 'ball') { const h = st.hold || (st.fly && st.fly.recv) || null, d = h ? dir(h.team) : 1; camera.position.lerp(V(camT.x - d * 14, 7, camT.z + 4), Math.min(1, dt * 2)); camera.lookAt(camT.x + d * 6, 0.5, camT.z); camera.fov = 55; }
    else { const [tk, num] = st.fp.split(':'), p = players.find(q => q.team === tk && q.num === +num); if (p && p.on) { const fx = Math.sin(p.h), fz = Math.cos(p.h); camera.position.set(p.x + fx * 0.25, 1.65, p.z + fz * 0.25); camera.lookAt(p.x + fx * 10, 1.2, p.z + fz * 10); } camera.fov = 70; }
    camera.updateProjectionMatrix();
  }

  /* ---------------- 11. 主循环 ---------------- */
  function animPlayer(p, dt) {
    const m = p.m; m.position.set(p.x, 0, p.z); m.rotation.y = p.h;
    if (p.pose && p.pose.k === 'fall') { p.pose.t += dt; m.rotation.x = Math.min(1.45, p.pose.t * 6); m.position.y = 0.1; }
    else if (p.pose && p.pose.k === 'dive') { p.pose.t += dt; const k = Math.min(1, p.pose.t * 4); m.rotation.z = -p.pose.side * (p.team === 'E' ? 1 : 1) * 1.35 * k * Math.sign(Math.cos(p.h) || 1); m.position.y = Math.sin(Math.min(1, p.pose.t * 2.5) * Math.PI) * 0.7; m.position.x += Math.cos(p.h) * p.pose.side * k * 1.2; }
    else { m.rotation.x = 0; m.rotation.z = 0; p.ph += dt * Math.min(12, 3 + p.sp * 1.3); CityModels.walkCrew(m, p.ph, Math.min(0.8, p.sp / 8)); }
    if (p.kick > 0) { p.kick -= dt; m.userData.legR.rotation.x = -1.3 * Math.sin((0.35 - p.kick) / 0.35 * Math.PI); }
    if (p.card) { p.card.t += dt; }
    if (p.lab) p.lab.visible = st.labels && p.on;
  }
  // 裁判手里的牌
  const cardM = new T.Mesh(new T.PlaneGeometry(0.12, 0.16), new T.MeshBasicMaterial({ color: 0xffeb3b, side: T.DoubleSide })); cardM.visible = false; scene.add(cardM);
  let last = performance.now();
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  function frame(now) {
    const rdt = Math.min(0.05, (now - last) / 1000); last = now;
    if (st.run && !st.done) {
      if (st.scene) sceneStep(rdt);
      else {
        const pr = PER[st.per];
        if (pr.pens) { const e = EV[st.evI]; if (e && e.scene === 'pens') { st.evI++; renderEvents(); startScene(e); } }
        else {
          const simDt = rdt * st.speed; st.sec += simDt;
          // 动作模拟用较慢的"现实"时间,保证跑动看起来自然
          simStep(rdt * Math.min(3, Math.max(1, st.speed / 30)));
          const e = EV[st.evI];
          if (e && (e.p < st.per || e.p === st.per && minute() >= e.m)) { st.evI++; renderEvents(); applyEffectsNow(e); }
          if (st.sec >= pr.dur * 60) { st.per++; st.sec = 0; if (!PER[st.per].pens) kickoffPositions(st.per % 2 ? 'A' : 'E'); }
        }
      }
    }
    players.forEach(p => { if (p.on || p.pose || (st.scene && st.scene.e.red && p.name === 'Beckham')) { p.m.visible = true; animPlayer(p, rdt); } else p.m.visible = false; });
    ref.m.position.set(ref.x, 0, ref.z); ref.m.rotation.y = Math.atan2(ball.position.x - ref.x, ball.position.z - ref.z); ref.ph += rdt * 5; CityModels.walkCrew(ref.m, ref.ph, 0.3);
    const carded = players.find(p => p.card && p.card.t < 1.5);
    if (carded) { cardM.visible = true; cardM.material.color.setHex(carded.card.kind === 'red' ? 0xe53935 : 0xffeb3b); cardM.position.set(ref.x, 2.3, ref.z); ref.m.userData.armR.rotation.x = -2.9; } else { cardM.visible = false; }
    ball.rotation.x += rdt * 8;
    drawBoard(); updateCamera(rdt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function applyEffectsNow(e) {
    if (e.scene) { applyEffects({ red: e.red, sub: e.sub }); startScene(e); if (e.score) { const fn = () => { st.score[e.score]++; }; st.scene.def.act.push([st.scene.def.ball[st.scene.def.ball.length - 2][0], fn]); } }
    else { applyEffects(e); log(e.t + ' — ' + e.d); }
  }
  // 红牌:让贝克汉姆在重演结束前还能看见
  const _apply = applyEffects;
  kickoffPositions('E'); renderEvents(); log(EV[0].t + ' — ' + EV[0].d); st.evI = 1; drawBoard();
  requestAnimationFrame(frame);
  window.Match = { st, jump, players, EV, ball };
})();
