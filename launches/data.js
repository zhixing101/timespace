/**
 * launches/data.js — 未来一年全球火箭发射计划:内置快照 + 发射场 / 发射台 / 任务说明(中/日/English)
 * 快照来自 Launch Library 2(The Space Devs),取自 SNAP 所示时刻;页面打开后 store.js 会再向同一数据源取最新计划。
 * RAW 每行:编号|火箭|任务|预计时刻(NET)|窗口开始|窗口结束|时间精度|状态|发射台|轨道|类型
 *   精度:S 秒 I 分 h 时 D 日 M 月 Q 季 H 半年 F 财年 Y 年;状态:Go 已确认 TBC 待确认 TBD 未定
 * 提供(全局):SNAP, RAW, SITES, PADS, NOTES, TYPES, ORBITS, WATCH, EXTRA
 */
const SNAP = '2026-12-24T00:50:00Z';

// 发射场:名称、时区、经纬度、地貌(coast 海岸 / desert 戈壁 / steppe 草原 / forest 林地 / snow 雪原 / hills 山谷 / sea 海上)、大海方向(罗盘度)与距离 km
const SITES = {
  vsfb: { n: ['范登堡太空军基地', 'ヴァンデンバーグ宇宙軍基地', 'Vandenberg SFB'], c: ['美国 加利福尼亚', 'アメリカ カリフォルニア', 'California, USA'], cc: 'US', tz: 'America/Los_Angeles', la: 34.632, lo: -120.611, k: 'coast', sea: [265, 1.2] },
  cape: { n: ['卡纳维拉尔角', 'ケープカナベラル', 'Cape Canaveral SFS'], c: ['美国 佛罗里达', 'アメリカ フロリダ', 'Florida, USA'], cc: 'US', tz: 'America/New_York', la: 28.458, lo: -80.528, k: 'coast', sea: [80, 0.6] },
  ksc: { n: ['肯尼迪航天中心', 'ケネディ宇宙センター', 'Kennedy Space Center'], c: ['美国 佛罗里达', 'アメリカ フロリダ', 'Florida, USA'], cc: 'US', tz: 'America/New_York', la: 28.608, lo: -80.604, k: 'coast', sea: [65, 0.9] },
  wallops: { n: ['沃洛普斯岛', 'ワロップス島', 'Wallops Island'], c: ['美国 弗吉尼亚', 'アメリカ バージニア', 'Virginia, USA'], cc: 'US', tz: 'America/New_York', la: 37.834, lo: -75.488, k: 'coast', sea: [125, 0.35] },
  spam: { n: ['美国太空港', 'スペースポート・アメリカ', 'Spaceport America'], c: ['美国 新墨西哥', 'アメリカ ニューメキシコ', 'New Mexico, USA'], cc: 'US', tz: 'America/Denver', la: 32.99, lo: -106.972, k: 'desert' },
  mahia: { n: ['玛希亚半岛 1 号发射场', 'マヒア半島 第1発射場', 'Mahia Peninsula LC-1'], c: ['新西兰', 'ニュージーランド', 'New Zealand'], cc: 'NZ', tz: 'Pacific/Auckland', la: -39.2609, lo: 177.8658, k: 'coast', sea: [165, 0.25] },
  etlaq: { n: ['埃特拉克航天港', 'エトラク宇宙港', 'Etlaq Spaceport'], c: ['阿曼 杜库姆', 'オマーン ドゥクム', 'Duqm, Oman'], cc: 'OM', tz: 'Asia/Muscat', la: 18.786, lo: 56.822, k: 'desert', sea: [120, 1.5] },
  kourou: { n: ['圭亚那航天中心', 'ギアナ宇宙センター', 'Guiana Space Centre'], c: ['法属圭亚那 库鲁', '仏領ギアナ クールー', 'Kourou, French Guiana'], cc: 'EU', tz: 'America/Cayenne', la: 5.236, lo: -52.775, k: 'coast', sea: [35, 2.6] },
  xichang: { n: ['西昌卫星发射中心', '西昌衛星発射センター', 'Xichang Satellite Launch Center'], c: ['中国 四川', '中国 四川省', 'Sichuan, China'], cc: 'CN', tz: 'Asia/Shanghai', la: 28.247, lo: 102.029, k: 'hills' },
  jiuquan: { n: ['酒泉卫星发射中心', '酒泉衛星発射センター', 'Jiuquan Satellite Launch Center'], c: ['中国 内蒙古/甘肃', '中国 内モンゴル/甘粛', 'Inner Mongolia / Gansu, China'], cc: 'CN', tz: 'Asia/Shanghai', la: 40.96, lo: 100.298, k: 'desert' },
  taiyuan: { n: ['太原卫星发射中心', '太原衛星発射センター', 'Taiyuan Satellite Launch Center'], c: ['中国 山西', '中国 山西省', 'Shanxi, China'], cc: 'CN', tz: 'Asia/Shanghai', la: 38.849, lo: 111.608, k: 'hills' },
  wenchang: { n: ['文昌航天发射场', '文昌宇宙発射場', 'Wenchang Space Launch Site'], c: ['中国 海南', '中国 海南省', 'Hainan, China'], cc: 'CN', tz: 'Asia/Shanghai', la: 19.614, lo: 110.951, k: 'coast', sea: [100, 0.6] },
  haiyang: { n: ['海阳东方航天港', '海陽 東方宇宙港', 'Haiyang Oriental Spaceport'], c: ['中国 山东海域', '中国 山東省沖', 'off Shandong, China'], cc: 'CN', tz: 'Asia/Shanghai', la: 36.631, lo: 121.198, k: 'sea' },
  tane: { n: ['种子岛宇宙中心', '種子島宇宙センター', 'Tanegashima Space Center'], c: ['日本 鹿儿岛', '日本 鹿児島県', 'Kagoshima, Japan'], cc: 'JP', tz: 'Asia/Tokyo', la: 30.401, lo: 130.976, k: 'coast', sea: [110, 0.3] },
  uchi: { n: ['内之浦宇宙空间观测所', '内之浦宇宙空間観測所', 'Uchinoura Space Center'], c: ['日本 鹿儿岛', '日本 鹿児島県', 'Kagoshima, Japan'], cc: 'JP', tz: 'Asia/Tokyo', la: 31.251, lo: 131.082, k: 'coast', sea: [120, 0.4] },
  kii: { n: ['纪伊太空港', 'スペースポート紀伊', 'Spaceport Kii'], c: ['日本 和歌山', '日本 和歌山県', 'Wakayama, Japan'], cc: 'JP', tz: 'Asia/Tokyo', la: 33.544, lo: 135.889, k: 'coast', sea: [150, 0.3] },
  taiki: { n: ['北海道太空港', '北海道スペースポート', 'Hokkaido Spaceport'], c: ['日本 北海道大树町', '日本 北海道大樹町', 'Taiki, Hokkaido, Japan'], cc: 'JP', tz: 'Asia/Tokyo', la: 42.504, lo: 143.441, k: 'coast', sea: [120, 0.6] },
  shar: { n: ['萨迪什·达万航天中心', 'サティシュ・ダワン宇宙センター', 'Satish Dhawan Space Centre'], c: ['印度 斯里赫里戈达', 'インド シュリーハリコータ', 'Sriharikota, India'], cc: 'IN', tz: 'Asia/Kolkata', la: 13.72, lo: 80.23, k: 'coast', sea: [90, 0.7] },
  baikonur: { n: ['拜科努尔发射场', 'バイコヌール宇宙基地', 'Baikonur Cosmodrome'], c: ['哈萨克斯坦', 'カザフスタン', 'Kazakhstan'], cc: 'RU', tz: 'Asia/Qyzylorda', la: 45.996, lo: 63.564, k: 'steppe' },
  plesetsk: { n: ['普列谢茨克发射场', 'プレセツク宇宙基地', 'Plesetsk Cosmodrome'], c: ['俄罗斯', 'ロシア', 'Russia'], cc: 'RU', tz: 'Europe/Moscow', la: 62.9256, lo: 40.5778, k: 'snow' },
  vostochny: { n: ['东方发射场', 'ボストチヌイ宇宙基地', 'Vostochny Cosmodrome'], c: ['俄罗斯 阿穆尔州', 'ロシア アムール州', 'Amur Oblast, Russia'], cc: 'RU', tz: 'Asia/Yakutsk', la: 51.8844, lo: 128.3339, k: 'forest' },
  andoya: { n: ['安岛太空港', 'アンドーヤ宇宙港', 'Andøya Spaceport'], c: ['挪威', 'ノルウェー', 'Norway'], cc: 'EU', tz: 'Europe/Oslo', la: 69.1084, lo: 15.5895, k: 'coast', sea: [300, 0.2] },
  saxa: { n: ['萨克萨沃德太空港', 'サクサボード宇宙港', 'SaxaVord Spaceport'], c: ['英国 设得兰群岛', 'イギリス シェトランド', 'Shetland, UK'], cc: 'EU', tz: 'Europe/London', la: 60.8187, lo: -0.7742, k: 'coast', sea: [20, 0.2] },
  esrange: { n: ['雅斯兰吉航天中心', 'エスレンジ宇宙センター', 'Esrange Space Center'], c: ['瑞典 基律纳', 'スウェーデン キルナ', 'Kiruna, Sweden'], cc: 'EU', tz: 'Europe/Stockholm', la: 67.8774, lo: 21.165, k: 'snow' },
  bowen: { n: ['鲍恩轨道发射场', 'ボーウェン軌道宇宙港', 'Bowen Orbital Spaceport'], c: ['澳大利亚 昆士兰', 'オーストラリア クイーンズランド', 'Queensland, Australia'], cc: 'AU', tz: 'Australia/Brisbane', la: -19.9582, lo: 148.113, k: 'coast', sea: [60, 1.2] },
  alcantara: { n: ['阿尔坎塔拉航天中心', 'アルカンタラ宇宙センター', 'Alcântara Space Center'], c: ['巴西', 'ブラジル', 'Brazil'], cc: 'BR', tz: 'America/Fortaleza', la: -2.317, lo: -44.3687, k: 'coast', sea: [40, 0.5] },
  naro: { n: ['罗老宇航中心', '羅老宇宙センター', 'Naro Space Center'], c: ['韩国 高兴', '韓国 高興', 'Goheung, South Korea'], cc: 'KR', tz: 'Asia/Seoul', la: 34.4319, lo: 127.5351, k: 'coast', sea: [150, 0.4] },
  jeju: { n: ['济州岛附近海上平台', '済州島沖の海上発射台', 'Sea platform off Jeju'], c: ['韩国', '韓国', 'South Korea'], cc: 'KR', tz: 'Asia/Seoul', la: 33.2167, lo: 126.3667, k: 'sea' },
  starbase: { n: ['星舰基地', 'スターベース', 'Starbase'], c: ['美国 得克萨斯', 'アメリカ テキサス', 'Texas, USA'], cc: 'US', tz: 'America/Chicago', la: 25.9966, lo: -97.1575, k: 'coast', sea: [90, 0.6] }
};
// 发射台:代号 → [发射场, 名称, 纬度, 经度];名称为空 = 具体发射台尚未公布
const PADS = {
  '4E': ['vsfb', 'SLC-4E', 34.632, -120.611], '3E': ['vsfb', 'SLC-3E', 34.64, -120.5895], '2W': ['vsfb', 'SLC-2W', 34.7556, -120.6224], S8: ['vsfb', 'SLC-8', 34.57635, -120.63245],
  40: ['cape', 'SLC-40', 28.56194, -80.57736], 41: ['cape', 'SLC-41', 28.58341, -80.58304], 36: ['cape', 'LC-36A', 28.47056, -80.54219], 14: ['cape', 'SLC-14', 28.49103, -80.54687], 16: ['cape', 'LC-16', 28.50163, -80.5518], CC: ['cape', ''],
  '39A': ['ksc', 'LC-39A', 28.60823, -80.60428], SS: ['ksc', 'LC-39A Starship', 28.60823, -80.60428], '39B': ['ksc', 'LC-39B', 28.62711, -80.62102],
  M: ['mahia', ''], ET3: ['etlaq', 'LC-3', 18.7862, 56.822], A4: ['kourou', 'ELA-4', 5.25632, -52.78684], ELV: ['kourou', 'ELV (ELA-1)', 5.236, -52.775], A3: ['kourou', 'ELA-3', 5.239, -52.768], DI: ['kourou', 'Diamant', 5.22222, -52.77581], ELS: ['kourou', 'ELS', 5.3019, -52.8346],
  X3: ['xichang', 'LC-3', 28.24706, 102.02901], J94: ['jiuquan', 'SLS-2 / 94', 40.96048, 100.29806], J12: ['jiuquan', 'LM-12 pad', 40.8916, 100.21729], HS: ['haiyang', '海上平台 / Offshore', 36.63133, 121.19836], HU: ['haiyang', '', 36.67679, 121.2351], HL: ['haiyang', 'Land Pad 1', 36.66431, 121.18833],
  W101: ['wenchang', 'LC-101', 19.61433, 110.95101], W301: ['wenchang', 'LC-301', 19.61002, 110.94444], WC2: ['wenchang', '商业 2 号 / Commercial LC-2', 19.59755, 110.93648],
  T2: ['tane', 'LP-2', 30.40094, 130.97564], UC: ['uchi', 'Mu Center', 31.25098, 131.08213], KI: ['kii', 'Space One Pad', 33.54422, 135.8895], TK: ['taiki', 'LC-1'],
  F1: ['shar', 'FLP', 13.733, 80.235], F2: ['shar', 'SLP', 13.7199, 80.2304], F0: ['shar', ''], B31: ['baikonur', '31/6', 45.99603, 63.564], PL: ['plesetsk', ''], VO: ['vostochny', '1S', 51.8844, 128.33393],
  WU: ['wallops', '', 37.93861, -75.45942], W0A: ['wallops', 'LA-0A', 37.8337, -75.4881], W0C: ['wallops', 'LC-2 (LA-0C)', 37.83326, -75.48824], W0D: ['wallops', 'LC-3 (LA-0D)', 37.83217, -75.4899],
  BO: ['bowen', 'Eris Pad', -19.95815, 148.11295], AN: ['andoya', 'Orbital Launch Pad', 69.1084, 15.5895], SF: ['saxa', 'Fredo', 60.8187, -0.7742], SU: ['saxa', ''], ES: ['esrange', 'LC-3B', 67.87737, 21.165], AL: ['alcantara', 'HANBIT Pad', -2.31698, -44.36873], NA: ['naro', 'LC-2', 34.43187, 127.53507], JE: ['jeju', '海上平台 / Offshore', 33.21667, 126.36667], SA: ['spam', 'Spaceport America', 32.99028, -106.97192]
};

const RAW = `113d7d42|Long March 2C|Unknown Payload|2026-12-24T14:25:00Z|2026-12-24T14:21:00Z|2026-12-24T14:46:00Z|h|Go|X3|?|unk
3cdb9dee|Falcon 9 Block 5|Starlink Group 15-21|2026-12-24T19:47:00Z|2026-12-24T19:47:00Z|2026-12-24T23:47:00Z|I|Go|4E|LEO|com
517a5db1|Long March 4B|Unknown Payload|2026-12-26T11:40:00Z|2026-12-26T11:32:00Z|2026-12-26T11:54:00Z|h|Go|J94|?|unk
5aa3575e|Electron|BlackSky Gen-3 7|2026-12-26T12:45:00Z|2026-12-26T12:45:00Z|2026-12-26T15:00:00Z|h|Go|M|LEO|eo
fa12ae06|Smart Dragon 3|Geely Constellation Group 07?|2026-12-27T00:50:00Z|2026-12-27T00:41:00Z|2026-12-27T01:02:00Z|h|Go|HS|LEO|com
0825dab9|Falcon 9 Block 5|USSF-494|2026-12-28T01:48:00Z|2026-12-28T01:48:00Z|2026-12-28T05:48:00Z|I|Go|4E|LEO|gov
912a8aee|Vega-C|IRIDE 1|2026-12-28T09:44:25Z|2026-12-28T09:44:25Z|2026-12-28T09:44:25Z|S|Go|ELV|LEO|eo
935c53f8|Falcon 9 Block 5|Starlink Group 15-19|2026-12-30T18:21:00Z|2026-12-30T18:21:00Z|2026-12-30T22:21:00Z|I|Go|4E|LEO|com
82949491|Soyuz 2.1b/Fregat|Kosmos (EKS 7/Tundra 7?)|2026-12-31|||M|TBD|PL|HEO|gov
56ca6058|Falcon 9 Block 5|NROL-195|2027-01-03T08:50:00Z|2027-01-03T08:50:00Z|2027-01-03T12:50:00Z|I|TBC|4E|LEO|gov
21561fba|H3-30|IGS Optical Time Diversification 1|2027-01-10T23:00:00Z|2027-01-10T23:00:00Z|2027-01-11T01:00:00Z|I|Go|T2|LEO|gov
2827cda3|Long March 12|SatNet LEO Group TBD?|2027-01-16T14:00:00Z|2027-01-16T14:00:00Z|2027-01-16T18:00:00Z|h|TBC|WC2|LEO|com
07e945c1|Atlas V N22|Starliner-1|2027-01-19T19:35:00Z|2027-01-19T19:35:00Z|2027-01-19T19:35:00Z|I|TBC|41|LEO|crew
7149bbf6|KAIROS|JSDF SDA Demonstration satellite|2027-01-22T06:00:00Z|2027-01-22T06:00:00Z|2027-01-22T06:20:00Z|I|Go|KI|SSO|ssa
0d6ad64c|Electron|Aspera|2027-01-29|||D|TBD|M|LEO|sci
22e117bf|Ariane 62|Metop-SG B1|2027-01-31|||M|TBD|A4|SSO|eo
c277ebf9|Falcon 9 Block 5|Amazon Leo (LF-05)|2027-01-31|||M|TBD|40|LEO|com
602dd99f|Falcon 9 Block 5|Amazon Leo (LF-06)|2027-01-31|||M|TBD|40|LEO|com
de3d5d91|Falcon 9 Block 5|Axiom Space Mission 5|2027-01-31|||M|TBD|40|LEO|crew
542a51bb|Falcon 9 Block 5|SDA Tranche 2 Transport Layer C|2027-01-31|||M|TBD|CC|PO|gov
5276b922|Falcon 9 Block 5|SDA Tranche 2 Transport Layer F|2027-01-31|||M|TBD|4E|PO|gov
d3bd7fb2|Falcon Heavy|Griffin Mission One|2027-01-31|||M|TBD|39A|LO|lun
e59ff9a4|SSLV|AayulSAT-1A & others|2027-01-31|||M|TBD|F1|LEO|tech
edede59d|Starship|Starlink Group 30-1 (Starship Flight 17)|2027-01-31|||M|TBD|SS|LEO|com
3ac1bd74|Astra Rocket 4|Maiden Flight|2027-01-31|||Q|TBD|WU|LEO|test
cb0c27fd|Epsilon S|Demo Flight|2027-02-01T03:30:00Z|2027-02-01T03:30:00Z|2027-02-01T08:00:00Z|I|Go|UC|SSO|test
d1a3807e|Firefly Alpha Block 2|QuickSounder|2027-02-15|||D|TBD|2W|SSO|eo
2cbdca30|H3-22|JSDF SDA satellite|2027-02-27T06:50:00Z|2027-02-27T06:50:00Z|2027-02-27T08:30:00Z|I|Go|T2|GTO|gov
0b85fcca|Ariane 62|Galileo L15 (FOC FM28 & FM31)|2027-02-28|||M|TBD|A4|MEO|nav
3624047e|Falcon 9 Block 5|SDA Tranche 2 Transport Layer G|2027-02-28|||M|TBD|4E|PO|gov
8d066e3a|Falcon 9 Block 5|SICRAL 3A|2027-02-28|||M|TBD|CC|GTO|com
22023c17|Falcon 9 Block 5|Transporter 19 (Dedicated SSO Rideshare)|2027-02-28|||M|TBD|4E|SSO|ride
a5e81552|New Glenn|Raven-1|2027-02-28|||M|TBD|36|GTO|ssa
526b4a0f|Ariane 62 Block 2|PLATO|2027-03-31|||M|TBD|A4|L2|sci
a5556e79|Falcon 9 Block 5|Crew-14|2027-03-31|||M|TBD|40|LEO|crew
cedcc397|Falcon 9 Block 5|SDA Tranche 2 Transport Layer H|2027-03-31|||M|TBD|4E|PO|gov
0c69c87a|Soyuz 2.1a|Soyuz MS-30|2027-03-31|||M|TBD|B31|LEO|crew
c73425e7|Ariane 62|Galileo L16 (FOC FM29 & FM30)|2027-03-31|||Q|TBD|A4|MEO|nav
eda0f3bb|Electron|TSIS-2|2027-03-31|||Q|TBD|M|SSO|sci
304b8810|Eris-1|Flight Two|2027-03-31|||Q|TBD|BO|LEO|test
9bfa0324|Falcon 9 Block 5|5x Astranis MicroGEO|2027-03-31|||Q|TBD|CC|GTO|com
11b218b1|Falcon 9 Block 5|BlueBird 14-16 (Block 2 #9-11)|2027-03-31|||Q|TBD|40|LEO|com
e61d353c|Falcon 9 Block 5|Globalstar 2-R Mission 2 (x 9)|2027-03-31|||Q|TBD|40|LEO|com
4cc61288|Falcon 9 Block 5|Haven-1|2027-03-31|||Q|TBD|CC|LEO|crew
0c26b3d4|Falcon 9 Block 5|Nova-C IM-3|2027-03-31|||Q|TBD|CC|LO|lun
bb34dbf6|Falcon 9 Block 5|WSF-M2 & BLAZE-2 (USSF-178)|2027-03-31|||Q|TBD|4E|PO|eo
dfac5ab7|LVM-3|Gaganyaan-1|2027-03-31|||Q|TBD|F2|LEO|test
f0460950|New Glenn|BlueBird 17-19 (Block 2 #12-14)|2027-03-31|||Q|TBD|36|LEO|com
98ec4234|New Glenn|Blue Moon Pathfinder|2027-03-31|||Q|TBD|36|LEO|lun
260a062e|Nova|AstroForge Autonomy-1 (Demo Flight)|2027-03-31|||Q|TBD|14|LEO|test
90232cff|PSLV-XL|EOS-10 (Oceansat-3A)|2027-03-31|||Q|TBD|F1|SSO|eo
b5a9bccb|PSLV-XL|TDS-01|2027-03-31|||Q|TBD|F1|GTO|tech
dff42a2e|Spectrum|AT-Astra and Others (Spectrum Flight 3)|2027-03-31|||Q|TBD|AN|SSO|tech
cf2647a7|Vikram-I|NILA III & SCOPE|2027-03-31|||Q|TBD|F1|LEO|tech
d89815f1|Falcon 9 Block 5|Bandwagon 6 (Dedicated Mid-Inclination Rideshare)|2027-04-30|||M|TBD|40|LEO|ride
0d7dd3ae|Falcon 9 Block 5|Turkish Lunar Mission-1 (TLM-1)|2027-04-30|||M|TBD|40|LO|lun
91f5f940|Vega-C|KOMPSAT-6 & PLATiNO 1|2027-04-30|||M|TBD|ELV|SSO|eo
71f2a458|Falcon 9 Block 5|SDA Tranche 2 Transport Layer I|2027-05-31|||M|TBD|CC|PO|gov
00e88b18|Electron|PolSIR-1|2027-06-30|||M|TBD|M|LEO|eo
b40f5810|Electron|PolSIR-2|2027-06-30|||M|TBD|M|LEO|eo
9642cfef|Falcon 9 Block 5|KOMPSAT-7A|2027-06-30|||M|TBD|CC|SSO|eo
f3763818|Falcon 9 Block 5|SDA Tranche 2 Transport Layer J|2027-06-30|||M|TBD|CC|PO|gov
7e8171b8|Falcon 9 Block 5|Transporter 20 (Dedicated SSO Rideshare)|2027-06-30|||M|TBD|4E|SSO|ride
48a578ae|New Glenn|Blue Origin HLS LEO Demo|2027-06-30|||M|TBD|36|LEO|crew
8034d81b|SLS Block 1|Artemis III|2027-06-30|||M|TBD|39B|LEO|crew
b97ec300|Starship|SpaceX HLS LEO Demo|2027-06-30|||M|TBD|SS|LEO|crew
104004ff|Falcon 9 Block 5|SDA Tranche 2 Tracking Layer C|2027-06-30|||Q|TBD|CC|PO|gov
870f6e2b|Falcon 9 Block 5|SDA Tranche 2 Tracking Layer D|2027-06-30|||Q|TBD|CC|PO|gov
02e34864|Falcon 9 Block 5|Trinity|2027-06-30|||Q|TBD|CC|GTO|tech
a2234679|H3-24|HTV-X2|2027-06-30|||Q|TBD|T2|LEO|sup
cb926da0|H3-30|IGS Optical 9|2027-06-30|||Q|TBD|T2|SSO|gov
13db71e3|PSLV-CA|ISSA-J1|2027-06-30|||Q|TBD|F0|LEO|tech
3631c659|Spectrum|Tom & Jerry|2027-06-30|||Q|TBD|AN|LEO|tech
6b89cfc8|SR75|Flight 2|2027-06-30|||Q|TBD|SU|Sub|test
6ef4751b|Vulcan|USSF-95|2027-06-30|||Q|TBD|41|MEO|gov
a67b40f9|Vulcan VC4L|Dream Chaser CRS 2 Flight 1|2027-06-30|||Q|TBD|41|LEO|test
e30e5e42|Falcon 9 Block 5|Dragon CRS-2 SpX-36|2027-06-30|||H|TBD|40|LEO|sup
2d0472b9|Falcon 9 Block 5|SDA Tranche 1 Tracking Layer A|2027-06-30|||H|TBD|4E|PO|gov
dca8749f|Falcon 9 Block 5|SDA Tranche 1 Tracking Layer C|2027-06-30|||H|TBD|4E|PO|gov
a9ee8337|Falcon 9 Block 5|SDA Tranche 1 Tracking Layer D|2027-06-30|||H|TBD|4E|PO|gov
4541ce85|Falcon 9 Block 5|SDA Tranche 1 Transport Layer D|2027-06-30|||H|TBD|4E|PO|gov
c5783e2b|Falcon 9 Block 5|SDA Tranche 1 Transport Layer F|2027-06-30|||H|TBD|4E|PO|gov
fc1bd321|Falcon 9 Block 5|VICTUS SURGO|2027-06-30|||H|TBD|CC|LEO|gov
7c891a0b|HANBIT-Nano|InnoSat-0|2027-06-30|||H|TBD|AL|LEO|tech
63b7d43c|Minotaur IV|EWS OD-1|2027-06-30|||H|TBD|S8|SSO|eo
a8c191e1|Miura 5|Maiden Flight|2027-06-30|||H|TBD|DI|SSO|test
846775f9|Vega-C|CSG-4|2027-06-30|||H|TBD|ELV|SSO|eo
c75c006e|Falcon 9 Block 5|USSF-149|2027-06-30|||F|TBD|CC|?|gov
11e5e716|Falcon Heavy|NROL-86|2027-06-30|||F|TBD|39A|?|gov
1c4ac109|Falcon Heavy|USSF-155|2027-06-30|||F|TBD|39A|?|gov
06648c69|Falcon Heavy|WGS-12 (USSF-206)|2027-06-30|||F|TBD|39A|GTO|gov
c6cd904e|Vulcan VC4S|NROL-88|2027-06-30|||F|TBD|41|?|gov
f3a1a032|Falcon 9 Block 5|Vast-PAM-1 (Vast ISS Mission 1)|2027-07-13|||D|TBD|40|LEO|crew
99875c7b|Falcon 9 Block 5|Haven-1 Crew-1|2027-07-31|||M|TBD|40|LEO|crew
50a054f3|Falcon 9 Block 5|COSI (Compton Spectrometer and Imager)|2027-08-31|||M|TBD|40|LEO|sci
ce1317de|Falcon 9 Block 5|Telesat Lightspeed 1|2027-09-30|||Q|TBD|CC|LEO|com
ac02da00|H3-22|ETS-9|2027-09-30|||Q|TBD|T2|GTO|com
c07cac30|Falcon 9 Block 5|Arabsat 7A|2027-10-31|||M|TBD|CC|GTO|com
a831a433|Falcon 9 Block 5|Transporter 21 (Dedicated SSO Rideshare)|2027-10-31|||M|TBD|4E|SSO|ride
2b33643b|Falcon 9 Block 5|SICRAL 3B|2027-11-30|||M|TBD|CC|GTO|com
5756f935|Vega-C|PLATiNO 2|2027-11-30|||M|TBD|ELV|SSO|eo
0dd110e8|Vega-C|Sentinel CO2M-A|2027-11-30|||M|TBD|ELV|SSO|eo
d88a9bd5|Falcon 9 Block 5|JPSS 4 (Joint Polar Satellite System spacecraft No. 4)|2027-12-31|||M|TBD|4E|SSO|eo
37908d2e|Falcon 9 Block 5|Exolaunch Exo-1|2027-12-31|||Q|TBD|4E|LEO|ride
388a2d4d|Falcon 9 Block 5|MUSE (Multi-slit Solar Explorer)|2027-12-31|||Q|TBD|4E|SSO|sci
f615ff6a|Falcon 9 Block 5|Thor 8|2027-12-31|||Q|TBD|CC|GTO|com
ba9e5260|H3|Mid-Inclination Rideshare|2027-12-31|||Q|TBD|T2|LEO|ride
c5ebc8b1|New Glenn|Blue Moon Pathfinder Mission 2 & VIPER|2027-12-31|||Q|TBD|36|LEO|lun
64730687|Vega-C|CRISTAL-A|2027-12-31|||Q|TBD|ELV|SSO|eo
86d2e053|Ariane 6|NEXUS-1|2027-12-31|||H|TBD|A4|GEO|tech
97a7bd4f|Falcon 9 Block 5|Al Yah 4|2027-12-31|||H|TBD|CC|GTO|com
4548bcd5|Falcon 9 Block 5|FOO Fighter (F2)|2027-12-31|||H|TBD|CC|LEO|gov
67787be2|Falcon 9 Block 5|GEO-KOMPSAT-3|2027-12-31|||H|TBD|CC|GTO|com
01642f58|Falcon 9 Block 5|Nova-C IM-4 & 2 Lunar Data Relay Satellites|2027-12-31|||H|TBD|CC|LO|lun
b40ee62a|Maia|Demo Flight|2027-12-31|||H|TBD|ELS|LEO|test
024ed75e|Ariane 64|Hellas Sat 5|2027-12-31|||Y|TBD|A4|GTO|com
a0d9fb66|Ariane 64|OneWeb L?|2027-12-31|||Y|TBD|A4|PO|com
dd8476ff|Ariane 64|Optus-11|2027-12-31|||Y|TBD|A4|GTO|com
280fba47|Electron|BlackSky Gen-3 8|2027-12-31|||Y|TBD|M|LEO|eo
54e907ad|Electron|BlackSky Gen-3 9|2027-12-31|||Y|TBD|M|LEO|eo
2ac11595|Electron|GDC Sword|2027-12-31|||Y|TBD|M|LEO|sci
f9a8c9f6|Electron|iQPS Launch 11|2027-12-31|||Y|TBD|M|LEO|eo
8f8bfb94|Electron|StriX Launch 15|2027-12-31|||Y|TBD|M|SSO|eo
87c80b02|Electron|StriX Launch 16|2027-12-31|||Y|TBD|M|SSO|eo
815e263d|Electron|StriX Launch 17|2027-12-31|||Y|TBD|M|SSO|eo
387aadc6|Falcon 9 Block 5|Blue Ghost Lunar Lander Mission 2|2027-12-31|||Y|TBD|CC|LO|lun
c42d6d44|Falcon 9 Block 5|Chinggis Sat|2027-12-31|||Y|TBD|CC|GTO|com
d18f2e53|Falcon 9 Block 5|COMSATBw 3 Sparrow|2027-12-31|||Y|TBD|40|GTO|gov
212bf524|Falcon 9 Block 5|Crew-15|2027-12-31|||Y|TBD|40|LEO|crew
4d3943e9|Falcon 9 Block 5|Cygnus CRS-2 NG-22|2027-12-31|||Y|TBD|CC|LEO|sup
864801e2|Falcon 9 Block 5|Cygnus CRS-2 NG-26|2027-12-31|||Y|TBD|40|LEO|sup
01ca3653|Falcon 9 Block 5|Inmarsat-7 F1 (GX-7)|2027-12-31|||Y|TBD|40|GTO|com
7ec9195a|Falcon 9 Block 5|JSAT-32|2027-12-31|||Y|TBD|CC|GTO|com
dfd444f9|Falcon 9 Block 5|Rivada 1|2027-12-31|||Y|TBD|4E|PO|com
20fa8dc4|Falcon 9 Block 5|Rivada 2|2027-12-31|||Y|TBD|4E|PO|com
ab932c60|Falcon 9 Block 5|Rivada 3|2027-12-31|||Y|TBD|4E|PO|com
2f31a7f0|Falcon 9 Block 5|Rivada 4|2027-12-31|||Y|TBD|4E|PO|com
fa895702|Falcon 9 Block 5|Rivada 5|2027-12-31|||Y|TBD|4E|PO|com
46d6822b|Falcon 9 Block 5|Rivada 6|2027-12-31|||Y|TBD|4E|PO|com
1fa3741c|Falcon 9 Block 5|Rivada 7|2027-12-31|||Y|TBD|4E|PO|com
7d77bd89|Falcon 9 Block 5|Rivada 8|2027-12-31|||Y|TBD|4E|PO|com
5ce7e9b6|Falcon 9 Block 5|Rivada 9|2027-12-31|||Y|TBD|4E|PO|com
511a3ef8|Falcon 9 Block 5|Rivada 10|2027-12-31|||Y|TBD|4E|PO|com
d08d8b46|Falcon 9 Block 5|Rivada 11|2027-12-31|||Y|TBD|4E|PO|com
bf5c6fa2|Falcon 9 Block 5|Rivada 12|2027-12-31|||Y|TBD|4E|PO|com
0a07a23e|Falcon 9 Block 5|SDA Tranche 2 Tracking Layer A|2027-12-31|||Y|TBD|CC|PO|gov
cb1762f0|Falcon 9 Block 5|SDA Tranche 2 Tracking Layer B|2027-12-31|||Y|TBD|CC|PO|gov
c703fab3|Falcon 9 Block 5|SDA Tranche 2 Transport Layer A|2027-12-31|||Y|TBD|4E|PO|gov
71df1dd0|Falcon 9 Block 5|SDA Tranche 2 Transport Layer D|2027-12-31|||Y|TBD|CC|PO|gov
71ed4649|Falcon 9 Block 5|SDA Tranche 2 Transport Layer E|2027-12-31|||Y|TBD|4E|PO|gov
a532fa7d|Falcon 9 Block 5|Skynet 6A|2027-12-31|||Y|TBD|CC|GTO|com
428edcbe|Falcon 9 Block 5|Telesat Lightspeed 2|2027-12-31|||Y|TBD|CC|LEO|com
d6615c37|Falcon 9 Block 5|Telesat Lightspeed 3|2027-12-31|||Y|TBD|CC|LEO|com
adfc829a|Falcon 9 Block 5|Telesat Lightspeed 4|2027-12-31|||Y|TBD|CC|LEO|com
98b905bb|Falcon 9 Block 5|Telesat Lightspeed 5|2027-12-31|||Y|TBD|CC|LEO|com
ad00f137|Falcon 9 Block 5|Telesat Lightspeed 6|2027-12-31|||Y|TBD|CC|LEO|com
1ce39fa1|Falcon 9 Block 5|Telesat Lightspeed 7|2027-12-31|||Y|TBD|CC|LEO|com
acf48226|Falcon 9 Block 5|Telesat Lightspeed 8|2027-12-31|||Y|TBD|CC|LEO|com
9bb0b2d4|Falcon 9 Block 5|Telesat Lightspeed 9|2027-12-31|||Y|TBD|CC|LEO|com
fd7610d8|Falcon 9 Block 5|Telesat Lightspeed 10|2027-12-31|||Y|TBD|CC|LEO|com
28df7f2b|Falcon 9 Block 5|Telesat Lightspeed 11|2027-12-31|||Y|TBD|CC|LEO|com
3c0ec64f|Falcon 9 Block 5|Telesat Lightspeed 12|2027-12-31|||Y|TBD|CC|LEO|com
271b3134|Falcon 9 Block 5|Telesat Lightspeed 13|2027-12-31|||Y|TBD|CC|LEO|com
887ed4ee|Falcon 9 Block 5|Telesat Lightspeed 14|2027-12-31|||Y|TBD|CC|LEO|com
d259059a|Falcon 9 Block 5|Thaicom 10|2027-12-31|||Y|TBD|CC|GTO|com
4c78e865|Falcon 9 Block 5|USSF-31|2027-12-31|||Y|TBD|CC|GEO|gov
7d1736d2|Falcon Heavy|Astrobotic-3|2027-12-31|||Y|TBD|39A|LO|lun
c1bd775a|Falcon Heavy|USSF-75|2027-12-31|||Y|TBD|39A|GEO|gov
875ba957|Firefly Alpha Block 2|ConnectedCosmos Launch 1|2027-12-31|||Y|TBD|2W|PO|com
d47cbca4|Firefly Alpha Block 2|ConnectedCosmos Launch 2|2027-12-31|||Y|TBD|2W|PO|com
c71bc50d|Firefly Alpha Block 2|ConnectedCosmos Launch 3|2027-12-31|||Y|TBD|2W|PO|com
80b587cd|Firefly Alpha Block 2|ConnectedCosmos Launch 4|2027-12-31|||Y|TBD|2W|PO|com
c0dc723a|Firefly Alpha Block 2|INCUS|2027-12-31|||Y|TBD|W0A|LEO|eo
b94b49fc|Firefly Alpha Block 2|TacSat|2027-12-31|||Y|TBD|2W|LEO|tech
05864985|Gaganyaan Abort Test Booster|TV-D2|2027-12-31|||Y|TBD|F1|Sub|test
4ca86de3|Gravity-2|Demo Flight|2027-12-31|||Y|TBD|HU|?|test
c101b9da|GSLV Mk II|IDRSS-1|2027-12-31|||Y|TBD|F2|GTO|com
220e6d9f|GSLV Mk II|IDRSS-2|2027-12-31|||Y|TBD|F2|GTO|com
e72fc491|GSLV Mk II|IRNSS-1M (NVS-04)|2027-12-31|||Y|TBD|F2|GTO|nav
9adfa645|GSLV Mk II|IRNSS-1N (NVS-05)|2027-12-31|||Y|TBD|F2|GTO|nav
be50d3a3|H3-24|HTV-X3|2027-12-31|||Y|TBD|T2|LEO|sup
0196fba7|HASTE|Leidos-4|2027-12-31|||Y|TBD|W0C|Sub|gov
71489c66|HASTE|Leidos-5|2027-12-31|||Y|TBD|W0C|Sub|gov
84f8dd64|Hyperbola-3|Demo Flight|2027-12-31|||Y|TBD|WC2|?|test
8d2a11e2|Long March 10A|Demo Flight|2027-12-31|||Y|TBD|W301|?|test
408a4633|Long March 10|Demo Flight|2027-12-31|||Y|TBD|W301|?|test
dc570565|Long March 12A|Flight 2|2027-12-31|||Y|TBD|J12|LEO|test
928dbe8e|Long March 5B|Xuntian Telescope|2027-12-31|||Y|TBD|W101|LEO|sci
9d402fb6|Long March 5|Chang'e 7|2027-12-31|||Y|TBD|W101|LO|lun
7114b2dd|LVM-3|Chandrayaan-4 First Launch|2027-12-31|||Y|TBD|F2|LO|lun
8243925d|LVM-3|Chandrayaan-4 Second Launch|2027-12-31|||Y|TBD|F2|LO|lun
ca680864|LVM-3|Gaganyaan-2|2027-12-31|||Y|TBD|F2|LEO|test
f2b6ed2a|LVM-3|Gaganyaan-3|2027-12-31|||Y|TBD|F2|LEO|test
6addcdf6|LVM-3|Gaganyaan-4|2027-12-31|||Y|TBD|F2|LEO|crew
0cf92611|LVM-3|GSAT-32 (GSAT-N3)|2027-12-31|||Y|TBD|F2|GTO|com
9e1f0741|Maia|OneWeb L?|2027-12-31|||Y|TBD|ELS|LEO|com
9e27a1ed|Mir|Demo Flight|2027-12-31|||Y|TBD|JE|LEO|test
6e70fc5d|Miura 5|2 x Tritó|2027-12-31|||Y|TBD|DI|LEO|com
a8d8d683|Nebula-1|Demo Flight|2027-12-31|||Y|TBD|HL|Sub|test
a96ece1c|Neutron|Maiden Flight|2027-12-31|||Y|TBD|W0D|?|test
8bd239c0|Neutron|NZSA Venus Mission|2027-12-31|||Y|TBD|W0D|ESC|sci
ca3d56b7|New Glenn|Amazon Leo (LN-01)|2027-12-31|||Y|TBD|36|LEO|com
628749e8|Nuri|NeonSat-7 to 11|2027-12-31|||Y|TBD|NA|SSO|eo
9c377972|PSLV|ConnectedCosmos|2027-12-31|||Y|TBD|F1|LEO|com
36c05136|PSLV|RISAT-2A|2027-12-31|||Y|TBD|F1|LEO|gov
91b13c6c|RFA One|Maiden Flight|2027-12-31|||Y|TBD|SF|SSO|test
61ba04f7|Skyrora XL|Maiden flight|2027-12-31|||Y|TBD|SF|SSO|test
9536659f|SL1|Demo Flight|2027-12-31|||Y|TBD|SU|LEO|test
863a3530|Soyuz 2.1b/Fregat-M|Luna 26|2027-12-31|||Y|TBD|VO|LO|lun
f8f0f404|SpaceShipTwo|Purdue 1|2027-12-31|||Y|TBD|SA|Sub|sci
60f4ba6c|Spectrum|1 x Pelican satellite|2027-12-31|||Y|TBD|AN|SSO|eo
709a84b8|Spectrum|ADRAS-J2|2027-12-31|||Y|TBD|AN|SSO|tech
b565ab64|Spectrum|Cassini|2027-12-31|||Y|TBD|AN|LEO|tech
34141812|Spectrum|ELS-R1|2027-12-31|||Y|TBD|AN|LEO|tech
b48e32c5|Spectrum|ΣYNDEO-3|2027-12-31|||Y|TBD|AN|LEO|tech
a8efd555|SSLV|SBS-3|2027-12-31|||Y|TBD|F1|LEO|gov
7bb96f12|SSLV|Space MAITRI|2027-12-31|||Y|TBD|F1|LEO|tech
2e37a196|Terran R|Intelsat-1|2027-12-31|||Y|TBD|16|?|com
3b94ad50|Themis Demonstrator|T1H-1|2027-12-31|||Y|TBD|ES|Sub|test
b3a7aacd|Unknown|Owlet-01|2027-12-31|||Y|TBD|CC|LEO|ssa
581d1d85|Unknown|VCLS Demo 2 Mission One|2027-12-31|||Y|TBD|CC|LEO|tech
54947a0d|Vega-C|Amazonia-1B|2027-12-31|||Y|TBD|ELV|SSO|eo
0ceb26c9|Vega-C|FORMOSAT-8C|2027-12-31|||Y|TBD|ELV|SSO|eo
258cbb6a|Vega-C|FORUM|2027-12-31|||Y|TBD|ELV|SSO|eo
eaff0f48|Vega-C|IRIDE 2|2027-12-31|||Y|TBD|ELV|SSO|eo
dc5b8553|Vega-E|Maiden flight|2027-12-31|||Y|TBD|A3|SSO|test
6f7eb79a|Vulcan|NROL-100|2027-12-31|||Y|TBD|3E|?|gov
36570751|Vulcan|NROL-109|2027-12-31|||Y|TBD|41|?|gov
0a8cb805|Vulcan|NROL-56|2027-12-31|||Y|TBD|41|?|gov
ac92d963|Vulcan|NROL-64|2027-12-31|||Y|TBD|41|?|gov
57109ff0|Vulcan|NROL-73|2027-12-31|||Y|TBD|3E|?|gov
be192717|Vulcan|NROL-83|2027-12-31|||Y|TBD|3E|?|gov
317a2749|Vulcan|SDA Tranche 1 Tracking Layer B|2027-12-31|||Y|TBD|3E|PO|gov
fcbc4550|Vulcan|SDA Tranche 1 Tracking Layer E|2027-12-31|||Y|TBD|3E|PO|gov
1e74ee8f|Vulcan|SDA Tranche 2 Transport Layer B|2027-12-31|||Y|TBD|3E|PO|gov
eb8cbca7|Vulcan|SILENTBARKER 2/NROL-118|2027-12-31|||Y|TBD|41|GEO|gov
87ecb84a|Vulcan|STP-5|2027-12-31|||Y|TBD|41|LEO|gov
0a399395|Vulcan|USSF-114|2027-12-31|||Y|TBD|3E|?|gov
d40b57ec|Vulcan|USSF-16|2027-12-31|||Y|TBD|41|?|gov
06201706|Vulcan|USSF-23|2027-12-31|||Y|TBD|41|?|gov
d055f3cc|Vulcan|USSF-43|2027-12-31|||Y|TBD|41|?|gov
b32689fe|Vulcan|USSF-57|2027-12-31|||Y|TBD|41|GTO|gov
d55d90ff|Vulcan VC4L|Dream Chaser CRS 2 Flight 2|2027-12-31|||Y|TBD|41|LEO|sup
649bf8ed|Vulcan|WGS-11|2027-12-31|||Y|TBD|41|GTO|gov
ed2bf159|Zéphyr|Maiden Flight|2027-12-31|||Y|TBD|ET3|LEO|test
4f68b074|ZERO|Maiden Flight|2027-12-31|||Y|TBD|TK|LEO|test`;

// 已公布的专属直播、任务页、时间表与助推器(快照时刻);[发布者, 网址, 是否官方]
const F9T = { maxq: 68, meco: 146, sep: 149, ses: 156, fair: 178, eb0: 361, eb1: 384, lb0: 478, land: 501, seco: 519, ses2: 3181, seco2: 3183, dep: 3714 };
const EXTRA = {
  '912a8aee': { v: [['ESA', 'https://www.youtube.com/watch?v=Y4-I-_FLO8w', 1]], i: ['https://cnes.fr/en/node/3008'] },
  '935c53f8': { v: [['SpaceX', 'https://x.com/i/broadcasts/2LPlgaVYRjNkQa', 1], ['Space Affairs', 'https://www.youtube.com/watch?v=sS0NXLyR0k4', 0]], i: ['https://www.spacex.com/launches/sl-15-19'], T: { ...F9T, sep: 154, fair: 176, eb0: 364, eb1: 386, lb0: 481, land: 503 }, land: 'asds' },
  '3cdb9dee': { v: [['SpaceX', 'https://x.com/i/broadcasts/2dKrPqEaKJeVlP', 1]], i: ['https://www.spacex.com/launches/sl-15-21'], T: F9T, land: 'asds' },
  '56ca6058': { land: 'rtls' },
  '21561fba': { i: ['https://www.mhi.com/jp/news/261120.html'] },
  '07e945c1': { i: ['https://www.nasa.gov/blogs/commercialcrew/2026/12/17/nasa-boeing-programs-evaluate-starliner-readiness-during-review-for-starliner-1/', 'https://www.boeing.com/space/starliner/starliner-1'] }
};

const TYPES = {
  com: ['通信', '通信', 'Communications', '📡'], eo: ['对地观测', '地球観測', 'Earth observation', '🌍'], gov: ['政府/军用', '政府・軍事', 'Government', '🛡️'], crew: ['载人航天', '有人宇宙', 'Human spaceflight', '👩‍🚀'], sup: ['空间站货运', '補給', 'Station resupply', '📦'], sci: ['科学探测', '科学', 'Science', '🔭'], lun: ['月球探测', '月探査', 'Lunar', '🌙'], nav: ['导航', '測位', 'Navigation', '🧭'], ride: ['拼车发射', '相乗り', 'Rideshare', '🚌'], tech: ['技术试验', '技術実証', 'Technology', '🔧'], test: ['试飞', '試験飛行', 'Test flight', '🧪'], ssa: ['太空态势感知', '宇宙状況把握', 'Space surveillance', '📍'], unk: ['未公布', '未公表', 'Undisclosed', '❔']
};
const ORBITS = {
  LEO: ['近地轨道', '低軌道', 'Low Earth orbit'], SSO: ['太阳同步轨道', '太陽同期軌道', 'Sun-synchronous orbit'], PO: ['极地轨道', '極軌道', 'Polar orbit'], GTO: ['地球同步转移轨道', '静止トランスファ軌道', 'Geostationary transfer orbit'], GEO: ['直送地球静止轨道', '静止軌道へ直接投入', 'Direct to geostationary orbit'], MEO: ['中地球轨道', '中軌道', 'Medium Earth orbit'], HEO: ['大椭圆轨道', '長楕円軌道', 'Highly elliptical orbit'], LO: ['奔月', '月へ', 'To the Moon'], L2: ['日地 L2 点', '太陽・地球 L2', 'Sun–Earth L2'], ESC: ['飞往金星', '金星へ', 'To Venus'], Sub: ['亚轨道', '弾道飛行', 'Suborbital'], '?': ['轨道未公布', '軌道未公表', 'Orbit not published']
};

// 任务说明:按任务名匹配(新出现的同类任务也适用);都不匹配时用“类型 + 轨道”拼一句
const NOTES = [
  [/^Starlink/i, ['发射 SpaceX 星链卫星,提供宽带上网。', 'スペースXのスターリンク衛星を打ち上げ、ブロードバンド通信を提供。', 'A batch of SpaceX Starlink internet satellites.']],
  [/Geely/i, ['吉利星座组网卫星,用于通信与车辆高精度定位(任务名为推测)。', '吉利(ジーリー)の衛星コンステレーション。通信と車両の高精度測位に使う(任務名は推定)。', 'Geely constellation satellites for communications and precise vehicle positioning (mission name inferred).']],
  [/^SatNet/i, ['中国卫星互联网(国网)低轨组网卫星,预计 9 颗。', '中国の衛星インターネット「国網」の低軌道衛星、9機の見込み。', "Nine satellites are expected for China's SatNet broadband constellation."]],
  [/BlackSky/i, ['BlackSky 第三代高分辨率对地成像卫星。', 'BlackSkyの第3世代高分解能地球観測衛星。', 'A third-generation BlackSky high-resolution imaging satellite.']],
  [/IRIDE/i, ['意大利 IRIDE 对地观测星座的组网卫星,由欧空局协调。', 'ESAが調整するイタリアの地球観測衛星群IRIDEの衛星。', "Satellites for Italy's IRIDE Earth-observation constellation, coordinated by ESA."]],
  [/EKS|Tundra/i, ['俄罗斯导弹预警卫星(推测),运行在大椭圆轨道。', 'ロシアのミサイル早期警戒衛星とみられ、長楕円軌道を回る。', 'Believed to be a Russian missile early-warning satellite in a highly elliptical orbit.']],
  [/IGS/i, ['日本情报收集卫星(光学),用于安全保障与灾害监测。', '日本の情報収集衛星(光学)。安全保障と災害監視に使う。', 'A Japanese optical reconnaissance satellite for security and disaster monitoring.']],
  [/Starliner/i, ['波音星际客船无人货运飞行,前往国际空间站,同时检验改进后的系统。', 'ボーイングのスターライナーが無人で国際宇宙ステーションへ物資を運び、改良したシステムを確かめる。', 'An uncrewed Boeing Starliner flight carrying cargo to the ISS and checking system upgrades.']],
  [/JSDF SDA/i, ['日本自卫队的太空监视卫星,用来观察轨道上的其他航天器。', '自衛隊の宇宙状況監視衛星。軌道上のほかの衛星を見守る。', 'A Japan Self-Defense Forces satellite for watching other objects in orbit.']],
  [/Aspera/i, ['NASA 小型紫外望远镜,研究星系周围的炽热气体。', '銀河のまわりの高温ガスを調べるNASAの小型紫外線望遠鏡。', 'A small NASA ultraviolet telescope studying hot gas around galaxies.']],
  [/Metop/i, ['欧洲新一代极轨气象卫星。', '欧州の新世代極軌道気象衛星。', 'A new-generation European polar-orbiting weather satellite.']],
  [/Amazon Leo/i, ['亚马逊 Leo(原 Kuiper)宽带星座组网卫星。', 'アマゾンのブロードバンド衛星群「Leo」(旧Kuiper)の衛星。', "Satellites for Amazon's Leo broadband constellation (formerly Kuiper)."]],
  [/Axiom/i, ['Axiom 私人航天任务:一名指令长和三名私人航天员乘龙飞船前往国际空间站。', '民間のAxiom飛行。船長と民間飛行士3人がドラゴンで国際宇宙ステーションへ。', 'Axiom private mission: a commander and three private astronauts ride Dragon to the ISS.']],
  [/SDA Tranche \d Tracking/i, ['美国太空发展局的导弹跟踪卫星。', '米宇宙開発局のミサイル追跡衛星。', 'Missile-tracking satellites for the US Space Development Agency.']],
  [/SDA Tranche \d Transport/i, ['美国太空发展局的低轨数据中继卫星。', '米宇宙開発局の低軌道データ中継衛星。', 'Data-relay satellites for the US Space Development Agency.']],
  [/Griffin/i, ['Astrobotic 的“格里芬”月球着陆器首飞,搭载 FLIP 月球车。', 'Astroboticの月着陸機グリフィンの初飛行。FLIPローバーを搭載。', "First flight of Astrobotic's Griffin lunar lander, carrying the FLIP rover."]],
  [/Aayul/i, ['印度在轨加注技术试验卫星 AayulSAT 与多颗搭载卫星。', 'インドの軌道上燃料補給実証衛星AayulSATと相乗り衛星。', "India's AayulSAT in-orbit refuelling demo plus rideshare payloads."]],
  [/QuickSounder/i, ['NOAA 试验卫星,用翻新的微波探测仪获取极轨气象数据。', '整備したマイクロ波サウンダで極軌道の気象データを取るNOAAの試験衛星。', 'A NOAA pathfinder flying a refurbished microwave sounder for weather data.']],
  [/Galileo/i, ['两颗欧洲伽利略导航卫星。', '欧州の測位衛星ガリレオ2機。', "Two satellites for Europe's Galileo navigation system."]],
  [/SICRAL/i, ['意大利军用通信卫星。', 'イタリアの軍事通信衛星。', 'An Italian military communications satellite.']],
  [/Transporter|Bandwagon|Exo-1|Rideshare/i, ['拼车发射:一次送几十颗小卫星入轨。', '相乗り打ち上げ。多数の小型衛星をまとめて軌道へ運ぶ。', 'A rideshare flight carrying many small satellites at once.']],
  [/Raven-1/i, ['蓝色起源“渡鸦”航天器首次试验,携带太空监视传感器。', 'ブルーオリジンの宇宙機「Raven」の試験。宇宙監視センサーを搭載。', "A test of Blue Origin's Raven spacecraft with space-tracking sensors."]],
  [/PLATO/i, ['欧空局望远镜,在类太阳恒星周围寻找行星。', '太陽に似た星のまわりの惑星を探すESAの宇宙望遠鏡。', 'An ESA observatory searching for planets around Sun-like stars.']],
  [/^Crew-\d/i, ['NASA 商业载人任务:龙飞船送航天员往国际空间站轮换。', 'NASAの商業有人飛行。ドラゴンで宇宙飛行士を国際宇宙ステーションへ。', 'NASA commercial crew rotation to the ISS aboard Crew Dragon.']],
  [/Soyuz MS/i, ['联盟号载人飞船:两名俄罗斯航天员和一名 NASA 航天员前往国际空间站。', 'ソユーズ有人宇宙船。ロシア人2人とNASAの1人が国際宇宙ステーションへ。', 'A crewed Soyuz taking two cosmonauts and one NASA astronaut to the ISS.']],
  [/TSIS/i, ['NASA 卫星,测量太阳照到地球的总能量和光谱。', '地球に届く太陽エネルギーを測るNASAの衛星。', "A NASA satellite measuring the Sun's energy reaching Earth."]],
  [/Astranis/i, ['五颗 Astranis 小型静止轨道通信卫星。', 'Astranisの小型静止通信衛星5機。', 'Five small Astranis geostationary communications satellites.']],
  [/BlueBird/i, ['三颗 AST SpaceMobile 大型卫星,让普通手机直连卫星上网。', '普通の携帯電話と直接つながるAST SpaceMobileの大型衛星3機。', 'Three large AST SpaceMobile satellites that connect directly to ordinary phones.']],
  [/Globalstar/i, ['全球星低轨通信星座的补网卫星。', 'グローバルスターの低軌道通信網の交代衛星。', "Replacement satellites for Globalstar's low-orbit network."]],
  [/Haven-1 Crew/i, ['首批四名乘员前往 Haven-1 商业空间站,停留约 10 天。', '初の乗組員4人が商業宇宙ステーションHaven-1へ。約10日滞在。', 'First crew of four to the Haven-1 commercial station for about 10 days.']],
  [/Haven-1/i, ['Vast 公司的 Haven-1 商业空间站入轨。', 'Vast社の商業宇宙ステーションHaven-1を軌道へ。', "Launch of Vast's Haven-1 commercial space station."]],
  [/IM-3/i, ['直觉机器公司的 Nova-C 月球着陆器,带约 130 kg 载荷登月。', 'Intuitive Machinesの月着陸機Nova-C。約130kgの機器を月面へ。', "Intuitive Machines' Nova-C lander, taking about 130 kg of payloads to the Moon."]],
  [/IM-4/i, ['直觉机器公司第四次登月任务,并携带两颗月球中继卫星。', 'Intuitive Machinesの4回目の月着陸。月通信中継衛星2機も運ぶ。', "Intuitive Machines' fourth Moon landing, with two lunar relay satellites."]],
  [/WSF-M|EWS OD/i, ['美国太空军气象卫星,观测云、海面风与大气。', '米宇宙軍の気象衛星。雲や海上の風、大気を観測。', 'A US Space Force weather satellite observing clouds, ocean winds and the atmosphere.']],
  [/Gaganyaan-4/i, ['印度首次用自己的火箭和飞船送航天员入轨。', 'インド初の自国ロケットと宇宙船による有人軌道飛行。', "India's first crewed orbital flight on its own rocket and capsule."]],
  [/Gaganyaan/i, ['印度“加冈扬”载人飞船的无人轨道试飞。', 'インドの有人宇宙船ガガンヤーンの無人軌道試験。', "An uncrewed orbital test of India's Gaganyaan crew capsule."]],
  [/VIPER/i, ['“蓝月”着陆器把 NASA 的 VIPER 月球车送往月球南极找水冰。', '月着陸機ブルームーンがNASAのVIPERローバーを月の南極へ運び、氷を探す。', "A Blue Moon lander takes NASA's VIPER rover to the lunar south pole to look for ice."]],
  [/Blue Moon/i, ['蓝色起源“蓝月”MK1 月球着陆器首飞。', 'ブルーオリジンの月着陸機ブルームーンMK1の初飛行。', "First flight of Blue Origin's Blue Moon MK1 lunar lander."]],
  [/AstroForge/i, ['Stoke Space 新火箭 Nova 首飞,搭载小行星采矿公司 AstroForge 的航天器。', 'Stoke Spaceの新型ロケットNovaの初飛行。AstroForgeの宇宙機を搭載。', "Debut of Stoke Space's Nova rocket, carrying a spacecraft for asteroid miner AstroForge."]],
  [/Oceansat/i, ['印度海洋观测卫星:海水颜色、海面温度和风。', '海の色・海面水温・風を測るインドの海洋観測衛星。', 'An Indian ocean satellite measuring colour, surface temperature and winds.']],
  [/TDS-01/i, ['印度技术试验卫星:电推进、原子钟与量子通信。', '電気推進・原子時計・量子通信を試すインドの技術試験衛星。', 'An Indian technology satellite testing electric propulsion, atomic clocks and quantum links.']],
  [/AT-Astra/i, ['Isar 公司“光谱”火箭第三次试飞,带多颗小卫星。', 'Isar社スペクトラムの3回目の試験飛行。小型衛星を搭載。', "Third test of Isar's Spectrum rocket, with several small satellites."]],
  [/NILA/i, ['印度私营火箭 Vikram-I 第二次飞行,搭载两颗立方星。', 'インド民間ロケットVikram-Iの2回目の飛行。キューブサット2機を搭載。', 'Second flight of the private Indian Vikram-I, with two cubesats.']],
  [/TLM-1|Turkish/i, ['土耳其首个月球探测器,环绕月球研究水和磁场。', 'トルコ初の月探査機。月を周回して水や磁場を調べる。', "Turkey's first lunar spacecraft, orbiting the Moon to study water and magnetism."]],
  [/KOMPSAT-6/i, ['韩国与意大利的两颗雷达对地观测卫星。', '韓国とイタリアのレーダー地球観測衛星2機。', 'Two radar Earth-observation satellites, one South Korean and one Italian.']],
  [/GEO-KOMPSAT/i, ['韩国静止轨道通信卫星。', '韓国の静止通信衛星。', 'A South Korean geostationary communications satellite.']],
  [/KOMPSAT-7/i, ['韩国高分辨率光学对地观测卫星。', '韓国の高分解能光学観測衛星。', 'A South Korean high-resolution imaging satellite.']],
  [/PolSIR/i, ['NASA 立方星,观测热带高空冰云的昼夜变化。', '熱帯の高い氷雲の一日の変化を調べるNASAのキューブサット。', 'A NASA cubesat tracking daily changes in tropical ice clouds.']],
  [/Artemis III/i, ['四名航天员乘猎户座飞船入近地轨道,与月球着陆器对接试验。', '宇宙飛行士4人がオリオンで地球低軌道へ。月着陸機とのドッキングを試す。', 'Four astronauts fly Orion in low Earth orbit to test docking with lunar landers.']],
  [/HLS LEO Demo/i, ['载人月球着陆器在近地轨道与猎户座飞船对接演练,配合阿耳忒弥斯 3 号。', 'アルテミスIIIに合わせ、有人月着陸機が地球低軌道でオリオンとのドッキングを試す。', 'A crew lunar lander pathfinder that docks with Orion in low Earth orbit for Artemis III.']],
  [/Trinity/i, ['K2 Space 三颗大型平台试验卫星。', 'K2 Spaceの大型衛星バス試験機3機。', "Three test satellites for K2 Space's large platform."]],
  [/HTV-X/i, ['日本新一代货运飞船,给国际空间站送补给。', '日本の新型補給機。国際宇宙ステーションへ物資を届ける。', "Japan's new cargo ship resupplying the ISS."]],
  [/ISSA-J1/i, ['靠近并检查轨道上的两件大型太空垃圾。', '軌道上の大型デブリ2つに近づいて点検する。', 'Inspects two large pieces of debris up close in orbit.']],
  [/Tom & Jerry/i, ['两颗卫星演练交会与捕获,为在轨服务做准备。', '2機の衛星でランデブーと捕獲を試し、軌道上サービスに備える。', 'Two satellites practise rendezvous and capture for in-orbit servicing.']],
  [/USSF-95/i, ['中轨道导弹预警星座的首颗卫星。', '中軌道ミサイル警戒網の初号機。', 'First satellite of a medium-orbit missile-warning constellation.']],
  [/USSF-57/i, ['静止轨道导弹预警红外卫星首颗。', '静止軌道ミサイル警戒赤外線衛星の初号機。', 'First of three geostationary infrared missile-warning satellites.']],
  [/Dream Chaser/i, ['“追梦者”小型航天飞机入轨飞行。', '小型シャトル「ドリームチェイサー」の軌道飛行。', 'An orbital flight of the Dream Chaser spaceplane.']],
  [/SpX-\d|Cygnus/i, ['给国际空间站送补给和实验。', '国際宇宙ステーションへ物資と実験装置を届ける。', 'Cargo and experiments for the ISS.']],
  [/VICTUS/i, ['美国太空军快速响应发射演练。', '米宇宙軍の即応打ち上げ演習。', 'A US Space Force rapid-response launch exercise.']],
  [/InnoSat/i, ['韩国 Innospace 的技术试验卫星。', '韓国Innospaceの技術試験衛星。', "A technology satellite for South Korea's Innospace."]],
  [/CSG-4/i, ['意大利“地中海宇宙”第二代雷达卫星。', 'イタリアの第2世代COSMO-SkyMedレーダー衛星。', 'An Italian second-generation COSMO-SkyMed radar satellite.']],
  [/WGS/i, ['美军宽带全球通信卫星。', '米軍の広帯域通信衛星。', 'A US military wideband communications satellite.']],
  [/Vast-PAM/i, ['四名私人乘员(含法国航天员佩斯凯)乘龙飞船去国际空间站,最多两周。', '民間乗員4人(仏のペスケ飛行士を含む)がドラゴンで国際宇宙ステーションへ。最長2週間。', 'Four private crew, including Thomas Pesquet, fly Dragon to the ISS for up to two weeks.']],
  [/COSI/i, ['NASA 伽马射线望远镜,研究恒星死亡等高能现象。', '星の死など高エネルギー現象を調べるNASAのガンマ線望遠鏡。', 'A NASA gamma-ray telescope studying dying stars and other high-energy events.']],
  [/Lightspeed/i, ['加拿大 Telesat 光速低轨宽带星座卫星。', 'カナダTelesatの低軌道ブロードバンド衛星群Lightspeedの衛星。', "Satellites for Telesat's Lightspeed low-orbit broadband network."]],
  [/ETS-9/i, ['日本工程试验卫星九号,验证新一代大功率通信卫星平台。', '技術試験衛星9号機。次世代の大電力通信衛星バスを実証。', "Japan's Engineering Test Satellite 9, proving a new high-power satellite bus."]],
  [/PLATiNO 2/i, ['意大利小型对地观测卫星,带热红外相机和 NASA 气溶胶仪器。', 'イタリアの小型地球観測衛星。熱赤外カメラとNASAのエアロゾル観測装置を搭載。', 'An Italian minisatellite with a thermal imager and a NASA aerosol instrument.']],
  [/CO2M/i, ['欧盟“哥白尼”卫星,监测人类活动排放的二氧化碳。', '人間活動によるCO2を測るEUコペルニクス衛星。', 'A Copernicus satellite measuring human-made CO2 emissions.']],
  [/JPSS/i, ['NOAA 极轨气象卫星。', 'NOAAの極軌道気象衛星。', 'A NOAA polar-orbiting weather satellite.']],
  [/MUSE/i, ['NASA 太阳望远镜,研究日冕加热与太阳爆发。', 'コロナ加熱と太陽の爆発を調べるNASAの太陽望遠鏡。', 'A NASA solar telescope studying the hot corona and eruptions.']],
  [/CRISTAL/i, ['测量海冰厚度和冰盖高度的雷达高度计卫星。', '海氷の厚さと氷床の高さを測るレーダー高度計衛星。', 'A radar altimeter measuring sea-ice thickness and ice sheets.']],
  [/NEXUS/i, ['能与老卫星对接、维修或延寿的机器人航天器。', '古い衛星にドッキングして修理・延命するロボット衛星。', 'A robotic craft that docks with satellites to repair them or extend their lives.']],
  [/FOO Fighter/i, ['美国太空发展局的导弹防御试验卫星。', '米宇宙開発局のミサイル防衛試験衛星。', 'US Space Development Agency missile-defence test satellites.']],
  [/OneWeb/i, ['OneWeb 低轨宽带卫星。', 'OneWebの低軌道ブロードバンド衛星。', 'OneWeb low-orbit broadband satellites.']],
  [/GDC/i, ['NASA 高层大气空间天气研究卫星。', '超高層大気の宇宙天気を調べるNASAの衛星。', 'A NASA craft studying space weather in the upper atmosphere.']],
  [/iQPS|StriX/i, ['日本小型雷达对地观测卫星,昼夜阴晴都能成像。', '日本の小型レーダー衛星。昼夜・天候を問わず地表を撮影。', 'A small Japanese radar satellite that images day and night in any weather.']],
  [/Blue Ghost/i, ['萤火虫公司“蓝幽灵”着陆器,把 NASA 载荷送到月球背面。', 'ファイアフライの着陸機ブルーゴーストがNASAの機器を月の裏側へ。', "Firefly's Blue Ghost lander takes NASA payloads to the far side of the Moon."]],
  [/Astrobotic-3/i, ['Astrobotic 公司第三次月球任务。', 'Astroboticの3回目の月ミッション。', "Astrobotic's third lunar mission."]],
  [/Rivada/i, ['Rivada 低轨数据通信星座卫星。', 'Rivadaの低軌道データ通信衛星群。', 'Satellites for the Rivada low-orbit data network.']],
  [/ConnectedCosmos/i, ['Open Cosmos 欧洲低轨宽带卫星。', 'Open Cosmosの欧州向け低軌道通信衛星。', 'Open Cosmos broadband satellites for Europe.']],
  [/INCUS/i, ['NASA 卫星,研究热带雷暴如何生成和增强。', '熱帯の雷雲の発達を調べるNASAの衛星。', 'A NASA mission studying how tropical storms form and grow.']],
  [/TV-D2/i, ['印度载人飞船逃逸系统第二次空中试验。', 'インド有人宇宙船の脱出システムの2回目の飛行試験。', "Second in-flight abort test for India's crew capsule."]],
  [/IDRSS/i, ['印度数据中继卫星,也将服务载人飞船。', '有人宇宙船も支えるインドのデータ中継衛星。', 'An Indian data-relay satellite that will also serve crewed flights.']],
  [/IRNSS|NVS/i, ['印度区域导航系统的替补卫星。', 'インドの地域測位システムの交代衛星。', "A replacement satellite for India's regional navigation system."]],
  [/Leidos/i, ['高超声速技术试验飞行。', '極超音速技術の試験飛行。', 'A hypersonic technology test flight.']],
  [/Xuntian/i, ['中国空间站巡天望远镜,口径 2 米,与天宫共轨飞行。', '口径2mの中国の宇宙望遠鏡「巡天」。天宮と同じ軌道を飛ぶ。', "China's 2-metre Xuntian space telescope, sharing an orbit with Tiangong."]],
  [/Chang'e 7/i, ['嫦娥七号前往月球南极,寻找水冰。', '嫦娥7号が月の南極で水の氷を探す。', "Chang'e 7 heads for the lunar south pole to look for water ice."]],
  [/Chandrayaan-4/i, ['印度月球采样返回任务,分两次发射后在轨对接。', 'インドの月サンプルリターン。2回に分けて打ち上げ、軌道上で結合する。', "India's lunar sample return, launched in two parts and joined in orbit."]],
  [/Venus/i, ['小型探测器进入金星云层,寻找有机物。', '小型探査機が金星の雲に突入し、有機物を探す。', 'A small probe enters the clouds of Venus to look for organic molecules.']],
  [/NeonSat/i, ['韩国微小卫星星座,监测朝鲜半岛。', '朝鮮半島を観測する韓国の超小型衛星群。', 'South Korean small satellites watching the Korean Peninsula.']],
  [/Luna 26/i, ['俄罗斯月球极轨探测器。', 'ロシアの月極軌道探査機。', 'A Russian lunar polar orbiter.']],
  [/Purdue/i, ['普渡大学师生的亚轨道科研飞行。', 'パデュー大学の研究者らによる弾道飛行。', 'A suborbital research flight for Purdue University.']],
  [/Pelican/i, ['Planet 公司高分辨率成像卫星。', 'Planet社の高分解能撮影衛星。', 'A Planet high-resolution imaging satellite.']],
  [/ADRAS/i, ['捕获并清除一节废弃火箭上面级。', '使い終わったロケット上段を捕まえて取り除く。', 'Captures and removes a discarded rocket stage.']],
  [/ELS-R1/i, ['可返回地球的在轨实验平台。', '地球に戻る軌道上実験プラットフォーム。', 'An orbital experiment platform that returns to Earth.']],
  [/T1H-1/i, ['欧洲可回收火箭验证机“忒弥斯”低空跳跃试验。', '欧州の再使用ロケット実験機テミスの低高度ホップ試験。', "A low-altitude hop by Europe's Themis reusable-rocket demonstrator."]],
  [/Amazonia/i, ['巴西对地观测卫星,监测亚马孙森林。', 'アマゾンの森林を見守るブラジルの観測衛星。', 'A Brazilian satellite monitoring the Amazon forest.']],
  [/FORUM/i, ['欧空局卫星,测量地球向太空散发的远红外热量。', '地球が宇宙に放つ遠赤外線を測るESAの衛星。', 'An ESA satellite measuring far-infrared heat leaving Earth.']],
  [/SILENTBARKER/i, ['静止轨道太空监视卫星。', '静止軌道の宇宙監視衛星。', 'Geostationary space-surveillance satellites.']],
  [/NROL/i, ['美国国家侦察局的保密载荷。', '米国家偵察局の機密ペイロード。', 'A classified National Reconnaissance Office payload.']],
  [/USSF|STP-5/i, ['美国太空军任务,载荷未公开。', '米宇宙軍の任務。ペイロードは非公開。', 'A US Space Force mission with undisclosed payloads.']],
  [/Maiden|Demo Flight|Flight Two|Flight 2/i, ['新型火箭试飞。', '新型ロケットの試験飛行。', 'A test flight of a new rocket.']],
  [/Unknown Payload/i, ['载荷尚未公布;时间依据航行警告推算。', 'ペイロードは未公表。時刻は航行警報からの推定。', 'Payload not announced; the time is inferred from navigation warnings.']]
];

// 官方直播频道(专属链接通常开播前几小时到几天才公布);[名称, 频道, 官网]
const WATCH = {
  SpaceX: ['https://www.spacex.com/launches/', 'https://www.spacex.com/launches/'], 'Rocket Lab': ['https://www.youtube.com/@RocketLabCorp', 'https://rocketlabcorp.com/'], 'United Launch Alliance': ['https://www.youtube.com/@unitedlaunchalliance', 'https://www.ulalaunch.com/'], 'Blue Origin': ['https://www.youtube.com/@blueorigin', 'https://www.blueorigin.com/'],
  Arianespace: ['https://www.youtube.com/@arianespace', 'https://www.arianespace.com/'], Avio: ['https://www.esa.int/ESA_Multimedia/ESA_Web_TV', 'https://www.avio.com/'], ESA: ['https://www.esa.int/ESA_Multimedia/ESA_Web_TV', 'https://www.esa.int/'], NASA: ['https://www.nasa.gov/live/', 'https://www.nasa.gov/'],
  'JAXA / MHI': ['https://www.youtube.com/channel/UCfMIdADo6FQayQCOkLYGhrQ', 'https://www.jaxa.jp/'], ISRO: ['https://www.youtube.com/@isroofficial5866/streams', 'https://www.isro.gov.in/'], CASC: ['https://tv.cctv.com/live/cctv13/', 'https://www.spacechina.com/'], Roscosmos: ['https://www.roscosmos.ru/', 'https://www.roscosmos.ru/']
};
const SOURCES = [['Launch Library 2 · The Space Devs', 'https://thespacedevs.com/llapi'], ['Wikipedia · 2027 in spaceflight', 'https://en.wikipedia.org/wiki/2027_in_spaceflight'], ['Next Spaceflight', 'https://nextspaceflight.com/launches/'], ['Spaceflight Now', 'https://spaceflightnow.com/launch-schedule/'], ['NASASpaceflight 直播', 'https://www.youtube.com/@NASASpaceflight']];
if (typeof module !== 'undefined') module.exports = { SNAP, RAW, SITES, PADS, EXTRA, TYPES, ORBITS, NOTES, WATCH };
