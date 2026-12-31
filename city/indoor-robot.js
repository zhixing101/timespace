/**
 * city/indoor-robot.js — 公寓里的家务机器人:模型、走路(自动找路、避开人和家具)、9 种模式、遥控器面板、机器人视角
 * 依赖:indoor.js(IN)、indoor-play.js(钢琴、小鸟)、avatar.js(AVATAR.kit 造型)、js/robots.js(编号、姿势)、js/house-content.js(当地语言、书)、js/piano.js、js/voice.js
 * 每座城市有哪几台机器人见 js/robots.js(成都有知行4号和 16 号两台)。
 * 挂钩:IN.buildRobots()(换城市时)、IN.tickRobots(dt)、IN.robots、IN.viewer(-1 = 我,其他 = 第几台机器人的视角)
 */
(() => {
  const IN = window.IN, K = AVATAR.kit, $ = id => document.getElementById(id), { Bx, Cy, Sp, add, quad, tint } = IN, T = k => IN.T(k), P = a => IN.P(a);
  const WHITE = [240, 243, 247], BLUE = [38, 78, 190], GREY = [150, 160, 172], DARK = [30, 36, 50], EYE = [120, 220, 255], STOP = { stop: true };
  let robots = [], speed = 1, minutes = 7, sel = 0, props = {}, washing = false;
  IN.viewer = -1;
  const nameOf = r => Robots.name(r.no, IN.LANG);

  /* ================= 1. 模型(关节角度 c 由 Robots.pose 给出) ================= */
  const RING = Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 2 * Math.PI, cx = Math.cos(a), cy = Math.sin(a); return Array.from({ length: 8 }, (_, j) => { const b = j / 8 * 2 * Math.PI, r = .075 + .022 * Math.cos(b); return [cx * r * 1.35, cy * r * .85, .022 * Math.sin(b) * 1.6]; }); });
  function model(R) {
    const { chain, Tr, Rx, Ry, Rz, tube, ball, mesh, boxM } = K, c = R.cur, on = R.on;
    const hips = chain(Tr(R.x, c.hipsY, R.z), Ry(R.h)); boxM(.24, .1, .15, hips, WHITE); [-1, 1].forEach(s => boxM(.07, .11, .16, chain(hips, Tr(s * .12, -.01, 0)), BLUE));
    const tor = chain(hips, Tr(0, .05, 0), Rx(c.torso));
    tube([[.0, .1, .068], [.06, .118, .078]], tor, BLUE, 12); tube([[.05, .118, .078], [.12, .128, .084], [.28, .135, .088], [.36, .115, .076], [.41, .06, .05]], tor, WHITE, 14);
    ball([0, .3, .088], [.013, .013, .006], tor, on ? [40, 225, 110] : [225, 60, 40], 8, 5); boxM(.05, .03, .02, chain(tor, Tr(0, .3, -.088)), DARK);
    tube([[.4, .03, .03], [.5, .026, .026]], tor, GREY, 8);
    const hd = chain(tor, Tr(0, .51, 0), Rx(c.head), Ry(c.headY)); mesh(() => RING, chain(hd, Tr(0, .07, .01)), WHITE, null, 'rbring'); ball([0, .07, -.02], [.094, .06, .03], hd, WHITE, 14, 8);
    ball([0, .07, .012], [.092, .057, .014], hd, DARK, 16, 6); [-1, 1].forEach(s => ball([s * .036, .075, .0235], [.0165, .0165, .005], hd, on ? EYE : [58, 76, 104], 12, 5));
    let hand = null;
    [-1, 1].forEach(s => {
      const n = s < 0 ? 'L' : 'R', sh = chain(tor, Tr(s * .165, .36, 0), Ry(c['sh' + n + 'y']), Rx(c['sh' + n]), Rz(c['sh' + n + 'z']));
      ball([0, 0, 0], [.05, .05, .05], sh, BLUE, 10, 6); tube([[-.03, .035, .035], [-.2, .033, .033]], sh, WHITE, 9);
      const el = chain(sh, Tr(0, -.22, 0), Rx(c['el' + n])); ball([0, 0, 0], [.034, .034, .034], el, GREY, 8, 5); tube([[-.02, .032, .032], [-.15, .03, .03]], el, WHITE, 9); tube([[-.145, .038, .038], [-.195, .038, .038]], el, BLUE, 10);
      const ha = chain(el, Tr(0, -.22, 0)); boxM(.055, .06, .026, chain(ha, Tr(0, -.02, 0)), WHITE); [-.02, -.007, .006, .019].forEach(x => boxM(.011, .05, .014, chain(ha, Tr(x, -.075, .003)), WHITE)); boxM(.012, .035, .014, chain(ha, Tr(-s * .032, -.03, .01), Rz(s * .5)), WHITE);
      if (s > 0) hand = ha;
      const hp = chain(hips, Tr(s * .075, -.04, 0), Rx(c['hip' + n])); ball([0, 0, 0], [.05, .05, .05], hp, BLUE, 10, 6); tube([[-.03, .046, .046], [-.31, .04, .04]], hp, WHITE, 10);
      const kn = chain(hp, Tr(0, -.34, 0), Rx(c['knee' + n])); ball([0, 0, 0], [.042, .042, .042], kn, GREY, 9, 6); tube([[-.02, .04, .042], [-.16, .044, .046], [-.32, .034, .036]], kn, WHITE, 10);
      const sit = R.sitY != null, an = chain(kn, Tr(0, -.36, 0), Rx(sit ? 0 : -(c['hip' + n] + c['knee' + n]))); boxM(.09, .05, .19, chain(an, Tr(0, -.02, .035)), WHITE); boxM(.096, .022, .2, chain(an, Tr(0, -.05, .035)), DARK); boxM(.093, .012, .09, chain(an, Tr(0, -.01, .04)), BLUE);
    });
    if (R.hold) held(chain(hand, Tr(0, -.08, .04)), R.hold, R.book);
  }
  function held(m, k, book) {
    const { chain, Tr, Rx, tube, ball, boxM } = K;
    if (k === 'food') { boxM(.12, .08, .1, m, [249, 168, 37]); ball([.02, .06, .02], [.04, .04, .04], m, [198, 40, 40], 8, 5); }
    else if (k === 'plate') { tube([[-.01, .08, .08], [.012, .11, .11]], chain(m, Tr(0, 0, .05)), [255, 255, 255], 14); }
    else if (k === 'basket') boxM(.42, .25, .3, chain(m, Tr(-.12, -.05, .15)), [201, 178, 138]);
    else if (k === 'mop') { const q = chain(m, Rx(.5)); tube([[-.9, .012, .012], [.4, .012, .012]], q, [141, 110, 99], 6); boxM(.32, .04, .1, chain(q, Tr(0, -.9, 0)), [79, 195, 247]); }
    else if (k === 'book') boxM(.17, .24, .03, chain(m, Tr(0, -.02, .06)), book ? [1, 3, 5].map(i => parseInt(book.c.slice(i, i + 2), 16)) : [46, 107, 63]);
    else if (k === 'cloth') boxM(.3, .4, .03, chain(m, Tr(0, -.12, .05)), [129, 199, 132]);
    else if (k === 'spatula') { tube([[-.19, .008, .008], [.09, .008, .008]], m, [93, 64, 55], 6); boxM(.06, .005, .07, chain(m, Tr(0, -.2, .02)), [136, 136, 136]); }
  }

  /* ================= 2. 找路:10 厘米的格子,A* 最短路,再拉直 ================= */
  const W = 140, HH = 125, OZ = 2.5, RR = .24; let occ = null;   // 往北多 2.5 米:阳台
  function grid() {
    if (occ) return occ; occ = new Uint8Array(W * HH);
    for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) { const x = (i + .5) / 10, z = (j + .5) / 10 - OZ; occ[j * W + i] = IN.solid(x, z, RR) ? 2 : IN.solid(x, z, RR + .1) ? 1 : 0; } return occ;
  }
  const cell = (x, z) => [Math.max(0, Math.min(W - 1, x * 10 | 0)), Math.max(0, Math.min(HH - 1, (z + OZ) * 10 | 0))];
  const hitAv = (x, z, av) => av && av.some(a => Math.hypot(a[0] - x, a[1] - z) < a[2]);
  function freeCell(x, z, av) { const g = grid(); let best = null, bd = 1e9; const [ci, cj] = cell(x, z); for (let r = 0; r < 16 && !best; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= W || j >= HH || g[j * W + i] === 2) continue; const px = (i + .5) / 10, pz = (j + .5) / 10 - OZ; if (hitAv(px, pz, av)) continue; const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = [i, j]; } } return best; }
  /** av = 要绕开的人和机器人;已经站得很近时,把要避开的圈缩小到刚好不包住自己 */
  function plan(x0, z0, x1, z1, av) {
    av = av && av.map(a => [a[0], a[1], Math.min(.6, Math.hypot(a[0] - x0, a[1] - z0) - .08)]);
    const g = grid(), s = freeCell(x0, z0), e = freeCell(x1, z1, av); if (!s || !e) return null; const N = W * HH, G = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [], S = s[1] * W + s[0], E = e[1] * W + e[0];
    const push = (f, n) => { let i = heap.push([f, n]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    G[S] = 0; push(0, S);
    while (heap.length) {
      const n = pop()[1]; if (n === E) break; if (done[n]) continue; done[n] = 1; const i = n % W, j = n / W | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= W || b >= HH) continue; const m = b * W + a; if (g[m] === 2 || done[m] || (di && dj && (g[j * W + a] === 2 || g[b * W + i] === 2))) continue; if (av && hitAv((a + .5) / 10, (b + .5) / 10 - OZ, av)) continue; const c = G[n] + Math.hypot(di, dj) * (g[m] ? 1.8 : 1); if (c < G[m]) { G[m] = c; from[m] = n; push(c + Math.hypot(a - e[0], b - e[1]), m); } }
    }
    if (from[E] < 0 && S !== E) return null; const pts = []; for (let n = E; n >= 0; n = from[n]) pts.unshift([(n % W + .5) / 10, ((n / W | 0) + .5) / 10 - OZ]);
    const see = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(d / .05); for (let i = 0; i <= k; i++) { const x = a[0] + (b[0] - a[0]) * i / k, z = a[1] + (b[1] - a[1]) * i / k, [ci, cj] = cell(x, z); if (g[cj * W + ci] === 2 || hitAv(x, z, av)) return false; } return true; };
    const out = []; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !see(pts[a], pts[b])) b--; out.push(pts[b]); a = b; } return out.length ? out : [pts[pts.length - 1]];
  }

  /* ================= 3. 一台机器人 ================= */
  // 干活的位置:[站的地方 x, z, 面朝的点];'bench' 随钢琴变
  const ST = { fridge: [13.5, 1.25, [13.5, .3]], sink: [11.95, 1.1, [11.95, .3]], stove: [10.4, 1.1, [10.4, .3]], table: [7.75, 3.2, [7.75, 2.4]], washer: [12.8, 4.62, [13.6, 4.62]], rack: [10.25, 4.2, [10.25, 5]], shelf: [10.9, 8, [11.5, 8]], desk: [9.75, 8.1, [9.75, 9.5]], wardrobe: [3.1, 7.8, [3.8, 7.8]], bed1: [2.35, 8.6, [1.2, 8.6]], bed2: [6.5, 8.6, [5.4, 8.6]], sofa: [3.2, 2.75, [4.1, 3.7]], tv: [1.9, 3.8, [.2, 3.8]], win: [3.0, .62, [3, -2]], bird: [4.7, 1.5, [5.3, .9]], bath: [12.6, 7.7, [11.7, 7.7]], hall: [7, 5.8, [7, 8]], dine: [7.0, 4.4, [7.7, 2.4]] };
  const claims = {};
  IN.claim = (k, who) => { if (claims[k] && claims[k] !== who) return false; claims[k] = who; return true; }; IN.release = (who, k) => { for (const q in claims) if (claims[q] === who && (!k || q === k)) delete claims[q]; }; IN.holder = k => claims[k] || null;
  const GROUP = { cook: 'kitchen', dish: 'kitchen', laundry: 'laundry', piano: 'piano', read: 'seat:desk' };
  /** 走路和等待(机器人、家里人、猫共用):R 要有 x z h pose tok simT dt i;返回 { guard, wait, face, walk } */
  function motion(R) {
    const guard = tok => { if (tok !== R.tok) throw STOP; };
    const wait = (sec, tok) => { const end = R.simT + sec; return new Promise((ok, no2) => { const f = () => { if (tok !== R.tok) return no2(STOP); if (R.simT >= end) return ok(); requestAnimationFrame(f); }; f(); }); };
    const face = (p, tok) => { R.want = Math.atan2(p[0] - R.x, p[1] - R.z); return wait(.35, tok); };
    /** 走到 (x, z);路上有人或别的机器人挡住就等一下,再绕开 */
    function walk(x, z, tok) {
      let path = plan(R.x, R.z, x, z) || [], blockT = 0, tries = 0, aside = false; R.want = null;
      return new Promise((ok, no2) => {
        const f = () => {
          if (tok !== R.tok) return no2(STOP); let st = (R.gait || .8) * R.dt * speed;
          while (path.length && st > 0) {
            const [px, pz] = path[0], dx = px - R.x, dz = pz - R.z, d = Math.hypot(dx, dz); if (d < .03) { path.shift(); continue; }
            const s = Math.min(d, st, .12), nx = R.x + dx / d * s, nz = R.z + dz / d * s, ob = others(R), near = ob.find(o => Math.hypot(o[0] - nx, o[1] - nz) < .45 && Math.hypot(o[0] - nx, o[1] - nz) < Math.hypot(o[0] - R.x, o[1] - R.z));
            if (near && tries < (R.patience || 9)) {   // 先等一下;还挡着就绕路;绕不过去(比如在门口碰上)就先让到一边。第 2 台多等一会儿,免得两台互相让
              blockT += R.dt * Math.max(1, speed); R.pose = 'stand'; R.vel = 0;
              if (blockT > .8 + R.i * 1.2) { blockT = 0; tries++; const p = plan(R.x, R.z, x, z, ob); if (p) { path = p; aside = false; } else { const e = Object.values(ST).map(q => [Math.hypot(q[0] - R.x, q[1] - R.z), q]).filter(q => q[0] > .9).sort((a, b) => a[0] - b[0]).slice(0, 8).map(q => plan(R.x, R.z, q[1][0], q[1][1], ob)).find(q => q); if (e) { path = e; aside = true; } } }
              requestAnimationFrame(f); return;
            }
            const w = Math.atan2(dx, dz) - R.h; R.h += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, R.dt * Math.max(1, speed) * 8); R.x = nx; R.z = nz; st -= s; R.pose = 'walk'; R.vel = R.gait || .8;
          }
          if (!path.length && aside) { aside = false; path = plan(R.x, R.z, x, z) || []; }
          if (!path.length) { R.vel = 0; R.pose = 'stand'; return ok(); } requestAnimationFrame(f);
        };
        f();
      });
    }
    return { guard, wait, face, walk };
  }
  function make(no, i) {
    const dock = [i ? 3.55 : 1.15, 5.56], R = { no, i, dock, flip: true, on: false, bat: 88 - i * 11, x: dock[0], z: dock[1], h: 0, pose: 'off', task: null, tok: 0, t0: 0, dur: 7, simT: 0, dt: 0, ph: i * 2, vel: 0, sitY: null, hold: null, keyHit: [], bubble: '', bubbleT: 0, wantSong: null, look: [0, 0], TASKS: Robots.TASKS, cur: null, part: add('robot', [[]], WHITE, { solid: false, robot: i + 1, actor: 1 }) };
    const { guard, wait, face, walk } = motion(R), act = async (pose, sec, tok) => { await battery(tok); R.pose = pose; await wait(sec, tok); };
    const go = async (k, tok) => { await battery(tok); const s = k === 'bench' ? bench() : ST[k]; await walk(s[0], s[1], tok); await face(s[2], tok); };
    async function battery(tok) {
      if (R.bat >= 10 || R.charging) return; say(HouseContent.phrase('low')); IN.toast(T('low').replace('{r}', nameOf(R))); R.charging = true; const h = R.hold; R.hold = null;
      try { await toDock(tok); while (R.bat < 100) await wait(1, tok); say(HouseContent.phrase('full')); } finally { R.charging = false; } R.hold = h;
    }
    const toDock = async tok => { await walk(dock[0], dock[1], tok); R.x = dock[0]; R.z = dock[1]; R.want = 0; R.pose = 'charge'; };
    function say(t, lang) { R.bubble = t; R.bubbleT = 5; HouseContent.speak(t, 1, lang); } R.say = say;
    const up = () => R.simT - R.t0 >= R.dur * 60, ph = k => HouseContent.phrase(k);
    const S = {
      async cook(tok) {
        await go('fridge', tok); await act('reach', 1.5, tok); R.hold = 'food'; await go('sink', tok); water(true); await act('wash', 5, tok); water(false); await go('stove', tok); R.hold = 'spatula'; fire(true); while (!up()) await act('stir', 3, tok); fire(false);
        R.hold = 'plate'; await go('table', tok); await act('reach', 1, tok); R.hold = null; plates(3); say(ph('meal'));
      },
      async dish(tok) {
        if (!props.nPlate) plates(3); while (props.nPlate && !up()) { await go('table', tok); await act('reach', 1.2, tok); plates(props.nPlate - 1); R.hold = 'plate'; await go('sink', tok); water(true); await act('wash', 8, tok); water(false); R.hold = null; }
        while (!up()) { await go('sink', tok); water(true); await act('wash', 5, tok); water(false); await act('stand', 2, tok); }
      },
      async laundry(tok) {
        cloths(0); await go('wardrobe', tok); await act('reachLow', 1.4, tok); R.hold = 'basket'; await go('washer', tok); await act('reachLow', 1.4, tok); R.hold = null; washing = true; const end = R.simT + Math.min(R.dur * 27, 120); while (R.simT < end && !up()) await act('stand', 2, tok);
        washing = false; await act('reachLow', 1.4, tok); R.hold = 'basket'; await go('rack', tok); R.hold = 'cloth'; for (let k = 1; k <= 5 && !up(); k++) { await act('reach', 1.6, tok); cloths(k); } R.hold = null; while (!up()) await act('stand', 2, tok);
      },
      async sweep(tok) { R.hold = 'mop'; const L = ['dine', 'tv', 'sofa', 'win', 'stove', 'rack', 'hall', 'bed2', 'bed1', 'desk', 'bath']; let k = R.i * 5; while (!up()) { await go(L[k++ % L.length], tok); await act('mop', 3, tok); } R.hold = null; },
      async tidy(tok) { const L = [['bed1', 'reachLow'], ['bed2', 'reachLow'], ['shelf', 'reach'], ['sofa', 'reachLow'], ['table', 'reachLow'], ['wardrobe', 'reach']]; let k = R.i * 2; while (!up()) { const [s, p] = L[k++ % L.length]; await go(s, tok); await act(p, 3, tok); } },
      async piano(tok) {
        await go('bench', tok); const b = bench(); R.x = b[3]; R.z = b[1]; R.want = -Math.PI / 2; R.sitY = .5; R.pose = 'sit'; await wait(.8, tok); const list = Tunes.LIST(); let k = Math.max(0, list.findIndex(x => x.id === R.wantSong)); R.wantSong = null;
        while (!up()) { const s = list[k++ % list.length]; let end = false; Tunes.onEnd = () => { end = true; }; Tunes.play(s.id, (m, d, left) => { if (tok !== R.tok) return; R.keyHit.push({ m, d, left, t: performance.now() }); IN.press(m, true); setTimeout(() => IN.press(m, false), Math.max(110, Math.min(2500, d * 850))); }, false); PianoStage.strip(true, '🎹 ' + nameOf(R) + ' · ' + s.n); R.pose = 'piano'; while (!end && !up()) await wait(.4, tok); Tunes.stop(); await wait(1, tok); }
        leavePiano();
      },
      async read(tok) {
        const L = HouseContent.books(), b = R.book = R.wantBook || L[Math.random() * L.length | 0]; R.wantBook = null;
        await go('shelf', tok); await act('reach', 1.5, tok); IN.bookState(b, 'gone'); R.hold = 'book'; await go('desk', tok); R.x = 9.75; R.z = 8.7; R.want = 0; R.sitY = .5; R.pose = 'sitRead'; await wait(.6, tok);
        const ps = CityBooks.readLines(b, HouseContent.replyLang()), lg = CityBooks.readLang(b, HouseContent.replyLang(), HouseContent.loc().lang); let k = 0;
        while (!up() && k < ps.length * 2) { const t = ps[k++ % ps.length]; R.bubble = t; R.bubbleT = 9; HouseContent.speak(t, 1, lg); await wait(Math.max(3.5, t.length * (/[a-z]{3}/i.test(t) ? .08 : .2)), tok); }
        R.sitY = null; R.z = 8.1; await go('shelf', tok); await act('reach', 1, tok); R.hold = null; IN.bookState(b, ''); R.book = null;
      },
      async free(tok) { const L = ['win', 'bird', 'tv', 'hall', 'dine', 'desk', 'bath', 'bed2']; while (!up()) { const s = L[Math.random() * L.length | 0]; await go(s, tok); if (s === 'bird') { if (R.simT - (R.birdT ?? -999) > 240) { R.birdT = R.simT; say(ph('bird')); } await act('wave', 3, tok); } else await act('look', 5, tok); } },
      async manual(tok) { R.pose = 'stand'; IN.toast(T('manual').replace('{r}', nameOf(R))); IN.setViewer(R.i); while (!up()) await wait(1, tok); }
    };
    function leavePiano() { Tunes.stop(); PianoStage.strip(false); IN.pressAll(); if (R.sitY != null) { const b = bench(); R.x = b[0]; R.z = b[1]; } R.sitY = null; }
    R.start = (m, min, quiet) => {
      if (!R.on) { IN.toast(T('offHint').replace('{r}', nameOf(R))); return; } const o = GROUP[m] && IN.holder(GROUP[m]); if (o && o !== R) { say(HouseContent.phrase('busy').replace('{x}', o.name || Robots.name(o.no, HouseContent.replyLang()))); return; }
      R.stopTask(); if (GROUP[m]) IN.claim(GROUP[m], R); const tok = ++R.tok; R.autoFree = true; R.task = m; R.t0 = R.simT; R.dur = m === 'free' ? Infinity : min; if (!quiet) say(m === 'free' ? ph('free') : HouseContent.ack(R.TASKS[m], min)); panel();
      (async () => { try { await wait(.8, tok); await S[m](tok); guard(tok); say(ph('done')); IN.release(R); R.task = null; R.pose = 'stand'; R.hold = null; R.idleMax = 8; panel(); if (R.bat < 30) await battery(tok); } catch (e) { if (e !== STOP) console.error(e); } })();
    };
    R.stopTask = () => { const m = R.task; IN.release(R); R.tok++; R.task = null; R.hold = null; R.charging = false; R.busy = false; R.idle = 0; if (R.book) { IN.bookState(R.book, ''); R.book = null; } if (m === 'piano') leavePiano(); if (m === 'cook' || m === 'dish') { water(false); fire(false); } if (m === 'laundry') washing = false; if (R.sitY != null) { R.sitY = null; R.z = 8.1; } if (R.on) R.pose = 'stand'; panel(); };
    const errand = fn => { R.stopTask(); const tok = ++R.tok; R.busy = true; (async () => { try { await fn(tok); guard(tok); R.busy = false; if (R.pose !== 'charge') R.pose = 'stand'; } catch (e) { if (e !== STOP) console.error(e); } })(); };
    const near = async (tok, side) => { const c = IN.cam.pos, a = Math.atan2(R.x - c[0], R.z - c[2]) + (side || 0); await walk(c[0] + Math.sin(a) * .9, c[2] + Math.cos(a) * .9, tok); await face([IN.cam.pos[0], IN.cam.pos[2]], tok); };
    R.charge = () => errand(async tok => { await toDock(tok); while (R.bat < 100) await wait(1, tok); say(ph('full')); R.pose = 'stand'; });
    R.come = () => { errand(async tok => { await near(tok); await act('wave', 2.5, tok); }); R.idleMax = 25; };
    /** 停下待命(不再自动回到自由活动) */
    R.halt = () => { R.stopTask(); R.autoFree = false; };
    /** 听到名字:如果在自由活动就停下来转向我,等 25 秒 */
    R.attend = () => { if (R.task && R.task !== 'free') return; R.stopTask(); R.idleMax = 25; R.want = Math.atan2(IN.cam.pos[0] - R.x, IN.cam.pos[2] - R.z); };
    /** 刚进门:开机,走过来用当地语言问候,然后自由活动;第二台晚一点打招呼 */
    R.enter = () => {
      R.power(true, true); R.idleMax = 2; const t = i ? ph('iam').replace('{r}', Robots.name(no, HouseContent.replyLang())) + (HouseContent.festival() || HouseContent.greet() + '!') : HouseContent.hello();
      errand(async tok => { await wait(.8 + i * 4.5, tok); R.bubble = t; R.bubbleT = 14; IN.toast('🤖 ' + nameOf(R) + ':' + t, 7000); HouseContent.speakSoon(t); await near(tok, i ? .9 : 0); R.bubble = t; R.bubbleT = 6; await act('wave', 3, tok); });
    };
    R.power = (v, quiet) => { v = v === undefined ? !R.on : v; if (v === R.on) return; if (!v) { say(ph('off')); R.stopTask(); R.on = false; R.pose = 'off'; } else { R.on = true; R.pose = 'stand'; R.autoFree = true; R.idle = 0; R.idleMax = 6; if (!quiet) setTimeout(() => { if (R.on && !R.task && !R.busy) say(HouseContent.hello()); }, 400); } panel(); };
    /** 受控模式:方向键直接开 */
    R.drive = (f, t, dt) => { if (R.task !== 'manual') return; R.want = null; R.h += t * dt * 2; const s = f * 1.1 * dt, nx = R.x + Math.sin(R.h) * s, nz = R.z + Math.cos(R.h) * s, bad = (x, z) => IN.solid(x, z, RR) || others(R).some(o => Math.hypot(o[0] - x, o[1] - z) < .45 && Math.hypot(o[0] - x, o[1] - z) < Math.hypot(o[0] - R.x, o[1] - R.z)); if (f) { if (!bad(nx, nz)) { R.x = nx; R.z = nz; } else if (!bad(nx, R.z)) R.x = nx; else if (!bad(R.x, nz)) R.z = nz; } R.pose = f ? 'walk' : 'stand'; R.vel = Math.abs(f); };
    return R;
  }
  /** 别人站的地方(不能撞);坐在椅子上、躺在床上的不算,猫会自己躲开 */
  function others(R) { const a = IN.actors.filter(q => q !== R && !q.seat && !(q.small && !R.small)).map(q => [q.x, q.z]); if (R.small) return []; if (IN.mode === 'walk') a.push([IN.cam.pos[0], IN.cam.pos[2]]); return a; }
  const bench = () => { const p = IN.pianoAt; return [p.x + 1.12, p.z, [p.x, p.z], p.x + .62]; };

  /* ================= 4. 道具:盘子、水、火、洗衣机、晾衣架、充电座 ================= */
  function buildProps() {
    const hid = (id, g, c, o) => { const p = add(id, g, c, { solid: false, pick: false, ...o }); p.visible = false; return p; }, ty = IN.H.style === 'shanghai' ? .745 : .765; props = { nPlate: 0 }; washing = false;
    props.plates = [[7.35, 2.62], [7.75, 2.2], [8.15, 2.62]].map(([x, z]) => hid('plate', [Cy(x, ty, z, .07, .012, 14, .11), tint(Sp(x, ty + .02, z, .06, .025, .06, 8), [214, 140, 60])], [255, 255, 255]));
    props.water = hid('tapw', [Cy(11.95, .93, .3, .008, .24, 6)], [150, 215, 255], { glow: .2 }); props.fire = hid('fire', [Cy(10.2, .935, .36, .1, .02, 10), Cy(10.6, .935, .36, .1, .02, 10)], [90, 150, 255], { glow: .6 }); props.pan = hid('pan', [Cy(10.4, .955, .36, .15, .05, 14, .17), Bx(10.38, .97, .5, 10.42, .99, .75)], [40, 40, 46]);
    props.washer = add('washer', [Bx(13.22, 0, 4.32, 13.86, .86, 4.94), tint(M3D.cyl([13.2, .45, 4.63], [13.22, .45, 4.63], .2, .2, 18), [70, 90, 110]), tint(Bx(13.21, .74, 4.36, 13.225, .82, 4.9), [200, 206, 214])], [238, 241, 244], {});
    add('drack', [Bx(9.85, 0, 4.85, 9.88, 1.35, 4.88), Bx(10.72, 0, 4.85, 10.75, 1.35, 4.88), Bx(9.85, 1.33, 4.85, 10.75, 1.36, 4.88), Bx(9.8, 0, 4.7, 9.93, .03, 5.03), Bx(10.67, 0, 4.7, 10.8, .03, 5.03)], [190, 196, 204], { pick: false });
    props.cloth = [[92, 124, 250], [255, 255, 255], [229, 115, 115], [129, 199, 132], [255, 241, 118]].map((c, k) => { const x = 9.96 + k * .17; return hid('cloth', [Bx(x - .07, .75, 4.85, x + .07, 1.33, 4.88), Bx(x - .11, 1.13, 4.852, x + .11, 1.33, 4.878)], c); });
    robots.forEach(R => add('dock', [Bx(R.dock[0] - .2, 0, 5.28, R.dock[0] + .2, .03, 5.72), Bx(R.dock[0] - .12, 0, 5.28, R.dock[0] + .12, .5, 5.32), tint(Bx(R.dock[0] - .03, .36, 5.32, R.dock[0] + .03, .42, 5.326), [40, 220, 110])], [70, 78, 92], { solid: false, pick: false }));
  }
  const plates = n => { props.nPlate = n; props.plates.forEach((p, i) => p.visible = i < n); }, water = v => { props.water.visible = v; }, fire = v => { props.fire.visible = props.pan.visible = v; }, cloths = n => props.cloth.forEach((p, i) => p.visible = i < n);

  /* ================= 5. 每帧 ================= */
  let fr = 0;
  function tick(dt) {
    fr++; robots.forEach(R => {
      R.dt = dt; R.simT += dt * speed; const d = dt * speed;
      if (R.on) R.bat = Math.max(0, R.bat - d * (R.pose === 'charge' ? 0 : R.task === 'free' ? .02 : R.task ? .06 : .01)); if (R.pose === 'charge') R.bat = Math.min(100, R.bat + d * .55); if (R.on && R.bat <= 0) R.power(false); if (R.bubbleT > 0) R.bubbleT -= dt;
      if (R.on && !R.task && !R.busy && !R.charging && R.autoFree) { R.idle = (R.idle || 0) + d; if (R.idle > (R.idleMax || 8)) { R.idleMax = 8; R.start('free', Infinity, true); } } else R.idle = 0;
      if (R.pose === 'walk') R.ph += dt * 7 * Math.max(.6, R.vel) * Math.min(3, Math.max(1, speed)); if (R.want != null) { const w = Math.atan2(Math.sin(R.want - R.h), Math.cos(R.want - R.h)); R.h += w * Math.min(1, dt * 9 * Math.max(1, speed)); }
      const tg = Robots.pose(R, performance.now() / 1000), k = Math.min(1, dt * 10 * Math.min(3, speed)); if (!R.cur) R.cur = tg; else for (const q in tg) R.cur[q] += (tg[q] - R.cur[q]) * k;
      if (!R.dragging) R.look = R.look.map(v => v * (1 - Math.min(1, dt * .4)));
      const own = IN.viewer === R.i && IN.view === 'first'; R.part.visible = !own; if (own) return;
      // 背对镜头的机器人少更新几次,手机更省电
      const c = IN.eye(), B = [Math.sin(c.yaw), Math.cos(c.yaw)], front = (R.x - c.pos[0]) * B[0] + (R.z - c.pos[2]) * B[1] > -.6; if (front || fr % 12 === R.i) R.part.faces = K.run(() => model(R));
    });
    if (props.washer) { const f = washing ? Math.sin(performance.now() / 22) * .006 : 0; if (f || props.shook) { props.base = props.base || props.washer.faces; props.washer.faces = f ? props.base.map(q => ({ ...q, v: q.v.map(p => [p[0] + f, p[1], p[2]]) })) : props.base; props.shook = !!f; } }
    if (!$('rp').hidden && fr % 30 === 0 && !(document.activeElement && document.activeElement.id === 'rmin')) panel();
  }

  /* ================= 6. 遥控器 ================= */
  function panel() {
    const el = $('rp'); if (el.hidden || !robots.length) return; const R = robots[sel] || robots[0], t = R.task && R.TASKS[R.task], L = IN.LANG, left = R.task ? Math.max(0, R.dur * 60 - (R.simT - R.t0)) : 0;
    el.innerHTML = `<div class="hd"><b>${T('remote')}</b><button class="x" id="rpx">✕</button></div>${robots.length > 1 ? `<div class="row">${robots.map((r, i) => `<button data-n="${i}" class="${i === sel ? 'on' : ''}">🤖 ${nameOf(r)}</button>`).join('')}</div>` : `<div class="row"><b>🤖 ${nameOf(R)}</b></div>`}
      <div class="row"><button id="rpow" class="${R.on ? 'on' : ''}">${T(R.on ? 'off' : 'on')}</button><span class="bat"><i style="width:${R.bat.toFixed(0)}%;background:${R.bat < 10 ? '#e53935' : R.bat < 30 ? '#fb8c00' : '#43a047'}"></i></span> ${R.bat.toFixed(0)}% ${R.pose === 'charge' ? T('charging') : ''} <button id="rsee">${T('seeBot')}</button></div>
      <div class="modes">${Object.entries(R.TASKS).map(([k, v]) => `<button data-m="${k}" class="${R.task === k ? 'on' : ''}">${v.icon}<br>${v[L] || v.en}</button>`).join('')}</div>
      <div class="row"><input id="rmin" type="range" min="1" max="30" value="${minutes}"> <span id="rmt">${T('mins').replace('{n}', minutes)}</span> <button id="rspd">⏩ ${speed}×</button></div>
      <div class="st">${t ? T('doing').replace('{t}', t.icon + (t[L] || t.en)).replace('{m}', left === Infinity ? '∞' : Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0')) + ' <button id="rstop">⏹</button>' : T(R.on ? 'idle' : 'isOff')}</div>`;
    $('rpx').onclick = () => { el.hidden = true; }; $('rpow').onclick = () => { R.power(); }; $('rsee').onclick = () => { IN.setViewer(R.i); el.hidden = true; };
    $('rmin').oninput = e => { minutes = +e.target.value; $('rmt').textContent = T('mins').replace('{n}', minutes); }; $('rspd').onclick = () => { speed = speed === 1 ? 5 : speed === 5 ? 20 : 1; panel(); };
    el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { sel = +b.dataset.n; panel(); }); el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const off = !R.on; if (off) R.power(true); setTimeout(() => R.start(b.dataset.m, minutes), off ? 900 : 0); });
    const st = $('rstop'); if (st) st.onclick = () => { R.halt(); };
  }
  IN.remote = i => { if (i != null) sel = i; $('rp').hidden = false; panel(); };

  /* ================= 7. 挂钩 ================= */
  IN.motion = motion; IN.bench = bench; IN.STOP = STOP; IN.spots = ST;
  IN.chores = { plates: n => { if (n != null) plates(n); return props.nPlate; }, water: v => water(v), fire: v => fire(v), cloths: n => cloths(n), washer: v => { washing = v; } };
  IN.buildRobots = () => {
    robots.forEach(r => { r.tok++; }); for (const k in claims) delete claims[k]; if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {} Tunes.stop(); PianoStage.strip(false);
    HouseContent.setCity(IN.H.city); occ = null; sel = 0; IN.actors = []; robots = IN.robots = Robots.nos(IN.cid).map(make); IN.actors = robots.slice(); IN.viewer = -1; buildProps(); if (IN.buildPeople) IN.buildPeople(); $('rp').hidden = true;
    Voice.init({ robots: () => robots, lang: HouseContent.loc().lang, ui: IN.LANG, minutes: () => minutes });
    const me = robots; setTimeout(() => { if (me === robots) robots.forEach(R => { if (!R.on) R.enter(); }); }, 900);
  };
  IN.tickRobots = tick; IN.robotPanel = panel;
  IN.robotAt = (x, z, r) => robots.some(R => Math.hypot(R.x - x, R.z - z) < r);
  IN.stopPianoRobot = () => { robots.forEach(r => { if (r.task === 'piano') r.stopTask(); }); if (IN.vacate) IN.vacate('piano'); };
  IN.playPianoRobot = (i, id) => { const r = robots[i], off = !r.on; if (off) r.power(true); r.wantSong = id; setTimeout(() => r.start('piano', minutes), off ? 900 : 50); };
  IN.readRobot = (i, b) => { const r = robots[i], off = !r.on; if (off) r.power(true); r.wantBook = b; setTimeout(() => r.start('read', minutes), off ? 900 : 50); };
  IN.robotDebug = { plan: (...a) => plan(...a), ST, bench, claims, get speed() { return speed; }, set speed(v) { speed = v; } };
  Object.defineProperty(IN, 'simSpeed', { get: () => speed });
})();
