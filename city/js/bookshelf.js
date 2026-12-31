/**
 * city/js/bookshelf.js — 书架界面:按类别挑书、拿下来看介绍、让机器人读(住宅和公寓共用)
 * 依赖:js/books.js(CityBooks)、js/house-content.js(朗读)、css/bookshelf.css
 * 全局 Bookshelf:
 *   open({ city, ui: 'zh'|'ja'|'en', robots: [{ name, read(book) }], onTake(book), onBack(book), onClose })   打开书架
 *   show(book)   直接看某一本(先 open)      close()      isOpen()
 */
const Bookshelf = (function () {
  const $ = id => document.getElementById(id), KEYS = ['lit', 'bio', 'biz', 'home'];
  const TX = {
    zh: { head: '{c}书房的书架', take: '点一本书,把它拿下来看', back: '← 放回书架', toc: '📑 主要内容', pre: '📝 简介', rev: '⭐ 评价', inf: '🌍 影响', say: '🔊 朗读简介', loc: '🔊 {l}', robot: '🤖 让{r}读', own: '本站编写的小册子', note: '介绍是本站写的概括,不是原书摘抄。', local: '当地语言的介绍' },
    ja: { head: '{c}の書斎の本棚', take: '読みたい本をタップして取り出す', back: '← 本棚に戻す', toc: '📑 おもな内容', pre: '📝 紹介', rev: '⭐ 評価', inf: '🌍 影響', say: '🔊 紹介を読む(中国語)', loc: '🔊 {l}', robot: '🤖 {r}に読んでもらう', own: 'このサイトで作った小冊子', note: '紹介はこのサイトで書いた要約です(中国語)。', local: '現地の言葉での紹介' },
    en: { head: 'Study bookshelf — {c}', take: 'Tap a book to take it off the shelf', back: '← Put it back', toc: '📑 Contents', pre: '📝 About', rev: '⭐ Reviews', inf: '🌍 Impact', say: '🔊 Read aloud (Chinese)', loc: '🔊 {l}', robot: '🤖 Ask {r} to read', own: 'Booklet written for this site', note: 'Summaries are our own words (in Chinese), not extracts.', local: 'In the local language' }
  };
  const LN = { zh: '中文', ja: '日本語', en: 'English', nl: 'Nederlands', fr: 'Français' };
  let O = null, el = null, cur = null, kind = 'lit', t = TX.zh;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cover = (b, big) => `<span class="cv${big ? ' big' : ''}" style="background:${b.c};color:${b.f}"><b>${esc(CityBooks.title(b, O.ui))}</b>${b.z && b.z !== b.t ? `<i>${esc(O.ui === 'zh' ? b.t : b.z)}</i>` : ''}<small>${b.own ? '' : esc(b.a)}</small></span>`;
  function open(o) {
    O = o; t = TX[o.ui] || TX.zh; cur = null; if (!el) { el = document.createElement('div'); el.id = 'bks'; document.body.appendChild(el); el.addEventListener('click', e => { if (e.target === el) close(); }); }
    el.hidden = false; const L = CityBooks.of(o.city); if (!L.some(b => b.k === kind)) kind = 'lit'; list();
  }
  function list() {
    const L = CityBooks.of(O.city), i = { zh: 1, ja: 2, en: 3 }[O.ui] || 1;
    el.innerHTML = `<div class="bx"><div class="bh"><h3>📚 ${t.head.replace('{c}', O.name)}</h3><button class="bclose">✕</button></div>
      <div class="bt">${KEYS.filter(k => L.some(b => b.k === k)).map(k => `<button data-k="${k}" class="${k === kind ? 'on' : ''}">${CityBooks.KINDS[k][0]} ${CityBooks.KINDS[k][i]} <small>${L.filter(b => b.k === k).length}</small></button>`).join('')}</div>
      <p class="bn">${t.take}</p><div class="bl">${L.filter(b => b.k === kind).map(b => `<button data-b="${b.id}">${cover(b)}</button>`).join('')}</div></div>`;
    el.querySelector('.bclose').onclick = close; el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; list(); });
    el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => show(L.find(x => x.id === b.dataset.b)));
  }
  /** 拿下一本书 */
  function show(b) {
    if (cur && cur !== b && O.onBack) O.onBack(cur); cur = b; kind = b.k; if (O.onTake) O.onTake(b); const ll = HouseContent.loc().lang, i = { zh: 1, ja: 2, en: 3 }[O.ui] || 1;
    el.innerHTML = `<div class="bx"><div class="bh"><button class="bback">${t.back}</button><button class="bclose">✕</button></div>
      <div class="bd">${cover(b, true)}<div class="bi"><h3>${esc(CityBooks.title(b, O.ui))}</h3>${b.z && b.z !== b.t ? `<p class="bo">${esc(O.ui === 'zh' ? b.t : b.z)}</p>` : ''}
        <p class="ba">${CityBooks.KINDS[b.k][0]} ${CityBooks.KINDS[b.k][i]} · ${b.own ? t.own : esc(b.a) + ' · ' + CityBooks.year(b)}</p>
        <h4>${t.pre}</h4><p>${esc(b.pre)}</p>${b.say ? `<p class="bs"><b>${LN[ll]}:</b>${b.say.map(esc).join(ll === 'ja' ? '' : ' ')}</p>` : ''}<h4>${t.toc}</h4><ol>${b.toc.map(x => `<li>${esc(x)}</li>`).join('')}</ol><h4>${t.rev}</h4><p>${esc(b.rev)}</p><h4>${t.inf}</h4><p>${esc(b.inf)}</p></div></div>
      <div class="bf">${(O.robots || []).map((r, k) => `<button class="br" data-r="${k}">${t.robot.replace('{r}', r.name)}</button>`).join('')}${b.say || b.cn ? `<button data-s="zh">${t.say}</button>` : ''}${!b.cn ? `<button data-s="${ll}">${t.loc.replace('{l}', LN[ll])}</button>` : ''}<small>${t.note}</small></div></div>`;
    el.querySelector('.bclose').onclick = close; el.querySelector('.bback').onclick = () => { stop(); if (O.onBack) O.onBack(b); cur = null; list(); };
    el.querySelectorAll('[data-s]').forEach(x => x.onclick = () => HouseContent.speak(x.dataset.s === 'zh' ? b.pre : (b.say || [b.pre]).join(' '), 1, x.dataset.s));
    el.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { const r = O.robots[+x.dataset.r]; stop(); hide(); r.read(b); });
  }
  const stop = () => { try { speechSynthesis.cancel(); } catch (e) {} };
  function hide() { if (!el || el.hidden) return; el.hidden = true; const c = cur; cur = null; if (c && O.onBack) O.onBack(c); if (O.onClose) O.onClose(); }
  function close() { stop(); hide(); }
  addEventListener('keydown', e => { if (el && !el.hidden) { if (e.key === 'Escape') close(); e.stopImmediatePropagation(); } }, true);
  return { open, show, close, isOpen: () => !!el && !el.hidden, get book() { return cur; } };
})();
