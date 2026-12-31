/**
 * city/indoor-data.js — 室内场景的文字(三语)、装修风格、每座城市的家
 * 装修风格有四种(STYLES:tokyo 榻榻米 / shanghai 红木 / newyork 红砖阁楼 / paris 奥斯曼公寓),
 * HOMES 里每座城市选一种风格,再写自己的钢琴、窗外地标和说明。曲谱在 js/tunes.js,机器人编号在 js/robots.js。
 */
const IUI = {
  title: ['室内漫游', '室内めぐり', 'Indoor Tour'], back: ['← 回到街上', '← 街へ戻る', '← Back to street'], home: ['🏠 进入室内', '🏠 室内へ', '🏠 Go indoors'],
  viewF: ['🤳 正面', '🤳 正面', '🤳 Face cam'], mood: ['表情', '表情', 'Mood'], full: ['⛶ 全屏', '⛶ 全画面', '⛶ Full screen'], fullExit: ['✕ 退出全屏(Esc)', '✕ 全画面を終了(Esc)', '✕ Exit full screen (Esc)'],
  view1: ['👁 第一人称', '👁 一人称', '👁 First person'], view3: ['🧍 跟拍', '🧍 三人称', '🧍 Follow cam'], goto: ['去哪里', '行き先', 'Go to'],
  lapName: ['💻 笔记本电脑(点我)', '💻 ノートPC(タップ)', '💻 Laptop (tap)'], pnoName: ['🎹 钢琴(点我)', '🎹 ピアノ(タップ)', '🎹 Piano (tap)'], birdName: ['🐤 小鸟', '🐤 小鳥', '🐤 Bird'],
  skyLive: ['当地实时', '現地の今', 'Local now'], skyDay: ['☀ 白天', '☀ 昼', '☀ Day'], skyNight: ['🌙 夜晚', '🌙 夜', '🌙 Night'],
  help: ['拖动看四周 · W A S D / 方向键走动 · V 切换跟拍/正面/第一人称 · 右侧平面图点一下可瞬移 · 点钢琴、笔记本电脑、小鸟、机器人 · 🎤 叫机器人的名字,让它干活', 'ドラッグで見回す · W A S D / 矢印で歩く · V で視点切替 · 間取り図をタップで移動 · ピアノ/ノートPC/小鳥/ロボットをタップ · 🎤 ロボットの名前を呼んで頼む', 'Drag to look · WASD / arrows to walk · V switches view · tap the floor plan to jump · tap the piano, laptop, bird or robot · 🎤 call a robot by name and ask it to work'],
  sound: ['🔊 点一下页面开启声音', '🔊 画面をタップして音を出す', '🔊 Tap the page to turn on sound'],
  room: { balcony: ['阳台', 'ベランダ', 'Balcony'], living: ['客厅', 'リビング', 'Living room'], dining: ['餐厅', 'ダイニング', 'Dining room'], kitchen: ['厨房', 'キッチン', 'Kitchen'], hall: ['走廊', '廊下', 'Hallway'],
    bed1: ['卧室 1', '寝室 1', 'Bedroom 1'], bed2: ['卧室 2', '寝室 2', 'Bedroom 2'], study: ['书房', '書斎', 'Study'], bath: ['洗手间', 'お手洗い・浴室', 'Bathroom'], outside: ['室外', '屋外', 'Outside'] },
  close: ['✕ 离开', '✕ 閉じる', '✕ Leave'],
  power: ['⏻ 开机', '⏻ 電源', '⏻ Power on'], booting: ['正在启动…', '起動中…', 'Starting…'], browser: ['浏览器', 'ブラウザ', 'Browser'], urlHint: ['输入网址,按回车', 'URL を入力して Enter', 'Type a URL, press Enter'],
  frameNote: ['有些网站不允许嵌在小窗口里,请点 ↗ 在新窗口打开。', '埋め込みを禁止しているサイトは ↗ で新しいウィンドウで開いてください。', 'Some sites refuse to be embedded — use ↗ to open in a new tab.'],
  laptopHint: ['敲你的键盘,桌上电脑的同一个键会按下去;也可以直接点电脑上的键 · Esc 离开', 'キーボードを打つと机の上のPCの同じキーが沈みます。PCのキーをタップしてもOK · Esc で離れる', 'Type and the same key on the laptop goes down; you can tap its keys too · Esc to leave'],
  who: ['👥 看谁…', '👥 だれを見る…', '👥 Watch…'], cat: ['🐈 灰猫', '🐈 グレーの猫', '🐈 Grey cat'], pmDo: ['请 TA 做:', 'お願いする:', 'Ask to:'], pmNow: ['正在:', '今:', 'Now: '], pmSee: ['👀 看 TA 的视角', '👀 この人の視点', '👀 Their view'], pmFree: ['🎲 随便做点什么', '🎲 おまかせ', '🎲 Anything'], pmBusy: ['那里正有人用,等一下', '今は使用中です', 'Someone is using that now'], pmDrive: ['🎮 现在由你带着 {r} 走;松手 15 秒后 TA 会自己活动', '🎮 {r} を操作中。15秒はなすと自由に動きます', '🎮 You are steering {r}; let go for 15 s and they carry on'],
  shelfName: ['书架', '本棚', 'Bookshelf'],
  bird: ['玄凤鹦鹉小鸟', 'オカメインコの小鳥', 'The cockatiel'], me: ['🧒 我', '🧒 わたし', '🧒 Me'], remote: ['🎛 机器人遥控器', '🎛 ロボットリモコン', '🎛 Robot remote'], on: ['⏻ 开机', '⏻ 電源オン', '⏻ Power on'], off: ['⏻ 关机', '⏻ 電源オフ', '⏻ Power off'],
  mins: ['时长 {n} 分钟', '時間 {n} 分', '{n} minutes'], doing: ['当前:{t} · 剩余 {m}', '実行中:{t} · 残り {m}', 'Now: {t} · {m} left'], idle: ['待机中,选一个模式吧', '待機中。モードを選んでください', 'Idle — pick a mode'], isOff: ['已关机', '電源オフ', 'Switched off'], charging: ['⚡ 充电中', '⚡ 充電中', '⚡ Charging'], seeBot: ['👀 看它的视角', '👀 このロボットの視点', '👀 Its view'],
  manual: ['🎮 用方向键 / 屏幕上的方向按钮控制 {r}', '🎮 矢印キー / 画面のボタンで {r} を操作', '🎮 Drive {r} with the arrow keys / on-screen pad'], offHint: ['{r} 还没开机:打开遥控器,或者直接叫它的名字', '{r} は電源オフです。リモコンを開くか、名前を呼んでください', '{r} is off: open the remote, or call its name'], speed: ['快进', '早送り', 'Speed'],
  low: ['🔋 {r} 电量低于 10%,去充电', '🔋 {r} の電池が10%以下。充電します', '🔋 {r} is below 10%, going to recharge']
};
// 城市室内风格(家具、颜色、钢琴种类;三语文字)
const STYLES = {
  tokyo: { floor: 'tatami', fl: [196, 158, 108], wall: [238, 232, 214], wood: [190, 150, 100], accent: [185, 70, 60], piano: { kind: 'upright', col: [24, 24, 28], name: ['雅马哈立式钢琴(日本)', 'ヤマハ アップライトピアノ(日本)', 'Yamaha upright (Japan)'] },
    tips: { floor: ['榻榻米:每块约 90×180 厘米,房间大小常用“几帖”来说。', '畳:1枚は約90×180cm。部屋の広さは「何畳」で数えます。', 'Tatami: each mat is about 90×180 cm; rooms are measured in "jō" (mats).'],
      view: ['窗外远处是东京塔。', '窓の向こうに東京タワー。', 'Tokyo Tower in the distance.'], bed: ['榻榻米上铺被褥(布団),白天叠起来收进壁橱。', '畳に布団を敷く。昼は押し入れへ。', 'A futon on tatami — folded away in the closet by day.'] } },
  shanghai: { floor: 'wood', fl: [168, 120, 82], wall: [244, 236, 224], wood: [120, 56, 40], accent: [190, 40, 40], piano: { kind: 'upright', col: [92, 34, 28], name: ['珠江立式钢琴(中国)', '珠江アップライトピアノ(中国)', 'Pearl River upright (China)'] },
    tips: { floor: ['深色木地板和红木家具,是上海老公寓常见的样子。', '濃い色の木の床と紅木の家具は上海の古いアパートの定番。', 'Dark wood floors and rosewood furniture, typical of old Shanghai flats.'],
      view: ['窗外是陆家嘴的东方明珠和高楼。', '窓の外に東方明珠と高層ビル。', 'The Oriental Pearl and Lujiazui towers outside.'], bed: ['红色被面,图个喜庆。', '赤い掛け布団で縁起よく。', 'A red quilt for good luck.'] } },
  newyork: { floor: 'wood', fl: [176, 134, 92], wall: [226, 222, 214], wood: [150, 104, 66], accent: [150, 70, 52], piano: { kind: 'grand', col: [18, 18, 22], name: ['施坦威三角钢琴(美国)', 'スタインウェイ グランドピアノ(米国)', 'Steinway grand (USA)'] },
    tips: { floor: ['红砖墙、裸露的管线和大窗,是纽约“阁楼公寓(loft)”的招牌。', '赤レンガと配管むき出し、大きな窓。ニューヨークの「ロフト」の定番。', 'Red brick, exposed pipes and big windows — the New York loft look.'],
      view: ['窗外是帝国大厦。', '窓の外にエンパイア・ステート・ビル。', 'The Empire State Building outside.'], bed: ['高高的天花板,床靠着砖墙。', '高い天井、レンガ壁に寄せたベッド。', 'High ceilings; the bed against brick.'] } },
  paris: { floor: 'parquet', wall: [246, 240, 226], wood: [186, 140, 86], accent: [70, 96, 140], piano: { kind: 'grand', col: [244, 240, 230], name: ['普雷耶尔三角钢琴(法国)', 'プレイエル グランドピアノ(フランス)', 'Pleyel grand (France)'] },
    tips: { floor: ['人字拼木地板、壁炉和高窗,是巴黎奥斯曼公寓的样子。', 'ヘリンボーンの床、暖炉、縦長の窓。パリのオスマン様式アパート。', 'Herringbone parquet, a fireplace and tall windows — a Haussmann flat.'],
      view: ['窗外是埃菲尔铁塔。', '窓の外にエッフェル塔。', 'The Eiffel Tower outside.'], bed: ['蓝灰色的床品,配白色墙板。', '青灰色の寝具と白い壁パネル。', 'Blue-grey linen against white wall panels.'] } }
};

// 每座城市的家(成都有玉林、簇桥两处;谁住在哪里见 indoor-people.js):city 城市、balcony 阳台范围、sofa / linen / wall / wood 颜色,n 名字、tz 时区、style 装修风格、view 窗外地标(画法见 indoor.js 的 scenery)、piano 当地的钢琴、tips 说明
const PIANO = {
  cn: { kind: 'upright', col: [92, 34, 28], name: ['珠江立式钢琴(中国)', '珠江アップライトピアノ(中国)', 'Pearl River upright (China)'] },
  jp: { kind: 'upright', col: [24, 24, 28], name: ['雅马哈立式钢琴(日本)', 'ヤマハ アップライトピアノ(日本)', 'Yamaha upright (Japan)'] },
  nl: { kind: 'upright', col: [122, 82, 48], name: ['里彭立式钢琴(荷兰)', 'リッペン アップライトピアノ(オランダ)', 'Rippen upright (Netherlands)'] },
  gb: { kind: 'upright', col: [84, 48, 30], name: ['布罗德伍德立式钢琴(英国)', 'ブロードウッド アップライトピアノ(イギリス)', 'Broadwood upright (UK)'] }
};
const CNF = ['深色木地板和红木家具。', '濃い色の木の床と紅木の家具。', 'Dark wood floors and rosewood furniture.'], EUF = ['人字拼木地板、壁炉和高窗。', 'ヘリンボーンの床、暖炉、縦長の窓。', 'Herringbone parquet, a fireplace and tall windows.'];
const VIEW = (zh, ja, en) => ['窗外是' + zh + '。', '窓の外に' + ja + '。', en + ' outside the window.'];
const HOMES = {};
[
  ['tokyo', ['东京', '東京', 'Tokyo'], 'Asia/Tokyo', 'tokyo'], ['kyoto', ['京都', '京都', 'Kyoto'], 'Asia/Tokyo', 'tokyo', 'jp', null, VIEW('五重塔', '五重塔', 'A five-storey pagoda')],
  ['shanghai', ['上海', '上海', 'Shanghai'], 'Asia/Shanghai', 'shanghai'],
  ['chengdu-yulin', ['成都 · 玉林', '成都・玉林', 'Chengdu · Yulin'], 'Asia/Shanghai', 'shanghai', 'cn', CNF, VIEW('天府熊猫塔', '天府熊猫塔', 'The Tianfu Panda Tower'), { city: 'chengdu', wall: [240, 236, 214], wood: [134, 84, 46], sofa: [96, 128, 98], linen: [92, 132, 150] }],
  ['chengdu-cuqiao', ['成都 · 簇桥', '成都・簇橋', 'Chengdu · Cuqiao'], 'Asia/Shanghai', 'shanghai', 'cn', CNF, VIEW('种满花的阳台,远处是天府熊猫塔', '花でいっぱいのベランダと天府熊猫塔', 'A balcony full of flowers, with the Tianfu Panda Tower'), { city: 'chengdu', wall: [232, 240, 236], wood: [176, 124, 78], sofa: [84, 122, 160], linen: [240, 170, 120], balcony: [.9, -2.3, 5.5, 0] }],
  ['hangzhou', ['杭州', '杭州', 'Hangzhou'], 'Asia/Shanghai', 'shanghai', 'cn', CNF, VIEW('西湖和雷峰塔', '西湖と雷峰塔', 'West Lake and Leifeng Pagoda')], ['datong', ['大同', '大同', 'Datong'], 'Asia/Shanghai', 'shanghai', 'cn', CNF, VIEW('大同古城墙和城楼', '大同の城壁と楼閣', 'Datong city wall and its gate tower')],
  ['dalian', ['大连', '大連', 'Dalian'], 'Asia/Shanghai', 'shanghai', 'cn', CNF, VIEW('大海和灯塔', '海と灯台', 'The sea and a lighthouse')], ['amsterdam', ['阿姆斯特丹', 'アムステルダム', 'Amsterdam'], 'Europe/Amsterdam', 'paris', 'nl', EUF, VIEW('运河边的山墙房子和风车', '運河沿いの家と風車', 'Canal houses and a windmill')],
  ['london', ['伦敦', 'ロンドン', 'London'], 'Europe/London', 'paris', 'gb', EUF, VIEW('大本钟', 'ビッグ・ベン', 'Big Ben')], ['cambridge', ['剑桥', 'ケンブリッジ', 'Cambridge'], 'Europe/London', 'paris', 'gb', EUF, VIEW('国王学院礼拜堂', 'キングス・カレッジ・チャペル', 'King’s College Chapel')],
  ['paris', ['巴黎', 'パリ', 'Paris'], 'Europe/Paris', 'paris'], ['newyork', ['纽约', 'ニューヨーク', 'New York'], 'America/New_York', 'newyork']
].forEach(([id, n, tz, style, p, floor, view, more]) => { const S = STYLES[style]; HOMES[id] = { ...S, id, city: id, ...(more || {}), n, tz, style, piano: p ? PIANO[p] : S.piano, tips: { ...S.tips, ...(floor ? { floor } : {}), ...(view ? { view } : {}) } }; });
const HOME_ALIAS = { chengdu: 'chengdu-cuqiao' };   // 旧网址 indoor.html#chengdu
