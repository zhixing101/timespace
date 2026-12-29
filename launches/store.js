/**
 * launches/store.js — 发射计划的读取与合并(一览页与模拟页共用)
 * 先用 data.js 的内置快照立即显示,再向 Launch Library 2 取最新计划(每 30 分钟最多一次,存 localStorage);取不到就继续用快照。
 * 依赖:data.js, rockets.js。提供(全局):STORE = { list, at, live, load, refresh, get }, TM(时间工具), LNG(语言)
 */
const LNG = (() => {
  const LL = ['zh', 'ja', 'en']; let l = ''; try { l = localStorage.getItem('ts-lang') || ''; } catch (e) {}
  if (!LL.includes(l)) { const n = (navigator.language || 'zh').toLowerCase(); l = LL.find(x => n.startsWith(x)) || 'zh'; }
  return { get: () => l, set: x => { l = x; try { localStorage.setItem('ts-lang', x); } catch (e) {} }, pick: a => a[LL.indexOf(l)], loc: () => ({ zh: 'zh-CN', ja: 'ja-JP', en: 'en-GB' })[l] };
})();

const TM = {
  exact: p => p === 'S' || p === 'I' || p === 'h',
  // 日期未定的任务:取这段时期的最后一刻(UTC)
  end(net, p) {
    const d = new Date(net), y = d.getUTCFullYear(), m = d.getUTCMonth();
    return p === 'D' ? Date.UTC(y, m, d.getUTCDate() + 1) : p === 'M' ? Date.UTC(y, m + 1, 1) : p === 'Q' ? Date.UTC(y, Math.floor(m / 3) * 3 + 3, 1) : p === 'H' ? Date.UTC(y, m < 6 ? 6 : 12, 1) : p === 'F' ? Date.UTC(m > 8 ? y + 1 : y, 9, 1) : Date.UTC(y + 1, 0, 1);
  },
  period(net, p) {
    const d = new Date(net), y = d.getUTCFullYear(), m = d.getUTCMonth(), q = Math.floor(m / 3) + 1, pk = LNG.pick;
    if (p === 'D') return new Intl.DateTimeFormat(LNG.loc(), { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }).format(d);
    if (p === 'M') return new Intl.DateTimeFormat(LNG.loc(), { timeZone: 'UTC', year: 'numeric', month: 'long' }).format(d);
    if (p === 'Q') return pk([`${y} 年第 ${q} 季度`, `${y}年第${q}四半期`, `Q${q} ${y}`]);
    if (p === 'H') return pk([`${y} 年${m < 6 ? '上' : '下'}半年`, `${y}年${m < 6 ? '前' : '後'}半`, `${m < 6 ? 'First' : 'Second'} half of ${y}`]);
    if (p === 'F') return pk([`美国 ${m > 8 ? y + 1 : y} 财年`, `米国${m > 8 ? y + 1 : y}会計年度`, `US fiscal year ${m > 8 ? y + 1 : y}`]);
    return pk([`${y} 年内`, `${y}年内`, `During ${y}`]);
  },
  fmt(ms, tz, sec) { const o = { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }; if (tz) o.timeZone = tz; if (sec) o.second = '2-digit'; return new Intl.DateTimeFormat(LNG.loc(), o).format(ms); },
  hm(ms, tz) { const o = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }; if (tz) o.timeZone = tz; return new Intl.DateTimeFormat(LNG.loc(), o).format(ms); },
  off(ms, tz) { const o = { timeZoneName: 'shortOffset' }; if (tz) o.timeZone = tz; const p = new Intl.DateTimeFormat('en-US', o).formatToParts(ms).find(x => x.type === 'timeZoneName'); return (p ? p.value : '').replace('GMT', 'UTC') || 'UTC'; },
  zone: () => Intl.DateTimeFormat().resolvedOptions().timeZone
};

const STORE = (() => {
  const API = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/', KEY = 'ts-launches-1', TTL = 30 * 60e3, DAY = 864e5;
  const S = { list: [], at: Date.parse(SNAP), live: false, state: 'snap', refresh, load, get: id => S.list.find(l => l.id === id.slice(0, 8)) };

  function finish(l) {                                               // 补上发射场、火箭、说明
    const p = PADS[l.pad]; l.site = p ? p[0] : l.site; const s = SITES[l.site] || l.ds; l.s = s; l.padName = p ? p[1] : l.padName || ''; l.la = p && p[2] != null ? p[2] : l.la != null ? l.la : s.la; l.lo = p && p[3] != null ? p[3] : l.lo != null ? l.lo : s.lo;
    l.r = rocketOf(l.rocket, l.name); if (l.r.id === 'haste') l.orbit = 'Sub'; if (l.orbit === 'LO' && l.type === 'sci') l.type = 'lun'; l.exact = TM.exact(l.prec); l.target = l.exact ? l.net : TM.end(l.net, l.prec); const e = EXTRA[l.id] || {}; l.vids = l.vids && l.vids.length ? l.vids : e.v || []; l.infos = l.infos && l.infos.length ? l.infos : e.i || []; l.T = l.T || e.T; l.land = l.land || e.land;
    l.crew = l.type === 'crew'; return l;
  }
  function snapshot() {
    return RAW.split('\n').map(x => { const [id, rocket, name, net, ws, we, prec, st, pad, orbit, type] = x.split('|'), t = Date.parse(net); return finish({ id, rocket, name, net: t, ws: ws ? Date.parse(ws) : t, we: we ? Date.parse(we) : t, prec, st, pad, orbit, type }); });
  }
  // ---------- 在线数据 → 本页格式 ----------
  const PREC = n => { n = (n || '').toLowerCase(); return n.includes('second') ? 'S' : n.includes('minute') ? 'I' : n.includes('hour') ? 'h' : n.includes('fiscal') ? 'F' : n.includes('half') ? 'H' : n.includes('quarter') ? 'Q' : n.includes('month') ? 'M' : n.includes('day') || n.includes('morning') || n.includes('afternoon') ? 'D' : 'Y'; };
  const TYPE = n => { n = (n || '').toLowerCase(); const m = [['commun', 'com'], ['earth sci', 'eo'], ['government', 'gov'], ['human', 'crew'], ['tourism', 'crew'], ['resupply', 'sup'], ['lunar', 'lun'], ['robotic', 'lun'], ['navig', 'nav'], ['rideshare', 'ride'], ['test fl', 'test'], ['situational', 'ssa'], ['techno', 'tech'], ['mission ext', 'tech'], ['physic', 'sci'], ['planet', 'sci'], ['science', 'sci']].find(q => n.includes(q[0])); return m ? m[1] : 'unk'; };
  const ORB = n => ({ LEO: 'LEO', SSO: 'SSO', PO: 'PO', GTO: 'GTO', 'Direct-GEO': 'GEO', GEO: 'GEO', MEO: 'MEO', Elliptical: 'HEO', HEO: 'HEO', LO: 'LO', TLI: 'LO', L2: 'L2', Sub: 'Sub' })[n] || (/Helio/.test(n || '') ? 'ESC' : '?');
  const near = (la, lo, tab, km) => { let b = null, bd = km; for (const k in tab) { const v = tab[k], a = Array.isArray(v) ? v[2] : v.la, o = Array.isArray(v) ? v[3] : v.lo; if (a == null) continue; const d = Math.hypot(a - la, (o - lo) * Math.cos(la / 57.3)) * 111; if (d < bd) { bd = d; b = k; } } return b; };
  const TKEY = [[/max-?q/i, 'maxq'], [/booster sep/i, 'bsep'], [/^meco/i, 'meco'], [/stage (2|1).*sep|^stage sep/i, 'sep'], [/^ses(-1)?$/i, 'ses'], [/fairing/i, 'fair'], [/entry burn startup/i, 'eb0'], [/entry burn shut/i, 'eb1'], [/stage 1 landing burn/i, 'lb0'], [/stage 1 landing$/i, 'land'], [/^seco(-1)?$/i, 'seco'], [/^ses-2/i, 'ses2'], [/^seco-2/i, 'seco2'], [/deploy|payload sep/i, 'dep']];
  const dur = s => { const m = /^(-)?P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || ''); return m ? (m[1] ? -1 : 1) * ((+m[2] || 0) * 86400 + (+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0)) : null; };
  const url = u => /^https:\/\//.test(u || '') ? u : '';
  function conv(j) {
    const [a, ...b] = String(j.name || '').split(' | '), ms = j.mission || {}, pd = j.pad || {}, lc = pd.location || {}, la = +pd.latitude, lo = +pd.longitude, ps = near(la, lo, PADS, 1.2), si = ps ? PADS[ps][0] : near(la, lo, SITES, 60), un = /unknown/i.test(pd.name || '');
    const cf = (j.rocket || {}).configuration || {}, o = { id: String(j.id).slice(0, 8), uid: j.id, rocket: cf.full_name || a, name: b.join(' | ') || ms.name || a, net: Date.parse(j.net), ws: Date.parse(j.window_start || j.net), we: Date.parse(j.window_end || j.net), prec: PREC((j.net_precision || {}).name), st: (j.status || {}).abbrev || 'TBD', orbit: ORB((ms.orbit || {}).abbrev), type: TYPE(ms.type), pad: ps && !un ? ps : null, site: si, la, lo, padName: un ? '' : pd.name || '', org: (j.launch_service_provider || {}).name, live: !!j.webcast_live };
    if (!si) o.ds = { n: [lc.name || pd.name, lc.name || pd.name, lc.name || pd.name], c: ['', '', ''], cc: '--', tz: lc.timezone_name || 'UTC', la, lo, k: 'steppe' };
    if (j.vid_urls) o.vids = j.vid_urls.filter(v => url(v.url)).sort((x, y) => (y.priority || 0) - (x.priority || 0)).slice(0, 4).map(v => [v.publisher || new URL(v.url).hostname.replace('www.', ''), v.url, /official/i.test((v.type || {}).name || '') && !/unofficial/i.test((v.type || {}).name || '') ? 1 : 0]);
    if (j.info_urls) o.infos = j.info_urls.map(v => url(v.url)).filter(Boolean).slice(0, 3);
    if (j.timeline && j.timeline.length > 5) { const T = {}; j.timeline.forEach(x => { const n = (x.type || {}).abbrev || '', k = TKEY.find(q => q[0].test(n)), v = dur(x.relative_time); if (k && v != null && v > 0 && !T[k[1]]) T[k[1]] = v; }); if (T.meco && T.seco) o.T = T; }
    const ls = ((j.rocket || {}).launcher_stage || [])[0]; if (ls && ls.landing) { const t = ((ls.landing.type || {}).abbrev || ''); o.land = /ASDS/.test(t) ? 'asds' : /RTLS/.test(t) ? 'rtls' : undefined; o.serial = (ls.launcher || {}).serial_number; }
    return o;
  }
  const plain = l => { const { r, s, exact, target, crew, ...o } = l; return o; };
  function tidy(a) { const now = Date.now(); return a.filter(l => l.target > now - DAY && !(l.exact && /Success|Failure/i.test(l.st) && l.net < now - 6 * 36e5)).sort((x, y) => (x.exact ? x.net : x.target) - (y.exact ? y.net : y.target) || x.name.localeCompare(y.name, 'en', { numeric: true })); }
  function load() {
    S.list = tidy(snapshot());
    try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && c.at > S.at && c.list.length > 20) { S.list = tidy(c.list.map(finish)); S.at = c.at; S.live = true; S.state = 'live'; } } catch (e) {}
    return S.list;
  }
  async function getJ(u) { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
  async function refresh(force) {
    if (!force && S.live && Date.now() - S.at < TTL) return false;
    const q = 'net__lte=' + new Date(Date.now() + 372 * DAY).toISOString().slice(0, 10) + 'T00:00:00Z', out = new Map(); S.state = 'loading';
    try {
      let n = 1; for (let o = 0; o < n && o < 500; o += 100) { const j = await getJ(`${API}?mode=normal&limit=100&offset=${o}&${q}`); n = j.count; j.results.forEach(x => { const c = conv(x); if (isFinite(c.net)) out.set(c.id, c); }); }
      try { const j = await getJ(`${API}?mode=detailed&limit=12&${q}`); j.results.forEach(x => { const c = conv(x); if (isFinite(c.net)) out.set(c.id, c); }); } catch (e) {}   // 近期任务的直播链接与时间表
      if (out.size < 20) throw new Error('too few'); const a = [...out.values()]; S.at = Date.now(); S.live = true; S.state = 'live'; try { localStorage.setItem(KEY, JSON.stringify({ at: S.at, list: a.map(plain) })); } catch (e) {} S.list = tidy(a.map(finish)); return true;
    } catch (e) { S.state = S.live ? 'live' : 'fail'; return false; }
  }
  S.conv = conv; return S;
})();
const noteOf = l => { const n = NOTES.find(q => q[0].test(l.name)); if (n) return LNG.pick(n[1]); const t = TYPES[l.type] || TYPES.unk, o = ORBITS[l.orbit] || ORBITS['?']; return LNG.pick([`${t[0]}任务,目标:${o[0]}。`, `${t[1]}の任務。目標:${o[1]}。`, `${t[2]} mission. Destination: ${o[2]}.`]); };
