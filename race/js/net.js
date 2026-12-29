/**
 * race/js/net.js — 联网传输层(两种方式,同一套接口)
 *   ① WebSocket:连到「中转服务器」(server/relay.js),用房间号配对
 *   ② WebRTC   :点对点直连,不需要服务器;靠复制/粘贴“连接码”完成握手
 * 对外:Net.on(事件, 回调) / Net.send(对象) / Net.rtt / Net.slot
 *   事件:open({slot}) 双方都在线了 · msg(对象) · close() · peerleft()
 */
const Net = (function () {
  const H = {}, ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
  let conn = null, slot = 0, rtt = 80, pingTimer = 0, isOpen = false;
  const on = (t, f) => { (H[t] = H[t] || []).push(f); };
  const emit = (t, d) => { (H[t] || []).slice().forEach(f => { try { f(d); } catch (e) { console.error(e); } }); };
  function send(o) { if (conn && conn.ready()) { try { conn.send(JSON.stringify(o)); } catch (e) {} } }
  function raw(str) {
    let o; try { o = JSON.parse(str); } catch (e) { return; }
    if (o.t === 'ping') { send({ t: 'pong', ts: o.ts }); return; }
    if (o.t === 'pong') { const d = performance.now() - o.ts; rtt = rtt * 0.7 + d * 0.3; emit('rtt', rtt); return; }
    emit('msg', o);
  }
  function opened(sl) { if (isOpen) return; isOpen = true; slot = sl; clearInterval(pingTimer); pingTimer = setInterval(() => send({ t: 'ping', ts: performance.now() }), 1500); send({ t: 'ping', ts: performance.now() }); emit('open', { slot: sl }); }
  function closed() { if (!conn) return; isOpen = false; clearInterval(pingTimer); emit('close'); }
  function close() { try { conn && conn.close(); } catch (e) {} conn = null; isOpen = false; clearInterval(pingTimer); }

  // ---------- ① WebSocket 中转 ----------
  function connectWS(url, room) {
    close();
    return new Promise((res, rej) => {
      let ws, settled = false, sl = 0;
      try { ws = new WebSocket(url.replace(/\/+$/, '') + '/?room=' + encodeURIComponent(room)); } catch (e) { rej('服务器地址不对'); return; }
      conn = { send: s => ws.send(s), close: () => ws.close(), ready: () => ws.readyState === 1 };
      const fail = m => { if (!settled) { settled = true; rej(m); } };
      ws.onerror = () => fail('连不上服务器');
      ws.onclose = () => { fail('连接断开'); closed(); };
      ws.onmessage = e => {
        let o; try { o = JSON.parse(e.data); } catch (x) { return; }
        if (!o.srv) { raw(e.data); return; }
        if (o.srv === 'role') { sl = o.n; settled = true; res({ slot: o.n, waiting: o.n === 0 }); if (o.n > 0) opened(o.n); }
        else if (o.srv === 'peer') opened(sl);
        else if (o.srv === 'left') { isOpen = false; emit('peerleft'); }
        else if (o.srv === 'full') fail('房间已满');
      };
    });
  }

  // ---------- ② WebRTC 直连(连接码 = 压缩后的 SDP)----------
  async function enc(obj) {
    const s = JSON.stringify(obj);
    if (window.CompressionStream) {
      const st = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip')), buf = new Uint8Array(await new Response(st).arrayBuffer());
      let b = ''; buf.forEach(x => b += String.fromCharCode(x)); return 'z' + btoa(b);
    }
    return 'p' + btoa(unescape(encodeURIComponent(s)));
  }
  async function dec(code) {
    code = (code || '').replace(/\s+/g, '');
    if (code[0] === 'z') {
      const b = atob(code.slice(1)), buf = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) buf[i] = b.charCodeAt(i);
      const st = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')); return JSON.parse(await new Response(st).text());
    }
    return JSON.parse(decodeURIComponent(escape(atob(code.slice(1)))));
  }
  const iceDone = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r()); setTimeout(r, 4000); });
  let pc = null;
  function wireDC(dc, sl) {
    conn = { send: s => dc.send(s), close: () => { try { dc.close(); pc && pc.close(); } catch (e) {} }, ready: () => dc.readyState === 'open' };
    dc.onopen = () => opened(sl); dc.onmessage = e => raw(e.data); dc.onclose = () => { isOpen = false; emit('peerleft'); closed(); };
  }
  async function rtcHost() {                              // 房主:创建“邀请码”
    close(); pc = new RTCPeerConnection({ iceServers: ICE }); wireDC(pc.createDataChannel('race'), 0);
    await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc);
    return enc({ type: pc.localDescription.type, sdp: pc.localDescription.sdp });
  }
  async function rtcAccept(answerCode) { await pc.setRemoteDescription(await dec(answerCode)); }   // 房主:粘贴对方的“回复码”
  async function rtcJoin(offerCode) {                     // 加入者:粘贴“邀请码”,得到“回复码”
    close(); pc = new RTCPeerConnection({ iceServers: ICE }); pc.ondatachannel = e => wireDC(e.channel, 1);
    await pc.setRemoteDescription(await dec(offerCode)); await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc);
    return enc({ type: pc.localDescription.type, sdp: pc.localDescription.sdp });
  }
  return { on, send, close, connectWS, rtcHost, rtcAccept, rtcJoin, get rtt() { return rtt; }, get slot() { return slot; }, get open() { return isOpen; } };
})();
