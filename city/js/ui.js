/**
 * city/js/ui.js — 城市漫游界面:顶部城市栏、3D 地球、时间轴、设置抽屉、城市里的 HUD 和知识问答
 * 依赖:geo.js、js/history.js(Hist:历史国名、地名)、data.js、data-world.js、quiz.js、js/globe.js(Globe)、js/engine.js(City)、../race/js/music.js、../lib/ts3d.js
 * 网址参数:?city=london 直接降落;&year=1888.5 设定年份;&veh=drone;&view=god
 */
(function () {
  const $ = id => document.getElementById(id);
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const LI = () => ({ zh: 0, ja: 1, en: 2 }[TS3D.LANG] ?? 0);
  const q = new URLSearchParams(location.search);
  let veh = q.get('veh') || get('city-veh', 'walk'), view = q.get('view') || get('city-view2', 'follow'), mode = get('city-mode', 'auto'), bank = get('city-bank2', 'none'), music = get('city-music', 'seasons'), vol = +get('city-vol', 50);
  if (!VEHICLES.some(v => v.id === veh)) veh = 'walk'; if (!['follow', 'first', 'god'].includes(view)) view = 'follow'; if (bank !== 'none' && !QUIZ.BANKS.some(b => b.id === bank)) bank = 'none';
  let cur = null;          // 当前所在的城市(进入 3D 后)
  let curVeh = null;       // 城市里实际在用的交通工具(年代不对时会自动换)
  /** 那个年代还没有发明的交通工具 → 换成当时最快的 */
  function effVeh(y) {
    const V = VEHICLES.find(v => v.id === veh); if (y >= (V.from ?? -1e9)) return veh;
    return ['car', 'moto', 'bike', 'horse', 'ox', 'walk'].find(id => y >= (VEHICLES.find(v => v.id === id).from ?? -1e9));
  }
  const LEFT_DRIVE = ['United Kingdom', 'Ireland', 'Japan', 'India', 'Australia', 'New Zealand', 'South Africa', 'Indonesia', 'Thailand', 'Malaysia', 'Singapore', 'Pakistan', 'Bangladesh', 'Sri Lanka', 'Nepal', 'Kenya', 'Tanzania', 'Uganda', 'Zimbabwe', 'Zambia', 'Mozambique', 'Botswana', 'Namibia', 'Malawi', 'Hong Kong', 'Macao', 'Jamaica', 'Trinidad and Tobago', 'Guyana', 'Suriname', 'Cyprus', 'Malta', 'Brunei', 'Bhutan', 'Mauritius', 'Bahamas', 'Barbados', 'Fiji', 'Papua New Guinea', 'eSwatini', 'Lesotho', 'Timor-Leste'];
  const tr3 = (a, sep) => TS3D.LANG === 'all' ? `${a[0]}<span class="ja">${sep || ' · '}${a[1]}</span><span class="en">${sep || ' · '}${a[2]}</span>` : a[LI()];

  /* ================= 时间轴 ================= */
  const now = new Date(), NOW = now.getUTCFullYear() + (Math.floor((now - Date.UTC(now.getUTCFullYear(), 0, 1)) / 864e5) + 0.5) / 365;
  const Y0 = -3199, Y1 = NOW;
  // 滑块位置(0–1000)↔ 年份:越靠近现代越细
  const SEG = [[0, Y0], [200, 0], [450, 1500], [700, 1900], [1000, Y1]];
  function s2y(s) { for (let i = 1; i < SEG.length; i++) if (s <= SEG[i][0]) { const a = SEG[i - 1], b = SEG[i]; return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); } return Y1; }
  function y2s(y) { for (let i = 1; i < SEG.length; i++) if (y <= SEG[i][1]) { const a = SEG[i - 1], b = SEG[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 1000; }
  function y2date(Y) { const y = Math.floor(Y), doy = Math.min(364, Math.floor((Y - y) * 365)); const d = new Date(Date.UTC(2001, 0, 1 + doy)); return [y, d.getUTCMonth() + 1, d.getUTCDate()]; }
  function date2y(y, m, d) { const doy = Math.round((Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 864e5); return y + (doy + 0.5) / 365; }
  const yname = y => y <= 0 ? `公元前 ${1 - y} 年` : `${y} 年`;
  let Y = +(q.get('year') || get('city-year', NOW));
  if (!(Y >= Y0 && Y <= Y1 + 0.01)) Y = NOW;
  const PRESETS = [
    ['📅 今天', NOW], ['📜 约公元前 3200 年 · 苏美尔人发明楔形文字,有确凿文字记载的历史开始', -3199.5, null],
    ['🐉 公元前 221 年 · 秦统一中国', -220.5, 'chengdu'], ['🗿 494 年 · 云冈石窟主要洞窟完成', 494.5, 'datong'],
    ['🏯 794 年 · 平安京(京都)建都', 794.9, 'kyoto'], ['⛪ 1250 年 · 巴黎圣母院建造中', 1250.5, 'paris'],
    ['🐎 1279 年 · 元朝灭南宋,蒙古各汗国横跨欧亚', 1279.5, null], ['⛵ 1520 年 · 明、奥斯曼、印加、阿兹特克同时存在', 1520.5, null],
    ['🔥 1666 年 · 伦敦大火之后', 1667.5, 'london'], ['🎖 1812 年 · 拿破仑帝国最大的时候', 1812.3, null], ['🗽 1885 年 · 自由女神像正在组装', 1885.6, 'newyork'],
    ['🗼 1888 年 · 埃菲尔铁塔建造中', 1888.4, 'paris'], ['🌐 1914 年 · 第一次世界大战前的帝国与殖民地', 1914.4, null], ['☭ 1923 年 · 苏联刚成立,奥斯曼帝国已解体', 1923.5, null], ['🏙 1930 年 · 纽约摩天楼竞赛', 1930.8, 'newyork'],
    ['⚔ 1942 年 · 第二次世界大战', 1942.6, null], ['🌍 1960 年 · 非洲独立年', 1960.95, null], ['🗼 1958 年 · 东京塔落成', 1958.95, 'tokyo'], ['🧱 1991 年 12 月 24 日 · 苏联解体前夕', date2y(1991, 12, 23), null], ['🆕 1992 年 · 苏联解体成 15 个国家', 1992.05, null], ['🏢 2001 年 9 月 10 日 · 世贸双子塔还在', date2y(2001, 9, 10), 'newyork'],
    ['🔥 2020 年 · 巴黎圣母院火灾后修复中', 2020.5, 'paris'], ['📡 2010 年 · 东京晴空塔建造中', 2010.5, 'tokyo']
  ];
  PRESETS.forEach((p, i) => { const o = document.createElement('option'); o.value = i; o.textContent = p[0]; $('preset').append(o); });
  $('preset').insertAdjacentHTML('afterbegin', '<option value="">⏩ 跳到年代…</option>'); $('preset').value = '';
  $('preset').onchange = () => { const p = PRESETS[+$('preset').value]; $('preset').value = ''; if (!p) return; setYear(p[1]); if (p[2]) { const c = CITIES.find(c => c.id === p[2]); if (cur && cur.id === c.id) return; if (cur) leaveCity(true); Globe.flyTo(c.ll0[0], c.ll0[1], 60); showCity(c); } };
  function setYear(y, from) {
    Y = Math.max(Y0, Math.min(Y1, y)); put('city-year', Y.toFixed(4));
    const [yy, mm, dd] = y2date(Y);
    $('tlab').textContent = yname(yy) + (Y > 1500 ? ` ${mm} 月 ${dd} 日` : '');
    if (from !== 'range') $('trange').value = y2s(Y).toFixed(1);
    if (from !== 'date') { $('ty').value = yy; $('tm').value = mm; $('td').value = dd; }
    City.setYear(Y); Globe.setYear(Y); eraTick();
    if (cur && City.running) { const e = effVeh(Y); if (e !== curVeh) { const V = VEHICLES.find(v => v.id === veh), E = VEHICLES.find(v => v.id === e); if (e !== veh) toast(`🕰 ${yname(Math.floor(Y))}还没有${V.n[0]}(约 ${V.from} 年才出现),自动换成当时的${E.icon}${E.n[0]}`, 4500); curVeh = e; City.swapVehicle(e); setX(E.x); $('vehsel').value = e; } }
    if (cur && !cur.generic) {
      const f = cur.founded ?? -3000, before = Y < f;
      if (before !== setYear.before) { setYear.before = before; if (before) toast(`${yname(Math.floor(Y))}:${cur.n[0]}还没有建城(约${yname(f)}建城),只能看到一片空地`, 4500); }
    }
  }
  /* ================= 历史:城市当时的名字、朝代,地方换过的主人 ================= */
  const yshort = y => y <= -3190 ? '远古' : y <= 0 ? '前 ' + (1 - Math.floor(y)) : '' + Math.floor(y);
  const P3 = p => p ? tr3(p.n) : '<i>资料不足</i>';
  /** 某座城市此刻的名字、归属(c = CITIES 里的城市或普通城市) */
  const eraOf = c => Hist.city(c.en || c.n[2], Y, c.n);
  const eraName = (c, h) => h.n[LI()] + (h.n[0] !== c.n[0] ? ` <small>(今${c.n[LI()]})</small>` : '');
  const eraPol = h => h.p ? h.p.n[LI()] + (h.rule ? ' · ' + h.rule[LI()] : '') + (Hist.iso(h.p, Y) ? ` <b class="iso">${h.p.iso}</b>` : '') : '';
  /** 大事记:一行一个年代,点一下时间轴就跳过去 */
  function rows(L, now) { let on = -1; L.forEach((r, i) => { if (Y >= r.y) on = i; }); return `<ol class="hist">${L.map((r, i) => `<li data-y="${r.y}"${i === on ? ' class="on"' : ''}><b>${yshort(r.y)}</b><span>${r.n ? r.n[LI()] + ' · ' : ''}<em>${r.p ? r.p.n[LI()] : '资料不足'}</em></span></li>`).join('')}</ol>`; }
  function wire(host, again) { host.querySelectorAll('.hist li').forEach(e => e.onclick = () => { setYear(Math.max(Y0, +e.dataset.y + 0.05)); again(); }); const o = host.querySelector('.hist li.on'); if (o) o.parentNode.scrollTop = o.offsetTop - o.parentNode.offsetTop - 40; }
  let eraKey = '', openCard = null, cardT = 0;
  /** 换年份时:城市栏改名、卡片刷新;在城市里名字或朝代变了就提示 */
  function eraTick() {
    document.querySelectorAll('#chips button').forEach(b => { const c = CITIES.find(c => c.id === b.dataset.id), h = eraOf(c), t = Globe.flagOf(c, h.p, Y) + ' ' + (h.alive ? h.n : c.n)[LI()]; if (b.textContent !== t) b.textContent = t; });
    if (openCard && !$('pick').hidden && !cardT) cardT = setTimeout(() => { cardT = 0; if (openCard && !$('pick').hidden) openCard(); }, 150);
    if (!cur) { eraKey = ''; return; }
    const h = eraOf(cur), k = h.n[0] + '|' + (h.p ? h.p.id : '') + '|' + h.alive;
    if (eraKey && k !== eraKey && h.alive) toast(`🕰 ${yname(Math.floor(Y))}:${h.n[LI()]}${h.n[0] !== cur.n[0] ? '(今' + cur.n[LI()] + ')' : ''}${h.p ? ' · ' + h.p.n[LI()] : ''}${h.rule ? ' · ' + h.rule[LI()] : ''}`, 4000);
    eraKey = k; if ($('era') && !$('era').hidden) eraPanel(true);
  }
  /** 城市里的「城名与朝代」面板 */
  function eraPanel(keep) {
    if (!cur) return; const e = $('era'); if (!keep && !e.hidden) { e.hidden = true; return; } const h = eraOf(cur), top = keep && e.querySelector('.hist') ? e.querySelector('.hist').scrollTop : -1;
    e.innerHTML = `<button class="x">✕</button><h3>📜 ${h.alive ? tr3(h.n) : tr3(cur.n)}</h3><p>${h.alive ? '' : '这时候还没有建城 · '}${yname(Math.floor(Y))} · ${P3(h.p)}${h.rule ? ' · ' + tr3(h.rule) : ''}</p>${h.p && h.p.note ? `<p class="s">${h.p.note}</p>` : ''}${rows(Hist.cityLine(cur.n[2], cur.n))}<p class="s">点一行,时间轴就跳到那一年。</p>`;
    e.hidden = false; e.querySelector('.x').onclick = () => { e.hidden = true; }; wire(e, () => {}); if (top >= 0 && !e.matches(':hover')) return; if (top >= 0) e.querySelector('.hist').scrollTop = top;
  }
  $('erabtn').onclick = () => eraPanel();

  $('trange').oninput = () => setYear(s2y(+$('trange').value), 'range');
  ['ty', 'tm', 'td'].forEach(k => $(k).onchange = () => { const y = +$('ty').value || 2000, m = Math.max(1, Math.min(12, +$('tm').value || 1)), d = Math.max(1, Math.min(31, +$('td').value || 1)); setYear(date2y(y, m, d), 'date'); });
  $('tnow').onclick = () => setYear(NOW);
  let playT = 0;
  $('tplay').onclick = () => {
    if (playT) { clearInterval(playT); playT = 0; $('tplay').textContent = '▶'; return; }
    $('tplay').textContent = '⏸'; playT = setInterval(() => { const n = Y + (+$('tspeed').value) * 0.1; if (n >= Y1) { setYear(Y1); $('tplay').click(); } else setYear(n); }, 100);
  };

  /* ================= 设置 ================= */
  const card = (host, id, html, on) => { const b = document.createElement('div'); b.className = 'opt'; b.dataset.id = id; b.innerHTML = html; b.onclick = on; $(host).append(b); };
  const MAIN = ['walk', 'bike', 'car', 'drone'];
  VEHICLES.slice().sort((a, b) => (MAIN.includes(b.id) - MAIN.includes(a.id))).forEach(v => card('vehicles', v.id, `<b>${v.icon} ${v.n[0]} <small>${v.n[1]} · ${v.n[2]}</small></b><small>约 ${v.kmh} km/h · ${v.desc}</small>`, () => setVeh(v.id)));
  VEHICLES.forEach(v => { const o = document.createElement('option'); o.value = v.id; o.textContent = v.icon + ' ' + v.n[0]; $('vehsel').append(o); });
  $('vehsel').onchange = () => setVeh($('vehsel').value);
  function setVeh(id) {
    veh = id; put('city-veh', id); mark();
    if (City.running) { const e = effVeh(Y), V = VEHICLES.find(v => v.id === id); if (e !== id) toast(`🕰 ${yname(Math.floor(Y))}还没有${V.n[0]}(约 ${V.from} 年才出现),先用${VEHICLES.find(v => v.id === e).n[0]}`, 4000); curVeh = e; City.swapVehicle(e); setX(VEHICLES.find(v => v.id === e).x); $('vehsel').value = e; }
  }
  const VIEWS = [['follow', '🎥 跟拍视角', '镜头跟在身后,拖动可以绕着转'], ['first', '👀 第一视角', '自己的眼睛 / 驾驶座 / 无人机摄像头'], ['god', '🛰 上帝视角', '高空俯瞰整座城市;一直缩小就回到地球']];
  VIEWS.forEach(v => card('views', v[0], `<b>${v[1]}</b><small>${v[2]}</small>`, () => setView(v[0])));
  function setView(v) { view = v; put('city-view2', v); mark(); if (City.running) City.setView(v); }
  [['auto', '🧭 自动巡游', '沿道路依次去每个景点'], ['free', '🕹 自由驾驶', '方向键自己开']].forEach(v => card('modes', v[0], `<b>${v[1]}</b><small>${v[2]}</small>`, () => { mode = v[0]; put('city-mode', v[0]); mark(); if (City.running) { City.setMode(mode); markMode(); } }));
  card('banks', 'none', '<b>🚫 不做问答</b>(只看介绍,自动继续)', () => { bank = 'none'; put('city-bank2', 'none'); mark(); });
  QUIZ.BANKS.forEach(b => card('banks', b.id, `<b>${b.n}</b>`, () => { bank = b.id; put('city-bank2', b.id); mark(); }));
  [['all', '中 / 日 / EN'], ['zh', '中文'], ['ja', '日本語'], ['en', 'English']].forEach(l => card('langs', l[0], `<b>${l[1]}</b>`, () => { TS3D.setLang(l[0]); mark(); Globe.relabel(); eraTick(); if (City.world) City.relabel(); }));
  function mark() {
    [['vehicles', veh], ['views', view], ['modes', mode], ['banks', bank], ['langs', TS3D.LANG]].forEach(p => document.querySelectorAll('#' + p[0] + ' .opt').forEach(e => e.classList.toggle('on', e.dataset.id === p[1])));
    $('vbtn').textContent = VIEWS.find(v => v[0] === view)[1].split(' ')[0] + ' ' + VIEWS.find(v => v[0] === view)[1].split(' ')[1].replace('视角', '');
    $('vehsel').value = veh;
  }
  $('setbtn').onclick = () => { $('settings').hidden = !$('settings').hidden; };
  $('setclose').onclick = () => { $('settings').hidden = true; };
  // 声音总开关:每次进来默认静音(音乐、音效、自动报站名都不响);点 🔇 或自己选音乐才打开。卡片上的 🔊 按钮不受影响
  let sound = false; const sfx0 = Music.sfx; Music.sfx = (...a) => { if (sound) sfx0(...a); };
  function setSound(v) { sound = v; $('sndbtn').textContent = v ? '🔊 声音开' : '🔇 声音关'; $('sndbtn').classList.toggle('on', v); if (!v) { Music.stop(); try { speechSynthesis.cancel(); } catch (e) {} } else if (cur) Music.play(music); }
  $('sndbtn').onclick = () => setSound(!sound);
  // 音乐
  if (!Music.LIST.some(m => m.id === music)) music = 'seasons';
  Music.LIST.forEach(m => card('music', m.id, `<b>${m.name}</b><small>${m.desc}</small>`, () => { music = m.id; put('city-music', m.id); markMusic(); if (cur) setSound(true); }));
  function markMusic() { document.querySelectorAll('#music .opt').forEach(e => e.classList.toggle('on', e.dataset.id === music)); $('mbtn').textContent = '🎵 ' + Music.LIST.find(m => m.id === music).short; }
  $('vol').value = vol; Music.setVolume(vol / 100); $('vol').oninput = () => { vol = +$('vol').value; Music.setVolume(vol / 100); put('city-vol', vol); };
  $('mtest').onclick = () => { if ($('mtest').dataset.on) { Music.stop(); delete $('mtest').dataset.on; $('mtest').textContent = '▶ 试听'; } else { Music.play(music); $('mtest').dataset.on = 1; $('mtest').textContent = '■ 停止'; } };
  $('mbtn').onclick = () => { if (!sound) { setSound(true); return; } const i = Music.LIST.findIndex(m => m.id === music); music = Music.LIST[(i + 1) % Music.LIST.length].id; put('city-music', music); markMusic(); Music.play(music); };
  markMusic(); setSound(false);

  /* ================= 顶部城市栏 + 地球 ================= */
  CITIES.forEach(c => { const b = document.createElement('button'); b.dataset.id = c.id; b.onclick = () => { if (cur && cur.id === c.id) return; if (cur) leaveCity(true); Globe.flyTo(c.ll0[0], c.ll0[1], 60); showCity(c); }; $('chips').append(b); });
  const markChip = id => document.querySelectorAll('#chips button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  Globe.init($('gl')); City.init($('cv'), $('mini'));
  Globe.on.hud = s => { const p = s.unit && Hist.owner(s.unit, Y), i = p && Hist.iso(p, Y); $('ghud').textContent = (p ? `🏳 ${p.n[LI()]}${i ? ' ' + i : ''} · ` : '') + `📍 ${Math.abs(s.lat).toFixed(1)}°${s.lat >= 0 ? 'N' : 'S'} ${Math.abs(s.lon).toFixed(1)}°${s.lon >= 0 ? 'E' : 'W'} · 高度 ${s.alt >= 100 ? Math.round(s.alt).toLocaleString() : s.alt.toFixed(1)} km`; };
  Globe.on.pick = p => { if (p.city) showCity(p.city); else if (p.place) showPlace(p.place); else if (p.unit) showLand(p.unit); else { $('pick').hidden = true; openCard = null; } };
  // 拖时间轴时:版图上新出现和消失的国家
  let newsT = 0; const NEWS = { born: new Map(), gone: new Map() };
  Globe.on.change = d => {
    d.born.reverse().forEach(p => { NEWS.gone.delete(p); NEWS.born.set(p, 1); }); d.gone.reverse().forEach(p => { if (!NEWS.born.delete(p)) NEWS.gone.set(p, 1); }); if (!NEWS.born.size && !NEWS.gone.size) return;
    const show = (m, k) => { const a = [...m.keys()], t = a.slice(-k).reverse().map(p => Hist.label(p)[LI()]).join('、'); return t + (a.length > k ? ` 等 ${a.length} 个` : ''); }, e = $('gnews');
    e.innerHTML = `<b>${yname(Math.floor(Y))}</b>${NEWS.born.size ? `<div>🆕 ${show(NEWS.born, 5)}</div>` : ''}${NEWS.gone.size ? `<div class="old">✖ ${show(NEWS.gone, 5)}</div>` : ''}`; e.hidden = false; $('ghint').hidden = true;
    clearTimeout(newsT); newsT = setTimeout(() => { e.hidden = true; NEWS.born.clear(); NEWS.gone.clear(); if (!cur) $('ghint').hidden = false; }, 5000);
  };
  /** 点到某块地方:当时属于谁、今天属于谁、历代的主人 */
  function showLand(u) {
    openCard = () => showLand(u); markChip(''); const p = Hist.owner(u, Y), t = Hist.today(u), ry = p && Hist.rule(p, Y), iso = p && Hist.iso(p, Y), a = typeof GEOA !== 'undefined' && GEOA.find(a => a[3] && a[3] === u.toUpperCase().replace('.', '-')), L = Hist.line(u).filter(s => s.a < NOW).map(s => ({ y: s.a, p: s.p }));
    $('pick').hidden = false;
    $('pick').innerHTML = `<button class="x" id="px">✕</button><h3>${p ? tr3(Hist.label(p)) : '还没有定居者,或资料不足'} ${iso ? `<b class="iso">${iso}</b>` : ''}</h3>
      <p>🕰 ${yname(Math.floor(Y))}${ry ? ' · ' + tr3(ry) : ''}${p && !p.base && !p.modern ? ` · 存在于 ${yshort(p.a)}–${p.b > 9000 ? '今' : yshort(p.b)}` : ''}</p>${p && p.note ? `<p class="s">${p.note}</p>` : ''}
      <p>📍 今天:${a ? tr3(a) + ' · ' : ''}${t ? tr3(Hist.label(t)) : ''} ${t && t.iso ? `<b class="iso">${t.iso}</b>` : ''}</p>
      <p class="s">这块地方历代属于谁(点一行跳到那一年):</p>${rows(L)}`;
    $('px').onclick = () => { $('pick').hidden = true; openCard = null; }; wire($('pick'), () => showLand(u));
  }
  /** 城市卡片里共用的一段:当时的名字、朝代和大事记 */
  const eraCard = c => { const h = eraOf(c), L = Hist.cityLine(c.en || c.n[2], c.n); return `<p>🕰 ${yname(Math.floor(Y))}:${h.alive ? `<b>${tr3(h.n)}</b> · ` : '这里还没有这座城市 · '}${P3(h.p)}${h.rule ? ' · ' + tr3(h.rule) : ''} ${Hist.iso(h.p, Y) ? `<b class="iso">${h.p.iso}</b>` : ''}</p>${rows(L)}`; };
  Globe.on.enter = p => { if (p.city) enterCity(p.city); else enterPlace(p.place); };
  $('gin').onclick = () => Globe.zoom(0.5); $('gout').onclick = () => Globe.zoom(2);

  function showCity(c) {
    markChip(c.id); openCard = () => showCity(c);
    const L = c.landmarks, alive = L.filter(l => { const e = l.y ? (Array.isArray(l.y[0]) ? l.y : [l.y]) : null; if (!e) return true; let ok = false; e.forEach(x => { if (Y >= x[0]) ok = Y < x[1] || x[2] == null || Y < x[2]; }); return ok; });
    $('pick').hidden = false;
    $('pick').innerHTML = `<button class="x" id="px">✕</button><h3>${c.flag} ${c.n[0]} <span class="ja">${c.n[1]}</span> <span class="en">${c.n[2]}</span></h3>
      ${eraCard(c)}<p>${c.desc}</p><p>🏛 收录景点 ${L.length} 个 · 在 ${yname(Math.floor(Y))} 能看到 <b>${alive.length}</b> 个${c.founded != null && c.founded > -3000 ? ` · 约${yname(c.founded)}建城` : ''}</p>
      <p style="font-size:12px;color:#cfe3ff">${L.map(l => (alive.includes(l) ? '' : '<s>') + l.n[LI()] + (alive.includes(l) ? '' : '</s>')).join(' · ')}</p>
      <div class="acts"><button class="go" id="pgo">🛬 降落进入 3D 城市</button><button id="pfly">✈ 飞到上空</button></div>`;
    $('px').onclick = () => { $('pick').hidden = true; openCard = null; }; wire($('pick'), () => showCity(c));
    $('pgo').onclick = () => enterCity(c);
    $('pfly').onclick = () => Globe.flyTo(c.ll0[0], c.ll0[1], 60);
  }
  function showPlace(p) {
    $('pick').hidden = false; markChip(''); openCard = () => showPlace(p); const t = Hist.today(Hist.cityUnit(p.en));
    $('pick').innerHTML = `<button class="x" id="px">✕</button><h3>${p.cap ? '★ ' : ''}${p.n[0]} <span class="ja">${p.n[1]}</span> <span class="en">${p.n[2]}</span></h3>
      ${eraCard(p)}
      <p>📍 今天:${t ? tr3(Hist.label(t)) : tr3(p.country)} ${t && t.iso ? `<b class="iso">${t.iso}</b>` : ''}${p.cap ? ' · 首都' : ''}</p>
      ${p.old ? '' : `<p>👥 现在城市及周边人口约 ${p.pop >= 1 ? p.pop.toFixed(1) + ' 百万' : Math.round(p.pop * 100) + ' 万'}</p>`}
      <p style="font-size:12px;color:#cfe3ff">这座城市还没有收录景点数据,降落后看到的是按人口规模生成的示意街区,可以自由驾驶 / 飞行。</p>
      <div class="acts"><button class="go" id="pgo">🛬 降落(示意街区)</button><button id="pfly">✈ 飞到上空</button></div>`;
    $('px').onclick = () => { $('pick').hidden = true; openCard = null; }; wire($('pick'), () => showPlace(p));
    $('pgo').onclick = () => enterPlace(p);
    $('pfly').onclick = () => Globe.flyTo(p.lat, p.lon, 60);
  }

  /* ================= 进入 / 离开城市 ================= */
  function enterCity(c) { go(c, () => City.load(c.id)); }
  function enterPlace(p) { go({ id: 'gen', n: p.n, flag: p.cap ? '★' : '📍', ll0: [p.lat, p.lon], generic: true, landmarks: [] }, () => City.loadGeneric({ n: p.n, ll: [p.lat, p.lon], pop: p.pop, drive: p.country && LEFT_DRIVE.includes(p.country[2]) ? 'left' : 'right' })); }
  function go(c, loader) {
    cur = c; eraKey = ''; openCard = null; markChip(c.id); $('pick').hidden = true; $('ghint').hidden = true; $('gnews').hidden = true; $('era').hidden = true;
    Globe.hide(); $('gl').style.visibility = 'hidden'; $('game').hidden = false; $('end').hidden = true; $('qa').hidden = true;
    if (sound) Music.play(music); toast('🛬 正在降落,生成城市… ⏳');
    setTimeout(() => {
      City.setYear(Y); loader();
      curVeh = effVeh(Y); const V = VEHICLES.find(v => v.id === curVeh);
      City.start(curVeh, { view, mode: c.generic ? 'free' : mode, timeX: V.x }); setYear.before = undefined; setYear(Y);
      fillGoto(); setX(V.x); markMode(); mark(); $('vehsel').value = curVeh;
      if (curVeh !== veh) toast(`🕰 ${yname(Math.floor(Y))}还没有${VEHICLES.find(v => v.id === veh).n[0]},先用当时的${V.icon}${V.n[0]}`, 4500);
      const w = City.world;
      toast(c.generic ? `${c.n[LI()]}:示意街区 · ${w.buildings} 栋楼 · 方向键自由驾驶` : `${c.n[LI()]}:${yname(Math.floor(Y))}能看到 ${w.shown}/${w.L.length} 个景点 · ${w.buildings} 栋楼`, 4000);
    }, 40);
  }
  function leaveCity(silent) {
    if (!cur) return; const c = cur; cur = null;
    City.stop(); try { speechSynthesis.cancel(); } catch (e) {}
    $('game').hidden = true; $('gl').style.visibility = ''; $('ghint').hidden = false;
    Globe.leave(c.ll0[0], c.ll0[1]); Globe.show(); markChip('');
    if (!silent) Music.stop();
  }
  City.on.zoomOut = () => leaveCity();
  $('musbtn').onclick = () => { const id = cur && cur.id; location.href = 'museum.html?m=' + (id === 'amsterdam' ? 'rijks' : id === 'london' || id === 'cambridge' ? 'british' : 'louvre'); };
  $('matchbtn').onclick = () => { location.href = 'match.html'; };
  /** 进家里:东京是日式两层住宅(house.html),其他城市是各自的公寓(indoor.html#家);成都有玉林、簇桥两个家,先选一个。没有 3D 数据的地方去最近的那种风格 */
  const enterHome = h => { location.href = 'indoor.html#' + h; };
  $('housebtn').onclick = () => {
    const id = cur && !cur.generic ? cur.id : '', lon = cur ? cur.ll0[1] : 139;
    if (cur && cur.homes) {
      let e = $('homes'); if (!e) { e = document.createElement('div'); e.id = 'homes'; document.body.appendChild(e); e.onclick = ev => { if (ev.target === e) e.hidden = true; }; }
      e.innerHTML = `<div><button class="qx">✕</button><h3>🏠 ${cur.n[LI()]}</h3>${cur.homes.map(h => `<p><button data-h="${h.id}"><b>${h.n[LI()]}</b><small>${h.who}</small></button><button data-go="${h.at}" title="在城市里走过去">🧭</button></p>`).join('')}</div>`; e.hidden = false;
      e.querySelector('.qx').onclick = () => { e.hidden = true; }; e.querySelectorAll('[data-h]').forEach(b => b.onclick = () => enterHome(b.dataset.h)); e.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { e.hidden = true; $('goto').value = b.dataset.go; $('goto').dispatchEvent(new Event('change')); }); return;
    }
    if (id === 'tokyo') location.href = 'house.html?city=tokyo'; else enterHome(id || (lon < -30 ? 'newyork' : lon > 60 ? 'shanghai' : 'paris'));
  };
  $('globebtn').onclick = () => leaveCity(); $('back2').onclick = () => leaveCity();
  $('again').onclick = () => { if (cur) { const c = cur; cur = null; c.generic ? enterPlace({ n: c.n, lat: c.ll0[0], lon: c.ll0[1], pop: 3 }) : enterCity(c); } };

  function fillGoto() {
    const s = $('goto'); s.innerHTML = '<option value="">📍 前往景点…</option>';
    City.world.L.forEach(l => { if (l.state !== 'done' && l.state !== 'build') return; const o = document.createElement('option'); o.value = l.id; o.textContent = (City.st.visited.has(l.id) ? '✅ ' : '') + (l.state === 'build' ? '🏗 ' : '') + l.n[LI()]; s.append(o); });
    s.hidden = !City.world.L.length;
  }
  $('goto').onchange = () => { if ($('goto').value) { City.goTo($('goto').value); markMode(); } $('goto').value = ''; };
  $('vbtn').onclick = () => { const i = VIEWS.findIndex(v => v[0] === view); setView(VIEWS[(i + 1) % 3][0]); toast(VIEWS.find(v => v[0] === view)[1], 1500); };
  function markMode() { $('modebtn').textContent = City.st.mode === 'auto' ? '🧭 自动巡游中' : '🕹 自由驾驶'; }
  $('modebtn').onclick = () => { City.setMode(City.st.mode === 'auto' ? 'free' : 'auto'); markMode(); };
  const XS = [1, 2, 4, 5, 6, 8, 10, 15, 20, 25, 30, 50, 100];
  function setX(x) { City.setTimeX(x); $('xlab').textContent = '快进 ×' + x; }
  $('slow').onclick = () => { const i = XS.indexOf(City.st.timeX); setX(XS[Math.max(0, (i < 0 ? 6 : i) - 1)]); };
  $('fast').onclick = () => { const i = XS.indexOf(City.st.timeX); setX(XS[Math.min(XS.length - 1, (i < 0 ? 6 : i) + 1)]); };

  let toastT = 0;
  function toast(t, ms) { const e = $('toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { e.style.opacity = 0; }, ms || 3000); }
  const fmtT = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' 小时 ' : '') + m + ' 分'; };

  let lastShown = -1;
  City.on.hud = s => {
    const h = cur ? eraOf(cur) : { n: s.city.n, alive: true };
    $('hud').innerHTML = `<span>${cur && !cur.generic ? Globe.flagOf(cur, h.p, Y) : s.city.flag} <b>${h.alive ? eraName(s.city, h) : s.city.n[LI()] + ' <small>(还没有建城)</small>'}</b></span>${h.p ? `<span>📜 ${eraPol(h)}</span>` : ''}<span>🕰 ${yname(Math.floor(s.year))}</span><span>${s.boat ? '⛴ ' + ['渡轮', 'フェリー', 'Ferry'][LI()] : s.veh.icon + ' ' + s.veh.n[LI()]} <b>${s.kmh.toFixed(0)}</b> km/h</span>`
      + `<span>⏱ 现实用时 <b>${fmtT(s.sim)}</b></span><span>📏 ${s.km.toFixed(2)} km</span>`
      + (s.target ? `<span>🎯 ${s.target.n[LI()]} 还有 <b>${s.tdist > 1000 ? (s.tdist / 1000).toFixed(1) + ' km' : Math.round(s.tdist) + ' m'}</b></span>` : '')
      + (s.total ? `<span>🏛 ${s.visited}/${s.total}</span>` : '') + `<span>⭐ ${s.score}</span>`
      + (s.building.length ? `<span>🏗 建造中:${s.building.map(l => l.n[LI()] + ' ' + Math.round(l.prog * 100) + '%').join('、')}</span>` : '');
    if (s.mode !== (City._lastMode || '')) { City._lastMode = s.mode; markMode(); }
    if (s.shown !== lastShown) { lastShown = s.shown; fillGoto(); }
  };
  City.on.announce = (L, km, min) => {
    const V = VEHICLES.find(v => v.id === curVeh) || VEHICLES[0];
    toast(`${V.icon} 前往 ${L.n[LI()]}:${V.fly ? '直线' : '沿道路'}约 ${km.toFixed(1)} km,${V.n[0]}现实中约需 ${Math.max(1, Math.round(min))} 分钟`, 4500);
    if (sound && $('speak').checked && curVeh === 'bus') { const l = TS3D.LANG === 'all' ? 'zh' : TS3D.LANG; TS3D.say({ zh: '下一站,' + L.n[0], ja: '次は、' + L.n[1] + 'です', en: 'Next stop, ' + L.n[2] }[l], l); }
  };
  let ruleQ = 0;
  City.on.rule = (t, cls) => { const now = Date.now(); setTimeout(() => toast(t, 4500), Math.max(0, ruleQ - now)); ruleQ = Math.max(now, ruleQ) + 2500; };
  City.on.done = s => { $('end').hidden = false; $('endsum').innerHTML = `${yname(Math.floor(Y))} · 到访 ${s.visited}/${s.total} 个景点 · 路程 ${s.km.toFixed(1)} km · 现实用时 ${fmtT(s.min * 60)} · ⭐ ${s.score} 分`; };

  /* ---------- 飘出的知识卡片 ---------- */
  City.on.landmark = L => {
    fillGoto();
    const lang = TS3D.LANG, show = k => lang === 'all' || lang === k;
    const nm = lang === 'all' ? `<div class="nm"><h3>${L.n[0]}</h3><div class="ja">${L.n[1]}</div><div class="en">${L.n[2]}</div></div>` : `<div class="nm"><h3>${L.n[LI()]}</h3></div>`;
    const yr = L.eras ? `<p class="yr">🕰 ${L.eras.map(e => `${yname(Math.floor(e[0]))}开工 → ${yname(Math.floor(e[1]))}建成${e[2] != null ? ' → ' + yname(Math.floor(e[2])) + '消失' : ''}`).join(';')}${L.state === 'build' ? ` · <b>现在(${yname(Math.floor(Y))})正在建造,完成约 ${Math.round(L.prog * 100)}%</b>` : ''}</p>` : '';
    const info = `<div class="info">${yr}${show('zh') ? `<p>${L.i[0]}</p>` : ''}${show('ja') ? `<p class="ja">${L.i[1]}</p>` : ''}${show('en') ? `<p class="en">${L.i[2]}</p>` : ''}</div>`;
    const e = $('qa'), homeBtn = L.home ? `<button class="go" data-home="${L.home}">🏠 ${lang === 'ja' ? '家に入る' : lang === 'en' ? 'Go inside' : '进去看看'}</button>` : L.go ? `<button class="go" data-url="${L.go.url}">${L.go.n[LI()]}</button>` : ''; e.hidden = false; e.onclick = ev => { const b = ev.target.closest('[data-home]'), u = ev.target.closest('[data-url]'); if (b) enterHome(b.dataset.home); if (u) location.href = u.dataset.url; };
    if (bank === 'none') {   // 默认:不做问答,只弹出简短介绍,不停车,几秒后自动收起
      e.classList.add('mini');
      e.innerHTML = `<button class="qx" id="qx">✕</button>${nm}<div class="acts"><button data-say="zh">🔊 中</button><button data-say="ja">🔊 日</button><button data-say="en">🔊 EN</button>${homeBtn}</div>${info}`;
      e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
      e.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { clearTimeout(e._t); TS3D.say(L.n[{ zh: 0, ja: 1, en: 2 }[b.dataset.say]], b.dataset.say); });
      $('qx').onclick = () => { e.hidden = true; clearTimeout(e._t); };
      clearTimeout(e._t); e._t = setTimeout(() => { e.hidden = true; }, L.home || L.go ? 20000 : 9000);
      City.resume();
      if (sound && $('speak').checked) { const l = lang === 'all' ? 'zh' : lang; TS3D.say(L.n[{ zh: 0, ja: 1, en: 2 }[l]], l); }
      return;
    }
    e.classList.remove('mini'); clearTimeout(e._t);
    const Q = QUIZ.next(bank, L), B = QUIZ.BANKS.find(b => b.id === bank);
    e.innerHTML = `${nm}<div class="acts"><button data-say="zh">🔊 中</button><button data-say="ja">🔊 日</button><button data-say="en">🔊 EN</button>${homeBtn}</div>${info}`
      + `<div class="q"><span class="tag">❓ ${B.n}</span><div class="qt">${Q.q}</div><div class="opts">${Q.c.map((c, i) => `<button data-i="${i}">${'ABCD'[i]}. ${c}</button>`).join('')}</div><div class="exp"></div></div>`
      + `<div class="acts"><button class="go" id="qnext">▶ 继续${City.st.mode === 'auto' ? '巡游' : ''}</button><button id="qmore">换一道题</button></div>`;
    e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
    e.querySelectorAll('[data-say]').forEach(b => b.onclick = () => TS3D.say(L.n[{ zh: 0, ja: 1, en: 2 }[b.dataset.say]], b.dataset.say));
    let answered = false;
    function bindQ(Q) {
      e.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
        if (answered) return; answered = true; const i = +b.dataset.i, ok = i === Q.a;
        b.classList.add(ok ? 'ok' : 'ng'); e.querySelectorAll('.opts button')[Q.a].classList.add('ok');
        e.querySelector('.exp').innerHTML = (ok ? '✅ 答对了!+10 分' : '❌ 正确答案是 ' + 'ABCD'[Q.a]) + (Q.e ? '<br>💡 ' + Q.e : '');
        if (ok) City.addScore(10); Music.sfx(ok ? 'pick' : 'bump', 0.6);
      });
    }
    bindQ(Q);
    $('qmore').onclick = () => {
      const Q2 = QUIZ.next(bank === 'city' ? 'prog' : bank, L); answered = false;
      e.querySelector('.qt').textContent = Q2.q; e.querySelector('.exp').innerHTML = '';
      e.querySelector('.opts').innerHTML = Q2.c.map((c, i) => `<button data-i="${i}">${'ABCD'[i]}. ${c}</button>`).join(''); bindQ(Q2);
    };
    $('qnext').onclick = () => { e.hidden = true; City.resume(); };
    if (sound && $('speak').checked) { const l = lang === 'all' ? 'zh' : lang; TS3D.say(L.n[{ zh: 0, ja: 1, en: 2 }[l]], l); }
  };

  /* ---------- 按键 / 触屏 ---------- */
  const map = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
  addEventListener('keydown', e => {
    if ($('game').hidden || ['SELECT', 'INPUT'].includes(e.target.tagName)) return;
    if (e.key === 'v' || e.key === 'V') { $('vbtn').click(); return; }
    if (e.key === '+' || e.key === '=') { $('fast').click(); return; } if (e.key === '-') { $('slow').click(); return; }
    if (e.key === 'Enter' && !$('qa').hidden) { $('qnext').click(); return; }
    if (map[e.key]) { City.keys[map[e.key]] = true; e.preventDefault(); }
  });
  addEventListener('keyup', e => { if (map[e.key]) City.keys[map[e.key]] = false; });
  document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k; b.onpointerdown = e => { City.keys[k] = true; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) {} }; b.oncontextmenu = e => e.preventDefault(); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, () => { City.keys[k] = false; })); });
  addEventListener('blur', () => { for (const k in City.keys) City.keys[k] = false; }); document.addEventListener('visibilitychange', () => { for (const k in City.keys) City.keys[k] = false; });

  /* ---------- 启动 ---------- */
  mark(); setYear(Y);
  Globe.show();
  const qc = q.get('city') && CITIES.find(c => c.id === q.get('city'));
  if (qc) { Globe.st.lat = Globe.st.tLat = qc.ll0[0]; Globe.st.lon = Globe.st.tLon = qc.ll0[1]; Globe.st.alt = Globe.st.tAlt = 3000; if (q.get('enter') !== '0') enterCity(qc); else showCity(qc); }
})();
