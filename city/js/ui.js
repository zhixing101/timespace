/**
 * city/js/ui.js — 城市漫游的选择界面、HUD、知识问答卡片、按键/触屏
 * 依赖:data.js、quiz.js、js/engine.js(City)、../race/js/music.js(Music)、../lib/ts3d.js
 */
(function () {
  const $ = id => document.getElementById(id);
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const LI = () => ({ zh: 0, ja: 1, en: 2 }[TS3D.LANG] ?? 0);
  let cityId = get('city-city', 'tokyo'), veh = get('city-veh', 'walk'), view = get('city-view', 'god'), mode = get('city-mode', 'auto'), bank = get('city-bank', 'city'), music = get('city-music', 'seasons'), vol = +get('city-vol', 50);
  if (!CITIES.some(c => c.id === cityId)) cityId = 'tokyo'; if (!VEHICLES.some(v => v.id === veh)) veh = 'walk'; if (!QUIZ.BANKS.some(b => b.id === bank)) bank = 'city';
  const q = new URLSearchParams(location.search); if (q.get('city') && CITIES.some(c => c.id === q.get('city'))) cityId = q.get('city');

  const card = (host, id, html, on) => { const b = document.createElement('div'); b.className = 'opt'; b.dataset.id = id; b.innerHTML = html; b.onclick = on; $(host).append(b); };
  CITIES.forEach(c => card('cities', c.id, `<b>${c.flag} ${c.n[0]} · ${c.n[1]} · ${c.n[2]}</b><small>${c.desc}<br>景点 ${c.landmarks.length} 个</small>`, () => { cityId = c.id; put('city-city', c.id); mark(); }));
  VEHICLES.forEach(v => card('vehicles', v.id, `<b>${v.icon} ${v.n[0]} <small>${v.n[1]} · ${v.n[2]}</small></b><small>现实速度约 ${v.kmh} km/h · 默认快进 ×${v.x}<br>${v.desc}</small>`, () => { veh = v.id; put('city-veh', v.id); mark(); }));
  [['god', '🛰 上帝视角', '在空中跟着你,拖动旋转、滚轮缩放,能看到整座城市'], ['first', '👀 第一人称视角', '坐在马背上、车里或者自己走路时的视线,拖动可以转头看']].forEach(v => card('views', v[0], `<b>${v[1]}</b><small>${v[2]}</small>`, () => { view = v[0]; put('city-view', v[0]); mark(); if (City.running) City.setView(view); }));
  [['auto', '🧭 自动巡游', '沿道路自动开到最近的景点,到了就弹出问答'], ['free', '🕹 自由驾驶', '自己用方向键开;靠近景点同样会弹出问答']].forEach(v => card('modes', v[0], `<b>${v[1]}</b><small>${v[2]}</small>`, () => { mode = v[0]; put('city-mode', v[0]); mark(); }));
  QUIZ.BANKS.forEach(b => card('banks', b.id, `<b>${b.n}</b>`, () => { bank = b.id; put('city-bank', b.id); mark(); }));
  [['all', '中 / 日 / EN 全部'], ['zh', '中文'], ['ja', '日本語'], ['en', 'English']].forEach(l => card('langs', l[0], `<b>${l[1]}</b>`, () => { TS3D.setLang(l[0]); mark(); if (City.world) City.relabel(); }));
  function mark() {
    [['cities', cityId], ['vehicles', veh], ['views', view], ['modes', mode], ['banks', bank], ['langs', TS3D.LANG]].forEach(p => document.querySelectorAll('#' + p[0] + ' .opt').forEach(e => e.classList.toggle('on', e.dataset.id === p[1])));
    $('vbtn').textContent = view === 'god' ? '🛰 上帝视角' : '👀 第一人称';
  }
  // 背景音乐(和赛车、星际旅行共用合成音乐)
  if (!Music.LIST.some(m => m.id === music)) music = 'seasons';
  Music.LIST.forEach(m => card('music', m.id, `<b>${m.name}</b><small>${m.desc}</small>`, () => { music = m.id; put('city-music', m.id); markMusic(); if (!$('game').hidden) Music.play(music); }));
  function markMusic() { document.querySelectorAll('#music .opt').forEach(e => e.classList.toggle('on', e.dataset.id === music)); $('mbtn').textContent = '🎵 ' + Music.LIST.find(m => m.id === music).short; }
  $('vol').value = vol; Music.setVolume(vol / 100); $('vol').oninput = () => { vol = +$('vol').value; Music.setVolume(vol / 100); put('city-vol', vol); };
  $('mtest').onclick = () => { if ($('mtest').dataset.on) { Music.stop(); delete $('mtest').dataset.on; $('mtest').textContent = '▶ 试听'; } else { Music.play(music); $('mtest').dataset.on = 1; $('mtest').textContent = '■ 停止'; } };
  $('mbtn').onclick = () => { const i = Music.LIST.findIndex(m => m.id === music); music = Music.LIST[(i + 1) % Music.LIST.length].id; put('city-music', music); markMusic(); Music.play(music); };
  markMusic(); mark();

  City.init($('cv'), $('mini'));
  function begin() {
    $('setup').hidden = true; $('game').hidden = false; $('end').hidden = true; $('qa').hidden = true;
    delete $('mtest').dataset.on; $('mtest').textContent = '▶ 试听'; Music.play(music);
    toast('正在生成城市… ⏳');
    setTimeout(() => {
      City.load(cityId);
      const V = VEHICLES.find(v => v.id === veh);
      City.start(veh, { view, mode, timeX: V.x });
      fillGoto(); setX(V.x); markMode();
      const c = City.world.L.length;
      toast(`${CITIES.find(c => c.id === cityId).n[0]}:${c} 个景点 · ${City.world.buildings} 栋楼`);
    }, 30);
  }
  function fillGoto() {
    const s = $('goto'); s.innerHTML = '<option value="">📍 前往景点…</option>';
    City.world.L.forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = (City.st.visited.has(l.id) ? '✅ ' : '') + l.n[LI()]; s.append(o); });
  }
  $('goto').onchange = () => { if ($('goto').value) { City.goTo($('goto').value); markMode(); } $('goto').value = ''; };
  $('start').onclick = begin; $('again').onclick = begin;
  $('back').onclick = $('back2').onclick = () => { City.stop(); Music.stop(); try { speechSynthesis.cancel(); } catch (e) {} $('game').hidden = true; $('setup').hidden = false; };
  $('vbtn').onclick = () => { view = view === 'god' ? 'first' : 'god'; put('city-view', view); City.setView(view); mark(); };
  function markMode() { $('modebtn').textContent = City.st.mode === 'auto' ? '🧭 自动巡游中' : '🕹 自由驾驶'; }
  $('modebtn').onclick = () => { City.setMode(City.st.mode === 'auto' ? 'free' : 'auto'); markMode(); };
  const XS = [1, 2, 4, 5, 6, 8, 10, 15, 20, 25, 30, 50, 100];
  function setX(x) { City.setTimeX(x); $('xlab').textContent = '快进 ×' + x; }
  $('slow').onclick = () => { const i = XS.indexOf(City.st.timeX); setX(XS[Math.max(0, (i < 0 ? 6 : i) - 1)]); };
  $('fast').onclick = () => { const i = XS.indexOf(City.st.timeX); setX(XS[Math.min(XS.length - 1, (i < 0 ? 6 : i) + 1)]); };

  let toastT = 0;
  function toast(t, ms) { const e = $('toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { e.style.opacity = 0; }, ms || 3000); }
  const fmtT = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' 小时 ' : '') + m + ' 分'; };

  City.on.hud = s => {
    $('hud').innerHTML = `<span>${s.city.flag} ${s.city.n[LI()]}</span><span>${s.veh.icon} ${s.veh.n[LI()]} <b>${s.kmh.toFixed(0)}</b> km/h</span>`
      + `<span>⏱ 现实用时 <b>${fmtT(s.sim)}</b></span><span>📏 ${s.km.toFixed(2)} km</span>`
      + (s.target ? `<span>🎯 ${s.target.n[LI()]} 还有 <b>${s.tdist > 1000 ? (s.tdist / 1000).toFixed(1) + ' km' : Math.round(s.tdist) + ' m'}</b></span>` : '')
      + `<span>🏛 ${s.visited}/${s.total}</span><span>⭐ ${s.score}</span>`;
    if (s.mode !== (City._lastMode || '')) { City._lastMode = s.mode; markMode(); }
  };
  City.on.announce = (L, km, min) => {
    const V = VEHICLES.find(v => v.id === veh);
    toast(`${V.icon} 前往 ${L.n[LI()]}:沿道路约 ${km.toFixed(1)} km,${V.n[0]}现实中约需 ${Math.max(1, Math.round(min))} 分钟`, 4500);
    if ($('speak').checked && veh === 'bus') {
      const l = TS3D.LANG === 'all' ? 'zh' : TS3D.LANG;
      TS3D.say({ zh: '下一站,' + L.n[0], ja: '次は、' + L.n[1] + 'です', en: 'Next stop, ' + L.n[2] }[l], l);
    }
  };
  City.on.done = s => {
    $('end').hidden = false;
    $('endsum').innerHTML = `到访 ${s.visited}/${s.total} 个景点 · 路程 ${s.km.toFixed(1)} km · 现实用时 ${fmtT(s.min * 60)} · ⭐ ${s.score} 分`;
  };

  /* ---------- 飘出的知识卡片 ---------- */
  City.on.landmark = L => {
    fillGoto();
    const lang = TS3D.LANG, show = k => lang === 'all' || lang === k;
    const nm = lang === 'all' ? `<div class="nm"><h3>${L.n[0]}</h3><div class="ja">${L.n[1]}</div><div class="en">${L.n[2]}</div></div>` : `<div class="nm"><h3>${L.n[LI()]}</h3></div>`;
    const info = `<div class="info">${show('zh') ? `<p>${L.i[0]}</p>` : ''}${show('ja') ? `<p class="ja">${L.i[1]}</p>` : ''}${show('en') ? `<p class="en">${L.i[2]}</p>` : ''}</div>`;
    const Q = QUIZ.next(bank, L), B = QUIZ.BANKS.find(b => b.id === bank);
    const e = $('qa'); e.hidden = false;
    e.innerHTML = `${nm}<div class="acts"><button data-say="zh">🔊 中</button><button data-say="ja">🔊 日</button><button data-say="en">🔊 EN</button></div>${info}`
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
    if ($('speak').checked) { const l = lang === 'all' ? 'zh' : lang; TS3D.say(L.n[{ zh: 0, ja: 1, en: 2 }[l]], l); }
  };

  /* ---------- 按键 / 触屏 ---------- */
  const map = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
  addEventListener('keydown', e => {
    if ($('game').hidden || e.target.tagName === 'SELECT') return;
    if (e.key === 'v' || e.key === 'V') { $('vbtn').click(); return; }
    if (e.key === '+' || e.key === '=') { $('fast').click(); return; } if (e.key === '-') { $('slow').click(); return; }
    if (e.key === 'Enter' && !$('qa').hidden) { $('qnext').click(); return; }
    if (map[e.key]) { City.keys[map[e.key]] = true; e.preventDefault(); }
  });
  addEventListener('keyup', e => { if (map[e.key]) City.keys[map[e.key]] = false; });
  document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k; b.onpointerdown = e => { City.keys[k] = true; e.preventDefault(); }; ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, () => { City.keys[k] = false; })); });
  if (q.get('autostart')) begin();
})();
