/**
 * city/js/voice.js — 语音遥控机器人(住宅 house.html 和公寓 indoor.html 共用)
 * 依赖:js/tunes.js、js/books.js、js/house-content.js(当地语言的回答和朗读)、js/robots.js、css/voice.css
 * 全局 Voice:
 *   init({ robots: () => [机器人…], lang: 当地语言, ui: 'zh'|'ja'|'en' })
 *     机器人要有:no、on、bat、task、TASKS、power(v)、start(模式, 分钟)、halt()(停下待命)、attend()(停下来听)、come()、charge()、say(文字)、wantSong
 *   handle(文字)   直接处理一句话(打字输入和测试用),返回识别结果
 *   parse(文字)    只识别,不执行:{ nos, all, named, bad, cmd, min, song, book }
 * 说法:"知行5号,做饭 10 分钟"、"知行4号弹茉莉花"、"知行3号读《子夜》"、"ロボット、掃除して"、"Robot, play the piano"…
 *   只说名字:机器人回答"我在",接着再听一句。不说名字:交给上一次回答的机器人。
 * 语音识别用浏览器自带的 SpeechRecognition(Chrome、Edge、Safari 有;声音由浏览器厂商的服务识别);没有的浏览器可以打字。
 */
const Voice = (function () {
  const $ = id => document.getElementById(id), SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const CODE = { zh: 'zh-CN', ja: 'ja-JP', en: 'en-US', nl: 'nl-NL', fr: 'fr-FR' }, LN = { zh: '中文', ja: '日本語', en: 'English', nl: 'Nederlands', fr: 'Français' };
  let O = null, lang = 'zh', cur = null, rec = null, on = false, again = false;

  /* ---------------- 1. 听懂一句话 ---------------- */
  // "知行"常被听成同音字;数字可能是汉字、假名或外语单词
  const NM = '(?:知行|知形|知型|知性|之行|只行|执行|直行|志行|自行|致行|智行|治行|指行|至行|实行|zhi ?xing|ji ?xing|z?hi ?shing|cheers? ?ing|ちこう|ちぎょう|知こう|地行|チコウ|ロボット|機器人|机器人|robotje|robot)';
  const WORDS = { 1: 'one|いち(?=ごう)', 2: 'two|deux|twee|に(?=ごう)', 3: 'three|drie|trois|さん(?=ごう)', 4: 'four|vier|quatre|よん(?=ごう)', 5: 'five|vijf|cinq|ご(?=ごう)', 10: 'ten|tien|dix|じゅう(?=ごう)', 16: 'sixteen|zestien|seize|じゅうろく', 37: 'thirty[ -]?seven|zevenendertig|trente[ -]?sept|さんじゅうなな|さんじゅうしち' };
  const CD = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  function cnNum(s) { if (!s.includes('十')) return +[...s].map(c => CD[c]).join(''); const [a, b] = s.split('十'); return (a ? CD[a] : 1) * 10 + (b ? CD[b] : 0); }
  function norm(t) {
    t = (t || '').replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).toLowerCase().replace(/[,.!?:;\uff0c\u3001\u3002\uff01\uff1f\uff1a\uff1b]/g, ' ');
    [37, 16, 10, 5, 4, 3, 2, 1].forEach(n => { t = t.replace(new RegExp(/[a-z]/.test(WORDS[n]) ? WORDS[n].split('|').map(w => /^[a-z]/.test(w) ? '\\b' + w + '\\b' : w).join('|') : WORDS[n], 'g'), ' ' + n + ' '); });
    return t.replace(/ごう|號/g, '号').replace(/[零〇一二两三四五六七八九十]+/g, m => { const v = cnNum(m); return Number.isFinite(v) ? v : m; }).replace(/\s+/g, ' ').trim();
  }
  // 顺序有意义:先判断开关机、停止,再判断具体动作("afwassen 洗碗"要在"wassen 洗衣"前面)
  const CMD = [
    ['off', /关机|关掉|关闭电源|電源(を)?(切|オフ|落)|シャットダウン|消して|turn off|power off|shut ?down|switch off|uitzetten|zet .*uit|uitschakel|éteins|eteins/],
    ['on', /开机|启动|打开电源|醒醒|起動|電源(を)?(入|オン|つけ)|起きて|turn on|power on|switch on|wake up|aanzetten|zet .*aan|inschakel|allume|réveille/],
    ['stop', /停|别[做弹洗扫读]|不要[做弹洗扫读]|止ま|止め|やめ|ストップ|stop|halt|cancel|hou op|arrête|arrete/],
    ['charge', /充电|充電|charge|charging|opladen|laad .*op|recharge/],
    ['come', /过来|来这|来我这|到我这|来一下|来て|こっち|おいで|come here|come to me|come over|kom (hier|eens|naar)|viens|approche/],
    ['dish', /洗碗|刷碗|洗盘|洗餐具|皿洗い|皿を洗|食器|dishes|dish ?wash|wash(ing)? up|afwas|vaisselle/],
    ['laundry', /洗衣|晾衣|晒衣|洗濯|laundry|wash .*clothes|de was|wassen|lessive|linge/],
    ['cook', /做饭|煮饭|做菜|烧饭|烧菜|炒菜|做.*(早|午|晚)餐|料理|ごはん|ご飯|cook|dinner|lunch|breakfast|koken|kook|cuisin|repas|prépare .*manger/],
    ['piano', /弹|钢琴|鋼琴|演奏|ピアノ|弾|piano|play .*(song|music|tune)|speel|joue/],
    ['read', /读|念|讲故事|看书|読|読書|本を読|読んで|朗読|read|story|voorlezen|lees|lis |lecture|lire/],
    ['sweep', /扫地|打扫|拖地|扫除|清洁|擦地|掃除|そうじ|モップ|sweep|clean|mop|vacuum|schoonma|vegen|dweil|stofzuig|ménage|nettoie|balai/],
    ['tidy', /收拾|整理|归位|片付|片づけ|かたづけ|整頓|tidy|put away|organi[sz]e|opruim|ruim .*op|range/],
    ['manual', /受控|遥控|手动|听我指挥|我来控制|手動|操作|manual|remote control|i.?ll (drive|control)|handbedien|besturing|manuel|contrôle/],
    ['free', /自由|随便|休息|玩|遊|好きに|free|relax|have fun|take a break|vrij|ontspan|libre|repose|amuse/],
    ['time', /几点|時間|何時|what time|hoe laat|quelle heure/], ['battery', /电量|还有多少电|電池|バッテリー|battery|batterij|batterie/],
    ['hello', /你好|您好|早上好|下午好|晚上好|こんにちは|おはよう|こんばんは|hello|\bhi\b|good (morning|evening|afternoon)|hallo|hoi|goede|bonjour|bonsoir|salut/]
  ];
  function parse(text) {
    const t = norm(text), have = O.robots().map(r => r.no), out = { text, t, nos: [], bad: [], named: false, all: /大家|所有|全部|两个都|都去|みんな|全員|everyone|everybody|all robots|both|allemaal|allebei|tous|tout le monde/.test(t), cmd: null, min: null, song: null, book: null };
    let rest = t.replace(new RegExp(NM + '\\s*(?:no|number|nr|nummer|numéro|numero|第|#)?\\s*(\\d+)\\s*(?:号機|号机|号)?', 'g'), (m, n) => { out.named = true; (have.includes(+n) ? out.nos : out.bad).push(+n); return ' '; });
    if (!out.nos.length && !out.bad.length) rest = rest.replace(/第?\s*(\d+)\s*(?:号機|号机|号)/g, (m, n) => { if (have.includes(+n)) { out.named = true; out.nos.push(+n); return ' '; } return m; });
    if (!out.named && new RegExp(NM).test(rest)) { rest = rest.replace(new RegExp(NM, 'g'), ' '); out.named = true; }
    const mm = /(\d+)\s*(?:分钟|分間|分|minutes?|min\b|minuten|minuut)/.exec(rest); if (mm) out.min = Math.max(1, Math.min(60, +mm[1]));
    for (const [k, re] of CMD) if (re.test(rest)) { out.cmd = k; break; }
    out.song = Tunes.find(rest); if (out.song && (!out.cmd || out.cmd === 'free')) out.cmd = 'piano';
    if (!out.song) { out.book = CityBooks.find(HouseContent.loc().cityId, text || ''); if (out.book && !out.cmd) out.cmd = 'read'; if (out.cmd !== 'read') out.book = null; }
    out.rest = rest.trim(); return out;
  }

  /* ---------------- 2. 执行 ---------------- */
  const ph = k => HouseContent.phrase(k);
  function exec(r, p) {
    const c = p.cmd; cur = r;
    const run = f => { if (r.on) f(); else { r.power(true); setTimeout(f, 900); } };
    if (!c) { if (!r.on) r.power(true); else r.attend(); setTimeout(() => r.say((p.rest && p.rest.length > 1 && !p.named) || (p.rest && p.rest.length > 3) ? ph('unknown') : ph('here')), r.on ? 0 : 500); return p.rest.length <= 3; }
    if (c === 'on') { if (r.on) r.say(ph('here')); else r.power(true); }
    else if (c === 'off') { if (r.on) r.power(false); }
    else if (c === 'stop') run(() => { r.halt(); r.say(ph('stopped')); });
    else if (c === 'charge') run(() => { r.say(ph('charge')); r.charge(); });
    else if (c === 'come') run(() => { r.say(ph('come')); r.come(); });
    else if (c === 'time') run(() => { const t = HouseContent.localTime(); r.say(HouseContent.phrase('time').replace('{t}', t.h + ':' + String(t.m).padStart(2, '0'))); });
    else if (c === 'battery') run(() => r.say(ph('bat').replace('{n}', r.bat.toFixed(0))));
    else if (c === 'hello') run(() => r.say(HouseContent.hello() + ' ' + ph('iam').replace('{r}', Robots.name(r.no, HouseContent.replyLang()))));
    else run(() => { if (p.song) r.wantSong = p.song; if (p.book) r.wantBook = p.book; r.start(c, p.min || O.minutes && O.minutes() || 7); });
    return false;
  }
  function handle(text) {
    const p = parse(text), all = O.robots(); let to = p.all ? all : p.nos.map(n => all.find(r => r.no === n));
    show(text);
    if (p.bad.length && !to.length) { const w = Robots.where(p.bad[0]), r = cur && all.includes(cur) ? cur : all[0], msg = ph('nobody').replace('{x}', Robots.name(p.bad[0], HouseContent.replyLang())) ; reply(msg + (w ? '(' + w.n + ')' : '')); if (r.on) r.say(msg); else HouseContent.speak(msg); return p; }
    if (!to.length) to = [cur && all.includes(cur) ? cur : all[0]];
    if (!p.named && !p.cmd && !p.all) { reply(UI().no); return p; }
    let more = false; to.forEach((r, i) => setTimeout(() => { more = exec(r, p) || more; }, i * 1600));
    reply(to.map(r => Robots.name(r.no, O.ui)).join('、') + ' ← ' + (p.cmd ? (TASK(p.cmd) + (p.song ? ' ♪' : '') + (p.book ? '《' + CityBooks.title(p.book, O.ui) + '》' : '') + (p.min ? ' ' + p.min + '′' : '')) : UI().called));
    again = !p.cmd && p.rest.length <= 3; return p;
  }
  const TASK = c => { const k = O.robots()[0].TASKS[c]; const x = { on: '⏻', off: '⏻ ✕', stop: '⏹', charge: '🔋', come: '🚶', time: '🕐', battery: '🔋', hello: '👋' }; return k ? k.icon + ' ' + (k[O.ui] || k.zh) : x[c] || c; };

  /* ---------------- 3. 界面和麦克风 ---------------- */
  const TX = {
    zh: { btn: '语音', tap: '点麦克风说话', hear: '正在听…', none: '这个浏览器不支持语音识别,请在下面打字(手机上建议用 Chrome 或 Safari)', deny: '没有麦克风权限:请在浏览器地址栏旁边允许麦克风', net: '语音识别连不上网络,可以先打字', no: '没听懂。可以说"{r},做饭 10 分钟"', called: '呼叫', send: '发送', ph: '也可以打字,例如:{r} 弹钢琴', say: '说什么语言' },
    ja: { btn: '音声', tap: 'マイクを押して話す', hear: '聞いています…', none: 'このブラウザは音声認識に対応していません。下に入力してください', deny: 'マイクの使用を許可してください', net: '音声認識に接続できません。入力もできます', no: 'わかりませんでした。「{r}、料理して」のように話してください', called: '呼び出し', send: '送信', ph: '入力もできます:{r} ピアノを弾いて', say: '話す言語' },
    en: { btn: 'Voice', tap: 'Tap the mic and speak', hear: 'Listening…', none: 'This browser has no speech recognition — type below instead', deny: 'Microphone blocked: allow it in the address bar', net: 'Speech service unreachable — you can type', no: 'Sorry? Try "{r}, cook for 10 minutes"', called: 'called', send: 'Send', ph: 'Or type: {r} play the piano', say: 'Language' }
  };
  const UI = () => { const a = TX[O.ui] || TX.zh, n = Robots.name(O.robots()[0].no, O.ui), b = {}; for (const k in a) b[k] = a[k].replace('{r}', n); return b; };
  const show = s => { $('vheard').textContent = '🗣 ' + s; }, reply = s => { $('vrep').textContent = s; };
  function init(o) {
    O = o; lang = o.lang; cur = null; HouseContent.setReplyLang(null);
    if (!$('vbtn')) {
      const b = document.createElement('button'); b.id = 'vbtn'; document.body.appendChild(b); const p = document.createElement('div'); p.id = 'vp'; p.hidden = true; document.body.appendChild(p);
      p.innerHTML = '<div class="vh"><span id="vst"></span><select id="vlang"></select><button id="vx">✕</button></div><div id="vheard"></div><div id="vrep"></div><div class="vi"><input id="vin" autocomplete="off" enterkeyhint="send"><button id="vsend"></button></div><div id="vchips"></div>';
      b.onclick = () => { if (on) { stopRec(); return; } p.hidden = false; listen(); };
      $('vx').onclick = () => { p.hidden = true; stopRec(); };
      const send = () => { const v = $('vin').value.trim(); if (!v) return; $('vin').value = ''; handle(v); again = false; };
      $('vsend').onclick = send; $('vin').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) send(); }; $('vin').onkeyup = e => e.stopPropagation();
      $('vlang').onchange = e => { lang = e.target.value; HouseContent.setReplyLang(lang === O.lang ? null : lang); e.target.blur(); };
    }
    refresh();
  }
  /** 换城市或换界面语言以后重写文字 */
  function refresh(ui) {
    if (!O) return; if (ui) O.ui = ui; const u = UI(), rs = O.robots(); $('vbtn').innerHTML = '🎤'; $('vbtn').title = u.btn; $('vst').textContent = u.tap; $('vsend').textContent = u.send; $('vin').placeholder = u.ph; $('vheard').textContent = ''; $('vrep').textContent = '';
    $('vlang').innerHTML = [O.lang, ...Object.keys(CODE).filter(k => k !== O.lang)].map(k => `<option value="${k}">${LN[k]}</option>`).join(''); $('vlang').value = lang;
    const T = rs[0].TASKS, ks = ['cook', 'piano', 'sweep', 'read'];
    $('vchips').innerHTML = rs.map((r, i) => { const n = Robots.name(r.no, O.lang), k = ks[i % 4]; return `<button>${n}</button><button>${n} ${T[k][O.lang] || T[k].en}</button>`; }).join('') + ['laundry', 'free'].map(k => `<button>${T[k][O.lang] || T[k].en}</button>`).join('');
    $('vchips').querySelectorAll('button').forEach(b => b.onclick = () => { handle(b.textContent); again = false; });
  }
  function stopRec() { again = false; if (rec) try { rec.abort(); } catch (e) {} mark(false); }
  function mark(v) { on = v; $('vbtn').classList.toggle('on', v); $('vst').textContent = v ? UI().hear + ' ' + LN[lang] : UI().tap; }
  function listen() {
    if (!SR) { $('vst').textContent = UI().none; $('vin').focus(); return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    rec = new SR(); rec.lang = CODE[lang]; rec.interimResults = true; rec.maxAlternatives = 4; rec.continuous = false; let done = false, err = '';
    rec.onresult = e => {
      const r = e.results[e.results.length - 1]; show(r[0].transcript); if (!r.isFinal || done) return; done = true;
      // 在几个候选里挑一个能听懂的(先要求有名字和动作,再要求有动作)
      const alt = [...r].map(a => a.transcript), pick = alt.find(a => { const p = parse(a); return p.nos.length && p.cmd; }) || alt.find(a => parse(a).cmd) || alt.find(a => parse(a).named) || alt[0]; handle(pick);
    };
    rec.onerror = e => { err = e.error; };
    rec.onend = () => { mark(false); if (err === 'not-allowed' || err === 'service-not-allowed') $('vst').textContent = UI().deny; else if (err === 'network') $('vst').textContent = UI().net;
      if (again && !$('vp').hidden) { again = false; const t0 = Date.now(), w = setInterval(() => { if (Date.now() - t0 > 900 && !(window.speechSynthesis && speechSynthesis.speaking) || Date.now() - t0 > 6000) { clearInterval(w); if (!$('vp').hidden && !on) listen(); } }, 200); } };
    try { rec.start(); mark(true); } catch (e) { mark(false); }
  }
  return { init, refresh, handle, parse, get listening() { return on; } };
})();
