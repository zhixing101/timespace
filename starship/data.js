/**
 * starship/data.js — 事件清单与界面文字(中/日/English)
 * src:obs = 直播画面/公开记录中的实际时刻;plan = SpaceX 公布的任务时间表;sim = 本页模拟估算
 * 依赖:flight.js。提供(全局):EV, UI, CHAPTERS, PACE, SOURCES
 */
const _T = FLIGHT.T;
const EV = [
  { t: -30, src: 'sim', key: 0, n: ['倒计时', 'カウントダウン', 'Countdown'], d: ['2026 年 12 月 21 日下午,得克萨斯州星舰基地 2 号发射台。B23 助推器托着 S43 飞船,总高约 124 米。前一天的发射因地面推进剂泄漏取消。', '2026年12月21日午後、テキサス州スターベースの第2発射台。ブースターB23の上に宇宙船S43、全高は約124m。前日の打ち上げは地上設備の推進剤漏れで中止された。', 'Afternoon of 21 December 2026, Pad 2, Starbase, Texas. Booster 23 carries Ship 43; the stack is about 124 m tall. The previous day\'s attempt was scrubbed by a ground propellant leak.'] },
  { t: _T.liftoff, src: 'obs', key: 1, n: ['起飞', 'リフトオフ', 'Liftoff'], d: ['33 台猛禽发动机全部点火,星舰离开发射台。时刻 21:13:57 UTC(当地 15:13:57)。', '33基のラプターがすべて点火し、発射台を離れる。21:13:57 UTC(現地15:13:57)。', 'All 33 Raptors are burning as Starship leaves the pad at 21:13:57 UTC (15:13:57 local).'] },
  { t: _T.maxq, src: 'plan', n: ['最大动压', '最大動圧', 'Max Q'], d: ['空气对箭体的压力达到最大,之后空气越来越稀薄。', '機体にかかる空気の力が最大になる。この先、空気は薄くなっていく。', 'Aerodynamic pressure on the vehicle peaks; the air only gets thinner from here.'] },
  { t: _T.meco, src: 'plan', n: ['助推器主发动机关机', 'ブースター主エンジン停止', 'Booster engine cutoff'], d: ['助推器关闭大部分发动机,留出返回用的推进剂。', '帰還用の推進剤を残して、ほとんどのエンジンを止める。', 'The booster shuts down most engines, saving propellant for the trip home.'] },
  { t: _T.sep, src: 'plan', key: 1, n: ['热分离', 'ホットステージング', 'Hot staging'], d: ['飞船在仍连接时就点燃 6 台发动机,随即与助推器分离。', '宇宙船は結合したまま6基のエンジンに点火し、ブースターから離れる。', 'Ship lights its six engines while still attached, then pulls away from the booster.'] },
  { t: _T.bbStart, src: 'plan', n: ['助推器返推点火', 'ブーストバック開始', 'Boostback burn'], d: ['助推器掉头,重新点燃发动机,刹住向东的速度并飞回发射场。', 'ブースターは向きを変えて再点火し、東向きの速度を打ち消して発射場へ戻る。', 'The booster flips, relights and cancels its eastward speed to head back to the launch site.'] },
  { t: _T.bbEnd, src: 'plan', n: ['返推结束', 'ブーストバック終了', 'Boostback ends'], d: ['助推器无动力滑行,栅格舵控制方向,落向发射塔。', '無動力で滑空し、グリッドフィンで姿勢を保ちながら発射塔へ落ちていく。', 'The booster coasts, steering with its grid fins as it falls towards the tower.'] },
  { t: 220, src: 'sim', key: 1, n: ['火箭飞出大气层', '大気圏を抜ける', 'Leaving the atmosphere'], d: ['飞船越过 100 km 的卡门线,进入太空,继续加速。', '宇宙船が高度100kmのカーマン・ラインを越えて宇宙へ。加速を続ける。', 'Ship passes the 100 km Kármán line into space and keeps accelerating.'] },
  { t: _T.blStart, src: 'plan', n: ['助推器着陆点火', 'ブースター着陸噴射', 'Booster landing burn'], d: ['最后几公里重新点火急减速。直播中可见中心有一台发动机未工作,制导系统自动补偿。', '最後の数kmで再点火して急減速。中央の1基が停止したが、誘導システムが自動で補った。', 'Engines relight for the final kilometres. One centre engine dropped out and the guidance system compensated.'] },
  { t: _T.bCatch, src: 'obs', key: 1, n: ['发射塔接住助推器', 'ブースターをキャッチ', 'Booster caught'], d: ['起飞 6 分 29 秒后,B23 回到 2 号塔两条机械臂之间,是第三代助推器首次被接住。', '打ち上げから6分29秒後、B23が第2発射台のアームに収まる。V3ブースターとして初のキャッチ。', 'Six minutes 29 seconds after liftoff Booster 23 settles between the Pad 2 arms, the first catch of a Version 3 booster.'] },
  { t: _T.seco, src: 'plan', n: ['飞船发动机关机', '宇宙船エンジン停止', 'Ship engine cutoff'], d: ['飞船已在大气层外,速度约 26,300 km/h,继续滑行上升。', '大気圏の外で時速約26,300kmに達し、慣性で上昇を続ける。', 'Out of the atmosphere at roughly 26,300 km/h, Ship keeps coasting upwards.'] },
  { t: _T.insStart, src: 'plan', key: 1, n: ['入轨点火', '軌道投入噴射', 'Orbital insertion burn'], d: ['一台发动机点火约 20 秒,进入约 275 km 高的轨道。', '1基のエンジンを約20秒噴射し、高度約275kmの軌道に入る。', 'One engine burns for about 20 seconds to enter an orbit about 275 km high.'] },
  { t: _T.depStart, src: 'plan', key: 1, n: ['开始释放星链卫星', 'スターリンク放出開始', 'Starlink deployment begins'], d: ['24 颗第三代星链卫星依次从舱门送出,其中 3 颗带有相机,用来检查飞船隔热瓦。', '24機のスターリンクV3衛星を順に放出。うち3機はカメラで耐熱タイルを点検する。', '24 Starlink V3 satellites leave one by one; three carry cameras to inspect the ship\'s heat shield.'] },
  { t: _T.depEnd, src: 'plan', n: ['24 颗卫星全部释放', '24機すべて放出完了', 'All 24 satellites deployed'], d: ['随后飞船在轨飞行约 20 小时,绕地球约 14 圈,等待发射场转回到轨道下方。', 'このあと約20時間、地球を約14周し、発射場が軌道の真下に戻るのを待つ。', 'Ship then coasts for about 20 hours, circling Earth about 14 times until the launch site rotates back under its orbit.'] },
  { t: _T.deoStart, src: 'obs', key: 1, n: ['离轨点火', '軌道離脱噴射', 'Deorbit burn'], d: ['高度 242 km、速度 26,339 km/h(直播读数),发动机朝前点火约 10 秒,开始返回。', '高度242km、時速26,339km(中継の表示値)。進行方向に向けて約10秒噴射し、帰還を始める。', 'At 242 km and 26,339 km/h (webcast readout), the engine fires forwards for about 10 seconds to start the return.'] },
  { t: _T.entry, src: 'plan', key: 1, n: ['再入大气层', '大気圏再突入', 'Atmospheric entry'], d: ['飞船在太平洋上空以腹部迎向气流,隔热瓦外包裹着炽热的等离子体。', '太平洋上空で腹側から大気に突入し、耐熱タイルの周りを高温のプラズマが包む。', 'Over the Pacific, Ship meets the air belly-first, its heat shield wrapped in glowing plasma.'] },
  { t: _T.entry + 1105, src: 'sim', n: ['墨西哥湾上空转弯', 'メキシコ湾上空で旋回', 'Turn over the Gulf'], d: ['自西飞越墨西哥北部和得州南部,从南帕德里岛北侧出海,再转弯折回发射塔。', '西からメキシコ北部とテキサス南部を越え、サウスパドレ島の北から海へ出て、旋回して発射塔へ戻る。', 'Arriving from the west over northern Mexico and south Texas, Ship crosses the coast north of South Padre Island and turns back to the tower.'] },
  { t: _T.slStart, src: 'sim', n: ['翻转与着陆点火', '反転と着陸噴射', 'Flip and landing burn'], d: ['三台发动机点火,飞船从平躺翻转为竖直,边减速边靠近发射塔。', '3基のエンジンに点火し、水平から垂直へ反転。減速しながら発射塔に近づく。', 'Three engines light, swinging Ship from horizontal to vertical as it slows towards the tower.'] },
  { t: _T.sCatch, src: 'obs', key: 1, n: ['发射塔接住飞船', '宇宙船をキャッチ', 'Ship caught'], d: ['同一座塔又接住了 S43。轨道级火箭的两级首次在同一次任务中全部回收。(时间表原定 T+22:32:09,实际早了约 46 秒)', '同じ塔がS43も受け止めた。軌道級ロケットの全段が同じ飛行で回収されたのは史上初。(予定はT+22:32:09、実際は約46秒早い)', 'The same tower catches Ship 43: the first time both stages of an orbital rocket are recovered from one flight. (Planned for T+22:32:09; it came about 46 seconds early.)'] }
];
// 自动节奏:[起始任务秒, 播放倍速];精彩段落按实际速度,漫长滑行自动快进
const PACE = [[-30, 1], [28, 3], [128, 1], [152, 5], [352, 1], [396, 5], [478, 1], [494, 110], [1550, 4], [1584, 60], [2082, 8], [2110, 45], [4500, 8], [4530, 3200], [_T.deoStart - 6, 2], [_T.deoEnd + 3, 130], [_T.plasma - 60, 20], [_T.entry + 1090, 7], [_T.slStart - 12, 1], [_T.sCatch + 12, 10]];
// 进度条:把 22.5 小时压缩成不等长的段落 [任务秒, 位置 0–1]
const CHAPTERS = [[-30, 0], [0, 0.04], [140, 0.19], [389, 0.33], [488, 0.38], [1556, 0.44], [2087, 0.48], [4510, 0.58], [_T.deoStart, 0.67], [_T.entry, 0.74], [_T.entry + 1105, 0.86], [_T.slStart, 0.91], [_T.sCatch, 0.97], [_T.end, 1]];
const SOURCES = [['AerospaceQuant / Launch Library 2', 'https://aerospacequant.com/news/spacex-catches-starship-booster-23-on-flight-16-ship-catch-set-for-tuesday/'], ['The Space Road', 'https://thespaceroad.com/articles/when-is-starship-flight-16/'], ['Teslarati', 'https://www.teslarati.com/spacex-completes-first-ever-double-catch-starship-booster-16/'], ['网易 · 直播读数', 'https://www.163.com/dy/article/LEQGELQ205322XHI.html'], ['Starlust', 'https://starlust.org/live/starship-flight-16-live-updates-from-starbase-texas-as-spacex-makes-2nd-attempt-to-catch-both-stages-mxw99b0k/']];
const UI = {
  title: ['星舰第 16 次飞行', 'スターシップ第16回飛行', 'Starship Flight 16'], back: ['← 时空漫游', '← 時空めぐり', '← Space-Time Tour'],
  ship: ['🚀 火箭', '🚀 宇宙船', '🚀 Ship'], booster: ['🔥 助推器', '🔥 ブースター', '🔥 Booster'], god: ['🌍 上帝视角', '🌍 神の視点', '🌍 God view'],
  chase: ['跟拍', '追跡', 'Chase'], board: ['箭上相机', '機載カメラ', 'Onboard'],
  boosterN: ['助推器 B23', 'ブースター B23', 'BOOSTER 23'], shipN: ['飞船 S43', '宇宙船 S43', 'SHIP 43'], speed: ['速度', '速度', 'SPEED'], alt: ['高度', '高度', 'ALTITUDE'], fuel: ['推进剂', '推進剤', 'PROPELLANT'],
  auto: ['自动节奏', '自動テンポ', 'Auto pace'], events: ['事件', '出来事', 'Events'], about: ['数据说明', 'データについて', 'About the data'], reset: ['镜头复位', '視点リセット', 'Reset view'], full: ['全屏', '全画面', 'Fullscreen'], sound: ['声音', '音', 'Sound'],
  obs: ['实际', '実績', 'Actual'], plan: ['公布时间表', '公表予定', 'Published timeline'], sim: ['模拟', '推定', 'Simulated'],
  caught: ['已被发射塔接住', '発射塔がキャッチ', 'Caught by the tower'], yard: ['已运回生产区', '組立エリアへ移送済み', 'Moved to production site'], sats: ['已释放卫星', '放出済み衛星', 'Satellites deployed'], pad: ['2 号发射塔', '第2発射塔', 'Pad 2 tower'],
  hint: ['拖动旋转 · 滚轮/双指缩放 · 空格暂停 · ←/→ 跳到上/下一个事件 · 1/2/3 切换视角', 'ドラッグで回転 · ホイール/ピンチで拡大 · スペースで一時停止 · ←/→で前後の出来事 · 1/2/3で視点切替', 'Drag to orbit · wheel/pinch to zoom · space to pause · ←/→ previous/next event · 1/2/3 switch view'],
  noGL: ['这个浏览器不支持 WebGL,无法播放三维画面。', 'このブラウザはWebGLに対応していないため、3D映像を再生できません。', 'This browser does not support WebGL, so the 3D playback cannot run.'],
  loading: ['正在准备画面…', '準備中…', 'Loading…'],
  aboutText: ['起飞、接住助推器、离轨点火和接住飞船采用公开报道中的实际时刻;其他事件采用 SpaceX 公布的任务时间表;标“模拟”的为估算。画面中的速度、高度、推进剂和航迹是依据这些时刻、约 275 km 的轨道高度和直播读数推算的模拟值,不是 SpaceX 的原始遥测。箭体、发射塔和云为简化模型,地面为真实卫星影像。',
    '打ち上げ、ブースターのキャッチ、軌道離脱噴射、宇宙船のキャッチは報道された実際の時刻、その他はSpaceXが公表した予定時刻、「推定」は本ページの見積もりです。速度・高度・推進剤・航跡は、これらの時刻と約275kmの軌道高度、中継の表示値から計算した値で、SpaceXの生データではありません。機体・発射塔・雲は簡略モデル、地表は実際の衛星画像です。',
    'Liftoff, booster catch, deorbit burn and ship catch use the actual times in public reports; other events use SpaceX\'s published timeline; "Simulated" marks our own estimates. Speed, altitude, propellant and ground track are computed from those times, the roughly 275 km orbit and webcast readouts. They are not SpaceX\'s raw telemetry. Vehicles, tower and clouds are simplified models; the ground is real satellite imagery.'],
  credit: ['影像:NASA Blue Marble / Black Marble;ESA WorldCover 2021(CC BY 4.0,含经处理的 Copernicus Sentinel 数据)。资料:', '画像:NASA Blue Marble / Black Marble、ESA WorldCover 2021(CC BY 4.0、Copernicus Sentinelデータを加工)。出典:', 'Imagery: NASA Blue Marble / Black Marble; ESA WorldCover 2021 (CC BY 4.0, contains modified Copernicus Sentinel data). Sources: ']
};
