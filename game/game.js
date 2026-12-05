/**
 * game/game.js — 角色扮演游戏的界面:选场景/阵营/兵种 → 任务简报 → 游戏(两种视角)→ 结算
 * 包含:三语界面、语音提示(Web Speech)、背景音乐与音效(WebAudio)、键盘与触屏操控
 * 依赖:data.js, engine.js
 */
const LL = ['zh', 'ja', 'en'], $ = id => document.getElementById(id);
let LANG = 'zh'; try { LANG = localStorage.getItem('ts-lang') || ''; } catch (e) {}
if (!LL.includes(LANG)) { const n = (navigator.language || 'zh').toLowerCase(); LANG = n.startsWith('ja') ? 'ja' : n.startsWith('en') ? 'en' : 'zh'; }
const P = a => a[LL.indexOf(LANG)];
const UI = {
  back: ['← 时空漫游', '← 時空めぐり', '← Space-Time Tour'], ttl: ['🎖️ 二战角色扮演', '🎖️ 第二次世界大戦ロールプレイ', '🎖️ WWII Role-Play'],
  intro: ['选择战场、阵营和兵种,驾驶坦克、飞机、军舰或潜艇,完成一次改编自真实历史的任务。游戏是简化的街机玩法,没有血腥画面。', '戦場・陣営・兵科を選び、戦車・航空機・軍艦・潜水艦を操って、史実をもとにしたミッションに挑戦。簡略化されたアーケード風のゲームで、残酷な表現はありません。', 'Pick a theatre, a side and a branch, then command a tank, aircraft, warship or submarine on a mission adapted from real history. Simplified arcade play, with no gore.'],
  s1: ['① 选择战场', '① 戦場を選ぶ', '① Choose a theatre'], s2: ['② 选择阵营', '② 陣営を選ぶ', '② Choose a side'], s3: ['③ 选择兵种', '③ 兵科を選ぶ', '③ Choose a branch'],
  pick: ['选择', '選ぶ', 'Select'], sideHint: ['你将扮演这一方', 'この陣営として戦う', 'You will play this side'], start: ['▶ 开始任务', '▶ ミッション開始', '▶ Start mission'], read: ['🔊 朗读简介', '🔊 あらすじを読み上げ', '🔊 Read aloud'], goBack: ['← 返回', '← 戻る', '← Back'],
  obj: ['任务目标', '任務目標', 'Objective'], veh: ['你的载具', 'あなたの兵器', 'Your vehicle'], wp: ['武器', '武器', 'Weapons'], ctl: ['操作方法', '操作方法', 'Controls'],
  ctlKey: ['键盘:W/S 前进后退(飞机:加速/减速) · A/D 转向 · 空格 主武器 · B 副武器 · E 特殊 · V 切换视角 · P 暂停 · M 静音。炮塔和机炮会自动瞄准附近的敌人。', 'キーボード:W/S 前進・後退(航空機は加速・減速)、A/D 旋回、スペース 主武器、B 副武器、E 特殊、V 視点切替、P 一時停止、M ミュート。砲塔や機関砲は近くの敵を自動で狙います。', 'Keyboard: W/S forward/back (planes: faster/slower), A/D turn, Space main weapon, B secondary, E special, V switch view, P pause, M mute. Turrets and guns auto-aim at nearby enemies.'],
  ctlTouch: ['触屏:左下摇杆移动,右侧按钮开火/副武器/特殊/切换视角。', 'タッチ:左下のスティックで移動、右のボタンで射撃・副武器・特殊・視点切替。', 'Touch: left stick to move; right buttons for fire, secondary, special and view.'],
  sp: { repair: ['修理(限次数)', '修理(回数制限)', 'Repair (limited)'], boost: ['加速', 'ブースト', 'Boost'], dive: ['下潜 / 上浮', '潜航 / 浮上', 'Dive / Surface'] },
  none: ['—', '—', '—'], auto: ['自动', '自動', 'auto'],
  goal: ['目标', '目標', 'Goal'], hp: ['耐久', '耐久', 'HP'], paused: ['已暂停', '一時停止', 'Paused'], resume: ['继续', '再開', 'Resume'], quit: ['退出任务', 'ミッション終了', 'Quit mission'], retry: ['再来一次', 'もう一度', 'Try again'], menu: ['换个任务', '別のミッション', 'Other missions'],
  win: ['任务完成!', 'ミッション達成!', 'Mission accomplished!'], lose: ['任务失败', 'ミッション失敗', 'Mission failed'], viewTop: ['🗺 俯视', '🗺 俯瞰', '🗺 Top'], viewFp: ['👁 第一人称', '👁 一人称', '👁 Cockpit'],
  why: { hp: ['你的载具被击毁了。', 'あなたの兵器が撃破されました。', 'Your vehicle was destroyed.'], base: ['城市被炸毁了。', '都市が破壊されました。', 'The city was destroyed.'], merch: ['商船损失过多。', '商船の損失が多すぎました。', 'Too many merchant ships were lost.'] },
  hist: ['历史上', '史実では', 'In history'], peace: ['战争给人们带来了巨大的苦难。学习历史,是为了更加珍惜和平。', '戦争は人々に大きな苦しみをもたらしました。歴史を学ぶのは、平和の大切さを知るためです。', 'War brought immense suffering. We study history to value peace all the more.'],
  stat: ['用时', '所要時間', 'Time'], acc: ['命中率', '命中率', 'Accuracy'], best: ['最好成绩', '最高成績', 'Best'], voice: ['语音', '音声', 'Voice'], music: ['音乐', '音楽', 'Music'], noV: ['(本机没有该语言的语音,仅显示字幕)', '(この端末にこの言語の音声がありません。字幕のみ)', '(No voice for this language on this device; captions only)'], sfx: ['音效', '効果音', 'SFX']
};
// ---------- 语音提示文本 ----------
const HULL = { tank: ['车体', '車体', 'hull'], plane: ['机体', '機体', 'airframe'], ship: ['舰体', '艦体', 'hull'], sub: ['艇体', '艇体', 'hull'] };
const CATN = { tank: ['坦克', '戦車', 'tank'], gun: ['火力点', '火点', 'gun position'], bunker: ['碉堡', 'トーチカ', 'bunker'], aa: ['高射炮', '対空砲', 'AA gun'], fighter: ['敌战斗机', '敵戦闘機', 'enemy fighters'], bomber: ['轰炸机', '爆撃機', 'bombers'], attacker: ['攻击机', '攻撃機', 'attack aircraft'], ship: ['敌舰', '敵艦', 'an enemy ship'], carrier: ['敌方航母', '敵空母', 'an enemy carrier'], merch: ['商船', '商船', 'merchant ships'], uboat: ['潜艇', '潜水艦', 'a submarine'], truck: ['卡车', 'トラック', 'trucks'], parked: ['停放的飞机', '駐機中の航空機', 'parked aircraft'] };
const DIRN = { f: ['前方', '前方', 'Ahead'], l: ['左侧', '左', 'To the left'], r: ['右侧', '右', 'To the right'], b: ['后方', '後方', 'Behind you'] };
const KILLS = [['击毁!', '撃破!', 'Destroyed!'], ['干得漂亮!', 'お見事!', 'Nice shot!'], ['命中目标!', '命中!', 'Target hit!'], ['又一个!', 'もう一つ!', 'Another one down!']];
function line(k, p) {
  const m = p.m || (CUR && CUR.m), V = CUR ? VEH[CUR.m.veh] : null;
  switch (k) {
    case 'start': return P(['任务开始。', 'ミッション開始。', 'Mission start. ']) + P(m.obj) + P(['。', '。', '.']);
    case 'spot': { const c = CATN[p.cat]; if (!c) return ''; return LANG === 'zh' ? P(DIRN[p.dir]) + '发现' + c[0] + '!' : LANG === 'ja' ? P(DIRN[p.dir]) + 'に' + c[1] + '発見!' : P(DIRN[p.dir]) + ': ' + c[2] + '!'; }
    case 'kill': { const q = KILLS[(Math.random() * KILLS.length) | 0], left = p.need - p.n; return P(q) + (left > 0 ? P([' 还差 ' + left + ' 个。', ' あと' + left + '。', ' ' + left + ' to go.']) : ''); }
    case 'half': return P(['任务过半,继续加油!', 'ミッションは半分。その調子!', 'Halfway there, keep going!']);
    case 'low': return P([HULL[V.kind][0] + '受损严重,小心!', HULL[V.kind][1] + 'の損傷が大きい、注意!', 'Heavy damage to your ' + HULL[V.kind][2] + ', be careful!']);
    case 'repair': return P(['正在修理,还剩 ' + p.n + ' 次。', '修理中。残り' + p.n + '回。', 'Repairing. ' + p.n + ' left.']);
    case 'win': return P(['任务完成!干得漂亮!', 'ミッション達成!お見事!', 'Mission accomplished! Well done!']);
    case 'lose': return P(['任务失败,再试一次吧。', 'ミッション失敗。もう一度挑戦しよう。', 'Mission failed. Try again.']);
    case 'merch': return P(['商船被击沉了!', '商船が沈められた!', 'A merchant ship was sunk!']);
    case 'base': return P(['城市遭到轰炸!', '都市が爆撃された!', 'The city is under bombing!']);
    case 'launchS': return P(['攻击机出动!', '攻撃隊、発進!', 'Strike aircraft away!']);
    case 'launchF': return P(['战斗机升空!', '戦闘機、発進!', 'Fighters launching!']);
    case 'dive': return P(['下潜!', '潜航!', 'Diving!']);
    case 'surface': return P(['上浮!', '浮上!', 'Surfacing!']);
    case 'dc': return P(['敌舰在投深水炸弹!', '敵艦が爆雷を投下!', 'Depth charges incoming!']);
    case 'wave': return P(['新的敌人出现了!', '新たな敵が出現!', 'New enemies approaching!']);
    case 'edge': return P(['离战场太远了,快返回!', '戦場から離れすぎ、戻れ!', 'Too far from the battle, turn back!']);
    case 'boost': return P(['加速!', 'ブースト!', 'Boost!']);
  } return '';
}
// ---------- 状态 ----------
let CUR = null, sel = { sc: null, side: null }, running = false, paused = false, last = 0, hudT = 0, tStart = 0;
const inp = { x: 0, y: 0, fire: false, alt: false, spPress: false };
const keys = new Set();
const STAR = id => { try { return +(JSON.parse(localStorage.getItem('ww-best') || '{}')[id] || 0); } catch (e) { return 0; } };
const saveStar = (id, n) => { try { const o = JSON.parse(localStorage.getItem('ww-best') || '{}'); if ((o[id] || 0) < n) o[id] = n; localStorage.setItem('ww-best', JSON.stringify(o)); } catch (e) {} };
const mid = m => m.sc + m.side + m.br;
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function findM(sc, side, br) { return MISSIONS.find(m => m.sc === sc && m.side === side && m.br === br); }
// ---------- 界面 ----------
const screens = ['s-scen', 's-side', 's-branch', 's-brief', 's-play'];
function show(id) { screens.forEach(s => $(s).hidden = s !== id); $('intro').hidden = id !== 's-scen'; window.scrollTo(0, 0); if (id !== 's-play') { running = false; stopBgm(); } }
function card(parent, cls, html, onclick) { const d = document.createElement('button'); d.className = 'cd ' + cls; d.innerHTML = html; d.onclick = onclick; parent.append(d); return d; }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function buildMenus() {
  document.documentElement.lang = LANG; document.title = P(UI.ttl).replace(/^\S+\s/, '');
  $('back').textContent = P(UI.back); $('ttl').textContent = P(UI.ttl); $('intro').textContent = P(UI.intro);
  document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === LANG));
  $('h1').textContent = P(UI.s1); $('h2').textContent = P(UI.s2); $('h3').textContent = P(UI.s3);
  const g1 = $('g1'); g1.innerHTML = ''; SCEN.forEach(s => card(g1, 'big', '<div class="ic">' + s.ico + '</div><h3>' + esc(P(s.t)) + '</h3><p>' + esc(P(s.d)) + '</p>', () => { sel.sc = s.id; buildMenus(); show('s-side'); }));
  const g2 = $('g2'); g2.innerHTML = ''; if (sel.sc) { const sc = SCEN.find(s => s.id === sel.sc); ['A', 'B'].forEach(sd => { const F = FAC[sc.sides[sd]]; card(g2, 'big side', '<div class="flag" style="background:' + F.c + ';border-color:' + F.d + '"></div><h3>' + esc(P(F.n)) + '</h3><p>' + esc(P(UI.sideHint)) + '</p>', () => { sel.side = sd; buildMenus(); show('s-branch'); }); }); $('h2').textContent = P(UI.s2) + ' · ' + P(sc.t); }
  const g3 = $('g3'); g3.innerHTML = ''; if (sel.sc && sel.side) ['army', 'navy', 'air'].forEach(br => { const m = findM(sel.sc, sel.side, br), V = VEH[m.veh]; card(g3, 'big', '<div class="ic">' + BRANCH[br].ico + '</div><h3>' + esc(P(BRANCH[br].n)) + ' · ' + esc(P(V.n)) + '</h3><p>' + esc(P(m.t)) + '</p><p class="st">' + stars(STAR(mid(m))) + '</p>', () => { openBrief(m); }); });
  if (CUR && !$('s-brief').hidden) fillBrief(CUR.m);
}
function openBrief(m) { CUR = { m }; fillBrief(m); show('s-brief'); }
function fillBrief(m) {
  const V = VEH[m.veh], F = FAC[SCEN.find(s => s.id === m.sc).sides[m.side]];
  const wn = w => w ? P(w.n) : P(UI.none);
  const sp = P(UI.sp[V.sp.k]);
  $('bt').textContent = P(m.t); $('bd').textContent = m.date + ' · ' + P(F.n) + ' · ' + P(BRANCH[m.br].n);
  $('bb').textContent = P(m.brief); $('bo').textContent = P(m.obj);
  $('bv').innerHTML = '<b>' + esc(P(V.n)) + '</b> · ' + P(UI.hp) + ' ' + V.hp + '<br>' + P(UI.wp) + ':' + esc(wn(V.w1)) + ' / ' + esc(wn(V.w2)) + (V.auto ? ' / ' + esc(P(V.auto.n)) + '(' + P(UI.auto) + ')' : '') + ' / ' + esc(sp);
  $('bc').textContent = P(UI.ctlKey) + ' ' + P(UI.ctlTouch);
  $('lo').textContent = P(UI.obj); $('lv').textContent = P(UI.veh); $('lc').textContent = P(UI.ctl);
  $('bstart').textContent = P(UI.start); $('bread').textContent = P(UI.read); $('bbk').textContent = P(UI.goBack); $('bbest').textContent = P(UI.best) + ' ' + stars(STAR(mid(m)));
}
$('bbk').onclick = () => show('s-branch'); document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.go === 's-scen') sel = { sc: null, side: null }; buildMenus(); show(b.dataset.go); });
$('bread').onclick = () => { initAudio(); speak(P(CUR.m.t) + '。' + P(CUR.m.brief) + P(CUR.m.obj), true); };
$('bstart').onclick = () => { initAudio(); cancelSpeech(); startGame(CUR.m); };
// ---------- 语音 ----------
let voices = [], speaking = 0, voiceOn = true, capT = null;
function loadVoices() { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; }
if (window.speechSynthesis) { speechSynthesis.onvoiceschanged = loadVoices; loadVoices(); }
function cancelSpeech() { try { speechSynthesis.cancel(); } catch (e) {} speaking = 0; }
function pickVoice() { const L = voices.filter(v => v.lang.toLowerCase().startsWith(LANG)); try { const sv = localStorage.getItem('voice_' + LANG); const f = sv && L.find(v => v.name === sv); if (f) return f; } catch (e) {} return L.sort((a, b) => b.localService - a.localService)[0] || null; }
function speak(t, force, prio) {
  if (!t || !window.speechSynthesis || (!voiceOn && !force)) return; const v = pickVoice(); if (!v) return;
  if (speechSynthesis.speaking && !force && !(prio > speaking)) return; try { speechSynthesis.cancel(); } catch (e) {}
  const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 1.05; speaking = prio || 0; u.onend = () => { speaking = 0; }; u.onerror = () => { speaking = 0; }; window._u = u; speechSynthesis.speak(u);
}
function caption(t) { const c = $('cap'); c.textContent = t; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), 3600); }
// ---------- 音频(音乐 + 音效)----------
let actx = null, master = null, bgmOn = true, sfxOn = true, bgmTimer = null, bstep = 0, bnext = 0, noiseBuf = null;
function initAudio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = 0.9; master.connect(actx.destination); const n = actx.sampleRate * 1; noiseBuf = actx.createBuffer(1, n, actx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } catch (e) { actx = null; } } if (actx && actx.state === 'suspended') actx.resume(); }
const THEMES = {
  ALL: { root: 261.6, sc: [0, 2, 4, 5, 7, 9, 11], bpm: 108, wave: 'triangle', m: [[0, 2, 4, 2, 4, 5, 4, -1], [5, 4, 2, 0, 2, 4, 0, -1], [0, 2, 4, 2, 4, 5, 7, -1], [7, 5, 4, 2, 4, 2, 0, -1]], drum: 'snare' },
  GER: { root: 220, sc: [0, 2, 3, 5, 7, 8, 10], bpm: 100, wave: 'sawtooth', m: [[0, 0, 2, 0, 4, 3, 2, -1], [5, 4, 3, 2, 3, 2, 0, -1], [0, 0, 2, 0, 4, 5, 4, -1], [4, 3, 2, 1, 2, 0, 0, -1]], drum: 'snare' },
  SOV: { root: 293.7, sc: [0, 2, 3, 5, 7, 8, 11], bpm: 92, wave: 'triangle', m: [[0, 2, 3, 2, 0, -1, 4, 3], [4, 3, 2, 3, 0, -1, 0, -1], [0, 2, 3, 5, 4, 3, 2, -1], [3, 2, 1, 0, 1, -1, 0, -1]], drum: 'kick', drone: true },
  USA: { root: 196, sc: [0, 2, 4, 5, 7, 9, 11], bpm: 120, wave: 'square', m: [[0, 0, 2, 4, 4, 2, 4, 5], [7, 5, 4, 2, 4, 2, 0, -1], [0, 2, 4, 7, 7, 5, 4, 2], [4, 2, 0, 2, 4, 5, 7, -1]], drum: 'snare' },
  JPN: { root: 293.7, sc: [0, 1, 5, 7, 8], bpm: 80, wave: 'triangle', m: [[0, 2, 3, 2, 1, 0, -1, -1], [3, 2, 1, 0, 1, 2, -1, -1], [0, 1, 2, 3, 4, 3, 2, -1], [4, 3, 2, 1, 0, -1, -1, -1]], drum: 'taiko', drone: true }
};
function tone(f, t, d, v, wave) { const o = actx.createOscillator(), g = actx.createGain(); o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0003, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05); }
function noise(t, d, v, f, type) { const s = actx.createBufferSource(); s.buffer = noiseBuf; const fl = actx.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.value = f; const g = actx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); }
function startBgm(fac) {
  stopBgm(); if (!actx || !bgmOn) return; const T = THEMES[fac] || THEMES.ALL; bstep = 0; bnext = actx.currentTime + 0.15; const eighth = 60 / T.bpm / 2;
  const freq = d => T.root * Math.pow(2, (T.sc[((d % T.sc.length) + T.sc.length) % T.sc.length] + 12 * Math.floor(d / T.sc.length)) / 12);
  bgmTimer = setInterval(() => {
    while (bnext < actx.currentTime + 0.5) {
      const bar = Math.floor(bstep / 8) % 4, st = bstep % 8, note = T.m[bar][st];
      if (note >= 0) tone(freq(note) * 2, bnext, eighth * (T.wave === 'triangle' && T.drum === 'taiko' ? 3.2 : 1.6), 0.05, T.wave);
      if (st === 0 || st === 4) { tone(freq(st === 0 ? 0 : 4) / 2, bnext, eighth * 3, 0.07, 'sine'); }
      if (T.drone && st === 0) tone(T.root / 2, bnext, eighth * 8, 0.035, 'sine');
      if (T.drum === 'snare') { if (st === 2 || st === 6) noise(bnext, 0.09, 0.09, 1800, 'bandpass'); if (st === 0 || st === 4) noise(bnext, 0.07, 0.07, 160); }
      else if (T.drum === 'kick') { if (st === 0 || st === 3 || st === 4) noise(bnext, 0.12, 0.1, 140); if (st === 6) noise(bnext, 0.08, 0.06, 1500, 'bandpass'); }
      else { if (st === 0 || st === 4) { tone(90, bnext, 0.5, 0.12, 'sine'); noise(bnext, 0.25, 0.06, 200); } }
      bnext += eighth; bstep++;
    }
  }, 120);
}
function stopBgm() { clearInterval(bgmTimer); bgmTimer = null; }
let lastMg = 0;
function sfx(name, dist) {
  if (!actx || !sfxOn) return; const v = Math.max(0.04, 1 - dist / 1100) * 0.5, t = actx.currentTime;
  if (name === 'mg') { if (t - lastMg < 0.045) return; lastMg = t; noise(t, 0.05, v * 0.5, 2500, 'bandpass'); }
  else if (name === 'cannon') { noise(t, 0.28, v * 0.9, 600); tone(110, t, 0.2, v * 0.6, 'sine'); }
  else if (name === 'torp') { noise(t, 0.4, v * 0.5, 900, 'bandpass'); }
  else if (name === 'boom') { noise(t, 0.7, v * 1.0, 420); tone(70, t, 0.5, v * 0.7, 'sine'); }
  else if (name === 'hit') { noise(t, 0.18, 0.4, 300); tone(140, t, 0.12, 0.3, 'square'); }
  else if (name === 'bomb') { tone(900, t, 0.5, v * 0.2, 'sine'); }
  else if (name === 'launch') { tone(300, t, 0.5, 0.18, 'sawtooth'); noise(t, 0.6, 0.15, 800, 'bandpass'); }
  else if (name === 'repair') { tone(660, t, 0.15, 0.15, 'triangle'); tone(880, t + 0.12, 0.2, 0.15, 'triangle'); }
}
// ---------- 游戏 ----------
const cv = $('cv'), cx = cv.getContext('2d');
let CW = 800, CH = 450, DPR = 1;
function resize() { const st = $('stage'), r = st.getBoundingClientRect(); DPR = Math.min(2, window.devicePixelRatio || 1); CW = Math.max(300, Math.round(r.width)); CH = Math.max(200, Math.round(r.height)); cv.width = CW * DPR; cv.height = CH * DPR; cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; }
window.addEventListener('resize', resize);
const CBK = {
  say(k, p, prio) { p = p || {}; const t = line(k, p); if (!t) return; caption(t); speak(t, false, prio || 0); },
  sfx,
  end(res) { setTimeout(() => finish(res), res === 'win' ? 1400 : 1200); }
};
function startGame(m) {
  CUR = { m }; show('s-play'); resize(); Engine.start(m, CBK); Engine.setView(localStorage.getItem('ww-view') === 'fp' ? 'fp' : 'top');
  const V = VEH[m.veh]; paused = false; running = true; last = performance.now(); tStart = performance.now(); $('ov').hidden = true; $('pause').hidden = true;
  $('bF').textContent = '🔥 ' + P(V.w1.n); $('bA').textContent = V.w2 ? '💥 ' + P(V.w2.n) : ''; $('bA').hidden = !V.w2; $('bS').textContent = '⚙ ' + P(UI.sp[V.sp.k]); $('bV').textContent = P(Engine.S.view === 'fp' ? UI.viewTop : UI.viewFp);
  $('gt').textContent = P(m.t); startBgm(SCEN.find(s => s.id === m.sc).sides[m.side]); updHud(true);
  requestAnimationFrame(loop);
}
function finish(res) {
  running = false; stopBgm(); const S = Engine.S, m = CUR.m, ok = res === 'win', hpf = S.p.hp / S.p.maxhp; const n = ok ? (hpf >= 0.6 ? 3 : hpf >= 0.3 ? 2 : 1) : 0; if (ok) saveStar(mid(m), n);
  const why = res.startsWith('lose:') ? P(UI.why[res.slice(5)] || UI.why.hp) : '';
  const t = Math.round(S.t), acc = S.stats.shots ? Math.round(S.stats.hits / S.stats.shots * 100) : 0;
  $('ov').hidden = false; $('ovt').textContent = ok ? P(UI.win) : P(UI.lose); $('ovt').className = ok ? 'ok' : 'bad';
  $('ovs').innerHTML = (ok ? '<div class="stars">' + stars(n) + '</div>' : '<div>' + esc(why) + '</div>') + '<div>' + P(UI.stat) + ' ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + ' · ' + P(UI.acc) + ' ' + acc + '%</div>';
  $('ovh').innerHTML = '<b>' + P(UI.hist) + '</b> ' + esc(P(m.hist)) + '<br><i>' + esc(P(UI.peace)) + '</i>';
  $('ovr').textContent = P(UI.retry); $('ovm').textContent = P(UI.menu);
  if (!sfxOn || !actx) return; if (ok) { const t0 = actx.currentTime; [0, 4, 7, 12].forEach((s, i) => tone(392 * Math.pow(2, s / 12), t0 + i * 0.18, 0.5, 0.12, 'triangle')); } else { const t0 = actx.currentTime; [0, -3, -7].forEach((s, i) => tone(330 * Math.pow(2, s / 12), t0 + i * 0.3, 0.6, 0.1, 'triangle')); }
}
$('ovr').onclick = () => startGame(CUR.m); $('ovm').onclick = () => { cancelSpeech(); buildMenus(); show('s-branch'); };
$('pres').onclick = () => setPause(false); $('pq').onclick = () => { setPause(false); running = false; cancelSpeech(); buildMenus(); show('s-branch'); };
function setPause(v) { if (!running) return; paused = v; $('pause').hidden = !v; $('pt').textContent = P(UI.paused); $('pres').textContent = P(UI.resume); $('pq').textContent = P(UI.quit); if (v) { stopBgm(); cancelSpeech(); } else { startBgm(SCEN.find(s => s.id === CUR.m.sc).sides[CUR.m.side]); last = performance.now(); requestAnimationFrame(loop); } }
function toggleView() { const S = Engine.S; if (!S) return; const v = S.view === 'fp' ? 'top' : 'fp'; Engine.setView(v); try { localStorage.setItem('ww-view', v); } catch (e) {} $('bV').textContent = P(v === 'fp' ? UI.viewTop : UI.viewFp); }
function updHud(force) {
  const S = Engine.S; if (!S) return; const p = S.p, m = S.m; $('hpb').style.width = Math.max(0, p.hp / p.maxhp * 100) + '%'; $('hpb').className = p.hp / p.maxhp > 0.5 ? '' : p.hp / p.maxhp > 0.25 ? 'mid' : 'low';
  $('gl').textContent = P(UI.goal) + ' ' + Math.min(S.goalN, m.goal.n) + ' / ' + m.goal.n + (m.loseMerch ? '  ·  ⚓ ' + S.merchLost + '/' + (m.loseMerch - 1) : '') + (S.base ? '  ·  🏙 ' + Math.max(0, Math.round(S.base.hp)) + '%' : '');
  const t = Math.round(S.t); $('gtm').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  const V = S.V; $('bF').style.setProperty('--cd', (Math.max(0, p.cd) / V.w1.cd * 100 || 0) + '%'); if (V.w2) $('bA').style.setProperty('--cd', (Math.max(0, p.cd2) / V.w2.cd * 100 || 0) + '%');
  $('bS').style.setProperty('--cd', (V.sp.k === 'boost' ? Math.max(0, p.spCd) / 10 * 100 : V.sp.k === 'dive' ? Math.max(0, p.diveCd) / 2.5 * 100 : 0) + '%'); $('bS').classList.toggle('on', p.dived || p.boost > 0); $('spn').textContent = V.sp.k === 'repair' ? p.spN : (V.sp.k === 'dive' ? (p.dived ? '▼' : '▲') : '');
}
function loop(now) {
  if (!running || paused) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
  inp.x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + joy.x; inp.y = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) + joy.y; inp.x = Math.max(-1, Math.min(1, inp.x)); inp.y = Math.max(-1, Math.min(1, inp.y));
  inp.fire = keys.has(' ') || tf.F; inp.alt = keys.has('b') || keys.has('shift') || tf.A;
  Engine.update(dt, inp);
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); Engine.render(cx, CW, CH); Engine.renderRadar(cx, CW - 62, 112, 52);
  hudT -= dt; if (hudT <= 0) { hudT = 0.12; updHud(); }
  requestAnimationFrame(loop);
}
// ---------- 输入 ----------
document.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ($('s-play').hidden) return; if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (e.repeat) { return; } keys.add(k); if (k === 'e') inp.spPress = true; if (k === 'v') toggleView(); if (k === 'p') setPause(!paused); if (k === 'm') { bgmOn = !bgmOn; sfxOn = bgmOn; $('snd').textContent = bgmOn ? '🔊' : '🔇'; if (bgmOn) startBgm(SCEN.find(s => s.id === CUR.m.sc).sides[CUR.m.side]); else stopBgm(); } });
document.addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); window.addEventListener('blur', () => keys.clear());
const joy = { x: 0, y: 0 }, tf = { F: false, A: false };
(function () { const j = $('joy'), kn = $('knob'); let id = null; const set = (e) => { const r = j.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const d = Math.hypot(dx, dy); if (d > R) { dx = dx / d * R; dy = dy / d * R; } kn.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; joy.x = dx / R; joy.y = -dy / R; if (Math.abs(joy.x) < 0.12) joy.x = 0; if (Math.abs(joy.y) < 0.12) joy.y = 0; };
  j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); set(e); e.preventDefault(); }); j.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); }); const end = e => { if (e.pointerId === id) { id = null; joy.x = joy.y = 0; kn.style.transform = ''; } }; j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end); })();
function hold(el, key) { el.addEventListener('pointerdown', e => { tf[key] = true; el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }); const up = () => { tf[key] = false; el.classList.remove('down'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
hold($('bF'), 'F'); hold($('bA'), 'A'); $('bS').addEventListener('pointerdown', e => { inp.spPress = true; e.preventDefault(); }); $('bV').onclick = toggleView; $('bP').onclick = () => setPause(!paused);
$('snd').onclick = () => { initAudio(); bgmOn = !bgmOn; sfxOn = bgmOn; $('snd').textContent = bgmOn ? '🔊' : '🔇'; if (bgmOn) startBgm(SCEN.find(s => s.id === CUR.m.sc).sides[CUR.m.side]); else stopBgm(); };
$('vc').onclick = () => { voiceOn = !voiceOn; $('vc').textContent = voiceOn ? '🗣' : '🤐'; if (!voiceOn) cancelSpeech(); };
document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { LANG = b.dataset.l; try { localStorage.setItem('ts-lang', LANG); } catch (e) {} buildMenus(); if (running) { const V = VEH[CUR.m.veh]; $('bF').textContent = '🔥 ' + P(V.w1.n); $('bA').textContent = V.w2 ? '💥 ' + P(V.w2.n) : ''; $('bS').textContent = '⚙ ' + P(UI.sp[V.sp.k]); $('gt').textContent = P(CUR.m.t); } });
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
new ResizeObserver(() => { if (!$('s-play').hidden) resize(); }).observe($('stage'));
buildMenus(); show('s-scen');
window.GAME = { startGame, Engine, inp, openBrief, MISSIONS };
