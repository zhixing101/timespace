/**
 * shenzhou/talk.js — 出舱采访的问答:台词、三语字幕、读音 → 嘴形、手势时刻;以及浏览器语音朗读
 * 三位航天员的话取自当天报道(阿里按报道的英文转述);记者的提问没有报道原文,是示意。声音由浏览器朗读,不是本人声音。
 * 依赖:无。提供(全局):TALK = { L 每人台词, D 采访时长, at(i,x), mouth(line,u), speak 控制 }
 */
const TALK = (() => {
  // say 朗读文字;yl 粤语朗读(有粤语语音时);p 读音(每词一个嘴形组,逗号=停顿);sub 字幕 [中,日,英];g 手势 [从第几个词起, 手势];q = 示意提问
  const L = [
    [{ who: 'rep', q: 1, say: '志远你好,欢迎回家!现在感觉怎么样?', p: 'zhi yuan ni hao, huan ying hui jia, xian zai gan jue zen me yang', sub: ['志远你好,欢迎回家!现在感觉怎么样?', '志遠さん、お帰りなさい!今の気分は?', 'Welcome home, Zhiyuan! How do you feel?'] },
      { who: 'zhang', say: '心情很激动,也很踏实!', p: 'xin qing hen ji dong, ye hen ta shi', sub: ['心情很激动,也很踏实!', '胸が高鳴っています。そして、とても落ち着いた気持ちです!', 'I am thrilled, and I feel at ease!'], g: [[0, 'open'], [5, 'heart']] },
      { who: 'zhang', say: '感谢地面团队不分昼夜守护,也感谢家人默默理解和支持,更感谢祖国给了我飞天圆梦的机会!', p: 'gan xie di mian tuan dui bu fen zhou ye shou hu, ye gan xie jia ren mo mo li jie he zhi chi, geng gan xie zu guo gei le wo fei tian yuan meng de ji hui', sub: ['感谢地面团队不分昼夜守护,也感谢家人默默理解和支持,更感谢祖国给了我飞天圆梦的机会!', '昼も夜も見守ってくれた地上チーム、静かに支えてくれた家族、そして宇宙への夢をかなえる機会をくれた祖国に感謝します!', 'Thank you to the ground team who watched over us day and night, to my family for their quiet support, and to my country for the chance to live my dream of flight!'], g: [[0, 'open'], [13, 'heart'], [24, 'up']] },
      { who: 'rep', q: 1, say: '从天宫带回了什么礼物?', p: 'cong tian gong dai hui le shen me li wu', sub: ['从天宫带回了什么礼物?', '天宮からのお土産は?', 'What have you brought back from Tiangong?'] },
      { who: 'zhang', say: '小麦种子、麦穗、甘薯和薄荷叶。', p: 'xiao mai zhong zi, mai sui, gan shu he bo he ye', sub: ['小麦种子、麦穗、甘薯和薄荷叶。', '小麦の種と穂、サツマイモ、それにミントの葉です。', 'Wheat seeds, ears of wheat, sweet potato and mint leaves.'], g: [[0, 'open']] }],
    [{ who: 'rep', q: 1, say: '家盈你好,欢迎回来!想对大家说些什么?', p: 'jia ying ni hao, huan ying hui lai, xiang dui da jia shuo xie shen me', sub: ['家盈你好,欢迎回来!想对大家说些什么?', '家盈さん、お帰りなさい!皆さんに伝えたいことは?', 'Welcome back, Ka-ying! What would you like to say?'] },
      { who: 'lai', say: '祖国永远是我们最坚实的靠山。', p: 'zu guo yong yuan shi wo men zui jian shi de kao shan', sub: ['祖国永远是我们最坚实的靠山。', '祖国はいつも、私たちの最も心強い支えです。', 'Our country is always our firmest support.'], g: [[0, 'heart']] },
      { who: 'lai', say: '今天重新踏上这片热土,心里充满了激动与感恩。', p: 'jin tian chong xin ta shang zhe pian re tu, xin li chong man le ji dong yu gan en', sub: ['今天重新踏上这片热土,心里充满了激动与感恩。', '今日、再びこの大地を踏み、感激と感謝の気持ちでいっぱいです。', 'Setting foot on this land again today, my heart is full of excitement and gratitude.'], g: [[0, 'open'], [9, 'heart']] },
      { who: 'lai', say: '希望港澳的青年们抬头追梦,埋头努力,一起加油!', yl: '希望港澳嘅青年們抬頭追夢,埋頭努力,一齊加油!', p: 'hei mong gong ou ge ceng nin mun toi tau zeoi mung, mai tau nou lik, yat cai ga yau', sub: ['(粤语)希望港澳的青年们抬头追梦,埋头努力,一起加油!', '(広東語)香港とマカオの若い皆さん、顔を上げて夢を追い、地道に努力して、一緒に頑張りましょう!', '(Cantonese) I hope young people in Hong Kong and Macao will look up and chase their dreams, work hard, and keep going together!'], g: [[0, 'open'], [8, 'up'], [15, 'fist']] }],
    [{ who: 'rep', q: 1, en: 1, say: 'Welcome home, Zeeshan! How do you feel?', p: 'wel cam hom, zi shan, hau du yu fil', sub: ['齐尚,欢迎回家!感觉怎么样?', 'ジーシャンさん、お帰りなさい!気分は?', 'Welcome home, Zeeshan! How do you feel?'] },
      { who: 'ali', en: 1, say: 'I cannot express it in words. My heart is still at the space station.', p: 'ai ka not ek spres it in wuds, mai hat is stil at the speis stei shun', sub: ['言语无法描述。我的心还留在空间站。', '言葉では言い表せません。心はまだ宇宙ステーションにあります。', 'I cannot express it in words. My heart is still at the space station.'], g: [[0, 'open'], [8, 'heart']] },
      { who: 'ali', en: 1, say: 'I am grateful to the Chinese and Pakistani governments.', p: 'ai am greit ful tu the chai niz and pa ki sta ni ga ven ments', sub: ['我非常感谢中国和巴基斯坦政府。', '中国とパキスタンの両政府に感謝しています。', 'I am grateful to the Chinese and Pakistani governments.'], g: [[0, 'heart'], [6, 'open']] },
      { who: 'ali', en: 1, say: 'The path to the stars is illuminated by Pakistan-China friendship.', p: 'the path tu the stas is i lu mi nei tid bai pa ki stan chai na frend ship', sub: ['星辰之路,因友谊而明亮。', '星への道は、友情によって照らされる。', 'The path to the stars is illuminated by Pakistan-China friendship.'], g: [[0, 'up'], [9, 'open'], [16, 'thumb']] }]
  ];
  const VOW = { a: [0.95, 0.15], e: [0.50, 0.30], i: [0.24, 0.90], o: [0.60, -0.65], u: [0.26, -1.0], v: [0.22, -0.95] }, GAP = 0.45;
  for (const G of L) { let x = 0; for (const l of G) { l.k = []; let u = 0.12, n = 0; const syl = l.en ? 0.225 : 0.245; for (const w of l.p.split(' ')) { const stop = w.endsWith(','), a = w.replace(',', ''), yu = /^[jqxy]u/.test(a), v = (yu ? a.replace('u', 'v') : a).replace(/^y(?=[aeiouv])/, 'i').replace(/^[^aeiouv]+/, '').replace(/ng?$/, ''), sh = [...v].filter(c => VOW[c]).map(c => VOW[c]); if (/^[bpmfw]/.test(a)) l.k.push([u, 0, a[0] === 'f' ? 0.3 : a[0] === 'w' ? -0.8 : 0]); const m = Math.max(1, sh.length); (sh.length ? sh : [[0.2, 0.4]]).forEach((q, j) => l.k.push([u + syl * (0.28 + 0.62 * (j + 0.3) / m), q[0], q[1]])); if (/m$/.test(a)) l.k.push([u + syl * 0.96, 0, 0]); else l.k.push([u + syl, 0.10, 0.1]); (l.w = l.w || []).push(u); u += syl; if (stop) { l.k.push([u + 0.08, 0, 0], [u + 0.26, 0, 0]); u += 0.30; } n++; } l.k.push([u + 0.12, 0, 0]); l.dur = u + 0.12; l.t0 = x; x += l.dur + GAP; } G.D = x; }
  const D = Math.max(...L.map(G => G.D));
  /** 第 i 位航天员采访开始后 x 秒:正在说的那句(含说完后的停顿) */
  function at(i, x) { const G = L[i]; if (!G || x < 0 || x >= G.D) return null; let k = G.length - 1; while (k > 0 && G[k].t0 > x) k--; return { l: G[k], u: x - G[k].t0, k }; }
  function mouth(l, u) { const K = l.k; if (u <= K[0][0] || u >= l.dur) return [0, 0]; let j = 1; while (j < K.length - 1 && K[j][0] < u) j++; const a = K[j - 1], b = K[j], q = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0] || 1))), s = q * q * (3 - 2 * q); return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; }
  const gesture = (l, u) => { let g = null; for (const [n, k] of l.g || []) if (u >= l.w[Math.min(n, l.w.length - 1)] - 0.25) g = k; return u > l.dur + 0.1 ? null : g; };

  // ==================== 朗读(浏览器自带语音) ====================
  const Y = typeof window !== 'undefined' && window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null; let vs = [], cur = null;
  const load = () => { try { vs = Y.getVoices() || []; } catch (e) { vs = []; } }; if (Y) { load(); if (Y.addEventListener) Y.addEventListener('voiceschanged', load); }
  const norm = v => v.lang.replace('_', '-').toLowerCase(), FEM = /female|woman|xiao|ting|mei|yaoyao|huihui|hanhan|sin-?ji|hiu|tracy|samantha|zira|jenny|aria|karen|victoria|女/i, MAL = /(^|[^e])male|yun|kangkang|zhiwei|danny|wanlung|david|guy|mark|daniel|alex|george|男/i;
  function pick(lang, fem) { const c = vs.filter(v => lang === 'yue' ? /^(yue|zh-hk|zh-yue)/.test(norm(v)) : lang === 'en' ? norm(v).startsWith('en') : /^(zh-cn|zh-hans|cmn|zh$)/.test(norm(v))); if (!c.length) return null; const s = v => ((fem ? FEM : MAL).test(v.name) ? 3 : 0) - ((fem ? MAL : FEM).test(v.name) ? 2 : 0) + (v.localService ? 0.5 : 0); return c.sort((a, b) => s(b) - s(a))[0]; }
  const TONE = { rep: [1.12, 0], zhang: [0.86, 0], lai: [1.18, 1], ali: [0.78, 0] };
  const V = {
    /** ok 可朗读;none 浏览器不支持;novoice 设备上没有对应语言的声音;tap 需要先点一下页面 */
    state(l) { if (!Y) return 'none'; if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return 'tap'; if (vs.length && !pick(l.en ? 'en' : 'zh', false)) return 'novoice'; return 'ok'; },
    get line() { return cur && cur.l; }, get busy() { return !!cur && !cur.end; }, get heard() { return cur ? cur.heard : false; },
    start(l) { V.stop(); if (V.state(l) !== 'ok') return false; const yue = l.yl && pick('yue', true), u = new SpeechSynthesisUtterance(yue ? l.yl : l.say), [pt, fem] = TONE[l.who], v = yue || pick(l.en ? 'en' : 'zh', !!fem); u.lang = v ? v.lang.replace('_', '-') : l.en ? 'en-US' : 'zh-CN'; if (v) u.voice = v; u.pitch = pt; u.rate = 1; const me = cur = { l, u, at: performance.now(), base: 0, heard: false, end: false, n: u.text.length }; u.onstart = () => { me.heard = true; me.at = performance.now(); }; u.onboundary = e => { if (e.charIndex > 0) { me.base = l.dur * e.charIndex / me.n; me.at = performance.now(); } }; u.onend = u.onerror = () => { me.end = true; }; try { Y.speak(u); } catch (e) { me.end = true; } return true; },
    stop() { if (cur) { cur.end = true; cur = null; try { Y.cancel(); } catch (e) {} } },
    /** 正在朗读时,按真实声音的进度返回台词时间;否则 null */
    u() { if (!cur || cur.end || !cur.heard) return null; return Math.min(cur.l.dur - 0.05, cur.base + (performance.now() - cur.at) / 1000); },
    wait() { return !!cur && !cur.end && performance.now() - cur.at < (cur.heard ? 9000 : 1500); }
  };
  return { L, D, at, mouth, gesture, V };
})();
if (typeof module !== 'undefined') module.exports = TALK;
