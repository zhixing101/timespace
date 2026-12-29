/**
 * h-i18n.js — 首页三语界面(中 / 日 / English)
 * 依赖:无。提供(全局):LANG, setLang, tr, applyI18n, onLang
 */
const I18N = {
  title: ['时空漫游', '時空めぐり', 'Space-Time Tour'],
  tagline: ['宇宙 · 银河 · 太阳系 · 行星 — 滚轮/双指缩放,拖动移动,点行星放大', '宇宙・銀河・太陽系・惑星 — ホイール/ピンチで拡大縮小、ドラッグで移動、惑星をタップで拡大', 'Universe · galaxy · solar system · planets — wheel/pinch to zoom, drag to move, tap a planet to dive in'],
  game: ['🎖️ 二战角色扮演', '🎖️ 第二次大戦ロールプレイ', '🎖️ WWII role-play'], race: ['🏎 赛车', '🏎 レース', '🏎 Racing'], space: ['🚀 星际旅行', '🚀 宇宙旅行', '🚀 Space trip'], launches: ['🛰 未来发射任务', '🛰 今後の打ち上げ', '🛰 Upcoming launches'],
  launchBig: ['未来太空发射任务', '今後の宇宙打ち上げ', 'Upcoming space launches'], launchNext: ['下一次:', '次回:', 'Next:'], launchDay: ['天 ', '日 ', 'd '], launchGo: ['查看全部 ›', 'すべて見る ›', 'See all ›'], launchAll: ['未来一年全球发射计划', '今後1年の世界の打ち上げ計画', 'Launches worldwide over the next year'], city: ['🏙 城市漫游', '🏙 街めぐり', '🏙 City walk'], body: ['🫀 人体探秘', '🫀 人体たんけん', '🫀 Inside the body'], course: ['📚 编程课(九次课)', '📚 プログラミング教室(全9回)', '📚 Coding class (9 sessions)'],
  gUniverse: ['宇宙', '宇宙', 'Universe'], gLocal: ['本星系群', '局部銀河群', 'Local Group'], gGalaxy: ['银河系', '天の川銀河', 'Milky Way'], gNear: ['邻近恒星', '近くの恒星', 'Nearby stars'], gSolar: ['太阳系', '太陽系', 'Solar System'], gInner: ['内太阳系', '内側の太陽系', 'Inner planets'], gEarth: ['地球', '地球', 'Earth'], gMoon: ['月球轨道', '月の軌道', 'Moon orbit'],
  lvUniverse: ['可观测宇宙', '観測可能な宇宙', 'Observable universe'], lvLocal: ['本星系群', '局部銀河群', 'Local Group'], lvGalaxy: ['银河系', '天の川銀河', 'Milky Way'], lvNear: ['太阳附近的恒星', '太陽の近くの星', 'Stars near the Sun'], lvSolar: ['太阳系', '太陽系', 'Solar System'], lvPlanetSys: ['行星与卫星', '惑星と衛星', 'Planet & moons'], lvPlanet: ['星球表面', '天体の表面', 'Planet surface'],
  lvGalaxyName: ['银河系', '天の川銀河', 'Milky Way'], obsUni: ['可观测宇宙边界(约 465 亿光年)', '観測可能な宇宙の端(約465億光年)', 'Edge of the observable universe (~46.5 billion ly)'], helio: ['日球层边界(约 120 天文单位)', 'ヘリオポーズ(約120天文単位)', 'Heliopause (~120 AU)'], oort: ['奥尔特云(约 5 万天文单位)', 'オールトの雲(約5万天文単位)', 'Oort cloud (~50,000 AU)'], kuiper: ['柯伊伯带', 'カイパーベルト', 'Kuiper belt'], ly: ['光年', '光年', 'ly'], weAreHere: ['太阳系 · 我们在这里', '太陽系・私たちはここ', 'Solar System · you are here'],
  view: ['视野宽度 ≈ ', '視野の幅 ≈ ', 'View width ≈ '],
  speedLabel: ['时间流速:每秒 =', '時間の流れ:1秒 =', 'Time speed: 1 s ='], pause: ['⏸ 暂停', '⏸ 一時停止', '⏸ Pause'], play: ['▶ 继续', '▶ 再開', '▶ Resume'], now: ['⏱ 回到现在', '⏱ 現在に戻る', '⏱ Back to now'],
  holdStep: ['关键事件处停顿', '重要な出来事で一時停止', 'Pause at key events'], fastGap: ['快进空档', '空白期間を早送り', 'Fast-forward gaps'],
  local: ['本地时间', 'ローカル時間', 'Local time'],
  evTitle: ['事件 · 点击后按所选时间流速在地球上自动播放', '出来事 ・ クリックすると、選んだ時間の流れで地球上で自動再生', 'Events — click to play them on Earth at the chosen time speed'],
  recBtn: ['建议节奏:每秒 = ', 'おすすめ:1秒 = ', 'Suggested: 1 s = '], replay: ['↻ 重播', '↻ もう一度', '↻ Replay'], next: ['⏭ 下一步', '⏭ 次へ', '⏭ Next'], stop: ['■ 结束', '■ 終了', '■ Stop'],
  playing: ['正在播放', '再生中', 'Playing'], ended: ['播放结束', '再生終了', 'Finished'], step: ['第', '第', 'Step'], ofx: ['步 / 共', '/ 全', 'of'], stepEnd: ['步', '件', ''],
  approx: ['时刻为近似,由当地时间换算', '時刻は現地時間からの換算で、近似です', 'Times are approximate, converted from local time'],
  jump: ['已跳到该时间', 'その時間に移動しました', 'Jumped to that time'],
  nasa: ['NASA 介绍', 'NASAの紹介', 'NASA page'], mapG: ['谷歌地图', 'Googleマップ', 'Google Maps'], mapT: ['腾讯地图', 'Tencentマップ', 'Tencent Maps'], pos: ['位置', '位置', 'Position'],
  planTitle: ['📝 添加计划', '📝 計画を追加', '📝 Add a plan'], planPh: ['计划内容,如:去京都看红叶', '計画の内容(例:京都で紅葉を見る)', 'Plan, e.g. see autumn leaves in Kyoto'], planAdd: ['添加', '追加', 'Add'], planNote: ['计划只保存在你自己的浏览器里。', '計画はあなたのブラウザ内にだけ保存されます。', 'Plans are stored only in your own browser.'],
  hintTouch: ['双指缩放 · 拖动 · 点行星', '2本指で拡大縮小 · ドラッグ · 惑星をタップ', 'Pinch · drag · tap a planet'],
  note: ['球体为示意:海岸线经过大幅简化;行星轨道取圆形、位置按真实公转周期推算;银河系、宇宙为示意图。', '図は模式的です:海岸線は大幅に簡略化、惑星の軌道は円で実際の公転周期から位置を計算、銀河や宇宙は概念図です。', 'Schematic only: coastlines are heavily simplified, orbits are circles placed by real orbital periods, galaxy and universe are artistic.']
};
let LANG = 'zh'; const LL3 = ['zh', 'ja', 'en'], _lcb = [];
try { LANG = localStorage.getItem('ts-lang') || ''; } catch (e) {}
if (!LL3.includes(LANG)) { const n = (navigator.language || 'zh').toLowerCase(); LANG = n.startsWith('ja') ? 'ja' : n.startsWith('zh') ? 'zh' : n.startsWith('en') ? 'en' : 'zh'; }
const tr = k => { const v = I18N[k]; return v ? v[LL3.indexOf(LANG)] : k; };
const onLang = f => _lcb.push(f);
function applyI18n() {
  document.documentElement.lang = LANG; document.title = tr('title');
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = tr(e.dataset.i); });
  document.querySelectorAll('[data-ph]').forEach(e => { e.placeholder = tr(e.dataset.ph); });
  document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === LANG));
  _lcb.forEach(f => f());
}
function setLang(l) { LANG = l; try { localStorage.setItem('ts-lang', l); } catch (e) {} applyI18n(); }
