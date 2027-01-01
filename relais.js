// Ce que les deux serveurs partagent : la boîte aux lettres des téléphones (pas, lieu, reels) et les fiches des morceaux.
// Un raccourci ou une appli de santé ne sait pas chiffrer comme nous : il dépose ici un nombre, un lieu ou un lien,
// à une adresse secrète tirée au hasard, et l'application vient aussitôt le chercher.
import { LIEUX, reel, chanson } from './public/js/liens.js';
import { CONNUES } from './public/js/data/chansons.js';

export const JETON = /^[0-9a-f]{32}$/, DEPOT_MAX = 4 * 1024 * 1024;
export const TABLES = `
  CREATE TABLE IF NOT EXISTS relais(jeton TEXT PRIMARY KEY, room TEXT, who TEXT) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS pas(jeton TEXT, jour TEXT, src TEXT, cle TEXT, n INTEGER, PRIMARY KEY(jeton,jour,src,cle)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS depot(jeton TEXT, id TEXT, v TEXT, t INTEGER, PRIMARY KEY(jeton,id)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS rappels(room TEXT, who TEXT, at INTEGER, k TEXT, PRIMARY KEY(room,who,at,k)) WITHOUT ROWID;`;

/** jour du calendrier (AAAA-MM-JJ) d'un instant, dans un fuseau */
export function jourDe(ms, tz) {
  try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; }
  catch { return jourDe(ms, 'UTC'); }
}
/** « 8 432 », « 8432,5 », « 8,432 » : les téléphones écrivent les nombres à leur façon */
export function nombre(x) {
  let s = String(x ?? '').replace(/[\s\u00a0\u202f'’]/g, ''); const m = /-?\d[\d.,]*/.exec(s); if (!m) return null; s = m[0].replace(/[.,]$/, '');
  s = /^\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(/,/g, '.');
  const n = Math.round(parseFloat(s)); return Number.isFinite(n) && n >= 0 && n <= 150_000 ? n : null;
}
/** Lit ce qu'un téléphone dépose : adresse (?pas=, ?lieu=, ?reel=) ou relevé JSON d'une appli de santé. */
export function lire(url, corps, now = Date.now()) {
  const q = url.searchParams, tz = q.get('tz') || 'UTC', r = { pas: [] };
  let j = null; if (corps) { try { j = JSON.parse(corps); } catch { try { j = Object.fromEntries(new URLSearchParams(corps)); } catch {} } }
  if (!j || typeof j !== 'object' || Array.isArray(j)) j = {};
  const v = (k) => q.has(k) ? q.get(k) : typeof j[k] === 'string' || typeof j[k] === 'number' ? j[k] : null;
  const p = v('pas'); if (p !== null) { const n = nombre(p); if (n === null) r.err = 'Je n’ai pas reconnu le nombre de pas.'; else r.pas.push({ jour: jourDe(now, tz), src: 'raccourci', cle: 'total', n }); }
  const l = v('lieu'); if (l !== null) { const k = String(l).trim().toLowerCase(); if (k && k !== 'parti' && !LIEUX.has(k)) r.err = 'Je ne connais pas ce lieu.'; else r.lieu = LIEUX.has(k) ? k : ''; }
  const x = v('reel'); if (x !== null) { const o = reel(x); if (!o) r.err = 'Ce lien ne vient pas d’Instagram.'; else r.reel = o.u; }
  if (Array.isArray(j.steps)) for (const s of j.steps.slice(0, 30_000)) {
    const n = Math.round(+s?.count), a = Date.parse(s?.start_time), b = Date.parse(s?.end_time); if (!(n >= 0 && n <= 150_000) || !a) continue;
    // l'heure écrite porte son décalage ; en UTC, on revient au fuseau du téléphone
    const local = /[+-]\d\d:?\d\d$/.test(s.start_time) ? String(s.start_time).slice(0, 10) : Number.isFinite(s.metadata?.start_zone_offset_seconds) ? jourDe(a + s.metadata.start_zone_offset_seconds * 1000, 'UTC') : jourDe(a, tz);
    if (!/^\d{4}-\d\d-\d\d$/.test(local) || a > now + 864e5 || now - a > 9 * 864e5) continue;
    r.pas.push({ jour: local, src: b - a > 20 * 3600e3 ? 'jour' : String(s.metadata?.data_origin || 'appli').slice(0, 80), cle: new Date(a).toISOString(), n });
  }
  return r;
}
/** total d'une journée : chaque source est additionnée, puis on garde la plus grande (montre et téléphone comptent les mêmes pas) */
export const PAS_PAR_JOUR = 'SELECT jour, max(n) n FROM (SELECT jour, src, sum(n) n FROM pas WHERE jeton=? GROUP BY jour, src) GROUP BY jour ORDER BY jour';
export const vieux = (now = Date.now()) => jourDe(now - 10 * 864e5, 'UTC');
export function merci(r) {
  if (r.err) return r.err; const t = [];
  if (r.pas.length) t.push(r.pas[0].src === 'raccourci' ? `${r.pas[0].n} pas notés` : 'pas notés'); if ('lieu' in r) t.push(r.lieu ? 'lieu noté' : 'départ noté'); if (r.reel) t.push('reel envoyé');
  return t.length ? 'À deux pas : ' + t.join(', ') + '.' : 'À deux pas : bien reçu.';
}

const REPONSE = (code, corps = '', type = 'text/plain; charset=utf-8', plus) => ({ code, corps, type, ...plus });
/**
 * La boîte aux lettres d'une personne. db : { all, run, tx }, propre à chaque serveur.
 * Rend { code, corps, type } et, s'il y a du nouveau, { room, who, push } pour prévenir les deux applications.
 */
export function boite(db, methode, jeton, id, url, corps, now = Date.now()) {
  const qui = JETON.test(jeton || '') && db.all('SELECT room, who FROM relais WHERE jeton=?', jeton)[0];
  if (!qui) return REPONSE(404, 'À deux pas : cette adresse n’est plus valable. Reprends-la dans l’application.');
  if (methode === 'DELETE') { db.run('DELETE FROM depot WHERE jeton=? AND id=?', jeton, String(id || '')); return REPONSE(200); }
  if (methode !== 'GET' && methode !== 'POST') return REPONSE(405);
  if (methode === 'GET' && !['pas', 'lieu', 'reel'].some((k) => url.searchParams.has(k))) {
    const d = db.all('SELECT id, v, t FROM depot WHERE jeton=? ORDER BY t', jeton), l = d.find((x) => x.id === 'lieu');
    return REPONSE(200, JSON.stringify({ pas: Object.fromEntries(db.all(PAS_PAR_JOUR, jeton).map((x) => [x.jour, x.n])), lieu: l ? { v: l.v, t: l.t } : null, reels: d.filter((x) => x.id !== 'lieu').map((x) => ({ id: x.id, u: x.v, t: x.t })) }), 'application/json');
  }
  const r = lire(url, corps, now);
  if (!r.err) db.tx(() => {
    if (r.pas.length) db.run('DELETE FROM pas WHERE jeton=? AND jour<?', jeton, vieux(now));
    for (const p of r.pas) db.run('INSERT OR REPLACE INTO pas VALUES(?,?,?,?,?)', jeton, p.jour, p.src, p.cle, p.n);
    if ('lieu' in r) db.run('INSERT OR REPLACE INTO depot VALUES(?,?,?,?)', jeton, 'lieu', r.lieu, now);
    if (r.reel && !db.all('SELECT 1 x FROM depot WHERE jeton=? AND v=?', jeton, r.reel).length) {
      db.run("DELETE FROM depot WHERE jeton=? AND id<>'lieu' AND id NOT IN (SELECT id FROM depot WHERE jeton=? AND id<>'lieu' ORDER BY t DESC LIMIT 49)", jeton, jeton);
      db.run('INSERT INTO depot VALUES(?,?,?,?)', jeton, 'r' + Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, '0')).join(''), r.reel, now);
    }
  });
  const neuf = !r.err && (r.pas.length || 'lieu' in r || r.reel);
  return REPONSE(r.err ? 422 : 200, merci(r), undefined, neuf ? { ...qui, push: r.reel ? 'reel' : null } : {});
}
/** une personne garde une seule adresse ; en changer rend l'ancienne muette, et efface ce qui y dormait */
export function inscrire(db, room, who, jeton) {
  if (!who || !(jeton === null || JETON.test(jeton))) return;
  const pris = jeton && db.all('SELECT room, who FROM relais WHERE jeton=?', jeton)[0]; if (pris) return;
  for (const { jeton: j } of db.all('SELECT jeton FROM relais WHERE room=? AND who=?', room, who)) for (const t of ['pas', 'depot', 'relais']) db.run(`DELETE FROM ${t} WHERE jeton=?`, j);
  if (jeton) db.run('INSERT INTO relais VALUES(?,?,?)', jeton, room, who);
}
/** réponses des petites recherches musicales, avec une panne toujours douce */
export async function musique(quoi, url, corps, va = fetch) {
  try { const r = quoi === 'extraits' ? await extraits(url.searchParams, va) : quoi === 'morceau' ? await morceau(url.searchParams.get('u'), va) : await ecoute(JSON.parse(corps || '{}'), va); return r ? REPONSE(200, JSON.stringify(r), 'application/json') : REPONSE(422); }
  catch (e) { console.error('musique :', e.message); return REPONSE(502); }
}

// ── musique : seuls ces sites peuvent être interrogés, jamais une adresse libre ──
const court = (t, n = 160) => typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, n) : '';
/** titre, artiste et lien équivalent ; tout est facultatif, le lien d'origine suffit */
export async function morceau(texte, va = fetch) {
  const net = (u, o = {}) => va(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; ADeuxPas/1.0)', 'accept-language': 'fr,en;q=0.8' }, signal: AbortSignal.timeout(6000), ...o });
  let r = chanson(texte); if (!r) return null;
  for (let i = 0; r?.court && i < 5; i++) {
    const a = await net(r.court, { redirect: 'manual' }), l = a.headers.get('location'), html = l ? '' : (await a.text()).slice(0, 400_000);
    const v = l ? new URL(l, r.court).href : /https:\/\/(?:open\.spotify\.com|www\.deezer\.com)\/(?:[\w-]+\/)?(?:track|album|playlist|episode)\/\w+/.exec(html)?.[0]; r = v ? chanson(v) : null;
  }
  if (!r || r.court) return null;
  const j = async (u) => { try { const a = await net(u); return a.ok ? await a.json() : null; } catch { return null; } };
  if (r.s === 'deezer') { const d = await j(`https://api.deezer.com/${r.k}/${r.c}`); if (d && !d.error) { r.t = court(d.title); r.a = court(d.artist?.name || d.creator?.name); } }
  else {
    const d = await j('https://open.spotify.com/oembed?url=' + encodeURIComponent(r.u)); r.t = court(d?.title);
    // la fiche courte de Spotify ne dit pas l'artiste : on le lit dans son lecteur
    try { const a = await net(`https://open.spotify.com/embed/${r.k}/${r.c}`), h = a.ok ? (await a.text()).slice(0, 900_000) : '', m = /"artists":\[(\{.*?\})\]/.exec(h); if (m) r.a = court(JSON.parse(`[${m[1]}]`).map((x) => x.name).filter(Boolean).join(', ')); } catch {}
    if (r.k === 'track' && r.t && r.a) { const f = await j('https://api.deezer.com/search?limit=1&q=' + encodeURIComponent(`artist:"${r.a.split(', ')[0]}" track:"${r.t.replace(/\s*[(\-–].*$/, '')}"`)), x = f?.data?.[0]; if (x?.id) r.d = `https://www.deezer.com/track/${x.id}`; }
  }
  return r;
}
/** dernier morceau écouté, demandé à Last.fm si le téléphone n'a pas pu le faire lui-même */
export async function ecoute({ u, k } = {}, va = fetch) {
  if (!/^[\w-]{2,40}$/.test(u || '') || !/^[0-9a-f]{32}$/i.test(k || '')) return null;
  const a = await va(`https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&limit=1&format=json&user=${u}&api_key=${k}`, { headers: { 'user-agent': 'ADeuxPas/1.0' }, signal: AbortSignal.timeout(6000) });
  return a.json();
}
/** extraits de 30 secondes pour le jeu « Devine la chanson » : ceux de notre liste (?i=1,2,3), ou les titres du moment (?top) */
export async function extraits(q, va = fetch) {
  const net = async (u) => { try { const a = await va('https://api.deezer.com/' + u, { headers: { 'user-agent': 'ADeuxPas/1.0' }, signal: AbortSignal.timeout(6000) }); return a.ok ? await a.json() : null; } catch { return null; } };
  const fiche = (d) => d?.id && /^https:\/\/[\w.-]+\.dzcdn\.net\//.test(d.preview || '') ? { id: d.id, a: court(d.artist?.name, 80), t: court(d.title_short || d.title, 90), p: d.preview, c: /^https:\/\/[\w.-]+\.dzcdn\.net\//.test(d.album?.cover_medium || '') ? d.album.cover_medium : '' } : null;
  if (q.has('top')) { const d = await net('chart/0/tracks?limit=60'), l = (d?.data || []).map(fiche).filter(Boolean); return l.length ? l : null; }
  const ids = [...new Set((q.get('i') || '').split(',').map(Number))].filter((n) => CONNUES.has(n)).slice(0, 12); if (!ids.length) return null;
  // Deezer limite le nombre de demandes par adresse, et celle de l'hébergeur est partagée : on redemande ce qui manque
  const vus = new Map(); for (let essai = 0; essai < 4; essai++) { const reste = ids.filter((n) => !vus.has(n)); if (!reste.length || vus.size >= 9) break; if (essai) await new Promise((r) => setTimeout(r, 500 * essai)); for (const [i, d] of (await Promise.all(reste.map((n) => net('track/' + n)))).entries()) if (d?.id) vus.set(reste[i], fiche(d)); }
  const l = ids.map((n) => vus.get(n)).filter(Boolean); return l.length ? l : null;
}

// ── notifications : le serveur ne connaît que leur genre, jamais leur contenu ──
/** genre de notification et famille que chacun peut couper */
export const FAMILLE = Object.assign(Object.create(null), { message: 'mots', photo: 'mots', vocal: 'mots', lettre: 'mots', bisou: 'gestes', cadeau: 'gestes', jeu: 'jeux', dessin: 'jeux', mot: 'jeux', question: 'jeux', reel: 'partage', musique: 'partage', j30: 'rappels', j7: 'rappels', j1: 'rappels', j0: 'rappels', fete1: 'rappels', fete: 'rappels', jour: 'rappels', animal: 'rappels' });
export const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const FAMILLES = new Set(Object.values(FAMILLE));
/** abonnement d'un téléphone, vérifié, avec les familles qu'il ne veut pas */
export function abonnement(m) {
  try { const u = new URL(m.sub.endpoint); if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname)) return null; return { endpoint: m.sub.endpoint, keys: { p256dh: String(m.sub.keys.p256dh), auth: String(m.sub.keys.auth) }, non: Array.isArray(m.non) ? m.non.filter((x) => FAMILLES.has(x)).slice(0, 8) : [] }; } catch { return null; }
}
export const veut = (sub, k) => !(sub.non || []).includes(FAMILLE[k]);
/** une invitation est répétée toutes les trois secondes tant qu'on attend : une seule notification suffit */
export function frein(vus = new Map()) { return (cle, k, now = Date.now()) => { if (k !== 'jeu') return true; const t = vus.get(cle) || 0; if (now - t < 45_000) return false; vus.set(cle, now); return true; }; }
/** les rendez-vous d'une personne, calculés par son téléphone : [[instant, genre], …] ; remplace les précédents */
export function noter(db, room, who, l, now = Date.now()) {
  if (!room || (who !== 'a' && who !== 'b') || !Array.isArray(l)) return;
  const bons = l.slice(0, 40).filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && x[0] > now && x[0] < now + 400 * 864e5 && FAMILLE[x[1]] === 'rappels').map(([t, k]) => [Math.round(t), k]);
  db.tx(() => { db.run('DELETE FROM rappels WHERE room=? AND who=?', room, who); for (const [t, k] of bons) db.run('INSERT OR REPLACE INTO rappels VALUES(?,?,?,?)', room, who, t, k); });
}
export const prochain = (db) => db.all('SELECT min(at) t FROM rappels')[0]?.t || 0;
/** les rappels arrivés à l'heure ; ceux ratés depuis plus de six heures sont oubliés */
export function echus(db, now = Date.now()) { const l = db.all('SELECT room, who, at, k FROM rappels WHERE at<=? ORDER BY at', now); if (l.length) db.run('DELETE FROM rappels WHERE at<=?', now); return l.filter((r) => r.at > now - 6 * 3600e3); }
