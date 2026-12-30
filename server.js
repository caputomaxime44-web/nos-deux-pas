// À deux pas — le petit serveur : fichiers, temps réel, photos chiffrées, notifications.
// Il ne voit jamais le contenu : tout arrive déjà chiffré par les téléphones.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import webpush from 'web-push';
import { TABLES, DEPOT_MAX, boite, inscrire, musique, FAMILLE, abonnement, echus, frein, noter, veut } from './relais.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(HERE, 'public');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', ico: 'image/x-icon' };
const ROOM = /^[0-9a-f]{32}$/, ID = /^[\w:.\-]{1,80}$/, COL = /^[a-z]{2,16}$/;
const MB = 1024 * 1024;

export function createServer({ dataDir = process.env.DATA_DIR || path.join(HERE, 'data'), maxRooms = +process.env.MAX_ROOMS || 500, roomMb = +process.env.ROOM_MB || 2000, history = 400 } = {}) {
  fs.mkdirSync(path.join(dataDir, 'blobs'), { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'a-deux-pas.db'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;
    CREATE TABLE IF NOT EXISTS recs(room TEXT, col TEXT, id TEXT, at INTEGER, rev INTEGER, d TEXT, PRIMARY KEY(room,col,id)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS recs_rev ON recs(room, rev);
    CREATE INDEX IF NOT EXISTS recs_at ON recs(room, col, at);
    CREATE TABLE IF NOT EXISTS rooms(room TEXT PRIMARY KEY, rev INTEGER, created INTEGER) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS blobs(room TEXT, id TEXT, size INTEGER, at INTEGER, PRIMARY KEY(room,id)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS push(endpoint TEXT PRIMARY KEY, room TEXT, who TEXT, sub TEXT) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;${TABLES}`);
  const q = (s) => db.prepare(s), pret = new Map(), tot = (s) => { if (!pret.has(s)) pret.set(s, q(s)); return pret.get(s); };
  const petit = { all: (s, ...a) => tot(s).all(...a), run: (s, ...a) => tot(s).run(...a), tx: (f) => { db.exec('BEGIN'); try { f(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
  const Q = {
    room: q('SELECT rev FROM rooms WHERE room=?'), nRooms: q('SELECT count(*) n FROM rooms'), mkRoom: q('INSERT INTO rooms VALUES(?,0,?)'), bump: q('UPDATE rooms SET rev=rev+1 WHERE room=? RETURNING rev'),
    rec: q('SELECT at FROM recs WHERE room=? AND col=? AND id=?'), put: q('INSERT OR REPLACE INTO recs VALUES(?,?,?,?,?,?)'), nRecs: q('SELECT count(*) n FROM recs WHERE room=?'),
    since: q('SELECT col,id,at,rev,d FROM recs WHERE room=? AND rev>? ORDER BY rev'),
    firstOthers: q("SELECT col,id,at,rev,d FROM recs WHERE room=? AND col<>'msgs' AND d IS NOT NULL"),
    msgs: q("SELECT col,id,at,rev,d FROM recs WHERE room=? AND col='msgs' AND d IS NOT NULL AND at<? ORDER BY at DESC LIMIT ?"),
    blobAdd: q('INSERT INTO blobs VALUES(?,?,?,?)'), blob: q('SELECT size FROM blobs WHERE room=? AND id=?'), blobSum: q('SELECT coalesce(sum(size),0) n FROM blobs WHERE room=?'), blobDel: q('DELETE FROM blobs WHERE room=? AND id=?'),
    pushAdd: q('INSERT OR REPLACE INTO push VALUES(?,?,?,?)'), pushDel: q('DELETE FROM push WHERE endpoint=?'), pushTo: q('SELECT endpoint,sub FROM push WHERE room=? AND who=?'),
    meta: q('SELECT v FROM meta WHERE k=?'), setMeta: q('INSERT OR REPLACE INTO meta VALUES(?,?)'),
  };
  let vapid = Q.meta.get('vapid')?.v;
  if (vapid) vapid = JSON.parse(vapid); else { vapid = webpush.generateVAPIDKeys(); Q.setMeta.run('vapid', JSON.stringify(vapid)); }
  const contact = process.env.PUSH_CONTACT || 'mailto:contact@example.com';

  const passe = frein(), regarde = (room, qui) => [...(rooms.get(room) || [])].some((s) => s.visible && s.who === qui);
  function notify(room, who, kind) {
    if (!who || typeof kind !== 'string' || !(kind in FAMILLE) || FAMILLE[kind] === 'rappels') return;
    const autre = who === 'a' ? 'b' : 'a'; if (!regarde(room, autre) && passe(room + autre, kind)) pousser(room, autre, kind);
  }
  /** envoie à tous les appareils d'une personne ; rend les réponses des services de notification */
  const pousser = (room, qui, kind) => Promise.all(Q.pushTo.all(room, qui).map(async ({ endpoint, sub }) => {
    const { non, ...cible } = JSON.parse(sub); if (!veut({ non }, kind)) return 0;
    try { return (await webpush.sendNotification(cible, JSON.stringify({ t: kind }), { vapidDetails: { subject: contact, publicKey: vapid.publicKey, privateKey: vapid.privateKey }, TTL: 86400, urgency: 'high' })).statusCode; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) Q.pushDel.run(endpoint); return e.statusCode || 500; }
  }));

  // ── fichiers ──
  const zipped = new Map();
  function file(req, res, url) {
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/' || !path.extname(rel)) rel = '/index.html';
    if (rel.includes('\0')) return end(res, 400);
    const full = path.normalize(path.join(PUB, rel));
    if (!full.startsWith(PUB + path.sep)) return end(res, 404);
    fs.stat(full, (e, st) => {
      if (e || !st.isFile()) return end(res, 404);
      const ext = full.split('.').pop(), tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`;
      const h = { 'content-type': TYPES[ext] || 'application/octet-stream', etag: tag, 'cache-control': rel.startsWith('/vendor/') || rel.startsWith('/assets/') ? 'public, max-age=86400' : 'no-cache', ...SEC };
      if (req.headers['if-none-match'] === tag) { res.writeHead(304, h); return res.end(); }
      const zip = /js|css|html|json|svg|webmanifest/.test(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      if (!zip) { res.writeHead(200, { ...h, 'content-length': st.size }); return req.method === 'HEAD' ? res.end() : fs.createReadStream(full).pipe(res); }
      const key = full + tag, send = (b) => { res.writeHead(200, { ...h, 'content-encoding': 'gzip', vary: 'accept-encoding', 'content-length': b.length }); res.end(req.method === 'HEAD' ? undefined : b); };
      if (zipped.has(key)) return send(zipped.get(key));
      fs.readFile(full, (e2, b) => e2 ? end(res, 404) : zlib.gzip(b, { level: 9 }, (e3, z) => { if (e3) return end(res, 500); zipped.set(key, z); send(z); }));
    });
  }
  const SEC = {
    'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
    'permissions-policy': 'camera=(self), microphone=(self), geolocation=(self)',
    'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://lastfm.freetls.fastly.net https://*.dzcdn.net; media-src 'self' data: blob: https://*.dzcdn.net; font-src 'self'; connect-src 'self' ws: wss: https://ws.audioscrobbler.com https://*.dzcdn.net blob:; frame-src https://www.instagram.com https://open.spotify.com https://widget.deezer.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  };
  const end = (res, code, body = '', type = 'text/plain; charset=utf-8') => { if (!res.headersSent) res.writeHead(code, { 'content-type': type, ...SEC }); res.end(body); };
  const known = (room) => ROOM.test(room) && Q.room.get(room);

  // une demande abîmée ne doit jamais arrêter le serveur
  const server = http.createServer((req, res) => { try { answer(req, res); } catch (e) { console.error('demande refusée :', e.message); end(res, 400); } });
  function answer(req, res) {
    let url;
    try { url = new URL(req.url, 'http://x'); decodeURIComponent(url.pathname); } catch { return end(res, 400); }
    const p = url.pathname.split('/').filter(Boolean);
    if (p[0] !== 'api') return req.method === 'GET' || req.method === 'HEAD' ? file(req, res, url) : end(res, 405);
    if (p[1] === 'ping') return end(res, 200, JSON.stringify({ app: 'a-deux-pas', push: vapid.publicKey }), 'application/json');
    if (p[1] === 'blob' && p.length === 3 && req.method === 'POST') {
      const room = p[2];
      if (!known(room)) return end(res, 404);
      const bufs = []; let n = 0;
      req.on('data', (c) => { n += c.length; if (n > 16 * MB) { end(res, 413); req.destroy(); } else bufs.push(c); });
      req.on('end', () => {
        if (res.writableEnded) return;
        if (!n) return end(res, 400);
        if (Q.blobSum.get(room).n + n > roomMb * MB) return end(res, 507);
        const id = randomBytes(12).toString('hex'), dir = path.join(dataDir, 'blobs', room);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFile(path.join(dir, id), Buffer.concat(bufs), (e) => { if (e) return end(res, 500); Q.blobAdd.run(room, id, n, Date.now()); end(res, 200, JSON.stringify({ id }), 'application/json'); });
      });
      return;
    }
    if (p[1] === 'blob' && p.length === 4 && /^[0-9a-f]{24}$/.test(p[3]) && ROOM.test(p[2]) && Q.blob.get(p[2], p[3])) {
      const f = path.join(dataDir, 'blobs', p[2], p[3]);
      if (req.method === 'DELETE') { Q.blobDel.run(p[2], p[3]); return fs.unlink(f, () => end(res, 200)); }
      return fs.readFile(f, (e, b) => { if (e) return end(res, 404); res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': b.length, 'cache-control': 'private, max-age=31536000, immutable', ...SEC }); res.end(b); });
    }
    const corps = (max, suite) => { if (req.method !== 'POST') return suite(''); const bufs = []; let n = 0; req.on('data', (c) => { n += c.length; if (n > max) { end(res, 413); req.destroy(); } else bufs.push(c); }); req.on('end', () => { if (!res.writableEnded) try { suite(Buffer.concat(bufs).toString()); } catch (e) { console.error('dépôt refusé :', e.message); end(res, 400); } }); };
    if (p[1] === 'relais' && (p.length === 3 || p.length === 4)) return corps(DEPOT_MAX, (t) => {
      const r = boite(petit, req.method, p[2], p[3], url, t);
      if (r.room) { cast(r.room, { k: 'relais', who: r.who }); if (r.push) notify(r.room, r.who, r.push); }
      end(res, r.code, r.corps, r.type);
    });
    if (['morceau', 'ecoute', 'extraits'].includes(p[1]) && p.length === 3 && known(p[2])) return corps(500, (t) => { musique(p[1], url, t).then((r) => end(res, r.code, r.corps, r.type)); });
    end(res, 404);
  }

  // ── temps réel ──
  const rooms = new Map();
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1 * MB });
  const send = (s, m) => s.readyState === 1 && s.send(JSON.stringify(m));
  const cast = (room, m, except) => { const t = JSON.stringify(m); for (const s of rooms.get(room) || []) if (s !== except && s.readyState === 1) s.send(t); };
  const online = (room) => [...new Set([...(rooms.get(room) || [])].map((s) => s.who).filter(Boolean))];
  const pack = (r) => [r.col, r.id, r.at, r.rev, r.d];

  wss.on('connection', (s, req) => {
    // même origine uniquement : une autre page ne peut pas ouvrir la ligne à la place du couple
    const o = req.headers.origin;
    if (o) { try { if (new URL(o).host !== req.headers.host) return s.close(4003); } catch { return s.close(4003); } }
    s.alive = true; s.tokens = 200; s.stamp = Date.now(); s.visible = true;
    s.on('pong', () => { s.alive = true; });
    s.on('error', () => {});
    s.on('message', (raw) => { try { hear(raw); } catch (e) { console.error('message refusé :', e.message); } });
    function hear(raw) {
      const now = Date.now();
      s.tokens = Math.min(200, s.tokens + (now - s.stamp) * .08); s.stamp = now;
      if (--s.tokens < 0) return;
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.k === 'hello') {
        if (s.room || typeof m.room !== 'string' || !ROOM.test(m.room)) return s.close(4000);
        let r = Q.room.get(m.room);
        if (!r) {
          if (!m.create) return send(s, { k: 'none' });
          if (Q.nRooms.get().n >= maxRooms) return send(s, { k: 'full' });
          Q.mkRoom.run(m.room, now); r = { rev: 0 };
        }
        s.room = m.room; s.who = m.who === 'a' || m.who === 'b' ? m.who : null;
        if (!rooms.has(s.room)) rooms.set(s.room, new Set());
        rooms.get(s.room).add(s);
        const since = Number.isInteger(m.since) && m.since > 0 && m.since <= r.rev ? m.since : 0;
        const list = since ? Q.since.all(s.room, since) : [...Q.firstOthers.all(s.room), ...Q.msgs.all(s.room, Number.MAX_SAFE_INTEGER, history)];
        send(s, { k: 'init', rev: r.rev, full: !since, recs: list.map(pack), now });
        cast(s.room, { k: 'on', who: online(s.room) });
        return;
      }
      if (!s.room) return;
      if (m.k === 'who') { s.who = m.who === 'a' || m.who === 'b' ? m.who : null; cast(s.room, { k: 'on', who: online(s.room) }); }
      else if (m.k === 'put') {
        if (typeof m.col !== 'string' || typeof m.id !== 'string' || !COL.test(m.col) || !ID.test(m.id) || !(m.d === null || (typeof m.d === 'string' && m.d.length < 700_000))) return send(s, { k: 'ack', n: m.n, err: 1 });
        const old = Q.rec.get(s.room, m.col, m.id);
        if (!old && Q.nRecs.get(s.room).n > 300_000) return send(s, { k: 'ack', n: m.n, err: 1 });
        const { rev } = Q.bump.get(s.room), at = old?.at || now;
        Q.put.run(s.room, m.col, m.id, at, rev, m.d);
        cast(s.room, { k: 'rec', r: [m.col, m.id, at, rev, m.d] }, s);
        send(s, { k: 'ack', n: m.n, at, rev });
        notify(s.room, s.who, m.push);
      }
      else if (m.k === 'live') { if (typeof m.d === 'string' && m.d.length < 60_000) cast(s.room, { k: 'live', d: m.d }, s); notify(s.room, s.who, m.push); }
      else if (m.k === 'older') send(s, { k: 'older', recs: Q.msgs.all(s.room, +m.before || 0, 200).map(pack) });
      else if (m.k === 'vis') s.visible = !!m.v;
      else if (m.k === 'push') {
        const sub = s.who && abonnement(m); if (sub) Q.pushAdd.run(sub.endpoint, s.room, s.who, JSON.stringify(sub));
      }
      else if (m.k === 'relais') inscrire(petit, s.room, s.who, m.t);
      else if (m.k === 'rappels') noter(petit, s.room, s.who, m.l, now);
      else if (m.k === 'essai' && s.who) setTimeout(async () => send(s, { k: 'essai', codes: await pousser(s.room, s.who, 'essai') }), Math.min(8000, Math.max(0, +m.d || 0)));
      else if (m.k === 'unpush') Q.pushDel.run(String(m.endpoint));
      else if (m.k === 'ping') send(s, { k: 'pong' });
    }
    s.on('close', () => { const r = rooms.get(s.room); if (!r) return; r.delete(s); if (!r.size) rooms.delete(s.room); else cast(s.room, { k: 'on', who: online(s.room) }); });
  });
  const beat = setInterval(() => { for (const s of wss.clients) { if (!s.alive) { s.terminate(); continue; } s.alive = false; s.ping(); } }, 25_000);
  const horloge = setInterval(() => { for (const x of echus(petit)) if (!regarde(x.room, x.who)) pousser(x.room, x.who, x.k); }, 30_000);
  server.on('close', () => { clearInterval(beat); clearInterval(horloge); db.close(); });
  server.stop = () => new Promise((ok) => { for (const s of wss.clients) s.terminate(); wss.close(); server.closeAllConnections?.(); server.close(ok); });
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = +process.env.PORT || 3000;
  const s = createServer();
  s.listen(port, () => console.log(`À deux pas : http://localhost:${port}`));
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { s.stop().then(() => process.exit(0)); setTimeout(() => process.exit(0), 2000).unref(); });
}
