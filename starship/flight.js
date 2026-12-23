/**
 * starship/flight.js — 星舰第 16 次飞行的飞行轨迹(纯计算,不依赖页面;node 里也能直接运行)
 * 已公布的数据(各事件时刻、约 275 km 轨道、离轨点火时 242 km / 26,339 km/h、着陆段高度读数)作为“锚点”,
 * 锚点之间的速度、高度、航迹由下面的节点曲线 + 轨道力学补全,属于模拟值。
 * 坐标:地固系(km),x→经度 0°,y→东经 90°,z→北极;地球取半径 6371 km 的球。
 * 提供(全局):FLIGHT = { T, SITE, ship(t), booster(t), sunDir(t), sats(t), ... }
 */
const FLIGHT = (() => {
  const R = 6371, MU = 398600.4, WE = 7.2921159e-5, RAD = Math.PI / 180;
  const T0 = Date.UTC(2026, 11, 21, 21, 13, 57);                 // 起飞时刻 21:13:57 UTC
  const hms = (h, m, s) => h * 3600 + m * 60 + s;
  // 关键时刻(任务秒 T+)
  const T = {
    start: -30, ignite: -3, liftoff: 0, maxq: 58, meco: 138, sep: 140, bbStart: 145, bbEnd: 182, blStart: 364, bCatch: 389, seco: 488,
    insStart: hms(0, 25, 56), insEnd: hms(0, 26, 16), depStart: hms(0, 34, 47), depEnd: hms(1, 15, 10), low0: 540, low1: 840,
    lift0: hms(11, 35, 0), lift1: hms(11, 39, 0), swing1: hms(11, 49, 0), stand1: hms(11, 55, 0), moveStart: hms(12, 25, 0), moveEnd: hms(13, 30, 0),   // 助推器:吊起→转到塔侧→落到运输车→运走
    deoStart: hms(21, 34, 58), deoEnd: hms(21, 35, 8), entry: hms(22, 10, 1), plasma: hms(22, 8, 0), slStart: hms(22, 31, 5), sCatch: hms(22, 31, 23), end: hms(22, 36, 0)
  };
  const SITE = { lat: 25.9966, lon: -97.1575 };                   // 星舰基地 2 号发射台
  const MOUNT = 0.020, BLEN = 0.0723, SLEN = 0.0521;              // 发射台高度、助推器长、飞船长(km)
  const B_HANG = 0.031, S_HANG = 0.075;                           // 被机械臂接住时箭体底部离地高度(km)

  // ---------- 小工具 ----------
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => mul(a, 1 / (len(a) || 1));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const ll2v = (lat, lon) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const rotZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  function enu(p) { const u = norm(p), e = norm([-u[1], u[0], 0]); return { u, e, n: cross(u, e) }; }

  // 单调三次插值(PCHIP):节点之间不过冲
  function pchip(pts) {
    const x = pts.map(p => p[0]), y = pts.map(p => p[1]), n = x.length, h = [], d = [], m = [];
    for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
    }
    return t => {
      if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1];
      let lo = 0, hi = n - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; x[k] <= t ? lo = k : hi = k; }
      const s = (t - x[lo]) / h[lo], s2 = s * s, s3 = s2 * s;
      return y[lo] * (2 * s3 - 3 * s2 + 1) + h[lo] * m[lo] * (s3 - 2 * s2 + s) + y[hi] * (3 * s2 - 2 * s3) + h[lo] * m[hi] * (s3 - s2);
    };
  }
  // 把速率函数积分成查找表
  function integrate(f, a, b, dt, y0) {
    const n = Math.round((b - a) / dt), out = new Float64Array(n + 1); out[0] = y0;
    for (let i = 0; i < n; i++) { const t = a + i * dt; out[i + 1] = out[i] + dt * (f(t) + 4 * f(t + dt / 2) + f(t + dt)) / 6; }
    return t => { const k = clamp((t - a) / dt, 0, n - 1e-9), i = Math.floor(k), s = k - i, t0 = a + i * dt, p = f(t0) * dt, q = f(t0 + dt) * dt;
      const s2 = s * s, s3 = s2 * s; return out[i] * (2 * s3 - 3 * s2 + 1) + p * (s3 - 2 * s2 + s) + out[i + 1] * (3 * s2 - 2 * s3) + q * (s3 - s2); };
  }

  // ---------- 上升段:速度(km/h)与航迹角(度)节点 ----------
  const KMH = 1 / 3600;
  const vAsc = pchip([[0, 0], [5, 105], [10, 240], [20, 520], [30, 810], [40, 1090], [50, 1350], [58, 1560], [70, 1930], [80, 2300], [90, 2720], [100, 3180], [110, 3670], [120, 4180], [130, 4650], [138, 4960], [141, 4930], [150, 5080], [170, 5620], [200, 6600], [240, 8150], [280, 9950], [320, 12150], [360, 14800], [400, 17900], [440, 21400], [470, 24400], [488, 26330]]);
  const gAsc = pchip([[0, 90], [9, 90], [18, 87], [30, 79], [40, 72], [50, 65], [58, 60], [70, 53], [80, 48], [90, 43.5], [100, 39.5], [110, 36], [120, 33], [130, 30.6], [140, 28.6], [150, 26.6], [170, 21.5], [200, 15.4], [240, 9.6], [280, 6.2], [320, 4.2], [360, 3.0], [400, 2.2], [440, 1.8], [470, 1.55], [488, 1.48]]);
  const hAsc = integrate(t => vAsc(t) * KMH * Math.sin(gAsc(t) * RAD), 0, T.seco, 0.5, 0);
  const dAsc = integrate(t => vAsc(t) * KMH * Math.cos(gAsc(t) * RAD) * R / (R + hAsc(t)), 0, T.seco, 0.5, 0);

  // ---------- 再入返回段:高度(km)与水平速度(m/s)节点,时间从再入时刻算起 ----------
  const TE = T.entry, DE = T.sCatch - TE;
  const hEnt = pchip([[0, 100], [100, 93.2], [200, 86.4], [300, 80.6], [400, 76.2], [500, 72.8], [600, 69.8], [700, 66.2], [800, 61.2], [880, 55], [950, 47.2], [1010, 39], [1060, 31.4], [1105, 24.2], [1145, 17.8], [1180, 12.5], [1210, 8.3], [1240, 4.3], [1264, 1.12], [1267, 0.77], [1270, 0.5], [1275, 0.245], [1279, 0.122], [1281, 0.084], [DE, S_HANG]]);
  const vEnt = pchip([[0, 7440], [200, 7400], [300, 7290], [400, 7180], [500, 6900], [600, 6350], [700, 5400], [800, 4120], [880, 2900], [950, 1850], [1010, 1120], [1060, 690], [1105, 400], [1145, 240], [1180, 150], [1210, 90], [1240, 45], [1264, 25], [1270, 15], [1275, 8], [1279, 3], [DE, 0]]);
  const dEntF = integrate(t => vEnt(t) / 1000 * R / (R + hEnt(t)), 0, DE, 0.5, 0), dEntAll = dEntF(DE);
  const remain = t => dEntAll - dEntF(t - TE);                    // 离发射塔还剩多少地面航程(km)

  // 末段航迹(以发射塔为原点,东/北 km):自西飞来,从南帕德里岛北侧出海,在墨西哥湾上空转弯折回
  const loop = [[0, 0], [0.25, 0.1], [0.9, 0.7], [2.2, 2.4], [5, 6.2], [10, 11.5], [13, 17], [10.8, 21.6], [4, 23.6], [-6, 23.6], [-22, 22.4], [-45, 20.2]];
  function curveTab(loop) {                                          // 样条曲线 → [累计长度, 东, 北]
    const out = [[0, ...loop[0]]]; let L = 0, p0 = loop[0];
    for (let i = 0; i < loop.length - 1; i++) for (let k = 1; k <= 40; k++) {
      const a = loop[Math.max(0, i - 1)], b = loop[i], c = loop[i + 1], d = loop[Math.min(loop.length - 1, i + 2)], s = k / 40;
      const f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * s + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * s * s + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * s * s * s);
      const p = [f(0), f(1)]; L += Math.hypot(p[0] - p0[0], p[1] - p0[1]); out.push([L, p[0], p[1]]); p0 = p;
    }
    return out;
  }
  function tabAt(tab, D) { let lo = 0, hi = tab.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; tab[k][0] <= D ? lo = k : hi = k; } const a = tab[lo], b = tab[hi], s = (D - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; }
  const loopTab = curveTab(loop);
  const loopLen = loopTab[loopTab.length - 1][0];

  // ---------- 发射场坐标系 ----------
  const siteU = ll2v(SITE.lat, SITE.lon), SF = enu(siteU), siteP = mul(siteU, R);
  const fromEN = (e, n) => norm(add(add(siteP, SF.e, e), SF.n, n));   // 局部东/北 → 地面方向
  const gc = (u, dir, d) => norm(add(mul(u, Math.cos(d / R)), dir, Math.sin(d / R)));
  const azDir = (u, az) => { const f = enu(u); return add(mul(f.n, Math.cos(az)), f.e, Math.sin(az)); };

  // ---------- 轨道平面:要求起飞时与返回时都正好经过发射场(所以选在约 22.5 小时后返回) ----------
  const OMD = -7.8 * RAD / 86400;                                  // 轨道面进动(J2,近似)
  const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
  function solvePlane(inc) {                                        // 经过起飞点的轨道面,返回时刻发射场偏离轨道面的距离(sin)
    const s0 = siteU, lon0 = Math.atan2(s0[1], s0[0]), la = Math.asin(s0[2]);
    const x = Math.asin(Math.min(1, Math.tan(la) / Math.tan(inc))), Om0 = lon0 - (Math.PI - x);   // 过了最北点之后
    const s1 = rotZ(siteU, WE * T.sCatch), Om1 = Om0 + OMD * T.sCatch;
    return { Om0, err: dot(s1, [Math.sin(Om1) * Math.sin(inc), -Math.cos(Om1) * Math.sin(inc), Math.cos(inc)]) };
  }
  let inc = 0; { let a = (SITE.lat + 0.001) * RAD, b = 30 * RAD, fa = solvePlane(a).err; for (let i = 0; i < 60; i++) { const m = (a + b) / 2, f = solvePlane(m).err; (f > 0) === (fa > 0) ? (a = m, fa = f) : b = m; } inc = (a + b) / 2; }
  const OM0 = solvePlane(inc).Om0;
  const onPlane = (u, t) => { const Om = OM0 + OMD * t, p = [Math.cos(u), Math.sin(u) * Math.cos(inc), Math.sin(u) * Math.sin(inc)]; return rotZ(rotZ(p, Om), -WE * t); };   // 纬度幅角 u → 地固方向
  const planeN = t => rotZ([Math.sin(OM0 + OMD * t) * Math.sin(inc), -Math.cos(OM0 + OMD * t) * Math.sin(inc), Math.cos(inc)], -WE * t);
  const argOf = (v, t) => { const p = rotZ(rotZ(v, WE * t), -(OM0 + OMD * t)); return Math.atan2(p[1] * Math.cos(inc) + p[2] * Math.sin(inc), p[0]); };
  function solveAz(u, d, t, a, b) { const f = z => dot(gc(u, azDir(u, z), d), planeN(t)); let fa = f(a); for (let i = 0; i < 50; i++) { const m = (a + b) / 2, fm = f(m); (fm > 0) === (fa > 0) ? (a = m, fa = fm) : b = m; } return (a + b) / 2; }
  const azUp = solveAz(siteU, dAsc(T.seco), T.seco, 60 * RAD, 130 * RAD), dirUp = azDir(siteU, azUp);
  const lEnd = loopTab[loopTab.length - 1], lU = fromEN(lEnd[1], lEnd[2]);
  const azDn = solveAz(lU, dEntAll - loopLen, T.entry, 240 * RAD, 310 * RAD), dirDn = azDir(lU, azDn);
  function entGround(D) {                                            // 剩余航程 → 地面方向
    if (D >= loopLen) return gc(lU, dirDn, D - loopLen);
    const p = tabAt(loopTab, D); return fromEN(p[0], p[1]);
  }

  // ---------- 在轨高度 / 相位 ----------
  const hS = hAsc(T.seco) + MOUNT + BLEN, HA = 275, HD = 242;
  const nCirc = h => Math.sqrt(MU / Math.pow(R + 7 + h, 3));         // +7:发射场纬度附近地球实际半径略大
  const angA = nCirc(230) * (T.insStart - T.seco);                    // 主机关机到远地点转过的角度
  function hOrb(t) {
    if (t < T.insStart) { const a = nCirc(230) * (T.insStart - t); return HA - (HA - hS) * (1 - Math.cos(a)) / (1 - Math.cos(angA)); }
    if (t < T.deoStart) return HA + (HD - HA) * smooth(T.insEnd, T.deoStart, t);
    const a = nCirc(190) * (t - T.deoStart), A = nCirc(190) * (T.entry - T.deoStart); return HD - (HD - 100) * (1 - Math.cos(a)) / (1 - Math.cos(A));
  }
  const rate = t => {                                               // 相位角速度(rad/s):点火期间线性过渡
    const mix = (a, b, x, y) => a + (b - a) * clamp((t - x) / (y - x), 0, 1), q = h => Math.pow((R + 7 + h) / (R + 7 + hOrb(t)), 2);
    if (t < T.insEnd) return mix(nCirc(HA) * 0.9868 * q(HA), nCirc(HA), T.insStart, T.insEnd);
    if (t < T.deoStart) return nCirc(hOrb(t));
    return mix(nCirc(HD), nCirc(HD) * 0.994 * q(HD), T.deoStart, T.deoEnd);
  };
  const u0 = argOf(gc(siteU, dirUp, dAsc(T.seco)), T.seco), seg = [[T.seco, T.insStart, 4], [T.insStart, T.insEnd, 0.5], [T.insEnd, T.deoStart, 60], [T.deoStart, T.deoEnd, 0.5], [T.deoEnd, T.entry, 5]];
  { let y = u0; for (const g of seg) { const n = Math.ceil((g[1] - g[0]) / g[2]); g.f = integrate(rate, g[0], g[1], (g[1] - g[0]) / n, y); y = g.f(g[1]); } seg.end = y; }
  const uEnd = argOf(entGround(dEntAll), T.entry), uGap = wrap(uEnd - seg.end);   // 与公布的返回时刻对齐所需的微小相位修正
  const uAt = t => { const g = seg.find(q => t <= q[1]) || seg[4]; return g.f(t) + uGap * clamp((t - T.insEnd) / (T.deoStart - T.insEnd), 0, 1); };

  // ---------- 飞船 ----------
  const ascPhi = t => t < 6 ? 90 : 90 + (gAsc(t) - 90) * smooth(6, 14, t);                           // 上升段机头仰角,两级共用
  function shipPos(t) {
    if (t <= T.seco) {                                               // 飞船底部 = 助推器底部 + 沿箭体轴线一个助推器的长度(箭体倾斜时不能只往上加);分离后慢慢过渡到轨道段的起点
      const s = Math.max(0, t), u = gc(siteU, dirUp, dAsc(s)), f = norm(add(dirUp, u, -dot(dirUp, u))), g = ascPhi(s), q = (g + (90 - g) * smooth(T.sep + 60, T.seco, s)) * RAD;
      return add(mul(u, R + MOUNT + hAsc(s) + BLEN * Math.sin(q)), f, BLEN * Math.cos(q));
    }
    if (t <= T.entry) return mul(onPlane(uAt(t), t), R + hOrb(t));
    if (t <= T.sCatch) return mul(entGround(remain(t)), R + hEnt(t - TE));
    return mul(siteU, R + S_HANG - 0.012 * smooth(T.sCatch + 40, T.sCatch + 200, t));
  }

  // ---------- 助推器:分离后自己的一套速度曲线 ----------
  const vz0 = vAsc(T.sep) / 3.6 * Math.sin(gAsc(T.sep) * RAD), vd0 = vAsc(T.sep) / 3.6 * Math.cos(gAsc(T.sep) * RAD), hSep = hAsc(T.sep) + MOUNT, dSep = dAsc(T.sep);
  const mkVz = k => pchip([[140, vz0], [145, vz0 - 48], [182, 0.46 * vz0], [182 + 0.049 * vz0, 0], [296, -720 * k], [314, -860 * k], [324, -880 * k], [334, -760 * k], [344, -590 * k], [354, -450], [364, -372], [368, -262], [372, -150], [376, -72], [380, -30], [384, -11], [387, -4], [389, 0]]);
  const mkVd = v => pchip([[140, vd0], [145, vd0], ...[1, 2, 3, 4, 5].map(i => [145 + 37 * i / 6, vd0 - (vd0 + v) * i / 6]), [182, -v], [310, -v], [325, -0.93 * v], [340, -0.62 * v], [354, -0.34 * v], [364, -0.17 * v], [372, -0.06 * v], [380, -0.012 * v], [389, 0]]);
  const quad = (f, a, b) => { let s = 0; const n = 500, h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return s * h; };
  const solve = (mk, target, a, b) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; quad(mk(m), 140, 389) > target ? a = m : b = m; } return (a + b) / 2; };
  const kz = solve(mkVz, (B_HANG - hSep) * 1000, 0.5, 2), vb = solve(mkVd, -dSep * 1000, 100, 1200), bVz = mkVz(kz), bVd = mkVd(vb);
  const bH = integrate(t => bVz(t) / 1000, 140, 389, 0.25, hSep), bD = integrate(t => bVd(t) / 1000, 140, 389, 0.25, dSep);
  const YARD = [-2.95, -0.95], TOWER_E = -0.026, STAND = 0.005;       // 生产区(东/北 km);发射塔在发射台西侧 26 m;运输架高 5 m
  const armTurn = t => 1.4 * smooth(T.lift1, T.swing1, t) * (1 - smooth(T.stand1 + 500, T.stand1 + 1300, t));   // 机械臂绕塔转过的角度(弧度)
  // 4 号公路(按卫星影像描点):从塔北侧到生产区,东/北 km
  const roadTab = curveTab([[TOWER_E - TOWER_E * Math.cos(1.4), -TOWER_E * Math.sin(1.4)], [-0.022, 0.095], [-0.05, 0.158], [-0.112, 0.158], [-0.25, 0.085], [-0.417, -0.01], [-0.722, -0.132], [-1.33, -0.345], [-1.85, -0.467], [-2.157, -0.543], [-2.34, -0.65], [-2.584, -0.925], [-2.72, -0.985], [-2.8, -0.985]]), roadLen = roadTab[roadTab.length - 1][0];
  function convoy(t) {                                               // 运输车位置与行驶方向
    const k = clamp((t - T.moveStart) / (T.moveEnd - T.moveStart), 0, 1), ramp = 0.03, s = k < ramp ? k * k / (2 * ramp) : k > 1 - ramp ? 1 - ramp - (1 - k) * (1 - k) / (2 * ramp) : k - ramp / 2, D = s / (1 - ramp) * roadLen, a = tabAt(roadTab, D), b = tabAt(roadTab, Math.min(roadLen, D + 0.012)), c = tabAt(roadTab, Math.max(0, Math.min(D, roadLen - 0.012) - 0.004));
    return { e: a[0], n: a[1], hdg: Math.atan2(b[0] - c[0], b[1] - c[1]) };
  }
  function boosterPos(t) {
    if (t <= T.sep) { const s = Math.max(0, t); return mul(gc(siteU, dirUp, dAsc(s)), R + MOUNT + hAsc(s)); }
    if (t <= T.bCatch) {                                             // 刚分离时先沿箭体轴线退开约 45 m 再翻身,免得两级相撞;返推结束前并回自己的曲线
      const u = gc(siteU, dirUp, bD(t)), k = 0.045 * smooth(T.sep, T.sep + 5, t) * (1 - smooth(T.bbStart + 5, T.bbEnd, t)), g = ascPhi(T.sep) * RAD, p = mul(u, R + bH(t) - k * Math.sin(g));
      return k > 0 ? add(p, norm(add(dirUp, u, -dot(dirUp, u))), -k * Math.cos(g)) : p;
    }
    if (t < T.lift0) return mul(siteU, R + B_HANG + (MOUNT - B_HANG) * smooth(T.low0, T.low1, t));
    if (t < T.moveStart) { const q = 1.4 * smooth(T.lift1, T.swing1, t), up = MOUNT + 0.007 * smooth(T.lift0, T.lift1, t); return mul(fromEN(TOWER_E - TOWER_E * Math.cos(q), -TOWER_E * Math.sin(q)), R + up + (STAND - up) * smooth(T.swing1, T.stand1, t)); }
    const c = convoy(t); return mul(fromEN(c.e, c.n), R + STAND + (c.e * c.e + c.n * c.n) / (2 * R));   // 场地模型是平面,3 km 外比球面高约 0.7 m
  }

  // ---------- 姿态:机头仰角 φ(度):0=沿航向水平,90=竖直向上,180=朝后 ----------
  const shipPhi = pchip([[488, 1.48], [600, 0], [T.deoStart - 900, 0], [T.deoStart - 300, 180], [T.deoEnd + 120, 180], [T.deoEnd + 500, 62], [T.entry + 700, 64], [T.entry + 950, 60], [T.entry + 1060, 45], [T.entry + 1145, 18], [T.entry + 1200, 6], [T.slStart, 3], [T.slStart + 2.5, 45], [T.slStart + 5, 97], [T.slStart + 8, 93], [T.slStart + 13, 90], [T.end, 90]]);
  const boosterPhi = pchip([[140, ascPhi(T.sep)], [142.5, 30], [150, 172], [182, 172], [200, 140], [225, 105], [250, 98], [320, 95], [350, 93], [370, 91], [385, 90], [389, 90]]);
  function state(posF, t, phi, fwdHint) {
    const e = 0.05, p = posF(t), a = posF(t - e), b = posF(t + e), v = mul(add(b, a, -1), 1000 / (2 * e)), f = enu(p);
    const vs = dot(v, f.u), vh = add(v, f.u, -vs); let fwd = len(vh) > 2 && !fwdHint ? norm(vh) : null;
    if (!fwd) { const h = fwdHint || dirUp; fwd = norm(add(h, f.u, -dot(h, f.u))); }
    const alt = len(p) - R, c = Math.cos(phi * RAD), s = Math.sin(phi * RAD);
    const nose = add(mul(fwd, c), f.u, s), belly = add(mul(fwd, s), f.u, -c);   // 腹部(隔热瓦)朝向 = φ−90°
    return { t, pos: p, vel: v, speed: len(v), vs, alt, phi, nose, belly, up: f.u, fwd, lat: Math.asin(f.u[2]) / RAD, lon: Math.atan2(f.u[1], f.u[0]) / RAD };
  }
  const landFwd = (() => { const a = shipPos(T.slStart), b = shipPos(T.slStart + 1); return norm(add(b, a, -1)); })();
  const ship = t => state(shipPos, t, t < T.seco ? ascPhi(t) : shipPhi(t), t < T.sep ? dirUp : t > T.slStart ? landFwd : null);
  const booster = t => state(boosterPos, t, t < T.sep ? ascPhi(t) : boosterPhi(t), dirUp);

  // ---------- 发动机点火数(示意) ----------
  const engS = t => t >= T.sep - 1.5 && t < T.seco ? 6 : t >= T.insStart && t < T.insEnd ? 1 : t >= T.deoStart && t < T.deoEnd ? 1 : t >= T.slStart && t < T.slStart + 9 ? 3 : t >= T.slStart + 9 && t < T.slStart + 16 ? 2 : t >= T.slStart + 16 && t < T.sCatch ? 1 : 0;
  const engB = t => t >= T.ignite && t < T.meco ? 33 : t >= T.meco && t < T.bbStart ? 5 : t >= T.bbStart && t < T.bbEnd ? 33 : t >= T.blStart && t < 372 ? 13 : t >= 372 && t < T.bCatch ? 4 : 0;
  // 推进剂余量(%),模拟值
  const fuelB = pchip([[0, 100], [138, 12], [145, 11.4], [182, 4.2], [364, 4.1], [372, 2], [389, 1]]);
  const fuelS = pchip([[138, 100], [488, 7.5], [T.insStart, 7.4], [T.insEnd, 6.6], [T.deoStart, 6], [T.deoEnd, 5.6], [T.slStart, 5.5], [T.sCatch, 2]]);

  // ---------- 水平位置:离发射台的地面距离(km)与方位 ----------
  function ground(p) { const u = norm(p), c = cross(siteU, u); return { km: R * Math.atan2(len(c), dot(siteU, u)), e: dot(u, SF.e), n: dot(u, SF.n) }; }
  // ---------- 现场人群:位置(东/北 km)与欢呼强度 0–1 ----------
  const FANS = [0.127, 8.44], CREW = [-2.82, -1.045];                  // 南帕德里岛伊斯拉布兰卡公园海滩;生产区空地(示意)
  const cheer = t => Math.max(...[[-1, 34], [T.sep, 9], [T.bCatch - 1, 34], [T.sCatch - 1, 60]].map(([a, d]) => smooth(a, a + 2, t) * (1 - smooth(a + d - 10, a + d + 4, t))), 0.22 * smooth(-14, -8, t) * (1 - smooth(0, 1, t)));

  // ---------- 24 颗星链:等间隔放出,之后相对飞船缓慢漂离 ----------
  const satT = Array.from({ length: 24 }, (_, i) => T.depStart + (T.depEnd - T.depStart) * i / 23);
  const satCount = t => satT.filter(x => x <= t).length;

  // ---------- 太阳方向(地固系) ----------
  function sunDir(t) {
    const d = (T0 + t * 1000 - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
    const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD, s = [Math.cos(l), Math.cos(e) * Math.sin(l), Math.sin(e) * Math.sin(l)];
    return rotZ(s, -((280.46061837 + 360.98564736629 * d) % 360) * RAD);
  }
  return { T, T0, R, SITE, SF, siteP, siteU, dirUp, MOUNT, BLEN, SLEN, YARD, FANS, CREW, cheer, ground, convoy, armTurn, roadTab, ship, booster, shipPos, boosterPos, engS, engB, fuelB, fuelS, satT, satCount, sunDir, smooth, clamp, pchip, fromEN,
    V: { dot, cross, add, mul, len, norm }, dbg: { inc: inc / RAD, azUp: azUp / RAD, azDn: azDn / RAD, uGap: uGap / RAD, kz, vb, dEntAll, loopLen, hS, vz0, revs: (uAt(T.entry) - uAt(T.seco)) / 2 / Math.PI } };
})();
if (typeof module !== 'undefined') module.exports = FLIGHT;
