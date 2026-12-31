/**
 * city/indoor-people.js — 公寓里住的人(各自随机过日子)、灰猫、阳台上的盆栽
 * 依赖:indoor.js(IN)、indoor-play.js(钢琴、小鸟)、indoor-robot.js(走路 IN.motion、占用 IN.claim、厨具 IN.chores)、avatar.js、js/robots.js(姿势)、js/tunes.js、js/books.js
 * 改人:只改下面的 FAMILY。字段:
 *   name 名字牌;role 身份(三语);age:'old' | 'mid' | 'teen' | 'kid' | 'tot'(决定会做哪些事);
 *   who 身材和发型、fit 衣服(写法见 avatar.js 开头);first 一进门先做的事
 * 改活动:ACT 里是每种活动的图标、名字、谁会做(age: 权重)、占用什么(need)和做法(run)。
 * 改植物:只改 PLANTS。
 * 挂钩:IN.buildPeople()(换家时)、IN.tickPeople(dt)、IN.people、IN.cat、IN.personPanel(i)、IN.vacate(占用名)、IN.plantText、IN.drawPlants
 */
(() => {
  const IN = window.IN, K = AVATAR.kit, $ = id => document.getElementById(id), { Bx, Cy, Sp, add, quad, tint } = IN, T = k => IN.T(k), P3 = a => IN.P(a), rnd = Math.random, pick = a => a[rnd() * a.length | 0];
  const GREY = [168, 168, 172], SILVER = [214, 214, 216], BLACK = [38, 32, 32], BROWN = [74, 50, 38];

  /* ================= 1. 谁住在哪里 ================= */
  const R3 = { gpa: ['爷爷', 'おじいさん', 'Grandpa'], gma: ['奶奶', 'おばあさん', 'Grandma'], dad: ['爸爸', 'お父さん', 'Dad'], mom: ['妈妈', 'お母さん', 'Mum'] };
  const FAMILY = {
    shanghai: [{ name: 'Ru', role: ['中年女性', '中年の女性', 'Middle-aged woman'], age: 'mid', who: { sc: 1.02, hair: 'long', hc: BROWN }, fit: { style: 'cardigan', top: [176, 84, 110], inner: [250, 244, 236], pants: [70, 74, 92], shoe: [120, 70, 60] } }],
    datong: [
      { name: 'La', role: R3.gpa, age: 'old', who: { sc: 1.05, hair: 'thin', hc: SILVER, w: 1.06, stoop: .1, glasses: 1 }, fit: { style: 'shirt', top: [92, 104, 124], inner: [226, 226, 220], pants: [66, 66, 72], shoe: [50, 46, 44] } },
      { name: 'Ca', role: R3.gma, age: 'old', who: { sc: .98, hair: 'perm', hc: GREY, w: 1.08, stoop: .1 }, fit: { style: 'cardigan', top: [142, 70, 92], inner: [236, 220, 200], pants: [64, 60, 76], shoe: [70, 50, 50] } },
      { name: 'No', role: R3.mom, age: 'mid', who: { sc: 1.03, hair: 'bob', hc: BLACK }, fit: { style: 'shirt', top: [98, 146, 160], inner: [250, 250, 250], pants: [58, 68, 100], shoe: [232, 232, 236] } },
      { name: 'De', role: ['小学姐姐', '小学生のお姉さん', 'Big sister (primary school)'], age: 'kid', first: 'homework', love: { homework: 9 }, who: { sc: .82, hk: 1.12, hair: 'pony', hc: BLACK, scarf: 1 }, fit: { style: 'school', top: [58, 98, 178], mark: [250, 250, 250], inner: [250, 250, 250], pants: [40, 60, 120], shoe: [240, 240, 244] } },
      { name: 'Sw', role: ['幼儿园弟弟', '幼稚園の弟', 'Little brother (kindergarten)'], age: 'tot', first: 'bus', love: { bus: 12 }, who: { sc: .66, hk: 1.24, hair: 'boy', hc: BLACK }, fit: { style: 'hoodie', top: [250, 190, 60], mark: [214, 60, 60], pants: [70, 110, 170], shoe: [220, 70, 60] } }
    ],
    'chengdu-yulin': [
      { name: 'Is', role: R3.gpa, age: 'old', who: { sc: 1.05, hair: 'thin', hc: SILVER, stoop: .08, w: 1.03 }, fit: { style: 'cardigan', top: [94, 110, 90], inner: [232, 228, 214], pants: [74, 68, 62], shoe: [60, 50, 44] } },
      { name: 'Uk', role: R3.gma, age: 'old', who: { sc: .98, hair: 'bun', hc: GREY, stoop: .08, glasses: 1 }, fit: { style: 'shirt', top: [162, 92, 120], inner: [244, 226, 226], pants: [70, 66, 90], shoe: [84, 58, 66] } }
    ],
    'chengdu-cuqiao': [
      { name: 'Ge', role: R3.dad, age: 'mid', who: { sc: 1.1, hair: 'short', hc: BLACK, w: 1.08 }, fit: { style: 'shirt', top: [76, 104, 142], inner: [240, 240, 240], pants: [70, 70, 78], shoe: [56, 50, 48] } },
      { name: 'Hu', role: R3.mom, age: 'mid', who: { sc: 1.02, hair: 'bob', hc: BROWN }, fit: { style: 'cardigan', top: [206, 132, 96], inner: [252, 246, 236], pants: [84, 92, 120], shoe: [226, 214, 204] } },
      { name: 'Fr', role: ['高中哥哥', '高校生の兄', 'Big brother (high school)'], age: 'teen', love: { homework: 5 }, who: { sc: 1.1, hair: 'short', hc: BLACK, glasses: 1, w: .97 }, fit: { style: 'school', top: [36, 58, 104], mark: [236, 236, 240], inner: [250, 250, 250], pants: [36, 50, 88], shoe: [236, 236, 240] } },
      { name: 'Tu', role: ['初中大妹妹', '中学生の妹', 'Sister (middle school)'], age: 'teen', love: { homework: 5, piano: 4 }, who: { sc: .97, hk: 1.03, hair: 'long', hc: BLACK }, fit: { style: 'hoodie', top: [134, 116, 190], mark: [250, 220, 120], pants: [62, 72, 104], shoe: [236, 180, 196] } },
      { name: 'As', role: ['小学小妹妹', '小学生の妹', 'Little sister (primary school)'], age: 'kid', love: { homework: 4, cat: 6, rope: 4 }, who: { sc: .78, hk: 1.14, hair: 'twin', hc: BLACK }, fit: { style: 'shirt', top: [244, 150, 170], inner: [255, 250, 240], skirt: [220, 86, 116], pants: [240, 226, 220], shoe: [204, 70, 90] } }
    ]
  };
  const HAS_CAT = { 'chengdu-cuqiao': 1 };

  /* ================= 2. 座位、位置 ================= */
  // at 坐的地方,h 朝向,y 胯的高度,from 从哪里走过去坐
  const H2 = Math.PI / 2, SEAT = { sofaA: { at: [4.06, 3.32], h: -H2, y: .5, from: [3.45, 2.62] }, sofaB: { at: [4.06, 4.24], h: -H2, y: .5, from: [3.42, 4.12] }, sofaC: { at: [2.3, 4.5], h: Math.PI, y: .5, from: [1.35, 4.25] }, desk: { at: [9.75, 8.78], h: 0, y: .55, from: [9.75, 8.12] }, edge1: { at: [1.76, 8.45], h: H2, y: .66, from: [2.35, 8.45] }, edge2: { at: [5.96, 8.45], h: H2, y: .66, from: [6.5, 8.45] } };
  [0, 1, 2, 4, 5].forEach(k => { const a = k * Math.PI / 3, s = Math.sin(a), c = Math.cos(a), r = k ? 1.68 : 1.75; SEAT['c' + k] = { at: [7.75 + s * 1.1, 2.4 + c * 1.1], h: a + Math.PI, y: .55, from: [Math.min(9.18, 7.75 + s * r), 2.4 + c * r], table: [7.75 + s * .66, 2.4 + c * .66] }; });
  const BED = { b1a: { at: [.8, 8.88], from: [2.35, 8.6] }, b1b: { at: [1.5, 8.88], from: [2.35, 8.6] }, b2a: { at: [5.0, 8.88], from: [6.5, 8.6] }, b2b: { at: [5.7, 8.88], from: [6.5, 8.6] } };
  const DINE = ['c0', 'c1', 'c2', 'c4', 'c5'], SOFT = ['sofaA', 'sofaB', 'sofaC'], OPEN = [[3.6, 2.0], [7.75, 4.5], [5.2, 5.8], [2.8, 7.4], [6.2, 7.3]];
  const LOOK = () => [[3.0, .65, [3, -5]], [7.9, .95, [7.9, -5]], [6.9, 7.3, [7.2, 12]], [2.9, 7.5, [3.1, 12]], ...(IN.H.balcony ? [[4.2, -1.2, [4.2, -9]], [2.6, -1.2, [2.6, -9]]] : [])];

  /* ================= 3. 说的话(当地语言;只显示,不出声) ================= */
  const DISH = { shanghai: ['红烧肉', '葱油拌面', '小馄饨', '腌笃鲜'], datong: ['刀削面', '莜面栲栳栳', '羊肉汤', '黄糕'], chengdu: ['回锅肉', '麻婆豆腐', '鱼香肉丝', '豆花', '蒜泥白肉'] };
  const TALK = [['今天天气怎么样?', '挺好的,一会儿出去走走吧。'], ['晚上想吃什么?', '来个{d}吧!'], ['最近看了什么书?', '在看《{b}》,挺有意思。'], ['新年有什么愿望?', '一家人健健康康就好。'], ['要不要喝杯茶?', '好呀,谢谢!'], ['机器人又在扫地了。', '哈哈,它真勤快。']];
  const TALK_KID = [['作业写完了吗?', '快写完啦!'], ['在学校开心吗?', '开心!今天体育课跑了第一。'], ['给我讲个故事吧!', '好,从前有一座山……'], ['我们玩捉迷藏吧!', '好,你先藏!']];
  const fill = (P, s) => s.replace('{d}', pick(DISH[IN.H.city] || DISH.shanghai)).replace('{b}', (() => { const L = HouseContent.books().filter(b => b.k === 'lit'); return (L[rnd() * L.length | 0] || { t: '' }).t.replace(/[((].*/, ''); })());

  /* ================= 4. 活动 ================= */
  let people = [], cat = null, bus = null, tvN = 0, tvPart = null, plantPots = [];
  const kitchen = IN.chores;
  // C = { P, tok, go(x, z, 面朝), pose(姿势, 秒), sit(座位), leave(), up() 时间到了没有, say }
  const ACT = {
    cook: { icon: '🍳', n: ['做饭', '料理', 'Cook'], age: { mid: 5, old: 4, teen: 1 }, need: ['kitchen'], async run(C) {
      const { P } = C, d = fill(P, '{d}'), S = IN.spots; C.say(`今天做${d}。`); await C.at('fridge'); await C.pose('reach', 1.6); P.hold = 'food'; P.apron = true; await C.at('sink'); kitchen.water(true); await C.pose('wash', 5); kitchen.water(false);
      await C.at('stove'); P.hold = 'spatula'; kitchen.fire(true); let k = 0; while (!C.up()) { await C.pose('stir', 4); if (++k === 2) C.say('好香啊!'); } kitchen.fire(false); P.hold = 'plate'; await C.go(7.75, 4.15, [7.75, 2.4]); await C.pose('reach', 1); P.hold = null; kitchen.plates(3); C.say(`${d}好啦,来吃饭!`); } },
    dish: { icon: '🍽', n: ['洗碗', '皿洗い', 'Wash up'], age: { mid: 3, old: 2, teen: 1.5 }, need: ['kitchen'], ok: () => kitchen.plates() > 0, async run(C) {
      const { P } = C; while (kitchen.plates() > 0) { await C.go(7.75, 4.15, [7.75, 2.4]); await C.pose('reach', 1.1); kitchen.plates(kitchen.plates() - 1); P.hold = 'plate'; await C.at('sink'); kitchen.water(true); await C.pose('wash', 7); kitchen.water(false); P.hold = null; } } },
    laundry: { icon: '👕', n: ['洗衣服', '洗濯', 'Laundry'], age: { mid: 4, old: 2.5, teen: 1 }, need: ['laundry'], async run(C) {
      const { P } = C; kitchen.cloths(0); await C.at(pick(['wardrobe', 'bed2'])); await C.pose('reachLow', 1.5); P.hold = 'basket'; await C.at('washer'); await C.pose('reachLow', 1.5); P.hold = null; kitchen.washer(true); C.say('洗衣机转起来啦。'); await C.pose('stand', 12); kitchen.washer(false);
      await C.pose('reachLow', 1.5); P.hold = 'basket'; await C.at('rack'); P.hold = 'cloth'; for (let k = 1; k <= 5; k++) { await C.pose('hang', 1.8); kitchen.cloths(k); } P.hold = null; } },
    read: { icon: '📖', n: ['看书', '読書', 'Read'], age: { mid: 4, old: 5, teen: 4, kid: 3, tot: 1 }, seats: ['sofaA', 'sofaB', 'sofaC', 'edge1', 'edge2', 'desk'], async run(C) {
      const { P } = C, L = HouseContent.books().filter(b => !IN.actors.some(a => a.book === b)), b = pick(L); await C.at('shelf'); await C.pose('reach', 1.4); P.book = b; IN.bookState(b, 'gone'); P.hold = 'book'; await C.sit(P.seatKey); const ls = CityBooks.readLines(b, 'zh'); let k = 0;
      while (!C.up()) { if (k < ls.length) C.say(ls[k++]); await C.pose('read', 7); } await C.leave(); await C.at('shelf'); await C.pose('reach', 1); P.hold = null; IN.bookState(b, ''); P.book = null; } },
    piano: { icon: '🎹', n: ['弹钢琴', 'ピアノ', 'Play piano'], age: { mid: 2.5, old: 1.5, teen: 3, kid: 3, tot: .6 }, need: ['piano'], ok: () => !!(navigator.userActivation && navigator.userActivation.hasBeenActive) && !Tunes.cur(), async run(C) {
      const { P, tok } = C, b = IN.bench(); await C.go(b[0], b[1], b[2]); P.seat = { at: [IN.pianoAt.x + .7, b[1]], h: -H2, y: .57, from: [b[0], b[1]] }; await C.settle(); const L = Tunes.LIST(), s = P.wantSong ? L.find(x => x.id === P.wantSong) : L[rnd() * Math.min(9, L.length) | 0]; P.wantSong = null; let end = false; C.say(`我来弹《${(/《(.+?)》/.exec(s.n) || [0, s.n.replace(/[((].*/, '')])[1]}》。`); P.playing = true; Tunes.onEnd = () => { end = true; };
      Tunes.play(s.id, (m, d, left) => { if (tok !== P.tok) return; P.keyHit.push({ m, d, left, t: performance.now() }); IN.press(m, true); setTimeout(() => IN.press(m, false), Math.max(110, Math.min(2500, d * 850))); }, false); P.song = s; while (!end && Tunes.cur()) await C.pose('piano', .5); C.stopPiano(); await C.pose('sit', .8); await C.leave(); } },
    tv: { icon: '📺', n: ['看电视', 'テレビ', 'Watch TV'], age: { mid: 3, old: 4, teen: 2.5, kid: 3, tot: 2.5 }, seats: ['sofaA', 'sofaB'], async run(C) { const { P } = C; await C.sit(P.seatKey); P.tv = true; if (rnd() < .5) C.say(pick(['这个节目真有意思!', '新闻联播开始了。', '哈哈哈!'])); while (!C.up()) await C.pose('lap', 4); P.tv = false; await C.leave(); } },
    eat: { icon: '🥣', n: ['吃点东西', 'おやつ', 'Have a snack'], age: { mid: 2, old: 2, teen: 3, kid: 3, tot: 3 }, seats: DINE, async run(C) { const { P } = C; await C.sit(P.seatKey); P.hold = 'spoon'; P.dish = 'bowl'; C.say(pick(['真好吃!', fill(P, '{d}真香!'), '再来一碗!'])); while (!C.up()) await C.pose('eat', 3); P.dish = P.hold = null; await C.leave(); } },
    tea: { icon: '🍵', n: ['喝茶', 'お茶', 'Drink tea'], age: { mid: 2.5, old: 5 }, seats: [...DINE, 'sofaC'], async run(C) { const { P } = C; await C.sit(P.seatKey); P.hold = 'cup'; C.say(IN.H.city === 'chengdu' ? '来碗盖碗茶,巴适!' : IN.H.city === 'shanghai' ? '龙井茶,真香。' : '喝杯热茶暖暖身子。'); while (!C.up()) await C.pose('drink', 4); P.hold = null; await C.leave(); } },
    nap: { icon: '💤', n: ['睡一会儿', 'ひと休み', 'Take a nap'], age: { mid: 1, old: 2, teen: 1, kid: 1, tot: 2 }, beds: Object.keys(BED), async run(C) { await C.lie(C.P.seatKey); while (!C.up()) await C.pose('lie', 4); await C.leave(); } },
    homework: { icon: '✏️', n: ['写作业', '宿題', 'Homework'], age: { teen: 4, kid: 4 }, seats: ['desk', ...DINE], async run(C) { const { P } = C; await C.sit(P.seatKey); P.dish = 'note'; P.hold = 'pencil'; const L = ['先写数学。', '这道题好难……想一想。', '会啦!', '再背十个单词。', '语文作业写完了。']; let k = 0; while (!C.up()) { if (k < L.length && rnd() < .8) C.say(L[k++]); await C.pose('write', 9); } P.dish = P.hold = null; C.say('作业写完啦!'); await C.leave(); } },
    bus: { icon: '🚌', n: ['玩校车', 'スクールバスで遊ぶ', 'Play with the school bus'], age: { tot: 6, kid: .4 }, need: ['bus'], ok: () => !!bus, async run(C) {
      const { P } = C, L = ['滴滴——校车来啦!', '请坐好,系好安全带!', '下一站,幼儿园!', '红灯停,绿灯行。', '小朋友们上车啦!', '呜——转弯!'], W = [[2.2, 2.2], [4.4, 2.15], [4.5, 1.4], [2.4, 1.6], [3.4, 2.4]]; let k = 0, a = rnd() * 5 | 0;
      await C.go(bus.x, Math.min(2.5, bus.z + .1), [bus.x, bus.z]); P.gait = .38; P.squat = true;
      while (!C.up()) { a = (a + 1 + (rnd() * 3 | 0)) % W.length; if (rnd() < .7) C.say(L[k++ % L.length]); P.push = true; await C.walk(W[a][0], W[a][1]); P.push = false; await C.pose('squat', 1.5 + rnd() * 2); } } },
    bird: { icon: '🐤', n: ['逗小鸟', '小鳥と遊ぶ', 'Play with the bird'], age: { mid: 1, old: 2, teen: 1, kid: 2, tot: 2 }, async run(C) { await C.go(4.7, 1.5, [5.3, .9]); C.say(pick(['小鸟,小鸟,唱首歌!', '啾啾,来吃小米。'])); while (!C.up()) { await C.pose('wave', 3); await C.pose('look', 3); } } },
    cat: { icon: '🐈', n: ['摸猫', '猫をなでる', 'Pet the cat'], age: { mid: 1.5, teen: 3, kid: 4, old: 2 }, need: ['cat'], ok: () => !!cat, async run(C) { cat.hush(26); await C.go(cat.x + .1, cat.z + .55, [cat.x, cat.z]); if (Math.hypot(cat.x - C.P.x, cat.z - C.P.z) > 1.3) return; C.say(pick(['咪咪,过来!', '毛好软呀。', '呼噜呼噜……'])); cat.hush(16); cat.say('呼噜呼噜~'); await C.pose('squat', 14); } },
    water: { icon: '🪴', n: ['浇花', '水やり', 'Water the plants'], age: { mid: 2.5, old: 4, teen: 1, kid: 2 }, need: ['plants'], async run(C) {
      const { P } = C; P.hold = 'can'; const L = plantPots.length ? plantPots.slice().sort(() => rnd() - .5).slice(0, 4) : null; if (L) for (const q of L) { await C.go(q.stand[0], q.stand[1], [q.x, q.z]); C.say(pick([`给${q.d.n[0]}浇点水。`, `${q.d.n[0]}长得真好!`])); await C.pose('water', 5); } else { await C.go(5.1, 4.2, [5.5, 4.7]); C.say('给它浇点水。'); await C.pose('water', 6); await C.go(12.8, 5.8, [13.3, 5.8]); await C.pose('water', 5); } P.hold = null; } },
    taichi: { icon: '☯️', n: ['打太极', '太極拳', 'Tai chi'], age: { old: 4, mid: .7 }, async run(C) { const q = C.free(OPEN); await C.go(q[0], q[1], [q[0], q[1] - 3]); C.say('起势……慢慢来。'); while (!C.up()) await C.pose('taichi', 5); } },
    dance: { icon: '💃', n: ['跳舞健身', 'ダンス', 'Dance'], age: { mid: 1.6, old: 1.2, teen: 1.4, kid: 2, tot: 2 }, async run(C) { const q = C.free(OPEN); await C.go(q[0], q[1], [q[0], q[1] - 3]); C.say(pick(['一二三四,动起来!', '跟着节拍跳!'])); while (!C.up()) await C.pose('dance', 4); } },
    rope: { icon: '🪢', n: ['跳绳', 'なわとび', 'Skip rope'], age: { kid: 2 }, async run(C) { const q = C.free(OPEN.slice(0, 2)); await C.go(q[0], q[1], [q[0], q[1] - 3]); C.say('一个、两个、三个……'); P0(C).hold = 'rope'; while (!C.up()) { await C.pose('rope', 7); await C.pose('stand', 2); } P0(C).hold = null; } },
    sweep: { icon: '🧹', n: ['扫地', '掃除', 'Sweep'], age: { mid: 2, old: 1.4, teen: .8 }, async run(C) { C.P.hold = 'mop'; const S = Object.keys(IN.spots); while (!C.up()) { await C.at(pick(['dine', 'tv', 'hall', 'bed1', 'bed2', 'stove', 'rack', 'win'].filter(k => S.includes(k)))); await C.pose('mop', 4); } C.P.hold = null; } },
    tidy: { icon: '🧺', n: ['收拾屋子', '片付け', 'Tidy up'], age: { mid: 2, old: 1.2, teen: .6, kid: .8 }, async run(C) { while (!C.up()) { await C.at(pick(['bed1', 'bed2', 'shelf', 'wardrobe', 'sofa'])); await C.pose(pick(['reachLow', 'reach']), 4); } } },
    chat: { icon: '💬', n: ['聊天', 'おしゃべり', 'Chat'], age: { mid: 3, old: 3, teen: 2, kid: 2, tot: 1.5 }, ok: P => people.some(q => q !== P && q.pose !== 'walk' && q.act !== 'nap' && !q.talk), async run(C) {
      const { P } = C, L = people.filter(q => q !== P && q.pose !== 'walk' && q.act !== 'nap' && !q.talk), q = pick(L); if (!q) return; const s = q.seat && q.seat.from || [q.x, q.z + .1], a = Math.atan2(P.x - s[0], P.z - s[1]); await C.go(q.seat ? s[0] : q.x + Math.sin(a) * .85, q.seat ? s[1] : q.z + Math.cos(a) * .85, [q.x, q.z]); if (Math.hypot(P.x - q.x, P.z - q.z) > 1.9) return;
      const kid = ['kid', 'tot', 'teen'].includes(P.age) || ['kid', 'tot', 'teen'].includes(q.age), D = (kid ? TALK_KID : TALK).concat(kid ? [TALK[1]] : []); for (let i = 0; i < 2; i++) { const [x, y] = pick(D); C.say(fill(P, x)); await C.pose('talk', 4.5); q.bubble = fill(q, y); q.bubbleT = 5; await C.pose('stand', 5); } } },
    window: { icon: '🪟', n: ['看风景', '外を眺める', 'Look outside'], age: { mid: 1, old: 1.5, teen: 1, kid: 1, tot: 1 }, async run(C) { const q = C.free(LOOK()); await C.go(q[0], q[1], q[2]); if (rnd() < .6) C.say(pick(['今天的天真好看。', P3(IN.H.tips.view).slice(0, 26)])); while (!C.up()) await C.pose('look', 5); } }
  };
  const P0 = C => C.P;
  const DUR = { homework: [70, 130], read: [50, 90], tv: [40, 80], bus: [60, 120], nap: [40, 80], cook: [40, 60] };

  /* ================= 5. 姿势 ================= */
  const Z = { hipL: 0, hipR: 0, kneeL: .06, kneeR: .06, shL: 0, shR: 0, shLz: 0, shRz: 0, shLy: 0, shRy: 0, elL: -.18, elR: -.18, torso: 0, head: 0, headY: 0 };
  const SITTING = { hipL: -1.5, hipR: -1.5, kneeL: 1.5, kneeR: 1.5 };
  function joints(P, t) {
    const p = P.pose, s = Math.sin, J = { ...Z }; if (P.seat && !P.rise && p !== 'lie') Object.assign(J, SITTING);
    if (P.lying) return Object.assign(J, { hipL: 0, hipR: 0, kneeL: .02, kneeR: .02, shL: .05, shR: .05, elL: -.1, elR: -.1, head: .08 });
    if (P.squat && (p === 'walk' || p === 'stand' || p === 'squat')) { const m = p === 'walk' ? s(P.ph * 2) * .12 : 0; return Object.assign(J, { hipL: -2 + m, hipR: -2 - m, kneeL: 2.4 - m, kneeR: 2.4 + m, torso: .42, shL: -.9, shR: -1.15 + s(t * 3) * .05, elL: -.35, elR: -.15, head: .1 }); }
    if (p === 'squat') return Object.assign(J, { hipL: -2, hipR: -1.8, kneeL: 2.4, kneeR: 2.2, torso: .5, shR: -1.05 + s(t * 2.2) * .12, elR: -.2, shL: -.4, elL: -1.1, head: .25 });
    if (p === 'read') return Object.assign(J, { shL: -.75, shR: -.75, elL: -1.15, elR: -1.15, shLy: .3, shRy: -.3, head: .42, torso: .04, headY: s(t * .5) * .06 });
    if (p === 'write') return Object.assign(J, { shL: -.6, elL: -1.0, shLy: .25, shR: -.72 + s(t * 7) * .02, elR: -.95 + s(t * 9) * .03, shRy: -.12 + s(t * 1.1) * .08, torso: .24, head: .38 + s(t * .4) * .06 });
    if (p === 'lap') return Object.assign(J, { shL: -.42, shR: -.42, elL: -.75, elR: -.75, torso: -.12, head: .02 + s(t * .6) * .04 });
    if (p === 'sit' || p === 'talk' && P.seat) return Object.assign(J, { shL: -.5, shR: -.5, elL: -.6, elR: -.6 });
    if (p === 'eat') { const k = Math.max(0, s(t * 1.7)); return Object.assign(J, { shL: -.6, elL: -.9, shR: -.7 - k * .25, elR: -.85 - k * 1.25, shRy: -.15 - k * .15, torso: .14, head: .22 - k * .1 }); }
    if (p === 'drink') { const k = Math.max(0, s(t * .9 - 1)) ** 2; return Object.assign(J, { shL: -.45, elL: -.7, shR: -.6 - k * .4, elR: -.95 - k * 1.2, shRy: -.1 - k * .15, head: -.12 * k, torso: .03 }); }
    if (p === 'water') return Object.assign(J, { shR: -.95 + s(t * 1.5) * .08, elR: -.45, shL: -.3, elL: -.5, torso: .12, head: .3 });
    if (p === 'talk') return Object.assign(J, { shR: -.6 + s(t * 3) * .18, elR: -1.1 + s(t * 2.3) * .2, elL: -.4, headY: s(t * 1.3) * .1 });
    if (p === 'taichi') { const a = t * .55, b = s(a), c = Math.cos(a); return Object.assign(J, { hipL: -.45 - .15 * b, hipR: -.45 + .15 * b, kneeL: .75 + .2 * b, kneeR: .75 - .2 * b, shL: -1.05 + .45 * b, shR: -1.05 - .45 * b, shLz: .35 * c, shRz: .35 * c, elL: -.55 - .25 * c, elR: -.55 + .25 * c, torso: .02, headY: .35 * c }); }
    if (p === 'dance') { const a = t * 5, b = s(a), k = Math.floor(t / 3.2) % 2; return Object.assign(J, { hipL: -.25 - .25 * Math.max(0, b), hipR: -.25 - .25 * Math.max(0, -b), kneeL: .4 + .4 * Math.max(0, b), kneeR: .4 + .4 * Math.max(0, -b), shL: k ? -2.5 + .3 * b : -.9 + .6 * b, shR: k ? -2.5 - .3 * b : -.9 - .6 * b, shLz: k ? .3 : 0, shRz: k ? -.3 : 0, elL: -.7, elR: -.7, headY: .2 * b }); }
    if (p === 'rope') return Object.assign(J, { kneeL: .25, kneeR: .25, hipL: -.12, hipR: -.12, shL: -.15, shR: -.15, shLz: .35, shRz: -.35, elL: -.95 + s(t * 11) * .1, elR: -.95 + s(t * 11) * .1 });
    if (p === 'stand' || p === 'walk') return Object.assign(J, { head: s(t * .7) * .04, headY: s(t * .45) * .2 });
    const b = Robots.pose(P, t); delete b.hipsY; if (P.seat) { b.kneeL = b.kneeR = 1.5; } return Object.assign(J, b);
  }

  /* ================= 6. 一个人 ================= */
  const AGE = { old: .62, mid: .82, teen: .92, kid: .85, tot: .7 };
  function make(d, i) {
    const P = { ...d, person: i + 1, i: i + 2, flip: true, x: 0, z: 0, h: 0, pose: 'stand', tok: 0, simT: 0, dt: 0, ph: i * 1.7, vel: 0, sitY: null, seat: null, lying: false, hold: null, keyHit: [], bubble: '', bubbleT: 0, look: [0, 0], cur: null, act: null, patience: 4, gait: AGE[d.age], blink: 2 + rnd() * 3, idle: rnd() * 5, recent: [], part: add('person', [[]], [200, 200, 200], { solid: false, person: i + 1, actor: 1 }), sh: add('shadow', [[]], [0, 0, 0], { solid: false, pick: false, ghost: 1, alpha: .24 }) };
    const { guard, wait, face, walk } = IN.motion(P), sc = P.who.sc || 1;
    P.eyeY = () => P.lying ? .82 : (P.hipY || .8 * sc) + .68 * sc; P.tagY = () => P.lying ? 1.0 : P.eyeY() + .3; P.menu = () => `${P.name} ${P3(P.role)}`; P.label = () => P.name + (P.act ? ' ' + ACT[P.act].icon : P.driving ? ' 🎮' : '');
    P.say = t => { P.bubble = t; P.bubbleT = 5.5; };
    /** 滑到座位上 / 从座位上下来 */
    async function glide(x, z, h, y, tok) { const a = [P.x, P.z, P.hipY || .8 * sc], t0 = P.simT; P.want = h; for (;;) { guard(tok); const k = Math.min(1, (P.simT - t0) / .7), e = k * k * (3 - 2 * k); P.x = a[0] + (x - a[0]) * e; P.z = a[1] + (z - a[1]) * e; P.sitY = y == null ? null : a[2] + (y - a[2]) * e; if (k >= 1) break; await wait(.01, tok); } }
    function ctx(tok, dur) {
      const C = { P, tok, t0: P.simT, up: () => P.simT - C.t0 > dur, say: P.say, walk: (x, z) => walk(x, z, tok), stopPiano,
        async go(x, z, f) { await walk(x, z, tok); if (f) await face(f, tok); }, at: k => { const s = IN.spots[k]; return C.go(s[0], s[1], s[2]); },
        async pose(p, sec) { P.pose = p; await wait(sec, tok); },
        async settle() { const s = P.seat; P.pose = 'sit'; await glide(s.at[0], s.at[1], s.h, s.y, tok); },
        async sit(k) { const s = SEAT[k]; await C.go(s.from[0], s.from[1], s.at); P.seat = s; await C.settle(); },
        async lie(k) { const s = BED[k]; await C.go(s.from[0], s.from[1], s.at); P.seat = s; P.pose = 'sit'; await glide(s.at[0] + .3, s.at[1] - .1, H2, .68, tok); P.want = null; P.h = Math.PI; P.lying = true; P.pose = 'lie'; P.x = s.at[0]; P.z = s.at[1]; P.sitY = .69; },
        async leave() { const s = P.seat; if (!s) return; P.lying = false; P.pose = 'stand'; if (P.act === 'nap') { P.h = H2; P.sitY = .68; } P.rise = true; await glide(s.from[0], s.from[1], P.h, null, tok); P.rise = false; P.seat = null; P.sitY = null; IN.release(P, 'seat:' + P.seatKey); },
        free: L => { const f = L.filter(q => !IN.actors.some(o => o !== P && !o.small && Math.hypot(o.x - q[0], o.z - q[1]) < 1)); return pick(f.length ? f : L); } };
      return C;
    }
    function stopPiano() { if (!P.playing) return; P.playing = false; Tunes.stop(); PianoStage.strip(false); IN.pressAll(); P.song = null; }
    /** 停下手里的事,马上站起来 */
    P.stop = () => { P.tok++; stopPiano(); if (P.act === 'cook' || P.act === 'dish') { kitchen.water(false); kitchen.fire(false); } if (P.act === 'laundry') kitchen.washer(false); if (P.book) { IN.bookState(P.book, ''); P.book = null; } if (P.seat && P.seat.from) { P.x = P.seat.from[0]; P.z = P.seat.from[1]; if (P.lying) P.h = H2; } Object.assign(P, { seat: null, sitY: null, lying: false, hold: null, dish: null, apron: false, tv: false, squat: false, push: false, rise: false, act: null, pose: 'stand', want: null, gait: AGE[P.age], idle: 0 }); IN.release(P); };
    /** 能不能做这件事;能的话占好座位 */
    function book(k, take) {
      const A = ACT[k]; if (A.ok && !A.ok(P)) return false; if (A.need && A.need.some(n => IN.holder(n) && IN.holder(n) !== P)) return false; const L = A.seats || A.beds; let s = null;
      if (L) { const f = L.filter(q => !IN.holder('seat:' + q)); if (!f.length) return false; s = k === 'homework' ? f[0] : pick(f); } if (take) { (A.need || []).forEach(n => IN.claim(n, P)); if (s) IN.claim('seat:' + s, P); P.seatKey = s; } return true;
    }
    P.start = k => {
      P.stop(); if (!book(k, true)) return false; const tok = ++P.tok, [a, b] = DUR[k] || [25, 50]; P.act = k; P.recent = [k, ...P.recent].slice(0, 3);
      (async () => { try { await ACT[k].run(ctx(tok, a + rnd() * (b - a))); guard(tok); P.stop(); P.idle = 0; P.rest = 2 + rnd() * 6; } catch (e) { if (e !== IN.STOP) { console.error(e); P.stop(); } } })(); return true;
    };
    /** 随机挑一件事(最近做过的不重复) */
    P.random = () => { const L = Object.keys(ACT).filter(k => (ACT[k].age[P.age] || (P.love && P.love[k])) && !P.recent.includes(k) && book(k)).map(k => [k, (P.love && P.love[k]) || ACT[k].age[P.age]]); let t = rnd() * L.reduce((s, q) => s + q[1], 0); for (const [k, w] of L) if ((t -= w) <= 0) return P.start(k); return false; };
    /** 我用方向键带着 TA 走 */
    P.steer = (f, t, dt) => { if (!f && !t) { if (P.driving && (P.driveT += dt) > 15) { P.driving = false; P.idle = 0; } else if (P.driving) { P.pose = 'stand'; P.vel = 0; } return; } if (!P.driving) { P.stop(); P.driving = true; IN.toast(T('pmDrive').replace('{r}', P.name)); } P.driveT = 0; P.want = null; P.h += t * dt * 2; const s = f * 1.2 * dt, nx = P.x + Math.sin(P.h) * s, nz = P.z + Math.cos(P.h) * s, bad = (x, z) => IN.solid(x, z, .24); if (f) { if (!bad(nx, nz)) { P.x = nx; P.z = nz; } else if (!bad(nx, P.z)) P.x = nx; else if (!bad(P.x, nz)) P.z = nz; } P.pose = f ? 'walk' : 'stand'; P.vel = 1; };
    return P;
  }

  /* ---- 手里的东西和桌上的东西 ---- */
  function held(m, k, P, root) {
    const { chain, Tr, Rx, Ry, Rz, tube, ball, boxM, wire } = K, q = chain(m, Tr(0, -.07, .02));
    if (k === 'food') { boxM(.12, .08, .1, q, [249, 168, 37]); ball([.02, .06, .02], [.04, .04, .04], q, [90, 160, 60], 8, 5); }
    else if (k === 'plate') tube([[-.01, .08, .08], [.012, .11, .11]], chain(m, Tr(0, -.08, .06)), [255, 255, 255], 14);
    else if (k === 'basket') boxM(.4, .24, .28, chain(m, Tr(-.13, -.12, .1)), [201, 178, 138]);
    else if (k === 'mop') { const r = chain(q, Rx(.5)); tube([[-.85, .012, .012], [.4, .012, .012]], r, [141, 110, 99], 6); boxM(.3, .04, .1, chain(r, Tr(0, -.86, 0)), [79, 195, 247]); }
    else if (k === 'book') { const c = P.book ? [1, 3, 5].map(i => parseInt(P.book.c.slice(i, i + 2), 16)) : [46, 107, 63], r = chain(m, Tr(-.09, -.09, .03), Rx(-.5)); boxM(.13, .19, .012, chain(r, Tr(-.066, 0, 0), Ry(.2)), c); boxM(.13, .19, .012, chain(r, Tr(.066, 0, 0), Ry(-.2)), c); boxM(.12, .18, .012, chain(r, Tr(-.066, 0, -.01), Ry(.2)), [250, 246, 234]); boxM(.12, .18, .012, chain(r, Tr(.066, 0, -.01), Ry(-.2)), [250, 246, 234]); }
    else if (k === 'cloth') boxM(.28, .36, .03, chain(m, Tr(-.1, -.16, .02)), [129, 199, 132]);
    else if (k === 'spatula') { const r = chain(q, Rx(-.9)); tube([[-.22, .008, .008], [.06, .008, .008]], r, [93, 64, 55], 6); boxM(.06, .005, .07, chain(r, Tr(0, -.23, .02)), [136, 136, 136]); }
    else if (k === 'pencil') tube([[-.05, .002, .002], [-.035, .004, .004], [.09, .004, .004]], chain(m, Tr(-.005, -.09, .03), Rx(.5)), [240, 180, 40], 6);
    else if (k === 'spoon') tube([[-.09, .016, .006], [-.06, .012, .005], [-.05, .004, .003], [.05, .004, .003]], chain(q, Rx(.7)), [200, 204, 210], 6);
    else if (k === 'cup') { const r = chain(m, Tr(0, -.09, .03), Rx(P.elC || 1.2)); tube([[-.04, .025, .025], [.035, .036, .036]], r, [250, 250, 250], 10); tube([[.028, .031, .031], [.03, .031, .031]], r, [176, 120, 50], 10); }
    else if (k === 'can') { const r = chain(m, Tr(0, -.12, .04), Rx(1.15)); tube([[-.09, .06, .06], [.06, .052, .052]], r, [72, 160, 120], 10); tube([[0, .012, .012], [.2, .01, .01], [.21, .024, .024]], chain(r, Tr(0, -.04, .05), Rx(.8)), [72, 160, 120], 7); if (P.pose === 'water') for (let i = 0; i < 6; i++) ball([(i % 3 - 1) * .02, -.05 - ((P.simT * 1.4 + i / 6) % 1) * .3, .27 + i * .004], [.006, .012, .006], chain(r, Rx(-1.15 + .6)), [120, 190, 240], 5, 4); }
    else if (k === 'rope' && P.pose === 'rope') { const a = P.simT * 11, n = 14; wire(Array.from({ length: n + 1 }, (_, i) => { const u = i / n, c = Math.sin(u * Math.PI); return [(u - .5) * .74 * (1 + .25 * c), .1 + Math.cos(a) * .95 * c, .1 + Math.sin(a) * .75 * c]; }), .007, root, [240, 90, 60]); }
  }
  function drawPerson(P, t, low) {
    const J = P.cur, w = P.pose === 'walk' && !P.squat, jump = P.pose === 'rope' ? Math.max(0, Math.sin(P.simT * 11 + 2.2)) * .07 : 0, sleep = P.lying, sc = P.who.sc || 1;
    const mood = sleep ? 'sleepy' : P.act === 'bus' || P.act === 'dance' || P.act === 'cat' || P.act === 'chat' ? 'happy' : 'smile';
    P.part.faces = AVATAR.build({ x: P.x, z: P.z, y: jump, yaw: P.h, phase: P.ph, speed: w ? Math.min(1, P.vel * 1.1) : 0, t: t + P.i, look: P.look, mood, blink: sleep ? 1 : P.blink < 0 ? 1 - Math.abs(P.blink + .08) / .08 : 0, fit: P.fit, who: P.who, j: w ? null : J, sitY: P.sitY, lie: P.lying, apron: P.apron, low,
      extra(r, l, root) { P.hipY = root[7]; if (P.hold) held(r, P.hold, P, root); if (P.lying) { K.ball([0, -.3, .03], [.25, .6, .13], root, IN.H.linen || [210, 90, 90], 14, 9); }
        if (P.dish && P.seat) { const { chain, Tr, Ry, boxM, tube } = K, q = P.seatKey === 'desk' ? [9.72, 9.31] : P.seat.table || P.seat.at, y = P.seatKey === 'desk' ? .757 : .748, m = chain(Tr(q[0], y, q[1]), Ry(P.seat.h)); if (P.dish === 'note') { boxM(.13, .008, .17, chain(m, Tr(-.066, 0, 0)), [252, 252, 246]); boxM(.13, .008, .17, chain(m, Tr(.066, 0, 0)), [246, 250, 255]); boxM(.004, .01, .17, m, [90, 130, 200]); } else tube([[0, .035, .035], [.045, .07, .07], [.048, .06, .06], [.049, .001, .001]], m, [250, 250, 250], 12); } } });
    const n = 14, y = .014; P.sh.faces = P.seat || P.lying ? [] : [{ v: Array.from({ length: n }, (_, i) => [P.x + Math.cos(i / n * 6.2832) * .22 * sc, y, P.z + Math.sin(i / n * 6.2832) * .22 * sc]), n: [0, 1, 0], c: [P.x, y, P.z] }];
  }

  /* ================= 7. 玩具校车、电视 ================= */
  function busFaces(x, z, h) {
    const { chain, Tr, Ry, boxM, tube, Rz } = K; return K.run(() => { const m = chain(Tr(x, 0, z), Ry(h)), Y = [250, 190, 20], B = [36, 38, 44]; boxM(.15, .11, .27, chain(m, Tr(0, .095, -.02)), Y); boxM(.135, .055, .07, chain(m, Tr(0, .066, .14)), Y); boxM(.152, .036, .2, chain(m, Tr(0, .118, -.03)), [150, 206, 236]); boxM(.154, .008, .272, chain(m, Tr(0, .078, -.02)), B); boxM(.12, .034, .006, chain(m, Tr(0, .118, .116)), [150, 206, 236]);
      [-1, 1].forEach(s => { boxM(.022, .018, .006, chain(m, Tr(s * .045, .07, .176)), [255, 250, 200]); boxM(.018, .014, .014, chain(m, Tr(s * .05, .155, .09)), [230, 50, 40]); [-.1, .1].forEach(q => tube([[-.014, .032, .032], [.014, .032, .032]], chain(m, Tr(s * .07, .032, q), Rz(Math.PI / 2)), B, 10)); }); });
  }

  /* ================= 8. 灰猫 ================= */
  function makeCat() {
    const C = { small: true, i: 9, x: 4.4, z: 2.4, h: 0, y: 0, pose: 'sit', tok: 0, simT: 0, dt: 0, ph: 0, vel: 0, gait: .7, look: [0, 0], bubble: '', bubbleT: 0, still: 0, patience: 1, part: add('cat', [[]], [140, 144, 152], { solid: false, cat: 1, actor: 1 }) }, { wait, walk, face, guard } = IN.motion(C);
    C.eyeY = () => C.y + .3; C.tagY = () => C.y + .5; C.label = () => P3(T0('cat')); C.menu = () => P3(T0('cat')); C.say = t => { C.bubble = t; C.bubbleT = 4; }; C.hush = s => { C.still = Math.max(C.still, s); };
    C.meow = v => { const d = Math.hypot(C.x - IN.eye().pos[0], C.z - IN.eye().pos[2]), a = navigator.userActivation; if (a && a.hasBeenActive && !Tunes.cur()) Tunes.meow((v || 1) * Math.max(.1, 1 - d / 8)); };
    C.tap = () => { C.hush(6); C.say(pick(['喵~', '喵?', '呼噜呼噜~'])); C.meow(1); };
    const hop = async (x, z, y, tok) => { const a = [C.x, C.z, C.y], t0 = C.simT; C.want = Math.atan2(x - C.x, z - C.z); C.pose = 'walk'; for (;;) { guard(tok); const k = Math.min(1, (C.simT - t0) / .55); C.x = a[0] + (x - a[0]) * k; C.z = a[1] + (z - a[1]) * k; C.y = a[2] + (y - a[2]) * k + Math.sin(k * Math.PI) * .16; if (k >= 1) break; await wait(.01, tok); } };
    const rest = async (p, s, tok) => { C.pose = p; const e = C.simT + s; while (C.simT < e || C.still > 0) await wait(.3, tok); };
    (async tok => { try { for (;;) {
      const r = rnd(), mint = plantPots.find(q => q.d.id === 'mint');
      if (r < .2 && mint) { await walk(mint.stand[0], mint.stand[1], tok); await face([mint.x, mint.z], tok); C.say('闻闻薄荷……'); await rest('sit', 9, tok); }
      else if (r < .36 && !IN.holder('seat:sofaC')) { IN.claim('seat:sofaC', C); await walk(1.35, 4.25, tok); await hop(2.3, 4.5, .41, tok); await rest('sleep', 22, tok); await hop(1.35, 4.25, 0, tok); IN.release(C); }
      else if (r < .5) { await walk(4.75, 1.5, tok); await face([5.3, .9], tok); C.say(pick(['(盯着小鸟)', '喵……'])); await rest('sit', 10, tok); }
      else if (r < .72 && people.length) { const p = pick(people); await walk(p.x + .4, p.z + .4, tok); await face([p.x, p.z], tok); C.say('喵~'); C.meow(.7); await rest('sit', 8, tok); }
      else if (r < .84) { await walk(3.4, 2.2, tok); await rest('sleep', 16, tok); }
      else { const q = pick([[3.1, -1.1], [7.6, 4.3], [5.4, 5.8], [2.7, 7.4], [6.2, 7.3], [9.4, 7.6]]); await walk(q[0], q[1], tok); await rest('groom', 9, tok); }
    } } catch (e) { if (e !== IN.STOP) console.error(e); } })(C.tok);
    return C;
  }
  const T0 = k => IUI[k];
  function drawCat(C, t) {
    const { chain, Tr, Rx, Ry, Rz, tube, ball, wire } = K, G = [136, 141, 150], D = [102, 107, 118], L = [196, 200, 206], PK = [226, 160, 160], p = C.pose, s = Math.sin;
    C.part.faces = K.run(() => {
      const root = chain(Tr(C.x, C.y, C.z), Ry(C.h)), back = (m, w, h) => [-.09, -.02, .05, .11].forEach(y => tube([[y, w, h], [y + .02, w * 1.01, h * 1.01]], m, D, 10));
      const head = (m, shut) => { ball([0, 0, 0], [.062, .056, .055], m, G, 14, 10); ball([0, -.02, .042], [.03, .021, .02], m, L, 10, 6); ball([0, -.01, .061], [.0065, .005, .005], m, PK, 6, 4); [-1, 1].forEach(q => { tube([[0, .024, .012], [.03, .014, .008], [.05, .003, .003]], chain(m, Tr(q * .036, .036, -.004), Rz(-q * .28)), G, 8); tube([[.004, .014, .006], [.034, .004, .003]], chain(m, Tr(q * .036, .036, .005), Rz(-q * .28)), PK, 6);
        if (shut) wire([[q * .036, .008, .049], [q * .026, .002, .053], [q * .016, .007, .055]], .0022, m, [50, 52, 60]); else { ball([q * .026, .01, .046], [.0145, .0145, .009], m, [214, 206, 96], 10, 7); ball([q * .026, .01, .0535], [.0045, .0115, .004], m, [20, 20, 22], 6, 5); } [0, 1].forEach(j => wire([[q * .02, -.018 - j * .006, .056], [q * .055, -.014 - j * .013, .052], [q * .085, -.01 - j * .02, .04]], .0009, m, [240, 240, 240])); }); [-.018, 0, .018].forEach(x => ball([x, .046, .018], [.004, .008, .016], m, D, 6, 4)); };
      const tail = (m, n, f) => { let q = m; for (let i = 0; i < n; i++) { const r = .019 - i * .0014; tube([[0, r, r], [.05, r, r]], q, i % 2 ? G : D, 7); q = chain(q, Tr(0, .045, 0), Rx(f(i))); } };
      if (p === 'sleep') { ball([0, .07, 0], [.13, .075, .16], root, G, 16, 9); [-.05, .02, .09].forEach(z => ball([0, .073, z - .03], [.1, .075, .012], root, D, 12, 7)); head(chain(root, Tr(.06, .075, .15), Ry(.5), Rz(.25), Rx(.2)), true); let q = chain(root, Tr(.09, .03, -.13), Ry(1.2), Rx(1.5)); for (let i = 0; i < 6; i++) { tube([[0, .018, .018], [.05, .018, .018]], q, i % 2 ? G : D, 7); q = chain(q, Tr(0, .046, 0), Rz(.36)); } }
      else if (p === 'walk') {
        const m = chain(root, Tr(0, .19, 0), Rx(H2)); tube([[-.17, .045, .05], [-.12, .066, .072], [0, .066, .074], [.1, .068, .072], [.17, .05, .055]], m, G, 14); back(m, .068, .076); [[-.042, .12, 0], [.042, .12, Math.PI], [-.045, -.12, Math.PI], [.045, -.12, 0]].forEach(([x, z, f]) => { const a = chain(root, Tr(x, .17, z), Rx(s(C.ph * 1.8 + f) * .5)); tube([[.02, .03, .036], [-.08, .022, .024], [-.15, .018, .02]], a, G, 8); ball([0, -.158, .01], [.021, .014, .028], a, L, 8, 5); });
        tube([[0, .045, .045], [.09, .04, .04]], chain(root, Tr(0, .21, .13), Rx(.75)), G, 10); head(chain(root, Tr(0, .3, .215), Rx(.05 + s(C.ph * 3.6) * .03))); tail(chain(root, Tr(0, .22, -.16), Rx(-.75)), 7, i => .16 + s(t * 2 + i * .5) * .1);
      } else {
        const m = chain(root, Tr(0, .13, -.03), Rx(.5)); tube([[-.1, .06, .07], [-.05, .085, .095], [.04, .07, .075], [.13, .052, .055], [.17, .04, .042]], m, G, 14); back(m, .081, .09); [-1, 1].forEach(q => { ball([q * .068, .055, -.02], [.035, .055, .07], root, G, 10, 7); ball([q * .06, .015, .06], [.022, .014, .04], root, L, 8, 5); const a = chain(root, Tr(q * .034, .17, .055)); if (p === 'groom' && q > 0) { const b = chain(a, Rx(-1.7 + s(t * 6) * .12)); tube([[.01, .024, .024], [-.08, .019, .019], [-.13, .017, .017]], b, G, 8); ball([0, -.14, 0], [.02, .018, .02], b, L, 7, 5); } else { tube([[.01, .027, .03], [-.09, .02, .021], [-.155, .017, .019]], a, G, 8); ball([0, -.16, .012], [.02, .013, .027], a, L, 8, 5); } });
        head(chain(root, Tr(0, .325, .075), p === 'groom' ? Rx(.35 + s(t * 6) * .08) : Ry(s(t * .5) * .4))); let q = chain(root, Tr(.03, .02, -.11), Ry(1.1), Rx(1.5)); for (let i = 0; i < 7; i++) { tube([[0, .017, .017], [.048, .017, .017]], q, i % 2 ? G : D, 7); q = chain(q, Tr(0, .044, 0), Rz(.32 + s(t * 1.5) * .05)); }
      }
    });
  }

  /* ================= 9. 阳台上的盆栽 ================= */
  // k 样子:herb 一丛叶子 | bush 灌木开花 | grass 兰草 | tree 小树 | chili 辣椒 | twig 枝条开花
  const PLANTS = [
    { id: 'mint', n: ['薄荷', 'ミント(薄荷)', 'Mint'], k: 'herb', leaf: [84, 170, 92], pot: [240, 240, 236], i: ['叶子揉一揉就有清凉的香味,可以泡茶,也可以放进凉菜。喜欢阳光,也爱喝水,剪了很快又长出来。', '葉をもむとさわやかな香り。お茶や料理に使えます。日光と水が好きで、切ってもすぐ伸びます。', 'Rub a leaf for a cool scent; good in tea and salads. Loves sun and water, and grows back fast.'] },
    { id: 'orchid', n: ['兰草(春兰)', '春蘭', 'Spring orchid'], k: 'grass', leaf: [70, 130, 66], fl: [206, 216, 120], pot: [120, 78, 56], i: ['四川人爱种的兰花,叶子细长,早春开淡黄绿色的小花,香气很清。喜欢半阴、通风的地方。', '四川で親しまれる蘭。早春に淡い黄緑の花が咲き、上品な香りがします。', 'An orchid long loved in Sichuan: slim leaves and small, fragrant yellow-green flowers in early spring.'] },
    { id: 'gardenia', n: ['栀子花', 'クチナシ', 'Gardenia'], k: 'bush', leaf: [46, 110, 58], fl: [255, 252, 240], pot: [176, 92, 62], i: ['初夏开白花,香味很浓。五六月的成都街头,常有人把栀子花扎成小把来卖。喜欢酸性土,怕晒得太厉害。', '初夏に白い花が咲き、強い香りがします。成都では街角で花束が売られます。', 'White, strongly scented early-summer flowers, sold in little bunches on Chengdu streets.'] },
    { id: 'chili', n: ['海椒(辣椒)', '唐辛子', 'Chilli'], k: 'chili', leaf: [70, 146, 70], fl: [214, 34, 30], pot: [84, 120, 160], i: ['成都话把辣椒叫"海椒",因为它是从海外传来的。回锅肉、麻婆豆腐都离不开它。', '成都の言葉で「海椒」。回鍋肉や麻婆豆腐に欠かせません。', 'Called "hai jiao" (sea pepper) in Chengdu because it came from overseas; a must in Sichuan cooking.'] },
    { id: 'michelia', n: ['黄桷兰', 'ギンコウボク(黄桷蘭)', 'White champaca'], k: 'tree', leaf: [86, 158, 76], fl: [252, 246, 222], pot: [200, 150, 96], i: ['夏天开细长的白花,很香。老成都人喜欢把花别在衣襟上,街上的婆婆把它串起来卖。', '夏に細長い白い花が咲きます。成都では花を服につけて香りを楽しみます。', 'Slender white summer blossoms; Chengdu people pin them to their clothes for the perfume.'] },
    { id: 'camellia', n: ['山茶花(川茶)', '山茶花(ツバキ)', 'Camellia'], k: 'bush', leaf: [40, 96, 52], fl: [214, 44, 72], pot: [150, 80, 58], i: ['四川出名的茶花,叫"川茶"。冬天到春天开花,花瓣一层一层,红的、粉的都有。', '冬から春に咲く花。四川の椿は「川茶」と呼ばれて有名です。', 'Sichuan camellias are famous; they bloom from winter to spring in layered reds and pinks.'] },
    { id: 'scallion', n: ['小葱', '小ねぎ', 'Spring onion'], k: 'grass', leaf: [76, 168, 80], pot: [236, 226, 206], i: ['随手剪几根,撒在面条和豆花上。剪了还会再长。', '切って麺や豆花にのせます。切ってもまた伸びます。', 'Snip a few over noodles or tofu pudding; it keeps growing back.'] },
    { id: 'wintersweet', n: ['蜡梅', 'ロウバイ', 'Wintersweet'], k: 'twig', leaf: [120, 92, 60], fl: [246, 206, 70], pot: [92, 66, 54], big: 1, i: ['最冷的时候开黄色的花,花瓣像蜡做的,很香。春节前成都街上有人扛着大把蜡梅来卖。', '真冬に、ろう細工のような黄色い花が咲きます。春節前に成都の街で枝が売られます。', 'Waxy yellow flowers that open in the coldest weeks; branches are sold in Chengdu before Spring Festival.'] },
    { id: 'hibiscus', n: ['芙蓉花(成都市花)', '芙蓉(成都の市花)', 'Cotton rose — Chengdu\'s city flower'], k: 'bush', leaf: [96, 150, 80], fl: [246, 150, 176], pot: [166, 104, 70], big: 1, i: ['成都的市花。秋天开,早上是白色,慢慢变成粉红,傍晚更红。传说后蜀皇帝在城墙上种满芙蓉,所以成都也叫"蓉城"。', '成都の市花。朝は白く、夕方には紅くなります。成都が「蓉城」と呼ばれる由来の花です。', 'Chengdu\'s city flower: white in the morning, pink by noon, red by dusk. It gave Chengdu its nickname, "Hibiscus City".'] }
  ];
  function buildBalcony() {
    plantPots = []; const b = IN.H.balcony; if (!b) return; const [x0, z0, x1] = b, W = [236, 238, 240], hid = { solid: false, pick: false };
    // 栏杆:矮墙 + 玻璃 + 扶手
    add('rail', [Bx(x0 - .06, 0, z0 - .06, x1 + .06, .3, z0 + .04), Bx(x0 - .06, 0, z0, x0 + .04, .3, -.06), Bx(x1 - .04, 0, z0, x1 + .06, .3, -.06)], [214, 210, 200], { pick: false }); IN.addCol(x0 - .06, z0 - .06, x1 + .06, z0 + .06); IN.addCol(x0 - .06, z0, x0 + .06, 0); IN.addCol(x1 - .06, z0, x1 + .06, 0);
    const posts = []; for (let x = x0; x <= x1 + .01; x += (x1 - x0) / 6) posts.push(Bx(x - .02, .3, z0 - .03, x + .02, 1.1, z0 + .01)); for (const x of [x0, x1]) for (const z of [z0 / 2, -.1]) posts.push(Bx(x - .02, .3, z - .02, x + .02, 1.1, z + .02)); add('rail', [...posts, Bx(x0 - .05, 1.08, z0 - .05, x1 + .05, 1.13, z0 + .03), Bx(x0 - .04, 1.08, z0, x0 + .03, 1.13, 0), Bx(x1 - .03, 1.08, z0, x1 + .04, 1.13, 0), Bx(x0 - .06, 2.62, z0 - .06, x1 + .06, 2.7, z0 + .06), Bx(x0 - .05, 1.1, z0 - .05, x0 + .03, 2.7, z0 + .03), Bx(x1 - .03, 1.1, z0 - .05, x1 + .05, 2.7, z0 + .03)], W, hid);
    add('glass', [quad([x0, .3, z0], [x1, .3, z0], [x1, 1.08, z0], [x0, 1.08, z0], [0, 0, 1]), quad([x0, .3, z0], [x0, .3, 0], [x0, 1.08, 0], [x0, 1.08, z0], [1, 0, 0]), quad([x1, .3, z0], [x1, .3, 0], [x1, 1.08, 0], [x1, 1.08, z0], [-1, 0, 0])], [180, 220, 236], { ...hid, alpha: .22, glass: true });
    // 花架
    const bx0 = x0 + .32, bx1 = x1 - .75; add('bench2', [Bx(bx0, .34, z0 + .1, bx1, .38, z0 + .42), Bx(bx0 + .05, 0, z0 + .14, bx0 + .1, .34, z0 + .38), Bx(bx1 - .1, 0, z0 + .14, bx1 - .05, .34, z0 + .38), Bx((bx0 + bx1) / 2 - .03, 0, z0 + .14, (bx0 + bx1) / 2 + .03, .34, z0 + .38)], [170, 124, 80], { pick: false }); IN.addCol(bx0, z0 + .1, bx1, z0 + .44);
    const row = PLANTS.filter(p => !p.big), order = [3, 1, 4, 0, 2, 5, 6].map(i => row[i]); order.forEach((d, i) => pot(d, bx0 + .26 + i * (bx1 - bx0 - .52) / (row.length - 1), .38, z0 + .26, .72)); const big = PLANTS.filter(p => p.big); pot(big[0], x0 + .34, 0, -.42, 1.25); pot(big[1], x1 - .36, 0, z0 + .5, 1.4);
    // 屋里餐边柜上也放一盆薄荷
    pot(PLANTS[0], 7.6, .85, .36, .62, true);
  }
  function pot(d, x, y, z, k, inside) {
    const g = [], leafs = [], fl = [], r = .13 * k, h = .2 * k, R = s => { let q = Math.sin(s * 91.7 + x * 13 + z * 7) * 43758.5; return q - Math.floor(q); }, top = y + h;
    g.push(Cy(x, y, z, r * .74, h, 14, r), Cy(x, top - .02 * k, z, r * 1.08, .03 * k, 14)); const soil = tint(Cy(x, top - .004, z, r * .95, .008, 12), [84, 58, 42]), leaf = (px, py, pz, a, l, w, c) => { const s = Math.sin(a) * l, o = Math.cos(a) * l; const wx = Math.cos(a) * w, wz = -Math.sin(a) * w, up = l * .45; [1, -1].forEach(n => leafs.push({ v: [[px, py, pz], [px + s * .55 + wx, py + up * .8, pz + o * .55 + wz], [px + s, py + up * .75, pz + o], [px + s * .55 - wx, py + up * .8, pz + o * .55 - wz]], n: [-Math.sin(a) * .5 * n, .85 * n, -Math.cos(a) * .5 * n], c: [px, py, pz], col: c })); };
    const shade = (c, i) => c.map(v => Math.max(0, Math.min(255, v * (.82 + R(i) * .36)))), stem = (a, b, w, c) => g2.push(tint(M3D.cyl(a, b, w, w * .7, 5), c)), g2 = [];
    if (d.k === 'herb') for (let i = 0; i < 15; i++) { const a = i * 2.4, q = r * .75 * Math.sqrt(i / 15), px = x + Math.sin(a) * q, pz = z + Math.cos(a) * q, l = (.13 + R(i) * .12) * k; stem([px, top, pz], [px + Math.sin(a) * .03, top + l, pz + Math.cos(a) * .03], .004 * k, [90, 140, 70]); for (let j = 0; j < 4; j++) leaf(px + Math.sin(a) * .03 * j / 4, top + l * (j + 1) / 4, pz + Math.cos(a) * .03 * j / 4, a + j * 1.57, .075 * k, .026 * k, shade(d.leaf, i * 5 + j)); }
    if (d.k === 'grass') { const n = d.id === 'scallion' ? 22 : 16; for (let i = 0; i < n; i++) { const a = i * 2.4, thin = d.id === 'scallion', l = (thin ? .26 : .36) * k * (.7 + R(i) * .5), b = thin ? .1 : .55; let p = [x + Math.sin(a) * r * .3, top, z + Math.cos(a) * r * .3]; for (let j = 1; j <= 4; j++) { const u = j / 4, q = [x + Math.sin(a) * (r * .3 + l * b * u * u), top + l * (u - (thin ? 0 : .42 * u * u)), z + Math.cos(a) * (r * .3 + l * b * u * u)]; g2.push(tint(M3D.cyl(p, q, .0055 * k * (1.1 - u * .6), .0055 * k * (.9 - u * .6), 4), shade(d.leaf, i))); p = q; } } if (d.fl) for (let i = 0; i < 3; i++) { const px = x + (i - 1) * .045 * k, hh = (.24 + i * .03) * k; stem([px, top, z + .02], [px, top + hh, z + .04], .004 * k, [140, 160, 80]); fl.push(tint(Sp(px, top + hh, z + .04, .024 * k, .016 * k, .024 * k, 7), d.fl), tint(Sp(px, top + hh - .008, z + .055, .008, .01, .008, 5), [150, 60, 70])); } }
    if (d.k === 'bush' || d.k === 'tree' || d.k === 'chili') {
      const H1 = (d.k === 'tree' ? .34 : .16) * k, B = (d.k === 'tree' ? .17 : .19) * k; stem([x, top, z], [x, top + H1, z], .012 * k, [110, 84, 60]); const N = 46; for (let i = 0; i < N; i++) { const a = i * 2.4, v = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - v * v), px = x + Math.sin(a) * q * B * .8, py = top + H1 + B * .55 + v * B * .85, pz = z + Math.cos(a) * q * B * .8; leaf(px, py, pz, a, (d.k === 'chili' ? .08 : .095) * k, .028 * k, shade(d.leaf, i)); }
      for (let i = 0; i < (d.k === 'chili' ? 11 : 8); i++) { const a = i * 2.4 + .7, v = .75 - i * .16, q = Math.sqrt(Math.max(.1, 1 - v * v)), px = x + Math.sin(a) * q * B * 1.05, py = top + H1 + B * .55 + v * B, pz = z + Math.cos(a) * q * B * 1.05; if (d.k === 'chili') fl.push(tint(M3D.cyl([px, py, pz], [px + Math.sin(a) * .01, py - .07 * k, pz + Math.cos(a) * .01], .011 * k, .002, 6), i % 4 === 3 ? [90, 160, 60] : d.fl)); else if (d.k === 'tree') fl.push(tint(M3D.cyl([px, py, pz], [px + Math.sin(a) * .015, py + .06 * k, pz + Math.cos(a) * .015], .011 * k, .003, 6), d.fl)); else { fl.push(tint(Sp(px, py, pz, .036 * k, .028 * k, .036 * k, 8), d.id === 'hibiscus' ? [[250, 244, 240], [248, 190, 204], [236, 110, 146]][i % 3] : d.fl), tint(Sp(px + Math.sin(a) * .024 * k, py + .012 * k, pz + Math.cos(a) * .024 * k, .012 * k, .012 * k, .012 * k, 6), [250, 214, 90])); } }
    }
    if (d.k === 'twig') for (let i = 0; i < 7; i++) { const a = i * 2.4, l = (.4 + R(i) * .25) * k, e = [x + Math.sin(a) * .14 * k, top + l, z + Math.cos(a) * .14 * k]; stem([x, top, z], e, .009 * k, d.leaf); for (let j = 1; j < 6; j++) { const u = .3 + j * .14, s = j % 2 ? 1 : -1; fl.push(tint(Sp(x + (e[0] - x) * u + s * .016, top + l * u, z + (e[2] - z) * u, .02 * k, .017 * k, .02 * k, 7), shade(d.fl, i * 6 + j))); } }
    // 名牌:插在花盆前面的白色小牌子
    const lw = .115 * Math.max(1, k * .8), ly = y + h * .5, lz = z + r * 1.0 + .012; const tag = [tint(Bx(x - lw, ly - .034, lz - .004, x + lw, ly + .034, lz), [252, 250, 240]), tint(Bx(x - lw - .003, ly - .037, lz - .008, x + lw + .003, ly + .037, lz - .004), [110, 150, 90])];
    add('pot', [g, soil, tag], d.pot, { solid: false, plant: d }); add('leaf', [leafs, g2], d.leaf, { solid: false, plant: d, glow: .16 }); if (fl.length) add('flower', [fl], d.fl, { solid: false, plant: d }); if (k > 1) IN.addCol(x - r, z - r, x + r, z + r);
    const q = { d, x, z, tag: [x, ly, lz + .002], lw, stand: inside ? [7.7, 1.0] : k > 1 ? [x + (x < 3 ? .62 : -.62), Math.max(-1.45, z + .1)] : [x, z + .85] }; if (!inside) plantPots.push(q); labels.push(q);
  }
  let labels = [];
  IN.plantText = d => `<b>🪴 ${P3(d.n)}</b><br>${P3(d.i)}`;
  /** 走近时把植物名写在牌子上 */
  IN.drawPlants = (rc, f, ctx, cv) => {
    if (!labels.length) return; const B = M3D.camBasis(rc); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    labels.forEach(q => { const v = q.tag.map((x, i) => x - rc.pos[i]), l = Math.hypot(...v); if (l > 5 || v[2] > -.15) return; const dt = a => v[0] * a[0] + v[1] * a[1] + v[2] * a[2], z = dt(B.fwd); if (z < .2 || GL3D.ray(IN.parts, rc.pos, v.map(x => x / l), l - .03, p => p.id !== 'shadow' && p.alpha >= 1)) return; const k = f / z, t = P3(q.d.n), w = q.lw * 1.86 * k; let fs = Math.min(.05 * k, w / Math.max(2, [...t].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1 : .56), 0))); if (fs < 5) return; ctx.font = `bold ${fs}px system-ui,sans-serif`; ctx.fillStyle = '#25401c'; ctx.fillText(t, cv.width / 2 + dt(B.right) * k, cv.height / 2 - dt(B.up) * k); });
    ctx.textBaseline = 'alphabetic';
  };

  /* ================= 10. 换家、每帧 ================= */
  IN.buildPeople = () => {
    people.forEach(p => { p.tok++; }); if (cat) cat.tok++; labels = []; cat = null; bus = null; tvPart = IN.parts.find(p => p.id === 'tvs'); buildBalcony();
    people = IN.people = (FAMILY[IN.cid] || []).map(make); IN.actors.push(...people);
    if (people.some(p => p.age === 'tot')) { bus = { x: 3.3, z: 2.2, h: H2, part: add('toybus', [[]], [250, 190, 20], { solid: false, tip: ['黄色校车玩具', 'スクールバスのおもちゃ', 'Toy school bus'] }) }; bus.part.faces = busFaces(bus.x, bus.z, bus.h); }
    if (HAS_CAT[IN.cid]) { cat = IN.cat = makeCat(); IN.actors.push(cat); } else IN.cat = null;
    const S = [[8.6, 4.4], [3.6, 2.1], [6.4, 7.3], [9.4, 7.5], [2.7, 7.5]].sort(() => rnd() - .5); people.forEach((p, i) => { const q = p.first === 'homework' ? [9.5, 7.8] : p.first === 'bus' ? [3.3, 2.5] : S[i % S.length]; p.x = q[0]; p.z = q[1]; p.h = rnd() * 6; if (p.first) p.idle = 99; }); $('pp').hidden = true;
  };
  let fr = 0;
  IN.tickPeople = dt => {
    fr++; const sp = IN.simSpeed, now = performance.now(), t = now / 1000, eye = IN.eye(), F = [Math.sin(eye.yaw), Math.cos(eye.yaw)], away = IN.mode !== 'walk'; let tv = 0;
    people.forEach((P, i) => {
      P.dt = dt; P.simT += dt * sp; if (P.bubbleT > 0) P.bubbleT -= dt; P.blink -= dt; if (P.blink < -.16) P.blink = 1.8 + rnd() * 3; if (P.tv) tv++;
      if (!P.act && !P.driving) { P.idle += dt * sp; if (P.idle > (P.rest || 3)) { P.rest = 3; if (P.first) { const k = P.first; P.first = null; if (!P.start(k)) P.random(); } else P.random(); } }
      if (P.pose === 'walk') P.ph += dt * (P.squat ? 7 : 8.6 / (P.who.sc || 1)) * Math.max(.5, P.vel) * Math.min(3, Math.max(1, sp)); if (P.want != null) { const w = Math.atan2(Math.sin(P.want - P.h), Math.cos(P.want - P.h)); P.h += w * Math.min(1, dt * 9 * Math.max(1, sp)); }
      if (P.push && bus) { bus.x = P.x + Math.sin(P.h) * .42; bus.z = P.z + Math.cos(P.h) * .42; bus.h = P.h; if (fr % 2 === 0) bus.part.faces = busFaces(bus.x, bus.z, bus.h); }
      const J = joints(P, t + i), k = Math.min(1, dt * 9 * Math.min(3, sp)); if (!P.cur) P.cur = J; else for (const q in J) P.cur[q] += (J[q] - (P.cur[q] || 0)) * k;
      if (!P.dragging) P.look = P.look.map(v => v * (1 - Math.min(1, dt * .6)));
      const dx = P.x - eye.pos[0], dz = P.z - eye.pos[2], d = Math.hypot(dx, dz), front = dx * F[0] + dz * F[1] > -.7, own = IN.viewer === IN.robots.length + i && IN.view === 'first';
      P.part.visible = !(own || away && d < 1 && !P.playing || !front); P.sh.visible = P.part.visible && !P.seat; if (!P.part.visible && fr % 20 !== i) return;
      // 近处画得细,远处用简化模型、少更新几次(手机省电)
      const far = d > 3, n = d > 7 ? 4 : far ? 2 : 1; if (fr % n === i % n || !P.part.faces.length) drawPerson(P, t, far || people.length > 3 && d > 2.2);
      if (P.song && fr % 30 === 0) { const mine = IN.viewer === IN.robots.length + i; if (mine && !P.strip) { P.strip = true; PianoStage.strip(true, '🎹 ' + P.name + ' · ' + P.song.n); } else if (!mine && P.strip) { P.strip = false; PianoStage.strip(false); } } if (!P.song) P.strip = false;
    });
    if (cat) { const C = cat; C.dt = dt; C.simT += dt * sp; C.still = Math.max(0, C.still - dt * sp); if (C.bubbleT > 0) C.bubbleT -= dt; if (C.pose === 'walk') C.ph += dt * 5 * Math.min(3, Math.max(1, sp)); if (C.want != null) { const w = Math.atan2(Math.sin(C.want - C.h), Math.cos(C.want - C.h)); C.h += w * Math.min(1, dt * 9); } if (!C.dragging) C.look = C.look.map(v => v * (1 - Math.min(1, dt * .4))); const d = Math.hypot(C.x - eye.pos[0], C.z - eye.pos[2]), own = IN.viewer === IN.actors.indexOf(C) && IN.view === 'first'; C.part.visible = !own; if (!own && fr % (d > 5 ? 4 : 2) === 0) drawCat(C, t); }
    if (tvPart && (tv || tvN) && fr % 12 === 0) { tvN = tv; tvPart.color = tv ? pick([[90, 150, 220], [220, 160, 90], [110, 190, 130], [210, 110, 130], [120, 130, 210]]) : [30, 60, 110]; tvPart.faces.forEach(q => { q.col = tvPart.color; }); tvPart.glow = tv ? .75 : .25; tvPart.faces = tvPart.faces.slice(); }
    if (!$('pp').hidden && fr % 30 === 0) panel();
  };
  /** 我要用钢琴 / 书桌时,正在用的人让出来 */
  IN.vacate = k => { const o = IN.holder(k); if (o && o.person) { o.stop(); o.say('你来用吧。'); } };

  /* ================= 11. 点一个人:看 TA 在做什么,也可以请 TA 做一件事 ================= */
  let sel = 0;
  function panel() {
    const el = $('pp'), P = people[sel]; if (!P) { el.hidden = true; return; } const A = P.act && ACT[P.act], L = Object.keys(ACT).filter(k => (ACT[k].age[P.age] || P.love && P.love[k]) && (k !== 'cat' || cat) && (k !== 'bus' || bus)), key = [sel, P.act, IN.LANG].join(); if (el.dataset.key === key) return; el.dataset.key = key;
    el.innerHTML = `<div class="hd"><b>${P.name}</b><span class="mut">${P3(P.role)}</span><button class="x" id="ppx">✕</button></div><div class="st">${T('pmNow')}${A ? A.icon + ' ' + P3(A.n) : '…'}</div><div class="row"><button id="ppsee">${T('pmSee')}</button><button id="ppany">${T('pmFree')}</button></div><div class="mut">${T('pmDo')}</div><div class="modes">${L.map(k => `<button data-a="${k}" class="${P.act === k ? 'on' : ''}">${ACT[k].icon}<br>${P3(ACT[k].n)}</button>`).join('')}</div>`;
    $('ppx').onclick = () => { el.hidden = true; }; $('ppsee').onclick = () => { IN.setViewer(IN.robots.length + sel); el.hidden = true; }; $('ppany').onclick = () => { P.stop(); P.random(); };
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { if (P.start(b.dataset.a)) P.say('好的!'); else IN.toast(T('pmBusy')); });
  }
  IN.personPanel = i => { sel = i; $('rp').hidden = true; $('pp').hidden = false; $('pp').dataset.key = ''; panel(); };
  IN.peopleDebug = { ACT, SEAT, BED, FAMILY, get pots() { return plantPots; }, get bus() { return bus; } };
})();
