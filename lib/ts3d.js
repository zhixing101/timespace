/**
 * lib/ts3d.js — 两个 3D 模块(city/ 城市漫游、body/ 人体探秘)共用的小工具
 * 依赖:lib/three.min.js(全局 THREE,r159)
 * 提供(全局 TS3D):
 *   Orbit(dom, opts)      简易轨道相机:拖动旋转、右键/双指平移、滚轮/双指缩放;越过最近/最远距离时回调 onLimit(+1/-1)
 *   label(lines, opts)    三语文字标签(Sprite,大小不随距离变化),lines = [[文字, 颜色], …]
 *   leader(a, b, color)   标签引线
 *   mat(color, opts)      常用材质;  rng(seed) 可复现的随机数
 *   LANG / langLines(names)  标签显示语言('all' | 'zh' | 'ja' | 'en'),保存在 localStorage 'ts3d-lang'
 */
const TS3D = (function () {
  const T = THREE;

  /* ---------- 可复现随机数 ---------- */
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

  /* ---------- 材质 ---------- */
  const _mats = {};
  function mat(color, o) {
    o = o || {}; const key = color + JSON.stringify(o);
    if (_mats[key]) return _mats[key];
    const m = o.basic ? new T.MeshBasicMaterial({ color }) : o.phong ? new T.MeshPhongMaterial({ color, shininess: o.shininess || 40 }) : new T.MeshLambertMaterial({ color });
    if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = !!o.depthWrite; }
    if (o.emissive) m.emissive = new T.Color(o.emissive);
    if (o.side) m.side = o.side;
    if (o.flat) m.flatShading = true;
    return (_mats[key] = m);
  }

  /* ---------- 标签语言 ---------- */
  let LANG = 'all';
  try { LANG = localStorage.getItem('ts3d-lang') || 'all'; } catch (e) {}
  const COLORS = { zh: '#ffffff', ja: '#ffe28a', en: '#9fd8ff' };
  function langLines(n) {             // n = [中, 日, EN] → 按当前语言选择要显示的行
    const L = [['zh', n[0]], ['ja', n[1]], ['en', n[2]]];
    return (LANG === 'all' ? L : L.filter(p => p[0] === LANG)).filter(p => p[1]).map(p => [p[1], COLORS[p[0]]]);
  }
  function setLang(l) { LANG = l; try { localStorage.setItem('ts3d-lang', l); } catch (e) {} api.LANG = l; }

  /* ---------- 文字标签 ---------- */
  function label(lines, o) {
    o = o || {};
    const fs = o.fs || 34, pad = 12, c = document.createElement('canvas'), g = c.getContext('2d');
    const font = (i) => (i === 0 ? 'bold ' : '') + Math.round(i === 0 ? fs : fs * 0.8) + 'px system-ui,"PingFang SC","Hiragino Sans","Microsoft YaHei",sans-serif';
    let w = 0; lines.forEach((l, i) => { g.font = font(i); w = Math.max(w, g.measureText(l[0]).width); });
    const lh = i => (i === 0 ? fs : fs * 0.8) * 1.25;
    let h = 0; lines.forEach((l, i) => { h += lh(i); });
    c.width = Math.ceil(w + pad * 2 + (o.icon ? fs * 1.3 : 0)); c.height = Math.ceil(h + pad * 2);
    g.fillStyle = o.bg || 'rgba(8,14,32,0.78)'; const r = 14;
    g.beginPath(); g.roundRect ? g.roundRect(0, 0, c.width, c.height, r) : g.rect(0, 0, c.width, c.height); g.fill();
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 4; g.stroke(); }
    let y = pad, x0 = pad;
    if (o.icon) { g.font = Math.round(fs * 1.1) + 'px sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#ffe28a'; g.fillText(o.icon, pad, c.height / 2); x0 += fs * 1.3; }
    g.textBaseline = 'top';
    lines.forEach((l, i) => { g.font = font(i); g.fillStyle = l[1] || '#fff'; g.fillText(l[0], x0, y + 2); y += lh(i); });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.minFilter = T.LinearFilter;
    const sm = new T.SpriteMaterial({ map: tex, depthTest: !!o.depthTest, transparent: true, sizeAttenuation: !!o.atten });
    const s = new T.Sprite(sm), k = (o.size || 0.045) / (fs * 1.25);   // size = 第一行字高占屏幕高度的比例
    s.scale.set(c.width * k, c.height * k, 1);
    if (o.atten) s.scale.multiplyScalar(o.atten);
    s.center.set(0.5, o.anchorBottom ? 0 : 0.5);
    s.renderOrder = 999; s.userData.w = c.width; s.userData.h = c.height;
    return s;
  }
  function leader(a, b, color) {
    const g = new T.BufferGeometry().setFromPoints([a, b]);
    const l = new T.Line(g, new T.LineBasicMaterial({ color: color || 0xffffff, transparent: true, opacity: 0.7, depthTest: false }));
    l.renderOrder = 998; return l;
  }

  /* ---------- 轨道相机 ---------- */
  function Orbit(dom, o) {
    o = o || {};
    const self = {
      target: new T.Vector3(), yaw: o.yaw || 0, pitch: o.pitch == null ? 0.4 : o.pitch, dist: o.dist || 10,
      min: o.min || 0.5, max: o.max || 1000, minPitch: o.minPitch == null ? -1.45 : o.minPitch, maxPitch: o.maxPitch == null ? 1.45 : o.maxPitch,
      enabled: true, onLimit: null, onUser: null, pan: o.pan !== false
    };
    let drag = null, pts = new Map(), pinch0 = 0, limitAcc = 0;
    function zoom(f) {
      const nd = self.dist * f;
      if (nd < self.min) { self.dist = self.min; limitAcc += Math.log(self.min / nd); if (limitAcc > 0.6 && self.onLimit) { limitAcc = 0; self.onLimit(1); } return; }
      if (nd > self.max) { self.dist = self.max; limitAcc += Math.log(nd / self.max); if (limitAcc > 0.6 && self.onLimit) { limitAcc = 0; self.onLimit(-1); } return; }
      limitAcc = 0; self.dist = nd;
    }
    function panBy(dx, dy) {
      const k = self.dist * 0.0016, cy = Math.cos(self.yaw), sy = Math.sin(self.yaw);
      self.target.x -= (dx * cy) * k; self.target.z -= (-dx * sy) * k; self.target.y += dy * k;
    }
    dom.addEventListener('contextmenu', e => e.preventDefault());
    dom.addEventListener('pointerdown', e => {
      if (!self.enabled) return; dom.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      drag = { x: e.clientX, y: e.clientY, btn: e.button, moved: 0 };
      if (pts.size === 2) { const a = [...pts.values()]; pinch0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
    });
    dom.addEventListener('pointermove', e => {
      if (!drag || !self.enabled) return;
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) {
        const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        if (pinch0) zoom(pinch0 / d); pinch0 = d; if (self.pan) panBy(dx / 2, dy / 2);
      } else if (drag.btn === 2 || e.shiftKey) { if (self.pan) panBy(dx, dy); }
      else { self.yaw -= dx * 0.006; self.pitch = Math.max(self.minPitch, Math.min(self.maxPitch, self.pitch + dy * 0.005)); }
      if (self.onUser) self.onUser();
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; if (!pts.size) { self.lastClickMoved = drag ? drag.moved : 0; drag = null; } };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', e => { if (!self.enabled) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); if (self.onUser) self.onUser(); }, { passive: false });
    self.zoom = zoom;
    self.apply = function (cam) {
      const cp = Math.cos(self.pitch);
      cam.position.set(self.target.x + Math.sin(self.yaw) * cp * self.dist, self.target.y + Math.sin(self.pitch) * self.dist, self.target.z + Math.cos(self.yaw) * cp * self.dist);
      cam.lookAt(self.target);
    };
    return self;
  }

  /* ---------- 画布与渲染器 ---------- */
  function renderer(canvas, o) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: !!(o && o.logDepth) });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    r.outputColorSpace = T.SRGBColorSpace;
    return r;
  }
  function fit(r, cam) {
    const c = r.domElement, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.floor(w * r.getPixelRatio()) || c.height !== Math.floor(h * r.getPixelRatio())) { r.setSize(w, h, false); }
    cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
  }

  /* ---------- 语音 ---------- */
  function say(text, lang) {
    try {
      if (!window.speechSynthesis || !text) return;
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text);
      u.lang = { zh: 'zh-CN', ja: 'ja-JP', en: 'en-US' }[lang] || 'zh-CN'; u.rate = 1; speechSynthesis.speak(u);
    } catch (e) {}
  }

  const api = { rng, mat, label, leader, Orbit, renderer, fit, langLines, setLang, say, LANG, COLORS };
  return api;
})();
