const express = require('express');
const http = require('http');
const path = require('path');
const os = require('os');
const QRCode = require('qrcode');
const { Server } = require('socket.io');
const Room = require('./room');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { pingInterval: 10000, pingTimeout: 20000, maxHttpBufferSize: 2e6 });
const PUB = path.join(__dirname, '..', 'public');

app.disable('x-powered-by');
// art and fonts are immutable-ish (7d); code/pages always revalidate (ETag) so a redeploy reaches phones immediately
app.use(express.static(PUB, { extensions: ['html'], setHeaders: (res, fp) => { res.setHeader('Cache-Control', /[\\/](assets|fonts)[\\/]/.test(fp) ? 'public, max-age=604800' : 'no-cache'); } }));
app.get('/host', (req, res) => res.sendFile(path.join(PUB, 'host.html')));
app.get('/img/:code/:id', (req, res) => {
  const r = rooms.get(String(req.params.code).toUpperCase());
  const im = r && r.images.get(req.params.id);
  if (!im) return res.status(404).end();
  res.type(im.type).set('Cache-Control', 'public, max-age=86400').send(im.buf);
});
app.get('/healthz', (req, res) => res.json({ ok: true, rooms: rooms.size }));

function lanIp() {
  for (const list of Object.values(os.networkInterfaces())) for (const i of list || []) if (i.family === 'IPv4' && !i.internal) return i.address;
  return 'localhost';
}
function baseFrom(headers) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const proto = (headers['x-forwarded-proto'] || (/\.onrender\.com$/i.test((headers['x-forwarded-host'] || headers.host || '').split(',')[0].trim()) ? 'https' : 'http')).split(',')[0].trim();
  let host = (headers['x-forwarded-host'] || headers.host || 'localhost:' + PORT).split(',')[0].trim();
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host)) host = host.replace(/^(localhost|127\.0\.0\.1|\[::1\])/, lanIp());
  return proto + '://' + host;
}
app.get('/qr.svg', async (req, res) => {
  const code = String(req.query.room || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  const room = rooms.get(code);
  const url = room ? room.joinUrl : baseFrom(req.headers) + '/?room=' + code;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#12001f', light: '#ffffff' } });
  res.type('image/svg+xml').set('Cache-Control', 'no-store').send(svg);
});

const rooms = new Map();
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
function newCode() {
  for (let i = 0; i < 1000; i++) {
    let c = ''; for (let j = 0; j < 4; j++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)];
    if (!rooms.has(c)) return c;
  }
  throw new Error('no codes');
}
// Clean idle rooms
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    const hostConnected = io.sockets.adapter.rooms.get(code + ':host');
    if (!hostConnected && now - r.lastActivity > 1000 * 60 * 60 * 3) { r.destroy(); rooms.delete(code); }
  }
}, 60000).unref();

io.on('connection', (socket) => {
  let role = null; let room = null; let player = null;
  socket.on('host:hello', (msg = {}, ack) => {
    let r = msg.code && rooms.get(String(msg.code).toUpperCase());
    if (!(r && r.hostToken === msg.token)) {
      r = new Room(io, newCode(), baseFrom(socket.handshake.headers));
      rooms.set(r.code, r);
    }
    role = 'host'; room = r;
    socket.join(r.code + ':host');
    if (typeof ack === 'function') ack({ code: r.code, token: r.hostToken, joinUrl: r.joinUrl });
    r.update();
  });
  socket.on('host:action', (a) => { if (role === 'host' && room) room.hostAction(a); });
  socket.on('player:join', (msg = {}, ack) => {
    const code = String(msg.code || '').toUpperCase().trim();
    const r = rooms.get(code);
    if (!r) return typeof ack === 'function' && ack({ ok: false, error: 'No room with code ' + (code || '????') + '. Check the TV, genius.' });
    const res = r.join(socket, { name: msg.name, token: msg.token });
    if (res.ok) { role = 'player'; room = r; player = res.player; }
    if (typeof ack === 'function') ack(res.ok ? { ok: true, token: res.player.token, id: res.player.id, code } : res);
    if (res.ok) r.update();
  });
  socket.on('player:input', (data) => { if (role === 'player' && room && player) room.input(player, data); });
  socket.on('disconnect', () => { if (role === 'player' && room) room.disconnect(socket.id); });
});

server.listen(PORT, '0.0.0.0', () => console.log('Eitha Eitha\'s Box running on http://localhost:' + PORT + '  (TV: /host, phones: /)'));
module.exports = { app, server, rooms };
