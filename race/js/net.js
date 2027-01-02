/**
 * race/js/net.js — 三人联网(没有界面;界面在 online.js)
 * 依赖:words.js(连接码)。提供(全局):Net
 *
 * 【怎么连上】三个人先在同一条“总线”上碰头,再两两之间用 WebRTC 直连;直连打不通的那一对,状态包改走总线中转。
 *   总线有三种,接口一样 { send(文字, 走哪条), close() }:
 *     mqtt  公共 MQTT 消息服务器(默认;同时连几家,有一家通就行)。房间 = 三个单词算出来的频道号,内容用单词算出的密钥加密(AES-GCM)
 *     ws    自己的中转服务器(server/relay.js),房间号 = 三个单词
 *     code  不用任何服务器:复制粘贴长码,别人都直接连到房主,房主帮忙转发
 * 【房间】房主(slot 0)记着谁在房间里,每 2.5 秒广播一次名单;客人每 2.5 秒报到一次(带上自己的驾驶员和赛车)。
 * 【消息】{ f 谁发的, n 序号(去重,内容里不要再用 n), to 给谁(可省), k 种类, … };局号用 r
 *   join 报到 | room 名单 | full 满了 | bye 离开 | sdp 直连握手 | ping / pong 延迟和时钟差 | start / ok / go 开赛 | 其他(s 状态、w 单词牌、quit 退赛)交给上层
 *
 * 接口:Net.on(事件, 回调);Net.create(码, 我) / Net.join(码, 我)(我 = { name, driver, car });Net.update(我);Net.setup({ planet, track });
 *   Net.start() 房主开赛;Net.send(消息) 可靠地发给所有人;Net.fast(消息) 比赛状态(丢了不补);Net.leave()
 *   Net.codeHost() / codeJoin(长码) / codeAccept(长码) 备用的长码方式
 * 事件:room(名单变了) status({ text, bad }) go({ planet, track, slot, peers }) msg(消息, 发送者) left(玩家) back(玩家) closed(原因)
 * 网址参数 ?mq=ws://localhost:1884 可以换成别的 MQTT 服务器(测试用,逗号隔开几个)
 */
const Net = (() => {
  const MAX = 3, VER = 3, HB = 2500, LOST = 9500;
  const q = new URLSearchParams(location.search), BROKERS = q.get('mq') ? q.get('mq').split(',') : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302', 'stun:stun.miwifi.com:3478'] }];
  const H = {}, on = (t, f) => { (H[t] = H[t] || []).push(f); }, emit = (t, a, b) => (H[t] || []).forEach(f => { try { f(a, b); } catch (e) { console.error(e); } }), now = () => performance.now(), rid = () => Math.random().toString(36).slice(2, 10);
  let S = null;                                        // 当前房间;null = 没联网

  /* ==================== 总线一:公共 MQTT 服务器 ==================== */
  /** 三个单词 → 频道号和密钥(多算几万次,别人很难反推单词) */
  async function derive(code) { const te = new TextEncoder(), k = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('timespace-race-v' + VER), iterations: 60000 }, k, 384)); return { topic: 'timespace-race/' + [...b.slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) }; }
  /** 最小的 MQTT 3.1.1 客户端:只会 连接、订阅一个频道、收发 QoS 0 消息、心跳 */
  function mqtt(url, topic, got, state) {
    const te = new TextEncoder(), str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, pkt = (h, body) => { const o = [h]; let n = body.length; do { let b = n & 127; n >>= 7; if (n) b |= 128; o.push(b); } while (n); const r = new Uint8Array(o.length + body.length); r.set(o); r.set(body, o.length); return r; };
    let ws = null, ok = false, dead = false, wait = 1500, ping = 0, buf = new Uint8Array(0), slow = 0;
    function open() {
      if (dead) return; try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return again(); } ws.binaryType = 'arraybuffer'; buf = new Uint8Array(0); const me = ws; slow = setTimeout(() => { if (!ok) me.close(); }, 9000);
      ws.onopen = () => ws.send(pkt(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('tsr' + rid() + rid())]));
      ws.onmessage = e => { const d = new Uint8Array(e.data), b = new Uint8Array(buf.length + d.length); b.set(buf); b.set(d, buf.length); buf = b; parse(); };
      ws.onclose = () => { if (me !== ws) return; clearInterval(ping); clearTimeout(slow); const was = ok; ok = false; if (was) state(); again(); }; ws.onerror = () => {};
    }
    function again() { if (!dead) { setTimeout(open, wait); wait = Math.min(15000, wait * 1.8); } }
    function parse() {
      for (;;) {
        if (buf.length < 2) return; let n = 0, m = 1, i = 1, b; do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128 && i < 5); if (buf.length < i + n) return; const t = buf[0] >> 4, qos = buf[0] >> 1 & 3, p = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (t === 2) { if (p[1] !== 0) { ws.close(); return; } ws.send(pkt(0x82, [0, 1, ...str(topic), 0])); } else if (t === 9) { if (p[2] & 128) { ws.close(); return; } ok = true; wait = 1500; clearTimeout(slow); ping = setInterval(() => { try { ws.send(new Uint8Array([0xc0, 0])); } catch (e) {} }, 20000); state(); }
        else if (t === 3) { const l = (p[0] << 8) + p[1]; got(p.slice(2 + l + (qos ? 2 : 0))); }
      }
    }
    open(); return { get ok() { return ok; }, pub(d) { if (!ok || ws.bufferedAmount > 60000) return; const h = str(topic), b = new Uint8Array(h.length + d.length); b.set(h); b.set(d, h.length); try { ws.send(pkt(0x30, b)); } catch (e) {} }, close() { dead = true; clearInterval(ping); clearTimeout(slow); try { ws && ws.close(); } catch (e) {} } };
  }
  async function busMqtt(code, got, state) {
    if (!(window.crypto && crypto.subtle)) throw '这个网页不是 https,浏览器不允许加密联网'; const K = await derive(code), te = new TextEncoder(), td = new TextDecoder(), C = [];
    BROKERS.forEach((url, i) => { C.push(mqtt(url, K.topic, async d => { if (d.length < 29 || d.length > 20000) return; try { got(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, K.key, d.slice(12))), i); } catch (e) {} }, () => state(C.filter(c => c.ok).length))); });
    return { kind: 'mqtt', async send(s, via) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, K.key, te.encode(s))), d = new Uint8Array(12 + ct.length); d.set(iv); d.set(ct, 12); if (via != null && C[via] && C[via].ok) C[via].pub(d); else C.forEach(c => c.pub(d)); }, close() { C.forEach(c => c.close()); } };
  }

  /* ==================== 总线二:自己的中转服务器 ==================== */
  async function busWs(url, code, got, state) {
    let ws = null, dead = false, wait = 1000, full = false; const open = () => { if (dead) return; try { ws = new WebSocket(url.replace(/\/+$/, '') + '/?room=' + encodeURIComponent(code)); } catch (e) { emit('status', { text: '服务器地址不对', bad: true }); return; } ws.onopen = () => { wait = 1000; state(1); }; ws.onmessage = e => { if (typeof e.data !== 'string') return; if (e.data.startsWith('{"srv"')) { if (e.data.includes('"full"') && !full) { full = true; emit('status', { text: '服务器说这个房间已经满了', bad: true }); } return; } got(e.data, 0); }; ws.onclose = () => { state(0); if (!dead) { setTimeout(open, wait); wait = Math.min(10000, wait * 1.8); } }; }; open();
    return { kind: 'ws', send(s) { if (ws && ws.readyState === 1) ws.send(s); }, close() { dead = true; try { ws.close(); } catch (e) {} } };
  }

  /* ==================== 总线三:长码直连(不用服务器)==================== */
  async function enc(o) { const s = JSON.stringify(o); if (window.CompressionStream) { const b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let t = ''; b.forEach(x => { t += String.fromCharCode(x); }); return 'z' + btoa(t); } return 'p' + btoa(unescape(encodeURIComponent(s))); }
  async function dec(c) { c = (c || '').replace(/\s+/g, ''); if (c[0] === 'z') { const b = atob(c.slice(1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); } return JSON.parse(decodeURIComponent(escape(atob(c.slice(1))))); }
  const iceDone = (pc, ms) => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r()); setTimeout(r, ms); });
  const CODE = { pcs: new Map(), dcs: new Set() };
  function codeBus() { return { kind: 'code', send(s, via, except) { CODE.dcs.forEach(d => { if (d !== except && d.readyState === 'open') try { d.send(s); } catch (e) {} }); }, close() { CODE.pcs.forEach(p => p.close()); CODE.pcs.clear(); CODE.dcs.clear(); } }; }
  function codeWire(dc) { dc.onopen = () => { CODE.dcs.add(dc); emit('status', { text: '已经接通' }); if (S) tick(); }; dc.onclose = () => CODE.dcs.delete(dc); dc.onmessage = e => { if (!S) return; if (S.host) S.bus.send(e.data, null, dc); got(e.data, 0); }; }
  /** 房主:为一位朋友生成邀请码(最多两次,每人一段) */
  async function codeHost(me) { if (!S || S.bus.kind !== 'code') { leave(); begin(codeBus(), 'code', true, me); } const pc = new RTCPeerConnection({ iceServers: ICE }), id = rid(); CODE.pcs.set(id, pc); codeWire(pc.createDataChannel('race')); await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc, 4000); return enc({ id, d: pc.localDescription }); }
  async function codeAccept(c) { const o = await dec(c), pc = CODE.pcs.get(o.id); if (!pc) throw '这段回复码不是对应现在的邀请码'; await pc.setRemoteDescription(o.d); }
  async function codeJoin(c, me) { const o = await dec(c); leave(); begin(codeBus(), 'code', false, me); const pc = new RTCPeerConnection({ iceServers: ICE }); CODE.pcs.set(o.id, pc); pc.ondatachannel = e => codeWire(e.channel); await pc.setRemoteDescription(o.d); await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc, 4000); return enc({ id: o.id, d: pc.localDescription }); }

  /* ==================== 房间 ==================== */
  function begin(bus, code, host, me) {
    S = { bus, code, host, id: rid(), n: 0, me: Object.assign({}, me), list: [], setup: null, seen: new Set(), heard: {}, via: {}, slots: {}, links: {}, t0: now(), roomAt: 0, race: null, up: 0, in: host, full: false }; if (host) S.list = [Object.assign({ id: S.id, slot: 0 }, S.me)]; S.timer = setInterval(tick, 500); S.beat = 0; S.fastAt = 0; emit('room');
  }
  async function enterRoom(code, me, host, url) {
    leave(); const token = S0 = {}; emit('status', { text: '正在连接…' }); let up = 0; const st = n => { up = n; if (S) { S.up = n; if (n) tick(true); emit('room'); } }, rx = (s, via) => { if (S) got(s, via); };
    const bus = await (url ? busWs(url, code, rx, st) : busMqtt(code, rx, st)); if (token !== S0) { bus.close(); return; } begin(bus, code, host, me); S.up = up; if (up) tick(true); }
  let S0 = null;
  const other = () => S.list.filter(p => p.id !== S.id), player = id => S && S.list.find(p => p.id === id), hostId = () => { const h = S.list.find(p => p.slot === 0); return h && h.id; };
  function wrap(m) { return JSON.stringify(Object.assign({}, m, { f: S.id, n: ++S.n })); }
  /** 走总线发(握手、名单这些) */
  const shout = m => S.bus.send(wrap(m));
  /** 可靠地发给所有人:直连的走直连,其余走总线 */
  function send(m) { if (!S) return; const s = wrap(m); let need = false; other().forEach(p => { const l = S.links[p.id]; if (l && l.open) try { l.ctl.send(s); return; } catch (e) {} need = true; }); if (need) S.bus.send(s); }
  /** 比赛状态:直连每次都发;走中转的每秒最多 9 次(对公共服务器客气一点) */
  function fast(m) { if (!S) return; const s = wrap(m), slow = []; other().forEach(p => { const l = S.links[p.id]; if (l && l.open) { try { if (l.st.readyState === 'open' && l.st.bufferedAmount < 4000) l.st.send(s); return; } catch (e) {} } slow.push(p.id); }); if (slow.length && (S.bus.kind === 'code' || now() - S.fastAt > 110)) { S.fastAt = now(); S.bus.send(s, slow.length === 1 ? S.via[slow[0]] : null); } }
  function tick(force) {
    if (!S) return; const t = now(); S.beat -= 500; if (S.beat > 0 && force !== true) return check(t); S.beat = HB;
    if (S.host) shout({ k: 'room', v: VER, list: S.list, setup: S.setup, busy: !!S.race }); else shout(Object.assign({ k: 'join', v: VER }, S.me)); other().forEach(p => pingTo(p.id)); check(t);
  }
  function check(t) {
    if (S.host) { const gone = S.list.filter(p => p.slot && t - (S.heard[p.id] || t) > LOST); gone.forEach(p => drop(p)); }
    else if (!S.in && t - S.t0 > 11000 && !S.warned) { S.warned = true; emit('status', { text: S.bus.kind === 'code' ? '还没接通:请确认房主已经贴上回复码' : S.up ? '还没找到房间:请确认三个单词没打错,房主的页面开着' : '连不上消息服务器:请换个网络,或者用下面的其他方式', bad: true }); }
    else if (S.in && t - S.roomAt > LOST && !S.hostLost) { S.hostLost = true; emit('status', { text: '房主断线了,等他回来…', bad: true }); const h = S.list.find(p => p.slot === 0); if (h) emit('left', h); }
    if (S && S.host && !S.up && S.bus.kind !== 'code' && t - S.t0 > 11000 && !S.warned) { S.warned = true; emit('status', { text: '连不上消息服务器:请换个网络,或者用下面的其他方式', bad: true }); }
  }
  function drop(p) { S.list = S.list.filter(x => x.id !== p.id); cutLink(p.id); emit('left', p); emit('room'); if (S.host) shout({ k: 'room', v: VER, list: S.list, setup: S.setup, busy: !!S.race }); }
  function got(s, via) {
    let m; try { m = JSON.parse(s); } catch (e) { return; } if (!S || !m || typeof m !== 'object' || typeof m.f !== 'string' || m.f === S.id || (m.to && m.to !== S.id)) return; const key = m.f + m.n; if (S.seen.has(key)) return; S.seen.add(key); if (S.seen.size > 900) S.seen = new Set([...S.seen].slice(-400)); S.heard[m.f] = now(); if (via != null && via >= 0) S.via[m.f] = via;
    const h = ON[m.k]; if (h) h(m); else if (player(m.f)) emit('msg', m, player(m.f));
  }
  const clean = m => ({ name: String(m.name || '').slice(0, 12), driver: String(m.driver || '').slice(0, 20), car: String(m.car || '').slice(0, 20) }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ON = {
    join(m) {
      if (!S.host) return; if (m.v !== VER) { shout({ k: 'full', to: m.f, why: 'ver' }); return; } const i = clean(m), p = player(m.f); if (p) { if (!same(clean(p), i)) { Object.assign(p, i); emit('room'); tick(true); } return; }
      const used = S.list.map(x => x.slot), keep = S.slots[m.f], free = keep && !used.includes(keep) ? keep : [1, 2].find(n => !used.includes(n)); if (!free) { shout({ k: 'full', to: m.f }); return; } S.slots[m.f] = free; const np = Object.assign({ id: m.f, slot: free }, i); S.list.push(np); S.list.sort((a, b) => a.slot - b.slot); emit(S.race ? 'back' : 'joined', np); emit('room'); tick(true);
    },
    room(m) {
      if (S.host) { if (m.list && m.list[0] && m.list[0].id === m.f && S.bus.kind !== 'code') { leave(); emit('closed', 'taken'); } return; } if (!Array.isArray(m.list)) return; S.roomAt = now(); const list = m.list.slice(0, MAX).map(p => Object.assign({ id: String(p.id), slot: p.slot | 0 }, clean(p))), mine = list.find(p => p.id === S.id); if (!mine) { if (S.in) { S.in = false; S.t0 = now(); tick(true); } return; }
      if (S.hostLost) { S.hostLost = false; emit('status', { text: '房主回来了' }); const h = list.find(p => p.slot === 0); if (h) emit('back', h); } const old = S.list, first = !S.in; S.in = true; S.warned = false; old.filter(p => p.id !== S.id && !list.some(x => x.id === p.id)).forEach(p => { cutLink(p.id); emit('left', p); }); const ch = first || !same(old, list) || !same(S.setup, m.setup); S.list = list; S.setup = m.setup; if (ch) emit('room'); list.forEach(p => { if (p.id !== S.id) makeLink(p.id); });
    },
    full(m) { if (S.host || S.in || S.full) return; S.full = true; const w = m.why === 'ver' ? 'ver' : 'full'; leave(); emit('closed', w); },
    bye(m) { const p = player(m.f); if (!p) return; if (S.host) drop(p); else if (p.slot === 0) { emit('left', p); leave(); emit('closed', 'host'); } },
    ping(m) { reply(m.f, { k: 'pong', ts: m.ts, now: now() }); makeLink(m.f); },
    pong(m) { const l = linkOf(m.f), rtt = now() - m.ts; l.rtt = l.rtt ? l.rtt * 0.7 + rtt * 0.3 : rtt; if (!l.best || rtt < l.best + 4) { l.best = l.best ? Math.min(l.best, rtt) : rtt; l.off = m.now + rtt / 2 - now(); } else l.best += 1.5; emit('rtt'); },
    sdp(m) { onSdp(m); },
    start(m) { if (S.host || m.f !== hostId()) return; S.race = { r: m.r, planet: m.planet, track: m.track }; reply(m.f, { k: 'ok', r: m.r }); },
    ok(m) { if (S.host && S.race && S.race.r === m.r && S.race.wait) S.race.wait.delete(m.f); },
    go(m) { if (S.host || m.f !== hostId() || !Array.isArray(m.list)) return; if (S.gone === m.r) return; S.gone = m.r; const r = S.race && S.race.r === m.r ? S.race : m; if (!m.list.some(p => p.id === S.id)) return; const l = linkOf(m.f), at = l.off == null ? now() + 600 : m.at - l.off; S.race = { r: m.r }; fire(m, r, Math.max(0, Math.min(3000, at - now()))); }
  };
  /** 回给某一个人 */
  function reply(id, m) { const s = wrap(Object.assign({ to: id }, m)), l = S.links[id]; if (l && l.open) try { l.ctl.send(s); return; } catch (e) {} S.bus.send(s, S.via[id]); }
  function pingTo(id) { reply(id, { k: 'ping', ts: now() }); }
  function fire(m, r, ms) { const mine = m.list.find(p => p.id === S.id), o = { planet: m.planet || r.planet, track: m.track || r.track, slot: mine.slot, name: mine.name, peers: m.list.filter(p => p.id !== S.id).map(p => Object.assign({ id: p.id, slot: p.slot | 0 }, clean(p))) }, me = S; setTimeout(() => { if (S === me) emit('go', o); }, ms); }
  /** 房主开赛:先发地点和赛道,等每个人答应,再约好同一时刻一起倒计时(时钟差用 ping 量出来) */
  function start() {
    if (!S || !S.host || S.list.length < 2) return false; const no = Date.now() % 1e9, R = S.race = Object.assign({ r: no, wait: new Set(other().map(p => p.id)) }, S.setup), me = S; let k = 0;
    (function again() { if (S !== me || S.race !== R) return; if (R.wait.size && k++ < 9) { send({ k: 'start', r: no, planet: R.planet, track: R.track }); setTimeout(again, k < 3 ? 250 : 700); return; } const list = S.list.filter(p => !R.wait.has(p.id)); if (list.length < 2) { S.race = null; emit('status', { text: '朋友没有回应,请再点一次', bad: true }); emit('room'); return; } const slow = Math.max(...other().map(p => linkOf(p.id).rtt || 200)), at = now() + 500 + Math.min(900, slow * 1.5), g = { k: 'go', r: no, at, planet: R.planet, track: R.track, list }; send(g); setTimeout(() => S === me && send(g), 180); setTimeout(() => S === me && send(g), 420); fire(g, R, at - now()); })(); return true;
  }

  /* ==================== 两两直连(WebRTC)==================== */
  const linkOf = id => S.links[id] || (S.links[id] = { id, open: false, tries: 0, pc: null }); function cutLink(id) { const l = S && S.links[id]; if (!l) return; delete S.links[id]; clearTimeout(l.timer); try { l.pc && l.pc.close(); } catch (e) {} }
  /** id 小的一方发起;九秒没通就再试一次,两次都不通就一直走中转 */
  function makeLink(id) { if (S.bus.kind === 'code' || !player(id) || !window.RTCPeerConnection) return; const l = linkOf(id); if (l.pc || l.open || l.tries >= 2 || S.id > id) return; l.tries++; const pc = newPc(l), a = l.tries; (async () => { await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc, 1800); if (S && l.pc === pc) S.bus.send(wrap({ k: 'sdp', to: id, a, d: { type: 'offer', sdp: pc.localDescription.sdp } })); })().catch(() => {}); }
  function newPc(l) {
    try { l.pc && l.pc.close(); } catch (e) {} const pc = l.pc = new RTCPeerConnection({ iceServers: ICE }), me = S; l.open = false; l.ctl = pc.createDataChannel('ctl', { negotiated: true, id: 0 }); l.st = pc.createDataChannel('st', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    l.ctl.onopen = () => { if (l.pc !== pc || S !== me) return; l.open = true; l.best = 0; clearTimeout(l.timer); for (let i = 0; i < 4; i++) setTimeout(() => S === me && l.open && pingTo(l.id), i * 120); emit('room'); }; l.ctl.onmessage = l.st.onmessage = e => { if (S === me) got(e.data, null); }; const down = () => { if (l.pc !== pc || S !== me) return; const was = l.open; l.open = false; l.pc = null; try { pc.close(); } catch (e) {} if (was) l.tries = 0; emit('room'); }; l.ctl.onclose = down; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') down(); };
    clearTimeout(l.timer); l.timer = setTimeout(() => { if (!l.open) down(); }, 9000); return pc;
  }
  async function onSdp(m) { const d = m.d || {}; if (S.bus.kind === 'code' || (!player(m.f) && S.in)) return; const l = linkOf(m.f); try { if (d.type === 'offer') { const pc = newPc(l); await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc, 1800); if (S && l.pc === pc) S.bus.send(wrap({ k: 'sdp', to: m.f, a: m.a, d: { type: 'answer', sdp: pc.localDescription.sdp } })); } else if (d.type === 'answer' && l.pc && l.tries === m.a && l.pc.signalingState === 'have-local-offer') await l.pc.setRemoteDescription(d); } catch (e) {} }

  function leave() { S0 = null; if (!S) return; const o = S; try { const s = wrap({ k: 'bye' }); Object.values(o.links).forEach(l => { if (l.open) try { l.ctl.send(s); } catch (e) {} }); o.bus.send(s); } catch (e) {} S = null; clearInterval(o.timer); setTimeout(() => { Object.values(o.links).forEach(l => { clearTimeout(l.timer); try { l.pc && l.pc.close(); } catch (e) {} }); o.bus.close(); }, 300); emit('room'); }
  addEventListener('pagehide', () => leave());
  return {
    on, send, fast, leave, start, codeHost, codeJoin, codeAccept, MAX, create: (code, me, url) => enterRoom(code, me, true, url), join: (code, me, url) => enterRoom(code, me, false, url),
    update(me) { if (!S) return; S.me = Object.assign({}, me); if (S.host) { Object.assign(S.list[0], clean(me)); emit('room'); } tick(true); }, setup(o) { if (!S || !S.host || same(S.setup, o)) return; S.setup = o; emit('room'); tick(true); },
    /** 这一局结束了,可以再开 */
    over() { if (S) { S.race = null; emit('room'); } },
    get active() { return !!S; }, get state() { return S && { host: S.host, in: S.in, code: S.code, kind: S.bus.kind, up: S.up, id: S.id, setup: S.setup, racing: !!S.race, list: S.list.map(p => { const l = S.links[p.id] || {}; return Object.assign({ me: p.id === S.id, direct: !!l.open || S.bus.kind === 'code', rtt: l.rtt ? Math.round(l.rtt) : 0 }, p); }) }; }
  };
})();
