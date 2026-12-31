/**
 * city/js/tunes.js — 曲谱 + 合成钢琴(日式住宅 house.html 和各地公寓 indoor.html 共用)
 * 全局 Tunes:
 *   LIST()            歌曲列表(当地歌曲排在前面)          setLocal('jp'…)  当前地区
 *   score(id)         五线谱 / 简谱用的数据:{ s, bar, pick, total, doStep, doMidi, right:[{ b, d, m, name }], left:[{ b, d, ch, notes:[{ m, name }] }] }
 *   play(id, onNote, loop, rate)   stop()   cur()   beat()(正在播放到第几拍)   onEnd
 *   note(midi, 秒)    弹一个音      chirp(n) 鸟叫    beep()    setVol(0–1)
 * 记谱:'E4/1.5 G4/.5 |' = 音名+八度 / 拍数,| 是小节线(只为了好读,同时用来检查每小节拍数);R = 休止;
 *   bar = 每小节几拍;pick = 弱起拍数;do = 简谱的 1 是哪个音(默认 C4);chords 每小节一个和弦,'C/G' = 前半后半各一个,N = 没有左手。
 * 只收公有领域的旋律和本站原创曲。新增歌曲:往 SONGS 里加一项,用浏览器控制台运行 Tunes.check() 看拍数对不对。
 */
const Tunes = (function () {
  const SONGS = [
    { id: 'newworld', n: '新世界交响曲 第二乐章《念故乡》主题', who: '德沃夏克(1893,纽约)', bpm: 54, bar: 4, chords: 'C C G G C C G/G C F Am F Am F Am F Am C C G/G C', kw: '念故乡|新世界|new world|going home|家路|遠き山',
      mel: `E4/1.5 G4/.5 G4/2 | E4/1.5 D4/.5 C4/2 | D4/1 E4/1 G4/1 E4/1 | D4/4 | E4/1.5 G4/.5 G4/2 | E4/1.5 D4/.5 C4/2 | D4/1 E4/1 D4/1 C4/1 | C4/4 |
            A4/1.5 C5/.5 C5/2 | B4/1.5 G4/.5 A4/2 | A4/1 C5/1 B4/1 G4/1 | A4/4 | A4/1.5 C5/.5 C5/2 | B4/1.5 G4/.5 A4/2 | A4/1 C5/1 B4/1 G4/1 | A4/4 |
            E4/1.5 G4/.5 G4/2 | E4/1.5 D4/.5 C4/2 | D4/1 E4/1 D4/1 C4/1 | C4/4` },
    { id: 'beach', n: '原创《海边奔跑》(电子合成器风格)', who: '本站原创', bpm: 68, bar: 4, pulse: true, chords: 'C C Am Am F F G G C F Am C', kw: '海边|奔跑|beach',
      mel: `C5/1.5 D5/.5 E5/1 G5/1 | E5/3 R/1 | D5/1.5 C5/.5 D5/1 E5/1 | C5/3 R/1 | A4/1.5 C5/.5 D5/1 F5/1 | E5/2 D5/2 | G4/1 B4/1 D5/1 G5/1 | G5/4 |
            C5/1.5 D5/.5 E5/1 G5/1 | A5/3 G5/1 | E5/1.5 D5/.5 C5/1 A4/1 | C5/4` },
    { id: 'ode', n: '欢乐颂', who: '贝多芬(1824)', bpm: 108, bar: 4, chords: 'C G C G C G C G/C G G/C G G C G C G/C', kw: '欢乐颂|歓喜|ode to joy|joie|vreugde',
      mel: `E4/1 E4/1 F4/1 G4/1 | G4/1 F4/1 E4/1 D4/1 | C4/1 C4/1 D4/1 E4/1 | E4/1.5 D4/.5 D4/2 | E4/1 E4/1 F4/1 G4/1 | G4/1 F4/1 E4/1 D4/1 | C4/1 C4/1 D4/1 E4/1 | D4/1.5 C4/.5 C4/2 |
            D4/1 D4/1 E4/1 C4/1 | D4/1 E4/.5 F4/.5 E4/1 C4/1 | D4/1 E4/.5 F4/.5 E4/1 D4/1 | C4/1 D4/1 G3/2 | E4/1 E4/1 F4/1 G4/1 | G4/1 F4/1 E4/1 D4/1 | C4/1 C4/1 D4/1 E4/1 | D4/1.5 C4/.5 C4/2` },
    { id: 'elise', n: '致爱丽丝(开头)', who: '贝多芬(1810)', bpm: 76, bar: 3, pick: 1, chords: 'N Am E Am N Am E Am', kw: '爱丽丝|エリーゼ|elise',
      mel: `E5/.5 D#5/.5 | E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 | A4/1 R/.5 C4/.5 E4/.5 A4/.5 | B4/1 R/.5 E4/.5 G#4/.5 B4/.5 | C5/1 R/.5 E4/.5 E5/.5 D#5/.5 |
            E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 | A4/1 R/.5 C4/.5 E4/.5 A4/.5 | B4/1 R/.5 E4/.5 C5/.5 B4/.5 | A4/3` },
    { id: 'sakura', loc: 'jp', n: 'さくら さくら(樱花)', who: '日本传统民谣', bpm: 66, bar: 4, chords: 'Am Am Am F Am E Am F Am E Am Am E Am', kw: '樱花|桜|さくら|sakura',
      mel: `A4/1 A4/1 B4/2 | A4/1 A4/1 B4/2 | A4/1 B4/1 C5/1 B4/1 | A4/1 B4/.5 A4/.5 F4/2 | E4/1 C4/1 E4/1 F4/1 | E4/1 E4/.5 C4/.5 B3/2 | A4/1 B4/1 C5/1 B4/1 | A4/1 B4/.5 A4/.5 F4/2 |
            E4/1 C4/1 E4/1 F4/1 | E4/1 E4/.5 C4/.5 B3/2 | A4/1 A4/1 B4/2 | A4/1 A4/1 B4/2 | E4/1 F4/1 B4/.5 A4/.5 F4/1 | E4/4` },
    { id: 'furusato', loc: 'jp', n: 'ふるさと(故乡,前半段)', who: '冈野贞一 曲(1914)', bpm: 80, bar: 3, chords: 'C G C G F C G C C G C G F C G C', kw: '故乡|故郷|ふるさと|furusato',
      mel: `C4/1 C4/1 C4/1 | D4/1.5 E4/.5 D4/1 | E4/1 E4/1 F4/1 | G4/3 | F4/1 G4/1 A4/1 | E4/1.5 F4/.5 E4/1 | D4/1 D4/1 B3/1 | C4/3 |
            C4/1 C4/1 C4/1 | D4/1.5 E4/.5 D4/1 | E4/1 E4/1 F4/1 | G4/3 | F4/1 G4/1 A4/1 | E4/1.5 F4/.5 E4/1 | D4/1 D4/1 B3/1 | C4/3` },
    { id: 'jasmine', loc: 'cn', n: '茉莉花', who: '中国民歌', bpm: 72, bar: 4, chords: 'C C C C C F/C C C', kw: '茉莉|jasmine|ジャスミン',
      mel: `E4/1 E4/.5 G4/.5 A4/.5 C5/.5 C5/.5 A4/.5 | G4/1 G4/.5 A4/.5 G4/2 | E4/1 E4/.5 G4/.5 A4/.5 C5/.5 C5/.5 A4/.5 | G4/1 G4/.5 A4/.5 G4/2 |
            G4/1 G4/1 G4/1 E4/.5 G4/.5 | A4/1 A4/1 G4/2 | E4/1 D4/.5 E4/.5 G4/1 E4/.5 D4/.5 | C4/1 C4/.5 D4/.5 C4/2` },
    { id: 'twinkle', loc: 'nl', n: 'Altijd is Kortjakje ziek(小星星同曲调)', who: '荷兰传统童谣', bpm: 100, bar: 4, chords: 'C F/C F/C G/C C/F C/G C/F C/G C F/C F/C G/C', kw: '小星星|kortjakje|twinkle|きらきら',
      mel: `C4/1 C4/1 G4/1 G4/1 | A4/1 A4/1 G4/2 | F4/1 F4/1 E4/1 E4/1 | D4/1 D4/1 C4/2 | G4/1 G4/1 F4/1 F4/1 | E4/1 E4/1 D4/2 | G4/1 G4/1 F4/1 F4/1 | E4/1 E4/1 D4/2 |
            C4/1 C4/1 G4/1 G4/1 | A4/1 A4/1 G4/2 | F4/1 F4/1 E4/1 E4/1 | D4/1 D4/1 C4/2` },
    { id: 'green', loc: 'gb', n: 'Greensleeves(绿袖子)', who: '英格兰传统歌曲(16 世纪)', bpm: 96, bar: 3, pick: 1, chords: 'Am C G Em Am Am E E Am C G Em Am E Am', kw: '绿袖子|greensleeves|グリーンスリーブス',
      mel: `A4/1 | C5/2 D5/1 | E5/1.5 F5/.5 E5/1 | D5/2 B4/1 | G4/1.5 A4/.5 B4/1 | C5/2 A4/1 | A4/1.5 G#4/.5 A4/1 | B4/2 G#4/1 | E4/2 A4/1 |
            C5/2 D5/1 | E5/1.5 F5/.5 E5/1 | D5/2 B4/1 | G4/1.5 A4/.5 B4/1 | C5/1.5 B4/.5 A4/1 | G#4/1.5 F#4/.5 G#4/1 | A4/3` },
    { id: 'claire', loc: 'fr', n: 'Au clair de la lune(月光下)', who: '法国传统儿歌', bpm: 96, bar: 4, chords: 'C C/G C/G C C C/G C/G C', kw: '月光|au clair|claire',
      mel: `C4/1 C4/1 C4/1 D4/1 | E4/2 D4/2 | C4/1 E4/1 D4/1 D4/1 | C4/4 | C4/1 C4/1 C4/1 D4/1 | E4/2 D4/2 | C4/1 E4/1 D4/1 D4/1 | C4/4` },
    { id: 'susanna', loc: 'us', n: 'Oh! Susanna(哦,苏珊娜)', who: '斯蒂芬·福斯特(1848)', bpm: 120, bar: 4, pick: 1, chords: 'C C C G C C C/G C', kw: '苏珊娜|susanna|スザンナ',
      mel: `C4/.5 D4/.5 | E4/1 G4/1 G4/1.5 A4/.5 | G4/1 E4/1 C4/1.5 D4/.5 | E4/1 E4/1 D4/1 C4/1 | D4/3 C4/.5 D4/.5 | E4/1 G4/1 G4/1.5 A4/.5 | G4/1 E4/1 C4/1.5 D4/.5 | E4/1 E4/1 D4/1 D4/1 | C4/4` },
    { id: 'fate', n: '命运交响曲(开头动机)', who: '贝多芬(1808)', bpm: 100, bar: 2, do: 'Eb4', chords: 'N N N N N N N Cm Cm N N G G', kw: '命运|運命|fate|noodlot|destin',
      mel: `R/.5 G4/.5 G4/.5 G4/.5 | Eb4/2 | R/.5 F4/.5 F4/.5 F4/.5 | D4/2 | D4/2 | R/.5 G4/.5 G4/.5 G4/.5 | Eb4/.5 Ab4/.5 Ab4/.5 Ab4/.5 | G4/.5 Eb5/.5 Eb5/.5 Eb5/.5 | C5/2 |
            R/.5 G4/.5 G4/.5 G4/.5 | D4/.5 Ab4/.5 Ab4/.5 Ab4/.5 | G4/.5 F5/.5 F5/.5 F5/.5 | D5/2` },
    { id: 'birthday', n: '生日快乐', who: '传统歌曲(希尔姐妹,1893)', bpm: 96, bar: 3, pick: 1, chords: 'C G G C C F C C', kw: '生日|誕生日|birthday|anniversaire|verjaardag|jarig',
      mel: `G4/.75 G4/.25 | A4/1 G4/1 C5/1 | B4/2 G4/.75 G4/.25 | A4/1 G4/1 D5/1 | C5/2 G4/.75 G4/.25 | G5/1 E5/1 C5/1 | B4/1 A4/1 F5/.75 F5/.25 | E5/1 C5/1 D5/1 | C5/3` },
    { id: 'star', n: '原创《星空序曲》', who: '本站原创', bpm: 84, bar: 4, chords: 'Am F C G Am F C G Am', kw: '星空|starry',
      mel: `A4/.5 C5/.5 E5/.5 C5/.5 A5/.5 E5/.5 C5/.5 E5/.5 | F4/.5 A4/.5 C5/.5 A4/.5 F5/.5 C5/.5 A4/.5 C5/.5 | G4/.5 C5/.5 E5/.5 C5/.5 G5/.5 E5/.5 C5/.5 E5/.5 | G4/.5 B4/.5 D5/.5 B4/.5 G5/.5 D5/.5 B4/.5 D5/.5 |
            E5/3 C5/1 | F5/3 C5/1 | G5/3 E5/1 | D5/2 B4/2 | A4/4` }
  ];
  const CH = { C: 'C3 E3 G3', Am: 'A2 C3 E3', F: 'F2 A2 C3', G: 'G2 B2 D3', Dm: 'D3 F3 A3', E: 'E2 G#2 B2', Em: 'E2 G2 B2', Cm: 'C3 Eb3 G3' };
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
  const chord = k => CH[k].split(' ').map(name => ({ name, m: midi(name) }));
  const cache = {};
  /** 曲谱数据:右手旋律和左手和弦,b = 从开头算第几拍 */
  function score(id) {
    if (cache[id]) return cache[id];
    const s = SONGS.find(x => x.id === id); if (!s) return null;
    const bar = s.bar || 4, pick = s.pick || 0, right = [], left = []; let b = 0;
    s.mel.replace(/\|/g, ' ').trim().split(/\s+/).forEach(tok => { const [name, d] = tok.split('/'); right.push({ b, d: +d, m: name === 'R' ? null : midi(name), name: name === 'R' ? null : name }); b += +d; });
    s.chords.split(' ').forEach((c, i) => { const two = c.split('/'), t = pick + i * bar, w = bar / two.length; if (t >= b) return; two.forEach((ch, k) => { if (ch !== 'N') left.push({ b: t + k * w, d: w, ch, notes: chord(ch) }); }); });
    const dn = s.do || 'C4';
    return (cache[id] = { s, bar, pick, total: b, doName: dn, right, left });
  }
  /** 检查每小节拍数(开发时用) */
  function check() {
    return SONGS.map(s => { const bars = s.mel.split('|').map(x => x.trim().split(/\s+/).reduce((a, t) => a + +t.split('/')[1], 0)), bar = s.bar || 4, bad = bars.map((v, i) => (i === 0 && s.pick ? v === s.pick : Math.abs(v - bar) < 1e-9) ? null : i + ':' + v).filter(Boolean), nb = bars.length - (s.pick ? 1 : 0), nc = s.chords.split(' ').length;
      return s.id + ' ' + (bad.length || nb !== nc ? '✗ ' + bad.join(' ') + ` 小节 ${nb} 和弦 ${nc}` : 'ok'); });
  }

  /* ---------------- 合成音色 ---------------- */
  let ac = null, master = null, timer = null, endT = null, cur = null, onNote = null, vol = 0.45, local = 'jp';
  const api = { onEnd: null };
  function ensure() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = vol; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); }
  /** 钢琴音色:三角波 + 正弦泛音,快速起音、指数衰减 */
  function piano(t, m, dur, g) {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]].forEach(([k, type, a]) => {
      const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.value = f * k;
      e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g * a, t + 0.008); e.gain.exponentialRampToValueAtTime(g * a * 0.35, t + 0.25); e.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.4, dur * 1.6));
      o.connect(e); e.connect(master); o.start(t); o.stop(t + Math.max(0.4, dur * 1.6) + 0.1);
    });
  }
  function synth(t, m, dur, g) { const f = 440 * Math.pow(2, (m - 69) / 12), o = ac.createOscillator(), o2 = ac.createOscillator(), e = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006; lp.type = 'lowpass'; lp.frequency.value = 1800; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.15); e.gain.setValueAtTime(g, t + Math.max(0.16, dur * 0.8)); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6); o.connect(lp); o2.connect(lp); lp.connect(e); e.connect(master); o.start(t); o2.start(t); o.stop(t + dur + 0.7); o2.stop(t + dur + 0.7); }

  /** 播放。onNote(midi, 秒, 是否左手, 音名) 在每个音响起的时刻调用(机器人和琴键用);rate = 速度倍率 */
  function play(id, cb, loop, rate) {
    stop(); ensure(); const sc = score(id); if (!sc) return; const s = sc.s; onNote = cb || null;
    const beat = 60 / s.bpm / (rate || 1), ev = [];
    sc.right.forEach(n => { if (n.m != null) ev.push({ b: n.b, d: n.d, m: n.m, name: n.name, l: false }); });
    sc.left.forEach(c => { if (s.pulse) for (let k = 0; k < c.d * 2; k++) ev.push({ b: c.b + k / 2, d: 0.4, m: c.notes[0].m - 12, l: true, mute: true }); c.notes.forEach(n => ev.push({ b: c.b, d: c.d * 0.9, m: n.m, name: n.name, l: true })); });
    ev.sort((x, y) => x.b - y.b);
    let i = 0; const me = cur = { id, s, start: ac.currentTime + 0.25, beat, total: sc.total };
    timer = setInterval(() => {
      for (;;) {
        if (i >= ev.length) {
          if (loop) { if (me.start + sc.total * beat > ac.currentTime + 0.3) return; me.start += sc.total * beat; i = 0; continue; }
          clearInterval(timer); timer = null; endT = setTimeout(() => { if (cur === me) { stop(); if (api.onEnd) api.onEnd(id); } }, Math.max(0, (me.start + sc.total * beat - ac.currentTime) * 1000 + 700)); return;
        }
        const e = ev[i], t = me.start + e.b * beat; if (t > ac.currentTime + 0.3) return; i++;
        const w = Math.max(t, ac.currentTime), sec = e.d * beat;
        if (s.pulse) { if (e.mute) synth(w, e.m, sec, 0.05); else if (e.l) synth(w, e.m, sec, 0.05); else { synth(w, e.m, sec, 0.18); piano(w, e.m, sec, 0.1); } }
        else piano(w, e.m, sec, e.l ? 0.07 : 0.2);
        if (onNote && !e.mute) setTimeout(() => { if (cur === me && onNote) onNote(e.m, sec, e.l, e.name); }, Math.max(0, (t - ac.currentTime) * 1000));
      }
    }, 40);
  }
  function stop() { if (timer) clearInterval(timer); if (endT) clearTimeout(endT); timer = endT = null; cur = null; onNote = null; }
  function chirp(k) { try { ensure(); const t = ac.currentTime; for (let i = 0; i < (k || 2); i++) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2600, t + i * 0.12); o.frequency.exponentialRampToValueAtTime(3800, t + i * 0.12 + 0.05); o.frequency.exponentialRampToValueAtTime(2900, t + i * 0.12 + 0.1); e.gain.setValueAtTime(0.0001, t + i * 0.12); e.gain.exponentialRampToValueAtTime(0.08, t + i * 0.12 + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.11); o.connect(e); e.connect(master); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.12); } } catch (e) {} }
  /** 猫叫:喵——(音高先升后降,带一点鼻音) */
  function meow(g) { try { ensure(); const t = ac.currentTime + 0.02, d = 0.55 + Math.random() * 0.25, f = 520 + Math.random() * 120, o = ac.createOscillator(), e = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.8, t); o.frequency.linearRampToValueAtTime(f * 1.35, t + d * 0.35); o.frequency.linearRampToValueAtTime(f * 0.75, t + d); b.type = 'bandpass'; b.Q.value = 2.2; b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(1900, t + d * 0.4); b.frequency.linearRampToValueAtTime(800, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.16 * (g || 1), t + 0.08); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(b); b.connect(e); e.connect(master); o.start(t); o.stop(t + d + 0.05); } catch (e) {} }
  function beep(f) { try { ensure(); const t = ac.currentTime, o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f || 880; e.gain.setValueAtTime(0.06, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(e); e.connect(master); o.start(t); o.stop(t + 0.16); } catch (e) {} }
  function note(m, d) { try { ensure(); piano(ac.currentTime + 0.005, m, d || 0.6, 0.22); } catch (e) {} }
  /** 从一句话里认出歌名(语音点歌用) */
  function find(text) { const t = text.toLowerCase(); return (SONGS.find(s => new RegExp(s.kw, 'i').test(t)) || {}).id || null; }
  return Object.assign(api, { play, stop, chirp, beep, meow, note, score, check, midi, find, cur: () => cur, beat: () => cur ? (ac.currentTime - cur.start) / cur.beat : null, setLocal: k => { local = k; },
    LIST: () => SONGS.filter(s => s.loc === local).concat(SONGS.filter(s => s.loc !== local)), setVol: v => { vol = v; if (master) master.gain.value = v; } });
})();
