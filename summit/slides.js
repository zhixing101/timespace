/**
 * summit/slides.js — 大屏幕:把 data.js 里的幻灯片和示意动画画到画布上(1600×900,三种语言)
 * 依赖:无。提供(全局):SLIDES = { draw(画笔, 幻灯片, { lang, b 正在讲第几条, m 讲到过的最大一条, u 本页秒数, foot, no }), wing(画笔, 宽, 高, …), film 示意动画表 }
 * 幻灯片 k:cover 封面 | points 要点 | big 大数字 / 一句话 | compare 对比 | flow 流程 | layers 分层 | quote 引语 | panel 圆桌 | agenda 议程 | film 示意动画
 * 文字都是 [中, 日, 英]。要点随着讲话一条一条出现(o.b)。
 */
const SLIDES = (() => {
  const W = 1600, H = 900, F = 'system-ui,"PingFang SC","Hiragino Sans","Noto Sans CJK SC","Microsoft YaHei",sans-serif', LI = { zh: 0, ja: 1, en: 2 }, ACC = '#35e0ff', WARM = '#ffc24d', INK = '#eef6ff', MUT = '#8fb2d6';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ez = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const T = (a, l) => a == null ? '' : typeof a === 'string' ? a : a[LI[l]] || a[0];
  /** 按宽度折行:英文按词,中日文按字;行首不放标点 */
  function wrap(g, s, w) {
    const out = []; for (const para of String(s).split('\n')) { let line = ''; for (const tk of para.match(/[A-Za-z0-9À-ɏ'’.,:%()\/+&-]+\s*|\s+|[^\sA-Za-z0-9]/gu) || ['']) { if (line && g.measureText(line + tk.trimEnd()).width > w && !/^[,。、;:!?)」』”’,.!?)]/.test(tk)) { out.push(line.trimEnd()); line = tk.trimStart(); } else line += tk; } out.push(line.trimEnd()); } return out;
  }
  /** 在方框里写字:自动缩小字号直到放得下。返回占用的高度 */
  function text(g, s, x, y, w, h, size, o) {
    o = o || {}; let z = size, L; for (;;) { g.font = `${o.b || 500} ${z}px ${F}`; L = wrap(g, s, w); if (L.length * z * (o.lh || 1.32) <= h || z < 16) break; z -= 2; }
    const lh = z * (o.lh || 1.32), y0 = o.mid ? y + (h - L.length * lh) / 2 : y; g.fillStyle = o.c || INK; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; L.forEach((t, i) => g.fillText(t, o.a === 'center' ? x + w / 2 : o.a === 'right' ? x + w : x, y0 + lh * (i + 0.5))); return L.length * lh;
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  function card(g, x, y, w, h, on, col) { rr(g, x, y, w, h, 18); g.fillStyle = on ? 'rgba(53,224,255,0.16)' : 'rgba(255,255,255,0.055)'; g.fill(); g.lineWidth = on ? 3 : 1.5; g.strokeStyle = on ? col || ACC : 'rgba(143,178,214,0.35)'; g.stroke(); }
  // 背景:深蓝 + 电路板走线 + 会呼吸的光点
  const LN = (() => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 26 }, () => { const p = [[r() * W, r() * H]]; for (let i = 0; i < 4; i++) { const q = p[p.length - 1], d = 60 + r() * 170, a = Math.floor(r() * 4) * Math.PI / 2 + (i % 2 ? Math.PI / 4 : 0); p.push([q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d]); } return p; }); })();
  function back(g, u) {
    const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#071a3d'); q.addColorStop(0.55, '#0a2a5c'); q.addColorStop(1, '#0b1740'); g.fillStyle = q; g.fillRect(0, 0, W, H); const r = g.createRadialGradient(W * 0.86, H * 0.08, 20, W * 0.86, H * 0.08, 760); r.addColorStop(0, 'rgba(53,224,255,0.24)'); r.addColorStop(1, 'rgba(53,224,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    g.lineWidth = 1.4; LN.forEach((p, i) => { g.strokeStyle = 'rgba(110,190,255,0.13)'; g.beginPath(); p.forEach((c, k) => k ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1])); g.stroke(); const x = (u * 0.18 + i * 0.137) % 1 * (p.length - 1), k = Math.floor(x), f = x - k, a = p[k], b = p[k + 1]; g.fillStyle = 'rgba(120,225,255,0.55)'; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 2.6, 0, 7); g.fill(); });
  }
  function head(g, s, o) { g.fillStyle = ACC; g.fillRect(90, 78, 10, 66); const h = text(g, T(s.t, o.lang), 122, 62, W - 330, 100, 56, { b: 750, mid: 1 }); return h; }
  function foot(g, o, light) { g.fillStyle = light ? 'rgba(255,255,255,0.5)' : 'rgba(143,178,214,0.75)'; g.font = `500 22px ${F}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(T(o.foot, o.lang), 90, H - 42); g.textAlign = 'right'; if (o.no) g.fillText(o.no, W - 90, H - 42); }
  /** 第 i 条要点的出现程度 0~1:讲到它时滑进来 */
  const show = (o, i) => o.b == null || i < (o.m == null ? o.b : o.m) ? 1 : i === o.b ? ez(o.lu / 0.6) : 0;

  const K = {
    cover(g, s, o) {
      const k = ez(o.u / 1.1); if (s.tag) { g.font = `600 28px ${F}`; const t = T(s.tag, o.lang), w = g.measureText(t).width + 48; rr(g, 110, 150, w, 54, 27); g.strokeStyle = ACC; g.lineWidth = 2; g.stroke(); g.fillStyle = ACC; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, 134, 178); }
      g.globalAlpha = k; const h = text(g, T(s.t, o.lang), 110, 240, W - 260, 300, 88, { b: 800, lh: 1.2 }); g.fillStyle = WARM; g.fillRect(114, 262 + h, 200 * k, 7); if (s.sub) text(g, T(s.sub, o.lang), 110, 292 + h, W - 300, 110, 38, { c: '#bfe3ff' });
      if (s.name) { text(g, T(s.name, o.lang), 110, 690, W - 500, 64, 48, { b: 700 }); text(g, T(s.role, o.lang), 110, 758, W - 420, 84, 30, { c: MUT }); } g.globalAlpha = 1;
    },
    points(g, s, o) {
      head(g, s, o); const n = s.p.length, y0 = 190, hh = Math.min(170, (H - y0 - 100) / n - 16); s.p.forEach((p, i) => { const a = show(o, i); if (!a) return; const on = o.b === i, y = y0 + i * (hh + 16), x = 90 + (1 - a) * 60; g.globalAlpha = a * (on || o.b == null ? 1 : 0.62); card(g, x, y, W - 180, hh, on); g.fillStyle = on ? WARM : ACC; g.font = `800 ${Math.min(52, hh * 0.5)}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x + 56, y + hh / 2 + 2); const [t, d] = p.t ? [p.t, p.d] : [p, null]; if (d) { text(g, T(t, o.lang), x + 116, y + hh * 0.08, W - 340, hh * 0.44, 38, { b: 700, mid: 1 }); text(g, T(d, o.lang), x + 116, y + hh * 0.5, W - 340, hh * 0.44, 28, { c: '#bcd6f2', mid: 1 }); } else text(g, T(t, o.lang), x + 116, y + 8, W - 340, hh - 16, 38, { b: 600, mid: 1 }); g.globalAlpha = 1; });
    },
    big(g, s, o) { head(g, s, o); const k = ez(o.u / 0.9), v = T(s.v, o.lang); g.save(); g.translate(W / 2, 400); g.scale(0.85 + 0.15 * k, 0.85 + 0.15 * k); g.globalAlpha = k; g.shadowColor = '#35e0ff88'; g.shadowBlur = 40; text(g, v, -700, -150, 1400, 300, s.z || 190, { b: 850, a: 'center', mid: 1, c: WARM, lh: 1.15 }); g.restore(); g.globalAlpha = 1; if (s.d) text(g, T(s.d, o.lang), 180, 590, W - 360, 200, 42, { a: 'center', c: '#cfe6ff' }); },
    compare(g, s, o) { head(g, s, o); [s.a, s.z].forEach((c, i) => { const a = o.b == null ? 1 : Math.max(0.16, show(o, i)), x = 90 + i * 730; g.globalAlpha = a; card(g, x, 200, 690, 590, o.b === i, i ? WARM : ACC); text(g, T(c.t, o.lang), x + 40, 226, 610, 90, 44, { b: 750, c: i ? WARM : ACC, mid: 1 }); const n = c.p.length, h = 440 / n; c.p.forEach((p, k) => { g.fillStyle = i ? WARM : ACC; g.beginPath(); g.arc(x + 52, 340 + k * h + 24, 7, 0, 7); g.fill(); text(g, T(p, o.lang), x + 80, 340 + k * h, 570, h - 14, 34, {}); }); g.globalAlpha = 1; }); g.fillStyle = INK; g.font = `800 40px ${F}`; g.textAlign = 'center'; g.fillText(s.vs || '→', 795, 495); },
    flow(g, s, o) {
      head(g, s, o); const n = s.p.length, gap = 46, w = (W - 180 - gap * (n - 1)) / n, y = 330, h = 300; s.p.forEach((p, i) => { const a = show(o, i), x = 90 + i * (w + gap), [t, d] = p.t ? [p.t, p.d] : [p, null]; g.globalAlpha = 0.18 + 0.82 * a; card(g, x, y, w, h, o.b === i); g.fillStyle = ACC; g.font = `800 34px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x + w / 2, y + 44); text(g, T(t, o.lang), x + 18, y + 74, w - 36, d ? 96 : 200, 36, { b: 700, a: 'center', mid: 1 }); if (d) text(g, T(d, o.lang), x + 20, y + 176, w - 40, 112, 25, { a: 'center', c: '#bcd6f2' }); if (i < n - 1) { g.strokeStyle = WARM; g.lineWidth = 5; const ax = x + w + 8, k = (o.u * 1.4) % 1; g.beginPath(); g.moveTo(ax, y + h / 2); g.lineTo(ax + 24, y + h / 2); g.moveTo(ax + 16, y + h / 2 - 11); g.lineTo(ax + 28, y + h / 2); g.lineTo(ax + 16, y + h / 2 + 11); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ax + k * 26, y + h / 2, 5, 0, 7); g.fill(); } g.globalAlpha = 1; });
      if (s.loop) { g.strokeStyle = WARM; g.lineWidth = 4; g.setLineDash([14, 12]); g.lineDashOffset = -o.u * 40; g.beginPath(); g.moveTo(W - 90 - w / 2, y + h + 8); g.lineTo(W - 90 - w / 2, 720); g.lineTo(90 + w / 2, 720); g.lineTo(90 + w / 2, y + h + 12); g.stroke(); g.setLineDash([]); g.fillStyle = WARM; g.beginPath(); g.moveTo(90 + w / 2, y + h + 4); g.lineTo(76 + w / 2, y + h + 28); g.lineTo(104 + w / 2, y + h + 28); g.fill(); text(g, T(s.loop, o.lang), 300, 734, W - 600, 60, 30, { a: 'center', c: WARM }); } else if (s.d) text(g, T(s.d, o.lang), 160, 690, W - 320, 110, 34, { a: 'center', c: '#cfe6ff' });
    },
    layers(g, s, o) { head(g, s, o); const n = s.p.length, h = Math.min(140, 600 / n - 14); s.p.forEach((p, i) => { const a = show(o, i), [t, d] = p.t ? [p.t, p.d] : [p, null], ins = (n - 1 - i) * 34, y = 200 + (n - 1 - i) * (h + 14); g.globalAlpha = 0.14 + 0.86 * a; const x = 90 + ins, w = W - 180 - ins * 2; card(g, x, y, w, h, o.b === i); text(g, T(t, o.lang), x + 40, y + 6, d ? w * 0.36 : w - 80, h - 12, 38, { b: 750, mid: 1, c: o.b === i ? WARM : INK }); if (d) text(g, T(d, o.lang), x + w * 0.42, y + 6, w * 0.55, h - 12, 28, { mid: 1, c: '#bcd6f2' }); g.globalAlpha = 1; }); },
    quote(g, s, o) { const k = ez(o.u / 1); g.fillStyle = 'rgba(53,224,255,0.25)'; g.font = `800 330px Georgia,serif`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('“', 90, 90); g.globalAlpha = k; text(g, T(s.t, o.lang), 200, 210, W - 400, 420, 62, { b: 700, mid: 1, lh: 1.42 }); if (s.by) text(g, '— ' + T(s.by, o.lang), 200, 670, W - 400, 90, 34, { a: 'right', c: WARM }); g.globalAlpha = 1; },
    agenda(g, s, o) { head(g, s, o); const n = s.p.length, c = n > 7 ? 2 : 1, rows = Math.ceil(n / c), h = 610 / rows; s.p.forEach((p, i) => { const x = 90 + Math.floor(i / rows) * 720, y = 190 + (i % rows) * h, on = o.b === i; g.globalAlpha = ez(o.u * 1.6 - i * 0.16); if (on) card(g, x, y + 3, c > 1 ? 700 : W - 180, h - 8, 1); g.fillStyle = WARM; g.font = `700 26px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(String(i + 1).padStart(2, '0'), x + 18, y + h / 2); text(g, T(p, o.lang), x + 76, y + 4, (c > 1 ? 700 : W - 180) - 96, h - 10, 32, { b: 600, mid: 1 }); g.globalAlpha = 1; }); },
    panel(g, s, o) {
      if (s.tag) text(g, T(s.tag, o.lang), 110, 66, W - 220, 44, 30, { c: ACC, b: 650, a: 'center' }); text(g, T(s.t, o.lang), 130, 116, W - 260, 170, 62, { b: 800, a: 'center', mid: 1 }); const n = s.who.length, w = Math.min(290, (W - 160) / n - 18), x0 = (W - n * (w + 18) + 18) / 2;
      s.who.forEach((q, i) => { const x = x0 + i * (w + 18), on = o.who === q.id; card(g, x, 330, w, 440, on, WARM); g.save(); g.beginPath(); g.arc(x + w / 2, 440, 70, 0, 7); g.fillStyle = q.col || '#24559a'; g.fill(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(x + w / 2, 424, 27, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + w / 2, 506, 50, 42, 0, 0, 7); g.fill(); g.restore(); if (on) { g.strokeStyle = WARM; g.lineWidth = 4; g.beginPath(); g.arc(x + w / 2, 440, 76 + Math.sin(o.u * 6) * 3, 0, 7); g.stroke(); } text(g, T(q.n, o.lang), x + 10, 530, w - 20, 64, 36, { b: 750, a: 'center', mid: 1, c: on ? WARM : INK }); text(g, T(q.role, o.lang), x + 14, 600, w - 28, 156, 23, { a: 'center', c: '#bcd6f2' }); });
    },
    film(g, s, o) { (FILM[s.f] || FILM.net)(g, o.u, o, s); const t = T(s.t, o.lang); if (t) { const q = g.createLinearGradient(0, H - 210, 0, H); q.addColorStop(0, 'rgba(2,8,22,0)'); q.addColorStop(1, 'rgba(2,8,22,0.88)'); g.fillStyle = q; g.fillRect(0, H - 210, W, 210); text(g, t, 90, H - 146, W - 420, 90, 42, { b: 700, mid: 1 }); } const tag = { zh: '▶ 示意动画', ja: '▶ イメージ映像', en: '▶ Illustrative animation' }[o.lang]; g.font = `600 24px ${F}`; const w = g.measureText(tag).width + 36; rr(g, W - 60 - w, 50, w, 46, 23); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(tag, W - 42 - w, 74); }
  };

  /* ---------- 示意动画(不是现场视频) ---------- */
  const FILM = {
    /** 神经网络:信号一层层往前传 */
    net(g, u) { back(g, u); const L = [5, 8, 9, 8, 4], P = L.map((n, i) => Array.from({ length: n }, (_, k) => [220 + i * 290, 450 + (k - (n - 1) / 2) * 78])); for (let i = 0; i < 4; i++) P[i].forEach((a, x) => P[i + 1].forEach((b, y) => { const p = (u * 0.7 - i * 0.22 + ((x * 7 + y * 3) % 5) * 0.03) % 1; g.strokeStyle = 'rgba(110,190,255,0.14)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); if (p > 0 && p < 0.24 && (x + y) % 2) { const f = p / 0.24; g.fillStyle = '#9af0ff'; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 4, 0, 7); g.fill(); } })); P.forEach((l, i) => l.forEach((p, k) => { const a = 0.5 + 0.5 * Math.sin(u * 3 - i * 1.3 + k); g.fillStyle = `rgba(${53 + 180 * a | 0},${200 + 20 * a | 0},255,1)`; g.beginPath(); g.arc(p[0], p[1], 17 + a * 5, 0, 7); g.fill(); })); }
  };
  function draw(g, s, o) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; back(g, o.u || 0); (K[s.k] || K.points)(g, s, o); foot(g, o, s.k === 'film'); }
  /** 两侧的竖屏:会议名 / 当前讲者 */
  function wing(g, w, h, o) {
    g.setTransform(1, 0, 0, 1, 0, 0); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#0b3a7c'); q.addColorStop(1, '#071736'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(53,224,255,0.35)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(o.side < 0 ? 0 : w, h, 120 + i * 74 + (o.u * 16) % 74, 0, 7); g.globalAlpha = 0.5 - i * 0.05; g.stroke(); } g.globalAlpha = 1;
    if (o.top) text(g, T(o.top, o.lang), 40, 90, w - 80, 90, 34, { a: 'center', c: ACC, b: 650 }); text(g, T(o.t, o.lang), 36, 200, w - 72, 330, 66, { b: 800, a: 'center', mid: 1, lh: 1.24 }); if (o.d) text(g, T(o.d, o.lang), 40, 560, w - 80, 260, 32, { a: 'center', c: '#cfe6ff' });
  }
  return { draw, wing, film: FILM, W, H, T, text, back, card, F, ez, rr };
})();
