/**
 * shenzhou/crew.js — 六名航天员:资料、日程、任一时刻的位置/朝向/姿势(纯计算)
 * 站内坐标(米):原点=节点舱中心,x 飞行方向,y 天顶,z 右侧;飞船坐标:原点=推进舱底,y 机头。
 * 送入乘组与返回乘组不同:汤洪波、武毅、阿里乘神舟二十四号上行;张志远、黎家盈、阿里乘神舟二十三号返回,朱杨柱留轨。
 * 舱内位置、动作、座位次序均为示意。依赖:mission.js, talk.js。提供(全局):CREW
 */
const CREW = (() => {
  const M = MISSION, T = M.T, V = M.V, clamp = M.clamp, smooth = M.smooth;
  const LIST = [
    { id: 'tang', nose: 1.0, jaw: 1.15, n: ['汤洪波', '湯洪波', 'Tang Hongbo'], c: 'CN', role: ['神舟二十四号指令长', '神舟24号 船長', 'Shenzhou-24 commander'], h: 1.0, skin: 0xe2b48c, hair: 0x16130f, col: '#ffcf5c' },
    { id: 'wu', nose: 0.95, jaw: 1.0, n: ['武毅', '武毅', 'Wu Yi'], c: 'CN', role: ['神舟二十四号航天员', '神舟24号 飛行士', 'Shenzhou-24 crew member'], h: 1.02, skin: 0xe6bb94, hair: 0x14110e, col: '#7fd6ff' },
    { id: 'ali', nose: 1.25, jaw: 1.05, cheek: 0.8, n: ['齐尚·阿里', 'ジーシャン・アリ', 'Zeeshan Ali'], c: 'PK', role: ['载荷专家 · 巴基斯坦首位航天员', '搭載科学者 · パキスタン初の宇宙飛行士', 'Payload specialist · first Pakistani astronaut'], h: 1.03, skin: 0xc89468, hair: 0x100d0b, col: '#6fe39a' },
    { id: 'zhu', nose: 1.05, jaw: 1.3, n: ['朱杨柱', '朱楊柱', 'Zhu Yangzhu'], c: 'CN', role: ['神舟二十三号指令长 · 留轨一年', '神舟23号 船長 · 1年滞在', 'Shenzhou-23 commander · staying a year'], h: 1.01, skin: 0xe4b78f, hair: 0x15120f, col: '#ff9f7a' },
    { id: 'zhang', nose: 0.95, jaw: 1.1, cheek: 1.2, n: ['张志远', '張志遠', 'Zhang Zhiyuan'], c: 'CN', role: ['神舟二十三号返回指令长', '神舟23号 帰還時の船長', 'Shenzhou-23 commander for the return'], h: 1.0, skin: 0xe2b48c, hair: 0x15120f, col: '#c7b0ff' },
    { id: 'lai', nose: 0.80, jaw: 0.95, cheek: 1.2, n: ['黎家盈', '黎家盈', 'Lai Ka-ying'], c: 'HK', role: ['载荷专家 · 香港首位航天员', '搭載科学者 · 香港初の宇宙飛行士', 'Payload specialist · first Hong Kong astronaut'], h: 0.94, skin: 0xf0cba8, hair: 0x17120f, long: true, col: '#ff9fd0' }
  ];
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], nX = [-1, 0, 0], nY = [0, -1, 0], nZ = [0, 0, -1];
  // 飞船局部坐标 → 站内坐标(对接状态)
  const s24 = p => [11 - p[1], p[2], -p[0]], s23 = p => [p[2], -11 + p[1], -p[0]], d24 = p => [-p[1], p[2], -p[0]], d23 = p => [p[2], p[1], -p[0]];
  // 通道网:每个位置回到节点舱要经过的点
  const HUB = { NODE: [[0, 0, 0]], CORE: [[-3.4, 0, 0], [-1.3, 0, 0], [0, 0, 0]], WT: [[0, 0, -3], [0, 0, 0]], OM24: [[3, 0, 0], [0, 0, 0]], RC24: [[6.1, 0, 0], [4.2, 0, 0], [0, 0, 0]], OM23: [[0, -3, 0], [0, 0, 0]], RC23: [[0, -6.1, 0], [0, -4.2, 0], [0, 0, 0]] };
  const P = {};                                                      // 位置:p 胸口,look 看向的点,up 头顶方向
  const put = (k, hub, p, look, up) => P[k] = { k, hub, p, look, up: up || Y };
  for (const [s, x] of [['L', -0.62], ['C', 0], ['R', 0.62]]) { const l = [x, 3.62, 0.12], z = [0, 1, 0], y = [0, 0, 1], il = [-Math.sign(x), 0, 0]; P['24' + s] = { il, inn: d24(il), seat: '24', hub: 'RC24', l, p: s24(l), zl: z, yl: y, z: d24(z), up: d24(y) }; P['23' + s] = { il, inn: d23(il), seat: '23', hub: 'RC23', l, p: s23(l), zl: z, yl: y, z: d23(z), up: d23(y) }; }
  put('omA', 'OM24', [3.0, 0.05, 0], [0, 0.2, 0]); put('omB', 'OM24', [4.0, 0.1, 0.45], [0, 0.2, 0]); put('omC', 'OM24', [4.2, 0.1, -0.45], [0, 0.2, 0]);
  put('host1', 'CORE', [-1.70, 0.05, 0.22], [0.8, 0.45, -0.2]); put('host2', 'CORE', [-2.7, 0.1, -0.48], [0.5, 0.4, 0]); put('host3', 'CORE', [-2.9, 0.05, 0.48], [0.5, 0.4, 0]);
  put('meet', 'NODE', [-0.72, 0.02, -0.12], [-1.75, 0.5, 0.28]);
  const cam = [-5.6, 0.35, 0];
  for (const [k, x, y, z] of [['ph1', -9.0, -0.26, -0.62], ['ph2', -8.8, -0.30, 0], ['ph3', -9.0, -0.26, 0.62], ['ph4', -9.9, 0.26, -0.7], ['ph5', -9.9, 0.30, 0], ['ph6', -9.9, 0.26, 0.7]]) put(k, 'CORE', [x, y, z], cam);
  put('cakeA', 'CORE', [-7.6, 0.05, 0.42], [-8.35, 0.3, -0.35]); put('cakeB', 'CORE', [-8.4, 0.05, -0.36], [-7.6, 0.2, 0.42]);
  put('w1', 'CORE', [-6.8, 0.05, 0.42], [-6.8, 0.3, 1.2]); put('w2', 'CORE', [-10.6, 0.05, -0.42], [-10.6, 0.3, -1.2]); put('w3', 'CORE', [-12.3, 0.05, 0.4], [-12.3, 0.3, 1.2]); put('w4', 'CORE', [-8.6, 0.05, -0.42], [-8.6, 0.3, -1.2]); put('w5', 'CORE', [-8.3, 0.05, 0.42], [-8.3, 0.3, 1.2]); put('w6', 'CORE', [-9.7, 0.05, 0.42], [-9.7, 0.3, 1.2]); put('win', 'CORE', [-12.0, 0.0, -0.1], [-11.35, -1.1, -0.1], [0.8, 0.6, 0]);
  put('labA', 'WT', [0.18, 0.05, -7.4], [1.1, 0.12, -7.4]); put('labB', 'WT', [0.2, 0.05, -11.1], [1.1, 0.3, -11.1]); put('labC', 'WT', [-0.25, 0.05, -9.6], [-1.1, 0.2, -9.6]);
  put('call1', 'CORE', [-9.0, 0.0, 0], [-6.3, 0.42, 0]); put('call2', 'CORE', [-9.8, 0.12, -0.66], [-6.3, 0.42, 0]); put('call3', 'CORE', [-9.8, 0.12, 0.66], [-6.3, 0.42, 0]);
  put('hd1', 'CORE', [-8.7, 0.0, -0.34], [-8.7, 0.42, 0.4]); put('hd2', 'CORE', [-8.7, 0.0, 0.34], [-8.7, 0.42, -0.4]); put('hd3', 'CORE', [-9.5, 0.1, -0.72], cam); put('hd4', 'CORE', [-9.5, 0.1, 0.72], cam); put('hd5', 'CORE', [-10.2, 0.4, -0.3], cam); put('hd6', 'CORE', [-10.2, 0.4, 0.3], cam);
  put('bye1', 'CORE', [-1.70, 0.05, 0.22], [0, 0.3, -0.1]); put('bye2', 'CORE', [-2.6, 0.1, -0.45], [0, 0.3, 0]); put('bye3', 'CORE', [-2.9, 0.05, 0.45], [0, 0.3, 0]); put('hug', 'NODE', [-0.75, 0.02, -0.12], [-1.75, 0.5, 0.3]);
  put('om23', 'OM23', [0, -3.4, 0.1], [0, 0, 0], X);

  // 日程:[任务秒, 位置, 姿势, 手里的东西]
  const H = T.hatch, D1 = 86400, day = (d, h) => (Date.UTC(2026, 10, d, h - 8) - M.T0) / 1000;
  const S = {
    tang: [[-1e9, '24C', 'seat'], [H - 700, 'omA', 'float'], [H + 9, 'meet', 'shake'], [H + 34, 'w1', 'float'], [T.photo - 30, 'ph1', 'wave'], [T.photo + 40, 'w3', 'float'], [day(26, 8), 'w6', 'work'], [T.call - 60, 'call3', 'float'], [T.hand - 60, 'hd2', 'key2'], [T.hand + 75, 'w1', 'work'], [T.bye - 60, 'bye2', 'wave'], [T.undock + 120, 'w4', 'work'], [T.deo0 - 900, 'w1', 'float']],
    wu: [[-1e9, '24L', 'seat'], [H - 640, 'omB', 'float'], [H + 40, 'meet', 'shake'], [H + 66, 'w4', 'float'], [T.photo - 30, 'ph3', 'wave'], [T.photo + 40, 'w1', 'float'], [day(26, 8), 'w5', 'work'], [T.call - 30, 'w3', 'work'], [T.hand - 60, 'hd6', 'float'], [T.hand + 75, 'w3', 'work'], [T.bye - 60, 'bye3', 'wave'], [T.undock + 120, 'w2', 'work']],
    ali: [[-1e9, '24R', 'seat'], [H - 600, 'omC', 'float'], [H + 74, 'meet', 'shake'], [H + 112, 'w2', 'wave'], [T.photo - 30, 'ph2', 'wave'], [T.photo + 34, 'cakeB', 'ok'], [T.photo + 110, 'win', 'float'], [T.exp1 - 60, 'labA', 'box', 'seeds'], [T.exp1 + 5 * 3600, 'win', 'float'], [T.call - 60, 'call1', 'wave', 'flag'], [T.call + 900, 'win', 'float'], [T.hand - 60, 'hd4', 'float'], [T.algae - 60, 'labA', 'algae', 'algae'], [T.algae + 5400, 'win', 'float'], [T.bye, 'hug', 'shake'], [T.bye + 40, '23R', 'seat']],
    zhu: [[-1e9, 'w3', 'work'], [H - 120, 'host1', 'shake'], [H + 122, 'w3', 'float'], [T.photo - 30, 'ph5', 'wave'], [T.photo + 34, 'labC', 'work'], [day(26, 8), 'w3', 'work'], [T.call - 60, 'call2', 'float'], [T.hand - 60, 'hd1', 'key'], [T.hand + 75, 'w4', 'work'], [T.bye - 60, 'bye1', 'shake'], [T.undock + 120, 'win', 'float'], [T.deo0 - 900, 'w3', 'float']],
    zhang: [[-1e9, 'w4', 'work'], [H - 110, 'host2', 'wave'], [H + 118, 'w5', 'float'], [T.photo - 30, 'ph4', 'wave'], [T.photo + 40, 'w2', 'float'], [T.exp1 - 60, 'labB', 'work'], [T.exp1 + 5 * 3600, 'w4', 'work'], [T.call - 90, 'labB', 'work'], [T.hand - 60, 'hd3', 'float'], [T.hand + 75, 'w2', 'work'], [T.bye + 45, 'hug', 'shake'], [T.bye + 85, '23C', 'seat']],
    lai: [[-1e9, 'w1', 'work'], [H - 100, 'host3', 'wave'], [H + 126, 'cakeA', 'float'], [T.photo - 30, 'ph6', 'wave'], [T.photo + 34, 'cakeA', 'box', 'cake'], [T.photo + 110, 'w4', 'float'], [T.exp1 - 60, 'labC', 'work'], [T.exp1 + 5 * 3600, 'w1', 'work'], [T.call - 90, 'labC', 'work'], [T.hand - 60, 'hd5', 'float'], [T.hand + 75, 'w5', 'work'], [T.bye + 90, 'hug', 'shake'], [T.bye + 130, '23L', 'seat']]
  };
  // 两处之间的路径:去节点舱再出来,去掉重复的公共段
  function route(a, b) {
    const A = [a.p, ...HUB[a.hub]], B = [b.p, ...HUB[b.hub]]; while (A.length > 1 && B.length > 1 && String(A[A.length - 1]) === String(B[B.length - 1]) && (String(A[A.length - 2]) === String(B[B.length - 2]))) { A.pop(); B.pop(); }
    if (a.hub === b.hub && a.hub !== 'NODE') return [a.p, b.p]; B.pop(); return A.concat(B.reverse());
  }
  for (const k in S) S[k] = S[k].map((q, i, L) => {
    const o = { t: q[0], pl: P[q[1]], pose: q[2], item: q[3], dur: 0 }; if (i) { const a = P[L[i - 1][1]], b = o.pl, r = route(a, b); let s = 0; o.path = r.map((p, j) => { if (j) s += V.len(V.add(p, r[j - 1], -1)); return [s, p]; }); o.dur = 3 + s / (q[0] > H + 8 && q[0] < H + 200 ? 1.05 : 0.8); } return o;
  });
  const orth = (y, z) => { const z2 = V.norm(z); let y2 = V.add(y, z2, -V.dot(y, z2)); if (V.len(y2) < 0.05) y2 = V.add([0.3, 0.2, 0.9], z2, -V.dot([0.3, 0.2, 0.9], z2)); return [V.norm(y2), z2]; };
  const mixV = (a, b, k) => V.add(V.mul(a, 1 - k), b, k);
  function pose0(o) {                                                // 静止在某处
    const p = o.pl; if (p.seat) return { p: p.p, y: p.up, z: p.z, gaze: V.norm(V.add(V.add(p.z, p.up, -0.24), p.inn, 0.30)), gup: p.up };
    const eye = V.add(p.p, p.up, 0.5), g = V.norm(V.add(p.look, eye, -1)), flat = V.norm(V.add(g, p.up, -V.dot(g, p.up) * 0.75)), [y, z] = orth(p.up, flat); return { p: p.p, y, z, gaze: g, gup: p.up };
  }
  const docked = (s, t) => s === '24' ? t >= T.dock : t <= T.undock;
  // ==================== 出舱:着陆场坐标 东(x)/上(y)/南(z),原点=返回舱落点;s = 距出舱时刻的秒数 ====================
  // 离座 → 拉出舱口 → 坐上椅子、裹大衣 → 抬到采访处 → 挥手、简短采访 → 抬到救护车尾 → 抬上车 → 关车门。时刻真实,动作为示意。
  const E = { seat: -16, pull: -4, free: 12, sit: 24, up: 34, go: 38, spot: 56, talk: 74, done: 106, lift: 114, amb: 142, load: 148, aboard: 160, shut: 168, back: 196 };
  const OUT = [['zhang', T.out1], ['lai', T.out2], ['ali', T.out3]], HG = [-3.443, 1.572, 0.254], HN = V.norm([-0.988, 0.139, 0.073]), SIT = [-5.7, 1.5], SPOT = [-6.6, 5.4], AMB = [0, 3.6, 7.2].map(z => [-13.6, z]), WAIT = [0, 1, 2].map(i => [-5.4 - i * 1.7, -3.4]);
  const m2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  /** 第 i 把椅子:{ p:[x,z], yaw, h 离地, mv 是否在走 } */
  function chairAt(i, s) {
    const A = AMB[i], R = [A[0] + 0.95, A[1]], HP = Math.PI / 2, k0 = smooth(-46, -26, s), k1 = smooth(E.go, E.spot, s), k2 = smooth(E.lift + 3, E.amb, s), k3 = smooth(E.load, E.aboard, s), p = k2 > 0 ? [R[0] + (SPOT[0] - R[0]) * (1 - k2) - 2.5 * k3, SPOT[1] + (R[1] - SPOT[1]) * k2] : k1 > 0 ? m2(SIT, SPOT, k1) : m2(WAIT[i], SIT, k0);
    const h = 0.28 * (smooth(-49, -46, s) * (1 - smooth(-26, -23, s)) + smooth(E.up, E.go, s) * (1 - smooth(E.spot, E.spot + 3, s)) + smooth(E.lift, E.lift + 3, s)) + 0.50 * smooth(E.amb, E.load, s), on = k => k > 0.01 && k < 0.99;
    return { p, yaw: HP * (1 - k1) + HP * smooth(0.1, 0.7, k2), h, mv: on(k0) || on(k1) || on(k2), k3 };
  }
  /** 此刻轮到谁出舱(含等候):{ i, id, s } */
  function turn(t) { let i = 0; while (i < 2 && t > OUT[i][1] + E.back + 24) i++; return { i, id: OUT[i][0], s: t - OUT[i][1] }; }
  function egress(i, s, r) {
    r.suit = 'iva'; r.visor = 0; r.bare = s > E.pull ? 1 : 0; r.item = null; r.eg = s; r.coat = smooth(E.sit - 1, E.sit + 7, s);
    if (s < E.pull) { const a = P['23' + ['C', 'L', 'R'][i]], k = smooth(E.seat, E.pull, s), th = k * Math.PI / 2, y = [0, Math.sin(th), Math.cos(th)], z = [0, Math.cos(th), -Math.sin(th)]; return Object.assign(r, { f: '23', p: mixV(a.l, [0, 5.0, -0.06], k), y, z, gaze: V.norm(V.add(V.add(z, y, -0.24 - 0.4 * k), a.il, 0.3 * (1 - k))), gup: y, pose: k < 0.3 ? 'seat' : 'pulled', move: 0 }); }
    const out = V.add(V.add(HG, HN, -0.40 + 1.95 * smooth(E.pull, E.free, s)), Y, 0.06), c = chairAt(i, s), k = smooth(E.free, E.sit, s), z0 = V.norm(V.add(Y, HN, -HN[1])), f = [Math.sin(c.yaw), 0, Math.cos(c.yaw)], b = k * Math.PI / 2, ly = V.add(V.mul(HN, Math.cos(b)), Y, Math.sin(b)), [y, z] = k < 1 ? orth(ly, V.add(V.mul(z0, Math.cos(b)), V.mul(HN, -1), Math.sin(b))) : [Y, f];
    const seat = [c.p[0], 0.98 + c.h, c.p[1]], p = k < 1 ? mixV(out, seat, k) : seat, say = TALK.at(i, s - E.talk), wv = s > 42 && s < E.talk - 4 || s > E.talk + 1 && !say && s < E.lift + 2 || s > E.amb - 14 && s < E.shut - 4, tk = s >= E.talk - 4 && s <= E.done + 1, side = V.cross(Y, f);
    const g1 = V.norm(V.add(V.add(f, side, tk ? 0.42 : 0), Y, -0.06)); return Object.assign(r, { f: 'G', p, y, z, gaze: V.norm(mixV(V.add(V.mul(z0, 0.62), HN, -0.78), g1, k)), gup: V.norm(mixV(HN, Y, smooth(0, 0.5, k))), say, gest: say && say.l.who === OUT[i][0] ? TALK.gesture(say.l, say.u) : null, pose: k < 0.6 ? 'pulled' : wv ? 'chair' : tk ? 'talk' : 'sit', move: 0 });
  }
  /** 记者:走到椅子旁,自己提问时话筒靠近嘴边,对方回答时递过去;采访完退回 */
  function reporter(t) {
    const { i, s } = turn(t), a = [-4.2, 9.4], b = [SPOT[0] + 0.80, SPOT[1] + 0.66], k = smooth(E.spot + 4, E.talk - 4, s) * (1 - smooth(E.done, E.done + 7, s)), p = m2(a, b, k), w = k > 0.01 && k < 0.99, say = TALK.at(i, s - E.talk), back = s > E.done && w, d = V.norm(k > 0.97 ? [SPOT[0] - b[0], 0, SPOT[1] - b[1]] : k > 0.01 ? V.mul([b[0] - a[0], 0, b[1] - a[1]], back ? -1 : 1) : [-0.6, 0, -1]), c = chairAt(i, s);
    return { f: 'G', p: [p[0], 1.215 + (w ? 0.012 * Math.abs(Math.sin(s * 4)) : 0), p[1]], y: Y, z: d, gaze: d, gup: Y, pose: 'mic', suit: 'civ', bare: 1, coat: 0, visor: 0, move: w ? 1 : 0, step: s * 4, say, near: k > 0.97, to: k > 0.97 && !(say && say.l.who === 'rep') ? [c.p[0], 1.42, c.p[1]] : null, i };
  }
  // 握手:两人都到位时,手握在两人正中
  const MATE = { meet: 'host1', host1: 'meet', hug: 'bye1', bye1: 'hug' };
  const present = (pl, t) => LIST.some(c => { const L = S[c.id]; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; return L[i].pl.k === pl && t - L[i].t > L[i].dur - 0.3; });
  function hands(r, o, t) {
    const mt = MATE[o.pl.k]; if (r.pose === 'shake' && mt) { if (present(mt, t)) r.hold = V.add(mixV(o.pl.p, P[mt].p, 0.5), Y, 0.03); else r.pose = 'wave'; }
    if (r.pose === 'key' || r.pose === 'key2') { const h = t - T.hand, A = r.pose === 'key', K = [-8.7, 0.10, 0]; r.ho = h; if (h > 7 && h < 14) { r.hold = [-8.7, 0.02, 0]; } else if (A ? h < 5.5 : h > -1 && h < 5.5) r.keyAt = V.add(K, Y, A ? -0.055 : 0.075); r.hasKey = A ? h < 4.6 : h >= 4.6; } return r;
  }
  /** 返回 { f:'S'|'24'|'23'|'G', p, y(头顶), z(正面), gaze, gup, pose, item, move, suit, helmet } */
  function at(id, t) {
    const L = S[id]; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; const o = L[i], a = t - o.t, r = { pose: o.pose, item: o.item, move: 0, f: 'S' };
    const iva = id === 'tang' || id === 'wu' || id === 'ali' && t < T.bye ? t < T.dock + 1500 : (id === 'zhang' || id === 'lai' || id === 'ali') && t > T.bye + 1500; r.suit = iva ? 'iva' : 'blue'; r.visor = iva && (t < T.wings || (t > T.omsep - 600 && t < T.open)) ? 1 : 0;   // 发射、返回时关面窗
    if (t > T.open) { const n = OUT.findIndex(q => q[0] === id); if (n >= 0 && t >= OUT[n][1] + E.seat) return egress(n, t - OUT[n][1], r); }
    if (o.path && a < o.dur) {                                       // 正在舱内飘行
      const from = pose0(L[i - 1]), to = pose0(o), tot = o.path[o.path.length - 1][0], k = smooth(0, 1, a / o.dur), at1 = s => { let j = 1; while (j < o.path.length - 1 && o.path[j][0] < s) j++; const A = o.path[j - 1], B = o.path[j], q = clamp((s - A[0]) / (B[0] - A[0] || 1), 0, 1); return mixV(A[1], B[1], q); };
      const s = k * tot, avg = w => mixV(at1(Math.max(0, s - w)), at1(Math.min(tot, s + w)), 0.5), p = mixV(at1(s), avg(0.35), 0.7), dir = V.norm(V.add(at1(Math.min(tot, s + 0.5)), at1(Math.max(0, s - 0.4)), -1)), long = clamp((tot - 0.9) / 1.2, 0, 1), m = smooth(0, 1.6, a) * (1 - smooth(o.dur - 1.7, o.dur, a));
      const base = a < o.dur / 2 ? from : to, side = Math.abs(dir[1]) > 0.8 ? X : nY, [y, z] = orth(mixV(base.y, dir, m * long), mixV(base.z, side, m * long)); r.move = m * long; r.p = p; r.y = y; r.z = z;
      const u = Math.abs(dir[1]) > 0.8 ? X : Y; r.gaze = V.norm(mixV(base.gaze, dir, m)); r.gup = V.norm(mixV(base.gup, u, m)); if (Math.abs(V.dot(r.gaze, r.gup)) > 0.97) r.gup = y; r.pose = m > 0.4 && long > 0.3 ? 'fly' : a < o.dur / 2 ? L[i - 1].pose : o.pose; if (m > 0.4) r.item = null; return r;
    }
    if (o.pl.seat && !docked(o.pl.seat, t)) { const l = o.pl; return Object.assign(r, { f: l.seat, p: l.l, y: l.yl, z: l.zl, gaze: V.norm(V.add(V.add(l.zl, l.yl, -0.24), l.il, 0.30)), gup: l.yl }); }
    return hands(Object.assign(r, pose0(o)), o, t);
  }
  // 此刻在哪里:24 / 23 飞船、S 站内、G 地面
  function where(id, t) { const q = at(id, t); if (q.f !== 'S') return q.f; if (q.p[0] > 1.6) return '24'; if (q.p[1] < -1.6) return '23'; return 'S'; }
  /** 每艘飞船的乘组(按任务归属,供名单显示) */
  const UP = ['tang', 'wu', 'ali'], DOWN = ['zhang', 'lai', 'ali'], team = (ship, t) => ship === '24' ? (t < T.bye ? UP : ['tang', 'wu', 'zhu']) : t < T.bye ? ['zhu', 'zhang', 'lai'] : DOWN;
  return { LIST, by: Object.fromEntries(LIST.map(c => [c.id, c])), at, where, team, UP, DOWN, s24, s23, P, S, E, OUT, HG, HN, SIT, SPOT, AMB, chairAt, turn, reporter };
})();
if (typeof module !== 'undefined') module.exports = CREW;
