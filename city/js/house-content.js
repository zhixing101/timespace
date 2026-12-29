/**
 * city/js/house-content.js — 家里的"内容":按城市本地化的书、名画、电视节目、音乐、问候语
 * 依赖:lib/three.min.js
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
  const CITY = { tokyo: 'jp', kyoto: 'jp', chengdu: 'cn', hangzhou: 'cn', datong: 'cn', dalian: 'cn', amsterdam: 'nl', london: 'gb', cambridge: 'gb', paris: 'fr', newyork: 'us' };
  let key = 'jp', cityId = 'tokyo';
  function setCity(id) { cityId = id || 'tokyo'; key = CITY[cityId] || 'jp'; }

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
  function greet() { const h = localTime().h, i = h >= 5 && h < 11 ? 0 : h >= 11 && h < 18 ? 1 : h >= 18 && h < 22 ? 2 : 3; return GREET[LOC[key].lang][i]; }
  /** 机器人回答"收到,预计 N 分钟完成" */
  function ack(task, min) {
    const l = LOC[key].lang, n = Math.round(min * 10) / 10;
    return { ja: `了解しました。${task.ja}を始めます。約${n}分で終わります。`, zh: `收到!开始${task.zh},预计 ${n} 分钟完成。`, nl: `Begrepen. Ik begin met ${task.nl}. Ongeveer ${n} minuten.`, en: `Got it. Starting ${task.en}. About ${n} minutes.`, fr: `Bien reçu. Je commence : ${task.fr}. Environ ${n} minutes.` }[l];
  }
  const PHRASE = {
    done: { ja: '終わりました!', zh: '完成啦!', nl: 'Klaar!', en: 'All done!', fr: 'Terminé !' },
    low: { ja: '電池が少ないので、充電してきます。', zh: '电量低于 10%,我先去充电。', nl: 'Mijn batterij is bijna leeg, ik ga opladen.', en: 'Battery below 10%. Going to recharge.', fr: 'Batterie faible, je vais me recharger.' },
    full: { ja: '充電完了。続きをします。', zh: '充满啦,继续干活。', nl: 'Opgeladen! Ik ga verder.', en: 'Fully charged. Back to work.', fr: 'Rechargé ! Je continue.' },
    meal: { ja: 'ごはんができましたよ。', zh: '饭做好啦,快来吃吧!', nl: 'Het eten is klaar!', en: 'Dinner is ready!', fr: 'Le repas est prêt !' },
    bird: { ja: 'ピーちゃん、こんにちは。', zh: '小鸟你好呀!', nl: 'Hallo vogeltje!', en: 'Hello, little bird!', fr: 'Bonjour, petit oiseau !' },
    off: { ja: '電源を切ります。', zh: '关机了,再见。', nl: 'Ik ga uit. Tot ziens.', en: 'Powering off. Bye!', fr: 'Je m’éteins. Au revoir !' },
    poop: { ja: 'あ、鳥のフンだ。きれいにします。', zh: '咦,小鸟拉便便了,我来擦干净。', nl: 'Oei, vogelpoep. Ik maak het schoon.', en: 'Oops, bird droppings. Cleaning up.', fr: 'Oh, une fiente. Je nettoie.' }
  };
  const phrase = k => PHRASE[k][LOC[key].lang];
  let voices = [];
  try { speechSynthesis.onvoiceschanged = () => { voices = speechSynthesis.getVoices(); }; voices = speechSynthesis.getVoices(); } catch (e) {}
  function speak(text, rate) {
    try {
      if (!window.speechSynthesis || !text) return;
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text), lang = LOC[key].voice;
      u.lang = lang; u.rate = rate || 1; u.pitch = 1.25;
      const v = voices.find(v => v.lang === lang) || voices.find(v => v.lang && v.lang.startsWith(lang.slice(0, 2))); if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------------- 3. 书 ---------------- */
  // toc = 主要内容(按原书结构概括);pre = 简介;rev = 评价;inf = 影响。spine/fg = 书脊颜色
  const BOOKS = {
    jp: [
      { t: '自分でできる!人生が変わる 緑内障の新常識', a: '平松 類(眼科医)', y: 2020, spine: '#2e6b3f', fg: '#fff', h: 0.21,
        toc: ['緑内障ってどんな病気?(視野が少しずつ欠ける)', '気づきにくい理由と早期発見の大切さ', '目薬・レーザー・手術、治療の選び方', '毎日の生活でできること(運動・睡眠・姿勢)', 'よくある誤解 Q&A'],
        pre: '緑内障は日本人の失明原因の上位にある目の病気です。この本は眼科医が、患者さんが自分でできる工夫を中心に、最新の考え方をやさしく説明しています。',
        rev: '専門用語が少なく、図が多いので読みやすいと評判の一般向け健康書です。', inf: '「目薬だけでなく生活習慣も大事」という考え方を一般の読者に広めました。' },
      { t: 'Remember this! KANJI dictionary 2500 / これで覚える!漢字字典2500', a: '日本語学習書', y: 2017, spine: '#f4f4f0', fg: '#222', h: 0.23,
        toc: ['使い方(部首・画数・読み)', '小学校で習う漢字', '中学校以上の常用漢字', '覚え方のヒント(成り立ち・イラスト)', '音訓索引・部首索引'],
        pre: '日本語を学ぶ外国人のための漢字字典です。常用漢字を中心に約2500字を、意味・読み・書き順・例語とともに収録しています。',
        rev: '英語の説明つきで、独学者や留学生がよく使う一冊です。', inf: '漢字を「成り立ち」から覚える学習法を広く紹介しています。' },
      { t: 'シャーロットのおくりもの(Charlotte’s Web)', a: 'E.B. ホワイト 作', y: 1952, spine: '#efe9df', fg: '#c0392b', h: 0.2,
        toc: ['ファーンと子ぶたのウィルバー', '納屋のなかまたち', 'クモのシャーロット', 'クモの巣に書かれたことば', '品評会へ', 'シャーロットのおくりもの'],
        pre: '農場の子ぶたウィルバーと、かしこいクモのシャーロットの友情の物語。シャーロットはウィルバーを助けるため、巣にことばを編みこみます。',
        rev: 'アメリカ児童文学の古典で、世界中で読み継がれています。1953年にニューベリー賞オナーに選ばれました。', inf: '友情と命の大切さを伝える作品として、映画やアニメにもなりました(1973年、2006年)。' },
      { t: '糖尿病から目を守る 視力低下・失明を防ぐ眼科からのアプローチ', a: '平松 類(眼科医)', y: 2019, spine: '#f0ede4', fg: '#333', h: 0.21,
        toc: ['糖尿病が目に起こすこと(網膜症・白内障・緑内障)', '自覚症状が出る前に検査を', '治療の方法(レーザー・注射・手術)', '血糖コントロールと目の関係', '家族ができるサポート'],
        pre: '糖尿病網膜症は、気づかないうちに進む病気です。眼科医が、視力を守るための検査や治療、生活の工夫を説明します。',
        rev: '患者さんと家族向けにわかりやすく書かれています。', inf: '「糖尿病と言われたら眼科へ」という受診の大切さを伝えています。' },
      { t: 'The Complete Guide to Japanese Kanji', a: 'Christopher Seeley, Kenneth G. Henshall (with Jiageng Fan)', y: 2016, spine: '#26a69a', fg: '#fff', h: 0.25,
        toc: ['Introduction: history of kanji', 'How to use this guide', 'The 2,136 Jōyō kanji with meanings and readings', 'Etymology notes', 'Indexes'],
        pre: 'An English-language reference covering all 2,136 officially designated "general-use" kanji, with readings, meanings, example words and notes on how each character developed.',
        rev: 'Known among learners for its careful historical explanations.', inf: 'Helps learners connect Japanese kanji with their Chinese origins.' },
      { t: '改訂版 どんなときどう使う 日本語表現文型500', a: '友松悦子・宮本淳・和栗雅子', y: 2010, spine: '#f7f3ea', fg: '#c0392b', h: 0.19,
        toc: ['初級の復習', '中級の文型', '上級の文型', '似ている文型の使い分け', '練習問題'],
        pre: '日本語能力試験の対策にもよく使われる文型の本です。「どんな場面で」「どう使うか」を例文で説明しています。',
        rev: '日本語学校や独学者に長く使われている定番の参考書です。', inf: '文型を「場面」と結びつけて覚える方法を広めました。' },
      { t: '英語ことば図鑑5000(Picture Dictionary)', a: '図鑑・英語学習', y: 2016, spine: '#212121', fg: '#fff', h: 0.24,
        toc: ['からだ・家族', '家の中', '学校・まち', '食べもの', '自然・動物', 'スポーツ・あそび'],
        pre: '身のまわりのものを絵で見ながら英語のことばを覚える図鑑です。子どもから大人まで使えます。',
        rev: 'カラフルなイラストで、ページをめくるだけで楽しいと人気です。', inf: '「絵で覚える」英語学習を家庭に広めました。' },
      { t: '総合百科事典 ポプラディア 18 学習資料集', a: 'ポプラ社', y: 2011, spine: '#eceff1', fg: '#1565c0', h: 0.27,
        toc: ['日本の歴史年表', '世界の国々', '地図・統計', '科学の資料', '人物索引'],
        pre: '小・中学生向けの総合百科事典「ポプラディア」の資料集です。年表や統計、地図などが一冊にまとまっています。',
        rev: '全国の学校図書館に置かれている、子ども向け百科事典の定番です。', inf: '調べ学習の入り口として多くの子どもたちに使われています。' },
      { t: '大人のピアノ 名曲77(クラシック)', a: '楽譜集', y: 2015, spine: '#fafafa', fg: '#c62828', h: 0.3,
        toc: ['エリーゼのために', '月の光', '歓喜の歌', '新世界より 家路', 'ノクターン', 'ジムノペディ'],
        pre: '大人になってからピアノを始めた人でも弾けるように、クラシックの名曲をやさしくアレンジした楽譜集です。',
        rev: '「知っている曲」から始められるので続けやすいと好評です。', inf: '大人のピアノ学習ブームを支えるシリーズの一冊です。' },
      { t: 'カンデル神経科学 第2版(Principles of Neural Science, 6th ed.)', a: 'Eric R. Kandel, John D. Koester, Sarah H. Mack ほか', y: 2021, spine: '#e0e0e0', fg: '#111', h: 0.29,
        toc: ['脳と行動', '神経細胞と信号の伝わり方', 'シナプス', '感覚(視覚・聴覚・触覚)', '運動', '記憶と学習', '脳の病気'],
        pre: '神経科学の世界的な教科書の日本語版です。神経細胞のしくみから、記憶や意識まで、脳の科学を体系的に説明しています。',
        rev: '「神経科学のバイブル」と呼ばれ、世界中の医学部・大学院で使われています。', inf: '著者の一人カンデルは記憶の研究で2000年にノーベル生理学・医学賞を受賞しました。' }
    ],
    cn: [
      { t: '论语', a: '孔子弟子及再传弟子 编', y: -400, spine: '#8d2b1f', fg: '#f5e6c8', h: 0.22, toc: ['学而第一', '为政第二', '八佾第三', '里仁第四', '公冶长第五', '……共二十篇'], pre: '记录孔子和弟子言行的书,是儒家最重要的经典之一。', rev: '两千多年来一直是中国人启蒙读书的必读书。', inf: '"学而时习之""温故而知新"等句子今天仍天天被引用,影响了整个东亚。' },
      { t: '西游记', a: '吴承恩', y: 1592, spine: '#c0392b', fg: '#ffe082', h: 0.24, toc: ['美猴王出世', '大闹天宫', '唐僧收徒', '三打白骨精', '火焰山', '取得真经'], pre: '孙悟空、猪八戒、沙僧保护唐僧去西天取经,一路降妖除魔,经历九九八十一难。', rev: '中国古典四大名著之一,充满想象力。', inf: '被改编成无数动画、电影和戏曲,孙悟空是全世界最有名的中国神话形象之一。' },
      { t: '红楼梦', a: '曹雪芹', y: 1791, spine: '#ad1457', fg: '#fff', h: 0.24, toc: ['甄士隐梦幻识通灵', '林黛玉进贾府', '刘姥姥进大观园', '……共一百二十回'], pre: '以贾宝玉和林黛玉的故事为中心,写一个大家族由盛到衰。', rev: '四大名著之一,被认为是中国古典小说的高峰。', inf: '研究它的学问专门叫"红学"。' },
      { t: '十万个为什么', a: '少年儿童出版社', y: 1961, spine: '#1565c0', fg: '#fff', h: 0.21, toc: ['天文', '地球', '物理', '化学', '生物', '人体'], pre: '用问答的形式讲科学知识的少儿科普丛书。', rev: '几代中国孩子的科学启蒙书。', inf: '多次修订再版,培养了大批对科学感兴趣的孩子。' },
      { t: '城南旧事', a: '林海音', y: 1960, spine: '#6d4c41', fg: '#fff', h: 0.2, toc: ['惠安馆', '我们看海去', '兰姨娘', '驴打滚儿', '爸爸的花儿落了'], pre: '通过小女孩英子的眼睛,写二十年代北京城南的人和事。', rev: '文字清淡温柔,被誉为"淡淡的哀愁,沉沉的相思"。', inf: '1983 年拍成电影,《送别》的歌声让很多人难忘。' },
      { t: '三体', a: '刘慈欣', y: 2008, spine: '#212121', fg: '#90caf9', h: 0.23, toc: ['科学边界', '红岸基地', '三体游戏', '智子', '……'], pre: '地球文明和三体文明第一次接触的科幻故事。', rev: '2015 年获得雨果奖最佳长篇小说,是第一部获此奖的亚洲作品。', inf: '让中国科幻走向世界,也被改编成电视剧。' }
    ],
    nl: [
      { t: 'Het Achterhuis (安妮日记)', a: 'Anne Frank', y: 1947, spine: '#b71c1c', fg: '#fff', h: 0.21, toc: ['1942: verjaardag en dagboek', 'Onderduiken in het Achterhuis', 'Het dagelijks leven', 'Hoop en angst', '1944: laatste brieven'], pre: '13 岁的安妮在阿姆斯特丹的密室里躲藏两年,写下了这本日记。', rev: '被翻译成 70 多种语言,是世界上读者最多的书之一。', inf: '密室所在的"安妮之家"现在是博物馆,提醒人们珍惜和平、反对歧视。' },
      { t: 'Nijntje (米菲)', a: 'Dick Bruna', y: 1955, spine: '#fdd835', fg: '#1565c0', h: 0.16, toc: ['Nijntje', 'Nijntje in de dierentuin', 'Nijntje aan zee', 'Nijntje in de sneeuw'], pre: '乌特勒支画家迪克·布鲁纳画的小兔子米菲,简单的线条和鲜艳的颜色。', rev: '全世界孩子都喜欢的绘本。', inf: '米菲的画风影响了很多设计师。' },
      { t: 'Max Havelaar', a: 'Multatuli', y: 1860, spine: '#33691e', fg: '#fff', h: 0.22, toc: ['Droogstoppel', 'Max Havelaar in Lebak', 'Saïdjah en Adinda', 'Slot'], pre: '揭露荷兰殖民统治下爪哇农民苦难的小说。', rev: '被认为是荷兰文学最重要的作品之一。', inf: '"Max Havelaar"今天还是一个公平贸易标签的名字。' }
    ],
    gb: [
      { t: 'Alice’s Adventures in Wonderland', a: 'Lewis Carroll', y: 1865, spine: '#1565c0', fg: '#fff', h: 0.2, toc: ['Down the Rabbit-Hole', 'The Pool of Tears', 'A Mad Tea-Party', 'The Queen’s Croquet-Ground', 'Alice’s Evidence'], pre: '女孩爱丽丝追着一只白兔掉进兔子洞,来到奇妙的仙境。', rev: '作者是牛津大学的数学老师,书里充满文字游戏和逻辑谜题。', inf: '"Mad Hatter""Cheshire Cat"成了英语里的常用说法。' },
      { t: 'Harry Potter and the Philosopher’s Stone', a: 'J.K. Rowling', y: 1997, spine: '#c62828', fg: '#ffd54f', h: 0.22, toc: ['The Boy Who Lived', 'Diagon Alley', 'The Journey from Platform Nine and Three-Quarters', 'Quidditch', 'The Man with Two Faces'], pre: '孤儿哈利在 11 岁生日那天得知自己是巫师,进入霍格沃茨魔法学校。', rev: '系列七本销量超过五亿册。', inf: '伦敦国王十字车站真的有一个"9¾站台"打卡点。' },
      { t: 'On the Origin of Species', a: 'Charles Darwin', y: 1859, spine: '#4e342e', fg: '#ffe082', h: 0.23, toc: ['Variation under Domestication', 'Struggle for Existence', 'Natural Selection', 'Geological Record', 'Recapitulation and Conclusion'], pre: '达尔文(剑桥毕业)用大量观察证据提出生物通过自然选择进化。', rev: '科学史上最重要的著作之一。', inf: '奠定了现代生物学的基础。' },
      { t: 'The Tale of Peter Rabbit', a: 'Beatrix Potter', y: 1902, spine: '#81c784', fg: '#1b5e20', h: 0.15, toc: ['Peter and his sisters', 'Mr. McGregor’s garden', 'The escape', 'Home and camomile tea'], pre: '调皮的小兔彼得偷偷跑进麦格雷戈先生的菜园。', rev: '小开本、水彩插图,是英国最经典的童书之一。', inf: '彼得兔成为英国最有名的童书形象之一。' }
    ],
    fr: [
      { t: 'Le Petit Prince (小王子)', a: 'Antoine de Saint-Exupéry', y: 1943, spine: '#1a237e', fg: '#ffd54f', h: 0.2, toc: ['Le dessin du serpent boa', 'Le petit prince et sa rose', 'Les planètes', 'Le renard', 'Le retour'], pre: '飞行员在撒哈拉沙漠遇见来自另一个星球的小王子。', rev: '是世界上翻译语言最多的书之一。', inf: '"真正重要的东西,用眼睛是看不见的"这个想法打动了全世界的读者。' },
      { t: 'Les Misérables (悲惨世界)', a: 'Victor Hugo', y: 1862, spine: '#4a148c', fg: '#fff', h: 0.25, toc: ['Fantine', 'Cosette', 'Marius', 'L’idylle rue Plumet', 'Jean Valjean'], pre: '冉·阿让从苦役犯变成好人的一生,描绘 19 世纪的巴黎。', rev: '法国文学的巨著。', inf: '音乐剧版本在伦敦从 1985 年演到现在。' },
      { t: 'Vingt mille lieues sous les mers (海底两万里)', a: 'Jules Verne', y: 1870, spine: '#006064', fg: '#fff', h: 0.22, toc: ['Un écueil fuyant', 'Le Nautilus', 'Une forêt sous-marine', 'Le pôle Sud', 'Le Maelström'], pre: '尼摩船长驾驶潜水艇"鹦鹉螺号"环游海底世界。', rev: '科幻小说的先驱作品。', inf: '启发了后来真正的潜水艇发明者。' }
    ],
    us: [
      { t: 'Charlotte’s Web', a: 'E.B. White', y: 1952, spine: '#efe9df', fg: '#c0392b', h: 0.2, toc: ['Before Breakfast', 'Wilbur', 'Charlotte', 'The Miracle', 'The Fair', 'Last Day'], pre: '小猪威尔伯和蜘蛛夏洛的友情故事。作者 E.B. 怀特住在纽约。', rev: '美国最受欢迎的儿童小说之一。', inf: '教会孩子友谊与生命。' },
      { t: 'The Adventures of Tom Sawyer', a: 'Mark Twain', y: 1876, spine: '#795548', fg: '#fff', h: 0.21, toc: ['Tom Plays, Fights, and Hides', 'The Glorious Whitewasher', 'Tragedy in the Graveyard', 'Lost in the Cave', 'Floods of Gold'], pre: '密西西比河边小镇上调皮男孩汤姆的冒险。', rev: '美国文学经典。', inf: '"刷篱笆"的故事成了家喻户晓的寓言。' },
      { t: 'The Wonderful Wizard of Oz', a: 'L. Frank Baum', y: 1900, spine: '#2e7d32', fg: '#ffeb3b', h: 0.21, toc: ['The Cyclone', 'The Yellow Brick Road', 'The Emerald City', 'The Wicked Witch', 'Home Again'], pre: '堪萨斯女孩多萝西被龙卷风带到奥兹国。', rev: '美国最早的本土童话之一。', inf: '1939 年的电影成为影史经典。' }
    ]
  };
  function books() { return BOOKS[key]; }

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

  /* ---------------- 5. 音乐:合成钢琴 + 简谱音序器 ---------------- */
  // 记谱:'E4/1.5 G4/.5' = 音名+八度 / 拍数;R = 休止;chords 每小节一个和弦(4 拍)
  const SONGS = [
    { id: 'newworld', n: '新世界交响曲 第二乐章《念故乡》主题', who: '德沃夏克(1893,纽约)', bpm: 54, chords: 'C C F C C G C C C C F C G G C C',
      mel: 'E4/1.5 G4/.5 G4/2 E4/1.5 D4/.5 C4/2 D4/1 E4/1 G4/1 E4/1 D4/4 E4/1.5 G4/.5 G4/2 E4/1.5 D4/.5 C4/2 D4/1 E4/1 D4/1 C4/1 C4/4 A4/1.5 C5/.5 C5/2 B4/1.5 G4/.5 G4/2 A4/1 C5/1 B4/1 G4/1 E4/4 E4/1.5 G4/.5 G4/2 E4/1.5 D4/.5 C4/2 D4/1 E4/1 D4/1 C4/1 C4/4' },
    { id: 'beach', n: '原创《海边奔跑》(电子合成器风格)', who: '本站原创', bpm: 68, pulse: true, chords: 'C C Am Am F F G G C C Am Am F G C C',
      mel: 'C5/1.5 D5/.5 E5/1 G5/1 E5/3 R/1 D5/1.5 C5/.5 D5/1 E5/1 C5/3 R/1 A4/1.5 C5/.5 D5/1 F5/1 E5/2 D5/2 G4/1 B4/1 D5/1 G5/1 G5/4 C5/1.5 D5/.5 E5/1 G5/1 A5/3 G5/1 E5/1.5 D5/.5 C5/1 A4/1 C5/4' },
    { id: 'ode', n: '欢乐颂', who: '贝多芬(1824)', bpm: 108, chords: 'C G C G C G C G G C G C C G C G',
      mel: 'E4/1 E4/1 F4/1 G4/1 G4/1 F4/1 E4/1 D4/1 C4/1 C4/1 D4/1 E4/1 E4/1.5 D4/.5 D4/2 E4/1 E4/1 F4/1 G4/1 G4/1 F4/1 E4/1 D4/1 C4/1 C4/1 D4/1 E4/1 D4/1.5 C4/.5 C4/2' },
    { id: 'elise', n: '致爱丽丝(开头)', who: '贝多芬(1810)', bpm: 76, chords: 'Am Am E Am Am E Am Am',
      mel: 'E5/.5 D#5/.5 E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 A4/1.5 C4/.5 E4/.5 A4/.5 B4/1.5 E4/.5 G#4/.5 B4/.5 C5/1.5 E4/.5 E5/.5 D#5/.5 E5/.5 D#5/.5 E5/.5 B4/.5 D5/.5 C5/.5 A4/1.5 C4/.5 E4/.5 A4/.5 B4/1.5 E4/.5 C5/.5 B4/.5 A4/3' },
    { id: 'sakura', loc: 'jp', n: 'さくら さくら', who: '日本传统民谣', bpm: 66, chords: 'Am Am Am Dm Am E Am Am',
      mel: 'A4/1 A4/1 B4/2 A4/1 A4/1 B4/2 A4/1 B4/1 C5/1 B4/1 A4/1 B4/.5 A4/.5 F4/2 E4/1 C4/1 E4/1 F4/1 E4/1 E4/.5 C4/.5 B3/2 A4/1 B4/1 C5/1 B4/1 A4/1 B4/.5 A4/.5 F4/2 E4/1 C4/1 E4/1 F4/1 E4/1 E4/.5 C4/.5 B3/2 A4/1 A4/1 B4/2 A4/1 A4/1 B4/2 E4/1 F4/1 B4/.5 A4/.5 F4/1 E4/4' },
    { id: 'furusato', loc: 'jp', n: 'ふるさと(故乡)', who: '冈野贞一 曲(1914)', bpm: 80, chords: 'C C F C C C G G C C F C F G C C',
      mel: 'C4/1 C4/1 C4/1 D4/1.5 E4/.5 D4/1 E4/1 E4/1 F4/1 G4/3 F4/1 F4/1 E4/1 E4/1.5 F4/.5 E4/1 C4/1 D4/1 D4/1 D4/3 C4/1 C4/1 C4/1 D4/1.5 E4/.5 D4/1 E4/1 E4/1 F4/1 G4/3 A4/1 G4/1 F4/1 E4/1.5 F4/.5 E4/1 D4/1 D4/1 C4/3' },
    { id: 'jasmine', loc: 'cn', n: '茉莉花', who: '中国民歌', bpm: 72, chords: 'C C C C G G C C',
      mel: 'E4/1 E4/.5 G4/.5 A4/.5 C5/.5 C5/.5 A4/.5 G4/1 G4/.5 A4/.5 G4/2 E4/1 E4/.5 G4/.5 A4/.5 C5/.5 C5/.5 A4/.5 G4/1 G4/.5 A4/.5 G4/2 G4/1 G4/1 G4/1 E4/.5 G4/.5 A4/1 A4/1 G4/2 E4/1 D4/.5 E4/.5 G4/1 E4/.5 D4/.5 C4/1 C4/.5 D4/.5 C4/2' },
    { id: 'twinkle', loc: 'nl', n: 'Altijd is Kortjakje ziek(荷兰童谣)', who: '荷兰传统童谣', bpm: 100, chords: 'C C F C G C G C C F C G C G C G',
      mel: 'C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2' },
    { id: 'green', loc: 'gb', n: 'Greensleeves(绿袖子)', who: '英格兰传统歌曲(16 世纪)', bpm: 96, chords: 'Am Am G G Am Am E E Am Am G G Am E Am Am',
      mel: 'A4/1 C5/2 D5/1 E5/1.5 F5/.5 E5/1 D5/2 B4/1 G4/1.5 A4/.5 B4/1 C5/2 A4/1 A4/1.5 G#4/.5 A4/1 B4/2 G#4/1 E4/2 A4/1 C5/2 D5/1 E5/1.5 F5/.5 E5/1 D5/2 B4/1 G4/1.5 A4/.5 B4/1 C5/1.5 B4/.5 A4/1 G#4/1.5 F#4/.5 G#4/1 A4/3' },
    { id: 'claire', loc: 'fr', n: 'Au clair de la lune(月光下)', who: '法国传统儿歌', bpm: 96, chords: 'C C C G C C G C',
      mel: 'C4/1 C4/1 C4/1 D4/1 E4/2 D4/2 C4/1 E4/1 D4/1 D4/1 C4/4 C4/1 C4/1 C4/1 D4/1 E4/2 D4/2 C4/1 E4/1 D4/1 D4/1 C4/4' },
    { id: 'susanna', loc: 'us', n: 'Oh! Susanna', who: '斯蒂芬·福斯特(1848)', bpm: 120, chords: 'C C C G C C G C',
      mel: 'C4/.5 D4/.5 E4/1 G4/1 G4/1.5 A4/.5 G4/1 E4/1 C4/1.5 D4/.5 E4/1 E4/1 D4/1 C4/1 D4/3 C4/.5 D4/.5 E4/1 G4/1 G4/1.5 A4/.5 G4/1 E4/1 C4/1.5 D4/.5 E4/1 E4/1 D4/1 D4/1 C4/3' }
  ];
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
  const CH = { C: [48, 52, 55], Am: [45, 48, 52], F: [41, 45, 48], G: [43, 47, 50], Dm: [50, 53, 57], E: [40, 44, 47] };
  const Tune = (function () {
    let ac = null, master = null, timer = null, cur = null, onNote = null, vol = 0.45;
    function ensure() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = vol; const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); }
    /** 钢琴音色:三角波 + 正弦泛音,快速起音、指数衰减 */
    function piano(t, m, dur, g) {
      const f = 440 * Math.pow(2, (m - 69) / 12);
      [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]].forEach(([k, type, a]) => {
        const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.value = f * k;
        e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g * a, t + 0.008); e.gain.exponentialRampToValueAtTime(g * a * 0.35, t + 0.25); e.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.4, dur * 1.6));
        o.connect(e); e.connect(master); o.start(t); o.stop(t + dur * 1.6 + 0.1);
      });
    }
    function synth(t, m, dur, g) { const f = 440 * Math.pow(2, (m - 69) / 12), o = ac.createOscillator(), o2 = ac.createOscillator(), e = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006; lp.type = 'lowpass'; lp.frequency.value = 1800; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + 0.15); e.gain.setValueAtTime(g, t + dur * 0.8); e.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6); o.connect(lp); o2.connect(lp); lp.connect(e); e.connect(master); o.start(t); o2.start(t); o.stop(t + dur + 0.7); o2.stop(t + dur + 0.7); }
    function parse(s) { return s.mel.trim().split(/\s+/).map(tok => { const [n, d] = tok.split('/'); return { m: n === 'R' ? null : midi(n), d: +d }; }); }
    /** 播放:loop = 是否循环;onNote(midi, 秒, 是否左手) 给机器人按键用 */
    function play(id, cb, loop) {
      stop(); ensure(); const s = SONGS.find(x => x.id === id); if (!s) return; onNote = cb || null;
      const notes = parse(s), beat = 60 / s.bpm, chords = s.chords.split(' ');
      let i = 0, t = ac.currentTime + 0.15, beatPos = 0, bar = -1; cur = { id, s, start: t };
      timer = setInterval(() => {
        while (t < ac.currentTime + 0.3) {
          if (i >= notes.length) { if (!loop) { const left = (t - ac.currentTime) * 1000; setTimeout(() => { if (cur && cur.id === id) { stop(); Tune.onEnd && Tune.onEnd(id); } }, left + 800); clearInterval(timer); timer = null; return; } i = 0; beatPos = 0; bar = -1; }
          const n = notes[i], b = Math.floor(beatPos / 4);
          if (b !== bar) { bar = b; const ch = CH[chords[b % chords.length]] || CH.C, when = t;
            if (s.pulse) for (let k = 0; k < 8; k++) synth(when + k * beat / 2, ch[0] - 12, beat * 0.4, 0.05);
            ch.forEach(m => (s.pulse ? synth : piano)(when, m, beat * 3.6, s.pulse ? 0.05 : 0.07));
            if (onNote) { const dl = (when - ac.currentTime) * 1000; setTimeout(() => onNote && onNote(ch[0], beat * 2, true), Math.max(0, dl)); } }
          if (n.m != null) { (s.pulse ? (tt, m, d, g) => { synth(tt, m, d, g * 0.9); piano(tt, m + 12, d, g * 0.5); } : piano)(t, n.m, n.d * beat, 0.2);
            if (onNote) { const dl = (t - ac.currentTime) * 1000, m = n.m, d = n.d * beat; setTimeout(() => onNote && onNote(m, d, false), Math.max(0, dl)); } }
          t += n.d * beat; beatPos += n.d; i++;
        }
      }, 40);
    }
    function stop() { if (timer) clearInterval(timer); timer = null; cur = null; onNote = null; }
    function chirp(k) { try { ensure(); const t = ac.currentTime; for (let i = 0; i < (k || 2); i++) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2600, t + i * 0.12); o.frequency.exponentialRampToValueAtTime(3800, t + i * 0.12 + 0.05); o.frequency.exponentialRampToValueAtTime(2900, t + i * 0.12 + 0.1); e.gain.setValueAtTime(0.0001, t + i * 0.12); e.gain.exponentialRampToValueAtTime(0.08, t + i * 0.12 + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.11); o.connect(e); e.connect(master); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.12); } } catch (e) {} }
    function beep(f) { try { ensure(); const t = ac.currentTime, o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f || 880; e.gain.setValueAtTime(0.06, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(e); e.connect(master); o.start(t); o.stop(t + 0.16); } catch (e) {} }
    function note(m, d) { try { ensure(); piano(ac.currentTime + 0.005, m, d || 0.6, 0.22); } catch (e) {} }
    return { play, stop, chirp, beep, note, cur: () => cur, LIST: () => SONGS.filter(s => !s.loc || s.loc === key), setVol: v => { vol = v; if (master) master.gain.value = v; }, onEnd: null };
  })();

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

  return { setCity, loc: () => ({ key, cityId, ...LOC[key] }), books, painting, paintingTex, scrollTex, localTime, greet, ack, phrase, speak, Tune, TV, films, SONGS: () => SONGS, midi };
})();
