/**
 * city/js/robots.js — 每个家里有哪些机器人(编号和名字)、遥控器上的模式、每个动作的姿势(住宅和公寓共用)
 * 新增 / 改编号:只改下面的 BY。没有列出的城市有 1 台还没编号的机器人(no = 0)。
 */
const Robots = (function () {
  const BY = { tokyo: [5], 'chengdu-yulin': [1, 2], 'chengdu-cuqiao': [4, 16], shanghai: [3], datong: [10], hangzhou: [37] };
  const CN = { tokyo: '东京', 'chengdu-yulin': '成都玉林', 'chengdu-cuqiao': '成都簇桥', shanghai: '上海', datong: '大同', hangzhou: '杭州' };
  const NAME = { zh: n => n ? `知行${n}号` : '机器人', ja: n => n ? `知行${n}号` : 'ロボット', en: n => n ? `Zhixing No. ${n}` : 'the robot', nl: n => n ? `Zhixing nummer ${n}` : 'de robot', fr: n => n ? `Zhixing numéro ${n}` : 'le robot' };
  /* ---- 遥控器上的 9 种模式 ---- */
  const TASKS = {
    cook: { icon: '🍳', zh: '做饭', ja: '料理', nl: 'koken', en: 'cooking', fr: 'la cuisine' },
    dish: { icon: '🍽', zh: '洗碗', ja: '皿洗い', nl: 'afwassen', en: 'washing dishes', fr: 'la vaisselle' },
    laundry: { icon: '👕', zh: '洗衣', ja: '洗濯', nl: 'de was', en: 'the laundry', fr: 'la lessive' },
    sweep: { icon: '🧹', zh: '扫地', ja: '掃除', nl: 'schoonmaken', en: 'cleaning the floor', fr: 'le ménage' },
    tidy: { icon: '🧺', zh: '收拾', ja: '片付け', nl: 'opruimen', en: 'tidying up', fr: 'le rangement' },
    piano: { icon: '🎹', zh: '弹琴', ja: 'ピアノ', nl: 'piano spelen', en: 'playing the piano', fr: 'le piano' },
    read: { icon: '📖', zh: '读书', ja: '読書', nl: 'voorlezen', en: 'reading aloud', fr: 'la lecture' },
    free: { icon: '🎈', zh: '自由活动', ja: '自由時間', nl: 'vrije tijd', en: 'free time', fr: 'temps libre' },
    manual: { icon: '🎮', zh: '受控', ja: '手動操作', nl: 'handbediening', en: 'manual control', fr: 'le contrôle manuel' }
  };

  /* ---- 姿势:R 要有 pose、ph(步伐相位)、sitY、keyHit;t = 秒。返回各关节的目标角度 ---- */
  function pose(R, t) {
    const pose = R.pose;
    const tg = { hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, shL: 0.05, shR: 0.05, shLz: 0.08, shRz: -0.08, shLy: 0, shRy: 0, elL: -0.15, elR: -0.15, torso: 0, head: 0, headY: 0, hipsY: 0.76 };
    if (pose === 'walk') { const a = Math.sin(R.ph); tg.hipL = -a * 0.45; tg.hipR = a * 0.45; tg.kneeL = Math.max(0, a) * 0.7; tg.kneeR = Math.max(0, -a) * 0.7; tg.shL = a * 0.35; tg.shR = -a * 0.35; tg.elL = tg.elR = -0.35; tg.hipsY = 0.76 + Math.abs(Math.cos(R.ph)) * 0.02; }
    else if (pose === 'off') { tg.head = 0.55; tg.torso = 0.12; tg.kneeL = tg.kneeR = 0.25; tg.hipL = tg.hipR = -0.12; tg.hipsY = 0.73; tg.elL = tg.elR = 0; }
    else if (pose === 'charge') { tg.head = 0.25; tg.shL = tg.shR = 0.05; }
    else if (pose === 'reach') { tg.shL = tg.shR = -1.25; tg.elL = tg.elR = -0.25; tg.torso = 0.08; }
    else if (pose === 'reachLow') { tg.shL = tg.shR = -0.9; tg.elL = tg.elR = -0.2; tg.torso = 0.45; tg.kneeL = tg.kneeR = 0.5; tg.hipL = tg.hipR = -0.55; tg.hipsY = 0.68; tg.head = 0.3; }
    else if (pose === 'wash') { const w = Math.sin(t * 9) * 0.15; tg.shL = -0.95 + w; tg.shR = -0.95 - w; tg.elL = tg.elR = -0.7; tg.torso = 0.15; tg.head = 0.35; }
    else if (pose === 'stir') { tg.shR = -1.0 + Math.sin(t * 5) * 0.15; tg.shRy = Math.cos(t * 5) * 0.2; tg.elR = -0.8; tg.shL = -0.5; tg.elL = -0.9; tg.head = 0.35; tg.torso = 0.08; }
    else if (pose === 'mop') { const w = Math.sin(t * 4); tg.shL = tg.shR = -0.75; tg.elL = tg.elR = -0.5; tg.shRy = w * 0.4; tg.shLy = w * 0.4; tg.torso = 0.15; tg.head = 0.3; }
    else if (pose === 'hang') { tg.shL = tg.shR = -2.6; tg.elL = tg.elR = -0.2; tg.head = -0.3; }
    else if (pose === 'wave') { tg.shR = -2.7; tg.shRz = -0.3 + Math.sin(t * 8) * 0.35; tg.elR = -0.3; tg.head = -0.1; }
    else if (pose === 'look') { tg.headY = Math.sin(t * 0.8) * 0.7; tg.head = -0.1; }
    else if (pose === 'sit' || pose === 'piano' || pose === 'sitRead') {
      tg.hipL = tg.hipR = -1.5; tg.kneeL = tg.kneeR = 1.5; tg.hipsY = (R.sitY || 0.45) + 0.05;
      if (pose === 'piano') { tg.shL = tg.shR = -1.05; tg.elL = tg.elR = -0.75; tg.head = 0.3; tg.torso = 0.05;
        // 跟随按下的键移动双手
        const now = performance.now(); R.keyHit = R.keyHit.filter(k => now - k.t < k.d * 1000 + 150);
        const lastR = [...R.keyHit].reverse().find(k => !k.left), lastL = [...R.keyHit].reverse().find(k => k.left);
        // 高音在机器人的右手边。住宅(three.js)里右边是 -x,公寓(gl3d)里右边是 +x(R.flip)
        const hi = R.flip ? 'shR' : 'shL', lo = R.flip ? 'shL' : 'shR', sg = R.flip ? 1 : -1, yaw = m => sg * ((m - 60) / 26) * 0.55;
        tg[hi + 'y'] = lastR ? yaw(lastR.m) : sg * 0.15; if (lastR) tg[hi] = -1.1 + (now - lastR.t < 120 ? 0.12 : 0);
        tg[lo + 'y'] = lastL ? yaw(lastL.m) : -sg * 0.2; if (lastL) tg[lo] = -1.1 + (now - lastL.t < 120 ? 0.12 : 0);
      }
      if (pose === 'sitRead') { tg.shL = tg.shR = -0.9; tg.elL = tg.elR = -1.1; tg.shLy = 0.3; tg.shRy = -0.3; tg.head = 0.45; }
    } else { tg.head = Math.sin(t * 0.7) * 0.05; tg.hipsY = 0.76 + Math.sin(t * 2) * 0.003; }
    return tg;
  }

  return { TASKS, pose, nos: city => BY[city] || [0], name: (n, lang) => (NAME[lang] || NAME.zh)(n), where: n => { const c = Object.keys(BY).find(k => BY[k].includes(n)); return c ? { id: c, n: CN[c] } : null; } };
})();
