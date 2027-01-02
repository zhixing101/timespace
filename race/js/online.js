/**
 * race/js/online.js — 三人联网的界面:开房间 / 用三个英语单词加入 / 座位 / 开赛 / 比赛中的名次榜
 * 依赖:words.js(CodeWords)、net.js(Net)、ui.js(RaceUI)、engine.js(Race)、data.js(DRIVERS, CARS, PLANETS, TRACKS)
 * 提供(全局):Online = { active(), again(), quit() }(ui.js 的“再来一局”“退出”会用到)
 * 网址 ?room=tiger-apple-moon 打开就自动加入那个房间
 */
window.Online = (() => {
  const $ = id => document.getElementById(id), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }, ls = (k, v) => { try { if (v == null) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { return ''; } };
  const Q = new URLSearchParams(location.search), COL = Race.PCOL; let racing = false, note = '', bad = false, lock = null, speaking = 0;
  const stat = (t, b) => { note = t || ''; bad = !!b; $('onstat').textContent = note; $('onstat').classList.toggle('bad', bad); $('onstat').hidden = !note; };
  const drv = id => DRIVERS.find(d => d.id === id) || DRIVERS[0], carOf = id => CARS.find(c => c.id === id) || CARS[0];
  const me = () => { const c = RaceUI.cfg(); return { name: $('nick').value.trim().slice(0, 10), driver: c.driver, car: c.car }; };
  /** 显示用的名字:没填就用驾驶员的名字;重名的在后面加座位号 */
  function names(list) { const base = list.map(p => p.name || drv(p.driver).name); return Object.fromEntries(list.map((p, i) => [p.slot, base.filter(n => n === base[i]).length > 1 ? base[i] + (p.slot + 1) : base[i]])); }

  /* ==================== 两种玩法 ==================== */
  function mode(m, save) { $('setup').dataset.mode = m; document.querySelectorAll('#modes .opt').forEach(b => b.classList.toggle('on', b.dataset.m === m)); if (m === 'net') RaceUI.single(); else if (Net.active) leave(); if (save) ls('race-mode', m); }
  document.querySelectorAll('#modes .opt').forEach(b => b.onclick = () => mode(b.dataset.m, true));
  $('nick').value = ls('race-nick'); $('nick').onchange = () => { ls('race-nick', $('nick').value.trim().slice(0, 10)); if (Net.active) Net.update(me()); };
  $('wsurl').value = ls('race-wsurl'); $('wsurl').onchange = () => ls('race-wsurl', $('wsurl').value.trim()); const server = () => $('wsurl').value.trim();
  if (server()) $('more').open = true;

  /* ==================== 输入单词 ==================== */
  function typed() {
    const r = CodeWords.read($('code').value), box = $('codehint'); box.innerHTML = ''; r.words.forEach(x => { const c = el('span', 'wd ' + (x.w ? 'ok' : 'no'), x.w ? x.w.en + ' ' + x.w.zh : x.raw + ' ?'); box.append(c); });
    const last = /([A-Za-z]+)$/.exec($('code').value); if (last && !CodeWords.BY[last[1].toLowerCase()]) CodeWords.hint(last[1]).forEach(w => { const b = el('button', 'sug', w.en + ' ' + w.zh); b.onclick = () => { $('code').value = $('code').value.replace(/[A-Za-z]+$/, w.en) + (r.words.length < 3 ? ' ' : ''); $('code').focus(); typed(); }; box.append(b); });
    $('join').disabled = !r.code; return r.code;
  }
  $('code').oninput = typed; $('code').onkeydown = e => { if (e.key === 'Enter' && typed()) join(typed()); }; $('join').onclick = () => { const c = typed(); if (c) join(c); };
  $('create').onclick = () => { stat('正在开房间…'); Net.create(CodeWords.make(), me(), server()).then(setup, e => stat(String(e), true)); };
  function join(code) { mode('net'); $('code').value = code.replace(/-/g, ' '); stat('正在找房间 ' + code + ' …'); Net.join(code, me(), server()).catch(e => stat(String(e), true)); }
  function leave() { Net.leave(); stat('已离开房间'); const u = new URL(location.href); if (u.searchParams.has('room')) { u.searchParams.delete('room'); history.replaceState(null, '', u); } }
  $('leave').onclick = leave; const setup = () => { const c = RaceUI.cfg(); Net.setup({ planet: c.planet, track: c.track }); };
  RaceUI.onChange(() => { if (!Net.active) return; const s = Net.state; if (s.host) setup(); const m = me(), p = s.list.find(x => x.me); if (p && (p.driver !== m.driver || p.car !== m.car || p.name !== m.name)) Net.update(m); });

  /* ==================== 房间画面 ==================== */
  const link = () => location.origin + location.pathname + '?room=' + Net.state.code;
  async function copy(t, b) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = el('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } const o = b.textContent; b.textContent = '已复制 ✓'; setTimeout(() => { b.textContent = o; }, 1400); }
  $('cpcode').onclick = e => copy(Net.state.code.replace(/-/g, ' '), e.target); $('cplink').onclick = e => copy(link(), e.target);
  $('share').hidden = !navigator.share; $('share').onclick = () => navigator.share({ title: '星际赛车 · 三人联网', text: '来赛车!房间:' + Net.state.code.replace(/-/g, ' '), url: link() }).catch(() => {});
  $('saycode').onclick = () => { if (!window.speechSynthesis) return; speechSynthesis.cancel(); Net.state.code.split('-').forEach(w => { const u = new SpeechSynthesisUtterance(w); u.lang = 'en-US'; u.rate = 0.7; speechSynthesis.speak(u); }); };
  function draw() {
    const s = Net.state; $('lobby').hidden = !s; $('entry').hidden = !!s; $('setup').classList.toggle('guest', !!s && !s.host); if (!s) { keepAwake(false); $('onstart2').hidden = true; return; } keepAwake(true);
    const words = s.kind === 'code' ? [] : s.code.split('-'); $('codebox').hidden = !words.length; $('codewords').innerHTML = ''; words.forEach(w => { const x = CodeWords.BY[w] || { zh: '', ja: '' }, c = el('div', 'cw'); c.append(el('b', '', w), el('small', '', x.zh + ' · ' + x.ja)); $('codewords').append(c); });
    const N = names(s.list), box = $('seats'); box.innerHTML = '';
    for (let i = 0; i < Net.MAX; i++) { const p = s.list.find(x => x.slot === i), d = el('div', 'seat' + (p ? '' : ' empty')); d.style.setProperty('--c', COL[i]); if (!p) { d.append(el('b', '', '座位 ' + (i + 1)), el('small', '', i && !s.in ? '…' : '等朋友加入')); box.append(d); continue; } const D = drv(p.driver); const f = D.img ? Object.assign(el('img', 'face'), { src: D.img, alt: '' }) : el('span', 'face emo', D.emoji); const t = el('div'); t.append(el('b', '', N[i] + (p.me ? '(我)' : '') + (i ? '' : ' 👑')), el('small', '', D.name + ' · ' + carOf(p.car).name), el('small', 'net', p.me ? (i ? '' : '房主') : (p.direct ? '🟢 直连' : '🟡 中转') + (p.rtt ? ' ' + p.rtt + ' ms' : ''))); d.append(f, t); box.append(d); }
    const n = s.list.length, c = s.setup; $('onplace').textContent = c && PLANETS[c.planet] && TRACKS[c.track] ? (s.host ? '比赛地点(在下面换):' : '房主选的比赛地点:') + PLANETS[c.planet].name + ' · ' + TRACKS[c.track].name : '';
    const b = $('onstart'); b.hidden = !s.host; b.disabled = n < 2 || s.racing; b.textContent = s.racing ? '比赛进行中…' : n < 2 ? '等朋友加入…' : n < 3 ? '🏁 先两个人开始' : '🏁 三个人开始比赛'; const b2 = $('onstart2'); b2.hidden = b.hidden; b2.disabled = b.disabled; b2.textContent = b.textContent; if (!bad && !racing) stat(!s.in ? note : s.host ? (n < 2 ? '房间开好了!把三个单词或链接发给两位朋友。' : n < 3 ? '还差 1 人,也可以先两个人开始。' : '三个人都到齐了!选好地点和赛道就开始吧。') : s.racing ? '比赛进行中,等下一局…' : '已经进房间了!选好驾驶员和赛车,等房主开始。');
  }
  async function keepAwake(v) { try { if (v && !lock && navigator.wakeLock) { lock = 1; lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!v && lock && lock.release) { lock.release(); lock = null; } } catch (e) { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Net.active) keepAwake(true); });
  $('onstart').onclick = $('onstart2').onclick = () => { bad = false; stat('准备开始…'); Net.start(); };
  let seatT = 0; Net.on('rtt', () => { if (racing || seatT) return; seatT = setTimeout(() => { seatT = 0; draw(); }, 900); });
  Net.on('room', () => { const s = Net.state; if (s && s.in && s.list.length) bad = bad && /断线|没有回应/.test(note); draw(); if (s && !s.host && s.setup && !racing) { const c = RaceUI.cfg(); if (c.planet !== s.setup.planet || c.track !== s.setup.track) RaceUI.apply(s.setup); } });
  Net.on('status', o => stat(o.text, o.bad)); Net.on('joined', p => pop('🎉 ' + (p.name || drv(p.driver).name) + ' 加入了房间'));
  Net.on('left', p => { Race.netLost(p.slot); if (!racing) pop('👋 ' + (p.name || drv(p.driver).name) + ' 离开了'); }); Net.on('back', p => pop('🌐 ' + (p.name || drv(p.driver).name) + ' 回来了'));
  Net.on('closed', w => { stat({ full: '这个房间已经有 3 个人了', host: '房主关掉了房间', taken: '这个代码刚好有人在用,请再点一次“开房间”', ver: '两边的网页版本不一样,请都刷新一下' }[w] || '连接断开了', true); if (racing && w === 'host') Race.netLost(); });
  function pop(t) { const d = el('div', 'onpop', t); document.body.append(d); setTimeout(() => d.remove(), 2600); }

  /* ==================== 比赛 ==================== */
  const info = el('div'); info.id = 'netinfo'; info.hidden = true; $('game').append(info); let boardK = '';
  function board(list) { const k = list.map(p => [p.slot, p.lap, p.done, p.lost, p.score]).join(); if (k === boardK) return; boardK = k; info.innerHTML = ''; list.forEach((p, i) => { const d = el('div'); const b = el('b', '', (i + 1) + '. ' + p.name); b.style.color = COL[p.slot]; d.append(b, el('span', '', p.lost ? ' 离开' : p.done ? ' 🏁' : ' 第 ' + p.lap + ' 圈'), el('i', '', ' ' + p.score + ' 分')); info.append(d); }); }
  Net.on('go', g => { racing = true; boardK = ''; const all = [{ slot: g.slot, name: g.name, driver: RaceUI.cfg().driver, car: RaceUI.cfg().car }, ...g.peers], N = names(all); mode('net'); RaceUI.apply(g); info.hidden = false; $('again').textContent = Net.state.host ? '再来一局' : '等房主开下一局'; RaceUI.begin({ slot: g.slot, name: N[g.slot], peers: g.peers.map(p => ({ slot: p.slot, name: N[p.slot], driver: p.driver, car: p.car })), send: m => Net.send(m), fast: m => Net.fast(m), board, over: () => Net.over() }); });
  Net.on('msg', (m, p) => { if (m.k === 'quit') Race.netLost(p.slot); else Race.onNet(m, p.slot); });
  function quit() { info.hidden = true; if (!racing) return; racing = false; if (Net.active) { Net.send({ k: 'quit' }); Net.over(); } draw(); }

  /* ==================== 备用:长码直连 ==================== */
  let side = ''; const long = (t, label) => { $('longbox').hidden = false; $('longout').value = t; $('longlab').textContent = label; };
  $('lhost').onclick = async () => { side = 'host'; stat('正在生成邀请码(约 1–4 秒)…'); try { const first = !(Net.state && Net.state.kind === 'code'), c = await Net.codeHost(me()); if (first) setup(); long(c, '① 把这段邀请码发给一位朋友(第二位朋友要再生成一段):'); $('longin').value = ''; $('longin').placeholder = '② 把朋友发回来的回复码贴在这里,再点“接通”'; stat('把邀请码发给朋友,等回复码'); } catch (e) { stat('生成失败:' + e, true); } };
  $('ljoin').onclick = () => { side = 'join'; long('', '① 把房主发来的邀请码贴在下面,点“接通”,这里会出现回复码:'); $('longin').value = ''; $('longin').placeholder = '邀请码贴在这里'; };
  $('lgo').onclick = async () => { const v = $('longin').value.trim(); if (!v) return; try { if (side === 'host') { await Net.codeAccept(v); stat('正在接通…'); $('longin').value = ''; } else { stat('正在生成回复码…'); long(await Net.codeJoin(v, me()), '② 把这段回复码发回给房主,他贴上以后就接通了:'); stat('把回复码发回给房主'); } } catch (e) { stat('这段码不对或已过期:' + e, true); } }; $('lcopy').onclick = e => copy($('longout').value, e.target);

  const room = CodeWords.read(Q.get('room') || '').code; mode(room ? 'net' : RaceUI.auto || Q.get('planet') ? 'local' : ls('race-mode') || 'net'); typed(); draw();
  if (room) join(room); else if (Q.get('room')) { mode('net'); $('code').value = Q.get('room'); typed(); stat('链接里的单词认不出来,请检查一下', true); }
  return { active: () => racing && Net.active, again() { const s = Net.state; if (!s) return; if (s.host) { $('end').hidden = true; Net.over(); Net.start(); } }, quit };
})();
