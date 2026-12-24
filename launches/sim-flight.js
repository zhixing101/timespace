/**
 * launches/sim-flight.js — 由一条发射计划算出整段飞行(纯计算,不依赖页面)
 * 输入:发射场经纬度、火箭尺寸与典型时间表(rockets.js)、目标轨道、公布的时间表(若有)。
 * 上升段:速度曲线 + 一个可调的程序转弯参数,解到关机时恰好水平入轨;之后按开普勒轨道滑行;一级按弹道下落,回收型再加返推/着陆。
 * 坐标:地固系 km(x→0°,y→东经 90°,z→北极)。提供(全局):makeFlight(l) → F
 */
function makeFlight(l) {
  const R = 6371, MU = 398600.4, WE = 7.2921159e-5, RAD = Math.PI / 180, r = l.r, s = l.s;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, rotZ = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  const enu = p => { const u = norm(p), e = norm([-u[1], u[0], 0]); return { u, e, n: cross(u, e) }; };
  function pchip(P) {                                                // 单调三次插值
    const x = P.map(p => p[0]), y = P.map(p => p[1]), n = x.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; } m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * h[i] + 3 * h[i - 1]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
    return t => { if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]; let a = 0, b = n - 1; while (b - a > 1) { const k = (a + b) >> 1; x[k] <= t ? a = k : b = k; } const q = (t - x[a]) / h[a], q2 = q * q, q3 = q2 * q; return y[a] * (2 * q3 - 3 * q2 + 1) + h[a] * m[a] * (q3 - 2 * q2 + q) + y[b] * (3 * q2 - 2 * q3) + h[a] * m[b] * (q3 - q2); };
  }
  const table = (a, t0, dt) => t => { const k = clamp((t - t0) / dt, 0, a.length - 1.000001), i = Math.floor(k), q = k - i, y1 = a[i], y2 = a[i + 1], y0 = i ? a[i - 1] : 2 * y1 - y2, y3 = i + 2 < a.length ? a[i + 2] : 2 * y2 - y1; return 0.5 * (2 * y1 + (y2 - y0) * q + (2 * y0 - 5 * y1 + 4 * y2 - y3) * q * q + (3 * y1 - y0 - 3 * y2 + y3) * q * q * q); };

  // ---------- 目标轨道 ----------
  const nm = l.name, sub = l.orbit === 'Sub' || !!r.sub, site = l.site || '';
  let inc = null, alt = 280, apo = 0;
  { const m = /Starlink Group (\d+)/i.exec(nm), g = m && +m[1], O = l.orbit;
    if (O === 'SSO') { inc = 97.5; alt = 480; } else if (O === 'PO') { inc = /OneWeb/.test(nm) ? 87.9 : 82; alt = 420; } else if (['GTO', 'GEO'].includes(O)) { inc = 0; alt = 200; apo = 35786; } else if (O === 'MEO') { inc = 55; alt = 230; apo = 23222; } else if (O === 'HEO') { inc = 62.8; alt = 230; apo = 38000; } else if (O === 'LO') { inc = 0; alt = 200; apo = 370000; } else if (O === 'L2' || O === 'ESC') { inc = 0; alt = 210; apo = 900000; }
    else if (/Starliner|Crew-|Soyuz MS|Progress|Axiom|SpX-|Cygnus|HTV|Dream Chaser|PAM-1|Haven/i.test(nm)) { inc = 51.6; alt = 210; } else if (g) { inc = { 5: 43, 6: 43, 8: 53, 9: 53, 10: 53, 11: 53, 15: 70, 17: 97.6, 30: 43 }[g] || 53; alt = 280; } else if (/Xuntian|Tianzhou|Shenzhou/i.test(nm)) { inc = 41.5; alt = 330; } else if (/IGS/i.test(nm)) { inc = 97.4; alt = 480; } else if (/BlueBird|BlackSky|Lightspeed|Leo \(|Geely|SatNet/i.test(nm)) { inc = 51; alt = 380; } else inc = site === 'vsfb' ? 70 : site === 'mahia' ? 45 : 0; }
  const la0 = l.la, lo0 = l.lo; inc = clamp(inc, Math.abs(la0) + 0.02, 179); const polar = inc > 66, southSSO = ['vsfb', 'cape', 'ksc', 'wallops', 'mahia', 'tane', 'uchi', 'kii', 'taiki', 'jiuquan', 'taiyuan', 'haiyang', 'wenchang', 'xichang', 'shar', 'naro', 'jeju'], southLow = ['vsfb', 'shar', 'xichang', 'jiuquan', 'taiyuan', 'haiyang', 'naro', 'jeju', 'mahia'];
  const desc = (polar ? southSSO : southLow).includes(site);

  // ---------- 时间表 ----------
  const pub = !!(l.T && l.T.meco), T = { start: -30, ignite: r.pr === 's' ? -0.2 : r.tw === 'soyuz' ? -8 : -3, liftoff: 0, ...r.T, ...(l.T || {}) }, single = !!r.sub && !(T.sep > T.meco && r.s.length + (r.f[2] === 'orion' ? 1 : 0) > 1), one = !!r.one;
  if (r.id === 'ss') T.ses = T.sep; if (!T.ses) T.ses = T.sep + 6; if (single) { T.sep = Infinity; T.ses = Infinity; T.seco = T.meco; } if (one) { T.seco = T.sep = T.meco; T.ses = Infinity; }
  if (T.fair && T.fair < T.sep && T.fair > T.meco) T.fair = T.sep + 20;
  const three = !single && !one && r.s.length > 2; if (three) T.sep2 = T.ses + (T.seco - T.ses) * 0.42;
  const two = apo > 0; if (sub) { delete T.ses2; } else { if (two && !T.ses2) { T.ses2 = T.seco + (l.orbit === 'MEO' ? 780 : 1080); } if (two) T.seco2 = Math.max(T.seco2 || 0, T.ses2 + (['LO', 'L2', 'ESC'].includes(l.orbit) ? 190 : l.orbit === 'MEO' ? 110 : 80)); if (!T.dep) T.dep = two ? T.seco2 + 420 : l.crew || l.type === 'sup' ? T.seco + 190 : r.id === 'ss' ? 2087 : T.seco + 640; }

  // ---------- 发射场坐标 ----------
  const ll2v = (a, b) => [Math.cos(a * RAD) * Math.cos(b * RAD), Math.cos(a * RAD) * Math.sin(b * RAD), Math.sin(a * RAD)], siteU = ll2v(la0, lo0), SF = enu(siteU), siteP = mul(siteU, R), fromEN = (e, n) => norm(add(add(siteP, SF.e, e), SF.n, n)), gc = (dir, d) => norm(add(mul(siteU, Math.cos(d / R)), dir, Math.sin(d / R)));
  const L1 = r.s[0][0] / 1000, air = r.air || 0, MOUNT = air ? 0 : (r.tw === 'catch' ? 20 : r.tw === 'sea' ? 11 : r.tw === 'rail' ? 2.5 : clamp(r.len * 0.11, 3, 9)) / 1000;
  const vc = Math.sqrt(MU / (R + alt)) * (1), azI = (() => { let a = Math.asin(clamp(Math.cos(inc * RAD) / Math.cos(la0 * RAD), -1, 1)); return desc ? Math.PI - a : a; })();
  const vin = add(mul(SF.n, Math.cos(azI) * vc), SF.e, Math.sin(azI) * vc), vrel = add(vin, SF.e, -WE * R * Math.cos(la0 * RAD)); let dirUp = norm(vrel);
  if (sub && l.s.sea) { const a = l.s.sea[0] * RAD; dirUp = add(mul(SF.n, Math.cos(a)), SF.e, Math.sin(a)); }

  // ---------- 上升段 ----------
  const a0 = r.a0 || 3.4, tM = T.meco, tE = T.seco, v1 = r.v1, DT = 0.5; let vEnd = sub ? (single ? v1 : Math.max(v1 + 30, r.id === 'haste' ? 5600 : r.id === 'tvd' ? v1 + 40 : v1 + 700)) / 1000 : 7.4, prof;
  const hT = r.hop ? 0 : sub ? (single ? null : r.id === 'haste' ? 105 : r.id === 'neb' ? 130 : (r.sub || [120])[0] * 0.6) : alt, tP = clamp(r.len * 0.13, 4, 12);
  const vAsc = t => { if (t <= 0) return 0; if (one || single) { const V = one ? vEnd * 1000 : v1, a = Math.min(a0, V / tM * 0.6); return (a * Math.min(t, tM) + (V - a * tM) * Math.pow(Math.min(t, tM) / tM, 2.2)) / 1000; } if (t <= tM) return (a0 * t + (v1 - a0 * tM) * Math.pow(t / tM, 2.3)) / 1000; const t2 = Math.min(T.ses, tE - 2); if (t <= t2) return v1 / 1000 - 0.004 * (t - tM); const q = clamp((t - t2) / (tE - t2), 0, 1), va = v1 / 1000 - 0.004 * (t2 - tM); return va + (vEnd - va) * (0.6 * q + 0.4 * Math.pow(q, 2.4)); };
  let kk = 2.6; const gAsc = t => single ? (t < tP ? 90 : 90 - (r.air ? 6 : 3) * smooth(tP, tM, t)) : t <= tP ? 90 : 90 * Math.pow(Math.max(0, 1 - (t - tP) / (tE - tP)), kk);
  const run = () => { const n = Math.round(tE / DT), h = [0], d = [0]; for (let i = 0; i < n; i++) { const t = (i + 0.5) * tE / n, v = vAsc(t), g = gAsc(t) * RAD, dt = tE / n; h.push(h[i] + v * Math.sin(g) * dt); d.push(d[i] + v * Math.cos(g) * dt * R / (R + h[i])); } return { h, d, dt: tE / n }; };
  for (let it = 0; it < 3; it++) {
    if (!single && !r.hop) { let a = 0.3, b = 16; for (let i = 0; i < 40; i++) { kk = (a + b) / 2; run().h.at(-1) > hT ? a = kk : b = kk; } } prof = run();
    if (!sub) { const u = gc(dirUp, prof.d.at(-1)), t = norm(add(mul(dirUp, Math.cos(prof.d.at(-1) / R)), siteU, -Math.sin(prof.d.at(-1) / R))), rr = R + prof.h.at(-1), w = cross([0, 0, WE], mul(u, rr)), v2 = MU / rr, b = dot(t, w); vEnd = -b + Math.sqrt(Math.max(0, b * b - dot(w, w) + v2)); }
  }
  const hA = table(prof.h, 0, prof.dt), dA = table(prof.d, 0, prof.dt);
  const hop = r.hop ? pchip([[0, 0], [4, 0.004], [12, 0.055], [17, 0.1], [21, 0.09], [28, 0.03], [32, 0.004], [34, 0]]) : null, base0 = R + MOUNT + L1 + air;
  const tangent = d => norm(add(mul(dirUp, Math.cos(d / R)), siteU, -Math.sin(d / R)));

  // ---------- 弹道下落(一级、助推器、亚轨道) ----------
  function fall(h0, d0, vz, vh, stop, tMax) { const h = [h0], d = [d0]; let H = h0, D = d0, z = vz, x = vh; const dt = 1; for (let i = 0; i < tMax; i++) { const rr = R + H, vI = x + (WE * R * Math.cos(la0 * RAD) * Math.sin(azI)), g = MU / (rr * rr) - vI * vI / rr; z -= g * dt; H += z * dt; D += x * dt * R / rr; h.push(H); d.push(D); if (H < stop && z < 0) break; } return { h, d, vz: z, vh: x, n: h.length - 1 }; }
  const rec = sub && r.id !== 'neb' ? null : l.land || r.rec, hS = single ? 0 : hA(T.sep), dS = single ? 0 : dA(T.sep), vS = single ? 0 : vAsc(T.sep), gS = single ? 0 : gAsc(T.sep) * RAD;
  let low = null; const HEND = rec === 'catch' ? 0.031 : rec === 'asds' ? 0.0085 : 0.0015;
  if (!single) {                                                    // h/d 为一级底部相对海平面
    const k0 = 62, pubB = rec && T.eb0 && T.land, B = fall(hS + MOUNT, dS, vS * Math.sin(gS), vS * Math.cos(gS), pubB ? -1e9 : k0, pubB ? Math.round(T.eb0 - T.sep) : 2600), tF = T.sep + B.n, hf = B.h.at(-1), down = B.n < 2600, n1t = clamp(hf * 0.11 / Math.max(0.2, -B.vz), 3, 14), N = [[0, 1], [6, 0.89], [22, 0.63], [42, 0.33], [62, 0.18], [82, 0.105], [102, 0.054], [117, 0.026], [127, 0.0088], [134, 0.0022], [139, 0]].map((p, i) => [i ? p[0] + (n1t - 6) * Math.max(0, 1 - (i - 1) / 5) : 0, p[1]]), end = tF + 139, TB = {};
    const hb = table(B.h, T.sep, 1), hd = pchip(N.map(p => [tF + p[0], HEND + (hf - HEND) * p[1]])), db = table(B.d, T.sep, 1); let H = t => t <= tF ? hb(t) : hd(t), D;
    const tail = (v0, t) => v0 * 26 * (1 - Math.exp(-(t - tF) / 26)); D = t => t <= tF ? db(t) : B.d.at(-1) + tail(B.vh, t);
    if (rec === 'rtls' || rec === 'catch') { const b0 = T.sep + 8, b1 = Math.min(T.sep + 48, tF - 30), vh = B.vh, dL = rec === 'catch' ? 0 : -0.45, f = vb => t => { const q = clamp(t, T.sep, tF); let x = dS + vh * Math.min(q - T.sep, 8); if (q > b0) { const m = Math.min(q, b1) - b0, W = b1 - b0; x += vh * m - (vh + vb) * m * m / W / 2; } if (q > b1) x -= vb * (q - b1); return t > tF ? x - tail(vb, t) : x; }; let a = 0, b = 6; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; f(m)(end) > dL ? a = m : b = m; } const g = f((a + b) / 2), err = g(end) - dL; D = t => g(t) - err * smooth(b1, end, t); TB.bb0 = b0; TB.bb1 = b1; }
    if (rec) { if (rec !== 'catch') { TB.eb0 = tF; TB.eb1 = tF + 22; } TB.lb0 = tF + 115; TB.land = end; }
    // 公布了回收时刻时,按公布时刻拉伸时间
    let W = t => t; if (rec && T.land && T.eb0) { const P = [[T.sep, T.sep], [T.eb0, tF], [T.eb1, tF + 22], [T.lb0, tF + 115], [T.land, end]]; W = pchip(P); if (TB.bb0) { TB.bb1 = T.sep + (TB.bb1 - T.sep) * (T.eb0 - T.sep) / (tF - T.sep); } for (const k of ['eb0', 'eb1', 'lb0', 'land']) delete TB[k]; }
    else for (const k of ['eb0', 'eb1', 'lb0', 'land']) delete T[k]; Object.assign(T, TB); T.lowEnd = T.land || end; low = { h: t => H(W(t)), d: t => D(W(t)), down, end };
  }
  let after = null;                                                 // 亚轨道:关机后的弹道
  if (sub && !r.hop) { const h0 = hA(tE), d0 = dA(tE), v = vAsc(tE), g = gAsc(tE) * RAD, stop = r.id === 'tvd' ? 4 : air ? 24 : 40, B = fall(h0, d0, v * Math.sin(g), v * Math.cos(g), stop, 2400), tF = tE + B.n, hf = B.h.at(-1) + air, vz = Math.max(0.15, -B.vz), chute = 420, gd = pchip([[0, hf], [Math.max(8, hf * 0.45 / vz), hf * 0.42], [Math.max(26, hf * 1.4 / vz), hf * 0.14], [chute * 0.55, hf * 0.05], [chute, 0]]), hb = table(B.h, tE, 1), db = table(B.d, tE, 1); after = { h: t => t <= tF ? hb(t) + air : gd(t - tF), d: t => t <= tF ? db(t) : B.d.at(-1) + B.vh * 20 * (1 - Math.exp(-(t - tF) / 20)) }; T.apo = tE + B.h.indexOf(Math.max(...B.h)); T.chute = tF + Math.max(26, hf * 1.4 / vz); T.touch = tF + chute; if (single) T.dep = 0; else delete T.dep; }

  // ---------- 入轨后:开普勒轨道(惯性系在 seco 时刻与地固系重合) ----------
  let orb1 = null, orb2 = null;
  const mkOrb = (p, v, t0) => { const rr = len(p), h = cross(p, v), n = norm(h), e0 = add(mul(cross(v, h), 1 / MU), norm(p), -1), ec = len(e0), a = 1 / (2 / rr - dot(v, v) / MU), P = ec > 1e-4 ? norm(e0) : norm(p), Q = cross(n, P), M = Math.sqrt(MU / (a * a * a)), c0 = dot(p, P) / a + ec, s0 = dot(p, Q) / (a * Math.sqrt(1 - ec * ec)), E0 = Math.atan2(s0, c0), M0 = E0 - ec * Math.sin(E0); return t => { const m = M0 + M * (t - t0); let E = m + ec * Math.sin(m); for (let i = 0; i < 12; i++) E -= (E - ec * Math.sin(E) - m) / (1 - ec * Math.cos(E)); return add(mul(P, a * (Math.cos(E) - ec)), Q, a * Math.sqrt(1 - ec * ec) * Math.sin(E)); }; };
  if (!sub) {
    const d = dA(tE), u = gc(dirUp, d), p = mul(u, base0 + hA(tE)), tg = tangent(d), v = add(mul(tg, vAsc(tE)), cross([0, 0, WE], p), 1), vv = norm(add(v, u, -dot(v, u))); orb1 = mkOrb(p, mul(vv, Math.sqrt(MU / len(p))), tE);
    if (two) { const tb = (T.ses2 + T.seco2) / 2, q = orb1(tb), e = 0.5, w = norm(add(orb1(tb + e), orb1(tb - e), -1)), ra = R + apo, a = (len(q) + ra) / 2; orb2 = mkOrb(q, mul(w, Math.sqrt(MU * (2 / len(q) - 1 / a))), tb); T._b2 = tb; }
  }
  T.end = r.hop ? 60 : sub ? T.touch + 20 : Math.max(T.dep + 300, two ? T.dep + 7200 : T.dep + 5600);

  // 上面级底部的位置
  function shipPos(t) {
    if (r.hop) return mul(siteU, base0 + hop(clamp(t, 0, 34)));
    if (t <= tE) { const q = Math.max(0, t); return mul(gc(dirUp, dA(q)), base0 + hA(q)); }
    if (sub) return mul(gc(dirUp, after.d(t)), Math.max(R + L1 * (single ? 1 : 0) + 0.0005, base0 - air * 1 + after.h(t) - (MOUNT + (single ? 0 : L1)) * smooth(tE, T.touch, t)));
    if (two && t > T.ses2) { const k = smooth(T.ses2, T.seco2, t), a = orb1(t), b = orb2(t), D = add(b, a, -1); return rotZ(t < T.seco2 ? add(a, D, k) : b, -WE * (t - tE)); }
    return rotZ(orb1(t), -WE * (t - tE));
  }
  function state(f, t, phi, fwdHint) {
    const e = 0.05, p = f(t), v = mul(add(f(t + e), f(t - e), -1), 1000 / (2 * e)), q = enu(p), vh = add(v, q.u, -dot(v, q.u)); let fw = fwdHint || (len(vh) > 5 ? vh : dirUp); fw = norm(add(fw, q.u, -dot(fw, q.u))); const c = Math.cos(phi * RAD), n = Math.sin(phi * RAD);
    return { t, pos: p, vel: v, speed: len(v), vs: dot(v, q.u), alt: Math.max(0, len(p) - R), phi, nose: add(mul(fw, c), q.u, n), belly: add(mul(fw, n), q.u, -c), up: q.u, fwd: fw, lat: Math.asin(q.u[2]) / RAD, lon: Math.atan2(q.u[1], q.u[0]) / RAD };
  }
  const flightAng = t => { const e = 0.5, a = shipPos(t - e), b = shipPos(t + e), v = add(b, a, -1), u = norm(a); return Math.asin(clamp(dot(norm(v), u), -1, 1)) / RAD; };
  function phiS(t) { if (r.hop) return 90; if (t <= tE) return gAsc(Math.max(0, t)); if (sub) { const g = flightAng(t); return air ? clamp(g, -20, 88) + (g < -20 ? 25 : 0) : single || r.id === 'tvd' ? 90 - 2 * smooth(tE, tE + 40, t) : clamp(g, -60, 80); } return two && t > T.ses2 ? flightAng(t) : 0; }
  const ship = t => state(shipPos, t, phiS(t), t < tE + 1 ? tangent(dA(clamp(t, 0, tE))) : null);
  // 一级底部
  const lowPos = t => { if (single || t <= T.sep) { const S = ship(t); return add(S.pos, S.nose, -L1); } const q = Math.min(t, T.lowEnd), k = 1 - smooth(T.sep, T.sep + 40, t), g = gS, h = low.h(q), d = low.d(q); return mul(gc(dirUp, d - k * L1 * Math.cos(g) * 1), Math.max(R + (rec ? HEND : -0.2), R + h + L1 - k * L1 * Math.sin(g) - (1 - k) * L1)); };
  const recP = !single && rec ? (() => { const c = [[T.sep, gS / RAD], [T.sep + 3, gS / RAD]]; if (T.bb0) c.push([T.bb0, 150], [T.bb0 + 4, 174], [T.bb1, 174], [T.bb1 + 25, 110]); else c.push([T.sep + 40, 140]); const e = T.eb0 || T.lb0 - 90; if (e - 20 > c.at(-1)[0] + 2) c.push([e - 20, 104]); c.push([T.lb0, 92], [T.land - 4, 90], [T.land + 1, 90]); return pchip(c); })() : null;
  const phiL = t => single || t <= T.sep ? phiS(t) : recP ? recP(t) : gS / RAD - Math.min(200, (t - T.sep) * 1.1);
  const lower = t => state(lowPos, t, phiL(t), single || t <= T.sep ? tangent(dA(clamp(t, 0, tE))) : tangent(low.d(Math.min(t, T.lowEnd))));
  // 捆绑助推器:分离后各自下落
  const bs = T.bsep ? (() => { const h = hA(T.bsep) + MOUNT, d = dA(T.bsep), v = vAsc(T.bsep), g = gAsc(T.bsep) * RAD, B = fall(h, d, v * Math.sin(g), v * Math.cos(g), 1, 600); return { h: table(B.h, T.bsep, 1), d: table(B.d, T.bsep, 1), n: B.n }; })() : null;
  const sidePos = t => t <= T.bsep ? lowPos(t) : (() => { const q = lower(T.bsep), p0 = lowPos(T.bsep), p1 = mul(gc(dirUp, bs.d(T.bsep)), R + bs.h(T.bsep)); return add(mul(gc(dirUp, bs.d(t)), R + bs.h(t)), add(p0, p1, -1), 1); })();

  // ---------- 发动机与推进剂 ----------
  const n1 = r.s[0][1], nU = r.s[1] ? r.s[1][1] : r.id === 'ss' ? 6 : 1, n3 = r.s[2] ? r.s[2][1] : nU, rb = Math.min(3, Math.max(1, Math.round(n1 / 3)));
  const engB = t => t >= T.ignite && t < T.meco ? n1 : T.bb0 && t >= T.bb0 && t < T.bb1 ? (rec === 'catch' ? 13 : rb) : T.eb0 && t >= T.eb0 && t < T.eb1 ? rb : T.land && t >= T.lb0 && t < T.land ? (rec === 'catch' ? (t < T.lb0 + 6 ? 13 : 3) : 1) : 0;
  const engS = t => t >= T.ses && t < T.seco ? (three && t > T.sep2 ? n3 : three && t > T.sep2 - 5 ? 0 : nU) : T.ses2 && t >= T.ses2 && t < T.seco2 ? 1 : 0, engX = t => T.bsep && t >= T.ignite && t < T.bsep ? 1 : 0;
  const fuelB = pchip([[0, 100], [T.meco, rec ? 9 : 1], [(T.lowEnd && isFinite(T.lowEnd) ? T.lowEnd : T.meco + 100), rec ? 1 : 0.9]]), fuelS = single || one ? () => fuelB(0) * 0 : pchip([[T.ses, 100], [T.seco, two ? 32 : 5], ...(T.ses2 ? [[T.ses2, two ? 31.9 : 4.9], [T.seco2, 3]] : [])]);

  const T0 = l.exact ? l.net : (() => { const d = new Date(l.net), mid = ({ D: 0, M: 14, Q: 45, H: 90, F: 180, Y: 180 }[l.prec] || 0) * 864e5; const b = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - mid; return b + ((10.5 - lo0 / 15 + 48) % 24) * 36e5; })();   // 日期未定:取这段时期中间某天、当地上午十点半的光照
  function sunDir(t) { const d = (T0 + t * 1000 - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d, L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD; return rotZ([Math.cos(L), Math.cos(e) * Math.sin(L), Math.sin(e) * Math.sin(L)], -((280.46061837 + 360.98564736629 * d) % 360) * RAD); }
  const ground = p => { const u = norm(p), c = cross(siteU, u); return { km: R * Math.atan2(len(c), dot(siteU, u)), e: dot(u, SF.e), n: dot(u, SF.n) }; };
  // 观众:在大海/飞行方向的反面
  const fd = clamp(r.len / 38, 0.7, 2.6), FANS = (() => { const az = l.s.sea ? (l.s.sea[0] + 180 + 28) * RAD : Math.atan2(dot(dirUp, SF.e), dot(dirUp, SF.n)) + 2.3; return [Math.sin(az) * fd, Math.cos(az) * fd]; })();
  const cheer = t => Math.max(...[[-1, 34], T.land ? [T.land - 1, 22] : null, !single ? [T.sep, 8] : null, [tE, 12], T.dep ? [T.dep, 12] : null].filter(Boolean).map(([a, d]) => smooth(a, a + 2, t) * (1 - smooth(a + d - 8, a + d + 3, t))), 0.2 * smooth(-14, -8, t) * (1 - smooth(0, 1, t)));
  const landP = T.land ? lowPos(T.land) : null;
  return { l, r, T, T0, R, SITE: { lat: la0, lon: lo0 }, SF, siteP, siteU, dirUp, MOUNT, L1, FANS, rec, single, one, three, two, sub, pub, inc, alt, apo, hop: !!r.hop, air, down: low && low.down, cheer, ground, ship, booster: lower, shipPos, boosterPos: lowPos, sidePos, side: t => state(sidePos, t, gAsc(T.bsep) - (t - T.bsep) * 1.6, dirUp), landP, engS, engB, engX, n1, nU, n3, fuelB, fuelS, sunDir, smooth, clamp, pchip, fromEN, enu, V: { dot, cross, add, mul, len, norm }, dbg: { kk, vEnd, azI: azI / RAD } };
}
if (typeof module !== 'undefined') module.exports = { makeFlight };
