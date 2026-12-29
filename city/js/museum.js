/**
 * city/js/museum.js — 博物馆漫游:阿姆斯特丹国立博物馆、大英博物馆、卢浮宫
 * 依赖:three.min.js、models.js + vehicles.js(人物模型)、museum-art.js(展品)
 * 页面:city/museum.html?m=rijks | british | louvre
 * 结构:每个博物馆是一串沿 x 方向排开的展厅,相邻展厅之间开一道门;展品分两种:
 *   { k:'p' 墙上的画, id, wall:'N/S/E/W', at:0–1, w, h(米,按原作尺寸) } 和 { k:'o' 立体展品, id, x, z, ry, ped 底座高, glass 玻璃罩 }
 *   free:{x,z} 表示画挂在展厅中间的独立墙上(蒙娜丽莎)。每件展品带 n 名称、a 作者/文化、y 年代、d 介绍。
 * 新增展厅或展品:改下面的 MUSEUMS 数据;新的画或文物模型写在 museum-art.js。
 */
(function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), $ = id => document.getElementById(id);
  const MUSEUMS = {
    rijks: { n: '阿姆斯特丹国立博物馆(Rijksmuseum)', city: 'amsterdam', y: 1885, rooms: [
      { n: '大厅 · 荷兰黄金时代的船', w: 16, d: 12, h: 6, wall: 0xe8e2d4, floor: 0xb8b0a0, ex: [
        { k: 'o', id: 'ship', x: 8, z: 6, ry: 0.3, ped: 0.7, glass: true, s: 1, n: '威廉王号战舰模型(William Rex)', a: '荷兰造船工匠', y: '1698 年', d: '荷兰海军 74 门炮战舰的大型模型,长约 3.5 米。17 世纪荷兰是海上强国,阿姆斯特丹港停满了这样的船。' },
        { k: 'o', id: 'delft', x: 3, z: 3, ped: 0.8, glass: true, s: 1, n: '代尔夫特蓝陶郁金香花瓶', a: '代尔夫特陶工', y: '约 1690 年', d: '荷兰人学习中国青花瓷做出的蓝白陶器。塔形花瓶每一层都可以插一枝郁金香。' },
        { k: 'o', id: 'delft', x: 13, z: 3, ped: 0.8, glass: true, s: 1, n: '代尔夫特蓝陶郁金香花瓶', a: '代尔夫特陶工', y: '约 1690 年', d: '郁金香在 17 世纪的荷兰非常昂贵,1637 年还发生过"郁金香狂热"。' }] },
      { n: '荣誉画廊(Gallery of Honour)', w: 30, d: 10, h: 7, wall: 0x5f6f73, floor: 0x8a6a4a, ex: [
        { k: 'p', id: 'milkmaid', wall: 'N', at: 0.2, w: 0.41, h: 0.455, n: '倒牛奶的女仆(Het melkmeisje)', a: '约翰内斯·维米尔', y: '约 1658 年', d: '只有 45.5 × 41 厘米的小画。女仆专心地把牛奶倒进陶碗,窗户的光照在黄色上衣和蓝色围裙上,面包上的光点是维米尔的招牌技法。' },
        { k: 'p', id: 'littlestreet', wall: 'N', at: 0.45, w: 0.44, h: 0.543, n: '小街(Het Straatje)', a: '约翰内斯·维米尔', y: '约 1658 年', d: '维米尔家乡代尔夫特的一条小街,砖墙、门口做针线活的妇人和巷子里的女仆。' },
        { k: 'p', id: 'drinker', wall: 'N', at: 0.72, w: 0.665, h: 0.81, n: '快乐的酒徒(De vrolijke drinker)', a: '弗兰斯·哈尔斯', y: '约 1628–1630 年', d: '哈尔斯用快速、松动的笔触画出人物一瞬间的表情,好像要和看画的人打招呼。' },
        { k: 'p', id: 'bride', wall: 'S', at: 0.5, w: 1.665, h: 1.215, n: '犹太新娘(Het Joodse bruidje)', a: '伦勃朗', y: '约 1665–1669 年', d: '一对夫妇温柔地依偎在一起。梵高看到这幅画后说,愿意用十年寿命换在画前坐两个星期。' }] },
      { n: '夜巡厅(Night Watch Gallery)', w: 16, d: 14, h: 8, wall: 0x4f5f63, floor: 0x8a6a4a, ex: [
        { k: 'p', id: 'nightwatch', wall: 'E', at: 0.5, w: 4.535, h: 3.795, y0: 2.6, n: '夜巡(De Nachtwacht)', a: '伦勃朗', y: '1642 年', d: '阿姆斯特丹民兵队的集体肖像,高 3.8 米、宽 4.5 米。伦勃朗让人物在明暗中走动起来,而不是整齐地排排站。2019 年起博物馆当着观众的面修复它。' }] }] },
    british: { n: '大英博物馆(British Museum)', city: 'london', y: 1753, rooms: [
      { n: '伊丽莎白二世大中庭(Great Court)', w: 18, d: 16, h: 9, wall: 0xf0ece2, floor: 0xd8d2c4, glassroof: true, ex: [] },
      { n: '埃及雕塑馆(4 号厅)', w: 20, d: 12, h: 7, wall: 0xb8a888, floor: 0xa89878, ex: [
        { k: 'o', id: 'rosetta', x: 7, z: 6, ped: 0.75, glass: true, n: '罗塞塔石碑(Rosetta Stone)', a: '古埃及托勒密王朝', y: '公元前 196 年', d: '同一份诏书用三种文字刻写:圣书体、世俗体和古希腊文。1822 年法国学者商博良靠它破译了古埃及象形文字。' },
        { k: 'o', id: 'ramesses', x: 16, z: 6, ry: -Math.PI / 2, ped: 0.3, n: '年轻的门农(拉美西斯二世像)', a: '古埃及新王国', y: '约公元前 1250 年', d: '重约 7 吨的花岗岩半身像,来自底比斯的拉美西斯神庙。石头天然分成红灰两色,工匠巧妙地把头部放在红色部分。' }] },
      { n: '埃及木乃伊(62–63 号厅)', w: 14, d: 10, h: 5.5, wall: 0x3a3a40, floor: 0x7a6a58, ex: [
        { k: 'o', id: 'coffin', x: 4.5, z: 5, ry: Math.PI / 2, ped: 0.3, glass: true, n: '霍尔内杰特夫的内棺(Hornedjitef)', a: '古埃及托勒密王朝', y: '约公元前 240 年', d: '阿蒙神庙祭司的彩绘木棺,脸部贴金。古埃及人相信保存好身体,灵魂才能在来世找到家。' },
        { k: 'o', id: 'coffin', x: 9.5, z: 5, ry: Math.PI / 2, ped: 0.3, glass: true, n: '人形彩绘木棺', a: '古埃及', y: '约公元前 1000 年', d: '棺材上画着保护神和咒语,蓝色、红色和金色在三千年后依然鲜艳。' },
        { k: 'o', id: 'cat', x: 7, z: 8.6, ped: 1.0, glass: true, n: '盖尔-安德森猫(Gayer-Anderson Cat)', a: '古埃及后期', y: '约公元前 600 年', d: '代表猫神巴斯特的青铜坐猫,戴着金耳环和鼻环。古埃及人非常喜爱猫。' }] },
      { n: '中国馆(33 号厅,何鸿卿爵士中国馆)', w: 20, d: 12, h: 6, wall: 0xe6e0d0, floor: 0x9a8268, ex: [
        { k: 'o', id: 'davidvase', x: 4, z: 3, ped: 1.0, glass: true, n: '大维德瓶(David Vases)', a: '元代景德镇', y: '1351 年(至正十一年)', d: '一对青花云龙象耳瓶,瓶颈上有题记写明年代,是研究元青花最重要的标准器。' },
        { k: 'o', id: 'tanghorse', x: 9, z: 3, ped: 1.0, glass: true, n: '唐三彩马', a: '唐代', y: '约 700–750 年', d: '用黄、绿、白三色釉烧成的陪葬陶马,反映了唐代长安丝绸之路上的马匹贸易。' },
        { k: 'o', id: 'ding', x: 14, z: 3, ped: 0.9, glass: true, n: '青铜方鼎', a: '商代晚期', y: '约公元前 1200 年', d: '鼎是祭祀时煮肉盛肉的礼器,表面铸着兽面纹(饕餮纹)。' },
        { k: 'o', id: 'guanyin', x: 10, z: 9.2, ped: 0.6, n: '木雕观音坐像', a: '金代', y: '约 1200 年', d: '"自在观音"的姿势:一条腿盘起,一条腿垂下,神态放松。' },
        { k: 'p', id: 'admonitions', wall: 'N', at: 0.82, w: 2.6, h: 0.25, glass: true, n: '女史箴图(唐代摹本)', a: '传为东晋顾恺之 原作', y: '原作约 4 世纪;摹本约 6–8 世纪', d: '现存最早的中国绢本手卷画之一,画的是宫廷女子应有的品德。因为非常脆弱,真品每年只展出很短时间。' }] },
      { n: '日本馆(92–94 号厅)', w: 16, d: 10, h: 5.5, wall: 0xd8d0c0, floor: 0x8a7a62, ex: [
        { k: 'o', id: 'armour', x: 4, z: 5, ry: Math.PI / 2, ped: 0.2, glass: true, n: '武士铠甲(具足)', a: '日本江户时代', y: '18 世纪', d: '用漆过的铁片和丝绳编成,头盔上有金色的锹形装饰。和平的江户时代,铠甲更多用于仪式。' },
        { k: 'p', id: 'greatwave', wall: 'E', at: 0.35, w: 0.37, h: 0.26, glass: true, n: '神奈川冲浪里', a: '葛饰北斋', y: '约 1831 年', d: '木版画可以印很多张,大英博物馆收藏了其中一张早期印本。巨浪中的小船和远处的富士山,影响了欧洲印象派。' },
        { k: 'p', id: 'ukiyoe', wall: 'E', at: 0.7, w: 0.25, h: 0.37, glass: true, n: '美人画(浮世绘示意)', a: '喜多川歌麿风格', y: '18 世纪末', d: '浮世绘描绘江户的日常生活、美人和演员,是当时的"流行海报"。' },
        { k: 'o', id: 'jomon', x: 11, z: 5, ped: 1.0, glass: true, n: '绳文火焰型陶器(示意)', a: '日本绳文时代', y: '约公元前 3000 年', d: '口沿像燃烧的火焰。绳文陶器是世界上最古老的陶器之一,表面常压有绳子的纹路。' }] }] },
    louvre: { n: '卢浮宫(Musée du Louvre)', city: 'paris', y: 1793, rooms: [
      { n: '拿破仑大厅(玻璃金字塔下)', w: 20, d: 20, h: 8, wall: 0xe8e2d2, floor: 0xd8d0be, pyramid: true, ex: [] },
      { n: '达鲁阶梯', w: 14, d: 14, h: 12, wall: 0xd8d0c0, floor: 0xc8c0b0, stairs: true, ex: [
        { k: 'o', id: 'victory', x: 9.5, z: 7, ry: -Math.PI / 2, ped: 1.8, s: 0.9, n: '萨莫色雷斯的胜利女神(Victoire de Samothrace)', a: '古希腊(希腊化时期)', y: '约公元前 190 年', d: '胜利女神降落在战船的船头,海风把衣裙吹得紧贴身体。头和手臂已经丢失,1863 年在萨莫色雷斯岛发现。' }] },
      { n: '国家厅(Salle des États,711 号厅)', w: 22, d: 16, h: 9, wall: 0x2e4a6a, floor: 0x8a6a4a, ex: [
        { k: 'p', id: 'monalisa', free: { x: 13, z: 8 }, w: 0.53, h: 0.77, glass: true, rope: true, n: '蒙娜丽莎(La Joconde)', a: '列奥纳多·达·芬奇', y: '1503–1519 年', d: '画在杨木板上,只有 77 × 53 厘米。达·芬奇用"晕涂法"让轮廓像烟雾一样柔和,所以她的微笑看起来若有若无。挂在防弹玻璃后面,每天有上万人来看她。' },
        { k: 'p', id: 'cana', wall: 'W', at: 0.5, w: 9.94, h: 6.77, y0: 4.2, n: '迦拿的婚礼(Les Noces de Cana)', a: '保罗·委罗内塞', y: '1563 年', d: '卢浮宫最大的画,宽近 10 米,画了 130 多个人物。它正对着蒙娜丽莎,一大一小。' }] },
      { n: '莫利安厅 · 法国大幅油画', w: 20, d: 12, h: 9, wall: 0x7a2e2e, floor: 0x8a6a4a, ex: [
        { k: 'p', id: 'liberty', wall: 'N', at: 0.3, w: 3.25, h: 2.6, y0: 2.6, n: '自由引导人民(La Liberté guidant le peuple)', a: '欧仁·德拉克洛瓦', y: '1830 年', d: '纪念 1830 年巴黎七月革命。高举三色旗的女性象征"自由",后来成为法国的象征之一。' },
        { k: 'p', id: 'raft', wall: 'S', at: 0.55, w: 7.16, h: 4.91, y0: 3.6, n: '梅杜萨之筏(Le Radeau de la Méduse)', a: '泰奥多尔·籍里柯', y: '1818–1819 年', d: '根据 1816 年梅杜萨号沉船的真实事件画成,幸存者在木筏上看到远方的船,拼命挥手。' }] },
      { n: '米洛斯的维纳斯厅(345 号厅)', w: 14, d: 12, h: 7, wall: 0xc8bfae, floor: 0xb8b0a0, ex: [
        { k: 'o', id: 'venus', x: 7, z: 6, ped: 0, n: '米洛斯的维纳斯(Vénus de Milo)', a: '古希腊(希腊化时期),传为亚历山德罗斯', y: '约公元前 150–125 年', d: '1820 年在爱琴海的米洛斯岛被发现,高约 2 米,用帕罗斯岛大理石雕成。双臂早已丢失,反而让人们不停地想象她原来的样子。' }] }] }
  };
  const id = new URLSearchParams(location.search).get('m') || 'louvre', MU = MUSEUMS[id] || MUSEUMS.louvre;
  $('title').textContent = '🏛 ' + MU.n;
  document.title = MU.n + ' · 城市漫游';
  $('mtabs').innerHTML = Object.entries(MUSEUMS).map(([k, m]) => `<a href="?m=${k}" class="${k === id ? 'on' : ''}">${m.n.split('(')[0]}</a>`).join('');

  /* ---------------- 渲染 ---------------- */
  const canvas = $('c'), renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(); scene.background = new T.Color(0xbcd4e8);
  const camera = new T.PerspectiveCamera(65, 1, 0.05, 500);
  scene.add(new T.HemisphereLight(0xffffff, 0xa89a80, 0.95), new T.AmbientLight(0xffffff, 0.25));
  const sun = new T.DirectionalLight(0xffffff, 0.6); sun.position.set(10, 30, 20); scene.add(sun);
  const LM = {}; const lam = (c, o) => { o = o || {}; const k = c + JSON.stringify(o); return LM[k] || (LM[k] = new T.MeshLambertMaterial({ color: c, transparent: !!o.op, opacity: o.op ?? 1, side: o.ds ? T.DoubleSide : T.FrontSide, map: o.map || null, depthWrite: !o.op })); };
  const box = (x0, y0, z0, w, h, d, c, o) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), lam(c, o)); m.position.set(x0 + w / 2, y0 + h / 2, z0 + d / 2); return m; };

  /* ---------------- 搭建展厅 ---------------- */
  const walls = [], solids = [], items = [], ceilings = [], roomsAt = [], crowd = [], people = [];
  const DMAX = Math.max(...MU.rooms.map(r => r.d));
  let X = 0;
  const DOOR = 3.2, DH = 4.2;
  function wallSeg(x0, z0, x1, z1, h, c, gap) {   // gap = [中心, 宽, 高]
    const along = x1 !== x0 ? 'x' : 'z', L = along === 'x' ? x1 - x0 : z1 - z0;
    const piece = (a, b, y0, y1, col) => { if (b - a < 0.01) return; const m = along === 'x' ? box(x0 + a, y0, z0 - 0.15, b - a, y1 - y0, 0.3, c) : box(x0 - 0.15, y0, z0 + a, 0.3, y1 - y0, b - a, c); scene.add(m); if (col) walls.push(along === 'x' ? [x0 + a, z0, x0 + b, z0] : [x0, z0 + a, x0, z0 + b]); };
    if (!gap) piece(0, L, 0, h, true);
    else { const a = gap[0] - gap[1] / 2, b = gap[0] + gap[1] / 2; piece(0, a, 0, h, true); piece(b, L, 0, h, true); piece(a, b, gap[2], h, false);
      // 门框
      const fr = along === 'x' ? [box(x0 + a - 0.15, 0, z0 - 0.2, 0.15, gap[2], 0.4, 0xc8b890), box(x0 + b, 0, z0 - 0.2, 0.15, gap[2], 0.4, 0xc8b890)] : [box(x0 - 0.2, 0, z0 + a - 0.15, 0.4, gap[2], 0.15, 0xc8b890), box(x0 - 0.2, 0, z0 + b, 0.4, gap[2], 0.15, 0xc8b890)]; fr.forEach(m => scene.add(m)); }
  }
  function plaque(text, w) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#222'; g.font = 'bold 30px sans-serif'; g.fillText(text[0].slice(0, 18), 14, 40); g.font = '22px sans-serif'; g.fillStyle = '#555'; g.fillText(text[1].slice(0, 30), 14, 78); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(w || 0.36, (w || 0.36) * 96 / 512), lam(0xffffff, { map: t })); }
  MU.rooms.forEach((R, i) => {
    const z0 = (DMAX - R.d) / 2, x0 = X; R.x0 = x0; R.z0 = z0; roomsAt.push(R);
    // 地板(拼花木地板或石材)
    const fc = document.createElement('canvas'); fc.width = fc.height = 256; const fg = fc.getContext('2d'), base = new T.Color(R.floor);
    fg.fillStyle = '#' + base.getHexString(); fg.fillRect(0, 0, 256, 256); for (let k = 0; k < 64; k++) { fg.fillStyle = `rgba(0,0,0,${0.04 + (k * 37 % 10) / 120})`; const a = k % 8, b = Math.floor(k / 8); fg.fillRect(a * 32, b * 32, 31, 31); }
    const ft = new T.CanvasTexture(fc); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(R.w / 4, R.d / 4); ft.colorSpace = T.SRGBColorSpace;
    const floor = new T.Mesh(new T.PlaneGeometry(R.w, R.d), new T.MeshLambertMaterial({ map: ft })); floor.rotation.x = -Math.PI / 2; floor.position.set(x0 + R.w / 2, 0, z0 + R.d / 2); scene.add(floor);
    // 墙:北、南、西(第一间)、东(和下一间共用,开门)
    wallSeg(x0, z0, x0 + R.w, z0, R.h, R.wall); wallSeg(x0, z0 + R.d, x0 + R.w, z0 + R.d, R.h, R.wall);
    if (i === 0) wallSeg(x0, z0, x0, z0 + R.d, R.h, R.wall);
    const nx = MU.rooms[i + 1];
    if (nx) { const za = Math.min(z0, (DMAX - nx.d) / 2), zb = Math.max(z0 + R.d, (DMAX + nx.d) / 2); wallSeg(x0 + R.w, za, x0 + R.w, zb, Math.max(R.h, nx.h), R.wall, [DMAX / 2 - za, DOOR, DH]); }
    else wallSeg(x0 + R.w, z0, x0 + R.w, z0 + R.d, R.h, R.wall);
    // 踢脚线和墙顶装饰线
    scene.add(box(x0, 0, z0 + 0.15, R.w, 0.18, 0.04, 0x3a3028), box(x0, 0, z0 + R.d - 0.19, R.w, 0.18, 0.04, 0x3a3028), box(x0, R.h - 0.3, z0 + 0.15, R.w, 0.3, 0.1, 0xf2ead6), box(x0, R.h - 0.3, z0 + R.d - 0.25, R.w, 0.3, 0.1, 0xf2ead6));
    // 天花板 / 玻璃金字塔 / 玻璃屋顶
    if (R.pyramid) {
      const pg = new T.ConeGeometry(R.w * 0.55, R.h * 0.9, 4, 1, true); pg.rotateY(Math.PI / 4);
      const pyr = new T.Mesh(pg, lam(0xbfe0f5, { op: 0.28, ds: true })); pyr.position.set(x0 + R.w / 2, R.h + R.h * 0.45, z0 + R.d / 2); scene.add(pyr);
      const wire = new T.LineSegments(new T.WireframeGeometry(new T.ConeGeometry(R.w * 0.55, R.h * 0.9, 4, 6, true).rotateY(Math.PI / 4)), new T.LineBasicMaterial({ color: 0x8a96a0 })); wire.position.copy(pyr.position); scene.add(wire);
      const hs = R.w * 0.55 / Math.SQRT2, ex = R.w / 2 - hs, ez = R.d / 2 - hs; [[0, 0, R.w, ez], [0, R.d - ez, R.w, ez], [0, ez, ex, R.d - 2 * ez], [R.w - ex, ez, ex, R.d - 2 * ez]].forEach(([a, b, w, d]) => { const c = box(x0 + a, R.h, z0 + b, w, 0.3, d, 0xe8e2d2); scene.add(c); ceilings.push(c); });
      // 螺旋楼梯中柱(示意)
      scene.add(box(x0 + R.w / 2 - 0.3, 0, z0 + R.d / 2 - 0.3, 0.6, R.h, 0.6, 0xd8d0c0)); solids.push([x0 + R.w / 2 - 0.5, z0 + R.d / 2 - 0.5, x0 + R.w / 2 + 0.5, z0 + R.d / 2 + 0.5]);
      for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 4, st = box(0, 0, 0, 1.6, 0.08, 0.5, 0xe8e2d2); st.position.set(x0 + R.w / 2 + Math.cos(a) * 1.1, k * (R.h / 30), z0 + R.d / 2 + Math.sin(a) * 1.1); st.rotation.y = -a; scene.add(st); }
    } else if (R.glassroof) {
      const gr = new T.Mesh(new T.PlaneGeometry(R.w, R.d), lam(0xd8ecf8, { op: 0.35, ds: true })); gr.rotation.x = Math.PI / 2; gr.position.set(x0 + R.w / 2, R.h, z0 + R.d / 2); scene.add(gr);
      const grid = new T.GridHelper(R.w, 18, 0x8a96a0, 0x8a96a0); grid.position.set(x0 + R.w / 2, R.h - 0.02, z0 + R.d / 2); grid.scale.z = R.d / R.w; scene.add(grid);
      // 中间的圆形阅览室
      const rr = new T.Mesh(new T.CylinderGeometry(4, 4, R.h - 1, 32), lam(0xe8e2d2)); rr.position.set(x0 + R.w / 2, (R.h - 1) / 2, z0 + R.d / 2); scene.add(rr); solids.push([x0 + R.w / 2 - 4.2, z0 + R.d / 2 - 4.2, x0 + R.w / 2 + 4.2, z0 + R.d / 2 + 4.2]);
      rr.userData.item = { n: '圆形阅览室(Reading Room)', a: '西德尼·斯默克 设计', y: '1857 年', d: '马克思、孙中山、甘地等人都曾在这里读书。2000 年大中庭加上了玻璃屋顶,成为欧洲最大的有顶广场。' }; items.push(rr);
    } else { const c = box(x0, R.h, z0, R.w, 0.2, R.d, 0xf4f0e6); scene.add(c); ceilings.push(c); }
    if (R.stairs) {   // 达鲁阶梯:台阶从门口向东升起,胜利女神站在顶端平台
      for (let k = 0; k < 10; k++) { const st = box(x0 + 3 + k * 0.45, 0, z0 + 3, 0.45, (k + 1) * 0.18, R.d - 6, 0xd8d0c0); scene.add(st); }
      scene.add(box(x0 + 7.5, 0, z0 + 3, R.w - 7.5, 1.8, R.d - 6, 0xd0c8b8));
      R.stairY = (x, z) => (z > z0 + 3 && z < z0 + R.d - 3 && x > x0 + 3) ? Math.min(1.8, Math.ceil((x - x0 - 3) / 0.45) * 0.18) : 0;
    }
    // 灯
    for (let k = 0; k < Math.ceil(R.w / 8); k++) { const l = new T.PointLight(0xfff6e6, 0.7, 18, 1.5); l.position.set(x0 + 4 + k * 8, R.h - 1, z0 + R.d / 2); scene.add(l); }
    // 展品
    R.ex.forEach(e => (e.k === 'p' ? addPainting : addObject)(R, e));
    X += R.w;
  });
  function addPainting(R, e) {
    const tex = MuseumArt.paint(e.id, e.w, e.h), g = new T.Group();
    const frameT = Math.max(0.04, Math.min(0.25, e.w * 0.06)), fc = e.id === 'monalisa' ? 0x5a3a20 : 0xb08a3a;
    g.add(new T.Mesh(new T.BoxGeometry(e.w + frameT * 2, e.h + frameT * 2, 0.06), new T.MeshPhongMaterial({ color: fc, shininess: 60, specular: 0x553311 })));
    const canvasM = new T.Mesh(new T.PlaneGeometry(e.w, e.h), new T.MeshLambertMaterial({ map: tex })); canvasM.position.z = 0.032; g.add(canvasM);
    if (e.glass) { const gl = new T.Mesh(new T.PlaneGeometry(e.w + frameT * 2, e.h + frameT * 2), lam(0xd8ecf8, { op: 0.12 })); gl.position.z = 0.07; g.add(gl); }
    const pl = plaque([e.n.split('(')[0], e.a + ' · ' + e.y]); pl.position.set(e.w / 2 + frameT + 0.3, -e.h / 2 + 0.05, 0.035); if (e.w > 3) pl.position.set(0, -e.h / 2 - frameT - 0.2, 0.035); g.add(pl);
    const cy = e.y0 || 1.55;
    if (e.free) {   // 展厅中央的独立墙(蒙娜丽莎)
      const fx = R.x0 + e.free.x, fz = R.z0 + e.free.z, fw = box(fx - 0.3, 0, fz - 3, 0.6, 4.2, 6, 0x3a5670); scene.add(fw); solids.push([fx - 0.35, fz - 3.05, fx + 0.35, fz + 3.05]);
      g.position.set(fx - 0.33, cy, fz); g.rotation.y = -Math.PI / 2;
      const glass = box(fx - 0.55, cy - 0.7, fz - 0.7, 0.18, 1.4, 1.4, 0xd8ecf8, { op: 0.15 }); scene.add(glass);
      if (e.rope) {   // 半圆形围栏 + 围观的人群
        const rx = fx - 3.2; for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + k / 8 * Math.PI, px = fx - 0.3 - Math.cos(a) * 2.9, pz = fz + Math.sin(a) * 2.9; const post = new T.Mesh(new T.CylinderGeometry(0.03, 0.05, 1.0, 10), new T.MeshPhongMaterial({ color: 0xc8a040, shininess: 100 })); post.position.set(px, 0.5, pz); scene.add(post); }
        const rope = new T.Mesh(new T.TorusGeometry(2.9, 0.03, 6, 40, Math.PI), lam(0x8a1a1a)); rope.rotation.set(Math.PI / 2, 0, Math.PI / 2); rope.position.set(fx - 0.3, 0.85, fz); scene.add(rope);
        walls.push([fx - 0.3, fz - 2.9, rx + 0.1, fz - 1.6], [rx + 0.1, fz - 1.6, rx + 0.1, fz + 1.6], [rx + 0.1, fz + 1.6, fx - 0.3, fz + 2.9]);
        for (let k = 0; k < 10; k++) { const side = k % 2 ? 1 : -1, a = (0.45 + Math.floor(k / 2) * 0.22) * side, r = 3.5 + (k % 3) * 0.6; crowd.push({ x: fx - 0.3 - Math.cos(a) * r, z: fz + Math.sin(a) * r, face: [fx, fz], phone: k % 3 === 0 }); }
      }
    } else {
      const { x0, z0, w, d } = R, off = 0.16;
      if (e.wall === 'N') { g.position.set(x0 + e.at * w, cy, z0 + off); }
      else if (e.wall === 'S') { g.position.set(x0 + e.at * w, cy, z0 + d - off); g.rotation.y = Math.PI; }
      else if (e.wall === 'W') { g.position.set(x0 + off, cy, z0 + e.at * d); g.rotation.y = Math.PI / 2; }
      else { g.position.set(x0 + w - off, cy, z0 + e.at * d); g.rotation.y = -Math.PI / 2; }
    }
    scene.add(g); g.userData.item = e; items.push(g);
  }
  function addObject(R, e) {
    const g = new T.Group(), o = MuseumArt.obj(e.id); if (e.s) o.scale.setScalar(e.s);
    const bb = new T.Box3().setFromObject(o), sz = bb.getSize(V()), ped = e.ped ?? 0.8;
    if (ped > 0) { const pw = Math.max(sz.x, sz.z) + 0.4; g.add(box(-pw / 2, 0, -pw / 2, pw, ped, pw, 0xf2efe8)); }
    o.position.y = ped - bb.min.y; g.add(o);
    if (e.glass) { const gw = Math.max(sz.x, sz.z) + 0.3, gc = new T.Mesh(new T.BoxGeometry(gw, sz.y + 0.2, gw), lam(0xd8ecf8, { op: 0.13 })); gc.position.y = ped + (sz.y + 0.2) / 2; g.add(gc); }
    const pl = plaque([e.n.split('(')[0], e.a + ' · ' + e.y], 0.5); pl.rotation.x = -0.6; pl.position.set(0, Math.max(0.9, ped) * 0.95, Math.max(sz.x, sz.z) / 2 + 0.25); if (ped < 0.5) { pl.position.y = 0.9; }
    g.add(pl);
    g.position.set(R.x0 + e.x, 0, R.z0 + e.z); g.rotation.y = e.ry || 0; scene.add(g);
    const half = Math.max(sz.x, sz.z) / 2 + 0.35; solids.push([g.position.x - half, g.position.z - half, g.position.x + half, g.position.z + half]);
    g.userData.item = e; items.push(g);
  }

  /* ---------------- 参观的人 ---------------- */
  const SUITS = [0xe57373, 0x64b5f6, 0x81c784, 0xffb74d, 0xba68c8, 0x4db6ac, 0xf06292, 0x90a4ae, 0xffffff];
  function addPeople() {
    crowd.forEach((c, k) => { const p = CityModels.crew({ suit: SUITS[k % SUITS.length], kid: k % 5 === 0 }); p.position.set(c.x, 0, c.z); p.rotation.y = Math.atan2(c.face[0] - c.x, c.face[1] - c.z); if (c.phone) { p.userData.armR.rotation.x = -1.6; p.userData.elbowR.rotation.x = -0.6; } scene.add(p); people.push({ p, still: true }); });
    MU.rooms.forEach((R, i) => { for (let k = 0; k < 2; k++) { const p = CityModels.crew({ suit: SUITS[(i * 3 + k) % SUITS.length], kid: (i + k) % 3 === 0 }); const z = k ? R.z0 + R.d - 1.3 : R.z0 + 1.3; p.position.set(R.x0 + 2 + k * 3, 0, z); scene.add(p); people.push({ p, R, z, dir: k % 2 ? 1 : -1, t: k * 2 }); } });
  }
  addPeople();

  /* ---------------- 碰撞 ---------------- */
  function segDist(px, pz, s) { const [x0, z0, x1, z1] = s, dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz; let t = L2 ? ((px - x0) * dx + (pz - z0) * dz) / L2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - x0 - t * dx, pz - z0 - t * dz); }
  function blocked(x, z, r) { for (const s of walls) if (segDist(x, z, s) < r) return true; for (const b of solids) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return true; return false; }
  const roomOf = x => roomsAt.find(R => x >= R.x0 && x < R.x0 + R.w) || roomsAt[0];
  const floorY = (x, z) => { const R = roomOf(x); return R.stairY ? R.stairY(x, z) : 0; };

  /* ---------------- 玩家与视角 ---------------- */
  const P = { x: 2.5, z: DMAX / 2, y: 0, yaw: Math.PI / 2, pitch: 0, walk: 0 };
  const me = CityModels.crew({ suit: 0xffffff }); me.scale.setScalar(0.92); scene.add(me);
  const keys = {}; let view = 'first';
  const orbit = { th: 0.6, ph: 0.85, r: 30, tx: X / 2, ty: 2, tz: DMAX / 2 };
  const KM = { ArrowUp: 'f', w: 'f', W: 'f', ArrowDown: 'b', s: 'b', S: 'b', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
  addEventListener('keydown', e => { if (KM[e.key]) { keys[KM[e.key]] = true; e.preventDefault(); } if (e.key === 'v' || e.key === 'V') { const vs = ['first', 'follow', 'god']; setView(vs[(vs.indexOf(view) + 1) % 3]); } });
  addEventListener('keyup', e => { if (KM[e.key]) keys[KM[e.key]] = false; });
  document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k; b.onpointerdown = e => { keys[k] = true; e.preventDefault(); }; ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, () => keys[k] = false)); });
  function setView(v) { view = v; document.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); ceilings.forEach(c => c.visible = v !== 'god'); if (v === 'god') { orbit.tx = P.x; orbit.tz = P.z; } }
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => setView(b.dataset.v));
  // 展厅导航
  $('rooms').innerHTML = MU.rooms.map((R, i) => `<button data-r="${i}">${i + 1}. ${R.n.split('(')[0]}</button>`).join('');
  $('rooms').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const R = MU.rooms[+b.dataset.r]; P.x = R.x0 + 1.5; P.z = DMAX / 2; P.yaw = Math.PI / 2; if (view === 'god') { orbit.tx = R.x0 + R.w / 2; } });

  /* ---------------- 点击展品 ---------------- */
  const ray = new T.Raycaster(), mouse = new T.Vector2();
  function pick(ev) { const r = canvas.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(items, true)[0]; if (!h || (view !== 'god' && h.distance > 14)) return null; let o = h.object; while (o && !o.userData.item) o = o.parent; return o && o.userData.item; }
  function showItem(e) {
    $('cardin').innerHTML = `<button class="x">✕</button><h3>${e.n}</h3><p><b>${e.a}</b> · ${e.y}${e.w ? ` · ${(e.h * 100).toFixed(0)} × ${(e.w * 100).toFixed(0)} 厘米` : ''}</p><p>${e.d}</p><div class="row"><button id="say">🔊 语音讲解</button></div><small>${e.k === 'p' ? '画面是本站程序画的示意图,不是原作照片;尺寸按原作比例。' : '模型为本站程序建模的示意。'}</small>`;
    $('card').hidden = false; $('say').onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(e.n.split('(')[0] + '。' + e.a + ',' + e.y + '。' + e.d); u.lang = 'zh-CN'; speechSynthesis.speak(u); } catch (er) {} };
  }
  $('card').onclick = e => { if (e.target.id === 'card' || e.target.classList.contains('x')) { $('card').hidden = true; try { speechSynthesis.cancel(); } catch (er) {} } };
  let drag = null;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, m: 0 }; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; drag.m += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
    if (view === 'god') { orbit.th -= (e.movementX || 0) * 0.006; orbit.ph = Math.max(0.15, Math.min(1.45, orbit.ph - (e.movementY || 0) * 0.006)); } else { P.yaw -= (e.movementX || 0) * 0.005; P.pitch = Math.max(-1.1, Math.min(1.1, P.pitch - (e.movementY || 0) * 0.004)); } });
  canvas.addEventListener('pointerup', e => { if (drag && drag.m < 6) { const it = pick(e); if (it) showItem(it); } drag = null; });
  canvas.addEventListener('wheel', e => { if (view === 'god') orbit.r = Math.max(8, Math.min(90, orbit.r * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });

  /* ---------------- 主循环 ---------------- */
  let last = performance.now(), curRoom = -1, toastT = null;
  function toast(s, ms) { const e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms || 2600); }
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const fw = (keys.f ? 1 : 0) - (keys.b ? 1 : 0), tr = (keys.l ? 1 : 0) - (keys.r ? 1 : 0);
    P.yaw += tr * dt * 1.9;
    if (fw) { const sp = 2.0 * dt * fw, nx = P.x + Math.sin(P.yaw) * sp, nz = P.z + Math.cos(P.yaw) * sp; if (!blocked(nx, nz, 0.3)) { P.x = nx; P.z = nz; } else if (!blocked(nx, P.z, 0.3)) P.x = nx; else if (!blocked(P.x, nz, 0.3)) P.z = nz; P.walk += dt * 8; } else P.walk = 0;
    P.y += (floorY(P.x, P.z) - P.y) * Math.min(1, dt * 10);
    me.position.set(P.x, P.y, P.z); me.rotation.y = P.yaw; CityModels.walkCrew(me, P.walk, P.walk ? 0.5 : 0); me.visible = view !== 'first';
    const ri = roomsAt.indexOf(roomOf(P.x)); if (ri !== curRoom) { curRoom = ri; toast('📍 ' + MU.rooms[ri].n, 2200); document.querySelectorAll('[data-r]').forEach((b, k) => b.classList.toggle('on', k === ri)); }
    // 走动的参观者
    people.forEach(q => { if (q.still) return; q.t += dt; const R = q.R, nx = q.p.position.x + q.dir * dt * 0.7; if (nx < R.x0 + 1.2 || nx > R.x0 + R.w - 1.2 || blocked(nx, q.z, 0.3) || Math.hypot(nx - P.x, q.z - P.z) < 1.0 && (nx - P.x) * q.dir < 0) { q.dir *= -1; } else q.p.position.x = nx; q.p.position.y = floorY(q.p.position.x, q.z); q.p.rotation.y = q.dir > 0 ? Math.PI / 2 : -Math.PI / 2; CityModels.walkCrew(q.p, q.t * 6, 0.45); });
    if (view === 'god') { camera.position.set(orbit.tx + orbit.r * Math.sin(orbit.ph) * Math.sin(orbit.th), orbit.ty + orbit.r * Math.cos(orbit.ph), orbit.tz + orbit.r * Math.sin(orbit.ph) * Math.cos(orbit.th)); camera.lookAt(orbit.tx, orbit.ty, orbit.tz); }
    else {
      const ey = P.y + 1.6, fx = Math.sin(P.yaw) * Math.cos(P.pitch), fy = Math.sin(P.pitch), fz = Math.cos(P.yaw) * Math.cos(P.pitch);
      if (view === 'first') { camera.position.set(P.x, ey, P.z); camera.lookAt(P.x + fx, ey + fy, P.z + fz); }
      else { let back = 2.6; while (back > 0.5 && blocked(P.x - Math.sin(P.yaw) * back, P.z - Math.cos(P.yaw) * back, 0.1)) back -= 0.2; camera.position.set(P.x - Math.sin(P.yaw) * back, ey + 0.6, P.z - Math.cos(P.yaw) * back); camera.lookAt(P.x + fx * 2, ey + fy * 2, P.z + fz * 2); }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  setView('first'); requestAnimationFrame(frame);
  toast('欢迎来到' + MU.n + '!WASD 走动,点击展品看介绍', 3500);
  window.Museum = { P, setView, MU, orbit, pick: (x, y) => { const r = pick({ clientX: x, clientY: y }); return r && r.n; } };
})();
