#!/usr/bin/env node
/**
 * 赛车联网 · 中转服务器(零依赖,只用 Node 自带模块)
 * 作用:房间号就是三个英语单词(如 tiger-apple-moon),把一个人发来的消息原样转给同房间的其他人(最多 3 人)。不保存任何数据。
 * 启动:  node server/relay.js            (默认端口 8787,或用环境变量 PORT)
 * 客户端连接: ws://你的服务器:8787/?room=tiger-apple-moon    (https 页面必须用 wss://,由平台/反向代理提供 TLS)
 */
const http = require('http'), crypto = require('crypto');
const PORT = +process.env.PORT || 8787, GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', MAXMSG = 16384, MAXROOM = 3, IDLE = 30000;
const rooms = new Map();

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' });
  res.end(req.url.startsWith('/health') ? 'ok' : '赛车联网中转服务器运行中。请用 WebSocket 连接 /?room=房间号\n房间数:' + rooms.size + '\n');
});

function frame(text, op = 1) {                       // 服务器 → 客户端的帧不加掩码
  const p = Buffer.from(text), n = p.length; let h;
  if (n < 126) h = Buffer.from([0x80 | op, n]); else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); } else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, p]);
}
const say = (s, o) => { try { s.write(frame(JSON.stringify(o))); } catch (e) {} };

server.on('upgrade', (req, sock) => {
  const u = new URL(req.url, 'http://x'), room = (u.searchParams.get('room') || '').slice(0, 64), key = req.headers['sec-websocket-key'];
  if (!key || !room) { sock.destroy(); return; }
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + GUID).digest('base64') + '\r\n\r\n');
  sock.setNoDelay(true);
  const list = rooms.get(room) || []; rooms.set(room, list);
  if (list.length >= MAXROOM) { say(sock, { srv: 'full' }); sock.end(frame('', 8)); return; }
  const me = { sock, n: list.length, at: Date.now() }; list.push(me);
  say(sock, { srv: 'role', n: me.n }); list.forEach(o => o !== me && say(o.sock, { srv: 'peer' }));
  let buf = Buffer.alloc(0), alive = true;
  const bye = () => {
    if (!alive) return; alive = false; const l = rooms.get(room) || [], i = l.indexOf(me); if (i >= 0) l.splice(i, 1);
    l.forEach(o => say(o.sock, { srv: 'left' })); if (!l.length) rooms.delete(room);
  };
  sock.on('data', d => {
    me.at = Date.now();
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 2) {
      const op = buf[0] & 15, masked = !!(buf[1] & 128); let len = buf[1] & 127, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (len > MAXMSG) { sock.destroy(); return; }
      if (buf.length < off + (masked ? 4 : 0) + len) return;
      let payload = buf.subarray(off + (masked ? 4 : 0), off + (masked ? 4 : 0) + len);
      if (masked) { const m = buf.subarray(off, off + 4); payload = Buffer.from(payload.map((b, i) => b ^ m[i & 3])); }
      buf = buf.subarray(off + (masked ? 4 : 0) + len);
      if (op === 8) { sock.end(frame('', 8)); bye(); return; }
      if (op === 9) { sock.write(frame(payload.toString(), 10)); continue; }
      if (op === 1) { const t = payload.toString(); (rooms.get(room) || []).forEach(o => o !== me && o.sock.write(frame(t))); }
    }
  });
  sock.on('close', bye); sock.on('error', bye);
});
// 30 秒没有任何消息的连接(手机锁屏、断网)清掉,空出位置
setInterval(() => rooms.forEach(l => l.slice().forEach(o => { if (Date.now() - o.at > IDLE) o.sock.destroy(); })), 5000);
server.listen(PORT, () => console.log('赛车联网中转服务器已启动,端口 ' + PORT));
