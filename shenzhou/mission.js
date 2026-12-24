/**
 * shenzhou/mission.js — 神舟二十四号 / 神舟二十三号 / 天宫空间站的轨道与姿态(纯计算,node 里也能直接运行)
 * 已公布的时刻(起飞、对接、开舱门、撤离、返回指令、制动结束、推返分离、开伞、着陆、出舱)作为“锚点”,
 * 锚点之间用轨道力学和节点曲线补全,属于模拟值,不是官方遥测。
 * 坐标:地固系(km),x→经度 0°,y→东经 90°,z→北极;地球取半径 6371 km 的球。
 * 提供(全局):MISSION = { T, T0, sz24(t), sz23(t), station(t), rocket(t), sunDir(t), ... }
 */
const MISSION = (() => {
  const R = 6371, MU = 398600.4, WE = 7.2921159e-5, RAD = Math.PI / 180;
  const T0 = Date.UTC(2026, 10, 25, 0, 18, 52);                     // 起飞 08:18:52 北京时间
  const at = (d, h, m, s) => (Date.UTC(2026, 10, d, h - 8, m, s || 0) - T0) / 1000;   // 北京时间(11 月)→ 任务秒
  const T = {
    start: -75, liftoff: 0, les: 120, bsep: 137, ssep: 159, fair: 200, sep: 583, wings: 640,
    prox: at(25, 11, 11), dock: at(25, 11, 56), hatch: at(25, 14, 35), photo: at(25, 14, 43), exp1: at(26, 10, 0), call: at(28, 13, 0), hand: at(28, 16, 0), algae: at(28, 17, 0),
    bye: at(29, 20, 30), undock: at(29, 23, 42), omsep: at(30, 4, 30), deo0: at(30, 4, 31, 30), deo1: at(30, 4, 36), pmsep: at(30, 4, 57), entry: at(30, 5, 0, 30), black0: at(30, 5, 2), black1: at(30, 5, 6),
    chute: at(30, 5, 9), shield: at(30, 5, 12), land: at(30, 5, 21), open: at(30, 5, 35), out1: at(30, 6, 1), out2: at(30, 6, 10), out3: at(30, 6, 15), end: at(30, 6, 21)
  };
  const SITE = { lat: 40.9581, lon: 100.2912 }, LAND0 = { lat: 41.62, lon: 100.05 };   // 酒泉载人航天发射场;东风着陆场(示意位置)
  const PAD_H = 0.009, SZ_Y = 0.0405, SZ_L = 0.0090, PORT = 0.0020;   // 发射台面高、飞船底部在火箭上的高度、飞船长、对接口离节点舱中心的距离(km)
  const HS = 390;                                                    // 空间站轨道高度(km,近似)

  // ---------- 小工具 ----------
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const ll2v = (lat, lon) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const rotZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  const enu = p => { const u = norm(p), e = norm([-u[1], u[0], 0]); return { u, e, n: cross(u, e) }; };
  function pchip(pts) {                                              // 单调三次插值:节点之间不过冲
    const x = pts.map(p => p[0]), y = pts.map(p => p[1]), n = x.length, h = [], d = [], m = [];
    for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); } }
    return t => {
      if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1];
      let lo = 0, hi = n - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; x[k] <= t ? lo = k : hi = k; }
      const s = (t - x[lo]) / h[lo], s2 = s * s, s3 = s2 * s;
      return y[lo] * (2 * s3 - 3 * s2 + 1) + h[lo] * m[lo] * (s3 - 2 * s2 + s) + y[hi] * (3 * s2 - 2 * s3) + h[lo] * m[hi] * (s3 - s2);
    };
  }
  function integrate(f, a, b, dt, y0) {                              // 速率函数积分成查找表
    const n = Math.round((b - a) / dt), out = new Float64Array(n + 1); out[0] = y0;
    for (let i = 0; i < n; i++) { const t = a + i * dt; out[i + 1] = out[i] + dt * (f(t) + 4 * f(t + dt / 2) + f(t + dt)) / 6; }
    return t => { const k = clamp((t - a) / dt, 0, n - 1e-9), i = Math.floor(k), s = k - i, t0 = a + i * dt, p = f(t0) * dt, q = f(t0 + dt) * dt, s2 = s * s, s3 = s2 * s; return out[i] * (2 * s3 - 3 * s2 + 1) + p * (s3 - 2 * s2 + s) + out[i + 1] * (3 * s2 - 2 * s3) + q * (s3 - s2); };
  }
  const gc = (u, dir, d) => norm(add(mul(u, Math.cos(d / R)), dir, Math.sin(d / R)));
  const azDir = (u, az) => { const f = enu(u); return add(mul(f.n, Math.cos(az)), f.e, Math.sin(az)); };

  // ---------- 发射场与轨道平面(倾角约 41.5°,起飞时轨道面正好经过发射场) ----------
  const siteU = ll2v(SITE.lat, SITE.lon), SF = enu(siteU), siteP = mul(siteU, R), landU = ll2v(LAND0.lat, LAND0.lon), LF = enu(landU), landP = mul(landU, R);
  const inc = 41.47 * RAD, OMD = -5.95 * RAD / 86400;
  const OM0 = (() => { const x = Math.asin(Math.tan(SITE.lat * RAD) / Math.tan(inc)); return SITE.lon * RAD - (Math.PI - x); })();   // 刚过最北点
  const Om = t => OM0 + OMD * t;
  const onPlane = (u, t) => rotZ(rotZ([Math.cos(u), Math.sin(u) * Math.cos(inc), Math.sin(u) * Math.sin(inc)], Om(t)), -WE * t);
  const planeN = t => rotZ([Math.sin(Om(t)) * Math.sin(inc), -Math.cos(Om(t)) * Math.sin(inc), Math.cos(inc)], -WE * t);
  const argOf = (v, t) => { const p = rotZ(rotZ(v, WE * t), -Om(t)); return Math.atan2(p[1] * Math.cos(inc) + p[2] * Math.sin(inc), p[0]); };
  function solveAz(u, d, t, a, b) { const f = z => dot(gc(u, azDir(u, z), d), planeN(t)); let fa = f(a); for (let i = 0; i < 50; i++) { const m = (a + b) / 2, fm = f(m); (fm > 0) === (fa > 0) ? (a = m, fa = fm) : b = m; } return (a + b) / 2; }
  const nCirc = h => Math.sqrt(MU / Math.pow(R + 5 + h, 3));

  // ---------- 上升段 ----------
  const vAsc = pchip([[0, 0], [10, 28], [20, 70], [40, 200], [60, 370], [80, 610], [100, 960], [120, 1440], [137, 1880], [159, 2350], [175, 2420], [200, 2640], [260, 3300], [320, 4130], [380, 5050], [440, 6150], [460, 6550], [520, 7050], [583, 7480]].map(p => [p[0], p[1] / 1000]));   // km/s,相对地面
  const gAsc = pchip([[0, 90], [12, 90], [25, 82], [40, 71], [60, 57], [80, 46], [100, 37.5], [120, 31], [137, 26.5], [159, 22], [200, 15], [260, 8.4], [320, 4.4], [380, 2.1], [440, 0.9], [520, 0.35], [583, 0.2]]);
  const hAsc = integrate(t => vAsc(t) * Math.sin(gAsc(t) * RAD), 0, T.sep, 0.5, 0), dAsc = integrate(t => vAsc(t) * Math.cos(gAsc(t) * RAD) * R / (R + hAsc(t)), 0, T.sep, 0.5, 0);
  const azUp = solveAz(siteU, dAsc(T.sep), T.sep, 60 * RAD, 130 * RAD), dirUp = azDir(siteU, azUp);
  const ascPhi = t => t < 10 ? 90 : 90 + (gAsc(t) - 90) * smooth(10, 24, t);
  function ascPos(t, y) { const s = clamp(t, 0, T.sep), u = gc(siteU, dirUp, dAsc(s)), f = norm(add(dirUp, u, -dot(dirUp, u))), g = ascPhi(s) * RAD; return add(mul(u, R + PAD_H + hAsc(s) + y * Math.sin(g)), f, y * Math.cos(g)); }

  // ---------- 返回段(从再入到着陆,相对地面) ----------
  const TE = T.entry, DE = T.land - TE;
  const hEnt = pchip([[0, 100], [60, 90], [120, 80], [180, 71], [240, 61], [300, 48.5], [350, 37], [400, 26], [450, 17], [495, 11.2], [510, 10], [540, 8.5], [570, 7.7], [750, 5.45], [950, 2.95], [1100, 1.22], [1215, 0.112], [1228.6, 0.0022], [DE, 0]]);
  const vEnt = pchip([[0, 7.42], [60, 7.42], [120, 7.33], [180, 6.95], [240, 5.9], [300, 3.9], [350, 2.1], [400, 0.92], [450, 0.33], [495, 0.13], [510, 0.1], [540, 0.02], [570, 0.009], [1220, 0.005], [DE, 0]]);
  const dEntF = integrate(t => vEnt(t) * R / (R + hEnt(t)), 0, DE, 0.5, 0), dEntAll = dEntF(DE);
  const azDn = solveAz(landU, dEntAll, T.entry, 200 * RAD, 340 * RAD), dirDn = azDir(landU, azDn), entGround = t => gc(landU, dirDn, dEntAll - dEntF(t - TE));

  // ---------- 在轨:空间站相位 = 参考,两艘飞船用“超前/落后角”描述 ----------
  const h24 = pchip([[T.sep, hAsc(T.sep) + PAD_H + SZ_Y], [2600, 300], [5200, 325], [8200, 365], [T.prox - 900, 380], [T.prox, HS - 9]]);
  const hRet = pchip([[T.deo0, HS - 30], [T.deo1, 358], [T.deo1 + 400, 322], [T.deo1 + 800, 247], [T.pmsep, 128], [TE, 100]]);
  const uE = argOf(entGround(TE), TE), uIns = argOf(ascPos(T.sep, SZ_Y), T.sep);
  const back = integrate(t => nCirc(hRet(t)), T.deo0, TE, (TE - T.deo0) / 400, 0), uDeo = uE - back(TE);   // 制动点的相位
  let nS = nCirc(HS), lag, uS0;                                     // lag(t):入轨后落后空间站的角度
  const X0 = -50 / (R + HS), LEAD = 5.2 * RAD;                       // 近距离段开始时落后 50 km;制动时已超前约 5°
  for (let k = 0; k < 4; k++) {
    const g = integrate(t => nCirc(h24(t)) - nS, T.sep, T.prox, (T.prox - T.sep) / 600, 0), all = g(T.prox); lag = t => X0 - (all - g(t)); uS0 = uIns - lag(T.sep) - nS * T.sep;
    let e = uDeo - LEAD - (uS0 + nS * T.deo0); e -= Math.round(e / 2 / Math.PI) * 2 * Math.PI; nS += e / (T.deo0 - T.sep);   // 空间站角速度微调(<1%),让返回时刻对得上着陆场
  }
  const uS = t => uS0 + nS * t;
  const D = T.dock, U = T.undock, aS = R + HS;
  // 前向交会:从后下方 50 km 追上,绕到前方 400 m → 200 m → 19 m → 对接(对接环相对对接口的位置,km)
  const x24 = pchip([[T.prox, -50], [D - 2100, -9], [D - 1750, 0], [D - 1400, 0.9], [D - 1150, 0.42], [D - 1000, 0.4], [D - 700, 0.205], [D - 560, 0.2], [D - 300, 0.0195], [D - 210, 0.019], [D - 30, 0.0012], [D, 0]]);
  const y24 = pchip([[T.prox, -9], [D - 2100, -3.4], [D - 1750, -1.7], [D - 1400, -0.5], [D - 1150, -0.02], [D - 1000, 0], [D, 0]]);
  const x23 = pchip([[U, 0], [U + 300, 0], [U + 1200, 0.6], [U + 3600, 14], [T.deo0, 0]].map((p, i) => i === 4 ? [p[0], (() => { let e = uDeo - uS(T.deo0); e -= Math.round(e / 2 / Math.PI) * 2 * Math.PI; return e * aS; })()] : p));
  const y23 = pchip([[U, 0], [U + 15, -0.0004], [U + 60, -0.007], [U + 300, -0.2], [U + 1200, -2], [U + 3600, -14], [U + 9000, -26], [T.deo0, -30]]);

  function station(t) {                                              // 位置 = 节点舱中心;fwd 飞行方向,up 天顶,rt 右侧
    const p = mul(onPlane(uS(t), t), aS), up = norm(p), fwd = norm(cross(planeN(t), up)); return { t, pos: p, up, fwd, rt: cross(fwd, up), alt: HS };
  }
  function orb(u, h, t) { const p = mul(onPlane(u, t), R + h), up = norm(p), fwd = norm(cross(planeN(t), up)); return { pos: p, up, fwd, rt: cross(fwd, up) }; }
  // 飞船坐标:原点在推进舱底部,机头 nose = 轨道舱对接环方向
  const lvlh = (S, x, y, z) => add(add(add(S.pos, S.fwd, x), S.up, y), S.rt, z);
  const phi24 = pchip([[T.sep, 0.2], [T.prox - 60, 0], [D - 1900, 0], [D - 1450, 180], [D, 180]]);
  function p24(t) {
    if (t <= T.sep) return { pos: ascPos(t, SZ_Y), phi: ascPhi(t), hint: dirUp };
    if (t < T.prox) { const o = orb(uS(t) + lag(t), h24(t), t); return { pos: o.pos, phi: phi24(t), o }; }
    const S = station(t); if (t >= D) return { pos: lvlh(S, PORT + SZ_L, 0, 0), phi: 180, o: S };
    const x = x24(t), y = y24(t), a = phi24(t) * RAD, o = orb(uS(t) + x / aS, HS + y, t), k = smooth(D - 1500, D - 1200, t);   // 远处沿轨道弧线,近处用直角坐标
    const near = lvlh(S, PORT + x - SZ_L * Math.cos(a), y - SZ_L * Math.sin(a), 0); return { pos: add(mul(o.pos, 1 - k), near, k), phi: phi24(t), o: k > 0.5 ? S : o };
  }
  const psi23 = pchip([[T.omsep - 500, 0], [T.omsep - 260, 90], [T.omsep + 20, 90], [T.deo0 - 10, 180], [T.end, 180]]);   // 偏航:先转 90° 抛轨道舱,再转 180° 制动
  const phi23 = pchip([[U, 90], [U + 900, 90], [U + 1500, 0], [T.deo1 + 200, 0], [T.pmsep - 200, 62], [T.pmsep + 40, 62], [TE, 14], [TE + 240, 22], [TE + 400, 55], [T.chute, 84], [T.chute + 30, 90], [T.end, 90]]);
  function p23(t) {
    if (t <= U + 1500) { const S = station(t); if (t <= U) return { pos: lvlh(S, 0, -PORT - SZ_L, 0), phi: 90, o: S }; const x = x23(t), y = y23(t), a = phi23(t) * RAD; return { pos: lvlh(S, x - SZ_L * Math.cos(a), -PORT + y - SZ_L * Math.sin(a), 0), phi: phi23(t), o: S }; }
    if (t < T.deo0) { const o = orb(uS(t) + x23(t) / aS, HS + y23(t), t); return { pos: o.pos, phi: phi23(t), psi: psi23(t), o }; }
    if (t < TE) { const o = orb(uDeo + back(t), hRet(t), t); return { pos: o.pos, phi: phi23(t), psi: psi23(t), o }; }
    if (t < T.land) return { pos: mul(entGround(t), R + hEnt(t - TE)), phi: phi23(t), psi: 180, ret: 1 };
    return { pos: landP, ret: 1, phi: 90, psi: 180, tip: smooth(T.land + 0.3, T.land + 3.2, t), hint: mul(dirDn, -1) };   // 直播可见返回舱着陆后倾倒
  }
  function finish(q, posF, t) {
    const e = 0.05, b = posF(t + e).pos, a = posF(t - e).pos, v = mul(add(b, a, -1), 1 / (2 * e)), u = norm(q.pos); let f = q.o ? q.o.fwd : null;
    if (!f) { f = q.hint || v; f = norm(add(f, u, -dot(f, u))); }
    const rt = cross(f, u), c = Math.cos(q.phi * RAD), s = Math.sin(q.phi * RAD); let fw = f; if (q.psi) fw = add(mul(f, Math.cos(q.psi * RAD)), rt, Math.sin(q.psi * RAD));
    let nose = add(mul(fw, c), u, s), belly = add(mul(fw, s), u, -c); if (q.tip) { const g = 82 * RAD * q.tip, n0 = nose; nose = add(mul(n0, Math.cos(g)), fw, Math.sin(g)); belly = add(mul(n0, -Math.sin(g)), fw, Math.cos(g)); }
    if (q.ret) {                                                    // 返回舱单独飞行:舱底在整船坐标 y=3 m 处,把它移到轨迹点上;着陆后绕底边倾倒
      const g = q.tip ? 82 * RAD * q.tip : 0; q.pos = add(add(add(q.pos, nose, -0.003 * smooth(TE, T.chute, t)), fw, 0.00125 * (1 - Math.cos(g))), u, 0.00125 * Math.sin(g));
    }
    const alt = Math.max(0, len(q.pos) - R + (q.ret ? 0.003 * smooth(TE, T.chute, t) : 0)), vi = add(v, cross([0, 0, WE], q.pos), 1), k = smooth(80, 180, alt);   // 仪表速度:大气层内相对地面,轨道上用惯性速度
    return { t, pos: q.pos, vel: v, nose, belly, up: u, fwd: f, alt: q.tip != null ? 0 : alt, speed: len(v) * (1 - k) + len(vi) * k, lat: Math.asin(u[2]) / RAD, lon: Math.atan2(u[1], u[0]) / RAD };
  }
  const sz24 = t => finish(p24(t), p24, t), sz23 = t => finish(p23(t), p23, t);
  const stationState = t => { const s = station(t), u = s.up; s.speed = nS * aS; s.lat = Math.asin(u[2]) / RAD; s.lon = Math.atan2(u[1], u[0]) / RAD; return s; };
  const rocket = t => { const q = p24(Math.min(t, T.sep)), s = finish(q, p24, Math.min(t, T.sep)); s.pos = ascPos(Math.min(t, T.sep), 0); return s; };
  const range = (a, b) => len(add(a.pos, b.pos, -1));
  // 地面点:离某个场地原点东/北若干 km,高 h km
  const ring = (t, a) => mul(onPlane(uS(t) + a, t), aS);              // 此刻空间站轨道圈上的点(供画线)
  const siteAt = (F, u0, e, n, h) => add(add(add(mul(u0, R), F.e, e), F.n, n), F.u, h || 0);

  function sunDir(t) {                                               // 太阳方向(地固系)
    const d = (T0 + t * 1000 - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
    const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD, s = [Math.cos(l), Math.cos(e) * Math.sin(l), Math.sin(e) * Math.sin(l)];
    return rotZ(s, -((280.46061837 + 360.98564736629 * d) % 360) * RAD);
  }
  return { T, T0, R, RAD, SITE, LAND0, SF, LF, siteU, siteP, landU, landP, dirUp, dirDn, PAD_H, SZ_Y, SZ_L, PORT, HS, sz24, sz23, rocket, station: stationState, p24: t => p24(t).pos, p23: t => p23(t).pos, siteAt, ring, range, sunDir, smooth, clamp, pchip, enu,
    V: { dot, cross, add, mul, len, norm }, dbg: { nS, n0: nCirc(HS), lag0: lag(T.sep) / RAD, az: azUp / RAD, azDn: azDn / RAD, hsep: hAsc(T.sep), dEntAll, x23: x23(T.deo0) } };
})();
if (typeof module !== 'undefined') module.exports = MISSION;
