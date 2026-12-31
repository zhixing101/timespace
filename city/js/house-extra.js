/**
 * city/js/house-extra.js — 日式住宅的附加功能:1F / 2F 平面图(点一下就走过去)、上楼 / 下楼按钮、笔记本电脑(书房;Vi 看剧时在卧室)
 * 依赖:house.js 先加载(用 window.House 提供的 P、H、heightAt、blocked、card、toast、keyFlash 等)
 */
const HouseExtra = (function () {
  const $ = id => document.getElementById(id), HS = () => window.House;
  const F2 = 2.9;

  /* ---------------- 1. 平面图 ---------------- */
  const X0 = -0.6, X1 = 12.6, Z0 = -2.6, Z1 = 10.6;   // 平面图范围(米)
  let planFl = 1, planOpen = innerWidth > 760;
  const ROOMS = { 1: [['厨房', 2.6, 0.7], ['餐厅', 3.8, 3.3], ['客厅', 9.0, 6.6], ['和室', 3.0, 7.2], ['玄关', 11.2, 1.0], ['浴室', 7.2, -1.2], ['洗面', 9.3, -0.8], ['楼梯', 8.6, 3.5]],
    2: [['书房', 9.6, 1.0], ['主卧', 3.4, 6.6], ['小卧室', 9.0, 6.6], ['阳台', 6.0, 9.75], ['楼梯', 8.6, 3.5], ['走廊', 5.0, 2.0]] };
  function planUI() {
    const box = document.createElement('div'); box.id = 'plan';
    box.innerHTML = `<div class="ph"><button data-pf="1">1F</button><button data-pf="2">2F</button><span>平面图 · 点一下走过去</span><button id="pclose">−</button></div><canvas id="pcv" width="300" height="300"></canvas>`;
    document.body.appendChild(box);
    const tog = document.createElement('button'); tog.id = 'plantog'; tog.textContent = '🗺 平面图'; document.body.appendChild(tog);
    const st = document.createElement('button'); st.id = 'stairbtn'; st.hidden = true; document.body.appendChild(st);
    box.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { planFl = +b.dataset.pf; draw(); });
    $('pclose').onclick = () => { planOpen = false; sync(); }; tog.onclick = () => { planOpen = true; sync(); };
    $('pcv').addEventListener('pointerdown', e => {
      const r = e.target.getBoundingClientRect(), x = X0 + (e.clientX - r.left) / r.width * (X1 - X0), z = Z0 + (e.clientY - r.top) / r.height * (Z1 - Z0);
      teleport(x, z, planFl);
    });
    st.onclick = () => stairsWalk();
    sync();
  }
  function sync() { $('plan').hidden = !planOpen; $('plantog').hidden = planOpen; }
  /** 瞬移到平面图上点的位置(附近找一个不挡路的空地) */
  function teleport(x, z, fl) {
    const H = HS(); if (!H) return; if (window.ViCtl) ViCtl.release();
    for (let r = 0; r < 1.5; r += 0.1) for (let a = 0; a < 6.28; a += 0.5) {
      const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r;
      if (H.inStairs(tx, tz)) continue;
      if (!H.blocked(tx, tz, fl, 0.26)) { const P = H.P; P.x = tx; P.z = tz; P.fl = fl; P.y = H.heightAt(tx, tz, fl); if (H.who !== 'me') H.setWho('me'); H.toast('🚶 到了' + (fl === 2 ? '二楼' : '一楼')); return; }
      if (r === 0) break;
    }
    H.toast('那里走不过去(墙或家具),换个地方点');
  }
  function draw() {
    const H = HS(); if (!H || $('plan').hidden) return;
    const c = $('pcv'), g = c.getContext('2d'), W = c.width, sx = W / (X1 - X0), sz = c.height / (Z1 - Z0), X = x => (x - X0) * sx, Z = z => (z - Z0) * sz;
    document.querySelectorAll('[data-pf]').forEach(b => b.classList.toggle('on', +b.dataset.pf === planFl));
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, W, c.height);
    g.fillStyle = planFl === 1 ? '#efe4cf' : '#e8e2d6'; g.fillRect(X(0), Z(0), 12 * sx, 9 * sz); if (planFl === 1) g.fillRect(X(6), Z(-2.2), 4.4 * sx, 2.2 * sz);
    if (planFl === 2) { g.fillStyle = '#dfe9ee'; g.fillRect(X(0.4), Z(9), 11.2 * sx, 1.3 * sz); }
    // 楼梯
    const S = H.H.stairs; g.fillStyle = '#d8c3a0'; g.fillRect(X(S.x1), Z(S.z0), (S.x0 - S.x1) * sx, (S.z1 - S.z0) * sz); g.strokeStyle = '#a88a60'; g.lineWidth = 1;
    for (let i = 0; i <= 14; i++) { const x = S.x1 + i * (S.x0 - S.x1) / 14; g.beginPath(); g.moveTo(X(x), Z(S.z0)); g.lineTo(X(x), Z(S.z1)); g.stroke(); }
    g.fillStyle = '#7a5a30'; g.font = 'bold 11px sans-serif'; g.fillText(planFl === 1 ? '↑上楼' : '↓下楼', X(planFl === 1 ? 9.0 : 7.4), Z(3.65));
    // 家具
    g.fillStyle = 'rgba(120,100,80,0.35)'; (H.H.boxes[planFl] || []).forEach(b => { if (b[0] > 12.5 || b[1] > 10.6) return; g.fillRect(X(b[0]), Z(b[1]), (b[2] - b[0]) * sx, (b[3] - b[1]) * sz); });
    // 墙
    g.strokeStyle = '#333'; g.lineWidth = 3; g.lineCap = 'round'; (H.H.walls[planFl] || []).forEach(w => { g.beginPath(); g.moveTo(X(w[0]), Z(w[1])); g.lineTo(X(w[2]), Z(w[3])); g.stroke(); });
    // 房间名
    g.fillStyle = '#555'; g.font = '12px sans-serif'; g.textAlign = 'center'; ROOMS[planFl].forEach(([n, x, z]) => g.fillText(n, X(x), Z(z))); g.textAlign = 'left';
    // 我、机器人、小鸟
    const dot = (x, z, col, r, yaw) => { g.fillStyle = col; g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fill(); if (yaw != null) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + Math.sin(yaw) * 0.7), Z(z + Math.cos(yaw) * 0.7)); g.stroke(); } };
    const P = H.P, R = H.robot, B = H.bird;
    if (R.fl === planFl) dot(R.x, R.z, '#1e88e5', 5);
    if (B.fl === planFl) dot(B.g.position.x, B.g.position.z, '#f9a825', 4);
    if (P.fl === planFl) dot(P.x, P.z, '#e53935', 6, P.yaw);
    g.fillStyle = '#333'; g.font = '11px sans-serif'; g.fillText('● Vi', 6, c.height - 8); g.fillStyle = '#1e88e5'; g.fillText('● ' + Robots.name(H.robot.no, 'zh'), 36, c.height - 8); g.fillStyle = '#f9a825'; g.fillText('● 小鸟', 100, c.height - 8);
  }

  /* ---------------- 2. 上楼 / 下楼 ---------------- */
  let auto = null;   // 自动走楼梯
  function nearStairs() {
    const H = HS(); if (!H || H.who !== 'me' || auto || (H.P.auto && window.ViCtl && ViCtl.busy)) return null; const P = H.P;
    if (P.fl === 1 && Math.hypot(P.x - 10.15, P.z - 3.2) < 1.7) return 'up';
    if (P.fl === 2 && Math.hypot(P.x - 6.6, P.z - 3.5) < 1.7) return 'down';
    if (H.inStairs(P.x, P.z)) return P.fl === 1 ? 'up' : 'down';
    return null;
  }
  function stairsWalk() {
    const H = HS(), P = H.P, up = nearStairs() === 'up';
    if (window.ViCtl) ViCtl.release(true); const pts = up ? [[10.2, 2.6], [10.2, 3.5], [7.0, 3.5], [6.0, 3.5]] : [[7.0, 3.5], [10.2, 3.5], [10.2, 2.5]];
    auto = { pts, i: 0, up };
  }
  function autoStep(dt) {
    const H = HS(), P = H.P, a = auto, t = a.pts[a.i], dx = t[0] - P.x, dz = t[1] - P.z, d = Math.hypot(dx, dz), sp = 1.5 * dt;
    if (d < sp) { P.x = t[0]; P.z = t[1]; a.i++; if (a.i >= a.pts.length) { auto = null; P.fl = a.up ? 2 : 1; H.toast(a.up ? '到二楼了' : '到一楼了'); return; } }
    else { P.x += dx / d * sp; P.z += dz / d * sp; P.yaw = Math.atan2(dx, dz); }
    if (H.inStairs(P.x, P.z)) P.fl = H.heightAt(P.x, P.z, P.fl) > F2 / 2 ? 2 : 1; else if (a.i >= 3 || (!a.up && a.i >= 2)) P.fl = a.up ? 2 : 1;
    P.walk = (P.walk || 0) + dt * 8;
  }

  /* ---------------- 3. 笔记本电脑 ---------------- */
  const MARKS = [['📚 维基百科', 'https://zh.m.wikipedia.org'], ['▶ YouTube', 'https://www.youtube.com', 1], ['🔎 Google', 'https://www.google.com/webhp?igu=1'], ['🌐 Wikipedia (日本語)', 'https://ja.m.wikipedia.org'], ['🚀 时空漫游', '../index.html']];
  /** YouTube 的视频链接 → 可以嵌在小窗口里的地址 */
  function tube(u) { const m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u); return m ? 'https://www.youtube-nocookie.com/embed/' + m[1] + '?playsinline=1' : ''; }
  function normUrl(u) { u = u.trim(); if (!u) return ''; if (tube(u)) return tube(u); if (/^https?:\/\//i.test(u) || u.startsWith('../')) return u; if (!/\./.test(u) || /\s/.test(u)) return 'https://www.google.com/search?igu=1&q=' + encodeURIComponent(u); return 'https://' + u; }
  /** 打开电脑。Vi 正在看剧时直接显示相关视频页 */
  function laptop() {
    const H = HS(), v = window.ViCtl && H.P.pose === 'lap' ? ViCtl.now : null;
    H.card(`<button class="x">✕</button><h3>💻 ${v ? 'Vi 的笔记本电脑' : '书房的笔记本电脑'}</h3><div id="lap"><div id="lscr" class="off"><button id="lpwr">⏻ 开机</button></div></div>`);
    $('cardin').classList.add('wide'); $('lpwr').onclick = () => { $('lscr').className = 'boot'; $('lscr').innerHTML = '<div class="logo">◆</div><div>正在启动…</div>'; setTimeout(() => desk(null), 1400); };
    if (v) desk(v);
  }
  function desk(v) {
    if (!$('lscr')) return; $('lscr').className = 'on'; let saved = ''; try { saved = localStorage.getItem('vi-video') || ''; } catch (e) {}
    $('lscr').innerHTML = `<div class="bar"><input id="lurl" placeholder="输入网址、YouTube 视频链接或要搜索的词,按回车" spellcheck="false" autocomplete="off"><button id="lgo">↵</button><button id="lout" title="在新窗口打开">↗</button></div>
      <div class="marks">${v ? '<button id="lshow">📺 相关视频</button>' : ''}${MARKS.map(([n, u, o]) => `<button data-u="${u}"${o ? ' data-o="1"' : ''}>${n}</button>`).join('')}</div><div id="lvid" hidden></div>
      <iframe id="lfrm" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation" allow="fullscreen; autoplay; encrypted-media; picture-in-picture"></iframe>
      <small>YouTube 首页不能嵌在小窗口里,会在新窗口打开;单个视频的链接可以贴在上面直接播放。有的网站显示空白时,点 ↗。</small>`;
    // YouTube 播放器需要知道来自哪个网站,其他网站不带来源
    const go = u => { const url = normUrl(u); if (!url) return; $('lvid').hidden = true; $('lfrm').hidden = false; $('lurl').value = u; $('lfrm').referrerPolicy = tube(url) ? 'strict-origin-when-cross-origin' : 'no-referrer'; $('lfrm').src = url; if (tube(url)) try { localStorage.setItem('vi-video', u); } catch (e) {} };
    const search = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
    const show = () => {
      $('lfrm').hidden = true; $('lfrm').removeAttribute('src'); $('lvid').hidden = false; const en = v.title === '伊甸园之东' ? ' East of Eden' : '';
      $('lvid').innerHTML = `<h3>📺 ${v.title}${en}</h3><p>Vi 正在看第 <b>${v.ep}</b> 集。剧集要在正版平台看,这里可以找相关的视频:</p>
        <div class="row"><a href="${search(v.title + en + ' official trailer')}" target="_blank" rel="noopener">▶ 官方预告(YouTube)</a><a href="${search(v.title + ' 第' + v.ep + '集')}" target="_blank" rel="noopener">▶ 第 ${v.ep} 集相关视频(YouTube)</a><a href="https://zh.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(v.title)}" target="_blank" rel="noopener">📚 维基百科</a></div>
        <p>想在这台电脑里直接播放:在 YouTube 复制视频链接,贴到上面的地址栏,按回车。${saved ? '<br><button id="lagain">⏯ 继续播放上次的视频</button>' : ''}</p>`;
      if ($('lagain')) $('lagain').onclick = () => go(saved);
    };
    $('lscr').querySelectorAll('[data-u]').forEach(b => b.onclick = () => { if (b.dataset.o) window.open(b.dataset.u, '_blank', 'noopener'); else go(b.dataset.u); });
    $('lurl').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go($('lurl').value); };
    $('lgo').onclick = () => go($('lurl').value); $('lout').onclick = () => { const u = normUrl($('lurl').value); if (u) window.open(u, '_blank', 'noopener'); };
    if (v) { $('lshow').onclick = show; show(); } else go('https://zh.m.wikipedia.org');
  }
  // 关掉卡片时去掉宽样式
  new MutationObserver(() => { if ($('card').hidden) $('cardin').classList.remove('wide'); }).observe($('card'), { attributes: true, attributeFilter: ['hidden'] });

  /* ---------------- 每帧 ---------------- */
  let last = performance.now(), acc = 0, lastFl = 1;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt;
    if (auto) autoStep(dt);
    const n = nearStairs(), b = $('stairbtn'); if (b) { b.hidden = !n; if (n) b.textContent = n === 'up' ? '⬆ 上楼' : '⬇ 下楼'; }
    const H = HS(); if (H && H.P.fl !== lastFl) { lastFl = H.P.fl; planFl = lastFl; }
    if (acc > 0.15) { acc = 0; draw(); }
    requestAnimationFrame(loop);
  }
  planUI(); requestAnimationFrame(loop);
  return { laptop, teleport, get planFl() { return planFl; } };
})();
