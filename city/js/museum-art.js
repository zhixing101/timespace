/**
 * city/js/museum-art.js — 博物馆展品:程序画的名画示意图 + 程序建模的雕塑 / 文物
 * 依赖:lib/three.min.js
 * 提供(全局 MuseumArt):
 *   MuseumArt.paint(id, w, h) → THREE.CanvasTexture(名画示意,不是原作照片)
 *   MuseumArt.obj(id) → THREE.Group(底部在 y=0,单位米,按真实尺寸)
 * 新增展品:在 PAINT 或 OBJ 里加一个函数,再在 museum.js 的 MUSEUMS 里登记。
 */
const MuseumArt = (function () {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const MC = {};
  const mat = (c, o) => { o = o || {}; const k = c + JSON.stringify(o); return MC[k] || (MC[k] = new T.MeshPhongMaterial({ color: c, shininess: o.sh ?? 30, specular: o.sp ?? 0x222222, transparent: !!o.op, opacity: o.op ?? 1, side: o.ds ? T.DoubleSide : T.FrontSide, map: o.map || null, flatShading: !!o.flat })); };
  const mesh = (g, c, o) => new T.Mesh(g, c && c.isMaterial ? c : mat(c, o));
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const grp = (...a) => { const g = new T.Group(); a.forEach(m => g.add(m)); return g; };
  const lathe = (pts, c, o, seg) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 32), c, o);
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
  /** 油画质感:细小笔触噪点 + 暗角 */
  function oil(g, W, H, dark) {
    for (let i = 0; i < W * H / 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.05})`; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 3, 1 + rnd() * 2); }
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(20,10,0,${dark ?? 0.45})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  const ell = (g, x, y, rx, ry, c, r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, r || 0, 0, Math.PI * 2); g.fill(); };
  const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  /** 简单的人像:头、身体(给颜色) */
  function figure(g, x, y, s, body, skin, hat) {
    poly(g, body, [[x - 22 * s, y], [x + 22 * s, y], [x + 16 * s, y - 70 * s], [x - 16 * s, y - 70 * s]]);
    ell(g, x, y - 82 * s, 11 * s, 13 * s, skin || '#e0b48a');
    if (hat) { ell(g, x, y - 94 * s, 20 * s, 5 * s, hat); poly(g, hat, [[x - 11 * s, y - 94 * s], [x + 11 * s, y - 94 * s], [x + 9 * s, y - 108 * s], [x - 9 * s, y - 108 * s]]); }
  }

  /* ================= 名画 ================= */
  const PAINT = {
    milkmaid(g, W, H) {   // 维米尔《倒牛奶的女仆》:左边窗户的光、黄上衣蓝围裙、桌上的面包
      g.fillStyle = '#c9bfa4'; g.fillRect(0, 0, W, H);
      const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(255,250,225,0.55)'); lg.addColorStop(1, 'rgba(60,50,30,0.35)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
      poly(g, '#d8d6c8', [[W * 0.05, H * 0.08], [W * 0.27, H * 0.06], [W * 0.27, H * 0.4], [W * 0.05, H * 0.42]]); g.strokeStyle = '#6b6450'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(W * 0.05, H * (0.08 + i * 0.085)); g.lineTo(W * 0.27, H * (0.06 + i * 0.085)); g.stroke(); }
      ell(g, W * 0.82, H * 0.2, 16, 20, '#6a5a40'); g.fillStyle = '#7a6a4a'; g.fillRect(W * 0.08, H * 0.42, 18, 26);   // 墙上的篮子、钉子
      poly(g, '#2a4f9e', [[W * 0.42, H * 0.92], [W * 0.72, H * 0.92], [W * 0.68, H * 0.52], [W * 0.46, H * 0.52]]);   // 蓝裙
      poly(g, '#d9b13a', [[W * 0.43, H * 0.56], [W * 0.68, H * 0.56], [W * 0.64, H * 0.32], [W * 0.48, H * 0.32]]);   // 黄上衣
      ell(g, W * 0.48, H * 0.45, 14, 36, '#e8d6b8', 0.5); ell(g, W * 0.64, H * 0.45, 13, 30, '#3c6fb5', -0.3);       // 手臂
      ell(g, W * 0.56, H * 0.24, 22, 26, '#e7c39b'); poly(g, '#f2efe6', [[W * 0.52, H * 0.18], [W * 0.62, H * 0.17], [W * 0.63, H * 0.25], [W * 0.5, H * 0.25]]);   // 头 + 白头巾
      poly(g, '#3f5a6e', [[0, H * 0.62], [W * 0.5, H * 0.6], [W * 0.5, H], [0, H]]);   // 桌子(蓝绿桌布)
      ell(g, W * 0.18, H * 0.62, 40, 18, '#b07a3a'); ell(g, W * 0.3, H * 0.66, 24, 12, '#c48a42'); for (let i = 0; i < 12; i++) ell(g, W * (0.12 + rnd() * 0.2), H * (0.6 + rnd() * 0.06), 3, 2, '#f5e6c0');   // 面包
      ell(g, W * 0.43, H * 0.6, 22, 16, '#8a5a32'); g.strokeStyle = '#fffbe8'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.47, H * 0.55); g.lineTo(W * 0.44, H * 0.6); g.stroke();   // 陶碗和牛奶
      oil(g, W, H, 0.5);
    },
    littlestreet(g, W, H) {   // 维米尔《小街》
      g.fillStyle = '#d8d4c6'; g.fillRect(0, 0, W, H * 0.35);
      poly(g, '#8a4a32', [[0, H * 0.95], [W * 0.62, H * 0.95], [W * 0.62, H * 0.2], [W * 0.31, H * 0.05], [0, H * 0.2]]);
      g.strokeStyle = 'rgba(60,30,20,0.4)'; for (let y = H * 0.2; y < H * 0.95; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W * 0.62, y); g.stroke(); }
      for (const [x, y] of [[0.06, 0.3], [0.38, 0.3], [0.06, 0.55], [0.38, 0.55]]) { g.fillStyle = '#2b2b28'; g.fillRect(W * x, H * y, W * 0.16, H * 0.17); g.fillStyle = '#e6e2d2'; g.fillRect(W * x + 3, H * y + 3, W * 0.16 - 6, 6); }
      g.fillStyle = '#3a2a20'; g.fillRect(W * 0.25, H * 0.7, W * 0.1, H * 0.25); figure(g, W * 0.3, H * 0.94, 0.45, '#2b3a6a');
      poly(g, '#9a6a4a', [[W * 0.62, H * 0.95], [W, H * 0.95], [W, H * 0.3], [W * 0.62, H * 0.38]]); g.fillStyle = '#6c7a56'; g.fillRect(W * 0.62, H * 0.75, W * 0.38, H * 0.2);
      g.fillStyle = '#8a8a80'; g.fillRect(0, H * 0.95, W, H * 0.05); oil(g, W, H, 0.35);
    },
    drinker(g, W, H) {   // 哈尔斯《快乐的酒徒》
      g.fillStyle = '#a89a78'; g.fillRect(0, 0, W, H);
      poly(g, '#1c1c1c', [[W * 0.15, H], [W * 0.85, H], [W * 0.72, H * 0.42], [W * 0.3, H * 0.42]]); poly(g, '#efe9dc', [[W * 0.38, H * 0.48], [W * 0.62, H * 0.48], [W * 0.58, H * 0.4], [W * 0.42, H * 0.4]]);
      ell(g, W * 0.5, H * 0.3, 52, 62, '#d79c76'); ell(g, W * 0.5, H * 0.12, 90, 22, '#151515'); poly(g, '#151515', [[W * 0.36, H * 0.12], [W * 0.64, H * 0.12], [W * 0.6, H * 0.02], [W * 0.4, H * 0.02]]);
      ell(g, W * 0.43, H * 0.29, 5, 4, '#222'); ell(g, W * 0.57, H * 0.29, 5, 4, '#222'); g.strokeStyle = '#7a3a2a'; g.lineWidth = 3; g.beginPath(); g.arc(W * 0.5, H * 0.35, 18, 0.2, Math.PI - 0.2); g.stroke();
      ell(g, W * 0.78, H * 0.5, 30, 38, '#d8a8a0', 0.3); poly(g, 'rgba(230,230,200,0.6)', [[W * 0.18, H * 0.6], [W * 0.28, H * 0.6], [W * 0.27, H * 0.38], [W * 0.19, H * 0.38]]);
      oil(g, W, H, 0.4);
    },
    nightwatch(g, W, H) {   // 伦勃朗《夜巡》:暗背景,中间黑衣队长和黄衣副官,左边发光的小女孩
      g.fillStyle = '#2a2218'; g.fillRect(0, 0, W, H); const r = g.createRadialGradient(W * 0.45, H * 0.65, 30, W * 0.45, H * 0.6, W * 0.6); r.addColorStop(0, 'rgba(200,150,70,0.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
      g.fillStyle = '#3a2e20'; g.fillRect(W * 0.55, 0, W * 0.3, H * 0.5); g.fillStyle = '#4a3a28'; g.fillRect(W * 0.6, H * 0.1, W * 0.2, H * 0.35);
      for (let i = 0; i < 14; i++) { const x = W * (0.05 + i * 0.066), y = H * (0.68 + (i % 3) * 0.04); figure(g, x, y, 0.9 + (i % 2) * 0.2, ['#1e1a14', '#3a2a1a', '#4a3a24'][i % 3], '#b89068', '#14110c'); }
      for (let i = 0; i < 7; i++) { g.strokeStyle = '#5a4a30'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * (0.15 + i * 0.1), H * 0.65); g.lineTo(W * (0.1 + i * 0.11), H * 0.12); g.stroke(); }
      figure(g, W * 0.43, H * 0.98, 1.9, '#111', '#d0a070', '#0c0c0c'); poly(g, '#c62828', [[W * 0.39, H * 0.66], [W * 0.47, H * 0.66], [W * 0.45, H * 0.7], [W * 0.41, H * 0.7]]);
      figure(g, W * 0.54, H * 0.98, 1.8, '#d8b860', '#d8a878', '#e8d8a0');
      figure(g, W * 0.3, H * 0.88, 0.9, '#f0d890', '#f0d0a0'); ell(g, W * 0.3, H * 0.75, 30, 50, 'rgba(255,230,150,0.25)');
      oil(g, W, H, 0.6);
    },
    bride(g, W, H) {   // 伦勃朗《犹太新娘》
      g.fillStyle = '#3a2c1c'; g.fillRect(0, 0, W, H);
      poly(g, '#b8862a', [[W * 0.2, H], [W * 0.55, H], [W * 0.5, H * 0.35], [W * 0.28, H * 0.35]]); ell(g, W * 0.39, H * 0.25, 34, 42, '#d8a878'); ell(g, W * 0.4, H * 0.15, 40, 18, '#2a1a10');
      poly(g, '#b8322a', [[W * 0.5, H], [W * 0.9, H], [W * 0.82, H * 0.45], [W * 0.58, H * 0.45]]); ell(g, W * 0.68, H * 0.32, 32, 40, '#e0b890'); ell(g, W * 0.68, H * 0.22, 36, 16, '#3a2012');
      ell(g, W * 0.58, H * 0.6, 22, 14, '#e8c8a0'); ell(g, W * 0.48, H * 0.55, 18, 26, '#d8b080', 0.4); oil(g, W, H, 0.55);
    },
    monalisa(g, W, H) {   // 达·芬奇《蒙娜丽莎》:烟雾状远景、交叠的双手、深色衣服
      const sky = g.createLinearGradient(0, 0, 0, H * 0.6); sky.addColorStop(0, '#8aa08a'); sky.addColorStop(1, '#c2b88a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = '#7a8a6a'; g.beginPath(); g.moveTo(0, H * 0.45); for (let x = 0; x <= W; x += 10) g.lineTo(x, H * (0.38 + Math.sin(x / 40) * 0.04)); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.strokeStyle = '#b8a070'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.1, H * 0.6); g.bezierCurveTo(W * 0.2, H * 0.5, W * 0.05, H * 0.45, W * 0.18, H * 0.38); g.stroke(); g.beginPath(); g.moveTo(W * 0.85, H * 0.52); g.bezierCurveTo(W * 0.95, H * 0.46, W * 0.8, H * 0.42, W * 0.9, H * 0.36); g.stroke();
      poly(g, '#2e2a1c', [[W * 0.12, H], [W * 0.88, H], [W * 0.78, H * 0.48], [W * 0.62, H * 0.36], [W * 0.38, H * 0.36], [W * 0.22, H * 0.48]]);
      poly(g, '#c89a64', [[W * 0.4, H * 0.5], [W * 0.6, H * 0.5], [W * 0.56, H * 0.38], [W * 0.44, H * 0.38]]);   // 胸口
      poly(g, '#1e1a12', [[W * 0.3, H * 0.4], [W * 0.38, H * 0.12], [W * 0.5, H * 0.06], [W * 0.62, H * 0.12], [W * 0.7, H * 0.4], [W * 0.62, H * 0.42], [W * 0.38, H * 0.42]]);   // 头发 + 面纱
      ell(g, W * 0.5, H * 0.24, W * 0.12, H * 0.14, '#d4a26a');   // 脸
      ell(g, W * 0.45, H * 0.22, 6, 3, '#4a3020'); ell(g, W * 0.55, H * 0.22, 6, 3, '#4a3020');
      g.strokeStyle = '#8a5a3a'; g.lineWidth = 2; g.beginPath(); g.arc(W * 0.5, H * 0.27, 9, 0.35, Math.PI - 0.35); g.stroke();   // 神秘的微笑
      ell(g, W * 0.46, H * 0.78, 34, 16, '#d8a870', 0.1); ell(g, W * 0.56, H * 0.8, 36, 16, '#d0a068', -0.15);   // 双手
      oil(g, W, H, 0.55); g.fillStyle = 'rgba(120,110,60,0.15)'; g.fillRect(0, 0, W, H);
    },
    cana(g, W, H) {   // 委罗内塞《迦拿的婚礼》:宽大的宴会场景,背景是柱廊
      const sky = g.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, '#7aa0c8'); sky.addColorStop(1, '#e8e0c8'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = '#e0d4b8'; for (let i = 0; i < 9; i++) g.fillRect(W * (0.04 + i * 0.12), H * 0.12, W * 0.03, H * 0.42); g.fillRect(0, H * 0.1, W, H * 0.04); g.fillRect(0, H * 0.5, W, H * 0.05);
      g.fillStyle = '#efe8d6'; g.fillRect(W * 0.08, H * 0.66, W * 0.84, H * 0.06);
      const cols = ['#b02a2a', '#2a5ab0', '#d8b040', '#2a8a4a', '#e8e0d0', '#8a3aa0'];
      for (let i = 0; i < 26; i++) figure(g, W * (0.05 + i * 0.035), H * (0.68 + (i % 2) * 0.03), 0.6, cols[i % 6], '#e0b48a');
      for (let i = 0; i < 12; i++) figure(g, W * (0.06 + i * 0.08), H * 0.98, 0.95, cols[(i + 2) % 6], '#e0b48a');
      oil(g, W, H, 0.3);
    },
    liberty(g, W, H) {   // 德拉克洛瓦《自由引导人民》:三色旗、硝烟、街垒
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#8a8068'); sky.addColorStop(0.6, '#c8b088'); sky.addColorStop(1, '#5a4a38'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 20; i++) ell(g, rnd() * W, H * (0.2 + rnd() * 0.4), 60, 30, 'rgba(230,220,190,0.25)');
      g.fillStyle = '#c8a870'; g.fillRect(W * 0.82, H * 0.3, W * 0.03, H * 0.15);   // 远处圣母院的塔
      poly(g, '#3a3028', [[0, H], [W, H], [W, H * 0.82], [W * 0.6, H * 0.78], [W * 0.3, H * 0.84], [0, H * 0.8]]);
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.52, H * 0.6); g.lineTo(W * 0.48, H * 0.05); g.stroke();
      poly(g, '#1f3f9a', [[W * 0.48, H * 0.05], [W * 0.56, H * 0.08], [W * 0.56, H * 0.24], [W * 0.49, H * 0.2]]); poly(g, '#f2efe6', [[W * 0.56, H * 0.08], [W * 0.64, H * 0.1], [W * 0.64, H * 0.26], [W * 0.56, H * 0.24]]); poly(g, '#c62828', [[W * 0.64, H * 0.1], [W * 0.72, H * 0.12], [W * 0.72, H * 0.28], [W * 0.64, H * 0.26]]);
      figure(g, W * 0.5, H * 0.82, 1.9, '#e8dcb0', '#e0b48a'); ell(g, W * 0.5, H * 0.43, 24, 10, '#c62828');
      figure(g, W * 0.32, H * 0.84, 1.5, '#1c1c1c', '#d8a878', '#111'); figure(g, W * 0.66, H * 0.86, 1.2, '#3a4a6a', '#e0b48a');
      oil(g, W, H, 0.45);
    },
    raft(g, W, H) {   // 籍里柯《梅杜萨之筏》
      g.fillStyle = '#3a3428'; g.fillRect(0, 0, W, H); const s = g.createLinearGradient(0, 0, W, 0); s.addColorStop(0, '#2a2620'); s.addColorStop(1, '#c8a060'); g.fillStyle = s; g.fillRect(0, 0, W, H * 0.6);
      poly(g, '#2a3a38', [[0, H * 0.6], [W, H * 0.55], [W, H], [0, H]]); poly(g, '#4a3a24', [[W * 0.1, H * 0.85], [W * 0.85, H * 0.78], [W * 0.8, H * 0.9], [W * 0.15, H * 0.95]]);
      g.strokeStyle = '#3a2a18'; g.lineWidth = 6; g.beginPath(); g.moveTo(W * 0.35, H * 0.85); g.lineTo(W * 0.3, H * 0.2); g.stroke(); poly(g, '#8a7a5a', [[W * 0.3, H * 0.22], [W * 0.45, H * 0.3], [W * 0.33, H * 0.6]]);
      for (let i = 0; i < 12; i++) ell(g, W * (0.2 + i * 0.05), H * (0.8 - (i > 7 ? (i - 7) * 0.08 : 0)), 22, 12, '#c8a080', i * 0.3);
      ell(g, W * 0.75, H * 0.5, 12, 18, '#d0a878'); poly(g, '#c62828', [[W * 0.76, H * 0.42], [W * 0.84, H * 0.38], [W * 0.8, H * 0.45]]); oil(g, W, H, 0.6);
    },
    greatwave(g, W, H) {   // 北斋《神奈川冲浪里》(大英博物馆藏印本)
      g.fillStyle = '#efe3c6'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#2b4a7a'; g.beginPath(); g.moveTo(W * 0.62, H * 0.72); g.lineTo(W * 0.7, H * 0.6); g.lineTo(W * 0.78, H * 0.72); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(W * 0.675, H * 0.64); g.lineTo(W * 0.7, H * 0.6); g.lineTo(W * 0.725, H * 0.64); g.fill();
      g.fillStyle = '#1f3c6e'; g.beginPath(); g.moveTo(0, H); g.bezierCurveTo(W * 0.05, H * 0.6, W * 0.25, H * 0.05, W * 0.45, H * 0.2); g.bezierCurveTo(W * 0.55, H * 0.3, W * 0.45, H * 0.4, W * 0.38, H * 0.38); g.bezierCurveTo(W * 0.32, H * 0.5, W * 0.4, H * 0.8, W * 0.6, H); g.fill();
      g.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const a = i / 17; ell(g, W * (0.22 + a * 0.24), H * (0.12 + Math.sin(a * 3) * 0.08), 7, 7, '#fff'); }
      g.fillStyle = '#e8dcc0'; for (const [x, y, r] of [[0.45, 0.78, 0.3], [0.68, 0.82, 0.35]]) { g.save(); g.translate(W * x, H * y); g.rotate(r); g.fillRect(-60, -7, 120, 14); g.restore(); }
      g.fillStyle = '#c62828'; g.fillRect(W * 0.05, H * 0.06, 16, 50);
    },
    admonitions(g, W, H) {   // 顾恺之《女史箴图》(唐代摹本,绢本长卷)
      g.fillStyle = '#c9b48a'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(90,60,20,0.15)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * W, 0, 1, H);
      for (let i = 0; i < 6; i++) { const x = W * (0.08 + i * 0.16); figure(g, x, H * 0.88, 0.9, ['#8a2a2a', '#3a3a5a', '#6a4a2a'][i % 3], '#e8d0b0'); g.strokeStyle = '#8a2a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 15, H * 0.5); g.bezierCurveTo(x + 40, H * 0.6, x + 20, H * 0.8, x + 45, H * 0.88); g.stroke();
        g.fillStyle = '#2a1a10'; g.font = '14px serif'; for (let k = 0; k < 6; k++) g.fillText('箴史女'[k % 3], x + 50, H * 0.2 + k * 16); }
      g.fillStyle = '#b71c1c'; g.fillRect(W * 0.9, H * 0.1, 14, 14); g.fillRect(W * 0.3, H * 0.08, 12, 12);
    },
    ukiyoe(g, W, H) {   // 喜多川歌麿风格美人画(示意)
      g.fillStyle = '#e8d8b8'; g.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) ell(g, rnd() * W, rnd() * H * 0.3, 2, 2, '#d8b070');
      poly(g, '#3a5a8a', [[W * 0.25, H], [W * 0.75, H], [W * 0.62, H * 0.4], [W * 0.38, H * 0.4]]); for (let i = 0; i < 8; i++) ell(g, W * (0.32 + rnd() * 0.36), H * (0.5 + rnd() * 0.45), 8, 8, '#e8c040');
      ell(g, W * 0.5, H * 0.3, 30, 38, '#f6efe4'); ell(g, W * 0.5, H * 0.17, 46, 26, '#151515'); g.fillStyle = '#c62828'; g.fillRect(W * 0.48, H * 0.34, 8, 4);
      g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W * 0.44, H * 0.28); g.lineTo(W * 0.48, H * 0.285); g.moveTo(W * 0.52, H * 0.285); g.lineTo(W * 0.56, H * 0.28); g.stroke();
    }
  };
  function paint(id, w, h) {
    const px = Math.min(1024, Math.round(Math.max(w, h) * 220)), W = w >= h ? px : Math.round(px * w / h), H = w >= h ? Math.round(px * h / w) : px;
    return tex(Math.max(64, W), Math.max(64, H), (g, W, H) => PAINT[id](g, W, H));
  }

  /* ================= 3D 展品 ================= */
  const OBJ = {
    rosetta() {   // 罗塞塔石碑:黑色花岗闪长岩,上部断裂,三种文字
      const t = tex(256, 340, (g, W, H) => { g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(220,220,220,0.55)'; g.font = '9px serif';
        for (let r = 0; r < 34; r++) { const y = 10 + r * 9.5; let s = ''; for (let i = 0; i < 46; i++) s += r < 12 ? '𓀀𓁐𓃭𓆣𓂀𓇋𓈖𓊪'[i % 8] || '·' : r < 22 ? 'ⲁⲃⲅⲇⲉⲍⲏⲑ'[i % 8] : 'ΑΒΓΔΕΖΗΘΙΚΛΜ'[(i + r) % 12]; g.fillText(r < 12 ? '∩∪⊂◯△☥𓂀'.repeat(7) : s, 6, y); }
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 112, W, 2); g.fillRect(0, 210, W, 2); });
      const shape = new T.Shape(); shape.moveTo(-0.36, 0); shape.lineTo(0.36, 0); shape.lineTo(0.36, 0.85); shape.lineTo(0.2, 1.05); shape.lineTo(0.05, 1.0); shape.lineTo(-0.15, 1.14); shape.lineTo(-0.36, 0.92); shape.lineTo(-0.36, 0);
      const geo = new T.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 }); geo.translate(0, 0, -0.14);
      const m = mesh(geo, [mat(0x2c2c2e, { sh: 60 }), mat(0x252527)]); const face = mesh(new T.PlaneGeometry(0.7, 0.95), mat(0xffffff, { map: t, sh: 50 })); face.position.set(0, 0.5, 0.152);
      return grp(m, face);
    },
    ramesses() {   // 年轻的门农(拉美西斯二世半身像):双色花岗岩,头巾,胡须
      const g = new T.Group(), red = 0x9a5a4a, grey = 0x6a6a68;
      g.add(at(mesh(new T.BoxGeometry(1.6, 0.9, 1.0), grey, { flat: true }), 0, 0.45, 0));
      const chest = mesh(new T.CylinderGeometry(0.55, 0.85, 0.9, 8), grey, { flat: true }); chest.scale.z = 0.6; chest.position.y = 1.35; g.add(chest);
      const head = mesh(new T.SphereGeometry(0.42, 16, 12), red, { flat: true }); head.scale.set(0.85, 1.05, 0.9); head.position.y = 2.15; g.add(head);
      const nemes = mesh(new T.CylinderGeometry(0.38, 0.75, 0.9, 4, 1), red, { flat: true }); nemes.rotation.y = Math.PI / 4; nemes.scale.z = 0.6; nemes.position.set(0, 2.0, -0.1); g.add(nemes);
      g.add(at(mesh(new T.CylinderGeometry(0.06, 0.08, 0.3, 8), red), 0, 1.72, 0.3), at(mesh(new T.SphereGeometry(0.07, 8, 6), 0xbb5a3a), 0, 2.55, 0.25));
      for (const s of [-1, 1]) g.add(at(mesh(new T.SphereGeometry(0.045, 8, 6), 0x3a2a24), s * 0.13, 2.2, 0.36));
      return g;
    },
    coffin() {   // 人形彩绘木棺(金色面孔,蓝色头巾,彩色胸饰)
      const t = tex(128, 512, (g, W, H) => { g.fillStyle = '#c8902a'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f3f8a'; g.fillRect(0, 0, W, H * 0.22); g.fillStyle = '#e8c060'; g.fillRect(W * 0.3, H * 0.04, W * 0.4, H * 0.14);
        for (let i = 0; i < 6; i++) { g.fillStyle = ['#c62828', '#1f3f8a', '#2e7d32'][i % 3]; g.fillRect(0, H * (0.24 + i * 0.025), W, H * 0.02); }
        g.fillStyle = '#1a1a1a'; g.font = 'bold 18px serif'; for (let r = 0; r < 12; r++) g.fillText('𓂀 𓆣 𓋹', 10, H * 0.45 + r * 22);
        g.fillStyle = '#111'; g.fillRect(W * 0.38, H * 0.09, 8, 4); g.fillRect(W * 0.55, H * 0.09, 8, 4); });
      const body = mesh(new T.CapsuleGeometry(0.28, 1.3, 8, 16), mat(0xffffff, { map: t, sh: 60 })); body.scale.z = 0.7; body.rotation.x = -Math.PI / 2; body.position.y = 0.55;
      const stand = mesh(new T.BoxGeometry(0.7, 0.3, 2.0), 0x3a2a1a); stand.position.y = 0.15;
      return grp(stand, body);
    },
    cat() {   // 盖尔-安德森猫:青铜坐猫,金耳环
      const g = new T.Group(), b = 0x3a4a3e, o = { sh: 90, sp: 0x888866 };
      const body = mesh(new T.CapsuleGeometry(0.1, 0.22, 6, 12), b, o); body.position.y = 0.2; g.add(body);
      const head = mesh(new T.SphereGeometry(0.08, 14, 10), b, o); head.position.set(0, 0.46, 0.02); g.add(head);
      for (const s of [-1, 1]) { const e = mesh(new T.ConeGeometry(0.03, 0.07, 4), b, o); e.position.set(s * 0.045, 0.54, 0.01); g.add(e); }
      g.add(at(mesh(new T.TorusGeometry(0.012, 0.004, 6, 12), 0xd4af37, { sh: 120 }), 0, 0.43, 0.09), at(mesh(new T.TorusGeometry(0.02, 0.004, 6, 12), 0xd4af37, { sh: 120 }), 0.07, 0.45, 0.03));
      const tail = mesh(new T.TorusGeometry(0.12, 0.015, 6, 16, Math.PI), b, o); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0.03, 0); g.add(tail);
      return g;
    },
    davidvase() {   // 大维德瓶(元青花,1351 年,带象耳)
      const t = tex(512, 256, (g, W, H) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1f3f9a'; g.fillStyle = '#1f3f9a'; g.lineWidth = 4;
        for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, H * (0.1 + i * 0.16)); for (let x = 0; x <= W; x += 16) g.lineTo(x, H * (0.1 + i * 0.16) + Math.sin(x / 20 + i) * 6); g.stroke(); }
        g.globalAlpha = 0.85; for (let k = 0; k < 3; k++) { const x = W * (0.15 + k * 0.33); g.beginPath(); g.moveTo(x, H * 0.55); g.bezierCurveTo(x + 40, H * 0.35, x + 80, H * 0.7, x + 120, H * 0.5); g.lineWidth = 10; g.stroke(); ell(g, x + 125, H * 0.5, 14, 10, '#1f3f9a'); } });
      const v = lathe([[0, 0], [0.09, 0], [0.1, 0.02], [0.08, 0.06], [0.12, 0.18], [0.16, 0.32], [0.15, 0.46], [0.09, 0.56], [0.05, 0.6], [0.045, 0.66], [0.06, 0.7], [0.055, 0.72], [0, 0.72]], 0xffffff, { map: t, sh: 120, sp: 0x777777 });
      const g = grp(v); for (const s of [-1, 1]) { const h = mesh(new T.TorusGeometry(0.04, 0.012, 6, 12), 0x1f3f9a, { sh: 100 }); h.position.set(s * 0.075, 0.62, 0); h.rotation.y = Math.PI / 2; g.add(h); }
      return g;
    },
    tanghorse() {   // 唐三彩马
      const g = new T.Group(), brown = 0xb5762a, green = 0x3f7a3a, cream = 0xe8dcb0, o = { sh: 100, sp: 0x666644 };
      const body = mesh(new T.CapsuleGeometry(0.11, 0.3, 6, 12), brown, o); body.rotation.z = Math.PI / 2; body.position.y = 0.42; g.add(body);
      const neck = mesh(new T.CapsuleGeometry(0.06, 0.16, 6, 10), brown, o); neck.position.set(0.22, 0.56, 0); neck.rotation.z = -0.6; g.add(neck);
      const head = mesh(new T.CapsuleGeometry(0.045, 0.12, 6, 10), brown, o); head.position.set(0.3, 0.64, 0); head.rotation.z = -1.9; g.add(head);
      g.add(at(mesh(new T.BoxGeometry(0.2, 0.04, 0.24), green, o), 0, 0.53, 0), at(mesh(new T.BoxGeometry(0.16, 0.02, 0.26), cream, o), 0, 0.56, 0));
      for (const [x, z] of [[0.15, 0.06], [0.15, -0.06], [-0.15, 0.06], [-0.15, -0.06]]) g.add(at(mesh(new T.CylinderGeometry(0.022, 0.018, 0.32, 8), cream, o), x, 0.18, z));
      g.add(at(mesh(new T.BoxGeometry(0.5, 0.02, 0.18), 0x6a5a40), 0, 0.01, 0));
      const tail = mesh(new T.CylinderGeometry(0.02, 0.01, 0.14, 6), brown, o); tail.position.set(-0.27, 0.42, 0); tail.rotation.z = 0.6; g.add(tail);
      return g;
    },
    ding() {   // 商代青铜方鼎
      const g = new T.Group(), b = 0x4f6a52, o = { sh: 50, sp: 0x556644 };
      g.add(at(mesh(new T.BoxGeometry(0.5, 0.32, 0.4), b, o), 0, 0.42, 0));
      for (const [x, z] of [[0.2, 0.15], [-0.2, 0.15], [0.2, -0.15], [-0.2, -0.15]]) g.add(at(mesh(new T.CylinderGeometry(0.035, 0.03, 0.26, 8), b, o), x, 0.13, z));
      for (const s of [-1, 1]) { const ear = mesh(new T.TorusGeometry(0.07, 0.018, 6, 12, Math.PI), b, o); ear.position.set(s * 0.15, 0.58, 0); g.add(ear); }
      const t = tex(256, 128, (c, W, H) => { c.fillStyle = '#4f6a52'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2f4032'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(16 + i * 32, H / 2, 10, 0, Math.PI * 1.5); c.stroke(); c.strokeRect(6 + i * 32, H / 2 - 18, 22, 36); } });
      g.add(at(mesh(new T.PlaneGeometry(0.48, 0.28), mat(0xffffff, { map: t })), 0, 0.42, 0.201));
      return g;
    },
    guanyin() {   // 木雕观音坐像(示意)
      const g = new T.Group(), wood = 0x9a6a3a, gold = 0xc8a040, o = { sh: 30 };
      g.add(at(mesh(new T.CylinderGeometry(0.4, 0.45, 0.25, 16), 0x5a3a20, o), 0, 0.12, 0));
      const legs = mesh(new T.CapsuleGeometry(0.16, 0.4, 6, 12), wood, o); legs.rotation.z = Math.PI / 2; legs.scale.z = 1.4; legs.position.set(0, 0.38, 0.05); g.add(legs);
      const body = mesh(new T.CapsuleGeometry(0.17, 0.35, 6, 12), wood, o); body.scale.z = 0.7; body.position.y = 0.72; g.add(body);
      g.add(at(mesh(new T.SphereGeometry(0.12, 14, 10), wood, o), 0, 1.07, 0), at(mesh(new T.ConeGeometry(0.09, 0.2, 10), gold, o), 0, 1.25, -0.01));
      const arm = mesh(new T.CapsuleGeometry(0.04, 0.3, 6, 8), wood, o); arm.position.set(0.22, 0.7, 0.08); arm.rotation.z = 0.4; g.add(arm);
      const arm2 = arm.clone(); arm2.position.x = -0.22; arm2.rotation.z = -0.9; g.add(arm2);
      return g;
    },
    armour() {   // 江户时代武士铠甲(具足),立在箱子上
      const g = new T.Group(), black = 0x1c1c1c, red = 0xa83232, gold = 0xc8a040, o = { sh: 80 };
      g.add(at(mesh(new T.BoxGeometry(0.6, 0.45, 0.45), 0x2a1a12, o), 0, 0.22, 0));
      for (let i = 0; i < 5; i++) { const r = mesh(new T.CylinderGeometry(0.24 + i * 0.015, 0.25 + i * 0.015, 0.07, 16, 1, true), i % 2 ? red : black, { ds: true, sh: 80 }); r.position.y = 0.7 + i * 0.07; r.scale.z = 0.8; g.add(r); }
      const chest = mesh(new T.CylinderGeometry(0.22, 0.24, 0.42, 16), black, o); chest.scale.z = 0.75; chest.position.y = 1.25; g.add(chest);
      for (let i = 0; i < 6; i++) g.add(at(mesh(new T.BoxGeometry(0.34, 0.012, 0.01), red), 0, 1.08 + i * 0.06, 0.185));
      for (const s of [-1, 1]) { const sode = mesh(new T.BoxGeometry(0.2, 0.28, 0.04), black, o); sode.position.set(s * 0.32, 1.32, 0); sode.rotation.z = s * 0.3; g.add(sode); for (let i = 0; i < 4; i++) g.add(at(mesh(new T.BoxGeometry(0.2, 0.01, 0.045), red), s * 0.32, 1.22 + i * 0.07, 0)); }
      const helm = mesh(new T.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), black, o); helm.position.y = 1.62; g.add(helm);
      const brim = mesh(new T.CylinderGeometry(0.28, 0.32, 0.12, 16, 1, true), black, { ds: true, sh: 80 }); brim.position.y = 1.56; g.add(brim);
      for (const s of [-1, 1]) { const k = mesh(new T.BoxGeometry(0.03, 0.26, 0.01), gold, { sh: 120 }); k.position.set(s * 0.08, 1.85, 0.1); k.rotation.z = -s * 0.35; g.add(k); }
      g.add(at(mesh(new T.BoxGeometry(0.18, 0.12, 0.05), 0x3a0c0c, o), 0, 1.5, 0.15));
      return g;
    },
    jomon() {   // 绳文火焰型陶器
      const g = new T.Group();
      g.add(lathe([[0, 0], [0.08, 0], [0.13, 0.12], [0.15, 0.28], [0.12, 0.38], [0.16, 0.48], [0, 0.48]], 0x8a5a3a, { sh: 10, flat: true }, 16));
      for (let i = 0; i < 4; i++) { const f = mesh(new T.TorusKnotGeometry(0.04, 0.012, 32, 6), 0x8a5a3a, { sh: 10 }); const a = i / 4 * Math.PI * 2; f.position.set(Math.cos(a) * 0.12, 0.56, Math.sin(a) * 0.12); g.add(f); }
      return g;
    },
    victory() {   // 萨莫色雷斯的胜利女神:船头底座 + 展开的翅膀(无头)
      const g = new T.Group(), m = 0xeeeae0, o = { sh: 40 }, grey = 0xb8b4aa;
      const prow = mesh(new T.BoxGeometry(2.0, 1.2, 3.0), grey, { flat: true }); prow.position.y = 0.6; g.add(prow);
      const bow = mesh(new T.ConeGeometry(1.0, 1.2, 4), grey, { flat: true }); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 0.6, 2.0); bow.scale.set(1, 1, 0.7); g.add(bow);
      const legs = mesh(new T.CylinderGeometry(0.35, 0.55, 1.4, 12), m, o); legs.position.set(0, 1.9, 0.3); g.add(legs);
      const torso = mesh(new T.CapsuleGeometry(0.3, 0.6, 8, 12), m, o); torso.scale.z = 0.7; torso.position.set(0, 3.0, 0.35); torso.rotation.x = 0.2; g.add(torso);
      for (const s of [-1, 1]) { const sh = new T.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.4, 0.6, 1.0, 1.4, 1.5, 1.8); sh.lineTo(1.3, 1.2); sh.lineTo(1.2, 0.6); sh.lineTo(0.9, 0.2); sh.lineTo(0, -0.4);
        const w = mesh(new T.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), m, o); w.rotation.y = s > 0 ? -Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5; w.scale.z = 1; w.position.set(s * 0.15, 3.0, 0.0); if (s < 0) w.scale.x = -1; g.add(w); }
      return g;
    },
    venus() {   // 米洛斯的维纳斯:上身裸、下身衣褶,没有双臂
      const g = new T.Group(), m = 0xefebe2, o = { sh: 40 };
      g.add(at(mesh(new T.BoxGeometry(0.8, 0.9, 0.8), 0x8a8478), 0, 0.45, 0));
      const drape = lathe([[0, 0], [0.32, 0], [0.34, 0.2], [0.3, 0.6], [0.26, 0.9], [0.22, 1.0], [0, 1.0]], 0xe6e0d4, { flat: true }, 12); drape.position.y = 0.9; drape.rotation.y = 0.4; g.add(drape);
      const torso = mesh(new T.CapsuleGeometry(0.18, 0.4, 8, 14), m, o); torso.scale.z = 0.75; torso.position.y = 2.2; torso.rotation.z = 0.08; g.add(torso);
      for (const s of [-1, 1]) g.add(at(mesh(new T.SphereGeometry(0.07, 12, 8), m, o), s * 0.08, 2.32, 0.11));
      g.add(at(mesh(new T.SphereGeometry(0.06, 10, 8), m, o), -0.2, 2.42, 0), at(mesh(new T.SphereGeometry(0.06, 10, 8), m, o), 0.2, 2.42, 0));
      g.add(at(mesh(new T.CylinderGeometry(0.05, 0.06, 0.12, 10), m, o), 0, 2.58, 0));
      const head = mesh(new T.SphereGeometry(0.11, 16, 12), m, o); head.scale.set(0.9, 1.1, 1); head.position.set(0.02, 2.75, 0.01); g.add(head);
      g.add(at(mesh(new T.SphereGeometry(0.08, 10, 8), 0xe2ddd2, o), 0.02, 2.82, -0.06));
      return g;
    },
    ship() {   // 威廉王号战舰模型(1698)
      const g = new T.Group(), wood = 0x6a4a2a, o = { sh: 30 };
      const hull = new T.Shape(); hull.moveTo(-1.5, 0.2); hull.lineTo(1.4, 0.2); hull.quadraticCurveTo(1.9, 0.5, 1.8, 0.9); hull.lineTo(-1.6, 1.0); hull.lineTo(-1.5, 0.2);
      const h = mesh(new T.ExtrudeGeometry(hull, { depth: 0.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), wood, o); h.geometry.translate(0, 0, -0.3); g.add(h);
      g.add(at(mesh(new T.BoxGeometry(3.3, 0.05, 0.7), 0xd8b060), 0.1, 0.72, 0));
      for (const [x, ht] of [[0.9, 2.2], [0, 2.6], [-0.9, 2.0]]) { g.add(at(mesh(new T.CylinderGeometry(0.03, 0.04, ht, 8), wood), x, 1.0 + ht / 2, 0));
        for (let k = 1; k <= 3; k++) { const y = at(mesh(new T.CylinderGeometry(0.015, 0.015, 0.9 - k * 0.15, 6), wood), x, 1.0 + ht * k / 3.5, 0); y.rotation.x = Math.PI / 2; g.add(y);
          const sail = at(mesh(new T.PlaneGeometry(0.85 - k * 0.15, ht / 4.2), 0xf2ead6, { ds: true }), x + 0.02, 1.0 + ht * k / 3.5 - ht / 8.4, 0); sail.rotation.y = Math.PI / 2; g.add(sail); } }
      for (let i = 0; i < 10; i++) g.add(at(mesh(new T.BoxGeometry(0.05, 0.05, 0.02), 0x1a1a1a), -1.2 + i * 0.27, 0.6, 0.36));
      g.add(at(mesh(new T.BoxGeometry(0.4, 0.4, 0.62), 0xb8862a, o), -1.45, 1.15, 0));
      g.add(at(mesh(new T.BoxGeometry(3.6, 0.15, 1.0), 0x2a1a12), 0, 0.075, 0));
      return g;
    },
    delft() {   // 代尔夫特蓝陶郁金香花瓶(塔形)
      const t = tex(256, 256, (g, W, H) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1f3f9a'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(W * rnd(), H * rnd(), 10 + rnd() * 20, 0, 6); g.stroke(); } });
      const g = new T.Group(); for (let i = 0; i < 4; i++) g.add(at(lathe([[0, 0], [0.22 - i * 0.04, 0], [0.24 - i * 0.04, 0.12], [0.18 - i * 0.04, 0.3], [0, 0.3]], 0xffffff, { map: t, sh: 100 }), 0, i * 0.3, 0));
      return g;
    }
  };
  function obj(id) { return OBJ[id](); }
  return { paint, obj, PAINT, OBJ };
})();
