/**
 * city/js/history.js — 历史地图的查询:某一年某块地方属于谁、国名和 ISO 代码、城市当时的名字
 * 依赖:../geo-units.js(GEOU)、../history-data.js(HIST)、../history-cities.js(HISTC)
 * 提供(全局 Hist):
 *   Hist.owners(年)            → { sig, by: Map(政权 → [小地区]) }   sig 变了才需要重画地图
 *   Hist.owner(小地区, 年)     → 政权 { n:[中,日,英], css, iso, note, a, b } 或 null
 *   Hist.line(小地区)          → [{ a, b, p }]  这块地方历代的主人(p = null:资料不足)
 *   Hist.city(英文名, 年, 现代名) → { n, alive, p, rule }   Hist.cityLine(英文名, 现代名) → [{ y, n, p }]
 *   Hist.unitAt(经, 纬)  Hist.iso(政权, 年)  Hist.rule(政权, 年)  Hist.today(小地区)
 *   Hist.unit[小地区]  Hist.arcs   画图用的 Path2D(坐标 = 经纬度 × GEOU.Q)、范围、中心、面积
 *   Hist.places(小地区列表)     → { at: [[经, 纬]…], km }  国名写在哪里
 */
const Hist = (function () {
  const Q = GEOU.Q, UN = Object.keys(GEOU.U), OPEN = 9999, ISO0 = 1974;
  /* ---------- 解析:政权表 ---------- */
  const P = [], segs = {};     // segs[小地区] = [[起, 止, 政权序号, 优先级]]
  const hue = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${(h * 137) % 360},${34 + h % 18}%,${66 + (h >> 5) % 11}%)`; };
  const css = c => HIST.COL[c] || hue(c);
  function expand(list) {
    const o = []; list.trim().split(/\s+/).forEach(u => {
      if (u[0] === '$') o.push(...expand(HIST.GROUP[u.slice(1)])); else if (u.endsWith('.*')) { const k = u.slice(0, -1); UN.forEach(x => { if (x.startsWith(k)) o.push(x); }); } else o.push(u);
    }); return o;
  }
  const add = (u, a, b, p) => (segs[u] = segs[u] || []).push([a, b, p, segs[u].length]);
  const same = {}, table = (txt, base) => txt.split('\n').forEach(l => {
    if (!l.trim()) return; const f = l.split('|'), old = same[f[0] + f[4]], id = old ? old.id : P.length, p = old || { id, n: [f[0], f[1], f[2]], css: base ? hue(f[0]).replace(/,\d+%,\d+%/, ',16%,76%') : css(f[3]), col: f[3], iso: f[4], note: f[6] || '', base: !!base, a: OPEN, b: -OPEN }; if (!old) { P.push(p); same[f[0] + f[4]] = p; }
    f[5].split(';').forEach(s => { const m = /^(-?[\d.]+)~(-?[\d.]*):(.+)$/.exec(s.trim()), a = +m[1], b = m[2] ? +m[2] : OPEN; p.a = Math.min(p.a, a); p.b = Math.max(p.b, b); expand(m[3]).forEach(u => add(u, a, b, id)); });
  });
  table(HIST.BASE, true);
  HIST.MODERN.split(/\s+/).forEach(s => {
    const m = /^(\w\w):(-?[\d.]+)(?:=(\w\w))?$/.exec(s); if (!m) return; const iso = m[1], id = P.length;
    P.push({ id, n: HIST.NAMEFIX[iso] || GEOU.N[iso] || [iso, iso, iso], css: css(m[3] || iso), col: m[3] || iso, iso: iso.toUpperCase(), note: '', modern: true, dep: m[3] || '', a: +m[2], b: OPEN });
    UN.forEach(u => { if (u === iso || u.startsWith(iso + '.')) add(u, +m[2], OPEN, id); });
  });
  table(HIST.POLITY);
  /** 后写的盖住先写的 → 每块地方一条不重叠的时间线 */
  function resolve(list) {
    const ys = [...new Set(list.flatMap(s => [s[0], s[1]]))].sort((a, b) => a - b), o = [];
    for (let i = 0; i < ys.length - 1; i++) {
      const y = ys[i]; let best = null; list.forEach(s => { if (s[0] <= y && s[1] > y && (!best || s[3] > best[3])) best = s; });
      const p = best ? best[2] : -1, last = o[o.length - 1]; if (last && last.p === p) last.b = ys[i + 1]; else o.push({ a: y, b: ys[i + 1], p });
    }
    return o;
  }
  const lines = {}; UN.forEach(u => { lines[u] = resolve(segs[u] || []); });
  const find = (L, y) => { for (let i = L.length - 1; i >= 0; i--) if (y >= L[i].a) return y < L[i].b ? L[i].p : -1; return -1; };
  const owner = (u, y) => { const L = lines[u]; if (!L) return null; const p = find(L, y); return p < 0 ? null : P[p]; };
  function owners(y) {
    const by = new Map(); let sig = ''; UN.forEach(u => { const p = find(lines[u], y); sig += p + ','; if (p >= 0) { const k = P[p]; if (by.has(k)) by.get(k).push(u); else by.set(k, [u]); } });
    return { sig, by };
  }
  const iso = (p, y) => p && p.iso && y >= ISO0 ? p.iso : '';
  /** 地图上写的短名字:到今天还在的国家用通常的叫法 */
  const label = p => p.b === OPEN && HIST.NAMEFIX[p.iso.toLowerCase()] || p.n;
  const NOWY = new Date().getUTCFullYear() + 0.99, today = u => owner(u, NOWY);

  /* ---------- 年号、王朝 ---------- */
  const names = s => { const m = /^(!?)(-?[\d.]+)(?: (.+))?$/.exec(s); return { y: +m[2], dead: !!m[1], n: m[3] ? m[3].split('|') : null }; };
  const RULE = HISTC.RULE.trim().split('\n').map(l => { const f = l.split(';'); return { k: f[0].split('/'), L: f.slice(1).map(names) }; });
  P.forEach(p => { p.R = RULE.filter(r => r.k.some(k => k.length === 1 ? p.n[0] === k : p.n[0].startsWith(k)))[0] || null; });
  function rule(p, y) { if (!p || !p.R) return null; let r = null; p.R.L.forEach(e => { if (y >= e.y) r = e.n; }); return r; }

  /* ---------- 城市 ---------- */
  const CT = {}, key = en => en.replace(/ /g, '_');
  HISTC.CITYN.trim().split('\n').forEach(l => { const f = l.split(';'); CT[f[0]] = { L: f.slice(1).map(names) }; });
  const OLD = HISTC.OLD.trim().split('\n').map(l => { const f = l.split(';'), n = f[0].split('|'), q = f[1].split(','); CT[n[2]] = { L: f.slice(2).map(names) }; return { n, lat: +q[0], lon: +q[1] }; });
  const cityUnit = en => GEOU.C[en];
  function polLine(en) {   // 城市的归属:跟着所在的小地区,'@城市名' 的条目优先(例如大同属于辽的时候,山西其他地方属于北宋)
    const c = CT[en] || (CT[en] = { L: [] }); if (c.pl) return c.pl; const u = cityUnit(en), own = segs['@' + key(en)] || [];
    return (c.pl = own.length ? resolve([...(segs[u] || []), ...own.map(s => [s[0], s[1], s[2], s[3] + 1e6])]) : lines[u] || []);
  }
  function cityName(en, y, now) { const L = (CT[en] || {}).L; if (!L || !L.length) return { n: now, alive: y >= 1800 }; let e = null; L.forEach(x => { if (y >= x.y) e = x; }); return e ? { n: e.n || now, alive: !e.dead } : { n: L[0].n || now, alive: false }; }
  function city(en, y, now) { const c = cityName(en, y, now), i = find(polLine(en), y), p = i < 0 ? null : P[i]; c.p = p; c.rule = rule(p, y); return c; }
  /** 城市的大事记:名字或归属每变一次记一行 */
  function cityLine(en, now) {
    const L = (CT[en] || {}).L || [], y0 = L.length ? L[0].y : 1800, dead = L.find(x => x.dead), ys = [...new Set([y0, ...L.map(x => x.y), ...polLine(en).map(s => s.a)])].filter(y => y >= y0 && y < NOWY && (!dead || y < dead.y)).sort((a, b) => a - b), o = [];
    ys.forEach(y => { const c = city(en, y + 1e-6, now), l = o[o.length - 1]; if (!l || l.p !== c.p || l.n[0] !== c.n[0]) o.push({ y, n: c.n, p: c.p }); }); return o;
  }

  /* ---------- 画图用的形状 ---------- */
  const ARC = GEOU.A.map(e => { const p = new Int32Array(e.length); let x = 0, y = 0, b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < e.length; i += 2) { x += e[i]; y += e[i + 1]; p[i] = x; p[i + 1] = y; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return { p, b, u: [] }; });
  const unit = {};
  UN.forEach(u => {
    const d = GEOU.U[u], path = new Path2D(), b = [1e9, 1e9, -1e9, -1e9];
    d[3].forEach(poly => poly.forEach(ring => {
      let first = true;
      ring.forEach(i => { const a = ARC[i < 0 ? ~i : i], p = a.p, n = p.length / 2; if (!a.u.includes(u)) a.u.push(u); for (let k = 0; k < n; k++) { const j = (i < 0 ? n - 1 - k : k) * 2; if (first) { path.moveTo(p[j], p[j + 1]); first = false; } else if (k) path.lineTo(p[j], p[j + 1]); } b[0] = Math.min(b[0], a.b[0]); b[1] = Math.min(b[1], a.b[1]); b[2] = Math.max(b[2], a.b[2]); b[3] = Math.max(b[3], a.b[3]); });
      path.closePath();
    }));
    unit[u] = { path, b, c: [d[0], d[1]], km: d[2] };
  });
  // 边界线的 Path2D(沿 180° 经线和南极底边的人造边不画)
  ARC.forEach(a => {
    a.path = new Path2D(); const p = a.p, S = 179.97 * Q, B = -89.5 * Q; a.path.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) { const seam = (Math.abs(p[i]) > S && Math.abs(p[i - 2]) > S) || (p[i + 1] < B && p[i - 1] < B); if (seam) a.path.moveTo(p[i], p[i + 1]); else a.path.lineTo(p[i], p[i + 1]); }
  });
  let tc = null;
  function unitAt(lon, lat) {
    tc = tc || document.createElement('canvas').getContext('2d'); const x = lon * Q, y = lat * Q;
    for (const u of UN) { const b = unit[u].b; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && tc.isPointInPath(unit[u].path, x, y)) return u; } return null;
  }
  /** 国名写在哪里:领土的重心;重心在国外(或海里)就用离重心最近的那块。返回几个备选位置 */
  function places(us) {
    const big = us.slice().sort((a, b) => unit[b].km - unit[a].km), B = unit[big[0]].c, near = u => { const c = unit[u].c; return Math.hypot((c[0] - B[0]) * Math.cos(B[1] * Math.PI / 180), c[1] - B[1]) < 45; };
    const set = big.filter(near); let x = 0, y = 0, s = 0; set.forEach(u => { const k = unit[u].km + 0.001, c = unit[u].c; x += c[0] * k; y += c[1] * k; s += k; }); x /= s; y /= s;
    const inn = set.length > 1 && set.some(u => tc && unitAt(x, y) === u), o = inn ? [[x, y]] : [];
    set.slice().sort((a, b) => Math.hypot(unit[a].c[0] - x, unit[a].c[1] - y) - Math.hypot(unit[b].c[0] - x, unit[b].c[1] - y)).slice(0, inn ? 2 : 3).forEach(u => o.push(unit[u].c)); set.slice(0, 3).forEach(u => o.push(unit[u].c));
    return { at: o, km: us.reduce((s, u) => s + unit[u].km, 0) };
  }
  tc = document.createElement('canvas').getContext('2d');
  return { P, Q, units: UN, unit, arcs: ARC, owner, owners, line: u => lines[u].map(s => ({ a: s.a, b: s.b, p: s.p < 0 ? null : P[s.p] })), iso, rule, label, city, cityLine, OLD, unitAt, today, places, cityUnit, ISO0, segs };
})();
