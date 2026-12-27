/**
 * city/data.js — 城市漫游的城市与地标数据
 * 坐标单位:米;x 向东,z 向北,y 向上。地标高度按真实数据,彼此距离为示意(远的已压缩)。
 * 每个地标:id, name[中,日,英], at:[x,z], h(高度,米), year, info[三语], facts[[三语],…], build(M3D) → 几何体数组
 * 依赖:js/mini3d.js(M3D)
 */
const C3 = {
  red: [214, 58, 42], white: [236, 236, 232], steel: [150, 160, 172], glass: [120, 160, 196], dglass: [80, 110, 140], stone: [205, 192, 168],
  brick: [170, 82, 56], bronze: [96, 74, 52], verd: [96, 168, 150], gold: [214, 176, 80], pink: [212, 96, 150], dark: [70, 72, 80], cream: [224, 212, 186]
};

const CITIES = [
  {
    id: 'shanghai', tz: 'Asia/Shanghai', name: ['上海', '上海', 'Shanghai'], R: 2200, fill: { h: [18, 120], tall: 0.12, col: [176, 182, 192] },
    intro: ['黄浦江两岸:西边是百年外滩,东边是陆家嘴摩天楼群。', '黄浦江の両岸:西は100年の歴史の外灘、東は陸家嘴の超高層ビル群。', 'Both banks of the Huangpu: the century-old Bund to the west, Lujiazui skyscrapers to the east.'],
    water: [[-180, -2400, 180, 2400]],                 // [x1,z1,x2,z2] 黄浦江(示意为直线)
    parks: [[260, 380, 560, 620]],
    start: { x: -240, z: -520, yaw: 0.35 },
    marks: [
      { id: 'pearl', at: [350, 150], h: 468, year: 1994, name: ['东方明珠', '東方明珠塔', 'Oriental Pearl Tower'],
        info: ['上海的标志性电视塔,三根立柱撑起 11 个大小不一的球体,“大珠小珠落玉盘”。', '3本の柱が大小11個の球を支える上海のシンボル的テレビ塔。', 'Shanghai\'s iconic TV tower: three columns carrying eleven spheres, like "pearls dropping on a jade plate".'],
        facts: [['高 468 米,1994 年建成', '高さ468m、1994年完成', '468 m tall, completed 1994'], ['259 米处有全透明观光廊', '259mに全面ガラスの展望回廊', 'Glass-floor skywalk at 259 m']],
        build: (M, x, z) => [
          ...[0, 1, 2].map(i => { const a = i * 2.094; return M.cyl([x + Math.cos(a) * 28, 0, z + Math.sin(a) * 28], [x, 290, z], 6, 4, 6); }),
          M.cyl([x, 0, z], [x, 350, z], 5, 5, 8), ...[M.sphere(x, 93, z, 25, 25, 25, 12), M.sphere(x, 263, z, 23, 23, 23, 12),
          M.sphere(x, 351, z, 8, 8, 8, 8), ...[150, 180, 210].map(y => M.sphere(x, y, z, 5, 5, 5, 6))].map(p => (p.forEach(f => f.col = C3.pink), p)),
          M.cyl([x, 355, z], [x, 468, z], 2.5, 0.4, 6)], col: [190, 190, 200]
      },
      { id: 'shtower', at: [650, -380], h: 632, year: 2015, name: ['上海中心大厦', '上海タワー', 'Shanghai Tower'],
        info: ['中国第一高楼,外形像一条盘旋上升的龙,每升高一层旋转约 1 度。', '中国一の高さのビル。らせん状にねじれながら上へ伸びる。', 'China\'s tallest building, twisting about one degree per floor like a rising dragon.'],
        facts: [['高 632 米,128 层', '高さ632m・128階', '632 m, 128 floors'], ['电梯最快 20.5 米/秒', 'エレベーターは最速 秒速20.5m', 'Elevators up to 20.5 m/s']],
        build: (M, x, z) => Array.from({ length: 9 }, (_, i) => { const y = i * 66, r = 42 - i * 3.4; return M.cyl([x, y, z], [x, y + 66, z], r, r - 3.2, 9); }).concat([M.cyl([x, 594, z], [x, 632, z], 12, 6, 8)]), col: C3.glass
      },
      { id: 'jinmao', at: [820, -140], h: 421, year: 1999, name: ['金茂大厦', '金茂タワー', 'Jin Mao Tower'],
        info: ['外形借鉴中国古塔,层层收进;共 88 层,“8”在中文里寓意吉祥。', '中国の仏塔を思わせる段々の形。88階建てで「8」は縁起の良い数字。', 'Shaped like a stacked Chinese pagoda; 88 floors, since 8 is a lucky number.'],
        facts: [['高 421 米,1999 年建成', '高さ421m、1999年完成', '421 m, completed 1999']],
        build: (M, x, z) => Array.from({ length: 12 }, (_, i) => { const y = i * 30, w = 54 - i * 3.6; return M.box(x, y, z, w, w, 30); }).concat([M.frustum(x, 360, z, 10, 10, 30, 4, 4), M.cyl([x, 390, z], [x, 421, z], 2, 0.3, 6)]), col: [150, 160, 150]
      },
      { id: 'swfc', at: [960, -330], h: 492, year: 2008, name: ['上海环球金融中心', '上海ワールドフィナンシャルセンター', 'Shanghai World Financial Center'],
        info: ['顶部有一个梯形大洞,因形似开瓶器被昵称为“开瓶器”。', '頂部に台形の大きな穴があり「栓抜き」の愛称で呼ばれる。', 'The trapezoid opening at its top earned it the nickname "the bottle opener".'],
        facts: [['高 492 米,101 层', '高さ492m・101階', '492 m, 101 floors']],
        build: (M, x, z) => [M.frustum(x, 0, z, 58, 58, 420, 46, 14), M.box(x - 19, 420, z, 8, 14, 72), M.box(x + 19, 420, z, 8, 14, 72), M.box(x, 476, z, 46, 14, 16)], col: C3.dglass
      },
      { id: 'bund', at: [-300, 0], h: 70, year: 1927, name: ['外滩', '外灘', 'The Bund'],
        info: ['黄浦江西岸一公里长的“万国建筑博览群”,有罗马式、哥特式、巴洛克式等风格的老楼。', '黄浦江西岸に約1km続く「万国建築博覧会」。ロマネスク、ゴシック、バロックなどの洋館が並ぶ。', 'A one-kilometre waterfront of historic buildings in Romanesque, Gothic and Baroque styles.'],
        facts: [['海关大楼钟楼建于 1927 年', '税関ビルの時計塔は1927年', 'Customs House clock tower: 1927'], ['夜晚灯光与对岸陆家嘴相映', '夜は対岸の陸家嘴とともにライトアップ', 'Lit up at night facing Lujiazui']],
        build: (M, x, z) => {
          const g = []; for (let i = -6; i <= 6; i++) { if (i === 0) continue; const h = 28 + ((i * 37) % 5 + 5) % 5 * 8; g.push(M.box(x - 30, 0, z + i * 70, 50, 60, h)); }
          g.push(M.box(x - 30, 0, z, 50, 50, 46), M.box(x - 30, 46, z, 20, 20, 20), M.frustum(x - 30, 66, z, 20, 20, 8, 4, 4)); return g;
        }, col: C3.stone
      }
    ]
  },
  {
    id: 'tokyo', tz: 'Asia/Tokyo', name: ['东京', '東京', 'Tokyo'], R: 3000, fill: { h: [10, 90], tall: 0.08, col: [188, 190, 194] },
    intro: ['从东京站出发,可以去皇居、东京塔和东京晴空塔(距离已压缩)。', '東京駅から皇居、東京タワー、東京スカイツリーへ(距離は縮めています)。', 'From Tokyo Station to the Imperial Palace, Tokyo Tower and Skytree (distances compressed).'],
    water: [[-1260, -60, -540, 0], [-1260, 660, -540, 720], [-1260, -60, -1200, 720], [-600, -60, -540, 720], [1600, -3000, 1720, 3000]],
    parks: [[-1200, 0, -600, 660], [-1700, -2350, -1300, -1950]],
    start: { x: 0, z: -250, yaw: 0 },
    marks: [
      { id: 'station', at: [0, 0], h: 46, year: 1914, name: ['东京站丸之内站舍', '東京駅丸の内駅舎', 'Tokyo Station (Marunouchi)'],
        info: ['1914 年建成的红砖站舍,2012 年按原貌修复了两座圆顶。', '1914年完成の赤レンガ駅舎。2012年に南北のドームが創建当時の姿に復原された。', 'A 1914 red-brick station building; its two domes were restored to the original design in 2012.'],
        facts: [['站舍南北长约 335 米', '駅舎の長さ約335m', 'About 335 m long'], ['每天约 3000 班列车', '1日約3000本の列車が発着', 'About 3,000 trains a day']],
        build: (M, x, z) => [M.box(x, 0, z, 335, 22, 22), M.box(x, 22, z, 300, 18, 8), M.box(x - 150, 0, z, 34, 30, 30), M.box(x + 150, 0, z, 34, 30, 30), M.sphere(x - 150, 34, z, 15, 12, 15, 10), M.sphere(x + 150, 34, z, 15, 12, 15, 10), M.box(x, 0, z, 40, 28, 32)], col: C3.brick
      },
      { id: 'palace', at: [-900, 330], h: 20, year: 1888, name: ['皇居', '皇居', 'Imperial Palace'],
        info: ['原为江户城,四周有护城河与石垣环绕,东御苑对公众开放。', 'もとは江戸城。堀と石垣に囲まれ、東御苑は一般公開されている。', 'Former Edo Castle, ringed by moats and stone walls; the East Gardens are open to the public.'],
        facts: [['面积约 115 公顷', '面積 約115ヘクタール', 'About 115 hectares'], ['二重桥是著名的拍照点', '二重橋は有名な撮影スポット', 'Nijubashi bridge is a famous photo spot']],
        build: (M, x, z) => [M.box(x, 0, z, 120, 60, 12), M.frustum(x, 12, z, 130, 70, 8, 90, 30), M.box(x + 280, 0, z - 330, 40, 12, 3), M.box(x - 200, 0, z + 150, 50, 50, 14), M.frustum(x - 200, 14, z + 150, 58, 58, 7, 20, 20)], col: [228, 226, 216]
      },
      { id: 'ttower', at: [-1500, -2150], h: 333, year: 1958, name: ['东京塔', '東京タワー', 'Tokyo Tower'],
        info: ['红白相间的电波塔,参考埃菲尔铁塔设计,但比它高 9 米。', '赤と白の電波塔。エッフェル塔を参考にしつつ、9m高く造られた。', 'A red-and-white broadcast tower inspired by the Eiffel Tower, but 9 m taller.'],
        facts: [['高 333 米,1958 年建成', '高さ333m、1958年完成', '333 m, completed 1958'], ['主观景台 150 米', 'メインデッキ 150m', 'Main deck at 150 m']],
        build: (M, x, z) => {
          const g = [], seg = [[0, 80, 26], [80, 46, 16], [126, 34, 12], [160, 24, 8], [184, 16, 6], [200, 12, 4], [212, 8, 3], [250, 4, 2]];
          for (let i = 0; i < seg.length - 1; i++) { const [y, w] = seg[i], [y2, w2] = seg[i + 1]; const p = M.frustum(x, y, z, w, w, y2 - y, w2, w2); p.forEach(f => f.col = i % 2 ? C3.white : C3.red); g.push(p); }
          g.push(M.box(x, 145, z, 40, 40, 10), M.cyl([x, 250, z], [x, 333, z], 1.6, 0.4, 6)); return g;
        }, col: C3.white
      },
      { id: 'skytree', at: [2400, 2600], h: 634, year: 2012, name: ['东京晴空塔', '東京スカイツリー', 'Tokyo Skytree'],
        info: ['世界最高的自立式电波塔,底部三角形、往上渐变为圆形;634 谐音古地名“武藏”。', '世界一高い自立式電波塔。足元は三角形、上へ行くほど円形に。634は旧国名「武蔵(むさし)」にちなむ。', 'The world\'s tallest free-standing broadcast tower; 634 reads "Musashi", the old name of the region.'],
        facts: [['高 634 米,2012 年开业', '高さ634m、2012年開業', '634 m, opened 2012'], ['天望回廊 450 米', '天望回廊 450m', 'Tembo Galleria at 450 m']],
        build: (M, x, z) => [M.cyl([x, 0, z], [x, 340, z], 34, 14, 3), M.cyl([x, 0, z], [x, 340, z], 24, 12, 10), M.cyl([x, 340, z], [x, 350, z], 22, 22, 12), M.cyl([x, 350, z], [x, 440, z], 11, 10, 10), M.cyl([x, 440, z], [x, 452, z], 17, 17, 12), M.cyl([x, 452, z], [x, 634, z], 6, 1, 8)], col: [214, 224, 236]
      }
    ]
  },
  {
    id: 'newyork', tz: 'America/New_York', name: ['纽约', 'ニューヨーク', 'New York'], R: 3400, fill: { h: [20, 160], tall: 0.15, col: [170, 162, 152] },
    intro: ['曼哈顿的方格街道:帝国大厦、克莱斯勒大厦、中央公园、世贸中心一号楼和自由女神像。', 'マンハッタンの碁盤の目:エンパイア・ステート、クライスラー、セントラルパーク、ワン・ワールドトレードセンター、自由の女神。', 'Manhattan\'s grid: Empire State, Chrysler, Central Park, One World Trade Center and the Statue of Liberty.'],
    water: [[-3000, -5000, -1150, 4000], [-1150, -5000, 1400, -3300], [1150, -3300, 1800, 4000]],
    parks: [[-420, 1700, 380, 3500]],
    start: { x: 0, z: -400, yaw: 0 },
    marks: [
      { id: 'esb', at: [0, 0], h: 443, year: 1931, name: ['帝国大厦', 'エンパイア・ステート・ビル', 'Empire State Building'],
        info: ['装饰艺术风格的经典摩天楼,1931 年建成,只用了约 13 个月。', 'アール・デコ様式の名作。1931年完成、工期はわずか約13か月。', 'An Art Deco classic, completed in 1931 after only about 13 months of construction.'],
        facts: [['屋顶 381 米,含天线 443 米', '屋上381m、アンテナ込み443m', '381 m roof, 443 m with antenna'], ['102 层', '102階', '102 floors']],
        build: (M, x, z) => [M.box(x, 0, z, 130, 60, 25), M.box(x, 25, z, 70, 50, 240), M.box(x, 265, z, 50, 36, 60), M.box(x, 325, z, 32, 26, 40), M.frustum(x, 365, z, 22, 22, 16, 12, 12), M.cyl([x, 381, z], [x, 443, z], 3, 0.6, 6)], col: [196, 186, 166]
      },
      { id: 'chrysler', at: [520, 650], h: 319, year: 1930, name: ['克莱斯勒大厦', 'クライスラー・ビル', 'Chrysler Building'],
        info: ['尖顶由层层不锈钢拱形组成,像汽车的散热器格栅。', '頂部のステンレス製アーチが重なり、車のラジエーターを思わせる。', 'Its stainless-steel crown of stacked arches echoes a car\'s radiator grille.'],
        facts: [['高 319 米,1930 年建成', '高さ319m、1930年完成', '319 m, completed 1930']],
        build: (M, x, z) => { const g = [M.box(x, 0, z, 60, 60, 60), M.box(x, 60, z, 42, 42, 180)]; for (let i = 0; i < 5; i++) { const p = M.frustum(x, 240 + i * 12, z, 34 - i * 6, 34 - i * 6, 12, 30 - i * 6, 30 - i * 6); p.forEach(f => f.col = C3.steel); g.push(p); } g.push(M.cyl([x, 300, z], [x, 319, z], 2, 0.3, 6)); return g; }, col: [190, 180, 168]
      },
      { id: 'cpark', at: [0, 2600], h: 10, year: 1858, name: ['中央公园', 'セントラルパーク', 'Central Park'],
        info: ['曼哈顿中心的大公园,长约 4 公里、宽约 0.8 公里,有湖、草坪和动物园。', 'マンハッタン中央の大公園。長さ約4km・幅約0.8kmで、湖や芝生、動物園がある。', 'A huge park in the middle of Manhattan, about 4 km long and 0.8 km wide, with lakes, lawns and a zoo.'],
        facts: [['面积 341 公顷', '面積341ヘクタール', '341 hectares'], ['每年约 4200 万人次游客', '年間約4200万人が訪れる', 'About 42 million visits a year']],
        build: (M, x, z) => { const g = []; for (let i = 0; i < 26; i++) { const tx = x - 360 + ((i * 97) % 720), tz = z - 850 + ((i * 211) % 1700); g.push(M.sphere(tx, 14, tz, 12, 10, 12, 6)); } return g; },
        col: [70, 140, 70]
      },
      { id: 'wtc', at: [-700, -2500], h: 541, year: 2014, name: ['世贸中心一号楼', 'ワン・ワールドトレードセンター', 'One World Trade Center'],
        info: ['西半球最高楼,高度 1776 英尺(541 米),纪念美国独立的 1776 年。', '西半球で最も高いビル。高さ1776フィート(541m)は独立宣言の1776年にちなむ。', 'The tallest building in the Western Hemisphere: 1,776 ft (541 m), for the year of US independence.'],
        facts: [['2014 年开放', '2014年オープン', 'Opened 2014'], ['观景台在 100–102 层', '展望台は100〜102階', 'Observatory on floors 100–102']],
        build: (M, x, z) => [M.box(x, 0, z, 62, 62, 56), M.frustum(x, 56, z, 62, 62, 361, 44, 44), M.box(x, 417, z, 44, 44, 10), M.cyl([x, 427, z], [x, 541, z], 2.5, 0.5, 6)], col: C3.glass
      },
      { id: 'liberty', at: [-1700, -3900], h: 93, year: 1886, name: ['自由女神像', '自由の女神像', 'Statue of Liberty'],
        info: ['法国送给美国的礼物,外壳是铜,因氧化变成了青绿色。', 'フランスからアメリカへの贈り物。銅製の外皮が酸化して青緑色になった。', 'A gift from France; its copper skin turned green as it oxidised.'],
        facts: [['连基座高 93 米,1886 年揭幕', '台座込み93m、1886年除幕', '93 m with pedestal, unveiled 1886'], ['右手火炬,左手抱独立宣言', '右手にたいまつ、左手に独立宣言', 'Torch in the right hand, tablet in the left']],
        build: (M, x, z) => {
          const st = [M.frustum(x, 0, z, 120, 120, 4, 120, 120), M.frustum(x, 4, z, 60, 60, 20, 48, 48), M.frustum(x, 24, z, 28, 28, 23, 20, 20)];
          const v = [M.cyl([x, 47, z], [x, 76, z], 6, 3.4, 8), M.sphere(x, 79, z, 2.8, 3.4, 2.8, 8), M.cyl([x + 2.5, 74, z], [x + 4, 88, z], 1.2, 1, 5), M.cyl([x + 4, 88, z], [x + 4, 93, z], 1.6, 0.6, 5), M.box(x - 3.5, 66, z + 2, 2.4, 1.2, 6)];
          v.forEach(p => p.forEach(f => f.col = C3.verd)); return st.concat(v);
        }, col: C3.stone
      }
    ]
  },
  {
    id: 'paris', tz: 'Europe/Paris', name: ['巴黎', 'パリ', 'Paris'], R: 2800, fill: { h: [16, 26], tall: 0, col: [222, 210, 184] },
    intro: ['塞纳河畔:埃菲尔铁塔、凯旋门、卢浮宫金字塔和巴黎圣母院(距离已压缩)。', 'セーヌ川沿い:エッフェル塔、凱旋門、ルーヴルのピラミッド、ノートルダム大聖堂(距離は縮めています)。', 'Along the Seine: Eiffel Tower, Arc de Triomphe, the Louvre pyramid and Notre-Dame (distances compressed).'],
    water: [[-3000, -120, -1100, -20], [-1100, -40, 400, 60], [400, 0, 3000, 100]],
    parks: [[-2100, -900, -1500, -420], [200, 120, 700, 500]],
    start: { x: -1500, z: -1300, yaw: -0.25 },
    marks: [
      { id: 'eiffel', at: [-1800, -320], h: 330, year: 1889, name: ['埃菲尔铁塔', 'エッフェル塔', 'Eiffel Tower'],
        info: ['为 1889 年世界博览会而建的铁塔,用了约 1.8 万个金属零件和 250 万颗铆钉。', '1889年のパリ万博のために建てられた鉄塔。約1万8000個の部材と250万本のリベット。', 'Built for the 1889 World\'s Fair from about 18,000 iron parts and 2.5 million rivets.'],
        facts: [['高 330 米', '高さ330m', '330 m tall'], ['夏天受热会长高约 15 厘米', '夏は熱膨張で約15cm高くなる', 'Grows about 15 cm in summer heat']],
        build: (M, x, z) => {
          const g = []; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => g.push(M.cyl([x + sx * 55, 0, z + sz * 55], [x + sx * 18, 58, z + sz * 18], 9, 6, 4)));
          g.push(M.box(x, 57, z, 70, 70, 6), M.frustum(x, 63, z, 40, 40, 53, 22, 22), M.box(x, 116, z, 30, 30, 4), M.frustum(x, 120, z, 20, 20, 156, 6, 6), M.box(x, 276, z, 8, 8, 5), M.cyl([x, 281, z], [x, 330, z], 1.6, 0.4, 6));
          return g;
        }, col: [120, 96, 72]
      },
      { id: 'arc', at: [-1500, 1250], h: 50, year: 1836, name: ['凯旋门', '凱旋門', 'Arc de Triomphe'],
        info: ['拿破仑下令修建,纪念法军胜利;12 条大道从这里放射出去,香榭丽舍大街是其中之一。', 'ナポレオンが命じて建てた戦勝記念門。12本の大通りが放射状に延び、シャンゼリゼ通りもその一つ。', 'Commissioned by Napoleon; twelve avenues radiate from it, including the Champs-Élysées.'],
        facts: [['高 50 米,1836 年完工', '高さ50m、1836年完成', '50 m, completed 1836']],
        build: (M, x, z) => [M.box(x - 16, 0, z, 13, 22, 30), M.box(x + 16, 0, z, 13, 22, 30), M.box(x, 30, z, 45, 22, 20)], col: C3.stone
      },
      { id: 'louvre', at: [800, 320], h: 22, year: 1989, name: ['卢浮宫', 'ルーヴル美術館', 'Louvre'],
        info: ['世界最大的艺术博物馆之一,收藏《蒙娜丽莎》;玻璃金字塔由贝聿铭设计。', '世界最大級の美術館で「モナ・リザ」を所蔵。ガラスのピラミッドはI・M・ペイの設計。', 'One of the world\'s largest art museums, home of the Mona Lisa; the glass pyramid is by I. M. Pei.'],
        facts: [['金字塔高 21.6 米,1989 年落成', 'ピラミッドの高さ21.6m、1989年完成', 'Pyramid 21.6 m, opened 1989'], ['藏品约 38 万件', '収蔵品 約38万点', 'About 380,000 objects']],
        build: (M, x, z) => { const p = M.frustum(x, 0, z, 35, 35, 21.6, 0, 0); p.forEach(f => f.col = C3.glass); return [p, M.box(x, 0, z + 110, 400, 30, 24), M.box(x - 185, 0, z, 30, 220, 24), M.box(x + 185, 0, z, 30, 220, 24), M.box(x + 60, 0, z - 110, 280, 30, 24)]; }, col: C3.cream
      },
      { id: 'notredame', at: [1800, 40], h: 96, year: 1345, name: ['巴黎圣母院', 'ノートルダム大聖堂', 'Notre-Dame de Paris'],
        info: ['哥特式大教堂,坐落在塞纳河中的西岱岛上;2019 年大火后修复,2024 年重新开放。', 'セーヌ川のシテ島に建つゴシック大聖堂。2019年の火災後に修復され、2024年に再開。', 'A Gothic cathedral on the Île de la Cité; restored after the 2019 fire and reopened in 2024.'],
        facts: [['双塔高 69 米,尖塔 96 米', '双塔69m、尖塔96m', 'Towers 69 m, spire 96 m'], ['始建于 1163 年', '1163年に着工', 'Begun in 1163']],
        build: (M, x, z) => [M.box(x - 10, 0, z, 300, 150, 1), M.box(x + 20, 0, z, 110, 40, 33), M.frustum(x + 20, 33, z, 110, 40, 12, 110, 2), M.box(x - 48, 0, z - 13, 14, 14, 69), M.box(x - 48, 0, z + 13, 14, 14, 69), M.box(x - 48, 0, z, 14, 14, 45), M.cyl([x + 20, 45, z], [x + 20, 96, z], 3, 0.3, 6)], col: C3.stone
      }
    ]
  }
];

const CUI = {
  home: ['🏠 进入室内', '🏠 室内へ', '🏠 Go indoors'],
  title: ['城市漫游', '街めぐり', 'City Walk'], back: ['← 时空漫游', '← 時空めぐり', '← Space-Time Tour'],
  walk: ['🚶 步行', '🚶 歩く', '🚶 Walk'], drone: ['🚁 无人机', '🚁 ドローン', '🚁 Drone'],
  skyLive: ['当地实时', '現地の今', 'Local now'], skyDay: ['☀ 白天', '☀ 昼', '☀ Day'], skyNight: ['🌙 夜晚', '🌙 夜', '🌙 Night'],
  goto: ['飞往', '移動', 'Go to'], speak: ['🔊 朗读', '🔊 読み上げ', '🔊 Read aloud'],
  local: ['当地时间', '現地時間', 'Local time'], height: ['高度', '高さ', 'Height'], built: ['建成', '完成', 'Built'], alt: ['海拔', '高度', 'Altitude'], dist: ['距离', '距離', 'Distance'],
  help: ['拖动看四周 · W A S D / 方向键移动 · Shift 加速 · 无人机模式 Q/E 升降(或滚轮) · 点建筑看介绍',
         'ドラッグで見回す · W A S D / 矢印で移動 · Shift で加速 · ドローンは Q/E(ホイール)で上下 · 建物をタップで解説',
         'Drag to look · WASD / arrows to move · Shift = faster · Drone: Q/E or wheel to climb · Tap a building for info'],
  note: ['示意模型:地标高度为真实数据,街区为随机生成,距离已压缩。', '模式図:ランドマークの高さは実寸、街並みはランダム生成、距離は縮めています。', 'Schematic: landmark heights are real, blocks are random, distances are compressed.'],
  m: ['米', 'm', 'm']
};
