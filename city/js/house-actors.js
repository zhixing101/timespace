/**
 * city/js/house-actors.js — 白蓝机器人和玄凤鹦鹉(模型 + 动作 + 行为)
 * 依赖:lib/three.min.js、house-build.js、house-content.js
 * 提供(全局 HouseActors):
 *   HouseActors.init(world) → { robot, bird }
 *   world 由 house.js 提供:{ scene, H(HouseBuild 结果), heightAt(x,z,fl), say(text, who), toast(text), speed(), playerPos() }
 * 机器人:9 种模式(做饭/洗碗/洗衣/扫地/收拾/弹琴/读书/自由活动/受控),默认 7 分钟;电量低于 10% 自动回充电座。
 * 小鸟:在笼子里吃东西喝水;打开笼门会飞出来,停在沙发、电视、窗帘杆上,也会落到机器人头上或肩膀上;偶尔拉便便,扫地模式下机器人会去擦掉。
 */
const HouseActors = (function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  let W = null, HB = null;
  const M = (c, o) => HouseBuild.mat(c, o);
  const PH = {};
  function mesh(geo, c, o) { const m = new T.Mesh(geo, c && c.isMaterial ? c : (o && o.phong) ? (PH[c + ':' + o.phong] = PH[c + ':' + o.phong] || new T.MeshPhongMaterial({ color: c, shininess: o.phong, specular: 0x666666, emissive: c === 0xf4f6f8 ? 0x2a2c30 : 0 })) : M(c, o)); return m; }
  const cap = (r, l, c, o) => mesh(new T.CapsuleGeometry(r, l, 6, 14), c, o);
  const box = (w, h, d, c, o) => mesh(new T.BoxGeometry(w, h, d), c, o);
  const sph = (r, c, o) => mesh(new T.SphereGeometry(r, 18, 12), c, o);
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const grp = (...a) => { const g = new T.Group(); a.forEach(m => g.add(m)); return g; };

  /* ================= 机器人模型 ================= */
  const WHITE = 0xf4f6f8, BLUE = 0x1e3fb0, GREY = 0x9aa3ad, DARK = 0x1c2230;
  function robotModel() {
    const R = new T.Group(), P = {};
    const shell = { phong: 90 };
    const hips = new T.Group(); hips.position.y = 0.76; R.add(hips); P.hips = hips;
    // 骨盆:白色 + 蓝色两侧
    hips.add(at(box(0.24, 0.1, 0.15, WHITE, shell), 0, 0, 0), at(box(0.07, 0.11, 0.16, BLUE, shell), -0.12, -0.01, 0), at(box(0.07, 0.11, 0.16, BLUE, shell), 0.12, -0.01, 0));
    // 躯干
    const torso = new T.Group(); torso.position.y = 0.05; hips.add(torso); P.torso = torso;
    const body = at(cap(0.115, 0.2, WHITE, shell), 0, 0.2, 0); body.scale.set(1.15, 1, 0.75); torso.add(body);
    torso.add(at(box(0.2, 0.06, 0.13, BLUE, shell), 0, 0.04, 0));   // 腰部蓝色
    const led = at(sph(0.012, 0x22dd66, { basic: true }), 0, 0.3, 0.09); torso.add(led); P.led = led;
    torso.add(at(sph(0.006, DARK), 0, 0.24, 0.088));
    // 背后的电源开关
    const sw = at(box(0.05, 0.03, 0.02, 0x333333), 0, 0.3, -0.09); torso.add(sw); P.sw = sw;
    // 头:颈 + 环形面罩(像照片里的"眼镜框"头)
    const neck = new T.Group(); neck.position.y = 0.43; torso.add(neck); P.neck = neck;
    neck.add(at(mesh(new T.CylinderGeometry(0.025, 0.03, 0.07, 12), GREY), 0, 0.03, 0));
    const head = new T.Group(); head.position.y = 0.08; neck.add(head); P.head = head;
    const ring = mesh(new T.TorusGeometry(0.075, 0.022, 12, 32), WHITE, shell); ring.scale.set(1.35, 0.85, 1.6); ring.position.set(0, 0.07, 0.01); head.add(ring);
    const visor = mesh(new T.CircleGeometry(0.07, 24), DARK, { phong: 120 }); visor.scale.set(1.3, 0.8, 1); visor.position.set(0, 0.07, 0.035); head.add(visor);
    const eyes = [];
    for (const x of [-0.035, 0.035]) { const e = at(mesh(new T.CircleGeometry(0.016, 16), 0x6fd3ff, { basic: true }), x, 0.075, 0.037); head.add(e); eyes.push(e); }
    P.eyes = eyes;
    head.add(at(box(0.06, 0.07, 0.05, WHITE, shell), 0, 0.02, -0.04));
    // 手臂
    for (const s of [-1, 1]) {
      const sh = new T.Group(); sh.position.set(s * 0.165, 0.36, 0); torso.add(sh); sh.rotation.order = 'YXZ';
      sh.add(at(sph(0.05, BLUE, shell), 0, 0, 0));
      const up = at(cap(0.035, 0.16, WHITE, shell), 0, -0.11, 0); sh.add(up);
      const el = new T.Group(); el.position.y = -0.22; sh.add(el);
      el.add(at(sph(0.034, GREY), 0, 0, 0), at(cap(0.032, 0.14, WHITE, shell), 0, -0.1, 0), at(mesh(new T.CylinderGeometry(0.04, 0.04, 0.05, 14), BLUE, shell), 0, -0.17, 0));
      const hand = new T.Group(); hand.position.y = -0.22; el.add(hand);
      hand.add(at(box(0.055, 0.06, 0.025, WHITE, shell), 0, -0.02, 0));
      for (let f = 0; f < 4; f++) hand.add(at(box(0.011, 0.05, 0.014, WHITE), -0.02 + f * 0.013, -0.075, 0.003));
      const th = at(box(0.012, 0.035, 0.014, WHITE), -s * 0.032, -0.03, 0.01); th.rotation.z = s * 0.5; hand.add(th);
      P[s < 0 ? 'shL' : 'shR'] = sh; P[s < 0 ? 'elL' : 'elR'] = el; P[s < 0 ? 'handL' : 'handR'] = hand;
    }
    // 腿
    for (const s of [-1, 1]) {
      const hp = new T.Group(); hp.position.set(s * 0.075, -0.04, 0); hips.add(hp);
      hp.add(at(sph(0.05, BLUE, shell), 0, 0, 0), at(cap(0.045, 0.22, WHITE, shell), 0, -0.17, 0));
      const kn = new T.Group(); kn.position.y = -0.34; hp.add(kn);
      const cap1 = mesh(new T.CylinderGeometry(0.04, 0.04, 0.03, 18), WHITE, shell); cap1.rotation.z = Math.PI / 2; cap1.position.x = s * 0.035; kn.add(cap1);
      kn.add(at(mesh(new T.TorusGeometry(0.03, 0.006, 6, 18), GREY), s * 0.05, 0, 0)); kn.children.slice(-1)[0].rotation.y = Math.PI / 2;
      kn.add(at(cap(0.04, 0.24, WHITE, shell), 0, -0.17, 0));
      const an = new T.Group(); an.position.y = -0.36; kn.add(an);
      // 运动鞋:白色鞋面 + 深蓝鞋底 + 勾形条纹
      an.add(at(box(0.09, 0.05, 0.19, WHITE, shell), 0, -0.02, 0.035), at(box(0.095, 0.02, 0.2, DARK), 0, -0.05, 0.035), at(box(0.092, 0.012, 0.09, BLUE), 0, -0.01, 0.04));
      P[s < 0 ? 'hipL' : 'hipR'] = hp; P[s < 0 ? 'kneeL' : 'kneeR'] = kn; P[s < 0 ? 'ankL' : 'ankR'] = an;
    }
    // 拿在手上的东西挂在右手
    const held = new T.Group(); held.position.set(0, -0.08, 0.04); P.handR.add(held); P.held = held;
    R.userData.P = P;
    R.traverse(o => { if (o.isMesh) o.userData.robot = true; });
    return R;
  }

  /* ================= 小鸟模型(玄凤鹦鹉,黄化) ================= */
  function birdModel() {
    const B = new T.Group(), P = {}, body = new T.Group(); B.add(body); P.body = body;
    const cream = 0xf7f1bf, yellow = 0xf6dc4a, white = 0xfbf8e6;
    const torso = sph(0.06, cream); torso.scale.set(0.85, 1.25, 0.9); torso.position.set(0, 0.085, 0); body.add(torso);
    const belly = sph(0.055, white); belly.scale.set(0.8, 1.1, 0.7); belly.position.set(0, 0.075, 0.02); body.add(belly);
    const head = new T.Group(); head.position.set(0, 0.17, 0.012); body.add(head); P.head = head;
    head.add(sph(0.043, yellow));
    // 冠羽:几根向上向后翘的细羽毛
    for (let i = 0; i < 6; i++) { const f = mesh(new T.ConeGeometry(0.008, 0.08 + (i % 3) * 0.02, 5), yellow); f.position.set((i - 2.5) * 0.004, 0.065, -0.005 - i * 0.002); f.rotation.x = -0.35 - i * 0.07; head.add(f); }
    // 橘色脸颊
    for (const s of [-1, 1]) { const c = mesh(new T.CircleGeometry(0.014, 14), 0xf26a2e); c.position.set(s * 0.038, -0.006, 0.014); c.rotation.y = s * 1.15; head.add(c);
      const e = sph(0.0075, 0x111111, { phong: 120 }); e.position.set(s * 0.03, 0.012, 0.026); head.add(e); }
    const beak = mesh(new T.ConeGeometry(0.012, 0.03, 8), 0xb7ad9c); beak.rotation.x = Math.PI / 2 + 0.6; beak.position.set(0, -0.012, 0.045); head.add(beak);
    // 翅膀(可以扇动)
    for (const s of [-1, 1]) { const w = new T.Group(); w.position.set(s * 0.045, 0.12, -0.005); body.add(w); const f = sph(0.05, white); f.scale.set(0.25, 1.1, 0.75); f.position.set(s * 0.008, -0.04, -0.01); w.add(f); const tip = mesh(new T.ConeGeometry(0.02, 0.09, 6), 0xf3eccc); tip.position.set(s * 0.01, -0.1, -0.03); tip.rotation.x = Math.PI - 0.3; w.add(tip); P[s < 0 ? 'wingL' : 'wingR'] = w; }
    // 尾巴
    const tail = mesh(new T.ConeGeometry(0.022, 0.16, 6), 0xf1eac4); tail.position.set(0, 0.01, -0.07); tail.rotation.x = -2.2; body.add(tail); P.tail = tail;
    // 脚
    for (const s of [-1, 1]) { const l = mesh(new T.CylinderGeometry(0.004, 0.004, 0.025, 5), 0xe9a7a0); l.position.set(s * 0.018, 0.012, 0.01); body.add(l); const t = box(0.012, 0.004, 0.03, 0xe9a7a0); t.position.set(s * 0.018, 0.002, 0.016); body.add(t); }
    B.userData.P = P;
    return B;
  }

  /* ================= 导航图 ================= */
  // 名字: [x, z, 楼层]
  const N = {
    out: [13.0, 1.4, 1], genkan: [11.0, 1.4, 1], corrE: [10.6, 2.4, 1], corrS: [10.15, 2.4, 1], stairBot: [10.15, 3.5, 1], stairTop: [6.9, 3.5, 2],
    corrM: [9.3, 2.4, 1], washIn: [9.3, 1.0, 1], basin: [9.3, -1.25, 1], washer: [9.3, 1.3, 1], washW: [9.0, -1.0, 1], bathIn: [7.4, -1.0, 1],
    corrT: [7.6, 2.4, 1], toilet1: [7.6, 1.3, 1], corrW: [6.6, 2.4, 1], din1: [5.3, 2.5, 1], kEnt: [5.3, 1.12, 1], aisle: [3.0, 1.12, 1], sink: [2.1, 1.05, 1], stove: [3.9, 1.05, 1], fridge: [0.6, 1.25, 1], aisleW: [0.95, 1.12, 1],
    din2: [5.3, 3.5, 1], table: [4.1, 3.45, 1], din3: [5.3, 4.6, 1], liv1: [6.8, 4.6, 1], liv2: [9.3, 4.7, 1], tv: [10.4, 6.4, 1], liv3: [9.3, 8.3, 1], cage: [10.6, 8.0, 1], dock: [11.35, 4.5, 1], livWin: [8.6, 8.5, 1], sofaFront: [9.05, 6.4, 1],
    tatDoor: [4.0, 4.85, 1], tat1: [4.0, 5.85, 1], tatW: [1.8, 5.85, 1], bench: [1.2, 6.0, 1], tatWin: [3.0, 8.5, 1],
    hall2: [6.6, 2.2, 2], hall2W: [4.6, 1.5, 2], land: [5.6, 3.5, 2], corr2: [9.0, 2.7, 2], studyIn: [9.0, 1.8, 2], desk: [10.1, 1.45, 2], shelf: [8.95, 1.2, 2], corr2E: [10.05, 2.7, 2], toilet2: [11.0, 3.2, 2],
    bigDoor: [5.4, 3.55, 2], bigIn: [5.4, 4.85, 2], closet: [2.2, 5.0, 2], bigMid: [4.2, 6.2, 2], winB: [3.8, 8.55, 2], bal1: [3.8, 9.65, 2], balM: [6.0, 9.65, 2], bal2: [9.1, 9.65, 2], winS: [9.1, 8.55, 2], smallMid: [8.0, 6.0, 2], smallIn: [6.7, 4.85, 2], smallDoor: [6.7, 3.55, 2]
  };
  const E = [['out', 'genkan'], ['genkan', 'corrE'], ['corrE', 'corrS'], ['corrS', 'stairBot'], ['stairBot', 'stairTop'], ['corrS', 'corrM'], ['corrM', 'washIn'], ['washIn', 'washer'], ['washIn', 'basin'], ['washIn', 'washW'], ['washW', 'bathIn'],
    ['corrM', 'corrT'], ['corrT', 'toilet1'], ['corrT', 'corrW'], ['corrW', 'din1'], ['din1', 'kEnt'], ['kEnt', 'stove'], ['stove', 'aisle'], ['aisle', 'sink'], ['sink', 'aisleW'], ['aisleW', 'fridge'], ['din1', 'din2'], ['din2', 'table'], ['din2', 'din3'], ['din3', 'liv1'], ['liv1', 'liv2'], ['liv2', 'dock'], ['liv2', 'tv'], ['tv', 'sofaFront'], ['liv2', 'sofaFront'], ['tv', 'liv3'], ['liv3', 'cage'], ['liv3', 'livWin'], ['sofaFront', 'liv3'],
    ['din3', 'tatDoor'], ['tatDoor', 'tat1'], ['tat1', 'tatW'], ['tatW', 'bench'], ['tat1', 'tatWin'],
    ['stairTop', 'land'], ['stairTop', 'hall2'], ['land', 'hall2'], ['hall2', 'hall2W'], ['hall2', 'corr2'], ['corr2', 'studyIn'], ['studyIn', 'desk'], ['studyIn', 'shelf'], ['corr2', 'corr2E'], ['corr2E', 'toilet2'],
    ['land', 'bigDoor'], ['bigDoor', 'bigIn'], ['bigIn', 'closet'], ['bigIn', 'bigMid'], ['bigMid', 'winB'], ['winB', 'bal1'], ['bal1', 'balM'], ['balM', 'bal2'], ['bal2', 'winS'], ['winS', 'smallMid'], ['smallMid', 'smallIn'], ['smallIn', 'smallDoor'], ['smallDoor', 'stairTop'], ['bigDoor', 'smallDoor']];
  const ADJ = {}; E.forEach(([a, b]) => { (ADJ[a] = ADJ[a] || []).push(b); (ADJ[b] = ADJ[b] || []).push(a); });
  const dist = (a, b) => Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]) + (N[a][2] !== N[b][2] ? 2 : 0);
  function path(a, b) {
    const d = { [a]: 0 }, prev = {}, open = new Set([a]);
    while (open.size) { let u = null; open.forEach(k => { if (u === null || d[k] < d[u]) u = k; }); open.delete(u); if (u === b) break;
      for (const v of ADJ[u] || []) { const nd = d[u] + dist(u, v); if (d[v] === undefined || nd < d[v]) { d[v] = nd; prev[v] = u; open.add(v); } } }
    const out = [b]; let k = b; while (k !== a) { k = prev[k]; if (k === undefined) return [b]; out.unshift(k); } return out;
  }
  function nearest(x, z, fl) { let best = null, bd = 1e9; for (const k in N) { if (N[k][2] !== fl) continue; const d = Math.hypot(N[k][0] - x, N[k][1] - z); if (d < bd) { bd = d; best = k; } } return best; }

  /* ================= 机器人 ================= */
  const TASKS = {
    cook: { icon: '🍳', zh: '做饭', ja: '料理', nl: 'koken', en: 'cooking', fr: 'la cuisine' },
    dish: { icon: '🍽', zh: '洗碗', ja: '皿洗い', nl: 'afwassen', en: 'washing dishes', fr: 'la vaisselle' },
    laundry: { icon: '👕', zh: '洗衣', ja: '洗濯', nl: 'de was', en: 'the laundry', fr: 'la lessive' },
    sweep: { icon: '🧹', zh: '扫地', ja: '掃除', nl: 'schoonmaken', en: 'cleaning the floor', fr: 'le ménage' },
    tidy: { icon: '🧺', zh: '收拾', ja: '片付け', nl: 'opruimen', en: 'tidying up', fr: 'le rangement' },
    piano: { icon: '🎹', zh: '弹琴', ja: 'ピアノ', nl: 'piano spelen', en: 'playing the piano', fr: 'le piano' },
    read: { icon: '📖', zh: '读书', ja: '読書', nl: 'voorlezen', en: 'reading aloud', fr: 'la lecture' },
    free: { icon: '🎈', zh: '自由活动', ja: '自由時間', nl: 'vrije tijd', en: 'free time', fr: 'temps libre' },
    manual: { icon: '🎮', zh: '受控', ja: '手動操作', nl: 'handbediening', en: 'manual control', fr: 'le contrôle manuel' }
  };
  const STOP = { stop: true };
  function makeRobot() {
    const g = robotModel(), P = g.userData.P;
    const R = { g, P, on: false, bat: 86, charging: false, x: 11.35, z: 4.5, y: 0, fl: 1, h: -Math.PI / 2, node: 'dock', task: null, tok: 0, t0: 0, dur: 7, simT: 0, pose: 'off', ph: 0, act: 0, holding: null, sitY: null, look: null, keyHit: [], speed: 1, vel: 0, bubble: '' };
    W.scene.add(g);
    const sim = () => R.simT;
    function place() { g.position.set(R.x, R.y, R.z); g.rotation.y = R.h; }
    R.place = place;
    /* ---- 等待原语(按模拟时间) ---- */
    function guard(tok) { if (tok !== R.tok) throw STOP; }
    function wait(sec, tok) { const end = sim() + sec; return new Promise(res => { const f = () => { if (tok !== R.tok) return res('stop'); if (sim() >= end) return res(); requestAnimationFrame(f); }; f(); }).then(r => { if (r === 'stop') throw STOP; }); }
    async function face(x, z, tok) { R.h = Math.atan2(x - R.x, z - R.z); place(); await wait(0.15, tok); }
    /** 走到某点(直线) */
    function walkTo(x, z, fl, tok) {
      return new Promise((res, rej) => {
        const f = () => {
          if (tok !== R.tok) return rej(STOP);
          const dx = x - R.x, dz = z - R.z, d = Math.hypot(dx, dz);
          if (d < 0.05) { R.x = x; R.z = z; if (fl) R.fl = fl; R.y = W.heightAt(R.x, R.z, R.fl); place(); R.vel = 0; return res(); }
          R.vel = 0.75; const st = Math.min(d, R.vel * R.dt * R.speed);
          const th = Math.atan2(dx, dz); let dh = th - R.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); R.h += dh * Math.min(1, R.dt * R.speed * 8);
          R.x += dx / d * st; R.z += dz / d * st;
          const s = W.stairs, inS = R.x > s.x1 - 0.3 && R.x < s.x0 + 0.45 && R.z > s.z0 && R.z < s.z1;
          if (inS) { const ty = W.stairH(R.x); R.y += (ty - R.y) * Math.min(1, R.dt * R.speed * 14); R.z += (s.z0 + 0.5 - R.z) * Math.min(1, R.dt * 4); R.fl = ty > HB.F2 / 2 ? 2 : 1; } else R.y = W.heightAt(R.x, R.z, R.fl);
          R.pose = 'walk'; place(); requestAnimationFrame(f);
        };
        f();
      });
    }
    async function go(name, tok) {
      await battery(tok);
      const start = R.node && N[R.node] && Math.hypot(N[R.node][0] - R.x, N[R.node][1] - R.z) < 0.3 ? R.node : nearest(R.x, R.z, R.fl);
      const p = path(start, name);
      if (start !== R.node && N[start]) await walkTo(N[start][0], N[start][1], N[start][2], tok);
      for (const k of p) { const n = N[k]; await walkTo(n[0], n[1], n[2], tok); R.node = k; }
      R.pose = 'stand';
    }
    async function goPoint(x, z, fl, tok) { const k = nearest(x, z, fl); await go(k, tok); await walkTo(x, z, fl, tok); R.node = null; R.pose = 'stand'; }
    async function act(pose, sec, tok) { await battery(tok); R.pose = pose; R.act = 0; await wait(sec, tok); }
    /** 电量检查:低于 10% 先去充电 */
    async function battery(tok) {
      if (R.bat >= 10 || R.charging) return;
      say(HouseContent.phrase('low')); W.toast('🔋 电量低于 10%,机器人去充电');
      R.charging = true; const saved = R.holding; drop();
      try {
        const p = path(R.node && Math.hypot(N[R.node][0] - R.x, N[R.node][1] - R.z) < 0.3 ? R.node : nearest(R.x, R.z, R.fl), 'dock');
        for (const k of p) { const n = N[k]; await walkTo(n[0], n[1], n[2], tok); R.node = k; }
        await face(12, 4.5, tok); R.h = -Math.PI / 2; R.pose = 'charge';
        while (R.bat < 100) await wait(1, tok);
        say(HouseContent.phrase('full'));
      } finally { R.charging = false; }
      if (saved) hold(saved.kind);
    }
    /* ---- 手里的东西 ---- */
    function hold(kind) {
      drop(); let m;
      if (kind === 'food') m = grp(at(box(0.12, 0.08, 0.1, 0xf9a825), 0, 0, 0.02), at(sph(0.04, 0xc62828), 0.02, 0.06, 0.02));
      else if (kind === 'plate') m = grp(at(mesh(new T.CylinderGeometry(0.11, 0.08, 0.025, 20), 0xffffff, { phong: 80 }), 0, 0, 0.05), at(mesh(new T.CylinderGeometry(0.1, 0.07, 0.025, 20), 0xffffff), 0, 0.03, 0.05));
      else if (kind === 'basket') m = at(box(0.42, 0.25, 0.3, 0xc9b28a), 0, -0.05, 0.15);
      else if (kind === 'mop') { m = grp(at(mesh(new T.CylinderGeometry(0.012, 0.012, 1.3, 8), 0x8d6e63), 0, -0.25, 0), at(box(0.32, 0.04, 0.1, 0x4fc3f7), 0, -0.9, 0.0)); m.rotation.x = 0.5; }
      else if (kind === 'book') m = at(box(0.17, 0.24, 0.03, R.book ? new T.Color(R.book.spine).getHex() : 0x2e6b3f), 0, -0.02, 0.06);
      else if (kind === 'cloth') m = HouseBuild.cloth(0x81c784);
      else if (kind === 'spatula') m = grp(at(mesh(new T.CylinderGeometry(0.008, 0.008, 0.28, 6), 0x5d4037), 0, -0.05, 0.05), at(box(0.06, 0.005, 0.07, 0x888888), 0, -0.2, 0.06));
      if (m) { P.held.add(m); R.holding = { kind, m }; }
    }
    function drop() { if (R.holding) { P.held.remove(R.holding.m); R.holding = null; } }
    function say(text) { R.bubble = text; R.bubbleT = 5; W.say(text, 'robot'); HouseContent.speak(text); }
    R.say = say;

    /* ---- 各个模式的脚本 ---- */
    const timeUp = () => R.simT - R.t0 >= R.dur * 60;
    const H = () => W.H;
    const S = {
      async cook(tok) {
        await go('fridge', tok); await face(0.55, 0.3, tok);
        H().fridge.open = 1; await act('reach', 1.5, tok); hold('food'); await act('reachLow', 1.2, tok); H().fridge.open = 0; await wait(0.5, tok);
        await go('sink', tok); await face(2.1, 0.3, tok); W.water(true); await act('wash', 6, tok); W.water(false);
        await go('stove', tok); await face(3.9, 0.3, tok); drop(); hold('spatula'); H().flames.forEach(f => f.visible = true); W.steam(true);
        while (!timeUp()) await act('stir', 3, tok);
        H().flames.forEach(f => f.visible = false); W.steam(false); drop(); hold('plate');
        await go('table', tok); await face(3.0, 3.45, tok); await act('reach', 1, tok); drop(); W.dishes(3); say(HouseContent.phrase('meal'));
      },
      async dish(tok) {
        if (W.dishCount() === 0) W.dishes(3);
        while (W.dishCount() > 0 && !timeUp()) { await go('table', tok); await face(3.0, 3.45, tok); await act('reach', 1.2, tok); W.dishes(W.dishCount() - 1); hold('plate'); await go('sink', tok); await face(2.1, 0.3, tok); W.water(true); await act('wash', 8, tok); W.water(false); await go('aisle', tok); await face(2.85, 0.3, tok); await act('reach', 1, tok); drop(); W.rack(1); }
        while (!timeUp()) { await go('sink', tok); await face(2.1, 0.3, tok); W.water(true); await act('wash', 5, tok); W.water(false); await act('stand', 2, tok); }
      },
      async laundry(tok) {
        await go('washer', tok); await face(9.0, 1.4, tok); await act('reachLow', 1.2, tok); hold('basket'); await face(10.0, 1.3, tok); await act('reach', 1.2, tok); drop();
        W.washer(true); const wEnd = R.simT + Math.min(R.dur * 60 * 0.45, 120);
        while (R.simT < wEnd && !timeUp()) await act('stand', 2, tok);
        W.washer(false); await act('reach', 1.5, tok); hold('basket');
        await go('bal1', tok);
        for (let i = 0; i < 6 && !timeUp(); i++) { await walkTo(HB.F2 && H().pole.x0 + 0.6 + i * 1.5, 9.4, 2, tok); await face(R.x, 10, tok); await act('hang', 1.5, tok); W.hangCloth(i); }
        drop(); while (!timeUp()) { await act('stand', 2, tok); await go(['balM', 'bal2', 'bal1'][Math.floor(R.simT / 5) % 3], tok); }
      },
      async sweep(tok) {
        hold('mop');
        const route = ['liv1', 'liv2', 'sofaFront', 'tv', 'liv3', 'livWin', 'liv3', 'din3', 'din2', 'din1', 'kEnt', 'aisle', 'corrW', 'corrM', 'corrE', 'genkan'];
        let i = 0;
        while (!timeUp()) {
          const dp = W.droppings().find(d => d.fl === R.fl || true);
          if (dp) { say(HouseContent.phrase('poop')); await goPoint(dp.x - 0.35, dp.z, dp.fl, tok); await face(dp.x, dp.z, tok); await act('mop', 4, tok); W.cleanDropping(dp); continue; }
          await go(route[i % route.length], tok); await act('mop', 2.5, tok); i++;
        }
        drop();
      },
      async tidy(tok) {
        let did = false;
        for (const c of H().closet.clothes) { if (timeUp()) break; if (!c.userData.out) continue; did = true; await goPoint(c.position.x < 6 ? 3.4 : c.position.x, Math.max(4.9, Math.min(8.6, c.position.z)), 2, tok); await act('reachLow', 1, tok); W.clothHome(c, false); hold('cloth'); await go('closet', tok); await face(2.2, 4.3, tok); await act('reach', 1.2, tok); drop(); W.clothHome(c, true); }
        if (W.booksOut()) { did = true; await go('shelf', tok); await face(8.3, 1.2, tok); await act('reach', 2, tok); W.booksHome(); }
        if (W.dishCount() > 0) { did = true; await S.dish(tok); }
        while (!timeUp()) { await go(['din2', 'tat1', 'liv2', 'liv3'][Math.floor(R.simT / 7) % 4], tok); await act('reachLow', 2, tok); W.curtainsTidy(); }
        if (!did) W.toast('🧺 家里已经很整齐了');
      },
      async piano(tok) {
        await go('bench', tok); R.h = -Math.PI / 2; place(); R.pose = 'sit'; R.sitY = 0.27; await wait(0.6, tok);
        const list = HouseContent.Tune.LIST(); let k = 0;
        while (!timeUp()) {
          const song = list[k++ % list.length]; W.toast('🎹 机器人弹奏:' + song.n);
          let ended = false; HouseContent.Tune.onEnd = () => { ended = true; };
          HouseContent.Tune.play(song.id, (m, d, left) => { if (tok === R.tok) R.keyHit.push({ m, d, left, t: performance.now() }); }, false);
          R.pose = 'piano';
          while (!ended && !timeUp()) await wait(0.5, tok);
          HouseContent.Tune.stop(); await wait(1.2, tok);
        }
        R.sitY = null;
      },
      async read(tok) {
        const books = HouseContent.books(); R.book = R.wantBook || books[Math.floor(Math.random() * books.length)]; R.wantBook = null;
        await go('shelf', tok); await face(8.3, 1.2, tok); await act('reach', 1.5, tok); hold('book'); W.bookOut(R.book, true);
        await go('desk', tok); R.h = Math.PI; place(); R.pose = 'sitRead'; R.sitY = 0.47; R.z = 1.15; place(); await wait(0.5, tok);
        const b = R.book, parts = [b.t, b.a, b.pre, ...(b.toc || []), b.rev, b.inf];
        let i = 0;
        while (!timeUp()) { const txt = parts[i % parts.length]; say(txt); W.subtitle('📖 ' + txt); await wait(Math.max(4, txt.length * 0.13), tok); i++; }
        R.sitY = null; R.z = 1.45; await go('shelf', tok); await face(8.3, 1.2, tok); await act('reach', 1, tok); drop(); W.bookOut(b, false); W.subtitle('');
      },
      async free(tok) {
        const spots = ['livWin', 'tv', 'cage', 'tatWin', 'table', 'genkan', 'liv2'];
        while (!timeUp()) {
          const s = spots[Math.floor(Math.random() * spots.length)]; await go(s, tok);
          if (s === 'cage') { await face(11.3, 8.35, tok); say(HouseContent.phrase('bird')); W.birdInvite(); await act('wave', 3, tok); }
          else if (s === 'tv') { W.tvOn(true); await go('sofaFront', tok); await face(11.6, 6.4, tok); await act('stand', 8, tok); }
          else if (s === 'livWin' || s === 'tatWin') { await face(R.x, 10, tok); W.curtainOpen(R.x, 1); await act('stand', 5, tok); }
          else { await act('look', 4, tok); }
        }
      },
      async manual(tok) { R.pose = 'stand'; W.toast('🎮 方向键 / WASD 控制机器人走动'); while (!timeUp()) await wait(1, tok); }
    };
    /** 开始一个模式 */
    R.start = function (mode, minutes) {
      if (!R.on) { W.toast('机器人还没开机,先按电源开关'); return; }
      R.stopTask(); const tok = ++R.tok; R.task = mode; R.t0 = R.simT; R.dur = minutes;
      say(HouseContent.ack(TASKS[mode], minutes));
      (async () => {
        try { await wait(0.8, tok); await S[mode](tok); if (tok === R.tok) { say(HouseContent.phrase('done')); R.task = null; R.pose = 'stand'; drop(); if (R.bat < 30) await battery(tok); } }
        catch (e) { if (e !== STOP) console.error(e); }
      })();
    };
    R.stopTask = function () { R.tok++; R.task = null; R.sitY = null; drop(); HouseContent.Tune.stop(); W.water(false); W.steam(false); H().flames.forEach(f => f.visible = false); W.washer(false); if (R.on) R.pose = 'stand'; W.subtitle(''); };
    R.power = function (v) {
      v = v === undefined ? !R.on : v; if (v === R.on) return;
      if (!v) { say(HouseContent.phrase('off')); R.stopTask(); R.on = false; R.pose = 'off'; }
      else { R.on = true; R.pose = 'stand'; setTimeout(() => { if (!R.task) say(HouseContent.greet() + '!'); }, 400); }
      P.led.material = M(R.on ? 0x22dd66 : 0xdd3322, { basic: true }); P.eyes.forEach(e => e.material = M(R.on ? 0x6fd3ff : 0x223344, { basic: true }));
    };
    R.TASKS = TASKS;
    /** 受控模式:由 house.js 的键盘直接驱动 */
    R.drive = function (fw, turn, dt) {
      if (!R.on || R.task !== 'manual') return;
      R.h += turn * dt * 2.2; const sp = fw * 1.1 * dt, nx = R.x + Math.sin(R.h) * sp, nz = R.z + Math.cos(R.h) * sp;
      const p = W.move(R.x, R.z, nx, nz, R.fl, 0.22); R.x = p.x; R.z = p.z; R.fl = p.fl; R.y = p.y; R.node = null;
      R.pose = Math.abs(fw) > 0.01 ? 'walk' : 'stand'; R.vel = Math.abs(fw); place();
    };
    /** 每帧:电量、动作姿势 */
    R.update = function (dt, speed) {
      R.dt = dt; R.speed = speed; R.simT += dt * speed;
      if (R.on) R.bat = Math.max(0, R.bat - dt * speed * (R.pose === 'charge' ? 0 : R.task ? 0.06 : 0.01));
      if (R.pose === 'charge') R.bat = Math.min(100, R.bat + dt * speed * 0.55);
      if (R.on && R.bat <= 0) { R.power(false); W.toast('🔋 电量耗尽,机器人关机了'); }
      if (R.bubbleT > 0) R.bubbleT -= dt;
      animate(dt * Math.min(speed, 3));
    };
    /* ---- 姿势 ---- */
    const lerp = (o, k, v, s) => { o[k] += (v - o[k]) * s; };
    function animate(dt) {
      const s = Math.min(1, dt * 10), pose = R.pose, t = performance.now() / 1000;
      const tg = { hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, shL: 0.05, shR: 0.05, shLz: 0.08, shRz: -0.08, shLy: 0, shRy: 0, elL: -0.15, elR: -0.15, torso: 0, head: 0, headY: 0, hipsY: 0.76 };
      if (pose === 'walk') { R.ph += dt * R.speed * 7 * Math.max(0.6, R.vel); const a = Math.sin(R.ph); tg.hipL = -a * 0.45; tg.hipR = a * 0.45; tg.kneeL = Math.max(0, a) * 0.7; tg.kneeR = Math.max(0, -a) * 0.7; tg.shL = a * 0.35; tg.shR = -a * 0.35; tg.elL = tg.elR = -0.35; tg.hipsY = 0.76 + Math.abs(Math.cos(R.ph)) * 0.02; }
      else if (pose === 'off') { tg.head = 0.55; tg.torso = 0.12; tg.kneeL = tg.kneeR = 0.25; tg.hipL = tg.hipR = -0.12; tg.hipsY = 0.73; tg.elL = tg.elR = 0; }
      else if (pose === 'charge') { tg.head = 0.25; tg.shL = tg.shR = 0.05; }
      else if (pose === 'reach') { tg.shL = tg.shR = -1.25; tg.elL = tg.elR = -0.25; tg.torso = 0.08; }
      else if (pose === 'reachLow') { tg.shL = tg.shR = -0.9; tg.elL = tg.elR = -0.2; tg.torso = 0.45; tg.kneeL = tg.kneeR = 0.5; tg.hipL = tg.hipR = -0.55; tg.hipsY = 0.68; tg.head = 0.3; }
      else if (pose === 'wash') { const w = Math.sin(t * 9) * 0.15; tg.shL = -0.95 + w; tg.shR = -0.95 - w; tg.elL = tg.elR = -0.7; tg.torso = 0.15; tg.head = 0.35; }
      else if (pose === 'stir') { tg.shR = -1.0 + Math.sin(t * 5) * 0.15; tg.shRy = Math.cos(t * 5) * 0.2; tg.elR = -0.8; tg.shL = -0.5; tg.elL = -0.9; tg.head = 0.35; tg.torso = 0.08; }
      else if (pose === 'mop') { const w = Math.sin(t * 4); tg.shL = tg.shR = -0.75; tg.elL = tg.elR = -0.5; tg.shRy = w * 0.4; tg.shLy = w * 0.4; tg.torso = 0.15; tg.head = 0.3; }
      else if (pose === 'hang') { tg.shL = tg.shR = -2.6; tg.elL = tg.elR = -0.2; tg.head = -0.3; }
      else if (pose === 'wave') { tg.shR = -2.7; tg.shRz = -0.3 + Math.sin(t * 8) * 0.35; tg.elR = -0.3; tg.head = -0.1; }
      else if (pose === 'look') { tg.headY = Math.sin(t * 0.8) * 0.7; tg.head = -0.1; }
      else if (pose === 'sit' || pose === 'piano' || pose === 'sitRead') {
        tg.hipL = tg.hipR = -1.5; tg.kneeL = tg.kneeR = 1.5; tg.hipsY = (R.sitY || 0.45) + 0.05;
        if (pose === 'piano') { tg.shL = tg.shR = -1.05; tg.elL = tg.elR = -0.75; tg.head = 0.3; tg.torso = 0.05;
          // 跟随按下的键移动双手
          const now = performance.now(); R.keyHit = R.keyHit.filter(k => now - k.t < k.d * 1000 + 150);
          const lastR = [...R.keyHit].reverse().find(k => !k.left), lastL = [...R.keyHit].reverse().find(k => k.left);
          const yaw = m => -((m - 60) / 26) * 0.55;
          if (lastR) { tg.shRy = yaw(lastR.m); tg.shR = -1.1 + (now - lastR.t < 120 ? 0.12 : 0); } else tg.shRy = -0.2;
          if (lastL) { tg.shLy = yaw(lastL.m); tg.shL = -1.1 + (now - lastL.t < 120 ? 0.12 : 0); } else tg.shLy = 0.25;
          pressKeys(now);
        }
        if (pose === 'sitRead') { tg.shL = tg.shR = -0.9; tg.elL = tg.elR = -1.1; tg.shLy = -0.35; tg.shRy = 0.35; tg.head = 0.45; }
      } else { tg.head = Math.sin(t * 0.7) * 0.05; tg.hipsY = 0.76 + Math.sin(t * 2) * 0.003; }
      const c = R.cur || (R.cur = { ...tg });
      for (const k in tg) lerp(c, k, tg[k], s);
      P.hipL.rotation.x = c.hipL; P.hipR.rotation.x = c.hipR; P.kneeL.rotation.x = c.kneeL; P.kneeR.rotation.x = c.kneeR;
      P.ankL.rotation.x = -(c.hipL + c.kneeL) * (pose.startsWith('s') || pose === 'piano' ? 0 : 1); P.ankR.rotation.x = -(c.hipR + c.kneeR) * (pose.startsWith('s') || pose === 'piano' ? 0 : 1);
      P.shL.rotation.set(c.shL, c.shLy, c.shLz); P.shR.rotation.set(c.shR, c.shRy, c.shRz); P.elL.rotation.x = c.elL; P.elR.rotation.x = c.elR;
      P.torso.rotation.x = c.torso; P.head.rotation.x = c.head; P.head.rotation.y = c.headY; P.hips.position.y = c.hipsY;
    }
    /** 琴键按下 */
    function pressKeys(now) {
      const keys = H().pianoKeys; keys.forEach(k => k.position.y = 0.885);
      R.keyHit.forEach(k => { const white = Math.round((k.m - 36) * 7 / 12); const kk = keys[Math.max(0, Math.min(keys.length - 1, white))]; if (kk && now - k.t < Math.min(400, k.d * 1000)) kk.position.y = 0.875; });
    }
    /** 头顶 / 肩膀的世界坐标(小鸟落脚点) */
    R.anchor = function (which) { const v = which === 'head' ? V(0, 0.15, -0.01) : V(0, 0.06, 0); const o = which === 'head' ? P.head : P.shR; return o.localToWorld(v); };
    place(); R.power(false); P.led.material = M(0xdd3322, { basic: true });
    return R;
  }

  /* ================= 小鸟 ================= */
  function makeBird(robot) {
    const g = birdModel(), P = g.userData.P;
    const B = { g, P, state: 'cage', t: 0, next: 6 + Math.random() * 6, from: null, to: null, ft: 0, fd: 1, perch: null, ride: null, chirpT: 4, poopT: 50, x: 0, y: 0, z: 0, h: 0, fl: 1, door: false };
    W.scene.add(g);
    const cage = W.H.cage, cageP = () => cage.localToWorld(cage.userData.perch.clone());
    const PERCH = [
      { n: '沙发靠背', p: V(7.95, 0.92, 6.0) }, { n: '电视上面', p: V(11.62, 1.52, 6.2) }, { n: '窗帘杆', p: V(9.2, 2.83, 8.78) }, { n: '笼子顶上', p: null, top: true },
      { n: '画框上', p: V(9.3, 2.05, 4.1) }, { n: '餐桌', p: V(3.3, 0.75, 3.3) }, { n: '餐厅吊灯', p: V(3.0, 2.37, 3.45) }, { n: '厨房台面', p: V(3.8, 0.92, 1.85) }, { n: '茶几', p: V(9.6, 0.41, 6.7) }
    ];
    function perchPos(pc) { return pc.top ? cage.localToWorld(V(0, cage.userData.top + 0.17, 0)) : pc.p.clone(); }
    function flyTo(target, kind) {
      B.state = 'fly'; B.from = g.position.clone(); B.tgt = target; B.kind = kind; B.ft = 0;
      const tp = typeof target === 'function' ? target() : target;
      B.via = null; if ((B.from.x < 6) !== (tp.x < 6) && B.from.z > 3 || (B.from.x < 6) !== (tp.x < 6) && tp.z > 3) B.via = V(6.0, 2.0, 4.6);
      B.fd = Math.max(1.2, B.from.distanceTo(tp) / 2.2 + (B.via ? 0.8 : 0)); HouseContent.Tune.chirp(2);
    }
    B.flyTo = flyTo;
    B.setDoor = function (open) { B.door = open; cage.userData.door.position.x = open ? 0.17 : 0; cage.userData.door.rotation.y = open ? 1.3 : 0; if (open && B.state === 'cage') B.next = 2 + Math.random() * 3; };
    B.invite = function () { if (B.state === 'perch' || B.state === 'cage' && B.door) { flyTo(() => robot.anchor(Math.random() < 0.5 ? 'head' : 'shoulder'), 'robot'); } };
    B.goHome = function () { flyTo(cageP(), 'cage'); };
    B.update = function (dt, speed) {
      const t = performance.now() / 1000; dt *= Math.min(speed, 3); B.t += dt; B.chirpT -= dt;
      if (B.chirpT < 0) { B.chirpT = 6 + Math.random() * 14; if (W.near(g.position, 8)) HouseContent.Tune.chirp(1 + Math.floor(Math.random() * 3)); }
      const night = W.isNight();
      if (B.state === 'cage') {
        const p = cageP(); p.x += Math.sin(t * 0.3) * 0.08; g.position.copy(p); g.rotation.y = Math.sin(t * 0.2) * 1.2; flap(false, t);
        B.next -= dt; if (B.door && !night && B.next < 0) { const pc = PERCH[Math.floor(Math.random() * PERCH.length)]; B.perch = pc; flyTo(perchPos(pc), 'perch'); }
      } else if (B.state === 'fly') {
        B.ft += dt / B.fd; const k = Math.min(1, B.ft), tp = typeof B.tgt === 'function' ? B.tgt() : B.tgt, a = B.from;
        let pos;
        if (B.via) { pos = k < 0.5 ? a.clone().lerp(B.via, k * 2) : B.via.clone().lerp(tp, (k - 0.5) * 2); }
        else pos = a.clone().lerp(tp, k);
        pos.y += Math.sin(k * Math.PI) * 0.5;
        const d = pos.clone().sub(g.position); if (d.lengthSq() > 1e-6) g.rotation.y = Math.atan2(d.x, d.z);
        g.position.copy(pos); flap(true, t);
        if (k >= 1) {
          if (B.kind === 'cage') { B.state = 'cage'; B.next = 20 + Math.random() * 30; }
          else if (B.kind === 'robot') { B.state = 'ride'; B.ride = { which: Math.random() < 0.5 ? 'head' : 'shoulder', until: B.t + 25 + Math.random() * 25 }; robot.on && robot.say(HouseContent.phrase('bird')); }
          else { B.state = 'perch'; B.next = 10 + Math.random() * 15; }
        }
      } else if (B.state === 'perch') {
        flap(false, t); P.head.rotation.y = Math.sin(t * 0.9) * 0.6;
        B.next -= dt; B.poopT -= dt;
        if (B.poopT < 0) { B.poopT = 40 + Math.random() * 60; W.addDropping(g.position.x + 0.05, g.position.z, 1); }
        if (B.next < 0) {
          const r = Math.random();
          if (night || r < 0.2) B.goHome();
          else if (r < 0.45 && robot.on && robot.fl === 1 && !robot.sitY) flyTo(() => robot.anchor(Math.random() < 0.5 ? 'head' : 'shoulder'), 'robot');
          else { const pc = PERCH[Math.floor(Math.random() * PERCH.length)]; B.perch = pc; flyTo(perchPos(pc), 'perch'); }
        }
      } else if (B.state === 'ride') {
        const p = robot.anchor(B.ride.which); g.position.copy(p); g.rotation.y = robot.h; flap(false, t); P.head.rotation.y = Math.sin(t * 1.3) * 0.5;
        if ((B.t > B.ride.until || !robot.on || robot.sitY) && robot.fl === 1 && robot.y < 0.1) { const pc = PERCH[Math.floor(Math.random() * PERCH.length)]; B.perch = pc; flyTo(perchPos(pc), 'perch'); }
      }
      B.fl = g.position.y > HB.F2 - 0.2 ? 2 : 1;
    };
    function flap(fly, t) {
      const a = fly ? Math.sin(t * 28) * 1.1 : 0.05 + Math.sin(t * 0.5) * 0.02;
      P.wingL.rotation.z = -a; P.wingR.rotation.z = a; P.wingL.rotation.x = P.wingR.rotation.x = fly ? -0.3 : 0;
      P.body.rotation.x = fly ? 0.9 : 0; P.tail.rotation.x = fly ? -1.9 : -2.2;
    }
    return B;
  }

  function init(world) { W = world; HB = HouseBuild; const robot = makeRobot(), bird = makeBird(robot); return { robot, bird, TASKS }; }
  return { init, TASKS, N };
})();
