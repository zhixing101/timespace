/**
 * launches/sim-app.js — 模拟发射播放器:时间推进、多视角镜头、仪表、时间轴、事件清单、任务资料、声音
 * 由 starship/app.js 推广而来,事件与节奏全部来自 sim-flight.js 算出的时间表。
 * 依赖:store.js, sim-flight.js, sim-scene.js。提供(全局,调试/测试用):SIM
 */
(() => {
  const UI = {
    back: ['← 发射一览', '← 打ち上げ一覧', '← All launches'], title: ['模拟发射', '打ち上げシミュレーション', 'Launch simulation'], events: ['事件', 'イベント', 'Events'], about: ['任务资料', 'ミッション情報', 'Mission info'],
    ship: ['🚀 火箭', '🚀 ロケット', '🚀 Rocket'], booster: ['🔥 一级', '🔥 第1段', '🔥 First stage'], god: ['🌍 上帝视角', '🌍 全体', '🌍 Overview'], wide: ['全景', '全景', 'Wide'], padcam: ['发射架', '射点', 'Pad'], fans: ['观众', '観客', 'Crowd'], chase: ['跟拍', '追跡', 'Chase'], board: ['箭上相机', '機載カメラ', 'Onboard'],
    boosterN: ['一级', '第1段', 'First stage'], shipN: ['上面级', '上段', 'Upper stage'], rocketN: ['火箭', 'ロケット', 'Rocket'], speed: ['速度', '速度', 'Speed'], alt: ['高度', '高度', 'Altitude'], down: ['距发射场', '射点から', 'From pad'], eng: ['发动机', 'エンジン', 'Engines'], strap: ['助推器', 'ブースター', 'boosters'],
    hint: ['拖动旋转 · 滚轮缩放 · 空格暂停 · ←→ 换事件 · 1 2 3 换视角', 'ドラッグ回転 · ホイール拡大 · スペース停止 · ←→ イベント · 1 2 3 視点', 'Drag to orbit · wheel to zoom · space to pause · ←→ events · 1 2 3 views'], reset: ['复位镜头', '視点リセット', 'Reset view'], full: ['全屏', '全画面', 'Fullscreen'], sound: ['声音', '音', 'Sound'], auto: ['自动节奏', '自動', 'Auto pace'],
    pub: ['公布时间表', '公表値', 'Published'], typ: ['典型时间', '標準的な時刻', 'Typical'], sim: ['模拟推算', '推算', 'Simulated'], pad: ['发射场', '射場', 'Launch site'], site: ['当地', '現地', 'Site'], mine: ['本地', 'あなた', 'You'],
    loading: ['正在搭建发射场…', '射場を組み立て中…', 'Building the launch site…'], noGL: ['这台设备打不开三维画面(需要 WebGL)。', 'この端末では3D表示ができません(WebGLが必要です)。', 'This device cannot show the 3D view (WebGL is required).'], miss: ['没有找到这次任务,改为播放最近的一次。', '該当する任務がないため、直近の打ち上げを再生します。', 'That launch was not found, so the next one is shown instead.'],
    landed: ['已着陆', '着陸', 'Landed'], caught: ['被塔架接住', 'タワーで捕獲', 'Caught by tower'], fell: ['已落下', '落下済み', 'Fallen'], sepd: ['载荷已分离', 'ペイロード分離済み', 'Payload deployed'], real: ['距真实发射', '実際の打ち上げまで', 'Real launch in'], sec: ['秒', '秒', 's'], tbd: ['日期未定', '日付未定', 'Date not set'], past: ['已到预定时刻', '予定時刻を過ぎました', 'Scheduled time passed'],
    rocket: ['火箭', 'ロケット', 'Rocket'], from: ['发射场', '射場', 'Site'], when: ['预计发射', '打ち上げ予定', 'Planned'], orbit: ['目标轨道', '目標軌道', 'Orbit'], size: ['箭长', '全長', 'Height'], live: ['直播', '配信', 'Webcast'], src: ['数据来源', 'データ出典', 'Sources'],
    note: ['这是依据公开数据的模拟,不是真实画面或官方预测。发射场位置、火箭尺寸和目标轨道取自公开资料;没有公布时间表的任务使用该型火箭的典型时间;轨迹、姿态、地面布置和卫星外形为推算或示意。', '公開データに基づくシミュレーションで、実際の映像や公式予測ではありません。射場の位置、機体寸法、目標軌道は公開資料によります。時刻表が未公表の場合は同型機の標準的な時刻を使い、軌跡・姿勢・地上設備・衛星の形は推算または模式的なものです。', 'This is a simulation from public data, not real footage or an official forecast. Site position, rocket size and target orbit come from public sources. Where no timeline is published, typical times for the rocket are used. Trajectory, attitude, ground layout and satellite shapes are estimated or schematic.'],
    light: ['发射时刻未定,画面按当地上午十点半的光照显示。', '時刻未定のため、現地午前10時半の光で表示します。', 'The time is not set, so the scene uses 10:30 am local light.'], tex: ['地球贴图:NASA Blue Marble / Black Marble', '地球画像:NASA Blue Marble / Black Marble', 'Earth imagery: NASA Blue Marble / Black Marble']
  };
  // 事件:[时间表键, 名称, 说明]
  const EVT = [
    ['start', ['准备点火', '点火準備', 'Final countdown'], ['发射架上的连接逐步脱开,火箭转为自己供电。', '射点の接続が外れ、機体は内部電源に切り替わります。', 'Pad connections are released and the rocket is on internal power.']],
    ['liftoff', ['起飞', 'リフトオフ', 'Liftoff'], ['火箭离开发射台,先垂直上升,再慢慢转向目标方向。', '垂直に上昇したあと、目標の方位へ少しずつ傾きます。', 'The rocket climbs straight up, then slowly pitches toward its target heading.']],
    ['maxq', ['最大动压', '最大動圧', 'Max-Q'], ['空气对箭体的压力在此刻最大。', '機体が受ける空気の力が最大になります。', 'Air pressure on the rocket is at its highest.']],
    ['bsep', ['助推器分离', 'ブースター分離', 'Booster separation'], ['捆绑助推器用完推进剂,向两侧脱开。', '推進剤を使い切ったブースターが外側へ離れます。', 'The spent strap-on boosters fall away to the sides.']],
    ['meco', ['一级关机', '第1段燃焼終了', 'First-stage cutoff'], ['一级发动机关闭,准备分离。', '第1段エンジンが停止し、分離に備えます。', 'The first-stage engines shut down before separation.']],
    ['sep', ['一二级分离', '第1段分離', 'Stage separation'], ['一级脱开,上面级继续前进。', '第1段が離れ、上段が飛行を続けます。', 'The first stage drops away and the upper stage flies on.']],
    ['bb0', ['一级返航点火', 'ブーストバック燃焼', 'Boostback burn'], ['一级掉头点火,飞回发射场方向。', '第1段が向きを変え、射場へ戻ります。', 'The first stage turns around and heads back to the launch site.']],
    ['ses', ['二级点火', '第2段点火', 'Second-stage ignition'], ['上面级发动机点火,继续加速。', '上段エンジンが点火し、さらに加速します。', 'The upper-stage engine lights and keeps accelerating.']],
    ['fair', ['整流罩分离', 'フェアリング分離', 'Fairing separation'], ['空气已经很稀薄,保护载荷的外壳分成两半抛掉。', '空気が十分に薄くなり、保護カバーを二つに割って捨てます。', 'The air is thin enough to drop the two-part payload cover.']],
    ['sep2', ['二三级分离', '第2段分離', 'Second-stage separation'], ['二级用完后脱落,三级接着工作。', '第2段が離れ、第3段が引き継ぎます。', 'The second stage falls away and the third takes over.']],
    ['eb0', ['一级再入点火', '再突入燃焼', 'Entry burn'], ['一级点火减速,减轻再入大气层时的加热。', '減速して大気圏再突入の加熱を抑えます。', 'The first stage slows down to limit re-entry heating.']],
    ['lb0', ['一级着陆点火', '着陸燃焼', 'Landing burn'], ['最后一次点火,把速度降到接近零。', '最後の燃焼で速度をほぼゼロまで落とします。', 'A final burn brings the speed down to almost zero.']],
    ['land', ['一级着陆', '第1段着陸', 'First-stage landing'], null],
    ['seco', ['入轨关机', '軌道投入', 'Orbit insertion'], ['上面级关机,已经达到轨道速度。', '上段が停止し、軌道速度に達しました。', 'The upper stage shuts down at orbital speed.']],
    ['ses2', ['上面级再次点火', '上段再着火', 'Upper-stage relight'], ['在合适的位置再次点火,送往更高的轨道。', '適切な位置で再着火し、より高い軌道へ向かいます。', 'The engine relights at the right point to reach a higher orbit.']],
    ['seco2', ['再次关机', '再燃焼終了', 'Second cutoff'], ['第二段加速结束。', '2回目の加速が終わりました。', 'The second push is complete.']],
    ['apo', ['到达最高点', '最高点', 'Highest point'], ['发动机早已关闭,靠惯性飞到最高处,随后开始下落。', '慣性で最高点に達し、ここから落下します。', 'Coasting on momentum, the vehicle reaches its peak and starts to fall.']],
    ['dep', ['载荷分离', 'ペイロード分離', 'Payload separation'], ['载荷离开上面级,开始自己的任务。卫星外形为示意。', 'ペイロードが上段を離れ、任務を始めます。衛星の形は模式的です。', 'The payload leaves the upper stage and begins its mission. Satellite shape is schematic.']],
    ['chute', ['减速返回', '減速・帰還', 'Slowing for return'], ['速度已经降下来,进入最后的下降。', '十分に減速し、最終降下に入ります。', 'Speed is low now and the final descent begins.']],
    ['touch', ['落地', '着地', 'Touchdown'], ['飞行结束。', '飛行終了です。', 'The flight is over.']]
  ];
  const $ = id => document.getElementById(id), pick = LNG.pick, ui = k => pick(UI[k]), P2 = n => String(n).padStart(2, '0'), RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, Q = new URLSearchParams(location.search);
  STORE.load(); let l = STORE.get(Q.get('id') || ''), missing = false; if (!l) { missing = !!Q.get('id'); l = STORE.list.find(x => x.exact && x.target > Date.now()) || STORE.list[0]; }
  const F = makeFlight(l), T = F.T, V = F.V, R = F.R, r = F.r, clamp = F.clamp, smooth = F.smooth, LEN = r.len, L1 = r.s[0][0], LU = LEN - L1, solo = F.single || F.hop, tEnd = T.end, KM = 1000;
  if (F.hop) { UI.boosterN = UI.rocketN; } if (solo) { UI.shipN = UI.rocketN; document.body.classList.add('solo'); }
  if (F.rec === 'catch') { const e = EVT.find(q => q[0] === 'land'); e[1] = ['塔架接住一级', 'タワーで捕獲', 'Tower catch']; e[2] = ['发射塔的机械臂合拢,接住返回的一级。', '発射塔のアームが閉じ、戻ってきた第1段を受け止めます。', 'The tower arms close and catch the returning stage.']; } else EVT.find(q => q[0] === 'land')[2] = F.rec === 'rtls' ? ['一级回到发射场附近的着陆坪。', '第1段が射場近くの着陸場に戻りました。', 'The first stage is back on a landing pad near the launch site.'] : ['一级降落在海上的回收平台。', '第1段が海上の回収船に着陸しました。', 'The first stage lands on a recovery platform at sea.'];
  if (r.id === 'ss') EVT.find(q => q[0] === 'dep')[2] = ['舱门打开,卫星一颗接一颗送出。', '扉が開き、衛星を一基ずつ放出します。', 'The door opens and satellites are released one by one.']; if (l.crew || l.type === 'sup') EVT.find(q => q[0] === 'dep').splice(1, 2, ['飞船分离', '宇宙船分離', 'Spacecraft separation'], ['飞船离开火箭,自行飞往目的地。', '宇宙船がロケットを離れ、目的地へ向かいます。', 'The spacecraft leaves the rocket and flies on to its destination.']);
  if (F.air) EVT.find(q => q[0] === 'liftoff').splice(1, 2, ['空中投放并点火', '空中発射・点火', 'Air drop and ignition'], ['由载机带到高空后投放,随即点火爬升。载机未画出。', '母機で高空まで運ばれたあと切り離され、点火して上昇します。母機は描いていません。', 'Carried to altitude by an aircraft (not drawn), it is dropped and lights its engine.']); if (F.hop) EVT.find(q => q[0] === 'liftoff')[2] = ['低空跳跃试验:升到约一百米,再垂直降落。高度为假设值。', '低高度の跳躍試験。約100mまで上がり、垂直に降ります。高度は仮定です。', 'A low hop test: up to about 100 m, then straight back down. The height is assumed.'];
  if (F.hop) T.touch = 34; const SIMK = ['bb0', 'eb0', 'lb0', 'land', 'apo', 'chute', 'touch', 'sep2'];
  const EV = EVT.filter(e => isFinite(T[e[0]]) && (e[0] === 'start' || T[e[0]] > 0 || e[0] === 'liftoff') && !(e[0] === 'liftoff' && 0)).filter(e => !(F.single && ['sep', 'ses', 'seco', 'fair', 'dep'].includes(e[0])) && !(r.one && ['sep', 'seco'].includes(e[0])) && !(F.hop && !['start', 'liftoff', 'touch'].includes(e[0])) && !(F.sub && e[0] === 'dep')).map(e => ({ k: e[0], t: T[e[0]], n: e[0] === 'seco' && F.sub ? ['上面级关机', '上段燃焼終了', 'Upper-stage cutoff'] : F.single && e[0] === 'meco' ? ['发动机关机', 'エンジン停止', 'Engine cutoff'] : e[1], d: e[0] === 'seco' && F.sub ? ['发动机关闭,之后沿抛物线飞行。', 'エンジンが停止し、以後は放物線を描きます。', 'The engine stops and the vehicle follows an arc.'] : F.single && e[0] === 'meco' ? ['发动机关闭,之后靠惯性上升。', 'エンジンが停止し、慣性で上昇します。', 'The engine stops and the vehicle coasts upward.'] : e[2], src: l.T && l.T[e[0]] ? 'pub' : SIMK.includes(e[0]) ? 'sim' : e[0] === 'start' || e[0] === 'liftoff' ? 'sim' : 'typ' })).sort((a, b) => a.t - b.t);
  const st = { t: T.start, playing: true, rate: 0, cur: 1, view: 'ship', mode: 'chase', gm: 'wide', yaw: 0, pitch: 0, zoom: 1, sound: true, manual: false };
  { const t = parseFloat(Q.get('t')), v = Q.get('view'); if (isFinite(t) && Q.get('t')) st.t = clamp(t, T.start, tEnd); if (['ship', 'booster', 'god'].includes(v) && !(v === 'booster' && solo)) st.view = v; if (Q.get('cam') === 'board') st.mode = 'board'; if (['pad', 'fans'].includes(Q.get('cam'))) st.gm = Q.get('cam'); if (Q.get('pause')) st.playing = false; }
  const tStr = t => { const a = Math.abs(t < 0 ? Math.ceil(t) : Math.floor(t)); return 'T' + (t < 0 ? '−' : '+') + P2(Math.floor(a / 3600)) + ':' + P2(Math.floor(a / 60) % 60) + ':' + P2(a % 60); }, num = v => Math.round(v).toLocaleString('en');
  const fmtc = {}, clockAt = (ms, tz) => { const k = LNG.get() + tz; fmtc[k] = fmtc[k] || new Intl.DateTimeFormat(LNG.loc(), Object.assign({ month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }, tz ? { timeZone: tz } : {})); return fmtc[k].format(ms); }, full = (ms, tz) => new Intl.DateTimeFormat(LNG.loc(), Object.assign({ year: 'numeric', month: 'short', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }, tz ? { timeZone: tz } : {})).format(ms);

  // ==================== 播放节奏 ====================
  const RATES = [0, 0.5, 1, 2, 5, 10, 60, 300], calm = solo ? (F.hop ? tEnd : T.meco + 8) : T.sep + 14;
  function paceAt(t) {                                              // 起飞到分离按实时;之后事件之间自动加速,临近事件减速
    if (t < calm) return 1; let nx = tEnd, pv = 0; for (const e of EV) { if (e.t > t) { nx = e.t; break; } pv = e.t; } if (t > nx - 4 || t < pv + 5) return 1; return clamp(Math.min((nx - 4 - t) / 2.5, (t - pv - 5) / 1.2 + 1), 1, 600);
  }
  function advance(dt) { if (!st.playing) return; const want = st.rate || paceAt(st.t); st.cur = st.rate ? want : want < st.cur ? want : Math.min(want, st.cur * Math.exp(dt * 2.6) + dt); st.t += dt * st.cur; if (st.t >= tEnd) { st.t = tEnd; st.playing = false; buttons(); } }
  function seek(t) { st.t = clamp(t, T.start, tEnd); st.cur = st.rate || 1; capT = -1; }

  // ==================== 镜头 ====================
  const dirAE = (f, az, el) => V.add(V.add(V.mul(f.n, Math.cos(az) * Math.cos(el)), f.e, Math.sin(az) * Math.cos(el)), f.u, Math.sin(el)), minH = clamp(LEN / 40, 0.6, 3) / KM, guard = pos => V.len(pos) - R > minH ? pos : V.mul(V.norm(pos), R + minH);
  const az0 = (F.SITE.lat < 0 ? 20 : 162) * RAD, side = (() => { const s = F.sunDir(200), q = V.cross(F.dirUp, F.siteU); return V.dot(s, q) > 0 ? 1 : -1; })();   // 侧面机位选有阳光的一边
  const hdg = (O, f) => Math.atan2(V.dot(O.fwd, f.e), V.dot(O.fwd, f.n)), near = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d; };
  const tb = solo ? 40 : Math.min(60, T.sep * 0.5), Ts = solo ? 1e9 : T.sep, PADN = r.tw === 'sea' ? 1.15 : 1;
  // K1:[任务秒, 仰角];K1d:[任务秒, 距离(按箭长倍数)]
  const K1 = F.pchip([[-30, 3], [0, 2], [9, -3], [24, -4], [tb, 5], [Math.max(tb + 20, 130), 12], [260, 14]]), K1d = F.pchip([[-30, 2.05], [0, 2.1], [9, 2.7], [24, 2.5], [tb, 1.9], [Math.max(tb + 20, 130), 1.6], [260, 1.6]]);
  function chase(O, isS, zoomed) {
    const t = st.t, asp = innerWidth / innerHeight, fit = Math.max(1, 1.15 / asp), a = smooth(Ts, Ts + 14, t), c0 = isS ? (LU - L1) / 2 : LEN / 2, c1 = isS ? LU / 2 : L1 / 2, ln = mix(LEN, Math.max(isS ? LU : L1, 3), a), C = V.add(O.pos, O.nose, mix(c0, c1, a) / KM), f = F.enu(C), h = hdg(O, f), k = smooth(F.hop ? 1e8 : tb * 0.5, tb + 25, t);
    let az = near(az0, h + side * (isS ? 105 : 75) * RAD), el = K1(t), d = K1d(t) * PADN; az = mix(az0, az, k); if (isS && t > T.seco) { az += side * 0.45 * smooth(T.seco, T.seco + 200, t); el = mix(el, 20, smooth(T.seco, T.seco + 200, t)); }
    if (isS && !F.sub) d *= 1 + 0.35 * smooth(T.dep - 5, T.dep + 40, t); if (!isS && T.land) { const q = smooth(T.lb0 - 25, T.lb0 + 10, t); el = mix(el, 3, q); d = mix(d, 2.3, q); } if (F.sub && T.touch && t > T.chute) el = mix(el, 4, smooth(T.chute, T.chute + 60, t));
    const pos = guard(V.add(C, dirAE(f, az + (zoomed ? 0 : st.yaw), clamp(el * RAD + (zoomed ? 0 : st.pitch), -1.5, 1.5)), ln * d * fit * (zoomed ? 1 : st.zoom) / KM)); return { pos, look: V.norm(V.add(C, pos, -1)), up: f.u, fov: 42, dist: V.len(V.add(C, pos, -1)) * KM };
  }
  function onboard(O, isS, still) {                                  // 箭上相机:装在箭体侧面,朝尾部看
    const D = isS ? (r.s[1] ? r.s[1][3] || r.D : r.D) : r.D, x = V.cross(O.nose, O.belly), y = isS ? (solo ? LEN * 0.72 : (LU - r.f[0]) * 0.92 + (r.id === 'ss' ? 35 : 0)) : L1 * 0.86, pos = V.add(V.add(V.add(O.pos, x, D * 0.72 / KM), O.nose, y / KM), O.belly, -D * 0.55 / KM);
    let look = V.norm(V.add(V.add(V.mul(O.nose, -1), x, 0.05), O.belly, -0.12)), up = V.norm(V.mul(O.belly, -1)); if (!still) { const yaw = -st.yaw * 0.6, pit = clamp(-st.pitch * 0.6, -1.2, 1.2), rt = V.norm(V.cross(look, up)); look = V.norm(V.add(V.mul(look, Math.cos(yaw)), rt, Math.sin(yaw))); look = V.norm(V.add(V.mul(look, Math.cos(pit)), up, Math.sin(pit))); }
    return { pos, look, up, fov: clamp(74 * (still ? 1 : st.zoom), 25, 100), dist: 10 * D };
  }
  // 固定机位看火箭:先盯住发射台,火箭升高后放大视场抬头跟拍
  function fixedCam(p, u, back, S, base, far, still) {
    const O = T.land && F.rec === 'catch' && st.t > T.sep + 20 && st.t < T.land + 40 ? F.booster(st.t) : S, h0 = V.mul(F.siteU, R + F.MOUNT + LEN * 0.4 / KM), o = V.add(O.pos, O.nose, (O === S && !solo ? 0 : LEN * 0.4) / KM), v = V.add(o, p, -1), dist = V.len(v), d = V.norm(v), seen = 1 - smooth(60, 160, dist);
    let f = V.add(h0, p, -1); f = V.norm(V.add(f, u, -V.dot(f, u))); const rt = V.cross(f, u), hz = V.norm(V.add(d, u, -V.dot(d, u))), el = Math.max(0, Math.asin(clamp(V.dot(d, u), -1, 1))) * seen, off = Math.atan2(V.dot(hz, rt), V.dot(hz, f)) * seen, fov = clamp(el * 1.45 + base, base, 1.05), a = clamp(off, -2.4, 2.4) * 0.55 * (el > 1.2 ? 1 : 1) + (still ? 0 : st.yaw), e = Math.max(0.004, el * 0.5, el - fov * 0.36) + (still ? 0 : st.pitch * 0.5), h = V.add(V.mul(f, Math.cos(a)), rt, Math.sin(a));
    return { pos: V.add(V.add(p, f, -back), u, 0), look: V.norm(V.add(V.mul(h, Math.cos(e)), u, Math.sin(e))), up: u, fov: clamp(fov / RAD * (still ? 1 : st.zoom), 4, 90), dist: far, far: 4e4 };
  }
  function crowdCam(S, still) { const p = V.mul(F.fromEN(F.FANS[0], F.FANS[1]), R + 0.0024 + (l.s.k === 'sea' ? 0.003 : 0)), u = V.norm(p), dkm = Math.hypot(F.FANS[0], F.FANS[1]), base = clamp(LEN / KM / dkm * 3.6, 0.09, 0.2), c = fixedCam(p, u, 0.05, S, base, 40, still); c.crowd = 1; return c; }
  function padCam(S, still) { const q = LEN * 3.5 / KM, a = (F.SITE.lat < 0 ? 28 : 152) * RAD, p = V.mul(F.fromEN(Math.sin(a) * q, Math.cos(a) * q), R + minH * 1.2 + (l.s.k === 'sea' ? 0.004 : 0)); return fixedCam(p, V.norm(p), 0, S, 0.42, LEN * 3, still); }
  function camera(S, B) {
    if (st.view === 'god' && st.gm === 'fans') return crowdCam(S); if (st.view === 'god' && st.gm === 'pad') return padCam(S);
    if (st.view !== 'god') { const s = st.view === 'ship'; return st.mode === 'board' ? onboard(s && !solo ? S : B, s) : chase(s ? S : B, s); }
    // 全景:自动把发射场、一级、上面级都框进画面;飞远后拉到整个地球
    const t = st.t, fit = Math.max(1, 1.15 / (innerWidth / innerHeight)), pad = V.mul(F.siteU, R + LEN * 0.4 / KM), sN = V.add(S.pos, S.nose, LU / 2 / KM), pts = F.air && t < 40 ? [sN, sN] : [pad, sN]; if (!solo && t < T.lowEnd + 10) pts.push(V.add(B.pos, B.nose, L1 / 2 / KM));
    const lo = [0, 1, 2].map(i => Math.min(...pts.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...pts.map(p => p[i]))); let C = V.mul(V.add(lo, hi, 1), 0.5); const rr = Math.max(...pts.map(p => V.len(V.add(p, C, -1)))), g = Math.max(smooth(700, 3000, rr), F.sub ? 0 : smooth(T.seco + 150, T.seco + 700, t)), f = F.enu(V.len(C) < 100 ? pad : C), n = smooth(0.15, 30, rr), h0 = Math.atan2(V.dot(F.dirUp, F.SF.e), V.dot(F.dirUp, F.SF.n));
    const az = mix(az0, near(az0, h0 + side * 95 * RAD), n) + st.yaw, el = clamp(mix(3, 20, smooth(0.3, 300, rr)) * RAD + st.pitch, -1.5, 1.5); let D = dirAE(f, az, el), d = Math.max(LEN * 3.6 / KM, rr * 3.5) * fit, up = f.u;
    if (g > 0) { const sun = F.sunDir(t), sp = V.norm(S.pos), rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]], a = V.norm([...rot(sp, 0.3).slice(0, 2), sp[2] * 0.6 + 0.12]), b = V.norm([...rot(sun, 0.7).slice(0, 2), 0.3]); let q = V.norm(V.add(V.mul(a, 0.7), b, 0.3)); q = rot(q, st.yaw); const e = clamp(Math.asin(clamp(q[2], -1, 1)) + st.pitch, -1.45, 1.45), m = Math.atan2(q[1], q[0]); q = [Math.cos(e) * Math.cos(m), Math.cos(e) * Math.sin(m), Math.sin(e)]; const far = Math.max(R * 3.15, V.len(S.pos) * 2.7); D = V.norm(V.add(V.mul(D, 1 - g), q, g)); C = V.mul(C, 1 - g); d = mix(d, far * fit, g); up = V.norm(V.add(V.mul(up, 1 - g), [0, 0, 1], g)); }
    const pos = guard(V.add(C, D, Math.max(d * st.zoom, g > 0.5 ? R * 1.05 : LEN * 0.9 / KM))); return { pos, look: V.norm(V.add(C, pos, -1)), up, fov: 42, dist: Math.max(LEN * 0.8, Math.min(...pts.map(p => V.len(V.add(p, pos, -1)))) * KM) };
  }

  // ==================== 叠加层:航迹与标记 ====================
  const VIEW3D = makeView(F), ov = $('ov'), g = ov.getContext('2d'); let W = 1, H = 1, pr = 1, quality = 1, camNow = null;
  function resize() { W = innerWidth; H = innerHeight; pr = Math.min(devicePixelRatio || 1, 2); ov.width = W * pr; ov.height = H * pr; VIEW3D.resize(W, H, Math.min(pr, 1.75) * quality); }
  const samp = (f, a, b, step) => { const o = []; for (let t = a; t < b; t += step) o.push([t, f(t)]); o.push([b, f(b)]); return o; }, tA = Math.min(T.seco || T.meco, tEnd), trS = [...samp(F.shipPos, 0, tA, 3), ...samp(F.shipPos, tA + 5, tEnd, clamp((tEnd - tA) / 300, 4, 40))], trB = solo ? [] : samp(F.boosterPos, T.sep, T.lowEnd, 2);
  function line(tr, a, b, col, w, dash) {
    if (b <= a || !tr.length) return; let lo = 0, hi = tr.length; while (lo < hi) { const m = (lo + hi) >> 1; tr[m][0] < a ? lo = m + 1 : hi = m; } g.beginPath(); let pen = false; for (let i = lo; i < tr.length && tr[i][0] <= b; i++) { const p = VIEW3D.project(tr[i][1]); if (p && Math.abs(p[0]) < 2e4 && Math.abs(p[1]) < 2e4) { pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } else pen = false; }
    if (!dash) { g.strokeStyle = 'rgba(0,12,40,.35)'; g.lineWidth = w + 1.8; g.stroke(); } g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  }
  function mark(p, name, col, sizeM, dy) {
    const q = VIEW3D.project(p); if (!q) return; const [x, y] = q, d = V.len(V.add(p, camNow.pos, -1)) * KM, px = sizeM / d / Math.tan(camNow.fov * RAD / 2) * H / 2; if (px > 60) return;
    if (px < 26) { g.strokeStyle = 'rgba(0,12,40,.6)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    g.font = '600 13px system-ui,"PingFang SC","Hiragino Sans","Microsoft YaHei",sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(name, x + 13, y + dy); g.fillStyle = '#fff'; g.fillText(name, x + 13, y + dy);
  }
  function overlay(S, B) {
    g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, W, H); const t = st.t, both = !solo && t > T.sep, sN = V.add(S.pos, S.nose, LU / 2 / KM), bN = V.add(B.pos, B.nose, L1 / 2 / KM), bOn = both && t < T.lowEnd + 60;
    if (st.view === 'god' && st.gm === 'wide') {
      if (camNow.dist > LEN * 40) { line(trS, Math.max(0, t - 6000), t, 'rgba(140,205,255,.9)', 1.8); if (both) line(trB, T.sep, Math.min(t, T.lowEnd), 'rgba(255,176,102,.9)', 1.8); } if (both && F.rec) line(trB, t, T.lowEnd, 'rgba(255,205,150,.85)', 1.6, [5, 6]);
      const far = V.len(V.add(S.pos, F.siteP, -1)); if (far > 6 && !F.air) mark(V.mul(F.siteU, R + 0.03), ui('pad'), '#ffffff', LEN, 16); mark(sN, ui('shipN'), '#8ccdff', LU, far > 6 ? -10 : 0); if (bOn) mark(bN, ui('boosterN'), '#ffb066', L1, 10);
    } else if (st.view === 'god' || st.mode === 'chase') { if (st.view !== 'ship' && S.alt > 0.6 && (st.view !== 'god' || S.alt < 160) && (st.view === 'god' || both)) mark(sN, ui('shipN'), '#8ccdff', LU, -10); if (st.view !== 'booster' && bOn && B.alt > 0.3) mark(bN, ui('boosterN'), '#ffb066', L1, 10); }
  }

  // ==================== 仪表 ====================
  function engDiagram(c, list, n, R0) { const x = c.getContext('2d'); x.clearRect(0, 0, 120, 120); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.beginPath(); x.arc(60, 60, 57, 0, 7); x.stroke(); list.forEach((e, i) => { x.beginPath(); x.arc(60 + e[0] * 53 / R0, 60 + e[1] * 53 / R0, e[2] * 53 / R0 * 1.05, 0, 7); if (i < n) { x.fillStyle = '#fff'; x.fill(); } else { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.stroke(); } }); }
  const panel = id => { const e = $(id); return { e, n: e.querySelectorAll('strong'), u: e.querySelectorAll('.nums em')[1], u2: e.querySelectorAll('.nums em')[2], ec: e.querySelector('.ec'), f: e.querySelector('.fuel i'), note: e.querySelector('.note'), c: e.querySelector('canvas'), key: '' }; }, pB = panel('pB'), pS = panel('pS'), txt = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function dash(S, B) {
    const t = st.t, set = (p, o, fuel, n, list, R0, note, extra) => { txt(p.n[0], num(o.speed * 3.6)); const km = o.alt >= 1; txt(p.n[1], km ? (o.alt < 10 ? o.alt.toFixed(1) : num(o.alt)) : num(o.alt * 1000)); txt(p.u, km ? 'km' : 'm'); const gd = F.ground(o.pos).km, k2 = gd >= 1; txt(p.n[2], k2 ? (gd < 10 ? gd.toFixed(1) : num(gd)) : num(gd * 1000)); txt(p.u2, k2 ? 'km' : 'm'); txt(p.ec, `${ui('eng')} ${Math.min(n, list.length)} / ${list.length}${extra || ''}`); p.ec.classList.toggle('on', n > 0); p.f.style.width = fuel + '%'; txt(p.note, note); const k = n + '|' + list.length; if (k !== p.key) { p.key = k; engDiagram(p.c, list, n, R0); } };
    const D2 = r.D / 2, up3 = F.three && t > T.sep2, xs = r.b ? ` + ${r.b[0]} ${ui('strap')}${F.engX(t) ? ' 🔥' : ''}` : ''; if (!solo) { set(pB, B, F.fuelB(t), F.engB(t), VIEW3D.E1, D2, t >= T.lowEnd ? (F.rec === 'catch' ? ui('caught') : F.rec ? ui('landed') : ui('fell')) : '', t < (T.bsep || 0) ? xs : ''); pB.e.classList.toggle('off', t > T.lowEnd + 5); }
    if (solo) set(pS, B, F.hop ? 100 - 60 * clamp(t / 34, 0, 1) : F.fuelB(t), F.hop ? (t > T.ignite && t < 34 ? F.n1 : 0) : F.engB(t), VIEW3D.E1, D2, F.sub && !F.hop && t >= T.touch || F.hop && t > 34 ? ui('landed') : ''); else set(pS, S, F.fuelS(t), F.engS(t), up3 ? VIEW3D.E3 : VIEW3D.EU, r.id === 'ss' ? D2 : (up3 ? r.s[2][3] || r.D : r.s[1] ? r.s[1][3] || r.D : r.f[1]) / 2, !F.sub && t >= T.dep + 2 ? ui('sepd') : '');
    txt($('tplus'), tStr(t)); const ms = F.T0 + Math.floor(t) * 1000; txt($('utc'), l.exact ? `${ui('site')} ${clockAt(ms, l.s.tz)} · ${ui('mine')} ${clockAt(ms)}` : ui('tbd')); let i = EV.length - 1; while (i > 0 && EV[i].t > t + 0.01) i--; txt($('evname'), pick(EV[i].n)); const x = xOf(t) * 100 + '%'; $('fill').style.width = x; $('knob').style.left = x; txt($('rnow'), st.playing && st.cur >= 0.4 ? (st.cur < 10 ? st.cur.toFixed(1) : num(st.cur)) + '×' : ''); caption(i); real();
  }
  let capT = -1, capI = -1, capAt = 0, realK = '';
  function caption(i) { const now = performance.now(); if (i !== capI || capT < 0) { capI = i; capT = 1; capAt = now; const e = EV[i], c = $('cap'); c.innerHTML = ''; const a = document.createElement('small'), b = document.createElement('b'), p = document.createElement('p'); a.textContent = tStr(e.t) + ' · ' + ui(e.src); b.textContent = pick(e.n); p.textContent = e.k === 'start' ? noteOf(l) : pick(e.d); c.append(a, b, p); $('list').querySelectorAll('button').forEach((q, k) => q.classList.toggle('on', k === i)); } $('cap').classList.toggle('on', now - capAt < 9000 || !st.playing); }
  function real() {                                                 // 真实发射的倒计时(每秒)
    const s = Math.floor((l.target - Date.now()) / 1000), k = LNG.get() + s; if (k === realK) return; realK = k; const e = $('real'); if (!l.exact) { e.textContent = `${ui('tbd')} · ${TM.period(l.net, l.prec)}`; return; } if (s < 0) { e.textContent = ui('past'); return; } e.textContent = ui('real') + ' '; const b = document.createElement('b'), d = Math.floor(s / 86400); b.textContent = (d ? pick([`${d} 天 `, `${d}日 `, `${d} d `]) : '') + `${P2(Math.floor(s / 3600) % 24)}:${P2(Math.floor(s / 60) % 60)}:${P2(s % 60)}`; e.append(b, ` (${num(s)} ${ui('sec')})`);
  }

  // ==================== 时间轴 / 事件清单 / 任务资料 ====================
  const KN = (() => { const a = [T.start, ...EV.map(e => e.t).filter(t => t > T.start && t < tEnd), tEnd].filter((t, i, q) => !i || t > q[i - 1] + 0.5), w = [0]; for (let i = 1; i < a.length; i++) w.push(w[i - 1] + Math.pow(a[i] - a[i - 1], 0.42)); return a.map((t, i) => [t, w[i] / w.at(-1)]); })();
  const lerpK = (x, a, b) => { let i = 0; while (i < KN.length - 2 && KN[i + 1][a] < x) i++; const p = KN[i], q = KN[i + 1]; return p[b] + clamp((x - p[a]) / (q[a] - p[a]), 0, 1) * (q[b] - p[b]); }, xOf = t => lerpK(t, 0, 1), tOf = x => lerpK(x, 1, 0);
  { const bar = $('bar'); let drag = false; const go = e => { const q = $('track').getBoundingClientRect(); seek(tOf(clamp((e.clientX - q.left) / q.width, 0, 1))); }; bar.addEventListener('pointerdown', e => { if (e.target.closest('#marks button')) return; drag = true; bar.setPointerCapture(e.pointerId); go(e); }); bar.addEventListener('pointermove', e => drag && go(e)); for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => drag = false); }
  const jump = e => { seek(e.t - (e.t > 0 ? 3 : 0)); st.playing = true; buttons(); }, mk = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  function build() {
    const nm = l.name === 'Unknown Payload' ? pick(['载荷未公布', 'ペイロード未公表', 'Payload not announced']) : l.name; document.documentElement.lang = LNG.get() === 'zh' ? 'zh-CN' : LNG.get(); document.title = `${ui('title')} · ${pick(r.n)} · ${nm}`;
    document.querySelectorAll('[data-i]').forEach(e => { e.textContent = ui(e.dataset.i); }); document.querySelectorAll('.langs button').forEach(b => b.classList.toggle('on', b.dataset.l === LNG.get())); const h = document.querySelector('h1'); h.textContent = nm; h.append(mk('small', '', `${pick(r.n)} · ${ui('title')}`));
    const L = $('list'), M = $('marks'); L.innerHTML = M.innerHTML = ''; EV.forEach(e => { const b = mk('button'); b.append(mk('span', '', tStr(e.t)), mk('span', '', pick(e.n)), mk('span', 'tag ' + (e.src === 'pub' ? 'obs' : ''), ui(e.src))); b.onclick = () => jump(e); L.append(b); const m = mk('button'); m.style.left = xOf(e.t) * 100 + '%'; m.title = tStr(e.t) + ' ' + pick(e.n); m.setAttribute('aria-label', m.title); if (['liftoff', 'sep', 'land', 'dep'].includes(e.k)) m.className = 'k'; m.onclick = () => jump(e); if (e.t >= 0) M.append(m); });
    const s = $('rate'); s.innerHTML = ''; RATES.forEach(x => { const o = mk('option', '', x ? x + '×' : ui('auto')); o.value = x; s.append(o); }); s.value = st.rate;
    const A = $('about'), dl = mk('dl'), row = (k, v) => v && dl.append(mk('dt', '', ui(k)), mk('dd', '', v)), O = ORBITS[l.orbit] || ORBITS['?']; A.innerHTML = ''; if (missing) A.append(mk('p', 'warn', ui('miss'))); A.append(mk('h2', '', nm), mk('p', '', noteOf(l)));
    row('rocket', `${pick(r.n)}${ORGS[r.o] ? ' · ' + pick(ORGS[r.o]) : l.org ? ' · ' + l.org : ''}`); row('size', `≈ ${Math.round(LEN)} m`); row('from', `${pick(l.s.n)}${l.padName ? ' · ' + l.padName : ''}`); if (l.exact) { row('when', full(l.net, l.s.tz) + ` (${ui("site")})`); dl.append(mk('dt'), mk('dd', '', full(l.net) + ` (${ui("mine")})`)); } else row('when', TM.period(l.net, l.prec)); row('orbit', pick(O)); A.append(dl);
    const lk = mk('p', 'lk'), link = (n, u) => { const a = mk('a', '', n); a.href = u; a.target = '_blank'; a.rel = 'noopener'; lk.append(a); }; l.vids.forEach(v => link('📺 ' + v[0], v[1])); if (!l.vids.length) { const w = WATCH[r.o] || WATCH[(ORGS[r.o] || [])[3]]; link('📺 ' + ui('live'), w ? w[0] : 'https://www.youtube.com/@NASASpaceflight'); } l.infos.forEach(u => link('🔗 ' + new URL(u).hostname.replace('www.', ''), u)); A.append(lk);
    if (!l.exact) A.append(mk('p', '', ui('light'))); A.append(mk('p', '', ui('note'))); const q = mk('p', '', ui('src') + ':'); SOURCES.forEach((x, i) => { const a = mk('a', '', Array.isArray(x[0]) ? pick(x[0]) : x[0]); a.href = x[1]; a.target = '_blank'; a.rel = 'noopener'; q.append(i ? ' · ' : ' ', a); }); q.append('。' + ui('tex')); A.append(q); capT = -1; realK = ''; buttons();
  }
  function buttons() {
    $('play').textContent = st.playing ? '⏸' : '▶'; $('snd').textContent = st.sound ? '🔊' : '🔇'; $('snd').title = ui('sound'); $('snd').setAttribute('aria-label', ui('sound')); $('snd').setAttribute('aria-pressed', st.sound); $('vSub').hidden = st.view === 'god'; $('vGod').hidden = st.view !== 'god'; document.querySelector('[data-v=booster]').hidden = solo; if (F.air) document.querySelector('[data-m=pad]').hidden = document.querySelector('[data-m=fans]').hidden = true;
    document.querySelectorAll('#vGod button').forEach(b => b.classList.toggle('on', b.dataset.m === st.gm)); document.querySelectorAll('#vMain button').forEach(b => { b.classList.toggle('on', b.dataset.v === st.view); b.setAttribute('aria-pressed', b.dataset.v === st.view); }); document.querySelectorAll('#vSub button').forEach(b => b.classList.toggle('on', b.dataset.m === st.mode));
  }
  const resetCam = () => { st.yaw = st.pitch = 0; st.zoom = 1; }, cut = () => { const f = $('fade'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); };
  function setView(v, m) { if (v === 'booster' && solo) return; if (v !== st.view || (m && m !== st.mode)) { cut(); resetCam(); } st.view = v; if (m) st.mode = m; buttons(); } const setGod = m => { if (st.view !== 'god' || st.gm !== m) { cut(); resetCam(); } st.view = 'god'; st.gm = m; buttons(); };
  const toggle = () => { if (!st.playing && st.t >= tEnd) seek(T.start); st.playing = !st.playing; buttons(); }, step = k => { const a = EV.filter(e => k > 0 ? e.t - 3 > st.t + 0.5 : e.t < st.t - 5), e = k > 0 ? a[0] : a[a.length - 1]; if (e) jump(e); };
  document.querySelectorAll('#vMain button').forEach(b => b.onclick = () => setView(b.dataset.v)); document.querySelectorAll('#vSub button').forEach(b => b.onclick = () => setView(st.view, b.dataset.m)); document.querySelectorAll('#vGod button').forEach(b => b.onclick = () => setGod(b.dataset.m));
  $('pip').onclick = () => { if (pipNow === 'fans') setGod('fans'); else if (pipNow) setView('booster', pipNow); }; document.querySelectorAll('.langs button').forEach(b => b.onclick = () => { LNG.set(b.dataset.l); build(); });
  $('play').onclick = toggle; $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); $('rate').onchange = e => { st.rate = +e.target.value; e.target.blur(); }; $('rst').onclick = resetCam; $('snd').onclick = () => { st.sound = !st.sound; buttons(); };
  $('fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  const panelT = (a, b) => { $(a).hidden = !$(a).hidden; $(b).hidden = true; $('bEv').classList.toggle('on', !$('list').hidden); $('bAbout').classList.toggle('on', !$('about').hidden); }; $('bEv').onclick = () => panelT('list', 'about'); $('bAbout').onclick = () => panelT('about', 'list'); if (missing) panelT('about', 'list');
  addEventListener('keydown', e => { if (/^(SELECT|INPUT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; const k = e.key; if (k === ' ') { e.preventDefault(); if (e.target.tagName === 'BUTTON') e.target.blur(); toggle(); } else if (k === 'ArrowRight') step(1); else if (k === 'ArrowLeft') step(-1); else if (k === '1') setView('ship'); else if (k === '2') setView('booster'); else if (k === '3') setView('god'); });
  { const c = $('gl'), P = new Map(); let pd = 0; c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { st.yaw += dx * 0.005; st.pitch = clamp(st.pitch + dy * 0.004, -1.6, 1.6); } else { const a = [...P.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pd) st.zoom = clamp(st.zoom * pd / d, 0.15, 8); pd = d; } });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { P.delete(e.pointerId); pd = 0; }); c.addEventListener('wheel', e => { e.preventDefault(); st.zoom = clamp(st.zoom * Math.exp(clamp(e.deltaY, -120, 120) * 0.0015), 0.15, 8); }, { passive: false }); }

  // ==================== 声音(合成的轰鸣,需用户先点一下页面) ====================
  let au = null; const startAudio = () => { if (au) { au.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = new C(), b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = q * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = q + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 0.9 : 0); } const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 300; a.gain.value = 0; s.connect(f).connect(a).connect(c.destination); s.start(); au = { ctx: c, f, a }; };
  addEventListener('pointerdown', startAudio); addEventListener('keydown', startAudio);
  function audio(S, B) { if (!au) return; const slow = st.cur < 12 ? 1 : 0.25, big = clamp(LEN / 90, 0.35, 1), one = (on, o) => on ? big * (0.25 + 0.75 * Math.exp(-o.alt / 25)) / (1 + Math.max(0.1, V.len(V.add(o.pos, camNow.pos, -1))) * 0.35) : 0, v = Math.max(one(F.engB(st.t), B), one(F.engS(st.t), S) * 0.6) * 0.9, k = st.sound && st.playing && !document.hidden ? v * slow : 0; au.a.gain.setTargetAtTime(k, au.ctx.currentTime, 0.12); au.f.frequency.setTargetAtTime(160 + v * 900, au.ctx.currentTime, 0.2); }

  // ==================== 主循环 ====================
  // 画中画:起飞时看观众;分离时看一级上的相机;着陆时跟拍一级(点一下可放大)
  const PIP = [F.air ? null : [-12, Math.min(34, tb), 'fans'], solo ? null : [T.sep - 3, T.sep + 15, 'board'], T.land ? [T.lb0 - 2, T.land + 8, 'chase'] : null].filter(Boolean); let pipNow = null;
  const PN = { fans: ['现场观众', '会場の観客', 'Spectators'], board: ['一级箭上相机', '第1段の機載カメラ', 'First-stage camera'], chase: ['一级着陆', '第1段の着陸', 'First-stage landing'] };
  function pip(S, B, rt) {
    const q = PIP.find(p => st.t >= p[0] && st.t < p[1]), on = q && !(q[2] === 'fans' ? st.view === 'god' && st.gm === 'fans' : st.view === 'booster') && $('list').hidden && $('about').hidden && quality > 0.5 && H > 480, e = $('pip'); pipNow = on ? q[2] : null; e.hidden = !on; if (!on) return;
    const w = Math.round(Math.min(340, W * 0.4)), h = Math.round(w * 0.6), x = W - w - 14, y = W < 760 ? 164 : W < 1240 ? 104 : 64, s = e.style; s.left = x + 'px'; s.top = y + 'px'; s.width = w + 'px'; s.height = h + 'px'; txt(e.firstElementChild, pick(PN[q[2]])); VIEW3D.render(q[2] === 'fans' ? crowdCam(S, 1) : q[2] === 'board' ? onboard(B, false, 1) : chase(B, false, 1), { t: st.t, S, B, real: rt }, { x: x + 2, y: y + 2, w: w - 4, h: h - 4 });
  }
  let last = 0, slowN = 0, frames = 0;
  function draw(rt) { const S = F.ship(st.t), B = F.booster(st.t); camNow = camera(S, B); VIEW3D.render(camNow, { t: st.t, S, B, real: rt }); overlay(S, B); pip(S, B, rt); dash(S, B); audio(S, B); }
  function loop(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now; if (st.manual) return requestAnimationFrame(loop); advance(dt); draw(now / 1000);
    if (++frames > 20 && raw < 0.5) { slowN = raw > 0.042 ? slowN + 1 : Math.max(0, slowN - 0.5); if (slowN > 30 && quality > 0.45) { quality *= 0.8; slowN = 0; resize(); } }   // 画面太卡时自动降低分辨率
    requestAnimationFrame(loop);
  }
  $('load').textContent = ui('loading'); build(); window.SIM = { st, seek, setView, setGod, draw, F, EV, l, ready: false }; if (Q.get('hold')) st.manual = true;
  STORE.refresh().then(ok => { const n = ok && STORE.get(l.id); if (n) { l.target = n.target; l.exact = n.exact; l.net = n.net; l.prec = n.prec; if (n.vids.length) l.vids = n.vids; build(); } });
  VIEW3D.init($('gl')).then(() => { resize(); addEventListener('resize', resize); $('load').hidden = true; SIM.ready = true; last = performance.now(); requestAnimationFrame(loop); }).catch(e => { console.error(e); $('load').textContent = ui('noGL'); });
})();
