/**
 * race/js/online.js — 联网对战的界面与流程(依赖 net.js、ui.js 里的 RaceUI、engine.js 里的 Race)
 * 流程:连上 → 互发 hi(驾驶员+赛车) → 房主点开始 → cfg(地点/赛道) → 对方 ready → 房主发 go →
 *       双方同时倒计时(房主多等半个往返时间) → 比赛中每 50ms 互发状态包(见 engine.js)
 */
const Online = (function () {
  const $ = id => document.getElementById(id); let peer = null, active = false, waitReady = false, host = false;
  const stat = (t, bad) => { $('onstat').textContent = t; $('onstat').style.color = bad ? '#ff8a8a' : ''; };
  try { $('wsurl').value = localStorage.getItem('race-wsurl') || ''; } catch (e) {}
  const code = () => String(Math.floor(1000 + Math.random() * 9000));
  const info = document.createElement('div'); info.id = 'netinfo'; info.hidden = true; $('game').append(info);
  Net.on('rtt', r => { info.textContent = '🌐 延迟 ' + Math.round(r) + ' ms'; });

  function ready() { $('ondisc').hidden = false; $('onstart').hidden = !host; $('rtcbox').hidden = true; }
  Net.on('open', e => {
    active = true; host = e.slot === 0; peer = null; ready();
    stat(host ? '已连接!等待对手选好赛车…' : '已连接!等房主开始比赛…');
    const c = RaceUI.cfg(); Net.send({ t: 'hi', driver: c.driver, car: c.car });
  });
  Net.on('msg', m => {
    if (m.t === 'hi') { peer = m; stat('对手已就位:' + ((DRIVERS.find(d => d.id === m.driver) || {}).name || '?') + ' · ' + ((CARS.find(c => c.id === m.car) || {}).name || '?') + (host ? '。选好地点和赛道,点“开始联网比赛”' : '。等房主开始')); }
    else if (m.t === 'cfg') { if (!peer) return; RaceUI.apply(m); Net.send({ t: 'ready' }); stat('房主开始了,准备起跑…'); }
    else if (m.t === 'ready') { if (waitReady) { waitReady = false; Net.send({ t: 'go' }); setTimeout(go, Math.min(400, Net.rtt / 2)); } }
    else if (m.t === 'go') go();
    else if (m.t === 's') Race.onNet(m);
  });
  Net.on('peerleft', () => { stat('对手离开了', true); Race.netLost(); info.textContent = '⚠ 对手已断开'; peer = null; });
  Net.on('close', () => { active = false; stat('连接已断开', true); $('onstart').hidden = $('ondisc').hidden = true; Race.netLost(); });
  function go() { if (!peer) return; info.hidden = false; RaceUI.begin({ slot: Net.slot, peers: [{ slot: 1 - Net.slot, driver: peer.driver, car: peer.car }], send: o => Net.send(o) }); }
  function hostStart() {
    if (!peer) { stat('对手还没就位', true); return; }
    const c = RaceUI.cfg(); waitReady = true; Net.send({ t: 'cfg', planet: c.planet, track: c.track }); stat('等对手确认…');
    setTimeout(() => { if (waitReady) { waitReady = false; stat('对手没有回应,请再点一次', true); } }, 6000);
  }
  $('onstart').onclick = hostStart;
  $('ondisc').onclick = () => { Net.close(); active = false; stat('已断开'); $('onstart').hidden = $('ondisc').hidden = true; };
  // ---- 方式一:中转服务器 ----
  async function ws(create) {
    const url = $('wsurl').value.trim(); let room = $('room').value.trim(); if (!url) { stat('请先填服务器地址(wss://…)', true); return; }
    if (create && !room) $('room').value = room = code(); if (!room) { stat('请填房间号', true); return; }
    try { localStorage.setItem('race-wsurl', url); } catch (e) {}
    stat('正在连接…');
    try { const r = await Net.connectWS(url, room); if (r.waiting) stat('房间 ' + room + ' 已创建,把房间号告诉对方,等他加入…'); } catch (e) { stat(String(e), true); }
  }
  $('wscreate').onclick = () => ws(true); $('wsjoin').onclick = () => ws(false);
  // ---- 方式二:直连 ----
  let mode = '';
  $('rtchost').onclick = async () => {
    mode = 'host'; $('rtcbox').hidden = false; $('rtcs1').hidden = false; $('lab2').textContent = '② 把对方发回来的回复码粘贴在这里:'; $('code1').value = '正在生成…'; $('code2').value = ''; stat('正在生成邀请码(约 1–4 秒)…');
    try { $('code1').value = await Net.rtcHost(); stat('邀请码已生成,发给对方,等他把回复码发回来'); } catch (e) { stat('生成失败:' + e, true); }
  };
  $('rtcjoin').onclick = () => { mode = 'join'; $('rtcbox').hidden = false; $('rtcs1').hidden = true; $('lab2').textContent = '① 把房主发来的邀请码粘贴在这里,点“连接”:'; $('code2').value = ''; $('code1').value = ''; stat('粘贴邀请码后点“连接”'); };
  $('go2').onclick = async () => {
    const v = $('code2').value.trim(); if (!v) return;
    try {
      if (mode === 'host') { stat('正在连接…'); await Net.rtcAccept(v); setTimeout(() => { if (!Net.open) stat('还没连上:请确认回复码完整,或换“中转服务器”方式', true); }, 8000); }
      else { stat('正在生成回复码…'); const a = await Net.rtcJoin(v); $('rtcs1').hidden = false; $('code1').value = a; $('lab2').textContent = '(邀请码已接受)'; $('rtcs2').hidden = true; stat('② 把上面的回复码发回给房主,他点“连接”后就接通了'); document.querySelector('#rtcs1 small').textContent = '② 把这段回复码发回给房主:'; }
    } catch (e) { stat('连接码不对或已过期:' + e, true); }
  };
  $('copy1').onclick = async () => { const t = $('code1'); try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); } $('copy1').textContent = '已复制 ✓'; setTimeout(() => $('copy1').textContent = '复制', 1500); };
  return { active: () => active && Net.open, again: () => { if (host) { $('end').hidden = true; hostStart(); } else { const e = document.getElementById('endscore'); e.innerHTML += '<br>⏳ 等房主开始下一局…'; } } };
})();
