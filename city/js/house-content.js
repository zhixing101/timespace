/**
 * city/js/house-content.js — 家里的"内容":按城市本地化的书、名画、电视节目、音乐、问候语
 * 依赖:js/tunes.js(曲谱和合成钢琴)、js/books.js(书);画和挂轴的贴图用到 lib/three.min.js(公寓页面不用贴图,可以不加载)
 * 提供(全局 HouseContent):
 *   setCity(id)、loc(当前本地化数据)、books()、paintingTex()、scrollTex()、localTime()、greet()、speak(text)
 *   Tune:音乐播放器(合成钢琴音色)play(id, onNote) / stop() / LIST()
 *   TV:电视画面 draw(ctx, w, h, t, channel)
 * 说明:书的"内容"是我们写的概要和背景介绍,不是原书摘抄;名画是程序画的示意图,下方注明原作信息;
 *      电视播放的是原创动画短片,片单里列出当地真实的经典电影和简介(不播放原片)。
 */
const HouseContent = (function () {
  /* ---------------- 1. 城市 → 本地化 ---------------- */
  const LOC = {
    jp: { tz: 'Asia/Tokyo', lang: 'ja', voice: 'ja-JP', name: '日本' },
    cn: { tz: 'Asia/Shanghai', lang: 'zh', voice: 'zh-CN', name: '中国' },
    nl: { tz: 'Europe/Amsterdam', lang: 'nl', voice: 'nl-NL', name: '荷兰' },
    gb: { tz: 'Europe/London', lang: 'en', voice: 'en-GB', name: '英国' },
    fr: { tz: 'Europe/Paris', lang: 'fr', voice: 'fr-FR', name: '法国' },
    us: { tz: 'America/New_York', lang: 'en', voice: 'en-US', name: '美国' }
  };
  const CITY = { tokyo: 'jp', kyoto: 'jp', shanghai: 'cn', chengdu: 'cn', hangzhou: 'cn', datong: 'cn', dalian: 'cn', amsterdam: 'nl', london: 'gb', cambridge: 'gb', paris: 'fr', newyork: 'us' };
  let key = 'jp', cityId = 'tokyo';
  function setCity(id) { cityId = id || 'tokyo'; key = CITY[cityId] || 'jp'; Tunes.setLocal(key); }

  // 回答用的语言:默认当地语言;语音遥控里换了语言,就用那种语言回答
  const VOICE = { zh: 'zh-CN', ja: 'ja-JP', en: 'en-GB', nl: 'nl-NL', fr: 'fr-FR' };
  let reply = null; const lg = () => reply || LOC[key].lang;

  /* ---------------- 2. 时间、问候、语音 ---------------- */
  function localTime() {
    const d = new Date(), f = new Intl.DateTimeFormat('en-GB', { timeZone: LOC[key].tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(d);
    const g = t => +f.find(p => p.type === t).value;
    return { h: g('hour') % 24, m: g('minute'), s: g('second'), ms: d.getMilliseconds() };
  }
  const GREET = {
    ja: ['おはようございます', 'こんにちは', 'こんばんは', 'おやすみなさい'],
    zh: ['早上好', '下午好', '晚上好', '晚安'],
    nl: ['Goedemorgen', 'Goedemiddag', 'Goedenavond', 'Welterusten'],
    en: ['Good morning', 'Good afternoon', 'Good evening', 'Good night'],
    fr: ['Bonjour', 'Bon après-midi', 'Bonsoir', 'Bonne nuit']
  };
  function greet() { const h = localTime().h, i = h >= 5 && h < 11 ? 0 : h >= 11 && h < 18 ? 1 : h >= 18 && h < 22 ? 2 : 3; return GREET[lg()][i]; }
  /** 新年问候(按当地日期):12 月 31 日预祝新年快乐,1 月 1 日祝元旦快乐,其他日子没有 */
  const EVE = { zh: y => `预祝 ${y} 年新年快乐!`, ja: y => `もうすぐ${y}年ですね。よいお年をお迎えください!`, en: y => `Wishing you a very happy New Year ${y}!`, nl: y => `Alvast een gelukkig ${y}!`, fr: y => `Bonnes fêtes de fin d’année, et une très bonne année ${y} !` };
  const NEWYEAR = { zh: y => `${y} 元旦快乐!`, ja: y => `明けましておめでとうございます!${y}年もよろしくお願いします。`, en: y => `Happy New Year ${y}!`, nl: y => `Gelukkig nieuwjaar ${y}!`, fr: y => `Bonne année ${y} !` };
  function festival() { const f = new Intl.DateTimeFormat('en-GB', { timeZone: LOC[key].tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()), g = t => +f.find(p => p.type === t).value, y = g('year'), k = g('month') * 100 + g('day'); return k === 1231 ? EVE[lg()](y + 1) : k === 101 ? NEWYEAR[lg()](y) : ''; }
  /** 见面问候:早上好 / こんにちは…,加上新年问候 */
  const hello = () => { const h = localTime().h; return (h >= 22 || h < 5 ? GREET[lg()][2] : greet()) + '!' + (lg() === 'zh' || lg() === 'ja' ? '' : ' ') + festival(); };   // 夜里见面说"晚上好",不说"晚安"
  /** 机器人回答"收到,预计 N 分钟完成" */
  function ack(task, min) {
    const l = lg(), n = Math.round(min * 10) / 10;
    return { ja: `了解しました。${task.ja}を始めます。約${n}分で終わります。`, zh: `收到!开始${task.zh},预计 ${n} 分钟完成。`, nl: `Begrepen. Ik begin met ${task.nl}. Ongeveer ${n} minuten.`, en: `Got it. Starting ${task.en}. About ${n} minutes.`, fr: `Bien reçu. Je commence : ${task.fr}. Environ ${n} minutes.` }[l];
  }
  const PHRASE = {
    done: { ja: '終わりました!', zh: '完成啦!', nl: 'Klaar!', en: 'All done!', fr: 'Terminé !' },
    low: { ja: '電池が少ないので、充電してきます。', zh: '电量低于 10%,我先去充电。', nl: 'Mijn batterij is bijna leeg, ik ga opladen.', en: 'Battery below 10%. Going to recharge.', fr: 'Batterie faible, je vais me recharger.' },
    full: { ja: '充電完了。続きをします。', zh: '充满啦,继续干活。', nl: 'Opgeladen! Ik ga verder.', en: 'Fully charged. Back to work.', fr: 'Rechargé ! Je continue.' },
    meal: { ja: 'ごはんができましたよ。', zh: '饭做好啦,快来吃吧!', nl: 'Het eten is klaar!', en: 'Dinner is ready!', fr: 'Le repas est prêt !' },
    bird: { ja: 'ピーちゃん、こんにちは。', zh: '小鸟你好呀!', nl: 'Hallo vogeltje!', en: 'Hello, little bird!', fr: 'Bonjour, petit oiseau !' },
    off: { ja: '電源を切ります。', zh: '关机了,再见。', nl: 'Ik ga uit. Tot ziens.', en: 'Powering off. Bye!', fr: 'Je m’éteins. Au revoir !' },
    free: { ja: 'はい、自由にしますね。', zh: '好的,我自由活动啦。', nl: 'Oké, ik ga mijn eigen gang.', en: 'Okay, free time for me.', fr: 'D’accord, temps libre !' },
    here: { ja: 'はい、ご用でしょうか。', zh: '我在,请吩咐。', nl: 'Ja, ik luister.', en: 'Yes, I am listening.', fr: 'Oui, je vous écoute.' },
    iam: { ja: '{r}です。', zh: '我是{r}。', nl: 'Ik ben {r}.', en: 'I am {r}.', fr: 'Je suis {r}.' },
    unknown: { ja: 'すみません、もう一度お願いします。', zh: '我没听懂,请再说一遍。', nl: 'Sorry, dat begreep ik niet.', en: 'Sorry, I did not get that.', fr: 'Pardon, je n’ai pas compris.' },
    nobody: { ja: '{x}はこの家にいません。', zh: '{x}不在这个家里。', nl: '{x} woont niet in dit huis.', en: '{x} is not in this home.', fr: '{x} n’est pas dans cette maison.' },
    stopped: { ja: 'わかりました。やめます。', zh: '好的,我停下来了。', nl: 'Oké, ik stop.', en: 'Okay, stopping.', fr: 'D’accord, j’arrête.' },
    charge: { ja: '充電してきます。', zh: '好的,我去充电。', nl: 'Ik ga opladen.', en: 'Going to recharge.', fr: 'Je vais me recharger.' },
    come: { ja: '今行きます。', zh: '来啦!', nl: 'Ik kom eraan.', en: 'Coming!', fr: 'J’arrive !' },
    time: { ja: '今は{t}です。', zh: '现在是 {t}。', nl: 'Het is nu {t}.', en: 'It is {t}.', fr: 'Il est {t}.' },
    bat: { ja: '電池は{n}パーセントです。', zh: '电量还有百分之{n}。', nl: 'Mijn batterij is {n} procent.', en: 'My battery is at {n} percent.', fr: 'Ma batterie est à {n} pour cent.' },
    busy: { ja: '{x}が使っています。少し待ってください。', zh: '{x}正在用那里,等一下吧。', nl: '{x} is daar al bezig. Even wachten.', en: '{x} is already working there. Please wait.', fr: '{x} y travaille déjà. Un instant.' },
    poop: { ja: 'あ、鳥のフンだ。きれいにします。', zh: '咦,小鸟拉便便了,我来擦干净。', nl: 'Oei, vogelpoep. Ik maak het schoon.', en: 'Oops, bird droppings. Cleaning up.', fr: 'Oh, une fiente. Je nettoie.' }
  };
  const phrase = k => PHRASE[k][lg()];
  // 刚打开页面时浏览器不让网页出声:先记下来,等第一次点屏幕或按键再读
  let later = [];
  function speakSoon(text) {
    const ua = navigator.userActivation; if (!ua || ua.hasBeenActive) { speak(text); return; }
    later.push(text); if (later.length > 1) return; const go = () => { removeEventListener('pointerup', go, true); removeEventListener('keydown', go, true); const t = later.join(' '); later = []; if (!window.speechSynthesis || !speechSynthesis.speaking) speak(t); }; addEventListener('pointerup', go, true); addEventListener('keydown', go, true);
  }
  let voices = [];
  try { speechSynthesis.onvoiceschanged = () => { voices = speechSynthesis.getVoices(); }; voices = speechSynthesis.getVoices(); } catch (e) {}
  /** 朗读;lang 不写时用回答语言('ja'、'zh'…) */
  function speak(text, rate, spk) {
    try {
      if (!window.speechSynthesis || !text) return;
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text), lang = spk ? VOICE[spk] : reply ? VOICE[reply] : LOC[key].voice;
      u.lang = lang; u.rate = rate || 1; u.pitch = 1.25;
      const v = voices.find(v => v.lang === lang) || voices.find(v => v.lang && v.lang.startsWith(lang.slice(0, 2))); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------------- 3. 书 ---------------- */
  // 每座城市的书在 js/books.js
  function books() { return CityBooks.of(cityId); }

  /* ---------------- 4. 名画(程序画的示意)---------------- */
  const PAINT = {
    jp: { n: '神奈川沖浪裏(神奈川冲浪里)', a: '葛饰北斋', y: '约 1831 年', i: '浮世绘《富岳三十六景》之一。巨浪像爪子一样扑向小船,远处是小小的富士山。影响了梵高、德彪西等欧洲艺术家。' },
    cn: { n: '千里江山图(局部示意)', a: '王希孟', y: '1113 年(北宋)', i: '18 岁的王希孟画的青绿山水长卷,长近 12 米,石青石绿颜色至今鲜艳。现藏北京故宫博物院。' },
    nl: { n: 'De sterrennacht(星月夜)', a: '文森特·梵高(荷兰)', y: '1889 年', i: '梵高在法国圣雷米疗养院的窗前画下旋转的星空和柏树。现藏纽约现代艺术博物馆。' },
    gb: { n: 'The Fighting Temeraire(战舰无畏号)', a: 'J.M.W. 透纳', y: '1839 年', i: '一艘老战舰被小蒸汽拖船拖去拆解,夕阳满天,象征帆船时代的结束。2005 年被评为"英国最伟大的画作"。现藏伦敦国家美术馆。' },
    fr: { n: 'Impression, soleil levant(印象·日出)', a: '克劳德·莫奈', y: '1872 年', i: '画的是勒阿弗尔港的清晨。"印象派"这个名字就来自这幅画。现藏巴黎马蒙丹美术馆。' },
    us: { n: 'The Oxbow(牛轭湖)', a: '托马斯·科尔', y: '1836 年', i: '哈德逊河画派的代表作:左边是暴风雨中的荒野,右边是阳光下的农田。现藏纽约大都会艺术博物馆。' }
  };
  function painting() { return PAINT[key]; }
  function paintingTex() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 432; const g = c.getContext('2d'), W = 640, H = 432;
    const draw = {
      jp() {
        g.fillStyle = '#efe3c6'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#c9b48a'; for (let i = 0; i < 40; i++) g.fillRect(0, i * 11, W, 1);
        g.fillStyle = '#2b4a7a'; g.beginPath(); g.moveTo(430, 300); g.lineTo(470, 255); g.lineTo(510, 300); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(458, 268); g.lineTo(470, 255); g.lineTo(482, 268); g.fill();
        const wave = (x0, y0, s) => { g.fillStyle = '#1f3c6e'; g.beginPath(); g.moveTo(x0 - 200 * s, H); g.bezierCurveTo(x0 - 180 * s, y0 + 80 * s, x0 - 60 * s, y0 - 120 * s, x0 + 60 * s, y0 - 60 * s); g.bezierCurveTo(x0 + 120 * s, y0 - 30 * s, x0 + 80 * s, y0 + 20 * s, x0 + 40 * s, y0 + 10 * s); g.bezierCurveTo(x0, y0 + 40 * s, x0 + 40 * s, y0 + 100 * s, x0 + 160 * s, H); g.fill();
          g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { const a = i / 13, x = x0 - 60 * s + a * 150 * s, y = y0 - 80 * s + Math.sin(a * 3) * 30 * s; g.beginPath(); g.arc(x, y, 9 * s, 0, Math.PI * 2); g.fill(); } };
        wave(200, 200, 1.4); wave(560, 330, 0.6);
        g.fillStyle = '#e8dcc0'; for (const [x, y, r] of [[300, 320, 0.3], [420, 340, 0.35]]) { g.save(); g.translate(x, y); g.rotate(r); g.fillRect(-70, -8, 140, 16); g.restore(); }
      },
      cn() {
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#e9dfc4'); sky.addColorStop(1, '#d9caa0'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        const peak = (x, w, h, c1, c2) => { const gr = g.createLinearGradient(0, H - h, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, H); for (let i = 0; i <= 10; i++) { const a = i / 10; g.lineTo(x - w + a * 2 * w, H - h * Math.sin(a * Math.PI) * (0.8 + 0.2 * Math.sin(i * 7))); } g.fill(); };
        peak(120, 160, 300, '#1f6f78', '#7a8a55'); peak(330, 200, 360, '#1d5c80', '#9a8a50'); peak(540, 150, 260, '#2a7d6a', '#8a7a48');
        g.fillStyle = '#b7d3c6'; g.fillRect(0, 370, W, 62); g.fillStyle = '#7a4a2a'; for (const x of [80, 420]) { g.fillRect(x, 340, 40, 30); g.beginPath(); g.moveTo(x - 6, 340); g.lineTo(x + 20, 325); g.lineTo(x + 46, 340); g.fill(); }
      },
      nl() {
        g.fillStyle = '#1b2f6b'; g.fillRect(0, 0, W, H);
        for (let k = 0; k < 9; k++) { g.strokeStyle = ['#3c64b4', '#7fa7e0', '#c9d9f0'][k % 3]; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 59, x = a * W, y = 80 + k * 18 + Math.sin(a * 9 + k) * 26; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
        for (const [x, y, r] of [[120, 90, 26], [260, 60, 18], [400, 110, 22], [520, 70, 30], [330, 180, 16]]) { g.fillStyle = '#f7e27a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff6b0'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r + 10, 0, 7); g.stroke(); }
        g.fillStyle = '#f2d24b'; g.beginPath(); g.arc(580, 60, 34, 0, 7); g.fill();
        g.fillStyle = '#2a3a5a'; g.fillRect(0, 330, W, 102); g.fillStyle = '#ffd54f'; for (let i = 0; i < 20; i++) g.fillRect(200 + i * 18, 350 + (i % 3) * 14, 5, 5);
        g.fillStyle = '#0f1f1a'; g.beginPath(); g.moveTo(60, H); g.bezierCurveTo(40, 300, 110, 200, 90, 60); g.bezierCurveTo(140, 200, 150, 320, 160, H); g.fill();
      },
      gb() {
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#8fb0c8'); sky.addColorStop(0.5, '#f3c35a'); sky.addColorStop(0.75, '#e2702c'); sky.addColorStop(1, '#5a4a40'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(470, 300, 26, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,120,0.5)'; g.fillRect(0, 320, W, 112);
        g.fillStyle = 'rgba(230,230,220,0.9)'; g.fillRect(160, 160, 6, 160); g.fillRect(200, 140, 6, 180); g.fillRect(240, 170, 6, 150); g.fillRect(140, 300, 140, 30);
        g.fillStyle = '#2a2420'; g.fillRect(300, 305, 70, 18); g.fillRect(325, 260, 8, 50); g.fillStyle = '#a33'; g.beginPath(); g.arc(329, 252, 10, 0, 7); g.fill();
      },
      fr() {
        g.fillStyle = '#5f7e93'; g.fillRect(0, 0, W, H); const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#8aa0aa'); sky.addColorStop(1, '#4a6a80'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(160,170,170,0.6)'; for (let i = 0; i < 8; i++) g.fillRect(60 + i * 70, 80 + (i % 3) * 20, 4, 140);
        g.fillStyle = '#ff6a2a'; g.beginPath(); g.arc(380, 160, 22, 0, 7); g.fill();
        for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,110,40,' + (0.9 - i * 0.1) + ')'; g.fillRect(365 + Math.sin(i) * 6, 230 + i * 18, 30, 5); }
        g.fillStyle = '#2a3a48'; for (const [x, y] of [[200, 330], [300, 360], [450, 380]]) { g.fillRect(x, y, 40, 8); g.fillRect(x + 18, y - 18, 3, 18); }
      },
      us() {
        const sky = g.createLinearGradient(0, 0, W, 0); sky.addColorStop(0, '#4a4f58'); sky.addColorStop(0.5, '#9fb6c8'); sky.addColorStop(1, '#dfe8ee'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = '#5c6e3a'; g.beginPath(); g.moveTo(0, 260); g.bezierCurveTo(200, 230, 400, 250, W, 240); g.lineTo(W, H); g.lineTo(0, H); g.fill();
        g.strokeStyle = '#d5dfe2'; g.lineWidth = 34; g.beginPath(); g.moveTo(220, 400); g.bezierCurveTo(600, 380, 600, 280, 380, 300); g.bezierCurveTo(250, 310, 300, 260, 520, 250); g.stroke();
        g.fillStyle = '#9aa860'; for (let i = 0; i < 12; i++) g.fillRect(330 + (i % 4) * 60, 320 + Math.floor(i / 4) * 24, 50, 18);
        g.fillStyle = '#2f3a1e'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 200); g.lineTo(80, 180); g.lineTo(160, 300); g.lineTo(140, H); g.fill();
      }
    };
    draw[key]();
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, H - 28, W, 28); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(PAINT[key].n + ' — ' + PAINT[key].a + '(示意)', 10, H - 9);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function scrollTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 340; const g = c.getContext('2d');
    g.fillStyle = '#5a6b4a'; g.fillRect(0, 0, 128, 340); g.fillStyle = '#f3ecd8'; g.fillRect(14, 30, 100, 280);
    g.fillStyle = '#111'; g.font = 'bold 50px serif'; ['一', '期', '一', '会'].forEach((ch, i) => g.fillText(ch, 39, 90 + i * 58));
    g.fillStyle = '#b71c1c'; g.fillRect(80, 285, 16, 16);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ---------------- 5. 音乐:曲谱和合成钢琴在 js/tunes.js(住宅、公寓共用) ---------------- */
  const Tune = Tunes;

  /* ---------------- 6. 电视:片单 + 原创动画画面 ---------------- */
  const FILMS = {
    jp: [['東京物語', 1953, '小津安二郎', '老夫妇从尾道到东京看望儿女,却发现孩子们各自忙碌。安静而深情的家庭电影。', 'city'], ['七人の侍', 1954, '黒澤明', '贫穷的村民请来七位武士保护村庄抵抗山贼。', 'field'], ['となりのトトロ', 1988, '宮崎駿', '姐妹俩搬到乡下,在森林里遇见神奇的生物。', 'forest'], ['千と千尋の神隠し', 2001, '宮崎駿', '女孩千寻误入神灵的世界,为救父母在汤屋工作。获奥斯卡最佳动画长片。', 'night']],
    cn: [['城南旧事', 1983, '吴贻弓', '小英子眼中二十年代北京城南的人和事。', 'city'], ['大闹天宫', 1961, '万籁鸣', '上海美术电影制片厂的动画经典,孙悟空大闹天宫。', 'sky'], ['哪吒之魔童降世', 2019, '饺子', '"我命由我不由天"的哪吒成长故事。', 'fire'], ['流浪地球', 2019, '郭帆', '太阳即将膨胀,人类推动地球离开太阳系。', 'space']],
    nl: [['Antonia', 1995, 'Marleen Gorris', '一位女性和她几代家人在荷兰乡村的生活。获奥斯卡最佳外语片。', 'field'], ['Karakter', 1997, 'Mike van Diem', '二十年代鹿特丹,一个年轻人和严厉父亲之间的故事。获奥斯卡最佳外语片。', 'city'], ['Nijntje de film', 2013, 'Hans Perk', '米菲兔的动画电影。', 'forest']],
    gb: [['Chariots of Fire(烈火战车)', 1981, 'Hugh Hudson', '剑桥大学和苏格兰的两位短跑运动员备战 1924 年巴黎奥运会。海边奔跑的片头非常有名。', 'beach'], ['Paddington', 2014, 'Paul King', '来自秘鲁的小熊帕丁顿在伦敦找到新家。', 'city'], ['Wallace & Gromit: The Wrong Trousers', 1993, 'Nick Park', '黏土动画:发明家华莱士和聪明的狗格罗米特。', 'night']],
    fr: [['Le Ballon rouge(红气球)', 1956, 'Albert Lamorisse', '巴黎小男孩和一只会跟着他走的红气球。', 'city'], ['Amélie(天使爱美丽)', 2001, 'Jean-Pierre Jeunet', '蒙马特咖啡馆女服务员悄悄帮助身边的人。', 'night'], ['Les Choristes(放牛班的春天)', 2004, 'Christophe Barratier', '音乐老师用合唱改变了一群孩子。', 'field']],
    us: [['The Wizard of Oz(绿野仙踪)', 1939, 'Victor Fleming', '多萝西和朋友们沿着黄砖路去找奥兹巫师。', 'field'], ['E.T.', 1982, 'Steven Spielberg', '男孩和迷路的外星人成为朋友,骑自行车飞过月亮。', 'night'], ['Toy Story(玩具总动员)', 1995, 'John Lasseter', '第一部全电脑动画长片,玩具们的冒险。', 'city'], ['Night at the Museum', 2006, 'Shawn Levy', '纽约自然历史博物馆的展品晚上都活了过来。', 'space']]
  };
  function films() { return FILMS[key]; }
  const TV = {
    CH: [{ id: 'film', n: '经典电影' }, { id: 'clock', n: '时钟·天气' }, { id: 'toon', n: '动画:机器人和小鸟' }, { id: 'music', n: '音乐' }],
    draw(g, W, H, t, ch, idx) {
      g.save();
      if (ch === 'film') {
        const F = FILMS[key], f = F[Math.floor(t / 12) % F.length], k = (t % 12) / 12;
        scene(g, W, H, t, f[4]);
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, H - 70, W, 70); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.fillText(`${f[0]}(${f[1]}) ${f[2]}`, 14, H - 42);
        g.font = '15px sans-serif'; wrap(g, f[3], 14, H - 20, W - 28, 18);
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '12px sans-serif'; g.fillText('经典片单 · 画面为原创动画示意', W - 190, 18); g.fillStyle = '#e53935'; g.fillRect(0, H - 4, W * k, 4);
      } else if (ch === 'clock') {
        const lt = localTime(); g.fillStyle = '#0d47a1'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 72px sans-serif';
        g.fillText(String(lt.h).padStart(2, '0') + ':' + String(lt.m).padStart(2, '0'), 40, 120); g.font = '24px sans-serif'; g.fillText(LOC[key].name + ' 当地时间 · ' + greet(), 40, 165);
        g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(W - 110, 100, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '18px sans-serif'; g.fillText('☀ 晴 · 出门注意交通安全', 40, 220);
      } else if (ch === 'toon') toon(g, W, H, t);
      else { g.fillStyle = '#1a1a2e'; g.fillRect(0, 0, W, H); const c = Tune.cur(); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.fillText(c ? '♪ ' + c.s.n : '♪ 用"音乐"按钮选一首曲子', 20, 50);
        for (let i = 0; i < 32; i++) { const h = c ? (Math.sin(t * 6 + i * 0.7) * 0.5 + 0.5) * (Math.sin(t * 2.3 + i) * 0.4 + 0.6) * 160 : 6; g.fillStyle = `hsl(${i * 11},80%,60%)`; g.fillRect(20 + i * (W - 40) / 32, H - 30 - h, (W - 40) / 32 - 3, h); } }
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = 'bold 14px sans-serif'; g.fillText('CH ' + (idx + 1), 12, 18);
      g.restore();
    }
  };
  function wrap(g, s, x, y, w, lh) { let line = ''; const out = []; for (const ch of s) { if (g.measureText(line + ch).width > w) { out.push(line); line = ch; } else line += ch; } out.push(line); out.slice(0, 1).forEach((l, i) => g.fillText(l + (out.length > 1 ? '…' : ''), x, y + i * lh)); }
  /** 原创的场景画面:按电影气氛画 */
  function scene(g, W, H, t, kind) {
    const sky = { city: ['#87b5e5', '#dde9f5'], field: ['#9ccff0', '#f3f0d0'], forest: ['#8fd0a0', '#e8f5d0'], night: ['#0b1a3a', '#2a3a6a'], sky: ['#ffb74d', '#ffe0b2'], fire: ['#4a0e0e', '#d84315'], space: ['#000010', '#101040'], beach: ['#9fd3f7', '#fff3d6'] }[kind] || ['#87b5e5', '#fff'];
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (kind === 'night' || kind === 'space') { g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) g.fillRect((i * 97 + t * (kind === 'space' ? 30 : 2)) % W, (i * 53) % (H * 0.7), 2, 2); g.fillStyle = '#fff8d0'; g.beginPath(); g.arc(W * 0.75, H * 0.25, 30, 0, 7); g.fill(); }
    if (kind === 'city' || kind === 'night') { for (let i = 0; i < 12; i++) { const h = 60 + (i * 37) % 120, x = i * W / 12; g.fillStyle = kind === 'night' ? '#1a2440' : '#7d8aa0'; g.fillRect(x, H - 70 - h, W / 12 - 4, h); g.fillStyle = '#ffe082'; for (let j = 0; j < 6; j++) if ((i + j) % 3) g.fillRect(x + 6 + (j % 2) * 18, H - 60 - h + 12 + Math.floor(j / 2) * 22, 8, 8); } }
    if (kind === 'field' || kind === 'forest' || kind === 'beach') { g.fillStyle = kind === 'beach' ? '#e9d8a6' : '#6aa84f'; g.fillRect(0, H * 0.62, W, H); if (kind === 'beach') { g.fillStyle = '#4fa3d9'; g.fillRect(0, H * 0.5, W, H * 0.12); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) g.fillRect((i * 80 + t * 40) % W, H * 0.6, 40, 3); } }
    if (kind === 'forest') for (let i = 0; i < 8; i++) { g.fillStyle = '#2e7d32'; g.beginPath(); g.arc(i * 90 + 30, H * 0.5, 50, 0, 7); g.fill(); }
    if (kind === 'fire') for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(255,${120 + i * 6},0,0.6)`; g.beginPath(); g.arc((i * 61) % W, H - ((t * 60 + i * 30) % H), 10, 0, 7); g.fill(); }
    if (kind === 'sky') for (let i = 0; i < 5; i++) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse((i * 160 + t * 20) % (W + 100) - 50, 60 + i * 30, 50, 16, 0, 0, 7); g.fill(); }
    // 原创小角色:奔跑的小人(剪影)
    const x = (t * 60) % (W + 60) - 30, y = H * 0.62 - 8, ph = Math.sin(t * 10);
    g.strokeStyle = kind === 'night' || kind === 'space' || kind === 'fire' ? '#fff' : '#333'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.arc(x, y - 44, 8, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, y - 36); g.lineTo(x, y - 14); g.moveTo(x, y - 14); g.lineTo(x + ph * 10, y); g.moveTo(x, y - 14); g.lineTo(x - ph * 10, y); g.moveTo(x, y - 30); g.lineTo(x + ph * 10, y - 20); g.moveTo(x, y - 30); g.lineTo(x - ph * 10, y - 20); g.stroke();
  }
  /** 原创动画:白蓝机器人和黄色小鸟 */
  function toon(g, W, H, t) {
    g.fillStyle = '#fff3e0'; g.fillRect(0, 0, W, H); g.fillStyle = '#d7ccc8'; g.fillRect(0, H * 0.72, W, H);
    const rx = W * 0.35 + Math.sin(t * 0.8) * 60, ry = H * 0.72, step = Math.sin(t * 4);
    g.fillStyle = '#fff'; g.strokeStyle = '#90a4ae'; g.lineWidth = 2;
    g.fillRect(rx - 18, ry - 120, 36, 50); g.strokeRect(rx - 18, ry - 120, 36, 50);
    g.fillStyle = '#1e40af'; g.fillRect(rx - 22, ry - 120, 10, 12); g.fillRect(rx + 12, ry - 120, 10, 12); g.fillRect(rx - 16, ry - 72, 32, 12);
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(rx - 8, ry - 60); g.lineTo(rx - 8 + step * 10, ry - 6); g.moveTo(rx + 8, ry - 60); g.lineTo(rx + 8 - step * 10, ry - 6); g.stroke();
    g.strokeStyle = '#ccc'; g.lineWidth = 2; g.beginPath(); g.ellipse(rx, ry - 140, 22, 13, 0, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(rx, ry - 140, 22, 13, 0, 0, 7); g.fill(); g.fillStyle = '#1e3a8a'; g.beginPath(); g.ellipse(rx - 8, ry - 140, 6, 6, 0, 0, 7); g.ellipse(rx + 8, ry - 140, 6, 6, 0, 0, 7); g.fill();
    const bx = rx + Math.cos(t * 1.5) * 70, by = ry - 170 + Math.sin(t * 3) * 20, fl = Math.sin(t * 20) * 8;
    g.fillStyle = '#fff59d'; g.beginPath(); g.ellipse(bx, by, 14, 10, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(bx - 4, by - 2); g.lineTo(bx - 14, by - 12 - fl); g.lineTo(bx + 6, by - 2); g.fill();
    g.fillStyle = '#ff8a65'; g.beginPath(); g.arc(bx + 8, by + 1, 3, 0, 7); g.fill(); g.strokeStyle = '#fdd835'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 6, by - 8); g.lineTo(bx + 4, by - 20); g.moveTo(bx + 8, by - 8); g.lineTo(bx + 10, by - 19); g.stroke();
    g.fillStyle = '#333'; g.font = 'bold 18px sans-serif'; g.fillText(['机器人:早上好!', '小鸟:啾啾~', '机器人:一起打扫吧', '小鸟:我来帮忙!'][Math.floor(t / 3) % 4], 20, 36);
  }

  return { setCity, loc: () => ({ key, cityId, ...LOC[key] }), books, painting, paintingTex, scrollTex, localTime, greet, hello, festival, speakSoon, ack, phrase, speak, setReplyLang: l => { reply = l; }, replyLang: lg, Tune, TV, films };
})();
