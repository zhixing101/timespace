/**
 * summit/voice.js — 三语朗读:浏览器自带语音(中 / 日 / English)、每句话的时长估计、嘴形、掌声
 * 声音由浏览器朗读,不是本人声音。依赖:无。
 * 提供(全局):VOICE = { dur(文字, 语言), mouth(文字, 语言, 进度 0~1), say(文字, 语言, 音色), stop(), state(语言), done, heard, clap(秒), mute(开关) }
 */
const VOICE = (() => {
  const TAG = { zh: 'zh-CN', ja: 'ja-JP', en: 'en-US' };
  /* ---------- 时长:没有声音时按正常语速走 ---------- */
  function dur(s, l) {
    const stop = (s.match(/[,,、;;::]/g) || []).length * 0.22 + (s.match(/[。.!?!?]/g) || []).length * 0.42;
    if (l === 'en') return 0.5 + (s.match(/[A-Za-z0-9'’%-]+/g) || []).reduce((n, w) => n + 0.17 + w.length * 0.042, 0) + stop;
    const han = (s.match(/[\u4e00-\u9fff]/g) || []).length, kana = (s.match(/[\u3040-\u30ff]/g) || []).length, lat = (s.match(/[A-Za-z]+|\d+/g) || []).reduce((n, w) => n + 0.2 + w.length * 0.09, 0);
    return 0.5 + han * (l === 'ja' ? 0.27 : 0.215) + kana * 0.13 + lat + stop;
  }

  /* ---------- 嘴形:日文按假名的元音,英文按字母,汉字按字码取一个固定的元音 ---------- */
  const VOW = { a: [0.95, 0.15], e: [0.5, 0.35], i: [0.24, 0.9], o: [0.6, -0.65], u: [0.26, -0.95], '-': [0, 0] }, memo = new Map();
  function seq(s, l) {
    const k = l + s; if (memo.has(k)) return memo.get(k); const o = [];
    for (const c of s) {
      const n = c.codePointAt(0);
      if (/[,,、。.!?!?;;::…—]/.test(c)) o.push('-', '-');
      else if (n >= 0x3041 && n <= 0x30fa) { const t = n >= 0x30a1 ? n - 0x60 : n, r = 'ぁぃぅぇぉあいうえお'.indexOf(String.fromCodePoint(t)); o.push(r >= 0 ? 'aiueoaiueo'[r] : /[かがさざただなはばぱまやゃらわ]/.test(String.fromCodePoint(t)) ? 'a' : /[きぎしじちぢにひびぴみり]/.test(String.fromCodePoint(t)) ? 'i' : /[くぐすずつづぬふぶぷむゆゅる]/.test(String.fromCodePoint(t)) ? 'u' : /[けげせぜてでねへべぺめれ]/.test(String.fromCodePoint(t)) ? 'e' : /[んっ]/.test(String.fromCodePoint(t)) ? '-' : 'o'); }
      else if (n >= 0x4e00 && n <= 0x9fff) o.push('aeiou'[(n * 7 + (n >> 5)) % 5]); else if (/[aeiouAEIOU]/.test(c)) o.push(c.toLowerCase()); else if (/[0-9A-Za-z]/.test(c) && l !== 'en') o.push('e');
    }
    if (memo.size > 400) memo.clear(); memo.set(k, o.length ? o : ['-']); return memo.get(k);
  }
  function mouth(s, l, p) { if (p <= 0 || p >= 1) return [0, 0]; const q = seq(s, l), x = p * q.length, i = Math.min(q.length - 1, Math.floor(x)), f = x - i, a = VOW[q[i]], b = VOW[q[i + 1]] || [0, 0], w = f < 0.55 ? Math.sin(f / 0.55 * Math.PI / 2) : 1, d = f > 0.7 ? (f - 0.7) / 0.3 : 0; return [a[0] * w * (1 - d * 0.65) + b[0] * d * 0.3, a[1] * (1 - d) + b[1] * d]; }

  /* ---------- 朗读 ---------- */
  const Y = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null; let vs = [], cur = null;
  const load = () => { try { vs = Y.getVoices() || []; } catch (e) { vs = []; } }; if (Y) { load(); if (Y.addEventListener) Y.addEventListener('voiceschanged', load); }
  const nl = v => v.lang.replace('_', '-').toLowerCase(), has = { zh: /^(zh-cn|zh-hans|cmn|zh$)/, ja: /^ja/, en: /^en/ };
  /** 同一种语言有好几个声音时,不同的人用不同的声音(tone.v = 第几个) */
  function pick(l, tone) { const c = vs.filter(v => has[l].test(nl(v))).sort((a, b) => (b.localService - a.localService) || a.name.localeCompare(b.name)); return c.length ? c[(tone.v || 0) % c.length] : null; }
  const active = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
  /** ok 可以读 | none 浏览器不支持 | tap 要先点一下页面 | novoice 设备上没有这种语言的声音 */
  const state = l => !Y ? 'none' : !active() ? 'tap' : vs.length && !vs.some(v => has[l].test(nl(v))) ? 'novoice' : 'ok';
  // 太长的话切成几段(有的浏览器读十几秒就会断)
  const cut = s => { const o = []; let b = ''; (s.match(/[^。.!?!?;;]+[。.!?!?;;]*\s*/g) || [s]).forEach(x => { if (b && (b + x).length > 90) { o.push(b); b = x; } else b += x; }); if (b) o.push(b); return o; };
  function stop() { if (cur) { cur.end = true; cur = null; } try { if (Y) Y.cancel(); } catch (e) {} }
  function say(s, l, tone, rate) {
    stop(); if (state(l) !== 'ok') return false; const me = cur = { s, end: false, heard: false, at: performance.now(), n: 0 }, parts = cut(s), v = pick(l, tone || {});
    parts.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = v ? v.lang.replace('_', '-') : TAG[l]; if (v) u.voice = v; u.pitch = (tone && tone.p) || 1; u.rate = Math.min(2, (rate || 1) * (l === 'ja' ? 1.08 : 1)); u.onstart = () => { me.heard = true; me.at = performance.now(); }; const fin = () => { if (++me.n >= parts.length) me.end = true; }; u.onend = fin; u.onerror = fin; Y.speak(u); });
    return true;
  }

  /* ---------- 掌声:许多短促的噪声叠在一起 ---------- */
  let ac = null, buf = null, on = true;
  function clap(sec) {
    if (!on || !active()) return; try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      if (!buf) { const R = ac.sampleRate, N = R * 4 | 0; buf = ac.createBuffer(1, N, R); const d = buf.getChannelData(0); for (let k = 0; k < 900; k++) { const at = Math.random() * N | 0, g = 0.1 + Math.random() * 0.3, len = R * (0.006 + Math.random() * 0.01) | 0; for (let i = 0; i < len; i++) d[(at + i) % N] += (Math.random() * 2 - 1) * g * Math.exp(-i / len * 4); } }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.5); g.gain.setValueAtTime(0.5, t + sec * 0.55); g.gain.linearRampToValueAtTime(0.0001, t + sec); s.connect(f).connect(g).connect(ac.destination); s.start(); s.stop(t + sec + 0.05);
    } catch (e) {}
  }
  return { dur, mouth, say, stop, state, clap, mute(m) { on = !m; if (m) stop(); }, get done() { return !cur || cur.end; }, get heard() { return !!cur && cur.heard; }, get wait() { return !!cur && !cur.end && performance.now() - cur.at < (cur.heard ? 26000 : 1600); } };
})();
