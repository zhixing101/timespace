/* ============================================================
 * h-launch.js — 首页“未来太空发射任务”入口:显示下一次发射与倒计时,点击进入 launches/
 * 依赖:h-i18n.js, launches/data.js(SNAP, RAW);若发射页已取得更新的计划(localStorage),优先使用
 * ============================================================ */
(() => {
  const el = document.getElementById('goLaunch'), box = el.querySelector('.gl2'), EXACT = /^[SIh]$/; let list = [];
  try { list = RAW.split('\n').map(x => { const f = x.split('|'); return { rocket: f[1], name: f[2], net: Date.parse(f[3]), prec: f[6], st: f[7] }; }); } catch (e) {}
  try { const c = JSON.parse(localStorage.getItem('ts-launches-1') || 'null'); if (c && c.at > Date.parse(SNAP) && c.list.length > 20) list = c.list; } catch (e) {}
  list = list.filter(l => EXACT.test(l.prec) && !/Success|Failure|Hold/i.test(l.st)).sort((a, b) => a.net - b.net);
  function draw() {
    const now = Date.now(), l = list.find(x => x.net > now); if (!l) { box.textContent = tr('launchAll'); return; }
    const s = Math.floor((l.net - now) / 1000), d = Math.floor(s / 86400), hms = [s / 3600 % 24, s / 60 % 60, s % 60].map(v => P2(Math.floor(v))).join(':');
    const nm = /unknown/i.test(l.name) ? '' : ' · ' + l.name; box.textContent = `${tr('launchNext')} ${l.rocket}${nm} · T-${d ? d + tr('launchDay') : ''}${hms}`;
  }
  draw(); setInterval(draw, 1000); onLang(draw);
})();
