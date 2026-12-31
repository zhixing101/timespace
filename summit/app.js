/**
 * summit/app.js — 播放器:一句一句往下走、朗读、大屏幕翻页、人物上下台、自动导播、时间轴
 * 依赖:voice.js, slides.js, hall.js, data.js(SUMMIT)。提供(全局,调试 / 测试用):SM
 * 时间轴由“拍子”组成:in 上台 | line 一句话 | out 下台鼓掌 | seat 圆桌就座;每拍的长度按当前语言估计,朗读没读完会等。
 */
(() => {
  const D = SUMMIT, $ = id => document.getElementById(id), LL = ['zh', 'ja', 'en'], cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, q = new URLSearchParams(location.search);
  let lang = q.get('lang') || ''; try { lang = lang || localStorage.getItem('ts-lang') || ''; } catch (e) {} if (!LL.includes(lang)) { const n = (navigator.language || 'zh').toLowerCase(); lang = LL.find(l => n.startsWith(l)) || 'zh'; }
  const pick = a => a == null ? '' : typeof a === 'string' ? a : a[LL.indexOf(lang)] || a[0], coarse = matchMedia('(pointer: coarse)').matches;
  const UI = {
    back: ['← 返回', '← 戻る', '← Back'], agenda: ['议程', '議事', 'Agenda'], about: ['说明', '説明', 'About'], auto: ['自动导播', '自動中継', 'Auto'], seat: ['观众席', '観客席', 'Seat'], close: ['讲者近景', '登壇者', 'Speaker'], screen: ['大屏幕', 'スクリーン', 'Screen'], wide: ['全景', '全景', 'Hall'], podium: ['台上视角', '壇上から', 'On stage'], fwd: ['往前坐', '前へ', 'Closer'], bwd: ['往后坐', '後ろへ', 'Back'],
    full: ['全屏', '全画面', 'Full screen'], hint: ['拖动转镜头,滚轮缩放 · 空格暂停 · ← → 上一句 / 下一句', 'ドラッグで視点、ホイールで拡大 · スペースで一時停止 · ← → で前後の発言', 'Drag to look, scroll to zoom · Space to pause · ← → previous / next line'],
    on: ['🔊 朗读开', '🔊 音声あり', '🔊 Voice on'], off: ['🔇 朗读关', '🔇 音声なし', '🔇 Voice off'], enter: ['▶ 进入会场', '▶ 会場に入る', '▶ Enter the hall'], gate: ['声音由浏览器朗读,可随时切换中文、日语、英语', '音声はブラウザの読み上げです。中国語・日本語・英語をいつでも切り替えられます', 'Voices are read by your browser; switch between Chinese, Japanese and English at any time'],
    sim: ['示意', 'イメージ', 'illustrative'], rep: ['据报道转述', '報道より要約', 'paraphrased from reports'], bg: ['背景', '背景', 'background'], none: ['这个浏览器不能朗读,请看字幕', 'このブラウザは読み上げに対応していません。字幕をご覧ください', 'This browser cannot read aloud; please follow the subtitles'], novoice: ['设备上没有这种语言的声音,请看字幕', 'この言語の音声が端末にありません。字幕をご覧ください', 'No voice for this language on this device; please follow the subtitles'], tap: ['点一下画面就有声音', '画面をタップすると音声が出ます', 'Tap the page to turn on the voice'], fast: ['2 倍以上不朗读', '2倍を超えると読み上げなし', 'No voice above 2×'], vo: ['旁白', 'ナレーション', 'Narration']
  }, ui = k => pick(UI[k]);

  /* ==================== 拍子 ==================== */
  const HOSTW = 3.4, CUES = [], SEG = D.segs; let total = 0;
  SEG.forEach((s, si) => {
    let slide = null, b = null, m = null, came = false; s.i0 = CUES.length; const push = c => CUES.push(Object.assign({ si, s, slide, b, m }, c)); if (s.kind === 'panel') { slide = s.slide || null; push({ k: 'seat', slide }); came = true; }
    s.lines.forEach(l => { const host = l.w === s.host && s.kind !== 'panel'; if (l.w && !host && !came && s.kind === 'talk') { came = true; push({ k: 'in', w: l.w }); } if (l.sl) { slide = l.sl; b = m = null; } if (l.b != null) { b = l.b; m = Math.max(m == null ? -1 : m, b); } push({ k: 'line', l, w: l.w, slide, b, m, fresh: !!l.sl }); });
    if (s.kind === 'talk' || s.kind === 'panel' || s.clap) push({ k: 'out', w: s.kind === 'talk' ? [...s.lines].reverse().find(l => l.w && l.w !== s.host).w : null }); s.i1 = CUES.length;
  });
  function retime() { let t = 0; CUES.forEach(c => { c.t0 = t; c.dur = c.k === 'line' ? VOICE.dur(pick(c.l.s), lang) + 0.45 : c.k === 'in' ? 4.2 : c.k === 'seat' ? 3.2 : 4.6; t += c.dur; }); total = t; }
  retime();

  const st = { i: 0, u: 0, t: 0, playing: false, rate: 1, sound: true, view: 'auto', yaw: 0, pitch: 0, zoom: 1, row: 4, col: 15, slideT: 0 };
  { const v = q.get('view'), s = SEG.findIndex(s => s.id === q.get('seg')); if (['seat', 'close', 'screen', 'wide', 'podium', 'crowd', 'panel', 'mid'].includes(v)) st.view = v; if (s >= 0) st.i = Math.min(SEG[s].i0 + (+q.get('line') || 0), CUES.length - 1); }
  const cue = () => CUES[st.i], now = () => cue().t0 + Math.min(st.u, cue().dur);

  /* ==================== 往前走 ==================== */
  let spoken = -1;
  function enter(i, u) { VOICE.stop(); spoken = -1; const a = CUES[st.i], b = CUES[cl(i, 0, CUES.length - 1)]; st.i = cl(i, 0, CUES.length - 1); st.u = u || 0; if (!a || a.slide !== b.slide) st.slideT = 0; if (a !== b) { st.bT = 0; if (b.k === 'out') VOICE.clap(b.dur); } }
  function advance(dt) {
    const c = cue(), talk = c.k === 'line' && st.sound && st.rate <= 2; if (talk && st.playing && spoken !== st.i && st.u < 0.6) { spoken = st.i; VOICE.say(pick(c.l.s), lang, tone(c.w), st.rate); }
    if (!st.playing) return; st.u += dt * st.rate; const v = spoken === st.i && talk;
    if (v && VOICE.heard && VOICE.done && st.u < c.dur - 0.4) st.u = c.dur - 0.4;                       // 读得比估计快:直接进到句尾
    if (st.u >= c.dur - 0.4 && v && VOICE.wait) st.u = c.dur - 0.4;                                       // 读得慢:等读完
    if (st.u >= c.dur) { if (st.i >= CUES.length - 1) { st.u = c.dur; st.playing = false; buttons(); } else enter(st.i + 1, 0); }
  }
  const tone = id => { const p = D.people[id]; if (!p) return { v: 0, p: 1 }; return p.tone || (p.tone = { v: Object.keys(D.people).indexOf(id), p: [1, 0.86, 1.12, 0.94, 1.05, 0.8][Object.keys(D.people).indexOf(id) % 6] }); };
  function seek(t) { t = cl(t, 0, total - 0.01); let i = CUES.length - 1; while (i > 0 && CUES[i].t0 > t) i--; enter(i, CUES[i].k === 'line' ? 0 : t - CUES[i].t0); }
  const goLine = d => { let i = st.i + d; while (i > 0 && i < CUES.length - 1 && CUES[i].k !== 'line') i += d; enter(i, 0); }, goSeg = d => { const s = cue().si; enter(SEG[cl(d < 0 && st.i > SEG[s].i0 + 1 ? s : s + d, 0, SEG.length - 1)].i0, 0); };

  /* ==================== 台上的人 ==================== */
  const A = {}, act = id => A[id] || (A[id] = HALL.actor(id, D.people[id].look)), OFFR = { x: 10.6, z: -3.6 }, OFFL = { x: -10.6, z: -3.4 };
  const GL = ['lectern', 'open', 'right', 'lectern', 'left', 'count', 'open', 'close'], GH = ['card', 'micopen', 'card'], GS = ['sitmic', 'sitopen', 'sitopen', 'sitmic'];
  function walk(a, from, to, k, faceEnd) { const dx = to.x - from.x, dz = to.z - from.z, w = k < 0.86; a.x = mix(from.x, to.x, Math.min(1, k / 0.86)); a.z = mix(from.z, to.z, Math.min(1, k / 0.86)); a.walk = w ? 1 : 0; const y = Math.atan2(dx, dz); a.yaw = w ? y : mix(y, faceEnd, sm((k - 0.86) / 0.14)); a.gest = 'rest'; }
  function stage() {
    const c = cue(), s = c.s, k = st.u / c.dur, on = new Set(), nx = CUES[st.i + 1], POD = { x: HALL.POD.x, z: HALL.POD.z - 0.44 }, HP = HALL.HOST, base = a => { a.sit = 0; a.y = HALL.SY; a.walk = 0; a.talk = 0; a.mouth = [0, 0]; a.mic = 0; a.card = 0; a.look = [0, 0]; a.gest = 'rest'; a.smile = 0.25; }; HALL.chairs(s.kind === 'panel' ? s.who.length : 0);
    const speak = a => { const p = cl(st.u / (c.dur - 0.45), 0, 1); a.talk = 1; a.mouth = st.playing || st.u > 0 ? VOICE.mouth(pick(c.l.s), lang, p) : [0, 0]; }, beat = Math.floor(st.u / 2.7) + st.i * 3;
    if (s.kind === 'panel') s.who.forEach((id, j) => { const a = act(id), p = HALL.seatAt(j, s.who.length); base(a); on.add(id); a.sit = 1; a.x = p.x; a.z = p.z; a.yaw = p.yaw; a.mic = 1; a.gest = 'sit'; const w = c.k === 'line' ? s.who.indexOf(c.w) : -1; if (c.k === 'out') { a.gest = 'clap'; a.mic = 0; a.smile = 0.7; } else if (w === j) { speak(a); a.gest = GS[beat % 4]; const tgt = s.who.indexOf(s.host); a.look = [cl(((st.i + Math.floor(st.u / 4)) % 3 === 0 && tgt !== j ? tgt - j : 0) * 0.3 - p.yaw * 0.3, -0.8, 0.8), 0]; } else if (w >= 0) a.look = [cl((w - j) * 0.35, -0.85, 0.85), 0]; });
    else {
      const sp = s.kind === 'talk' ? CUES.slice(s.i0, s.i1).find(x => x.k === 'in') : null, ii = sp ? CUES.indexOf(sp) : -1;
      if (sp && st.i >= ii) { const a = act(sp.w); base(a); on.add(sp.w); if (c.k === 'in') walk(a, OFFR, POD, k, -0.16); else if (c.k === 'out') { if (k < 0.38) { a.x = POD.x; a.z = POD.z; a.yaw = -0.1; a.smile = 0.8; a.look = [0, 0.3 * Math.sin(k / 0.38 * Math.PI)]; } else walk(a, POD, OFFR, (k - 0.38) / 0.62 * 0.86, 1.6); } else { a.x = POD.x; a.z = POD.z; a.yaw = -0.16; a.gest = 'lectern'; if (c.w === sp.w) { speak(a); const turn = (c.fresh || c.l.b != null) && st.u > 0.3 && st.u < 2.6; a.gest = turn ? 'point' : GL[beat % GL.length]; a.look = turn ? [-0.7, -0.08] : [Math.sin(st.u * 0.5 + st.i) * 0.34, 0.03]; } } }
      // 主持人:有台词时站在台左;演讲者上台时走下去,上一位下台时走上来
      const h = s.host || (nx && nx.s.host), hl = c.k === 'line' && c.w === s.host && s.host, prev = CUES[st.i - 1], comes = c.k === 'out' && nx && nx.s.host && nx.w === nx.s.host && nx.s.kind !== 'panel';
      if (hl) { const a = act(s.host); base(a); on.add(s.host); a.x = HP.x; a.z = HP.z; a.yaw = 0.14; a.mic = 1; a.card = 1; speak(a); a.gest = GH[beat % 3]; if (a.gest === 'micopen') a.card = 0; a.look = [Math.sin(st.u * 0.6) * 0.3, 0.02]; } else if (c.k === 'in' && prev && prev.w === s.host && s.host) { const a = act(s.host); base(a); on.add(s.host); walk(a, HP, OFFL, k * 0.86 * 1.15, 0); a.mic = 1; } else if (comes) { const a = act(nx.s.host); base(a); on.add(nx.s.host); walk(a, OFFL, HP, k, 0.14); a.mic = 1; }
    }
    for (const id in A) A[id].show(on.has(id)); HALL.clap = c.k === 'out' ? sm(k * 6) * sm((1 - k) * 4) : c.k === 'seat' ? sm(k * 6) * sm((1 - k) * 4) * 0.8 : 0;
    const w = c.k === 'line' || c.k === 'in' ? c.w : c.k === 'out' ? c.w : null; return w && on.has(w) ? A[w] : s.kind === 'panel' ? A[s.host] || A[s.who[0]] : [...on].map(i => A[i])[0] || null;
  }

  /* ==================== 大屏幕 ==================== */
  let drawAt = 0, wingK = '', wingAt = 0; const pip = $('pip').getContext('2d'), foot = D.foot;
  function screens(tm) {
    const c = cue(), film = c.slide && c.slide.k === 'film', gap = 1000 / (film ? (coarse ? 15 : 24) : coarse ? 8 : 14); if (tm - drawAt < gap) return; drawAt = tm; const s = c.slide || { k: 'cover', t: D.title, sub: D.sub, tag: D.tag };
    SLIDES.draw(HALL.scr.g, s, { lang, u: st.slideT, b: c.b, m: c.m, lu: st.bT || 0, foot, who: c.k === 'line' ? c.w : null, no: c.s.no ? String(c.s.no).padStart(2, '0') : '' }); HALL.scr.tex.needsUpdate = true; if ($('pip').classList.contains('on')) pip.drawImage(HALL.scr.c, 0, 0, 640, 360);
    if (tm - wingAt > 180) { wingAt = tm; const p = D.people[c.k === 'line' || c.k === 'in' ? c.w : ''], u = st.t; SLIDES.wing(HALL.wings[0].g, 512, 960, { side: -1, lang, u, top: D.date, t: D.title, d: D.venue }); SLIDES.wing(HALL.wings[1].g, 512, 960, { side: 1, lang, u, top: c.s.n, t: p ? p.n : D.tag, d: p ? p.role : D.sub }); HALL.wings.forEach(w => { w.tex.needsUpdate = true; }); }
  }

  /* ==================== 导播 ==================== */
  function director() {
    const c = cue(), u = st.u, s = c.s, n = st.i; if (c.k === 'in') return u < 2 ? 'wide' : 'mid'; if (c.k === 'out') return u < 1.9 ? 'mid' : 'crowd'; if (c.k === 'seat') return 'panel'; if (!c.w || (c.slide && c.slide.k === 'film' && c.fresh)) return 'screen';
    if (s.kind === 'panel') return c.fresh ? (u < 3.5 ? 'screen' : 'close') : u < 1.6 && n % 2 ? 'panel' : u > 11 && u < 16 ? 'panel' : 'close';
    if (c.w === s.host) return u < 2.2 && c.fresh ? 'wide' : u > 7 ? 'mid' : 'close'; if (c.fresh) return u < Math.max(4.5, c.dur * 0.55) ? 'screen' : 'close'; if (c.l.b != null) return u < Math.min(4.2, c.dur * 0.5) ? 'screen' : n % 2 ? 'mid' : 'close'; return u > 9 && u < 14 ? 'crowd' : n % 3 === 0 ? 'mid' : 'close';
  }
  let shotK = ''; const cut = () => { const f = $('fade'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); };
  const UIH = [90, 190]; function uiH() { UIH[0] = $('views').getBoundingClientRect().bottom + 6; UIH[1] = innerHeight - $('dash').getBoundingClientRect().top + 122; }
  let camS = null; function camera(sp, dt) {
    let v = st.view === 'auto' ? director() : st.view; const c = cue(); if (v === 'close' && !sp) v = 'wide'; if (v === 'mid' && c.s.kind === 'panel') v = 'panel'; if (v === 'podium' && !sp) v = 'crowd'; const key = v + (sp && v !== 'screen' && v !== 'seat' ? sp.id : ''), o = HALL.shot(v, { sp, t: st.t, yaw: st.yaw, pitch: st.pitch, zoom: st.zoom, row: st.row, col: st.col, side: st.i % 4 < 2 ? -1 : 1, top: UIH[0], bot: UIH[1] }); o.name = v;
    if (key !== shotK || !camS) { shotK = key; camS = o; } else { const k = 1 - Math.exp(-dt * 6); camS.pos.lerp(o.pos, k); camS.look.lerp(o.look, k); camS.fov = mix(camS.fov, o.fov, k); camS.name = v; } $('pip').classList.toggle('on', !['screen', 'wide', 'mid', 'god', 'panel'].includes(v) || (innerWidth < innerHeight && v !== 'screen')); return camS;
  }

  /* ==================== 文字层 ==================== */
  const txt = (e, s) => { if (e.textContent !== s) e.textContent = s; }, mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); let subK = '', whoK = '', whoAt = 0;
  function overlay() {
    const c = cue(), t = now(); txt($('now'), (c.s.no ? c.s.no + ' · ' : '') + pick(c.s.n)); txt($('clock'), mmss(t) + ' / ' + mmss(total)); $('fill').style.width = $('knob').style.left = t / total * 100 + '%';
    const l = c.k === 'line' ? c.l : null, vs = !l ? '' : !st.sound ? 'off' : st.rate > 2 ? 'fast' : VOICE.state(lang), k = l ? st.i + lang + vs : ''; if (k !== subK) { subK = k; const e = $('sub'); e.hidden = !l; if (l) { const p = D.people[l.w]; e.innerHTML = ''; const b = document.createElement('b'), m = document.createElement('p'); b.textContent = (p ? pick(p.n) : ui('vo')) + ''; const tg = document.createElement('i'); tg.textContent = ui(l.src); b.append(tg); m.textContent = pick(l.s); e.append(b, m); if (UI[vs] && vs !== 'off') { const x = document.createElement('small'); x.textContent = ui(vs); e.append(x); } } document.querySelectorAll('#list button').forEach((b, i) => b.classList.toggle('on', i === c.si)); }
    const w = c.k === 'line' || c.k === 'in' ? c.w : null, wk = w ? c.si + w + lang : ''; if (wk !== whoK) { whoK = wk; whoAt = st.t; const p = D.people[w]; if (p) { $('who').innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = pick(p.n); s.textContent = pick(p.role); $('who').append(b, s); } } const wt = st.t - whoAt; $('who').classList.toggle('on', !!w && wt > 0.4 && wt < 8 && shotK.indexOf('screen') < 0);
  }

  /* ==================== 控制 ==================== */
  function buttons() { txt($('play'), st.playing ? '⏸' : '▶'); txt($('snd'), ui(st.sound ? 'on' : 'off')); document.querySelectorAll('#vMain button').forEach(b => b.classList.toggle('on', b.dataset.v === st.view)); document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === lang)); $('vSeat').hidden = st.view !== 'seat'; }
  function play(v) { st.playing = v == null ? !st.playing : v; if (st.playing && st.i >= CUES.length - 1 && st.u >= cue().dur - 0.01) enter(0, 0); if (!st.playing) { VOICE.stop(); if (cue().k === 'line') { st.u = 0; spoken = -1; } } buttons(); }
  function build() {
    document.documentElement.lang = { zh: 'zh-CN', ja: 'ja', en: 'en' }[lang]; document.querySelectorAll('[data-i]').forEach(e => txt(e, ui(e.dataset.i))); txt($('ttl'), pick(D.title)); document.title = pick(D.title); retime(); subK = whoK = '#'; wingAt = drawAt = 0;
    const L = $('list'); L.innerHTML = ''; SEG.forEach(s => { if (s.part) { const h = document.createElement('h3'); h.textContent = pick(s.part); L.append(h); } const b = document.createElement('button'), t = document.createElement('time'), n = document.createElement('span'), w = document.createElement('small'); t.textContent = mmss(CUES[s.i0].t0); n.textContent = pick(s.n); w.textContent = [...new Set(s.who || s.lines.map(l => l.w))].filter(i => D.people[i] && (i !== s.host || s.kind !== 'talk')).map(i => pick(D.people[i].n)).join(lang === 'en' ? ', ' : '、'); b.append(t, n, w); b.onclick = () => { enter(s.i0, 0); play(true); if (innerWidth < 760) L.hidden = true; }; L.append(b); });
    const M = $('marks'); M.innerHTML = ''; SEG.forEach((s, i) => { if (!i) return; const m = document.createElement('i'); m.style.left = CUES[s.i0].t0 / total * 100 + '%'; if (s.part || s.kind === 'panel') m.className = 'k'; m.title = pick(s.n); M.append(m); });
    const Ab = $('about'); Ab.innerHTML = ''; D.about.forEach(a => { const p = document.createElement('p'); p.textContent = pick(a); Ab.append(p); }); D.sources.forEach(s => { const p = document.createElement('p'), a = document.createElement('a'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = pick(s.n); p.append(a); Ab.append(p); }); const G = $('gate'); if (G.dataset.ready) gate(); buttons();
  }
  function setLang(l) { lang = l; try { localStorage.setItem('ts-lang', l); } catch (e) {} VOICE.stop(); spoken = -1; if (cue().k === 'line') st.u = 0; build(); }
  function gate() { const G = $('gate'); G.dataset.ready = 1; G.innerHTML = ''; const mk = (n, s, c) => { const e = document.createElement(n); e.textContent = s; if (c) e.className = c; G.append(e); return e; }; mk('h2', pick(D.title)); mk('p', pick(D.date) + ' · ' + pick(D.venue)); mk('p', pick(D.gate)); mk('button', ui('enter'), 'go').onclick = begin; const l = mk('span', '', 'seg langs'); LL.forEach((k, i) => { const b = document.createElement('button'); b.dataset.l = k; b.textContent = ['中文', '日本語', 'English'][i]; b.onclick = () => setLang(k); l.append(b); }); mk('small', ui('gate')); buttons(); }
  function begin() { $('load').classList.add('off'); st.playing = !q.get('pause'); buttons(); }
  document.querySelectorAll('header .langs button').forEach(b => b.onclick = () => setLang(b.dataset.l)); document.querySelectorAll('#vMain button').forEach(b => b.onclick = () => { st.view = b.dataset.v; st.yaw = st.pitch = 0; st.zoom = 1; cut(); buttons(); }); document.querySelectorAll('#vSeat button').forEach(b => b.onclick = () => { const [r, c] = b.dataset.d.split(',').map(Number); st.row = cl(st.row + r, 0, HALL.rows - 1); st.col = cl(st.col + c, 0, HALL.cols.length - 1); });
  $('play').onclick = () => play(); $('pseg').onclick = () => goSeg(-1); $('nseg').onclick = () => goSeg(1); $('pline').onclick = () => goLine(-1); $('nline').onclick = () => goLine(1); $('snd').onclick = () => { st.sound = !st.sound; VOICE.mute(!st.sound); spoken = -1; if (st.sound && cue().k === 'line') st.u = 0; buttons(); }; $('pip').onclick = () => { st.view = 'screen'; cut(); buttons(); };
  [0.75, 1, 1.25, 1.5, 2, 5, 15].forEach(r => { const o = document.createElement('option'); o.value = r; o.textContent = r + '×'; if (r === 1) o.selected = true; $('rate').append(o); }); $('rate').onchange = () => { st.rate = +$('rate').value; VOICE.stop(); spoken = -1; if (cue().k === 'line') st.u = 0; };
  $('bList').onclick = () => { $('list').hidden = !$('list').hidden; $('about').hidden = true; }; $('bAbout').onclick = () => { $('about').hidden = !$('about').hidden; $('list').hidden = true; }; $('fs').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }; if (q.get('from') === 'city') $('back').href = '../city/index.html?city=shanghai';
  { const bar = $('bar'); let d = false; const go = e => { const r = $('track').getBoundingClientRect(); seek(cl((e.clientX - r.left) / r.width, 0, 1) * total); }; bar.addEventListener('pointerdown', e => { d = true; bar.setPointerCapture(e.pointerId); go(e); }); bar.addEventListener('pointermove', e => d && go(e)); for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => { d = false; }); }
  { const P = new Map(); let pd = 0; const g = $('gl'); g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const a = [...P.values()]; pd = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); } }); g.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const a = [...P.values()], n = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pd) st.zoom = cl(st.zoom * pd / n, 0.35, 2); pd = n; return; } st.yaw += dx * 0.0042; st.pitch = cl(st.pitch + dy * 0.003, -1, 1); }); for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, e => { P.delete(e.pointerId); pd = 0; }); g.addEventListener('wheel', e => { e.preventDefault(); st.zoom = cl(st.zoom * Math.exp(e.deltaY * 0.001), 0.35, 2); }, { passive: false }); g.addEventListener('dblclick', () => { st.yaw = st.pitch = 0; st.zoom = 1; }); }
  addEventListener('keydown', e => { if (e.target.tagName === 'SELECT') return; const k = e.key; if (k === ' ') { e.preventDefault(); play(); } else if (k === 'ArrowRight') goLine(1); else if (k === 'ArrowLeft') goLine(-1); else if (/^[1-6]$/.test(k)) document.querySelectorAll('#vMain button')[k - 1].click(); });
  const size = () => (uiH(), HALL.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75) * qual)); let qual = 1; addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (document.hidden) { VOICE.stop(); spoken = -1; if (st.playing && cue().k === 'line') st.u = 0; } });

  /* ==================== 主循环 ==================== */
  let last = 0, slow = 0; function loop(tm) {
    requestAnimationFrame(loop); const dt = Math.min(0.1, (tm - last) / 1000 || 0.016); last = tm; if (document.hidden) return; st.t += dt; st.slideT += st.playing || st.slideT < 3 ? dt : 0; st.bT = (st.bT || 0) + dt; advance(dt); const sp = stage(); screens(tm); HALL.render(camera(sp, dt), st.t, dt); overlay();
    slow = mix(slow, dt, 0.05); if (slow > 0.045 && qual > 0.6 && st.t > 6) { qual *= 0.85; slow = 0.02; size(); }                                     // 太卡就降一点清晰度
  }
  gateInit(); async function gateInit() { build(); $('gate').textContent = '…'; await HALL.init($('gl'), { audience: coarse ? 170 : 330, title: D.title[0] + '  ·  ' + D.title[2] }); size(); gate(); if (q.get('start')) begin(); requestAnimationFrame(loop); }
  window.SM = { st, CUES, SEG, enter, seek, play, setLang, now, get total() { return total; }, get lang() { return lang; } };
})();
