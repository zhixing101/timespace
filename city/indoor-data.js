/**
 * city/indoor-data.js — 室内场景的文字(三语)、城市风格、钢琴曲
 * 曲目只用公有领域的旋律(贝多芬《命运》开头动机、《生日快乐》)和自己编的原创曲;
 * 想加别的曲子:往 SONGS 里加一项即可(见下面的 events 格式)。
 */
const IUI = {
  title: ['室内漫游', '室内めぐり', 'Indoor Tour'], back: ['← 回到街上', '← 街へ戻る', '← Back to street'], home: ['🏠 进入室内', '🏠 室内へ', '🏠 Go indoors'],
  viewF: ['🤳 正面', '🤳 正面', '🤳 Face cam'], mood: ['表情', '表情', 'Mood'], full: ['⛶ 全屏', '⛶ 全画面', '⛶ Full screen'], fullExit: ['✕ 退出全屏(Esc)', '✕ 全画面を終了(Esc)', '✕ Exit full screen (Esc)'],
  view1: ['👁 第一人称', '👁 一人称', '👁 First person'], view3: ['🧍 跟拍', '🧍 三人称', '🧍 Follow cam'], goto: ['去哪里', '行き先', 'Go to'],
  lapName: ['💻 笔记本电脑(点我)', '💻 ノートPC(タップ)', '💻 Laptop (tap)'], pnoName: ['🎹 钢琴(点我)', '🎹 ピアノ(タップ)', '🎹 Piano (tap)'], birdName: ['🐤 小鸟', '🐤 小鳥', '🐤 Bird'],
  skyLive: ['当地实时', '現地の今', 'Local now'], skyDay: ['☀ 白天', '☀ 昼', '☀ Day'], skyNight: ['🌙 夜晚', '🌙 夜', '🌙 Night'],
  help: ['拖动看四周 · W A S D / 方向键走动 · V 切换跟拍/正面/第一人称 · 右侧平面图点一下可瞬移 · 点钢琴弹奏 · 点笔记本电脑 · 点小鸟听叫声', 'ドラッグで見回す · W A S D / 矢印で歩く · V で視点切替 · 右の間取り図をタップで移動 · ピアノ/ノートPC/小鳥をタップ', 'Drag to look · WASD / arrows to walk · V = switch view · tap the floor plan to jump · Tap the piano, the laptop, the bird'],
  sound: ['🔊 点一下页面开启声音', '🔊 画面をタップして音を出す', '🔊 Tap the page to turn on sound'],
  room: { living: ['客厅', 'リビング', 'Living room'], dining: ['餐厅', 'ダイニング', 'Dining room'], kitchen: ['厨房', 'キッチン', 'Kitchen'], hall: ['走廊', '廊下', 'Hallway'],
    bed1: ['卧室 1', '寝室 1', 'Bedroom 1'], bed2: ['卧室 2', '寝室 2', 'Bedroom 2'], study: ['书房', '書斎', 'Study'], bath: ['洗手间', 'お手洗い・浴室', 'Bathroom'], outside: ['室外', '屋外', 'Outside'] },
  pianoHint: ['点琴键 / 用电脑键盘弹:Z X C V B N M 是低音八度,Q W E R T Y U I O P 是高音八度,2 3 5 6 7 9 0 是黑键', '鍵盤をタップ / PCキーで演奏:Z〜M は低音、Q〜P は高音、2 3 5 6 7 9 0 は黒鍵', 'Tap keys or use the keyboard: Z–M low octave, Q–P high octave, 2 3 5 6 7 9 0 are black keys'],
  songs: ['自动演奏', '自動演奏', 'Auto-play'], stop: ['■ 停止', '■ 停止', '■ Stop'], close: ['✕ 离开', '✕ 閉じる', '✕ Leave'],
  power: ['⏻ 开机', '⏻ 電源', '⏻ Power on'], booting: ['正在启动…', '起動中…', 'Starting…'], browser: ['浏览器', 'ブラウザ', 'Browser'], urlHint: ['输入网址,按回车', 'URL を入力して Enter', 'Type a URL, press Enter'],
  frameNote: ['有些网站不允许嵌在小窗口里,请点 ↗ 在新窗口打开。', '埋め込みを禁止しているサイトは ↗ で新しいウィンドウで開いてください。', 'Some sites refuse to be embedded — use ↗ to open in a new tab.'],
  laptopHint: ['敲你的键盘,桌上电脑的同一个键会按下去;也可以直接点电脑上的键 · Esc 离开', 'キーボードを打つと机の上のPCの同じキーが沈みます。PCのキーをタップしてもOK · Esc で離れる', 'Type and the same key on the laptop goes down; you can tap its keys too · Esc to leave'],
  bird: ['玄凤鹦鹉小鸟', 'オカメインコの小鳥', 'The cockatiel']
};
// 歌曲:events = [[开始拍, MIDI 音高, 时长拍], …]
const seq = (arr, t0) => { let t = t0 || 0; const out = []; arr.forEach(([m, d]) => { if (m) out.push([t, m, d * 0.92]); t += d; }); return out; };
const SONGS = [
  { id: 'fate', name: ['命运(贝多芬·动机)', '運命(ベートーヴェン・動機)', 'Fate (Beethoven motif)'], bpm: 100, events: seq([
      [0, .5], [67, .5], [67, .5], [67, .5], [63, 3], [0, .5], [65, .5], [65, .5], [65, .5], [62, 3],
      [0, .5], [67, .5], [67, .5], [67, .5], [63, 2.5], [0, .5], [70, .5], [70, .5], [70, .5], [67, 2.5],
      [0, .5], [68, .5], [68, .5], [68, .5], [65, 2.5], [0, .5], [67, .5], [67, .5], [67, .5], [63, 2], [62, 1], [60, 4]]) },
  { id: 'birthday', name: ['生日快乐', 'ハッピーバースデー', 'Happy Birthday'], bpm: 96, events: seq([
      [67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2],
      [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
      [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1],
      [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]]) },
  { id: 'star', name: ['星空序曲(原创)', '星空の序曲(オリジナル)', 'Starry Prelude (original)'], bpm: 84, events: (() => {
      const ch = [[45, 57, 60, 64, 69], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]], mel = [76, 77, 79, 74], ev = []; let t = 0;
      for (let r = 0; r < 2; r++) ch.forEach((c, i) => {
        ev.push([t, c[0], 4]);
        [1, 2, 3, 4, 3, 2, 3, 4].forEach((k, j) => ev.push([t + j * 0.5, c[k] + 12 * (r ? 1 : 0) * (j % 4 === 3 ? 0 : 0), 0.6]));
        if (r) ev.push([t, mel[i], 3.6]); if (r && i === 3) ev.push([t + 2, 72, 2]);
        t += 4;
      });
      ev.push([t, 45, 8], [t, 57, 8], [t, 64, 8], [t, 72, 8]); return ev; })() }
];
// 城市室内风格(家具、颜色、钢琴种类;三语文字)
const HOMES = {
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
