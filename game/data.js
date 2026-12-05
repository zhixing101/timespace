/**
 * game/data.js — 二战角色扮演游戏的数据:场景、阵营、载具、单位、18 个任务(中/日/英)
 * 依赖:无。提供(全局):SCEN, FAC, BRANCH, VEH, ET, MISSIONS
 * 说明:任务按真实历史事件改编,游戏玩法为简化的街机式模拟,无血腥画面。
 */
const SCEN = [
  { id: 'eu', t: ['欧洲战场', '欧州戦線', 'European Theatre'], d: ['1940–1945 · 英伦空战、大西洋、诺曼底、阿登', '1940–1945 · バトル・オブ・ブリテン、大西洋、ノルマンディー、アルデンヌ', '1940–1945 · Battle of Britain, Atlantic, Normandy, Ardennes'], ico: '🌍', sides: { A: 'ALL', B: 'GER' } },
  { id: 'ru', t: ['苏德战场', '独ソ戦線', 'Eastern Front'], d: ['1941–1945 · 巴巴罗萨、塞瓦斯托波尔、库尔斯克', '1941–1945 · バルバロッサ、セヴァストポリ、クルスク', '1941–1945 · Barbarossa, Sevastopol, Kursk'], ico: '❄️', sides: { A: 'SOV', B: 'GER' } },
  { id: 'pac', t: ['太平洋战场', '太平洋戦線', 'Pacific Theatre'], d: ['1941–1945 · 珍珠港、香港、中途岛、马里亚纳、硫磺岛', '1941–1945 · 真珠湾、香港、ミッドウェー、マリアナ、硫黄島', '1941–1945 · Pearl Harbor, Hong Kong, Midway, Marianas, Iwo Jima'], ico: '🌊', sides: { A: 'USA', B: 'JPN' } }
];
const FAC = {
  ALL: { n: ['盟军(英美)', '連合軍(英米)', 'Allies (UK/US)'], c: '#7aa65e', d: '#3f6a2f' },
  GER: { n: ['德国', 'ドイツ', 'Germany'], c: '#9ba2ad', d: '#4a505a' },
  SOV: { n: ['苏联', 'ソ連', 'Soviet Union'], c: '#c4553f', d: '#7a2a1f' },
  USA: { n: ['美国', 'アメリカ', 'United States'], c: '#5d8fc4', d: '#2c527f' },
  JPN: { n: ['日本', '日本', 'Japan'], c: '#efe9da', d: '#a5322b' }
};
const BRANCH = { army: { ico: '🛡️', n: ['陆军', '陸軍', 'Army'] }, navy: { ico: '⚓', n: ['海军', '海軍', 'Navy'] }, air: { ico: '✈️', n: ['空军', '空軍', 'Air Force'] } };

// ---------- 武器模板 ----------
const WP = (n, kind, dmg, cd, range, bs, hits, o) => Object.assign({ n, kind, dmg, cd, range, bs, hits }, o || {});
const W = {
  gun75: WP(['75毫米炮', '75mm砲', '75mm gun'], 'shell', 38, 1.7, 600, 520, 'surf'),
  gun76: WP(['76毫米炮', '76mm砲', '76mm gun'], 'shell', 42, 1.6, 600, 540, 'surf'),
  gun88: WP(['88毫米炮', '88mm砲', '88mm gun'], 'shell', 52, 2.0, 640, 600, 'surf'),
  gun47: WP(['47毫米炮', '47mm砲', '47mm gun'], 'shell', 22, 1.5, 520, 500, 'surf'),
  mg: WP(['机枪', '機関銃', 'Machine gun'], 'mg', 2.6, 0.09, 380, 620, 'both', { spread: 0.09 }),
  mgp: WP(['机枪', '機関銃', 'Machine guns'], 'mg', 3.6, 0.08, 420, 700, 'both', { spread: 0.05 }),
  can20: WP(['20毫米机炮', '20mm機関砲', '20mm cannon'], 'mg', 8, 0.30, 420, 720, 'both', { spread: 0.04 }),
  rocket: WP(['火箭弹', 'ロケット弾', 'Rockets'], 'rocket', 40, 1.0, 520, 420, 'surf', { splash: 40 }),
  bomb: WP(['炸弹', '爆弾', 'Bombs'], 'bomb', 55, 1.4, 0, 0, 'surf', { splash: 60 }),
  torp: WP(['鱼雷', '魚雷', 'Torpedo'], 'torp', 90, 2.8, 900, 120, 'surf', { splash: 20 }),
  dc: WP(['深水炸弹', '爆雷', 'Depth charges'], 'dc', 70, 1.6, 0, 0, 'sub', { splash: 70 }),
  g5in: WP(['127毫米舰炮', '127mm砲', '5-inch guns'], 'shell', 24, 1.2, 760, 520, 'surf'),
  g6in: WP(['152毫米舰炮', '152mm砲', '6-inch guns'], 'shell', 32, 1.6, 900, 540, 'surf'),
  g18in: WP(['460毫米主炮', '46cm主砲', '46cm main guns'], 'shell', 60, 3.0, 1000, 560, 'surf', { splash: 40 }),
  deck: WP(['甲板炮', '甲板砲', 'Deck gun'], 'shell', 16, 1.2, 600, 480, 'surf'),
  aa: WP(['高射炮', '高角砲', 'AA guns'], 'mg', 4.5, 0.10, 520, 560, 'air', { spread: 0.06, auto: true }),
  strike: WP(['出动攻击机', '攻撃隊発進', 'Launch strike'], 'launchS', 0, 12, 0, 0, 'none'),
  cap: WP(['出动战斗机', '戦闘機発進', 'Launch fighters'], 'launchF', 0, 18, 0, 0, 'none')
};
// ---------- 玩家载具 ----------
const VEH = {
  sherman: { n: ['M4 谢尔曼坦克', 'M4シャーマン戦車', 'M4 Sherman tank'], kind: 'tank', hp: 130, spd: 44, turn: 1.5, r: 17, zoom: 0.72, camH: 26, w1: W.gun75, w2: W.mg, sp: { k: 'repair', n: 2 } },
  panther: { n: ['豹式坦克', 'パンター戦車', 'Panther tank'], kind: 'tank', hp: 160, spd: 42, turn: 1.4, r: 18, zoom: 0.72, camH: 26, w1: W.gun75, w2: W.mg, sp: { k: 'repair', n: 2 } },
  tiger: { n: ['虎式坦克', 'ティーガー戦車', 'Tiger tank'], kind: 'tank', hp: 200, spd: 32, turn: 1.1, r: 20, zoom: 0.72, camH: 28, w1: W.gun88, w2: W.mg, sp: { k: 'repair', n: 2 } },
  t34: { n: ['T-34/85 坦克', 'T-34/85戦車', 'T-34/85 tank'], kind: 'tank', hp: 140, spd: 50, turn: 1.6, r: 17, zoom: 0.72, camH: 24, w1: W.gun76, w2: W.mg, sp: { k: 'repair', n: 2 } },
  hago: { n: ['95式轻战车', '九五式軽戦車', 'Type 95 Ha-Go'], kind: 'tank', hp: 90, spd: 48, turn: 1.7, r: 15, zoom: 0.72, camH: 22, w1: W.gun47, w2: W.mg, sp: { k: 'repair', n: 2 } },
  spitfire: { n: ['喷火式战斗机', 'スピットファイア', 'Spitfire'], kind: 'plane', hp: 112, spd: 150, vmax: 250, turn: 2.0, r: 11, zoom: 0.5, camH: 110, w1: W.mgp, w2: W.can20, sp: { k: 'boost', n: 99 } },
  fw190: { n: ['Fw 190 战斗机', 'Fw190戦闘機', 'Focke-Wulf Fw 190'], kind: 'plane', hp: 125, spd: 150, vmax: 250, turn: 1.9, r: 11, zoom: 0.5, camH: 110, w1: W.mgp, w2: W.can20, sp: { k: 'boost', n: 99 } },
  il2: { n: ['伊尔-2 强击机', 'Il-2襲撃機', 'Il-2 Sturmovik'], kind: 'plane', hp: 212, spd: 120, vmax: 200, turn: 1.4, r: 13, zoom: 0.5, camH: 110, w1: W.can20, w2: W.rocket, sp: { k: 'boost', n: 99 } },
  ju87: { n: ['Ju 87 俯冲轰炸机', 'Ju87急降下爆撃機', 'Ju 87 Stuka'], kind: 'plane', hp: 137, spd: 120, vmax: 190, turn: 1.4, r: 13, zoom: 0.5, camH: 110, w1: W.mg, w2: W.bomb, sp: { k: 'boost', n: 99 } },
  hellcat: { n: ['F6F 地狱猫战斗机', 'F6Fヘルキャット', 'F6F Hellcat'], kind: 'plane', hp: 150, spd: 150, vmax: 245, turn: 1.9, r: 12, zoom: 0.5, camH: 110, w1: W.mgp, w2: W.rocket, sp: { k: 'boost', n: 99 } },
  zero: { n: ['零式战斗机', 'ゼロ戦', 'A6M Zero'], kind: 'plane', hp: 100, spd: 155, vmax: 255, turn: 2.3, r: 11, zoom: 0.5, camH: 110, w1: W.can20, w2: W.bomb, sp: { k: 'boost', n: 99 } },
  destroyer: { n: ['驱逐舰(护航)', '駆逐艦(護衛)', 'Escort destroyer'], kind: 'ship', hp: 160, spd: 40, turn: 0.55, r: 24, zoom: 0.55, camH: 40, w1: W.g5in, w2: W.dc, sp: { k: 'repair', n: 2 } },
  uboat: { n: ['U 型潜艇(VII 型)', 'Uボート(VII型)', 'U-boat (Type VII)'], kind: 'sub', hp: 110, spd: 38, turn: 0.6, r: 18, zoom: 0.6, camH: 8, w1: W.torp, w2: W.deck, sp: { k: 'dive', n: 99 } },
  sboat: { n: ['S 艇(鱼雷快艇)', 'Sボート(魚雷艇)', 'S-boat torpedo boat'], kind: 'ship', hp: 80, spd: 95, turn: 1.1, r: 14, zoom: 0.6, camH: 12, w1: W.torp, w2: W.can20, sp: { k: 'boost', n: 99 } },
  cruiser: { n: ['“莫洛托夫”号巡洋舰', '巡洋艦「モロトフ」', 'Cruiser Molotov'], kind: 'ship', hp: 220, spd: 36, turn: 0.5, r: 28, zoom: 0.5, camH: 44, w1: W.g6in, w2: null, auto: W.aa, sp: { k: 'repair', n: 3 } },
  carrier: { n: ['“约克城”号航母', '空母「ヨークタウン」', 'Carrier Yorktown'], kind: 'ship', hp: 260, spd: 30, turn: 0.4, r: 36, zoom: 0.42, camH: 50, w1: W.strike, w2: W.cap, auto: W.aa, sp: { k: 'repair', n: 3 }, carrier: true },
  yamato: { n: ['“大和”号战列舰', '戦艦「大和」', 'Battleship Yamato'], kind: 'ship', hp: 420, spd: 34, turn: 0.4, r: 40, zoom: 0.42, camH: 55, w1: W.g18in, w2: null, auto: W.aa, sp: { k: 'repair', n: 3 } }
};
// ---------- 单位 ----------
// shape: tank/gun/truck/plane/bigplane/ship/bigship/sub;lay: surf/air;role: chase/static/fighter/attacker/path/convoy/dd/uboat
const G = (range, dmg, cd, bs, hits, o) => Object.assign({ range, dmg, cd, bs, hits }, o || {});
const ET = {
  tank_l: { shape: 'tank', lay: 'surf', hp: 55, spd: 36, turn: 1.2, r: 15, role: 'chase', gun: G(420, 12, 2.6, 400, 'surf'), cat: 'tank' },
  tank_m: { shape: 'tank', lay: 'surf', hp: 85, spd: 34, turn: 1.1, r: 17, role: 'chase', gun: G(460, 18, 2.8, 420, 'surf'), cat: 'tank' },
  tank_h: { shape: 'tank', lay: 'surf', hp: 140, spd: 26, turn: 0.9, r: 20, role: 'chase', gun: G(520, 28, 3.3, 450, 'surf'), cat: 'tank' },
  atg: { shape: 'gun', lay: 'surf', hp: 40, spd: 0, turn: 0, r: 12, role: 'static', gun: G(460, 16, 3.0, 430, 'surf'), cat: 'gun' },
  mgn: { shape: 'gun', lay: 'surf', hp: 45, spd: 0, turn: 0, r: 12, role: 'static', gun: G(340, 2.6, 0.22, 560, 'both', { spread: 0.1 }), cat: 'gun' },
  bunker: { shape: 'bunker', lay: 'surf', hp: 110, spd: 0, turn: 0, r: 17, role: 'static', gun: G(480, 14, 2.8, 430, 'surf'), cat: 'bunker' },
  aag: { shape: 'gun', lay: 'surf', hp: 40, spd: 0, turn: 0, r: 12, role: 'static', gun: G(520, 3.8, 0.3, 520, 'air', { spread: 0.08 }), cat: 'aa' },
  shore: { shape: 'bunker', lay: 'surf', hp: 100, spd: 0, turn: 0, r: 18, role: 'static', gun: G(800, 22, 4.0, 520, 'surf'), cat: 'gun' },
  truck: { shape: 'truck', lay: 'surf', hp: 24, spd: 28, turn: 0.8, r: 12, role: 'convoy', cat: 'truck' },
  parked: { shape: 'plane', lay: 'surf', hp: 14, spd: 0, turn: 0, r: 11, role: 'static', cat: 'parked' },
  fighter: { shape: 'plane', lay: 'air', hp: 30, spd: 200, turn: 2.0, r: 10, role: 'fighter', gun: G(300, 3.2, 0.11, 560, 'both', { spread: 0.06 }), cat: 'fighter' },
  fighter2: { shape: 'plane', lay: 'air', hp: 45, spd: 210, turn: 1.9, r: 10, role: 'fighter', gun: G(320, 3.8, 0.11, 580, 'both', { spread: 0.06 }), cat: 'fighter' },
  bomber: { shape: 'bigplane', lay: 'air', hp: 70, spd: 105, turn: 0.7, r: 17, role: 'path', cat: 'bomber' },
  b17: { shape: 'bigplane', lay: 'air', hp: 120, spd: 100, turn: 0.6, r: 19, role: 'path', gun: G(330, 1.5, 0.16, 520, 'air', { spread: 0.1 }), cat: 'bomber' },
  attacker: { shape: 'plane', lay: 'air', hp: 38, spd: 150, turn: 1.4, r: 11, role: 'attacker', bomb: 30, cat: 'attacker' },
  attackerG: { shape: 'plane', lay: 'air', hp: 38, spd: 150, turn: 1.4, r: 11, role: 'attacker', bomb: 30, gun: G(260, 2.4, 0.14, 520, 'both', { spread: 0.08 }), cat: 'attacker' },
  dd: { shape: 'ship', lay: 'surf', hp: 80, spd: 34, turn: 0.5, r: 22, role: 'dd', gun: G(600, 11, 1.8, 440, 'surf'), cat: 'ship' },
  pt: { shape: 'ship', lay: 'surf', hp: 40, spd: 70, turn: 0.9, r: 13, role: 'chase', gun: G(360, 5, 0.5, 480, 'both', { spread: 0.08 }), cat: 'ship' },
  cl: { shape: 'bigship', lay: 'surf', hp: 140, spd: 30, turn: 0.4, r: 28, role: 'chase', gun: G(760, 18, 2.2, 480, 'surf'), cat: 'ship' },
  bb: { shape: 'bigship', lay: 'surf', hp: 200, spd: 0, turn: 0, r: 34, role: 'static', gun: G(700, 14, 3.0, 450, 'surf'), cat: 'ship' },
  cv: { shape: 'bigship', lay: 'surf', hp: 150, spd: 22, turn: 0.2, r: 38, role: 'convoy', aa: G(500, 3.5, 0.3, 520, 'air', { spread: 0.08 }), cat: 'carrier' },
  merch: { shape: 'ship', lay: 'surf', hp: 55, spd: 20, turn: 0.3, r: 22, role: 'convoy', cat: 'merch' },
  uboatE: { shape: 'sub', lay: 'surf', hp: 70, spd: 26, turn: 0.5, r: 16, role: 'uboat', cat: 'uboat' },
  // 己方僚机
  sbd: { shape: 'plane', lay: 'air', hp: 30, spd: 150, turn: 1.3, r: 11, role: 'attacker', bomb: 48, cat: 'wing', ship: true },
  wild: { shape: 'plane', lay: 'air', hp: 30, spd: 200, turn: 2.0, r: 10, role: 'fighter', gun: G(300, 3.2, 0.11, 560, 'both', { spread: 0.06 }), cat: 'wing' },
  mercF: { shape: 'ship', lay: 'surf', hp: 55, spd: 20, turn: 0.3, r: 22, role: 'convoy', cat: 'friend' }
};
// ---------- 任务 ----------
// foes: [kind, 数量, 'near'/'mid'/'far'];waves: {k, n, every, max};goal:{cats, n};friends;base;ws:半个地图大小
const MISSIONS = [];
const M = o => MISSIONS.push(o);
// ===== 欧洲 · 盟军 =====
M({ sc: 'eu', side: 'A', br: 'army', veh: 'sherman', date: '1944-06-06', map: 'beach', ws: 1300,
  t: ['诺曼底登陆 · 奥马哈海滩', 'ノルマンディー上陸 · オマハ海岸', 'Normandy Landings · Omaha Beach'],
  brief: ['1944 年 6 月 6 日清晨,盟军在法国诺曼底登陆。你驾驶 M4 谢尔曼冲上奥马哈海滩,德军的碉堡、机枪巢和反坦克炮正封锁着出口。', '1944年6月6日の朝、連合軍がノルマンディーに上陸。あなたはM4シャーマンでオマハ海岸へ突入し、出口をふさぐドイツ軍のトーチカ・機関銃陣地・対戦車砲を破壊する。', 'On the morning of 6 June 1944 the Allies land in Normandy. You drive an M4 Sherman onto Omaha Beach, where German bunkers, machine-gun nests and anti-tank guns cover every exit.'],
  obj: ['摧毁 10 个德军火力点', 'ドイツ軍の火点を10か所破壊', 'Destroy 10 German strongpoints'],
  hist: ['登陆付出了很大代价,但当天盟军还是建立了滩头阵地,为解放西欧打开了道路。', '上陸は大きな犠牲を伴いましたが、その日のうちに橋頭堡が築かれ、西ヨーロッパ解放への道が開かれました。', 'The landing was costly, but the Allies secured a beachhead that day, opening the road to the liberation of Western Europe.'],
  foes: [['bunker', 4, 'mid'], ['mgn', 6, 'mid'], ['atg', 4, 'mid'], ['tank_m', 2, 'far']], goal: { cats: ['bunker', 'gun'], n: 10 } });
M({ sc: 'eu', side: 'A', br: 'navy', veh: 'destroyer', date: '1943-03-16', map: 'sea', ws: 1700,
  t: ['大西洋护航战', '大西洋の船団護衛', 'Battle of the Atlantic · Convoy Escort'],
  brief: ['1943 年的大西洋,运送物资的船队常遭德军潜艇狼群袭击。你驾驶护航驱逐舰保护船队:用炮击上浮的潜艇,用深水炸弹对付潜航的潜艇(按 B 投放)。', '1943年の大西洋。物資を運ぶ船団はUボートの群れに狙われた。あなたは護衛駆逐艦で船団を守り、浮上した潜水艦は砲撃、潜航中は爆雷(Bキー)で撃退する。', 'Atlantic, 1943: supply convoys are hunted by U-boat wolf packs. You command an escort destroyer: shell the surfaced boats and drop depth charges (B) on the ones that dive.'],
  obj: ['击沉 4 艘潜艇,商船损失不超过 2 艘', 'Uボートを4隻撃沈、商船の損失は2隻まで', 'Sink 4 U-boats and lose no more than 2 merchant ships'],
  hist: ['1943 年春天盟军加强了雷达、飞机和护航兵力,潜艇的威胁逐渐被压制,大西洋航线保住了。', '1943年春、連合軍はレーダーや航空機、護衛艦を強化し、Uボートの脅威は次第に抑えられ、大西洋航路は守られました。', 'In spring 1943 radar, aircraft and more escorts turned the tide; the U-boat threat faded and the Atlantic lifeline held.'],
  foes: [['uboatE', 4, 'mid']], waves: [{ k: 'uboatE', n: 1, every: 40, max: 4, dist: 'mid' }], friends: [['mercF', 6]], goal: { cats: ['uboat'], n: 4 }, loseMerch: 3 });
M({ sc: 'eu', side: 'A', br: 'air', veh: 'spitfire', date: '1940-09-15', map: 'sky', ws: 2200, base: { name: ['伦敦', 'ロンドン', 'London'] },
  t: ['不列颠空战 · 保卫伦敦', 'バトル・オブ・ブリテン · ロンドン防衛', 'Battle of Britain · Defend London'],
  brief: ['1940 年 9 月,德国空军大批轰炸机飞向伦敦。你驾驶喷火战斗机升空拦截,别让轰炸机飞到城市上空,也要小心护航的 Bf 109。', '1940年9月、ドイツ空軍の爆撃機がロンドンへ向かう。スピットファイアで迎撃し、爆撃機が街にたどり着く前に撃ち落とそう。護衛のBf109にも注意。', 'September 1940: waves of German bombers head for London. Scramble your Spitfire and stop them before they reach the city; watch out for the Bf 109 escorts.'],
  obj: ['击落 10 架敌机,保护伦敦', '敵機10機を撃墜してロンドンを守る', 'Shoot down 10 aircraft and protect London'],
  hist: ['9 月 15 日(“不列颠空战日”)英国皇家空军击退大规模空袭,德国放弃了入侵英国的计划。', '9月15日(「バトル・オブ・ブリテンの日」)、英空軍は大規模空襲を退け、ドイツは英本土侵攻を断念しました。', 'On 15 September ("Battle of Britain Day") the RAF beat back a massive raid, and Germany shelved its plan to invade Britain.'],
  foes: [['bomber', 6, 'far'], ['fighter', 3, 'far']], waves: [{ k: 'bomber', n: 2, every: 28, max: 7, dist: 'far' }, { k: 'fighter', n: 2, every: 30, max: 5, dist: 'far' }], goal: { cats: ['bomber', 'fighter'], n: 10 } });
// ===== 欧洲 · 德国 =====
M({ sc: 'eu', side: 'B', br: 'army', veh: 'panther', date: '1944-12-17', map: 'snow', ws: 1300,
  t: ['阿登反击战', 'アルデンヌ攻勢', 'Battle of the Bulge · Ardennes'],
  brief: ['1944 年 12 月,德军在阿登森林发动最后的大反攻。你驾驶豹式坦克在雪地里推进,击毁盟军坦克和补给卡车,夺取他们的油料。', '1944年12月、ドイツ軍はアルデンヌの森で最後の大攻勢に出る。パンター戦車で雪原を進み、連合軍の戦車と補給トラックを撃破する。', 'December 1944: Germany launches its last big offensive in the Ardennes. Drive a Panther through the snow and knock out Allied tanks and supply trucks.'],
  obj: ['击毁 10 辆盟军坦克或卡车', '連合軍の戦車・トラックを10台撃破', 'Destroy 10 Allied tanks or trucks'],
  hist: ['起初德军取得突破,但燃油很快耗尽,盟军空军天晴后出动,攻势在 1945 年 1 月被击退。', '序盤は突破に成功したものの燃料が尽き、天候が回復すると連合軍の航空機が出動し、攻勢は1945年1月に退けられました。', 'Germany broke through at first, but fuel ran short and when the skies cleared Allied aircraft returned; the offensive was beaten back by January 1945.'],
  foes: [['tank_m', 7, 'mid'], ['truck', 5, 'mid'], ['atg', 3, 'mid']], waves: [{ k: 'tank_m', n: 1, every: 35, max: 6, dist: 'mid' }], goal: { cats: ['tank', 'truck'], n: 10 } });
M({ sc: 'eu', side: 'B', br: 'navy', veh: 'uboat', date: '1941-03-17', map: 'sea', ws: 1900,
  t: ['大西洋潜艇战', '大西洋のUボート戦', 'Atlantic U-boat Hunt'],
  brief: ['1941 年,德国潜艇在大西洋猎杀英国的运输船队。你指挥 U 型潜艇:鱼雷是你的主要武器,按 E 下潜可以躲开护航驱逐舰的搜索。', '1941年、Uボートは大西洋でイギリス向けの輸送船団を狙った。あなたはUボートの艦長。主武器は魚雷で、Eキーで潜航すれば護衛駆逐艦から身を隠せる。', '1941: German U-boats stalk British supply convoys across the Atlantic. You command a U-boat: torpedoes are your main weapon, and diving (E) hides you from the escort destroyers.'],
  obj: ['击沉 5 艘商船', '商船を5隻撃沈', 'Sink 5 merchant ships'],
  hist: ['潜艇战曾让英国的补给十分紧张,但盟军很快用雷达、护航机和密码破译扭转了局面。', 'Uボート戦はイギリスの補給を苦しめましたが、連合軍はレーダー・護衛機・暗号解読で形勢を逆転させました。', 'U-boats squeezed British supplies hard, but radar, escort aircraft and codebreaking soon turned the tables.'],
  foes: [['merch', 7, 'mid'], ['dd', 2, 'mid']], waves: [{ k: 'dd', n: 1, every: 60, max: 3, dist: 'far' }], goal: { cats: ['merch'], n: 5 } });
M({ sc: 'eu', side: 'B', br: 'air', veh: 'fw190', date: '1944-02-20', map: 'sky', ws: 2200, base: { name: ['德国城市', 'ドイツの都市', 'German city'] },
  t: ['保卫帝国领空', 'ドイツ本土防空', 'Defence of the Reich'],
  brief: ['1944 年,盟军 B-17 轰炸机编队日夜轰炸德国城市。你驾驶 Fw 190 起飞拦截:先躲开 P-51 护航机,再攻击庞大的轰炸机,小心它们的自卫机枪。', '1944年、連合軍のB-17がドイツの都市を爆撃する。Fw190で迎撃し、護衛のP-51をかわして爆撃機を攻撃しよう。防御機銃に注意。', '1944: Allied B-17 formations bomb German cities. Take off in your Fw 190, slip past the P-51 escorts and attack the big bombers, but beware their defensive guns.'],
  obj: ['击落 6 架 B-17,保护城市', 'B-17を6機撃墜して都市を守る', 'Shoot down 6 B-17s and protect the city'],
  hist: ['德国战斗机击落了不少轰炸机,但盟军有了远程 P-51 护航,德国空军逐渐失去制空权。', 'ドイツ戦闘機は多くの爆撃機を落としましたが、長距離のP-51が護衛につき、ドイツ空軍は次第に制空権を失いました。', 'German fighters downed many bombers, but with long-range P-51 escorts the Luftwaffe gradually lost control of the air.'],
  foes: [['b17', 6, 'far'], ['fighter2', 3, 'far']], waves: [{ k: 'b17', n: 2, every: 35, max: 7, dist: 'far' }, { k: 'fighter2', n: 1, every: 30, max: 4, dist: 'far' }], goal: { cats: ['bomber'], n: 6 } });
// ===== 苏德 · 苏联 =====
M({ sc: 'ru', side: 'A', br: 'army', veh: 't34', date: '1943-07-12', map: 'field', ws: 1300,
  t: ['库尔斯克 · 普罗霍罗夫卡', 'クルスク · プロホロフカ', 'Kursk · Prokhorovka'],
  brief: ['1943 年 7 月,库尔斯克会战进入最激烈的阶段。你驾驶 T-34/85 迎战德军的虎式和四号坦克,利用速度绕到侧面攻击。', '1943年7月、クルスクの戦いは最も激しい局面に。T-34/85でドイツ軍のティーガーやIV号戦車に挑み、速さを生かして側面から攻撃しよう。', 'July 1943: the Battle of Kursk reaches its fiercest stage. Take your T-34/85 against German Tigers and Panzer IVs, using speed to strike from the flanks.'],
  obj: ['击毁 10 辆德军坦克', 'ドイツ軍戦車を10両撃破', 'Destroy 10 German tanks'],
  hist: ['普罗霍罗夫卡是史上最大规模的坦克战之一。德军攻势受挫,此后苏军转入战略反攻。', 'プロホロフカは史上最大級の戦車戦の一つ。ドイツの攻勢は頓挫し、ソ連軍は以後、戦略的な反攻に転じました。', 'Prokhorovka was one of history\'s largest tank battles. The German offensive stalled and the Red Army went over to the strategic offensive.'],
  foes: [['tank_h', 3, 'mid'], ['tank_m', 6, 'mid'], ['atg', 2, 'mid']], waves: [{ k: 'tank_m', n: 1, every: 30, max: 6, dist: 'mid' }], goal: { cats: ['tank'], n: 10 } });
M({ sc: 'ru', side: 'A', br: 'navy', veh: 'cruiser', date: '1941-11-02', map: 'sea', ws: 1700,
  t: ['保卫塞瓦斯托波尔', 'セヴァストポリ防衛', 'Defence of Sevastopol'],
  brief: ['1941 年底,黑海海滨的塞瓦斯托波尔被德军围攻。你指挥巡洋舰,用主炮支援海岸守军,压制德军炮台,同时用高射炮对付俯冲轰炸机。', '1941年末、黒海沿岸のセヴァストポリはドイツ軍に包囲された。巡洋艦の主砲で守備隊を援護して敵砲台を黙らせ、高角砲で急降下爆撃機を迎え撃つ。', 'Late 1941: Sevastopol on the Black Sea is besieged. Command a cruiser, support the garrison with your main guns, silence German batteries and shoot dive bombers with your AA guns.'],
  obj: ['摧毁 8 个德军炮台或火力点', 'ドイツ軍の砲台・火点を8か所破壊', 'Destroy 8 German batteries or strongpoints'],
  hist: ['塞瓦斯托波尔坚守了 250 天,直到 1942 年 7 月才陷落。海军运送了大量兵员和补给。', 'セヴァストポリは250日間持ちこたえ、1942年7月に陥落。海軍は大量の兵員と物資を運びました。', 'Sevastopol held for 250 days, falling in July 1942; the navy ferried in large numbers of troops and supplies.'],
  foes: [['shore', 3, 'mid'], ['atg', 3, 'mid'], ['mgn', 3, 'mid'], ['attacker', 3, 'far']], waves: [{ k: 'attacker', n: 2, every: 30, max: 5, dist: 'far' }], goal: { cats: ['gun', 'bunker'], n: 8 } });
M({ sc: 'ru', side: 'A', br: 'air', veh: 'il2', date: '1943-07-08', map: 'field', ws: 2000,
  t: ['伊尔-2 · 空中坦克杀手', 'Il-2 · 空飛ぶ戦車', 'Il-2 · The Flying Tank'],
  brief: ['你驾驶有装甲保护的伊尔-2 强击机,在库尔斯克上空低空攻击德军坦克和车队。用机炮、火箭弹(按 B)打击地面目标,留心德军战斗机和高射炮。', '装甲を持つIl-2襲撃機で、クルスク上空を低空飛行しドイツ軍の戦車や車列を攻撃する。機関砲とロケット弾(Bキー)で地上を攻撃し、戦闘機と対空砲に注意。', 'Fly the armoured Il-2 low over Kursk, striking German tanks and convoys with cannon and rockets (B). Watch out for fighters and flak.'],
  obj: ['摧毁 12 个地面目标(坦克和卡车)', '地上目標(戦車・トラック)を12個破壊', 'Destroy 12 ground targets (tanks and trucks)'],
  hist: ['伊尔-2 是苏联产量最大的战机,被前线士兵叫作“飞行坦克”。', 'Il-2はソ連で最も多く生産された軍用機で、兵士たちは「空飛ぶ戦車」と呼びました。', 'The Il-2 was the Soviet Union\'s most-produced warplane, nicknamed the "flying tank" by the troops.'],
  foes: [['tank_m', 6, 'mid'], ['tank_h', 2, 'mid'], ['truck', 6, 'mid'], ['aag', 4, 'mid'], ['fighter', 2, 'far']], waves: [{ k: 'fighter', n: 1, every: 40, max: 3, dist: 'far' }], goal: { cats: ['tank', 'truck'], n: 12 } });
// ===== 苏德 · 德国 =====
M({ sc: 'ru', side: 'B', br: 'army', veh: 'tiger', date: '1943-07-05', map: 'field', ws: 1300,
  t: ['堡垒行动 · 虎式突击', 'ツィタデレ作戦 · ティーガー突撃', 'Operation Citadel · Tiger Assault'],
  brief: ['1943 年 7 月,德军发动“堡垒行动”进攻库尔斯克。你驾驶重型的虎式坦克,88 毫米炮威力巨大,但行动缓慢,要小心被包围。', '1943年7月、ドイツ軍は「ツィタデレ作戦」でクルスクへ進撃。重戦車ティーガーの88mm砲は強力だが動きは遅く、包囲されないよう注意。', 'July 1943: Germany launches Operation Citadel against Kursk. Your heavy Tiger has a mighty 88mm gun but is slow; don\'t get surrounded.'],
  obj: ['击毁 12 辆苏军坦克', 'ソ連軍戦車を12両撃破', 'Destroy 12 Soviet tanks'],
  hist: ['苏军早有准备,布置了纵深防线。德军损失惨重,攻势几天后就被迫停止。', 'ソ連軍は縦深防御を整えて待ち構え、ドイツ軍は大損害を受けて数日で攻勢を止めざるを得ませんでした。', 'The Red Army had prepared deep defences; German losses were heavy and the offensive was called off within days.'],
  foes: [['tank_m', 8, 'mid'], ['atg', 4, 'mid']], waves: [{ k: 'tank_m', n: 2, every: 28, max: 8, dist: 'mid' }], goal: { cats: ['tank'], n: 12 } });
M({ sc: 'ru', side: 'B', br: 'navy', veh: 'sboat', date: '1941-07-10', map: 'sea', ws: 1700,
  t: ['波罗的海 · S 艇袭击', 'バルト海 · Sボート襲撃', 'Baltic Sea · S-boat Raid'],
  brief: ['1941 年夏天,德军入侵苏联后,波罗的海成了新战场。你驾驶高速 S 艇,偷袭苏联运输船队,避开护卫舰的炮火,用鱼雷发起攻击。', '1941年夏、ドイツ軍のソ連侵攻でバルト海も戦場となる。高速のSボートで、護衛艦の砲火をかわしつつソ連の輸送船団を魚雷で襲う。', 'Summer 1941: after Germany invades the USSR the Baltic becomes a new front. In a fast S-boat, dodge the escorts\' fire and torpedo Soviet transports.'],
  obj: ['击沉 4 艘苏军运输船', 'ソ連の輸送船を4隻撃沈', 'Sink 4 Soviet transports'],
  hist: ['小型快艇在波罗的海频繁活动,但水雷和岸炮同样危险,双方的航运都付出了代价。', '小型高速艇はバルト海で活躍しましたが、機雷や沿岸砲も危険で、双方の海運が損害を受けました。', 'Small fast boats were active in the Baltic, but mines and coastal guns were just as dangerous, and shipping on both sides paid a price.'],
  foes: [['merch', 6, 'mid'], ['dd', 1, 'mid'], ['pt', 2, 'mid']], waves: [{ k: 'pt', n: 1, every: 45, max: 3, dist: 'far' }], goal: { cats: ['merch'], n: 4 } });
M({ sc: 'ru', side: 'B', br: 'air', veh: 'ju87', date: '1941-06-22', map: 'field', ws: 2000,
  t: ['巴巴罗萨 · 斯图卡俯冲', 'バルバロッサ · シュトゥーカ急降下', 'Barbarossa · Stuka Dive'],
  brief: ['1941 年 6 月 22 日,德国入侵苏联。你驾驶 Ju 87 斯图卡俯冲轰炸机,对苏军的坦克、卡车和高射炮投弹(按 B),小心苏军战斗机。', '1941年6月22日、ドイツがソ連に侵攻。Ju87シュトゥーカで、ソ連軍の戦車・トラック・対空砲を爆撃(Bキー)する。ソ連戦闘機に注意。', '22 June 1941: Germany invades the USSR. Fly a Ju 87 Stuka and bomb Soviet tanks, trucks and AA guns (B), watching for Soviet fighters.'],
  obj: ['摧毁 10 个地面目标', '地上目標を10個破壊', 'Destroy 10 ground targets'],
  hist: ['战争初期德军进展迅速,但苏联广阔的土地和严冬很快拖住了他们。', '開戦当初ドイツ軍は急進しましたが、ソ連の広大な国土と厳しい冬が次第に進撃を阻みました。', 'The German advance was fast at first, but the vast distances and the harsh winter soon slowed it.'],
  foes: [['tank_l', 6, 'mid'], ['truck', 6, 'mid'], ['aag', 3, 'mid'], ['fighter', 2, 'far']], waves: [{ k: 'fighter', n: 1, every: 40, max: 3, dist: 'far' }], goal: { cats: ['tank', 'truck', 'aa'], n: 10 } });
// ===== 太平洋 · 美国 =====
M({ sc: 'pac', side: 'A', br: 'army', veh: 'sherman', date: '1945-02-19', map: 'ash', ws: 1300,
  t: ['硫磺岛战役', '硫黄島の戦い', 'Battle of Iwo Jima'],
  brief: ['1945 年 2 月,美军在硫磺岛登陆。岛上布满地下工事、炮位和碉堡。你驾驶谢尔曼坦克支援海军陆战队,逐个摧毁火力点。', '1945年2月、米軍が硫黄島に上陸。島には地下陣地や砲座、トーチカが張り巡らされていた。シャーマン戦車で海兵隊を援護し、火点を一つずつ破壊する。', 'February 1945: US forces land on Iwo Jima, an island riddled with tunnels, guns and bunkers. Support the Marines in your Sherman and knock out the strongpoints one by one.'],
  obj: ['摧毁 10 个火力点或坦克', '火点または戦車を10個撃破', 'Destroy 10 strongpoints or tanks'],
  hist: ['战斗持续了五周,双方伤亡都很惨重。美军夺取机场,但岛上守军几乎战斗到最后。', '戦いは5週間に及び、双方に大きな犠牲が出ました。米軍は飛行場を確保しましたが、守備隊はほぼ最後まで戦い抜きました。', 'The fight lasted five weeks with heavy losses on both sides. US forces took the airfields, though the garrison fought almost to the last man.'],
  foes: [['bunker', 4, 'mid'], ['mgn', 5, 'mid'], ['atg', 3, 'mid'], ['tank_l', 2, 'far']], goal: { cats: ['bunker', 'gun', 'tank'], n: 10 } });
M({ sc: 'pac', side: 'A', br: 'navy', veh: 'carrier', date: '1942-06-04', map: 'sea', ws: 2400,
  t: ['中途岛海战 · 航母决战', 'ミッドウェー海戦 · 空母決戦', 'Battle of Midway · Carrier Duel'],
  brief: ['1942 年 6 月,你是“约克城”号航母的舰长。航母本身靠舰载机作战:按 空格 派出俯冲轰炸机攻击敌舰,按 B 派出战斗机保护自己,高射炮会自动开火。', '1942年6月、あなたは空母「ヨークタウン」の艦長。空母は艦載機で戦う:スペースキーで急降下爆撃隊を発進、Bキーで戦闘機を発進。対空砲は自動で撃つ。', 'June 1942: you captain the carrier Yorktown. A carrier fights through its aircraft: Space launches dive bombers against enemy ships, B launches fighters to protect you, and the AA guns fire automatically.'],
  obj: ['击沉 3 艘日本航母', '日本の空母を3隻撃沈', 'Sink 3 Japanese carriers'],
  hist: ['中途岛海战中日本损失四艘主力航母,从此丧失了太平洋上的主动权,成为战争的转折点。', 'ミッドウェー海戦で日本は主力空母4隻を失い、太平洋での主導権を失いました。戦争の転換点です。', 'At Midway Japan lost four fleet carriers and the initiative in the Pacific: the turning point of the war.'],
  foes: [['cv', 3, 'far']], waves: [{ k: 'attackerG', n: 2, every: 26, max: 6, dist: 'far' }, { k: 'fighter', n: 2, every: 34, max: 5, dist: 'far' }], goal: { cats: ['carrier'], n: 3 } });
M({ sc: 'pac', side: 'A', br: 'air', veh: 'hellcat', date: '1944-06-19', map: 'sky', ws: 2200,
  t: ['菲律宾海 · 马里亚纳猎火鸡', 'フィリピン海 · マリアナの七面鳥撃ち', 'Philippine Sea · Marianas Turkey Shoot'],
  brief: ['1944 年 6 月,日本舰队的飞机大批飞来。你驾驶 F6F 地狱猫从航母起飞,迎击成群的零式战斗机和轰炸机。', '1944年6月、日本艦隊の航空機が大挙して来襲。F6Fヘルキャットで空母から発進し、零戦や爆撃機の群れを迎え撃つ。', 'June 1944: swarms of aircraft come from the Japanese fleet. Launch in your F6F Hellcat and meet the Zeros and bombers head-on.'],
  obj: ['击落 20 架日军飞机', '日本機を20機撃墜', 'Shoot down 20 Japanese aircraft'],
  hist: ['这一天日军损失了数百架飞机,美军称之为“马里亚纳猎火鸡”,日本海军航空兵从此元气大伤。', 'この日日本軍は数百機を失い、米軍は「マリアナの七面鳥撃ち」と呼びました。日本海軍航空隊は大打撃を受けました。', 'Japan lost hundreds of aircraft that day, which Americans called the "Marianas Turkey Shoot"; Japanese naval aviation never recovered.'],
  foes: [['fighter', 4, 'far'], ['attackerG', 3, 'far']], waves: [{ k: 'fighter', n: 2, every: 14, max: 7, dist: 'far' }, { k: 'attackerG', n: 2, every: 18, max: 6, dist: 'far' }], goal: { cats: ['fighter', 'attacker'], n: 20 } });
// ===== 太平洋 · 日本 =====
M({ sc: 'pac', side: 'B', br: 'army', veh: 'hago', date: '1941-12-09', map: 'hills', ws: 1300,
  t: ['香港战役 · 金禧防线', '香港の戦い · ジン・ドリンカーズ線', 'Battle of Hong Kong · Gin Drinkers Line'],
  brief: ['1941 年 12 月,日军从深圳河以北进攻英属香港。你驾驶 95 式轻战车,突破英军和加拿大、印度部队防守的碉堡与机枪阵地。', '1941年12月、日本軍は英領香港へ進攻。九五式軽戦車で、英軍・カナダ軍・インド軍が守るトーチカや機関銃陣地を突破する。', 'December 1941: Japan attacks British Hong Kong from the north. In your Type 95 light tank, break through bunkers and machine-gun posts held by British, Canadian and Indian troops.'],
  obj: ['摧毁 10 个守军火力点', '守備軍の火点を10か所破壊', 'Destroy 10 defensive positions'],
  hist: ['香港守军抵抗了 18 天,1941 年 12 月 25 日投降,此后香港被占领近四年。', '香港守備軍は18日間抵抗し、12月25日に降伏。以後約4年間占領されました。', 'The defenders held out 18 days and surrendered on 25 December 1941; Hong Kong was then occupied for nearly four years.'],
  foes: [['bunker', 3, 'mid'], ['mgn', 5, 'mid'], ['atg', 3, 'mid'], ['tank_l', 2, 'far']], goal: { cats: ['bunker', 'gun', 'tank'], n: 10 } });
M({ sc: 'pac', side: 'B', br: 'navy', veh: 'yamato', date: '1945-04-07', map: 'sea', ws: 2400,
  t: ['“大和”号最后的出击', '戦艦「大和」最後の出撃', 'Yamato\'s Last Sortie'],
  brief: ['1945 年 4 月,世界最大的战列舰“大和”号驶向冲绳。美军舰载机一波接一波袭来。你的 46 厘米主炮威力惊人,密集的高射炮会自动射击。', '1945年4月、世界最大の戦艦「大和」は沖縄へ向かう。米艦載機が波状攻撃を仕掛ける。46cm主砲は強力で、対空砲は自動で射撃する。', 'April 1945: the world\'s largest battleship, Yamato, sails for Okinawa while waves of US carrier aircraft attack. Your 46cm guns are mighty and the AA batteries fire automatically.'],
  obj: ['击落 20 架来袭的美军飞机', '来襲する米軍機を20機撃墜', 'Shoot down 20 attacking US aircraft'],
  hist: ['没有空中掩护的“大和”号在 4 月 7 日被击沉。这次出击常被看作日本海军的最后一战。', '航空支援のない「大和」は4月7日に撃沈されました。この出撃は日本海軍最後の戦いとされます。', 'Without air cover, Yamato was sunk on 7 April; the sortie is often seen as the Japanese navy\'s last battle.'],
  foes: [['attacker', 4, 'far'], ['fighter', 2, 'far']], waves: [{ k: 'attacker', n: 3, every: 16, max: 8, dist: 'far' }, { k: 'fighter', n: 2, every: 24, max: 5, dist: 'far' }], goal: { cats: ['attacker', 'fighter'], n: 20 } });
M({ sc: 'pac', side: 'B', br: 'air', veh: 'zero', date: '1941-12-07', map: 'harbor', ws: 1800,
  t: ['珍珠港 · 清晨的空袭', '真珠湾 · 朝の空襲', 'Pearl Harbor · Morning Raid'],
  brief: ['1941 年 12 月 7 日清晨,日本航母舰载机空袭夏威夷珍珠港。你驾驶零式战斗机扫射停在地面的飞机和港内的军舰(按 B 投弹),并躲开高射炮。', '1941年12月7日の朝、日本の空母艦載機がハワイの真珠湾を空襲。零戦で地上の航空機や港内の軍艦を銃撃・爆撃(Bキー)し、対空砲をかわす。', 'Morning of 7 December 1941: Japanese carrier aircraft strike Pearl Harbor, Hawaii. In your Zero, strafe the parked aircraft and ships (B drops bombs), and dodge the anti-aircraft fire.'],
  obj: ['摧毁 12 个地面和舰船目标', '地上・艦船の目標を12個破壊', 'Destroy 12 ground and ship targets'],
  hist: ['空袭使美国太平洋舰队遭受重创,但美军的航母不在港内。第二天,美国对日宣战,战争扩大。', '空襲で米太平洋艦隊は大きな打撃を受けましたが、空母は港にいませんでした。翌日アメリカは日本に宣戦し、戦争は拡大しました。', 'The raid badly hurt the US Pacific Fleet, but its carriers were away. The next day the US declared war on Japan and the conflict widened.'],
  foes: [['bb', 4, 'mid'], ['parked', 8, 'mid'], ['aag', 4, 'mid']], waves: [{ k: 'fighter', n: 1, every: 40, max: 3, dist: 'far' }], goal: { cats: ['ship', 'parked', 'aa'], n: 12 } });
