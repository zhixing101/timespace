/**
 * launches/app.js — 一览页:下一次发射、筛选、按月分组的卡片、每秒更新的倒计时
 * 依赖:data.js, rockets.js, store.js, art.js
 */
(() => {
  const $ = id => document.getElementById(id), pk = LNG.pick, el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const U = {
    back: ['← 时空漫游', '← 時空めぐり', '← Space-Time Tour'], title: ['全球火箭发射一览', '世界のロケット打ち上げ予定', 'Rocket launches worldwide'],
    next: ['下一次发射', '次の打ち上げ', 'Next launch'], sec: ['秒', '秒', 's'], left: ['距预计发射还剩', '打ち上げ予定まで', 'Until planned liftoff'], leftP: ['日期未定,距计划时段结束还剩', '日付未定。予定期間の終わりまで', 'No date yet. Until the planned period ends'], past: ['已过预计时刻,等待最新消息', '予定時刻を過ぎました。続報待ち', 'Past the planned time, awaiting an update'], since: ['秒前', '秒前', 's ago'],
    all: ['全部', 'すべて', 'All'], open: ['窗口开启中', 'ウィンドウ中', 'Window open'], fixed: ['已定时间', '時刻決定', 'Time set'], tbd: ['日期未定', '日付未定', 'Date open'],
    go: ['已确认', '確定', 'Confirmed'], tbc: ['待确认', '調整中', 'To be confirmed'], tb: ['日期未定', '日付未定', 'Date open'], hold: ['推迟中', '延期', 'On hold'], fly: ['飞行中', '飛行中', 'In flight'], ok: ['发射成功', '成功', 'Success'], bad: ['发射失败', '失敗', 'Failure'],
    lt: ['发射场时间', '現地時間', 'Launch-site time'], my: ['你的本地时间', 'あなたの時刻', 'Your local time'], win: ['发射窗口', 'ウィンドウ', 'Window'], per: ['计划时段', '予定時期', 'Planned for'], at: ['地点', '場所', 'Site'], orb: ['目标', '行き先', 'Destination'], instant: ['瞬时窗口(只有这一刻)', '瞬間ウィンドウ', 'Instantaneous'], nopad: ['发射台未公布', '発射台未公表', 'pad not announced'], mins: ['分钟', '分', 'min'], hrs: ['小时', '時間', 'h'],
    live: ['直播', 'ライブ', 'Webcast'], un: ['非官方', '非公式', 'unofficial'], chan: ['官方直播频道', '公式ライブ', 'Official channel'], nsf: ['第三方直播 NASASpaceflight', '第三者中継 NASASpaceflight', 'Third-party stream: NASASpaceflight'], cctv: ['央视新闻直播(未必转播)', 'CCTVニュース(中継は未定)', 'CCTV News live (may not carry it)'], soon: ['专属链接未公布', '専用リンクは未公表', 'dedicated link not out yet'], sim: ['模拟发射', '打ち上げを再現', 'Simulate launch'], src: ['数据来源', 'データ元', 'Source'], page: ['任务页面', '公式ページ', 'Mission page'], site: ['公司网站', '公式サイト', 'Company site'],
    q: ['搜索任务、火箭、公司', '任務・ロケットを検索', 'Search mission or rocket'], anyC: ['所有国家/地区', 'すべての国・地域', 'All countries'], anyT: ['所有类型', 'すべての種類', 'All types'], none: ['没有符合条件的发射。', '条件に合う打ち上げはありません。', 'No launches match these filters.'], reset: ['清除筛选', '条件をクリア', 'Clear filters'], yr: ['年内,日期未定', '年内、日付未定', ', date open'], again: ['重新获取', '再取得', 'Try again'],
    foot: ['发射时间经常变动,以官方公告为准。“日期未定”的任务只有大致时段,倒计时指到该时段结束。火箭插图按公开尺寸绘制,为示意图;“捷龙”“长征”等未公布载荷的任务,时间由航行警告推算。', '打ち上げ時刻はよく変わります。正式な発表をご確認ください。「日付未定」はおおよその時期だけが決まっており、カウントダウンはその期間の終わりまでです。イラストは公表寸法をもとにした略図です。ペイロード未公表の中国の打ち上げは、航行警報から時刻を推定しています。', 'Launch times change often; check official announcements. "Date open" missions only have a rough period, and their countdown runs to the end of it. Drawings are schematic, based on published dimensions. Times for undisclosed Chinese payloads are inferred from navigation warnings.']
  };
  const CC = { US: ['美国', 'アメリカ', 'United States'], CN: ['中国', '中国', 'China'], EU: ['欧洲', 'ヨーロッパ', 'Europe'], JP: ['日本', '日本', 'Japan'], IN: ['印度', 'インド', 'India'], RU: ['俄罗斯', 'ロシア', 'Russia'], NZ: ['新西兰', 'ニュージーランド', 'New Zealand'], KR: ['韩国', '韓国', 'South Korea'], AU: ['澳大利亚', 'オーストラリア', 'Australia'], BR: ['巴西', 'ブラジル', 'Brazil'], OM: ['阿曼', 'オマーン', 'Oman'] };
  const ui = k => pk(U[k]), F = { w: 'all', q: '', cc: '', ty: '' }, num = n => Math.floor(n).toLocaleString('en-US');
  const isOpen = (l, now) => l.exact && !/Success|Failure/i.test(l.st) && now >= Math.min(l.ws, l.net) && now <= Math.max(l.we, l.net + 6e4);
  const status = (l, now) => /Success/i.test(l.st) ? ['ok', 'go'] : /Fail/i.test(l.st) ? ['bad', ''] : /Flight/i.test(l.st) ? ['fly', 'win'] : isOpen(l, now) ? ['open', 'win'] : /Hold/i.test(l.st) ? ['hold', ''] : l.st === 'Go' ? ['go', 'go'] : l.st === 'TBC' ? ['tbc', ''] : ['tb', ''];

  // ---------- 倒计时 ----------
  const ticks = new Set();                                          // 当前在屏幕上的倒计时
  function counter(l) { const w = el('div', 'cd'), a = el('div', 'lead'), b = el('div', 'secs'), n = document.createTextNode(''), u = el('small'), d = el('div', 'dhms'); b.append(n, u); w.append(a, b, d); w._t = { l, a, n, u, d }; return w; }
  function tick(w, now) {
    const { l, a, n, u, d } = w._t, s = Math.ceil((l.target - now) / 1000), set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    if (s > 0) { set(a, ui(l.exact ? 'left' : 'leftP')); n.nodeValue = num(s); set(u, ui('sec')); const D = Math.floor(s / 86400), p = v => String(v).padStart(2, '0'); set(d, pk([`${D} 天 `, `${D}日 `, `${D} d `]) + `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`); }
    else { set(a, ui('past')); n.nodeValue = num(-s); set(u, ui('since')); set(d, ''); }
  }
  // ---------- 内容块 ----------
  function facts(l) {
    const d = el('dl'), row = (k, v, i) => { const q = el('dd'); q.append(v); if (i) q.append(' ', el('i', '', i)); d.append(el('dt', '', ui(k)), q); }, tz = l.s.tz;
    if (l.exact) {
      const sec = l.prec === 'S', ap = l.prec === 'h' ? '≈ ' : ''; row('lt', ap + TM.fmt(l.net, tz, sec), TM.off(l.net, tz)); row('my', ap + TM.fmt(l.net, 0, sec), TM.off(l.net) + ' ' + TM.zone());
      const m = Math.round((l.we - l.ws) / 6e4); row('win', m < 1 ? ui('instant') : `${TM.hm(l.ws, tz)}–${TM.hm(l.we, tz)}`, m < 1 ? '' : (m < 120 ? m + ' ' + ui('mins') : +(m / 60).toFixed(1) + ' ' + ui('hrs')) + pk([',发射场时间', '、現地時間', ', site time']));
    } else row('per', TM.period(l.net, l.prec));
    row('at', [pk(l.s.n), pk(l.s.c)].filter(Boolean).join(LNG.get() === 'en' ? ', ' : ' · '), l.padName || ui('nopad')); row('orb', pk(ORBITS[l.orbit] || ORBITS['?'])); return d;
  }
  function links(l) {
    const b = el('div', 'acts'), add = (t, h, c) => { const a = el('a', c, t); a.href = h; if (!c) { a.target = '_blank'; a.rel = 'noopener'; } b.append(a); return a; }, o = ORGS[l.r.o], w = WATCH[o[3]];
    add('▶ ' + ui('sim'), 'sim.html?id=' + l.id, 'sim'); l.vids.forEach(v => add(`📺 ${ui('live')} ${v[0]}${v[2] ? '' : `(${ui('un')})`}`, v[1]));
    if (!l.vids.length) { if (w) add('📺 ' + ui(o[3] === 'CASC' ? 'cctv' : 'chan'), w[0]); else add('📺 ' + ui('nsf'), 'https://www.youtube.com/@NASASpaceflight'); b.append(el('span', 'mut', ui('soon'))); }
    if (l.infos.length) l.infos.slice(0, 1).forEach(u => add(ui('page'), u)); else if (ORG_SITE[l.r.o]) add(ui('site'), ORG_SITE[l.r.o]); else if (w && w[1] !== w[0]) add(ui('site'), w[1]);
    add(ui('src') + ' LL2', 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?mode=list&search=' + encodeURIComponent(l.name.replace(/[?(].*$/, '').trim())); return b;
  }
  const art = l => { const a = el('a', 'art'); a.href = 'sim.html?id=' + l.id; a.title = ui('sim'); a.setAttribute('aria-label', ui('sim') + ' · ' + l.name); a._l = l; return a; };
  const paint = a => { if (!a.firstChild) a.innerHTML = drawRocket(a._l.r, a._l.s.k, a._l.id, { label: a._l.rocket }); };
  const stTag = (l, now) => { const s = status(l, now); return el('span', 'st ' + s[1], ui(s[0])); };
  const rk = l => { const r = pk(l.r.n), t = TYPES[l.type] || TYPES.unk; return `${r}${r === l.rocket || LNG.get() === 'en' ? '' : ' ' + l.rocket} · ${l.r.o === 'unk' && l.org ? l.org : pk(ORGS[l.r.o])} · ${t[3]} ${pk(t)}`; };
  function card(l, now) { const c = el('article', 'lc' + (isOpen(l, now) ? ' open' : '')), h = el('div'), m = el('div', 'full'); h.append(stTag(l, now), el('h4', '', l.name === 'Unknown Payload' ? pk(['载荷未公布', 'ペイロード未公表', 'Payload not announced']) : l.name), el('div', 'rk', rk(l)), counter(l)); m.append(facts(l), el('p', 'note', noteOf(l)), links(l)); if (innerWidth > 640) { h.append(...m.childNodes); c.append(art(l), h); } else c.append(art(l), h, m); return c; }
  function hero(now) {
    const l = STORE.list.find(x => x.exact && x.net > now - 9e5 && !/Success|Failure/i.test(x.st)) || STORE.list[0], H = $('hero'); if (!l) { H.hidden = true; return; } H.hidden = false; H.innerHTML = ''; H.className = isOpen(l, now) ? 'open' : ''; H._id = l.id;
    const a = art(l), t = el('div'), b = el('div', 'big2'), hd = el('div', 'lead'); hd.append(ui('next') + ' ', stTag(l, now)); t.append(hd, el('h2', '', l.name === 'Unknown Payload' ? `${pk(l.r.n)} · ${pk(['载荷未公布', 'ペイロード未公表', 'payload not announced'])}` : l.name), el('div', 'rk', rk(l))); b.append(counter(l), facts(l), el('p', 'note', noteOf(l)), links(l)); if (innerWidth > 640) { t.append(b); H.append(a, t); } else H.append(a, t, b); paint(a); 
  }
  // ---------- 列表 ----------
  const io = new IntersectionObserver(es => es.forEach(e => { const w = e.target.querySelector('.cd'), a = e.target.querySelector('.art'); if (e.isIntersecting) { paint(a); tick(w, Date.now()); ticks.add(w); } else ticks.delete(w); }), { rootMargin: '300px' });
  const hay = l => [l.name, l.rocket, ...l.r.n, ...ORGS[l.r.o], l.org || '', ...l.s.n, ...l.s.c].join(' ').toLowerCase();
  const WF = { all: () => true, open: isOpen, fixed: l => l.exact, tbd: l => !l.exact };
  function list() {
    const now = Date.now(), B = $('list'); io.disconnect(); ticks.clear(); B.innerHTML = ''; const q = F.q.trim().toLowerCase().split(/\s+/).filter(Boolean), base = STORE.list.filter(l => (!F.cc || l.s.cc === F.cc) && (!F.ty || l.type === F.ty) && q.every(w => hay(l).includes(w)));
    const W = $('when'); W.innerHTML = ''; for (const k in WF) { const b = el('button', F.w === k ? 'on' : '', ui(k)); b.append(el('b', '', base.filter(l => WF[k](l, now)).length)); b.setAttribute('aria-pressed', F.w === k); b.onclick = () => { F.w = k; list(); }; W.append(b); }
    const L = base.filter(l => WF[F.w](l, now)), G = new Map(); L.forEach(l => { const d = new Date(l.exact ? l.net : l.target - 1), y = d.getFullYear(), yr = l.prec === 'Y', k = yr ? 'Y' + l.net : y + '-' + d.getMonth(); if (!G.has(k)) G.set(k, { t: yr ? new Date(l.net).getUTCFullYear() + ui('yr') : new Intl.DateTimeFormat(LNG.loc(), { year: 'numeric', month: 'long' }).format(d), yr, a: [] }); G.get(k).a.push(l); });
    [...G.values()].sort((a, b) => a.yr - b.yr).forEach(g => {
      const fold = g.yr && !q.length && !F.cc && !F.ty, s = el(fold ? 'details' : 'section', 'grp'), h = el(fold ? 'summary' : 'h3', '', g.t); h.append(el('span', 'n', pk([`${g.a.length} 次`, `${g.a.length}件`, `${g.a.length}`]))); const c = el('div', 'cards'); s.append(h, c); const fill = () => { if (c.firstChild) return; g.a.forEach(l => { const x = card(l, now); c.append(x); tick(x.querySelector('.cd'), now); io.observe(x); }); }; if (fold) s.ontoggle = fill; else fill(); B.append(s);
    });
    if (!L.length) { const e = el('div', 'empty', ui('none') + ' '), b = el('button', '', ui('reset')); b.onclick = () => { F.w = 'all'; F.q = F.cc = F.ty = ''; build(); }; e.append(b); B.append(e); }
  }
  function stat() {
    const s = $('stat'), n = STORE.list.length, t = TM.fmt(STORE.at); s.textContent = STORE.state === 'loading' ? pk(['正在获取最新计划…', '最新の予定を取得中…', 'Fetching the latest schedule…']) : STORE.live ? pk([`共 ${n} 次发射。计划更新于 ${t},来自 Launch Library 2。`, `全${n}件。${t} に更新(Launch Library 2)。`, `${n} launches. Schedule updated ${t} from Launch Library 2.`]) : pk([`共 ${n} 次发射。显示的是 ${t} 保存的计划${STORE.state === 'fail' ? ',暂时连不上在线数据' : ''}。`, `全${n}件。${t} 時点の予定を表示中${STORE.state === 'fail' ? '(オンラインの最新データに接続できません)' : ''}。`, `${n} launches. Showing the schedule saved ${t}${STORE.state === 'fail' ? '; live data is unreachable right now' : ''}.`]);
    if (STORE.state === 'fail') { const b = el('button', '', ui('again')); b.onclick = () => update(true); s.append(b); }
  }
  function build() {
    document.documentElement.lang = LNG.loc(); document.title = ui('title') + ' · ' + pk(['时空漫游', '時空めぐり', 'Space-Time Tour']); document.querySelectorAll('[data-i]').forEach(e => { e.textContent = ui(e.dataset.i); }); document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === LNG.get()));
    $('q').placeholder = ui('q'); $('q').setAttribute('aria-label', ui('q')); $('q').value = F.q; const opt = (s, a, v) => { s.innerHTML = ''; a.forEach(([k, t]) => { const o = el('option', '', t); o.value = k; s.append(o); }); s.value = v; }, cs = [...new Set(STORE.list.map(l => l.s.cc))].filter(c => CC[c]).sort((a, b) => STORE.list.filter(l => l.s.cc === b).length - STORE.list.filter(l => l.s.cc === a).length), ts = [...new Set(STORE.list.map(l => l.type))];
    opt($('cc'), [['', ui('anyC')], ...cs.map(c => [c, pk(CC[c])])], F.cc); opt($('ty'), [['', ui('anyT')], ...ts.map(t => [t, TYPES[t][3] + ' ' + pk(TYPES[t])])], F.ty); $('cc').setAttribute('aria-label', ui('anyC')); $('ty').setAttribute('aria-label', ui('anyT'));
    const s = $('src'); s.textContent = ui('src') + pk([':', ':', ': ']); SOURCES.forEach(([n, u], i) => { const a = el('a', '', n); a.href = u; a.target = '_blank'; a.rel = 'noopener'; s.append(i ? ' · ' : '', a); }); hero(Date.now()); list(); stat(); beat();
  }
  async function update(force) { const p = STORE.refresh(force); stat(); if (await p) build(); else stat(); }
  // 页面一直开着或切回来时,超过 30 分钟自动再取一次
  let tried = Date.now(); const again = () => { if (document.hidden || Date.now() - tried < 10 * 60e3 || Date.now() - STORE.at < 30 * 60e3) return; tried = Date.now(); update(); }; setInterval(again, 60e3); document.addEventListener('visibilitychange', again);
  let key = '';
  function beat() {                                                 // 每秒:更新数字;窗口开启/关闭或换到下一次发射时重画
    const now = Date.now(), hc = $('hero').querySelector('.cd'); if (hc) tick(hc, now); ticks.forEach(w => tick(w, now));
    const k = STORE.list.filter(l => l.exact).map(l => +isOpen(l, now) + '' + +(l.net < now - 9e5)).join(''); if (key && k !== key) { key = k; hero(now); list(); } key = k;
  }
  document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { LNG.set(b.dataset.l); build(); }); let tq = 0; $('q').oninput = e => { F.q = e.target.value; clearTimeout(tq); tq = setTimeout(list, 160); }; $('cc').onchange = e => { F.cc = e.target.value; list(); }; $('ty').onchange = e => { F.ty = e.target.value; list(); };
  { let w = innerWidth > 640; addEventListener('resize', () => { const n = innerWidth > 640; if (n !== w) { w = n; build(); } }); }
  STORE.load(); build(); update(false); (function loop() { beat(); setTimeout(loop, 1000 - Date.now() % 1000 + 5); })(); setInterval(() => { if (!document.hidden) update(false); }, 10 * 60e3);
})();
