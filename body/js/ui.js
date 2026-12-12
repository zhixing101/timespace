/**
 * body/js/ui.js — 人体探秘的界面:部位按钮、旅行者、系统开关、级别梯子、到站卡片、语音、音乐
 * 依赖:data.js、js/engine.js(Body)、../lib/ts3d.js、../race/js/music.js(Music)
 */
(function () {
  const $ = id => document.getElementById(id);
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const LI = () => ({ zh: 0, ja: 1, en: 2 }[TS3D.LANG] ?? 0);
  const nm3 = n => TS3D.LANG === 'all' ? `<span>${n[0]}</span><span class="ja">${n[1]}</span><span class="en">${n[2]}</span>` : `<span>${n[LI()]}</span>`;
  const tx3 = t => TS3D.LANG === 'all' ? `<p>${t[0]}</p><p class="ja">${t[1]}</p><p class="en">${t[2]}</p>` : `<p>${t[LI()]}</p>`;
  const sayLang = () => TS3D.LANG === 'all' ? 'zh' : TS3D.LANG;

  Body.init($('cv'));

  /* ---------- 面板 ---------- */
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('tab-explore').hidden = b.dataset.tab !== 'explore'; $('tab-journey').hidden = b.dataset.tab !== 'journey';
    if (b.dataset.tab === 'explore' && Body.J) { Body.stopJourney(); $('card').hidden = true; }
  });
  $('panelBtn').onclick = () => $('panel').classList.toggle('open');
  PARTS.forEach(p => { const b = document.createElement('button'); b.dataset.id = p.id; b.innerHTML = `<span class="ic">${p.icon}</span>${p.n[0]}<small class="mut">${p.n[1]}</small>`; b.onclick = () => pick(p.id); $('parts').append(b); });
  TRAVELERS.forEach(t => { const b = document.createElement('button'); b.dataset.id = t.id; b.innerHTML = `<span class="ic">${t.icon}</span><span><b>${t.n[0]}</b> · ${t.n[1]}<small>${t.food[0]} — ${t.desc[0]}</small></span>`; b.onclick = () => startJourney(t.id); $('travelers').append(b); });
  SYSTEMS.forEach(s => { const l = document.createElement('label'); l.innerHTML = `<input type="checkbox" checked><i style="background:${s.c}"></i>${s.n[0]}`; l.querySelector('input').onchange = e => Body.toggleSys(s.id, e.target.checked); $('systems').append(l); });
  [['all', '中/日/EN'], ['zh', '中文'], ['ja', '日本語'], ['en', 'English']].forEach(l => { const b = document.createElement('button'); b.dataset.id = l[0]; b.textContent = l[1]; b.onclick = () => { TS3D.setLang(l[0]); markLang(); Body.relabel(); refreshCard(); }; $('langs').append(b); });
  function markLang() { document.querySelectorAll('#langs button').forEach(b => b.classList.toggle('on', b.dataset.id === TS3D.LANG)); }
  markLang();
  // 视角
  function setView(v) { Body.setView(v); $('vGod').classList.toggle('on', v === 'god'); $('vRide').classList.toggle('on', v === 'ride'); put('body-view', v); }
  $('vGod').onclick = () => setView('god'); $('vRide').onclick = () => setView('ride');
  $('spd').oninput = () => { Body.setSpeed(+$('spd').value); $('spdv').textContent = '×' + $('spd').value; };
  // 音乐
  const ML = Music.LIST.filter(m => m.id !== 'off'); let music = get('body-music', ML.some(m => m.id === 'body') ? 'body' : 'space'), playing = false;
  ML.forEach(m => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name; $('music').append(o); }); $('music').value = music;
  $('music').onchange = () => { music = $('music').value; put('body-music', music); if (playing) Music.play(music); };
  $('mplay').onclick = () => { playing = !playing; if (playing) Music.play(music); else Music.stop(); $('mplay').textContent = playing ? '■' : '▶'; };
  $('vol').value = +get('body-vol', 40); Music.setVolume($('vol').value / 100); $('vol').oninput = () => { Music.setVolume($('vol').value / 100); put('body-vol', $('vol').value); };

  /* ---------- 级别梯子 ---------- */
  LEVELS.forEach((L, k) => { const b = document.createElement('button'); b.dataset.lv = k; b.innerHTML = `${['🧍', '🫀', '🔬', '⚛'][k]} ${L.n[0]}<small>${L.n[1]} · ${L.s[0]}</small>`; b.onclick = () => Body.setLevel(k); $('ladder').append(b); });
  function markLadder() {
    document.querySelectorAll('#ladder button').forEach(b => { const k = +b.dataset.lv; b.classList.toggle('on', k === Body.level); b.disabled = k > 0 && !Body.part; });
  }
  $('zin').onclick = () => { const o = Body._orbit(); if (o.dist <= o.min * 1.05 && Body.part && Body.level < 3) Body.setLevel(Body.level + 1); else Body.zoom(0.7); };
  $('zout').onclick = () => { const o = Body._orbit(); if (o.dist >= o.max * 0.95 && Body.level > 0) Body.setLevel(Body.level - 1); else Body.zoom(1.4); };

  /* ---------- 卡片 ---------- */
  let cardState = null;
  function refreshCard() { if (cardState) cardState(); }
  function pick(id) {
    document.querySelectorAll('#parts button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    Body.explore(id); showPart(id);
    if (innerWidth < 820) $('panel').classList.remove('open');
  }
  Body.on.pick = id => { document.querySelectorAll('.tabs button')[0].click(); pick(id); };
  function showPart(id) {
    const p = PARTS.find(x => x.id === id); if (!p) return;
    cardState = () => {
      const lv = Body.level, L = LEVELS[lv];
      $('card').hidden = false;
      $('card').innerHTML = `<h3 class="nm">${p.icon} ${nm3(p.n)}</h3>${tx3(p.i)}`
        + `<div class="mut small">当前级别:${L.n[0]} · ${L.n[1]} · ${L.n[2]}(${L.s[0]})</div>`
        + `<div class="acts">${lv < 3 ? `<button class="go" id="cIn">🔍 放大到「${LEVELS[lv + 1].n[0]}」</button>` : ''}${lv > 0 ? `<button id="cOut">🔭 缩小到「${LEVELS[lv - 1].n[0]}」</button>` : ''}<button id="cSay">🔊</button><button id="cX">✕</button></div>`;
      if ($('cIn')) $('cIn').onclick = () => Body.setLevel(lv + 1);
      if ($('cOut')) $('cOut').onclick = () => Body.setLevel(lv - 1);
      $('cSay').onclick = () => TS3D.say(p.n[LI()] + '。' + p.i[LI()], sayLang());
      $('cX').onclick = () => { $('card').hidden = true; cardState = null; };
    };
    cardState();
  }
  function startJourney(id) {
    document.querySelectorAll('#travelers button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    document.querySelectorAll('#parts button').forEach(b => b.classList.remove('on'));
    Body.journey(id); if (innerWidth < 820) $('panel').classList.remove('open');
    if (!playing) $('mplay').click();
  }
  Body.on.station = (st, k, n) => {
    const tr = Body.J.tr;
    cardState = () => {
      const p = PARTS.find(x => x.id === st.part), lvN = LEVELS[st.lv || 1].n[0];
      $('card').hidden = false;
      $('card').innerHTML = `<div class="mut small">${tr.icon} ${tr.n[LI()]} · ${tr.food[LI()]} · 第 ${k + 1} / ${n} 站</div><h3 class="nm">${nm3(st.n)}</h3>${tx3(st.t)}`
        + `<div class="acts"><button class="go" id="cGo">▶ ${k + 1 < n ? '继续前进' : '完成旅程'}</button>${p ? `<button id="cZoom">🔍 放大看:${p.icon} ${p.n[0]} · ${lvN}</button>` : ''}<button id="cSay">🔊</button></div>`
        + `<div class="prog"><i style="width:${Math.round((k + 1) / n * 100)}%"></i></div>`;
      $('cGo').onclick = () => { $('card').hidden = true; cardState = null; if (k + 1 >= n) finish(tr); else Body.resume(); };
      if ($('cZoom')) $('cZoom').onclick = () => { Body.zoomStation(st); $('cZoom').outerHTML = '<button id="cBack">↩ 回到旅程</button>'; $('cBack').onclick = () => { Body.setLevel(0, true); cardState(); }; };
      $('cSay').onclick = () => TS3D.say(st.n[LI()] + '。' + st.t[LI()], sayLang());
    };
    cardState();
    if ($('speak').checked) TS3D.say(st.n[LI()], sayLang());
  };
  function finish(tr) {
    cardState = () => {
      $('card').hidden = false;
      $('card').innerHTML = `<h3>🎉 ${tr.icon} ${nm3(tr.n)} 的旅程完成!</h3>${tx3(tr.desc)}<div class="acts"><button class="go" id="cAgain">↻ 再来一次</button><button id="cOther">换一位旅行者</button><button id="cX">✕</button></div>`;
      $('cAgain').onclick = () => startJourney(tr.id);
      $('cOther').onclick = () => { $('card').hidden = true; $('panel').classList.add('open'); };
      $('cX').onclick = () => { $('card').hidden = true; cardState = null; };
    };
    cardState();
  }
  Body.on.done = tr => finish(tr);
  Body.on.fade = on => $('fade').classList.toggle('on', on);
  Body.on.level = (lv, part) => { markLadder(); if (part && cardState && !Body.J) showPart(part); else if (cardState) refreshCard(); };
  Body.on.hud = s => {
    const L = LEVELS[s.level], p = PARTS.find(x => x.id === s.part);
    $('where').textContent = `${['🧍', '🫀', '🔬', '⚛'][s.level]} ${L.n[LI()]}${p && s.level > 0 ? ' · ' + p.n[LI()] : ''} · ${L.s[LI()]}` + (s.journey ? ` · ${s.journey.tr.icon} ${Math.round(s.journey.u * 100)}%` : '');
    const n = $('near');
    if (s.near && (s.view === 'ride' || s.journey)) { n.classList.add('on'); n.innerHTML = (s.journey && s.level === 0 && !s.journey.paused ? '➡️ 下一站 ' : '📍 ') + (TS3D.LANG === 'all' ? `${s.near.names[0]} <span class="ja">${s.near.names[1]}</span> <span class="en">${s.near.names[2]}</span>` : s.near.names[LI()]); }
    else n.classList.remove('on');
  };
  markLadder();
  setView(get('body-view', 'god'));
  // 初始:显示提示卡片
  cardState = () => { $('card').hidden = false; $('card').innerHTML = `<h3>👋 欢迎来到人体探秘!<span class="ja"> 人体たんけんへようこそ</span></h3><p>左边选一个部位放大看看,或者选一位旅行者(水分子、葡萄糖、氧气、红细胞……)跟着它在身体里旅行。拖动旋转,滚轮/双指缩放;放大到底会自动进入下一级:器官 → 细胞 → 分子。</p><div class="acts"><button class="go" id="cS1">🔍 先看看大脑</button><button id="cS2">💧 跟着水分子旅行</button><button id="cX">✕</button></div>`;
    $('cS1').onclick = () => pick('brain'); $('cS2').onclick = () => { document.querySelectorAll('.tabs button')[1].click(); startJourney('water'); }; $('cX').onclick = () => { $('card').hidden = true; cardState = null; }; };
  cardState();
  const q = new URLSearchParams(location.search);
  if (q.get('part')) pick(q.get('part')); if (q.get('journey')) { document.querySelectorAll('.tabs button')[1].click(); startJourney(q.get('journey')); }
  if (q.get('level')) setTimeout(() => Body.setLevel(+q.get('level')), 400);
})();
