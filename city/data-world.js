/**
 * city/data-world.js — 新增城市(大同、大连、阿姆斯特丹、伦敦、剑桥、巴黎、纽约)+ 所有景点的建造年代
 * 依赖:data.js(先加载,提供 CITIES)
 * 年代字段 y(时间轴用):
 *   [开工, 完工]            之前看不到,开工到完工之间显示"建造中"
 *   [开工, 完工, 消失]      消失以后看不到(被拆、烧毁、倒塌)
 *   [[开工, 完工, 消失], [重建开工, 重建完工]]   多个时期
 *   年份可以带小数:2001.69 ≈ 2001 年 9 月 11 日;负数 = 公元前
 * 城市字段 founded:建城年代(在这之前时间轴上看不到城市)。
 * bridges 里写 at:[纬,经] 而不写 pts 时,引擎会自动让桥垂直于最近的河流,长度 len 米。
 */
(function () {
  const arc = (c, r, a0, a1, n) => { const k = Math.cos(c[0] * Math.PI / 180), o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([c[0] + Math.sin(a) * r / 110574, c[1] + Math.cos(a) * r / (111320 * k)]); } return o; };

  /* ---------- 已有城市:建城年代与景点年代 ---------- */
  const FOUNDED = { tokyo: 1457, kyoto: 794, chengdu: -311, hangzhou: 589 };
  const Y = {
    tokyost: [1908, 1914], palace: [1457, 1457], ginza: [1612, 1612], tsukiji: [1935, 1935], tokyotower: [1957, 1958], odaiba: [1853, 1854],
    akiba: [1890, 1890], ueno: [1873, 1873], sensoji: [628, 645], skytree: [2008.5, 2012.1], shibuya: [1973, 1973], meiji: [1915, 1920], tocho: [1988, 1990.9],
    kyotost: [1993, 1997.6], kiyomizu: [778, 798], fushimi: [711, 711], gion: [656, 656], nishiki: [1615, 1615], nijo: [1601, 1603], gosho: [794, 794],
    kinkaku: [[1397, 1398, 1950.5], [1952, 1955.8]], ginkaku: [1482, 1490], bamboo: [1000, 1000], togetsu: [836, 836],
    tianfu: [1968, 1968], kuanzhai: [1718, 1718], renmin: [1911, 1911], wuhou: [223, 223], jinli: [2004, 2004], dufu: [759, 760], qingyang: [700, 700],
    wenshu: [605, 618], taikooli: [1924, 1924], jiuyan: [[1590, 1592, 1992], [1993, 1994]], panda: [1987, 1987],
    duanqiao: [800, 800], sudi: [1089, 1090], santan: [1621, 1621], leifeng: [[975, 977, 1924.7], [1999, 2002.8]], yuewang: [1221, 1221],
    lingyin: [326, 328], liuhe: [[970, 970, 1121], [1156, 1165]], hefang: [1150, 1150], qianjiang: [2005, 2010]
  };
  CITIES.forEach(c => { if (FOUNDED[c.id] != null) c.founded = FOUNDED[c.id]; c.landmarks.forEach(l => { if (Y[l.id] && !l.y) l.y = Y[l.id]; }); });

  /* ---------- 新城市 ---------- */
  CITIES.push(
  {
    id: 'datong', n: ['大同', '大同', 'Datong'], flag: '🇨🇳', ll0: [40.095, 113.22], style: 'datong', founded: -200, country: 'cn',
    desc: '北魏古都平城:古城墙 → 华严寺 → 九龙壁 → 鼓楼 → 云冈石窟(城西约 16 公里)',
    water: [{ t: 'river', w: 120, n: ['御河', '御河', 'Yu River'], pts: [[40.150, 113.318], [40.120, 113.322], [40.095, 113.326], [40.070, 113.330], [40.040, 113.338]] },
            { t: 'river', w: 160, n: ['十里河', '十里河', 'Shili River'], pts: [[40.125, 113.10], [40.118, 113.14], [40.110, 113.18], [40.098, 113.22], [40.085, 113.26]] }],
    hubs: [[40.090, 113.300, 0.6], [40.075, 113.345, 0.8], [40.110, 113.296, 0.5]],
    landmarks: [
      { id: 'dtwall', n: ['大同古城墙', '大同古城壁', 'Datong City Wall'], ll: [40.0890, 113.2995], t: 'citywall', r: 160, o: { w: 1800, d: 1800 }, y: [1372, 1372],
        i: ['明朝洪武五年(1372 年)大将军徐达在旧城基础上修建,周长约 7 公里,是北方防御蒙古的重要城池。2008 年起按原样修复。', '明の1372年に築かれた周囲約7kmの城壁。北方の守りの要でした。', 'Built in 1372 under the Ming, about 7 km around, guarding the northern frontier; restored since 2008.'],
        q: { q: '大同古城墙是哪个朝代修建的?', c: ['明朝', '唐朝', '秦朝', '清朝'], a: 0, e: '1372 年明朝大将徐达修建,和南京、西安城墙一样都是明代城墙。' } },
      { id: 'huayan', n: ['华严寺', '華厳寺', 'Huayan Temple'], ll: [40.0877, 113.2902], t: 'temple', r: 120, o: { big: true }, y: [1062, 1062],
        i: ['辽代(1062 年)建的皇家寺庙。大雄宝殿是中国现存最大的辽金木结构佛殿之一,薄伽教藏殿里有辽代彩塑。', '遼代1062年の寺。大雄宝殿は中国に残る最大級の木造仏殿です。', 'A Liao-dynasty temple (1062) whose main hall is one of the largest surviving wooden Buddhist halls in China.'],
        q: { q: '华严寺最早建于哪个朝代?', c: ['辽', '宋', '明', '汉'], a: 0, e: '辽代以大同为"西京",建了这座皇家寺院。' } },
      { id: 'shanhua', n: ['善化寺', '善化寺', 'Shanhua Temple'], ll: [40.0838, 113.2983], t: 'temple', r: 100, o: { red: false }, y: [713, 741],
        i: ['唐代开元年间始建,俗称"南寺",保存着辽金时期的大殿和二十四诸天彩塑。', '唐代創建の「南寺」。遼・金時代の建物と彩色像が残ります。', 'Founded in the Tang dynasty and known as the "South Temple", it keeps Liao–Jin halls and painted statues.'],
        q: { q: '善化寺俗称什么?', c: ['南寺', '北寺', '白马寺', '少林寺'], a: 0, e: '它在古城南门内,所以叫南寺。' } },
      { id: 'jiulong', n: ['九龙壁', '九龍壁', 'Nine-Dragon Screen'], ll: [40.0937, 113.3031], t: 'dragonwall', r: 70, y: [1392, 1392],
        i: ['明太祖朱元璋第十三子代王府门前的琉璃照壁,长 45.5 米,是中国现存最大、最古老的琉璃九龙壁,比北京故宫的还大。', '明代の王府の前にある長さ45.5mの瑠璃の壁。中国最大・最古の九龍壁です。', 'A 45.5 m glazed-tile screen from 1392, the largest and oldest nine-dragon screen in China.'],
        q: { q: '中国最大、最古老的九龙壁在哪里?', c: ['大同', '北京故宫', '北海公园', '西安'], a: 0, e: '大同九龙壁长 45.5 米,北京还有两座,但都比它小、比它晚。' } },
      { id: 'dtgulou', n: ['大同鼓楼', '大同鼓楼', 'Datong Drum Tower'], ll: [40.0908, 113.2998], t: 'gatetower', r: 60, y: [1450, 1450],
        i: ['明代建的三层木楼,古时击鼓报时。从城墙到鼓楼,古城的四条大街呈十字形交叉。', '明代の三層の楼閣で、太鼓で時刻を知らせました。', 'A three-storey Ming tower where drums once told the hours, at the cross of the old city\'s main streets.'],
        q: { q: '古代城市的鼓楼主要用来做什么?', c: ['击鼓报时', '存放粮食', '关押犯人', '看戏'], a: 0, e: '"晨钟暮鼓":早上敲钟、晚上击鼓,告诉大家时间。' } },
      { id: 'dtstation', n: ['大同站', '大同駅', 'Datong Station'], ll: [40.1100, 113.2964], t: 'station', r: 120, o: { modern: true }, y: [1914, 1914],
        i: ['京包铁路上的重要车站。大同是"中国煤都",一列列运煤火车从这里开往全国。', '「石炭の都」大同の駅。石炭列車がここから全国へ向かいます。', 'A key station on the Beijing–Baotou line; as "China\'s coal capital", Datong sends coal trains nationwide.'],
        q: { q: '大同被称为中国的什么"都"?', c: ['煤都', '瓷都', '钢都', '茶都'], a: 0, e: '大同煤田储量巨大,所以叫煤都。瓷都是景德镇。' } },
      { id: 'yungang', n: ['云冈石窟', '雲崗石窟', 'Yungang Grottoes'], ll: [40.1100, 113.1260], t: 'grotto', r: 260, y: [460, 494],
        i: ['北魏时期(460 年起)在武周山南麓开凿,现存主要洞窟 45 个、造像 5 万多尊,最大的佛像高 17 米。2001 年列入世界文化遗产。', '北魏時代に彫られた石窟。5万体以上の像があり、世界遺産です。', 'Carved from 460 AD under the Northern Wei: 45 main caves and over 51,000 statues; a World Heritage Site since 2001.'],
        q: { q: '云冈石窟是哪个朝代开凿的?', c: ['北魏', '唐朝', '元朝', '汉朝'], a: 0, e: '北魏以平城(今大同)为都城,460 年开始开凿。中国三大石窟:云冈、龙门、莫高窟。' } }
    ]
  },
  {
    id: 'dalian', n: ['大连', '大連', 'Dalian'], flag: '🇨🇳', ll0: [38.905, 121.63], style: 'dalian', founded: 1899, country: 'cn',
    desc: '海滨城市:大连站 → 中山广场 → 俄罗斯风情街 → 劳动公园 → 星海广场 → 老虎滩',
    water: [{ t: 'lake', n: ['黄海', '黄海', 'Yellow Sea'], poly: [[38.873, 121.540], [38.869, 121.574], [38.877, 121.590], [38.885, 121.597], [38.880, 121.608], [38.872, 121.622], [38.867, 121.650], [38.864, 121.672], [38.872, 121.690], [38.885, 121.706], [38.903, 121.700], [38.916, 121.674], [38.924, 121.660], [38.930, 121.652], [38.945, 121.652], [38.960, 121.740], [38.815, 121.740], [38.815, 121.540]] }],
    bridges: [{ n: ['星海湾跨海大桥', '星海湾跨海大橋', 'Xinghai Bay Bridge'], w: 26, pts: [[38.8808, 121.5995], [38.8745, 121.6080], [38.8722, 121.6230], [38.8705, 121.6300]], suspension: true }],
    hubs: [[38.918, 121.635, 1.0], [38.910, 121.610, 0.6], [38.880, 121.590, 0.5]],
    landmarks: [
      { id: 'dlstation', n: ['大连站', '大連駅', 'Dalian Station'], ll: [38.9212, 121.6253], t: 'station', r: 120, o: { color: 0xd8d0c0 }, y: [1935, 1937],
        i: ['1937 年建成,仿照东京上野站设计,旅客从两边的坡道直接上二楼进站。', '1937年完成。東京の上野駅をモデルにした駅舎です。', 'Completed in 1937 and modelled on Tokyo\'s Ueno Station, with ramps leading straight to the upper floor.'],
        q: { q: '大连站的设计参考了哪座车站?', c: ['东京上野站', '北京站', '伦敦国王十字站', '纽约中央车站'], a: 0, e: '两座车站外形很像,都有让车开上二楼的坡道。' } },
      { id: 'zhongshan', n: ['中山广场', '中山広場', 'Zhongshan Square'], ll: [38.9205, 121.6390], t: 'roundsq', r: 140, y: [1899, 1899],
        i: ['直径 213 米的圆形广场,十条大路从这里放射出去,周围有十座 20 世纪初的欧式老建筑,被称为"万国建筑博览会"。', '10本の道路が放射状に伸びる円形広場。周りに欧風の古い建物が並びます。', 'A 213 m round plaza with ten radiating roads, ringed by early-1900s European-style buildings.'],
        q: { q: '中山广场有几条放射出去的道路?', c: ['10 条', '4 条', '6 条', '20 条'], a: 0, e: '像车轮一样有 10 条道路,这是 1899 年建城时规划的。' } },
      { id: 'russian', n: ['俄罗斯风情街', 'ロシア風情街', 'Russian Style Street'], ll: [38.9285, 121.6355], t: 'oldstreet', r: 110, o: { style: 'russian' }, y: [1899, 1902],
        i: ['1899 年沙俄租借时期建的街区,有 38 栋俄式老建筑,尖顶和绿屋顶很有特色。', '帝政ロシア時代の古い建物が並ぶ通りです。', 'A street of 38 Russian-style buildings from the 1899 lease period, with spires and green roofs.'],
        q: { q: '大连的俄罗斯风情街建于什么时期?', c: ['19 世纪末', '唐朝', '明朝', '21 世纪'], a: 0, e: '1899 年俄国租借旅大地区时开始建造。' } },
      { id: 'laodong', n: ['劳动公园', '労働公園', 'Labor Park'], ll: [38.9137, 121.6290], t: 'park', r: 200, o: { ball: true }, y: [1898, 1898],
        i: ['市中心的大公园,园里有一个巨大的足球雕塑——大连是"足球城",培养过很多国家队队员。', '市中心の公園。大連は「サッカーの街」で、巨大なボールの像があります。', 'A central park with a giant football sculpture — Dalian is China\'s "Football City".'],
        q: { q: '大连被称为什么城?', c: ['足球城', '篮球城', '乒乓球城', '围棋城'], a: 0, e: '大连万达队曾多次获得全国冠军,所以叫足球城。' } },
      { id: 'xinghai', n: ['星海广场', '星海広場', 'Xinghai Square'], ll: [38.8813, 121.5870], t: 'square', r: 220, o: { big: true }, y: [1993, 1997],
        i: ['面积 176 万平方米,曾是亚洲最大的城市广场。中间的华表高 19.97 米,纪念 1997 年香港回归。', '面積176万㎡、かつてアジア最大の広場でした。', 'Once Asia\'s largest city square (1.76 km²); its 19.97 m column marks Hong Kong\'s 1997 return.'],
        q: { q: '星海广场华表高 19.97 米,纪念的是哪一年的事件?', c: ['1997 年香港回归', '1949 年建国', '2008 年奥运会', '1999 年澳门回归'], a: 0, e: '高度数字就是年份 1997。' } },
      { id: 'laohutan', n: ['老虎滩', '老虎灘', 'Tiger Beach'], ll: [38.8690, 121.6755], t: 'beach', r: 150, o: { tigers: true }, y: [1990, 1990],
        i: ['海边的海洋公园,有极地馆和珊瑚馆,广场上有一组巨大的群虎石雕。', '海辺の海洋公園。巨大なトラの石像があります。', 'A seaside ocean park with polar and coral halls and a giant sculpture of tigers.'],
        q: { q: '老虎滩海洋公园在哪个海边?', c: ['黄海', '南海', '东海', '日本海'], a: 0, e: '大连在辽东半岛南端,东边是黄海,西边是渤海。' } },
      { id: 'dlport', n: ['大连港', '大連港', 'Port of Dalian'], ll: [38.9255, 121.6500], t: 'port', r: 140, y: [1899, 1903],
        i: ['东北最大的港口,终年不冻,轮船从这里开往烟台、日本和世界各地。', '東北最大の不凍港です。', 'The largest ice-free port in Northeast China, with ships to Yantai, Japan and the world.'],
        q: { q: '大连港最大的特点是什么?', c: ['冬天不结冰', '只能停小船', '在长江边', '没有海水'], a: 0, e: '不冻港一年四季都能通航,对北方很重要。' } }
    ]
  },
  {
    id: 'amsterdam', n: ['阿姆斯特丹', 'アムステルダム', 'Amsterdam'], flag: '🇳🇱', ll0: [52.368, 4.895], style: 'amsterdam', founded: 1275, country: 'nl',
    desc: '运河之城:中央车站 → 水坝广场 → 安妮之家 → 国立博物馆 → 梵高博物馆 → 风车',
    water: [
      { t: 'river', w: 420, n: ['IJ 湾', 'アイ湾', 'IJ'], pts: [[52.3830, 4.850], [52.3832, 4.880], [52.3825, 4.900], [52.3800, 4.920], [52.3780, 4.945], [52.3760, 4.970]] },
      { t: 'river', w: 70, n: ['阿姆斯特尔河', 'アムステル川', 'Amstel'], pts: [[52.3400, 4.9090], [52.3500, 4.9060], [52.3600, 4.9040], [52.3650, 4.9010], [52.3680, 4.8975]] },
      { t: 'river', w: 30, n: ['王子运河', 'プリンセン運河', 'Prinsengracht'], pts: arc([52.3790, 4.9010], 1280, 185, 330, 16) },
      { t: 'river', w: 28, n: ['绅士运河', 'ヘーレン運河', 'Herengracht'], pts: arc([52.3790, 4.9010], 940, 185, 335, 16) },
      { t: 'river', w: 24, n: ['辛格运河', 'シンゲル運河', 'Singel'], pts: arc([52.3790, 4.9010], 700, 190, 330, 14) }
    ],
    hubs: [[52.373, 4.893, 0.4], [52.345, 4.890, 0.6], [52.390, 4.91, 0.3]],
    landmarks: [
      { id: 'centraal', n: ['阿姆斯特丹中央车站', 'アムステルダム中央駅', 'Amsterdam Centraal'], ll: [52.3791, 4.9003], t: 'station', r: 140, o: { color: 0x8b3a2a }, y: [1881, 1889],
        i: ['1889 年建成,设计者和国立博物馆是同一位建筑师(克伊珀斯)。车站建在 IJ 湾里三个人工岛上,下面有 8 千多根木桩。', '1889年完成。国立美術館と同じ建築家の設計で、人工島の上に建っています。', 'Opened in 1889 by the same architect as the Rijksmuseum (Cuypers); it stands on three artificial islands on 8,600 wooden piles.'],
        q: { q: '阿姆斯特丹中央车站建在什么上面?', c: ['人工岛和木桩', '岩石山上', '旧城墙上', '沙漠里'], a: 0, e: '阿姆斯特丹地下是软泥,很多老房子都打了木桩。' } },
      { id: 'dam', n: ['水坝广场·王宫', 'ダム広場・王宮', 'Dam Square & Royal Palace'], ll: [52.3731, 4.8913], t: 'palaceeu', r: 110, o: { dome: true }, y: [1648, 1665],
        i: ['城市名字就来自 13 世纪在阿姆斯特尔河上修的这座"水坝"。广场上的王宫原来是市政厅,建在 13659 根木桩上。', '町の名前は13世紀にアムステル川に築いた「ダム」から。王宮は元は市庁舎でした。', 'The city is named after the 13th-century dam on the Amstel here; the Royal Palace was built as the town hall on 13,659 piles.'],
        q: { q: '"阿姆斯特丹"这个名字是什么意思?', c: ['阿姆斯特尔河上的水坝', '风车之城', '郁金香花园', '大海港'], a: 0, e: 'Amstel + dam = 阿姆斯特尔河上的水坝。' } },
      { id: 'annefrank', n: ['安妮之家', 'アンネ・フランクの家', 'Anne Frank House'], ll: [52.3752, 4.8840], t: 'canalrow', r: 70, o: { church: true }, y: [1635, 1635],
        i: ['二战时犹太少女安妮·弗兰克一家在这栋运河房子的"密室"里躲藏了两年,她写下的日记后来被翻译成 70 多种语言。旁边是西教堂。', 'アンネ一家が戦争中に隠れていた家。アンネの日記は70以上の言語に翻訳されました。', 'Anne Frank hid here for two years during WWII; her diary has been translated into over 70 languages. Next door is the Westerkerk.'],
        q: { q: '安妮在密室里写下了什么著名的书?', c: ['日记', '小说', '诗集', '地图'], a: 0, e:'《安妮日记》记录了战争中躲藏的生活。' } },
      { id: 'oudekerk', n: ['老教堂', '旧教会', 'Oude Kerk'], ll: [52.3742, 4.8980], t: 'gothic', r: 70, o: { tower: 1, brick: false, len: 70 }, y: [1213, 1306],
        i: ['阿姆斯特丹最古老的建筑,始建于 1213 年左右。伦勃朗的妻子萨斯基亚就葬在这里。', 'アムステルダム最古の建物で、1213年ごろ創建です。', 'Amsterdam\'s oldest building, begun around 1213; Rembrandt\'s wife Saskia is buried here.'],
        q: { q: '阿姆斯特丹最古老的建筑是哪一座?', c: ['老教堂', '中央车站', '国立博物馆', '王宫'], a: 0, e: '老教堂约 1213 年开始建造,比王宫早四百多年。' } },
      { id: 'rembrandt', n: ['伦勃朗故居', 'レンブラントの家', 'Rembrandt House'], ll: [52.3694, 4.9012], t: 'canalrow', r: 60, y: [1606, 1606],
        i: ['画家伦勃朗在这里住了将近 20 年(1639–1658),画出了《夜巡》。现在是博物馆,能看到他的画室和蚀刻版画。', 'レンブラントが約20年住み、『夜警』を描いた家です。', 'Rembrandt lived and worked here from 1639 to 1658, painting The Night Watch; it is now a museum.'],
        q: { q: '伦勃朗最有名的画是哪一幅?', c: ['《夜巡》', '《蒙娜丽莎》', '《星夜》', '《向日葵》'], a: 0, e: '《夜巡》现在挂在国立博物馆;《星夜》《向日葵》是梵高画的。' } },
      { id: 'munt', n: ['铸币塔', 'ムント塔', 'Munttoren'], ll: [52.3672, 4.8935], t: 'clocktower', r: 50, o: { small: true }, y: [1480, 1620],
        i: ['原来是中世纪城门的一部分,1672 年荷兰被入侵时曾在这里铸造钱币,所以叫铸币塔。塔上的钟每 15 分钟奏一次乐。', '中世の城門の一部で、戦争中に硬貨を造ったので「ムント(造幣)塔」と呼ばれます。', 'Part of a medieval gate; coins were minted here in 1672, hence the name. Its carillon plays every 15 minutes.'],
        q: { q: '铸币塔为什么叫这个名字?', c: ['曾在这里铸造钱币', '塔是用硬币砌的', '塔里有银行', '塔顶像硬币'], a: 0, e: '1672 年"灾难之年",这里临时铸过钱。' } },
      { id: 'magere', n: ['瘦桥', 'マヘレ橋', 'Magere Brug'], ll: [52.3634, 4.9022], t: 'bridge', r: 60, o: { len: 75, flat: true, lift: true, along: [52.3634, 4.8990] }, y: [1691, 1691],
        i: ['阿姆斯特尔河上的白色木制吊桥,船经过时桥面会升起来。晚上桥上亮起 1200 多盏灯。', 'アムステル川にかかる白い跳ね橋。夜は1200個の電球が灯ります。', 'A white wooden drawbridge over the Amstel that lifts for boats and glows with 1,200 lights at night.'],
        q: { q: '瘦桥的桥面为什么能升起来?', c: ['让船通过', '防止洪水', '晒太阳', '让火车通过'], a: 0, e: '阿姆斯特丹到处是运河,很多桥都能开合让船通过。' } },
      { id: 'rijks', n: ['荷兰国立博物馆', 'アムステルダム国立美術館', 'Rijksmuseum'], ll: [52.3600, 4.8852], t: 'museum', r: 130, o: { brick: true, towers: true }, y: [1876, 1885],
        i: ['荷兰最大的博物馆,收藏伦勃朗《夜巡》和维米尔《倒牛奶的女仆》。大楼中间有一条自行车可以穿过的通道。', 'レンブラントの『夜警』やフェルメールの『牛乳を注ぐ女』があります。建物の中を自転車道が通っています。', 'Home to The Night Watch and Vermeer\'s The Milkmaid; a cycle path runs right through the building.'],
        q: { q: '《倒牛奶的女仆》是哪位画家的作品?', c: ['维米尔', '梵高', '毕加索', '达·芬奇'], a: 0, e: '约翰内斯·维米尔,1658 年左右画的,画中的光线非常有名。' } },
      { id: 'vangogh', n: ['梵高博物馆', 'ゴッホ美術館', 'Van Gogh Museum'], ll: [52.3584, 4.8811], t: 'modernmuseum', r: 80, y: [1969, 1973],
        i: ['收藏梵高 200 多幅油画、500 多幅素描和 700 多封信,是世界上梵高作品最多的地方,包括《向日葵》。', 'ゴッホの作品が世界で一番多い美術館で、『ひまわり』もあります。', 'Holds the world\'s largest Van Gogh collection — over 200 paintings including Sunflowers.'],
        q: { q: '梵高是哪个国家的画家?', c: ['荷兰', '法国', '西班牙', '意大利'], a: 0, e: '梵高出生在荷兰,后来在法国画了很多名作。' } },
      { id: 'vondel', n: ['冯德尔公园', 'フォンデル公園', 'Vondelpark'], ll: [52.3580, 4.8686], t: 'park', r: 260, o: {}, y: [1865, 1865],
        i: ['1865 年开放的城市公园,以诗人冯德尔命名,每年有约 1000 万人来这里散步、骑车、野餐。', '詩人フォンデルにちなむ公園で、年間約1000万人が訪れます。', 'Opened in 1865 and named after the poet Vondel; about 10 million visitors a year.'],
        q: { q: '荷兰人最常用的交通工具是什么?', c: ['自行车', '骆驼', '缆车', '马车'], a: 0, e: '荷兰自行车比人还多,公园和街道都有专用车道。' } },
      { id: 'gooyer', n: ['德古耶风车', 'デ・ホーイヤー風車', 'De Gooyer Windmill'], ll: [52.3667, 4.9264], t: 'windmill', r: 60, y: [1725, 1725],
        i: ['阿姆斯特丹市内最高的木制风车,高 26.6 米,1814 年搬到现在的位置,过去用来磨面粉。', '市内で一番高い木造風車(26.6m)。昔は小麦粉をひいていました。', 'The tallest wooden windmill in the city (26.6 m), moved here in 1814 to grind grain.'],
        q: { q: '荷兰的风车过去最主要的用途是?', c: ['排水和磨面粉', '发电上网', '晒衣服', '报时'], a: 0, e: '荷兰很多土地低于海平面,风车把水抽出去,也用来磨面粉、锯木头。' } },
      { id: 'nemo', n: ['NEMO 科学中心', 'NEMO科学博物館', 'NEMO Science Museum'], ll: [52.3741, 4.9123], t: 'nemo', r: 70, y: [1995, 1997],
        i: ['像一艘绿色大船一样翘起的科学馆,由设计蓬皮杜中心的伦佐·皮亚诺设计。屋顶是可以坐着看风景的大台阶。', '緑の船のような科学館。屋上は大きな階段の広場です。', 'A green ship-shaped science centre by Renzo Piano; its sloping roof is a big public staircase.'],
        q: { q: 'NEMO 科学中心的外形像什么?', c: ['一艘船', '一朵花', '一个鸡蛋', '一架飞机'], a: 0, e: '它建在海底隧道入口上方,像一艘船的船头。' } }
    ]
  },
  {
    id: 'london', n: ['伦敦', 'ロンドン', 'London'], flag: '🇬🇧', ll0: [51.507, -0.11], style: 'london', founded: 47, country: 'gb',
    desc: '泰晤士河两岸:大本钟 → 伦敦眼 → 白金汉宫 → 大英博物馆 → 圣保罗大教堂 → 伦敦塔桥',
    water: [{ t: 'river', w: 300, n: ['泰晤士河', 'テムズ川', 'River Thames'], pts: [[51.4840, -0.1700], [51.4847, -0.1500], [51.4880, -0.1272], [51.4945, -0.1228], [51.5008, -0.1222], [51.5065, -0.1203], [51.5085, -0.1166], [51.5098, -0.1044], [51.5085, -0.0945], [51.5079, -0.0877], [51.5055, -0.0760], [51.5030, -0.0650], [51.5060, -0.0500]] }],
    bridges: [
      { n: ['沃克斯豪尔桥', 'ヴォクスホール橋', 'Vauxhall Bridge'], at: [51.4880, -0.1272], len: 340, w: 18 },
      { n: ['威斯敏斯特桥', 'ウェストミンスター橋', 'Westminster Bridge'], at: [51.5008, -0.1222], len: 340, w: 22 },
      { n: ['滑铁卢桥', 'ウォータールー橋', 'Waterloo Bridge'], at: [51.5085, -0.1166], len: 340, w: 20 },
      { n: ['黑衣修士桥', 'ブラックフライアーズ橋', 'Blackfriars Bridge'], at: [51.5098, -0.1044], len: 340, w: 20 },
      { n: ['伦敦桥', 'ロンドン橋', 'London Bridge'], at: [51.5079, -0.0877], len: 340, w: 22 }
    ],
    hubs: [[51.5145, -0.0880, 1.0], [51.5045, -0.0865, 0.8], [51.5050, -0.0200, 0.7], [51.515, -0.14, 0.4]],
    landmarks: [
      { id: 'bigben', n: ['大本钟·国会大厦', 'ビッグ・ベン・国会議事堂', 'Big Ben & Parliament'], ll: [51.5007, -0.1246], t: 'clocktower', r: 110, o: { parliament: true }, y: [1843, 1859],
        i: ['1834 年旧议会大厦被大火烧毁后重建。钟楼高 96 米,"大本钟"本来是塔里那口 13.7 吨大钟的名字,2012 年钟楼改名伊丽莎白塔。', '1834年の火事の後に再建。「ビッグ・ベン」は本来、塔の中の大きな鐘の名前です。', 'Rebuilt after the 1834 fire; "Big Ben" is really the 13.7-tonne bell inside the 96 m tower, renamed the Elizabeth Tower in 2012.'],
        q: { q: '"大本钟"原本指的是什么?', c: ['塔里的大钟', '整座议会大厦', '泰晤士河', '一位国王'], a: 0, e: '大本钟是大钟的名字,钟楼 2012 年改名为伊丽莎白塔。' } },
      { id: 'abbey', n: ['威斯敏斯特教堂', 'ウェストミンスター寺院', 'Westminster Abbey'], ll: [51.4993, -0.1273], t: 'gothic', r: 90, o: { tower: 2, len: 160 }, y: [1245, 1269],
        i: ['英国国王加冕和王室婚礼的地方。牛顿、达尔文、霍金都安葬在这里。', '英国王の戴冠式の場所。ニュートンやダーウィンが眠っています。', 'Where British monarchs are crowned; Newton, Darwin and Hawking are buried here.'],
        q: { q: '下列哪位科学家安葬在威斯敏斯特教堂?', c: ['牛顿', '爱因斯坦', '居里夫人', '伽利略'], a: 0, e: '牛顿 1727 年安葬在这里,达尔文和霍金也在他附近。' } },
      { id: 'eye', n: ['伦敦眼', 'ロンドン・アイ', 'London Eye'], ll: [51.5033, -0.1196], t: 'wheel', r: 80, o: { d: 120 }, y: [1998, 2000],
        i: ['为迎接 2000 年而建的巨型摩天轮,高 135 米,有 32 个封闭座舱,转一圈约 30 分钟。', '2000年を記念した高さ135mの観覧車で、1周約30分です。', 'A 135 m observation wheel built for the millennium, with 32 capsules; one turn takes about 30 minutes.'],
        q: { q: '伦敦眼转一圈大约要多久?', c: ['30 分钟', '3 分钟', '3 小时', '1 天'], a: 0, e: '转得很慢,乘客不用停下来就能上下座舱。' } },
      { id: 'buckingham', n: ['白金汉宫', 'バッキンガム宮殿', 'Buckingham Palace'], ll: [51.5014, -0.1419], t: 'palaceeu', r: 160, o: { long: true }, y: [1703, 1705],
        i: ['英国君主在伦敦的官邸,有 775 个房间。国王在宫里时,楼顶升起王室旗帜;门前的卫兵交接仪式非常有名。', '英国君主の公邸で、775の部屋があります。衛兵交代式が有名です。', 'The monarch\'s London residence with 775 rooms, famous for the Changing of the Guard.'],
        q: { q: '白金汉宫门前最有名的仪式是什么?', c: ['卫兵交接', '舞龙舞狮', '升热气球', '赛马'], a: 0, e: '戴着高高熊皮帽的卫兵换岗,吸引很多游客。' } },
      { id: 'trafalgar', n: ['特拉法加广场', 'トラファルガー広場', 'Trafalgar Square'], ll: [51.5080, -0.1281], t: 'column', r: 80, o: { lions: true, h: 52 }, y: [1840, 1843],
        i: ['纪念 1805 年特拉法加海战的广场,中间是 52 米高的纳尔逊纪念柱,四周有四只铜狮子,北边是国家美术馆。', '1805年の海戦を記念する広場。ネルソン記念柱と4頭のライオン像があります。', 'Commemorates the 1805 naval battle, with Nelson\'s 52 m column, four bronze lions and the National Gallery.'],
        q: { q: '纳尔逊纪念柱底下守护着几只铜狮子?', c: ['4 只', '2 只', '8 只', '1 只'], a: 0, e: '四只狮子是 1867 年加上去的,用熔化的大炮铜铸成。' } },
      { id: 'britishmuseum', n: ['大英博物馆', '大英博物館', 'British Museum'], ll: [51.5194, -0.1270], t: 'museum', r: 120, o: { cols: 8 }, y: [1823, 1852],
        i: ['1753 年创立的世界第一座国家博物馆,收藏 800 万件文物:罗塞塔石碑、埃及木乃伊,还有中国、日本展厅。免费参观。', '1753年創立。ロゼッタ・ストーンやミイラ、中国・日本の展示があります。', 'Founded in 1753 with 8 million objects — the Rosetta Stone, Egyptian mummies, and China and Japan galleries; free entry.'],
        q: { q: '帮助人们读懂古埃及象形文字的文物是?', c: ['罗塞塔石碑', '兵马俑', '蒙娜丽莎', '自由女神'], a: 0, e: '石碑上同一段话用三种文字写成,1822 年商博良借助它破解了象形文字。' } },
      { id: 'stpauls', n: ['圣保罗大教堂', 'セント・ポール大聖堂', "St Paul's Cathedral"], ll: [51.5138, -0.0984], t: 'dome', r: 90, o: { h: 111, towers: 2 }, y: [[1087, 1314, 1666.67], [1675, 1710]],
        i: ['1666 年伦敦大火烧毁了中世纪的老教堂,建筑师雷恩用 35 年建成了现在这座有大圆顶的教堂,高 111 米。圆顶里有"耳语回廊"。', '1666年の大火の後、建築家レンが35年かけて建てた大聖堂です。', 'After the Great Fire of 1666, Christopher Wren spent 35 years building this domed cathedral; it has a Whispering Gallery.'],
        q: { q: '现在的圣保罗大教堂是在哪次灾难后重建的?', c: ['1666 年伦敦大火', '二战轰炸', '大地震', '大洪水'], a: 0, e: '伦敦大火烧了 4 天,城里 1 万多栋房子被毁。' } },
      { id: 'tate', n: ['泰特现代美术馆', 'テート・モダン', 'Tate Modern'], ll: [51.5076, -0.0994], t: 'powerstation', r: 90, y: [1947, 1963],
        i: ['原来是河岸发电站,有一根 99 米高的大烟囱。2000 年改成现代美术馆,大涡轮机房成了展厅。对面是千禧桥。', '元は発電所。2000年に現代美術館に生まれ変わりました。', 'A former power station with a 99 m chimney, reborn in 2000 as a modern art museum; its turbine hall is now a gallery.'],
        q: { q: '泰特现代美术馆原来是什么建筑?', c: ['发电站', '火车站', '监狱', '皇宫'], a: 0, e: '旧建筑改造再利用,是城市更新的好例子。' } },
      { id: 'shard', n: ['碎片大厦', 'ザ・シャード', 'The Shard'], ll: [51.5045, -0.0865], t: 'skyscraper', r: 70, o: { kind: 'shard', h: 310 }, y: [2009, 2012.5],
        i: ['高 310 米,是英国最高的大楼,外形像一块玻璃碎片,由 11000 块玻璃组成。', '高さ310m、英国一高いビル。ガラスの破片のような形です。', 'At 310 m the UK\'s tallest building, a "shard of glass" clad in 11,000 panes.'],
        q: { q: '英国最高的大楼是哪一座?', c: ['碎片大厦', '大本钟', '伦敦眼', '圣保罗大教堂'], a: 0, e: '碎片大厦 310 米,比伦敦眼(135 米)高一倍多。' } },
      { id: 'tower', n: ['伦敦塔', 'ロンドン塔', 'Tower of London'], ll: [51.5081, -0.0759], t: 'fortress', r: 130, y: [1078, 1097],
        i: ['征服者威廉 1078 年修建的城堡,当过王宫、监狱和动物园,现在存放英国王冠珠宝。塔里养着乌鸦,传说乌鸦离开王国就会衰落。', '1078年に建てられた城。王冠の宝石が保管され、カラスが飼われています。', 'A castle begun in 1078 — palace, prison and zoo in turn — now home to the Crown Jewels and its legendary ravens.'],
        q: { q: '伦敦塔里现在存放着什么?', c: ['王冠珠宝', '国家图书', '金融账本', '大本钟'], a: 0, e: '王冠、权杖等王室珠宝在珠宝馆展出。' } },
      { id: 'towerbridge', n: ['伦敦塔桥', 'タワーブリッジ', 'Tower Bridge'], ll: [51.5055, -0.0754], t: 'towerbridge', r: 90, o: { len: 260, along: [51.5030, -0.0748] }, y: [1886, 1894],
        i: ['1894 年建成的开合桥,两座哥特式桥塔之间的桥面能升起,让大船通过。常被误认为"伦敦桥"。', '1894年完成の跳ね橋。よく「ロンドン橋」と間違えられます。', 'A bascule bridge opened in 1894 whose deck lifts for tall ships; often mistaken for London Bridge.'],
        q: { q: '塔桥的桥面为什么要升起?', c: ['让高大的船通过', '防止有人过桥', '清洗桥面', '躲避下雨'], a: 0, e: '19 世纪泰晤士河上还有很多高桅帆船进出伦敦港。' } },
      { id: 'hyde', n: ['海德公园', 'ハイド・パーク', 'Hyde Park'], ll: [51.5073, -0.1657], t: 'park', r: 380, o: {}, y: [1637, 1637],
        i: ['伦敦最大的皇家公园之一,1851 年第一届世界博览会的"水晶宫"就建在这里。东北角有著名的"演讲者之角"。', '1851年の第1回万博の水晶宮がここに建てられました。', 'Site of the Crystal Palace for the first World\'s Fair in 1851, with Speakers\' Corner in the north-east.'],
        q: { q: '第一届世界博览会(1851)在哪个城市举办?', c: ['伦敦', '巴黎', '上海', '纽约'], a: 0, e: '在海德公园的水晶宫举办,展示了工业革命的成果。' } }
    ]
  },
  {
    id: 'cambridge', n: ['剑桥', 'ケンブリッジ', 'Cambridge'], flag: '🇬🇧', ll0: [52.203, 0.122], style: 'cambridge', founded: 875, country: 'gb',
    desc: '大学城:剑桥站 → 植物园 → 菲茨威廉博物馆 → 数学桥 → 国王学院 → 三一学院 → 叹息桥',
    water: [{ t: 'river', w: 22, n: ['剑河', 'ケム川', 'River Cam'], pts: [[52.1920, 0.1070], [52.1965, 0.1095], [52.2000, 0.1120], [52.2022, 0.1140], [52.2048, 0.1143], [52.2075, 0.1150], [52.2098, 0.1168], [52.2112, 0.1200], [52.2122, 0.1250], [52.2138, 0.1310], [52.2155, 0.1380]] }],
    hubs: [[52.205, 0.121, 0.3], [52.196, 0.135, 0.4]],
    landmarks: [
      { id: 'cbstation', n: ['剑桥站', 'ケンブリッジ駅', 'Cambridge Station'], ll: [52.1943, 0.1372], t: 'station', r: 100, o: { color: 0xd8c9a8 }, y: [1845, 1845],
        i: ['1845 年通车。当年大学不希望车站离学院太近,怕学生"分心",所以车站建在城南边。', '1845年開業。大学の希望で町の中心から離れて造られました。', 'Opened in 1845, deliberately kept away from the colleges at the university\'s request.'],
        q: { q: '剑桥站为什么离学院比较远?', c: ['大学不希望车站太近', '地下有河', '国王不喜欢火车', '为了看风景'], a: 0, e: '19 世纪大学担心学生坐火车去伦敦玩。' } },
      { id: 'botanic', n: ['剑桥大学植物园', 'ケンブリッジ大学植物園', 'Botanic Garden'], ll: [52.1934, 0.1270], t: 'park', r: 160, o: { glasshouse: true }, y: [1846, 1846],
        i: ['达尔文的老师亨斯洛创建,有 8000 多种植物,还有一棵从牛顿家苹果树嫁接来的"牛顿苹果树"。', 'ダーウィンの先生が作った植物園。ニュートンのリンゴの木の子孫があります。', 'Founded by Darwin\'s mentor Henslow, with 8,000 species including a descendant of Newton\'s apple tree.'],
        q: { q: '传说牛顿看到什么掉下来想到了万有引力?', c: ['苹果', '树叶', '雨滴', '月亮'], a: 0, e: '这个故事来自牛顿自己晚年的回忆。' } },
      { id: 'fitz', n: ['菲茨威廉博物馆', 'フィッツウィリアム美術館', 'Fitzwilliam Museum'], ll: [52.2001, 0.1197], t: 'museum', r: 80, o: { cols: 8 }, y: [1837, 1848],
        i: ['剑桥大学的艺术与古物博物馆,收藏埃及文物、古希腊雕塑和莫奈等人的画,免费参观。', '大学の美術館で、エジプトの遺物やモネの絵があります。', 'The university\'s museum of art and antiquities — Egyptian objects, Greek sculpture, Monet — free to enter.'],
        q: { q: '博物馆门口那排高大的石柱是哪种建筑风格?', c: ['古希腊神庙风格', '中国宫殿风格', '日本神社风格', '现代玻璃风格'], a: 0, e: '19 世纪流行"新古典主义",模仿古希腊神庙的柱廊。' } },
      { id: 'mathbridge', n: ['数学桥', '数学の橋', 'Mathematical Bridge'], ll: [52.2022, 0.1146], t: 'bridge', r: 50, o: { len: 20, wood: true, along: [52.2022, 0.1120] }, y: [1749, 1749],
        i: ['皇后学院的木桥,全部用直木条拼出一道弧线,看起来像几何图。传说是牛顿造的,其实牛顿 1727 年就去世了。', 'まっすぐな木材だけで弧を描く木の橋。ニュートンが作ったという伝説がありますが誤りです。', 'A wooden bridge whose arc is made entirely of straight timbers; the Newton legend is false — he died in 1727.'],
        q: { q: '数学桥是用什么材料做的?', c: ['直的木条', '钢索', '大理石', '竹子'], a: 0, e: '用直线段拼出曲线,就像数学里的切线。' } },
      { id: 'kings', n: ['国王学院礼拜堂', 'キングス・カレッジ礼拝堂', "King's College Chapel"], ll: [52.2048, 0.1167], t: 'gothic', r: 90, o: { chapel: true, len: 90 }, y: [1446, 1515],
        i: ['亨利六世 1446 年下令修建,用了近 70 年。有世界最大的扇形拱顶,每年圣诞夜的唱诗班音乐会向全世界广播。徐志摩《再别康桥》写的就是这里。', '1446年着工。世界最大の扇形ヴォールトがあります。', 'Begun in 1446 with the world\'s largest fan vault; its Christmas Eve carols are broadcast worldwide.'],
        q: { q: '徐志摩写剑桥的著名诗歌是?', c: ['《再别康桥》', '《静夜思》', '《春晓》', '《沁园春·雪》'], a: 0, e: '"轻轻的我走了,正如我轻轻的来"——康桥就是剑桥。' } },
      { id: 'market', n: ['市集广场·大圣玛丽教堂', 'マーケット広場', 'Market Square'], ll: [52.2058, 0.1195], t: 'oldstreet', r: 70, o: { style: 'market' }, y: [1200, 1200],
        i: ['从中世纪起每天都有集市。旁边大圣玛丽教堂的钟声旋律后来被伦敦大本钟借用,叫"剑桥钟声"。', '中世から続く市場。教会の鐘のメロディーはビッグ・ベンでも使われています。', 'A market since the Middle Ages; the chime of Great St Mary\'s was later copied by Big Ben.'],
        q: { q: '大本钟报时的旋律最早来自哪里?', c: ['剑桥大圣玛丽教堂', '巴黎圣母院', '北京钟楼', '纽约时代广场'], a: 0, e: '所以这段旋律也叫"威斯敏斯特钟声"或"剑桥钟声"。' } },
      { id: 'trinity', n: ['三一学院', 'トリニティ・カレッジ', 'Trinity College'], ll: [52.2070, 0.1170], t: 'college', r: 110, y: [1546, 1546],
        i: ['亨利八世 1546 年创办,牛顿在这里学习和工作。学院走出了 30 多位诺贝尔奖得主。大门口种着一棵牛顿苹果树。', 'ニュートンが学んだカレッジで、30人以上のノーベル賞受賞者がいます。', 'Founded by Henry VIII in 1546; Newton studied here, and it has produced over 30 Nobel laureates.'],
        q: { q: '哪位科学家在三一学院学习和工作过?', c: ['牛顿', '爱迪生', '诺贝尔', '居里夫人'], a: 0, e: '牛顿 1661 年进入三一学院,后来成为数学教授。' } },
      { id: 'sighs', n: ['叹息桥', 'ため息橋', 'Bridge of Sighs'], ll: [52.2085, 0.1155], t: 'bridge', r: 40, o: { len: 18, covered: true, along: [52.2085, 0.1130] }, y: [1831, 1831],
        i: ['圣约翰学院的廊桥,名字借自意大利威尼斯的叹息桥,学生考试前走过这里会"叹气"。', 'ヴェネツィアの「ため息橋」にちなむ屋根付きの橋です。', 'A covered bridge at St John\'s College named after Venice\'s Bridge of Sighs.'],
        q: { q: '剑桥叹息桥的名字借自哪座城市?', c: ['威尼斯', '巴黎', '东京', '纽约'], a: 0, e: '威尼斯的叹息桥连着宫殿和监狱。' } },
      { id: 'roundchurch', n: ['圆形教堂', 'ラウンド・チャーチ', 'Round Church'], ll: [52.2087, 0.1188], t: 'roundchurch', r: 40, y: [1130, 1130],
        i: ['约 1130 年建的圆形石头教堂,是英国仅存的四座中世纪圆形教堂之一,模仿耶路撒冷的圣墓教堂。', '1130年ごろの円形の石の教会です。', 'A round stone church from about 1130, one of only four medieval round churches left in England.'],
        q: { q: '圆形教堂大约是多少年前建的?', c: ['近 900 年前', '100 年前', '3000 年前', '10 年前'], a: 0, e: '1130 年到现在快 900 年了,比剑桥大学(1209 年)还老。' } },
      { id: 'parkers', n: ['帕克公园', 'パーカーズ・ピース', "Parker's Piece"], ll: [52.2024, 0.1262], t: 'park', r: 110, o: { flat: true }, y: [1613, 1613],
        i: ['一大片草地。1848 年剑桥的学生在这里第一次写下统一的足球规则,后来成为现代足球规则的基础。', '1848年、ここでサッカーの統一ルールが初めて作られました。', 'A green where Cambridge students wrote down unified football rules in 1848, the basis of the modern game.'],
        q: { q: '1848 年剑桥学生在帕克公园制定了哪项运动的规则?', c: ['足球', '篮球', '网球', '乒乓球'], a: 0, e: '"剑桥规则"后来影响了 1863 年英格兰足球总会的规则。' } }
    ]
  },
  {
    id: 'paris', n: ['巴黎', 'パリ', 'Paris'], flag: '🇫🇷', ll0: [48.86, 2.32], style: 'paris', founded: -250, country: 'fr',
    desc: '塞纳河两岸:埃菲尔铁塔 → 凯旋门 → 卢浮宫 → 巴黎圣母院 → 圣心大教堂(时间轴拖到 1888 年,铁塔还在建造中)',
    water: [{ t: 'river', w: 140, n: ['塞纳河', 'セーヌ川', 'Seine'], pts: [[48.8380, 2.2650], [48.8480, 2.2760], [48.8556, 2.2876], [48.8610, 2.2960], [48.8640, 2.3010], [48.8638, 2.3110], [48.8632, 2.3205], [48.8605, 2.3300], [48.8585, 2.3380], [48.8565, 2.3440], [48.8540, 2.3510], [48.8500, 2.3600], [48.8440, 2.3690], [48.8370, 2.3770]] }],
    islands: [[[48.8572, 2.3400], [48.8565, 2.3480], [48.8530, 2.3530], [48.8515, 2.3505], [48.8545, 2.3420]]],
    hubs: [[48.8920, 2.2380, 1.0], [48.8700, 2.3300, 0.5], [48.8420, 2.3200, 0.6]],
    landmarks: [
      { id: 'eiffel', n: ['埃菲尔铁塔', 'エッフェル塔', 'Eiffel Tower'], ll: [48.8584, 2.2945], t: 'tower', r: 110, o: { h: 330, eiffel: true }, y: [1887.08, 1889.25],
        i: ['为 1889 年世界博览会而建,只用了 2 年 2 个月,高 330 米,用了 18038 个铁件和 250 万颗铆钉。建成后 41 年里一直是世界最高建筑。', '1889年の万博のために2年2か月で建てられた高さ330mの塔です。', 'Built in just 26 months for the 1889 World\'s Fair: 330 m, 18,038 iron parts and 2.5 million rivets; the world\'s tallest structure for 41 years.'],
        q: { q: '埃菲尔铁塔是为了哪件事而建的?', c: ['1889 年世界博览会', '奥运会', '国王加冕', '一场战争'], a: 0, e: '当时很多人反对,计划 20 年后拆掉,后来因为能做无线电天线才保留下来。' } },
      { id: 'arc', n: ['凯旋门', '凱旋門', 'Arc de Triomphe'], ll: [48.8738, 2.2950], t: 'arch', r: 80, y: [1806, 1836],
        i: ['拿破仑 1806 年下令修建,纪念法军胜利,高 50 米。周围的星形广场有 12 条大道放射出去,下面有无名烈士墓。', 'ナポレオンが命じた高さ50mの門。12本の大通りが放射状に伸びます。', 'Ordered by Napoleon in 1806, 50 m tall, at the hub of 12 radiating avenues, with the Tomb of the Unknown Soldier beneath.'],
        q: { q: '是谁下令修建巴黎凯旋门的?', c: ['拿破仑', '路易十四', '戴高乐', '埃菲尔'], a: 0, e: '拿破仑没等到完工,1836 年才建成。' } },
      { id: 'concorde', n: ['协和广场·方尖碑', 'コンコルド広場', 'Place de la Concorde'], ll: [48.8656, 2.3212], t: 'column', r: 90, o: { obelisk: true, h: 23 }, y: [1833, 1836],
        i: ['广场中央的方尖碑有 3300 多年历史,原来立在埃及卢克索神庙前,1833 年运到巴黎。法国大革命时这里是断头台所在地。', '中央のオベリスクは3300年以上前にエジプトで作られたものです。', 'Its 3,300-year-old obelisk came from Luxor Temple in Egypt in 1833; the guillotine stood here during the Revolution.'],
        q: { q: '协和广场的方尖碑原来在哪个国家?', c: ['埃及', '希腊', '意大利', '中国'], a: 0, e: '埃及送给法国的礼物,碑上刻着象形文字。' } },
      { id: 'orsay', n: ['奥赛博物馆', 'オルセー美術館', "Musée d'Orsay"], ll: [48.8600, 2.3266], t: 'museum', r: 90, o: { clock: true }, y: [1898, 1900],
        i: ['原来是 1900 年世博会建的火车站,1986 年改成博物馆,收藏莫奈、雷诺阿、梵高等印象派名画。大厅里还保留着车站的大钟。', '元は1900年の駅。印象派の名画がたくさんあります。', 'A 1900 railway station turned museum in 1986, full of Impressionists — Monet, Renoir, Van Gogh — under the old station clock.'],
        q: { q: '奥赛博物馆原来是什么建筑?', c: ['火车站', '皇宫', '教堂', '工厂'], a: 0, e: '火车站的大钟和拱顶大厅都保留了下来。' } },
      { id: 'louvre', n: ['卢浮宫', 'ルーヴル美術館', 'Louvre'], ll: [48.8606, 2.3376], t: 'louvre', r: 160, y: [1190, 1202],
        i: ['原是 12 世纪的城堡,后来成为王宫,1793 年变成博物馆。收藏《蒙娜丽莎》《胜利女神》《断臂维纳斯》。玻璃金字塔由华裔建筑师贝聿铭设计,1989 年建成。', '12世紀の城から王宮、そして美術館に。『モナ・リザ』があります。ガラスのピラミッドは1989年完成。', 'A 12th-century fortress, then a palace, a museum since 1793 — home of the Mona Lisa; I. M. Pei\'s glass pyramid opened in 1989.'],
        q: { q: '卢浮宫的玻璃金字塔是谁设计的?', c: ['贝聿铭', '埃菲尔', '达·芬奇', '高迪'], a: 0, e: '贝聿铭是华裔美国建筑师,刚建好时很多巴黎人反对,现在成了标志。' } },
      { id: 'notredame', n: ['巴黎圣母院', 'ノートルダム大聖堂', 'Notre-Dame de Paris'], ll: [48.8530, 2.3499], t: 'gothic', r: 90, o: { tower: 2, spire: true, len: 128, rose: true }, y: [[1163, 1345, 2019.29], [2019.3, 2024.92]],
        i: ['1163 年开工、用了近 200 年建成的哥特式大教堂,雨果的小说《巴黎圣母院》让它闻名世界。2019 年 4 月大火烧毁尖塔和屋顶,2024 年 12 月修复后重新开放。', '1163年着工のゴシック大聖堂。2019年の火災の後、2024年12月に再開しました。', 'A Gothic cathedral begun in 1163; fire destroyed its spire and roof in April 2019, and it reopened after restoration in December 2024.'],
        q: { q: '巴黎圣母院 2019 年遭遇了什么?', c: ['大火', '地震', '洪水', '被拆除'], a: 0, e: '把时间轴拖到 2019–2024 年,能看到它在修复中。' } },
      { id: 'pompidou', n: ['蓬皮杜中心', 'ポンピドゥー・センター', 'Centre Pompidou'], ll: [48.8607, 2.3522], t: 'pompidou', r: 70, y: [1971, 1977],
        i: ['把水管、电线、扶梯都露在外面并涂上颜色:蓝色是空调,绿色是水管,黄色是电线,红色是通道。', '配管を外に出して色分けした建物。青は空調、緑は水、黄は電気です。', 'Its pipes are outside and colour-coded: blue for air, green for water, yellow for electricity, red for movement.'],
        q: { q: '蓬皮杜中心外面的绿色管子是什么?', c: ['水管', '电线', '空调', '扶梯'], a: 0, e: '蓝 = 空调,绿 = 水,黄 = 电,红 = 人和物的通道。' } },
      { id: 'pantheon', n: ['先贤祠', 'パンテオン', 'Panthéon'], ll: [48.8462, 2.3464], t: 'dome', r: 80, o: { h: 83, white: true, portico: true }, y: [1758, 1790],
        i: ['安葬着雨果、伏尔泰、卢梭、居里夫妇等法国伟人。1851 年傅科在穹顶下挂起长摆,第一次直接证明地球在自转。', 'ユゴーやキュリー夫妻が眠る建物。フーコーの振り子で地球の自転を証明しました。', 'Resting place of Hugo, Voltaire and the Curies; in 1851 Foucault\'s pendulum here proved the Earth rotates.'],
        q: { q: '1851 年傅科摆在先贤祠证明了什么?', c: ['地球在自转', '月亮是圆的', '光速最快', '地球是平的'], a: 0, e: '摆动的方向会随着地球自转慢慢转动。' } },
      { id: 'invalides', n: ['荣军院', 'アンヴァリッド', 'Les Invalides'], ll: [48.8550, 2.3125], t: 'dome', r: 120, o: { h: 107, gold: true }, y: [1677, 1706],
        i: ['路易十四为伤残军人修建,金色圆顶下面是拿破仑的墓。', 'ルイ14世が傷病兵のために建てた施設。金のドームの下にナポレオンの墓があります。', 'Built by Louis XIV for wounded soldiers; Napoleon\'s tomb lies under the golden dome.'],
        q: { q: '荣军院金色圆顶下安葬的是谁?', c: ['拿破仑', '路易十四', '雨果', '埃菲尔'], a: 0, e: '1840 年拿破仑的遗体从圣赫勒拿岛运回巴黎。' } },
      { id: 'sacrecoeur', n: ['圣心大教堂', 'サクレ・クール寺院', 'Sacré-Cœur'], ll: [48.8867, 2.3431], t: 'dome', r: 90, o: { h: 83, white: true, hill: 130 }, y: [1875, 1914],
        i: ['蒙马特高地上的白色大教堂,用一种遇雨会变得更白的石灰石建造。山下是画家聚集的小丘广场。', 'モンマルトルの丘の白い教会。雨で白さが増す石で造られています。', 'The white basilica on Montmartre, built of a limestone that whitens in the rain; painters gather nearby.'],
        q: { q: '圣心大教堂为什么一直这么白?', c: ['石头遇雨会变白', '每年刷漆', '用雪做的', '晚上开灯'], a: 0, e: '这种石灰华会渗出白色的碳酸钙。' } },
      { id: 'opera', n: ['巴黎歌剧院', 'オペラ座', 'Palais Garnier'], ll: [48.8720, 2.3316], t: 'museum', r: 80, o: { opera: true }, y: [1861, 1875],
        i: ['1875 年落成的华丽歌剧院,有 1979 个座位。地下有一个人工湖,小说《歌剧魅影》就以这里为背景。', '1875年完成。『オペラ座の怪人』の舞台です。', 'An opulent opera house of 1875 with 1,979 seats and an underground lake — the setting of The Phantom of the Opera.'],
        q: { q: '哪部小说以巴黎歌剧院为背景?', c: ['《歌剧魅影》', '《哈利·波特》', '《西游记》', '《小王子》'], a: 0, e: '法国作家勒鲁 1910 年写的小说。' } }
    ]
  },
  {
    id: 'newyork', n: ['纽约', 'ニューヨーク', 'New York'], flag: '🇺🇸', ll0: [40.73, -73.99], style: 'newyork', founded: 1624, country: 'us',
    desc: '曼哈顿:自由女神像 → 世贸中心 → 布鲁克林大桥 → 帝国大厦 → 时代广场 → 中央公园(时间轴选 2001 年 9 月 11 日之前能看到双子塔)',
    water: [
      { t: 'river', w: 1300, n: ['哈德逊河', 'ハドソン川', 'Hudson River'], pts: [[40.695, -74.032], [40.715, -74.028], [40.735, -74.022], [40.755, -74.014], [40.775, -73.998], [40.795, -73.982], [40.815, -73.968]] },
      { t: 'river', w: 700, n: ['东河', 'イースト川', 'East River'], pts: [[40.698, -74.003], [40.703, -73.990], [40.709, -73.977], [40.718, -73.970], [40.735, -73.968], [40.750, -73.964], [40.763, -73.952], [40.775, -73.940]] },
      { t: 'lake', n: ['纽约港', 'ニューヨーク湾', 'Upper Bay'], poly: [[40.700, -74.075], [40.703, -74.022], [40.700, -74.013], [40.699, -74.003], [40.690, -74.002], [40.678, -74.015], [40.660, -74.030], [40.655, -74.075]] }
    ],
    islands: [[[40.6908, -74.0470], [40.6905, -74.0425], [40.6880, -74.0418], [40.6875, -74.0465]]],
    bridges: [{ n: ['自由岛渡轮航线(示意)', '自由の女神行きフェリー', 'Liberty Island ferry (sketch)'], w: 10, pts: [[40.7030, -74.0160], [40.6990, -74.0280], [40.6900, -74.0440]], ferry: true }],
    hubs: [[40.7080, -74.0110, 1.0], [40.7550, -73.9820, 1.0], [40.7600, -73.9700, 0.8]],
    landmarks: [
      { id: 'liberty', n: ['自由女神像', '自由の女神像', 'Statue of Liberty'], ll: [40.6892, -74.0445], t: 'statue', r: 80, y: [1884, 1886.82],
        i: ['法国送给美国的礼物,纪念美国独立 100 周年。雕像在巴黎做好后拆成 350 块,装进 214 个箱子用船运来,1886 年 10 月揭幕。内部铁架是埃菲尔设计的。', 'フランスから贈られた像。パリで作り350個に分けて運び、1886年に除幕。内部の骨組みはエッフェルの設計です。', 'A gift from France for the US centennial, shipped in 350 pieces and unveiled in October 1886; Gustave Eiffel designed its iron frame.'],
        q: { q: '自由女神像内部的铁架是谁设计的?', c: ['埃菲尔', '贝聿铭', '达·芬奇', '爱迪生'], a: 0, e: '就是设计埃菲尔铁塔的那位工程师。时间轴拖到 1885 年,雕像还在组装。' } },
      { id: 'wtc', n: ['世贸中心双子塔', 'ワールドトレードセンター', 'World Trade Center Twin Towers'], ll: [40.7115, -74.0134], t: 'skyscraper', r: 90, o: { kind: 'twin', h: 417 }, y: [1966, 1973, 2001.693],
        i: ['1973 年落成的两座 110 层大楼,高 417 米和 415 米,曾是世界最高。2001 年 9 月 11 日在恐怖袭击中倒塌,近 3000 人遇难。', '1973年完成の110階建ての2棟。2001年9月11日のテロで崩壊しました。', 'Two 110-storey towers completed in 1973, once the world\'s tallest; destroyed in the attacks of 11 September 2001, in which nearly 3,000 people died.'],
        q: { q: '双子塔在哪一天倒塌?', c: ['2001 年 9 月 11 日', '1999 年 12 月 31 日', '2008 年 8 月 8 日', '1973 年 4 月 4 日'], a: 0, e: '原址现在是 9·11 纪念馆的两个方形水池。' } },
      { id: 'onewtc', n: ['世贸中心一号楼', 'ワン・ワールドトレードセンター', 'One World Trade Center'], ll: [40.7130, -74.0132], t: 'skyscraper', r: 70, o: { kind: 'one', h: 541 }, y: [2006.3, 2014.8],
        i: ['在双子塔原址旁重建,高 1776 英尺(541 米),这个数字纪念美国 1776 年独立。旁边是两个纪念水池。', '高さ1776フィート(541m)。アメリカ独立の1776年にちなみます。', 'Rebuilt beside the old site to 1,776 ft (541 m), echoing the year of US independence, next to the memorial pools.'],
        q: { q: '世贸一号楼高 1776 英尺,这个数字纪念什么?', c: ['美国独立的年份', '大楼的层数', '工人的人数', '建造的天数'], a: 0, e: '1776 年 7 月 4 日美国发表《独立宣言》。' } },
      { id: 'wallst', n: ['华尔街·纽约证券交易所', 'ウォール街', 'Wall Street & NYSE'], ll: [40.7060, -74.0088], t: 'museum', r: 70, o: { cols: 6 }, y: [1901, 1903],
        i: ['荷兰人 1653 年在这里修了一道防御墙,"墙街"因此得名。现在是世界金融中心,证券交易所门口有六根大柱子。', 'オランダ人が築いた「壁」が名前の由来。今は世界の金融の中心です。', 'Named after a wall the Dutch built in 1653; now the heart of world finance, with the six-columned Stock Exchange.'],
        q: { q: '"华尔街"的名字来自什么?', c: ['荷兰人修的城墙', '一位姓华的人', '一条河', '一种树'], a: 0, e: 'Wall Street = 墙街。纽约最早叫"新阿姆斯特丹",是荷兰人建的。' } },
      { id: 'brooklyn', n: ['布鲁克林大桥', 'ブルックリン橋', 'Brooklyn Bridge'], ll: [40.7061, -73.9969], t: 'suspbridge', r: 90, o: { len: 1100, along: [40.7000, -73.9900] }, y: [1869, 1883.4],
        i: ['1883 年通车,是世界上第一座钢索悬索桥,全长 1834 米。工程师罗布林父子相继受伤,最后由儿媳艾米莉指挥完工。', '1883年開通、世界初の鋼鉄ワイヤーの吊り橋です。', 'Opened in 1883 as the world\'s first steel-wire suspension bridge, finished under the direction of Emily Roebling.'],
        q: { q: '布鲁克林大桥是什么类型的桥?', c: ['悬索桥', '石拱桥', '浮桥', '木桥'], a: 0, e: '两座石塔挂起粗钢缆,再用吊索拉住桥面。' } },
      { id: 'flatiron', n: ['熨斗大厦', 'フラットアイアンビル', 'Flatiron Building'], ll: [40.7411, -73.9897], t: 'skyscraper', r: 50, o: { kind: 'flatiron', h: 87 }, y: [1901, 1902],
        i: ['建在两条马路夹出的三角形地块上,形状像一只老式熨斗,1902 年建成,是纽约最早的摩天楼之一。', '三角形の土地に建つアイロン形のビル(1902年)。', 'A 1902 skyscraper on a triangular plot, shaped like an old clothes iron.'],
        q: { q: '熨斗大厦为什么是三角形的?', c: ['地块是三角形', '为了好看抗风', '国王要求', '仿照金字塔'], a: 0, e: '百老汇大道斜着穿过方格路网,切出了三角形地块。' } },
      { id: 'empire', n: ['帝国大厦', 'エンパイア・ステート・ビル', 'Empire State Building'], ll: [40.7484, -73.9857], t: 'skyscraper', r: 70, o: { kind: 'empire', h: 381 }, y: [1930.2, 1931.33],
        i: ['只用 410 天就建成,102 层、381 米(加天线 443 米),从 1931 年到 1970 年是世界最高的大楼。', 'わずか410日で建てられた102階建て。1970年まで世界一高いビルでした。', 'Built in just 410 days: 102 floors, 381 m (443 m with antenna), the world\'s tallest from 1931 to 1970.'],
        q: { q: '帝国大厦用了多长时间建成?', c: ['约 410 天', '约 10 年', '约 41 天', '约 100 年'], a: 0, e: '高峰时每天有 3400 名工人,一周能盖四层半。' } },
      { id: 'chrysler', n: ['克莱斯勒大厦', 'クライスラー・ビル', 'Chrysler Building'], ll: [40.7516, -73.9755], t: 'skyscraper', r: 60, o: { kind: 'chrysler', h: 319 }, y: [1928.7, 1930.4],
        i: ['装饰艺术风格的经典,不锈钢尖顶像汽车散热器的花纹。建成时偷偷在楼里组装尖顶再顶出去,一举成为世界最高,但不到一年就被帝国大厦超过。', 'アール・デコの名作。尖塔を中で組み立てて突き出し、世界一になりました。', 'An Art Deco icon whose spire was secretly assembled inside and raised to make it the world\'s tallest — for less than a year.'],
        q: { q: '克莱斯勒大厦是哪种建筑风格?', c: ['装饰艺术(Art Deco)', '哥特式', '中式', '日式'], a: 0, e: '旁边就是中央车站,1913 年建成。' } },
      { id: 'times', n: ['时代广场', 'タイムズスクエア', 'Times Square'], ll: [40.7580, -73.9855], t: 'shops', r: 80, o: { neon: true, tall: true }, y: [1904, 1904],
        i: ['因《纽约时报》1904 年搬到这里而得名,满街巨大的电子屏幕。每年 12 月 31 日晚上水晶球落下迎接新年。', '1904年にニューヨーク・タイムズが移ってきたのが名前の由来です。', 'Named when The New York Times moved here in 1904; the New Year ball drops here every 31 December.'],
        q: { q: '时代广场的名字来自什么?', c: ['一家报纸', '一座钟', '一位市长', '一个乐队'], a: 0, e: '《纽约时报》(The New York Times)。' } },
      { id: 'rockefeller', n: ['洛克菲勒中心', 'ロックフェラー・センター', 'Rockefeller Center'], ll: [40.7587, -73.9787], t: 'skyscraper', r: 80, o: { kind: 'rock', h: 259 }, y: [1931, 1939],
        i: ['大萧条时期建成的 19 栋楼群,冬天广场上有溜冰场和巨大的圣诞树。顶楼"岩石之巅"可以看到帝国大厦和中央公园。', '大恐慌の時代に建てられたビル群。冬はスケートリンクとクリスマスツリーで有名です。', 'A 19-building complex built during the Depression, famous for its winter ice rink and Christmas tree.'],
        q: { q: '洛克菲勒中心冬天最有名的是什么?', c: ['溜冰场和圣诞树', '樱花', '海滩', '烟花表演'], a: 0, e: '圣诞树传统从 1931 年建筑工人们自己立的一棵树开始。' } },
      { id: 'centralpark', n: ['中央公园', 'セントラル・パーク', 'Central Park'], ll: [40.7740, -73.9710], t: 'park', r: 520, o: { long: true }, y: [1858, 1876],
        i: ['长 4 公里、宽 800 米的人工公园,里面的湖泊、树林、草地全是人造的,每年约 4200 万人次游览。', '長さ4km・幅800mの人工の公園です。', 'A 4 km by 800 m park whose lakes, woods and meadows are all man-made; about 42 million visits a year.'],
        q: { q: '中央公园里的湖和树林是怎么来的?', c: ['人工修建的', '原始森林', '火山形成的', '冰川留下的'], a: 0, e: '1858 年设计师奥姆斯特德和沃克斯设计,搬运了大量土石。' } },
      { id: 'met', n: ['大都会艺术博物馆', 'メトロポリタン美術館', 'The Met'], ll: [40.7794, -73.9632], t: 'museum', r: 100, o: { cols: 8 }, y: [1874, 1880],
        i: ['美国最大的艺术博物馆,藏品超过 150 万件,有整座埃及丹铎神庙和中国园林"明轩"。', '150万点以上を所蔵する米国最大の美術館です。', 'America\'s largest art museum with over 1.5 million works, including an entire Egyptian temple and a Chinese garden court.'],
        q: { q: '大都会博物馆里有一座完整的什么?', c: ['埃及神庙', '中国长城', '日本富士山', '英国城堡'], a: 0, e: '丹铎神庙因修建阿斯旺大坝搬迁,送给了美国。' } }
    ]
  });

  // 新城市的停靠点等默认值
  CITIES.forEach(c => { c.founded = c.founded ?? -3000; });

  /* ---------- 新交通工具:无人机 ---------- */
  VEHICLES.push({ id: 'drone', n: ['无人机', 'ドローン', 'Drone'], icon: '🚁', from: 2010, kmh: 50, x: 4, eye: 60, fly: true, desc: '在 60 米高空直线飞行,不用走路,从天上看城市布局' });
})();
