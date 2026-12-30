// La journée de chacun : l'endroit où il est, ses pas, ce qu'il écoute, les reels du jour. Les règles, sans l'affichage.
import { mem } from './store/base.js';
import { iso, plus } from './dates.js';
import { LIEUX, reel, chanson } from './liens.js';
export { reel, chanson };

/** t : phrase, i : icône, o : objet tenu, p : pose, f : visage, h : durée au plus, en heures */
export const INFOS = {
  maison: { t: 'À la maison', i: 'maison', h: 14 }, sport: { t: 'À la salle', i: 'haltere', o: 'haltere', p: 'haltere', f: 'malin', h: 3 },
  travail: { t: 'Au travail', i: 'mallette', o: 'ordi', p: 'tape', f: 'calme', h: 10 }, etudes: { t: 'En cours', i: 'livre', o: 'livre', p: 'lit', f: 'calme', h: 8 },
  cafe: { t: 'Au café', i: 'tasse', o: 'tasse', p: 'tasse', f: 'joie', h: 2 }, resto: { t: 'Au resto', i: 'couverts', o: 'couverts', p: 'mange', f: 'joie', h: 3 },
  courses: { t: 'Aux courses', i: 'sac', o: 'sac', p: 'porteur', f: 'joie', h: 2 }, route: { t: 'En route', i: 'valise', o: 'valise', p: 'porteur', f: 'joie', h: 6 },
  balade: { t: 'En balade', i: 'fleur', o: 'fleur', p: 'promene', f: 'joie', h: 3 }, cine: { t: 'Au ciné', i: 'film', o: 'popcorn', p: 'porte', f: 'oh', h: 4 },
  fete: { t: 'En soirée', i: 'verre', o: 'verre', p: 'trinque', f: 'rire', h: 8 }, plage: { t: 'À la plage', i: 'soleil', o: 'bouee', p: 'repos', f: 'joie', h: 6 },
};
export const ENDROITS = [...LIEUX];
export const PAS_KM = .00072, BUT = 8000;
const num = (v) => Number.isFinite(+v) ? Math.max(0, Math.round(+v)) : 0;

// ── où est chacun ──
export function ou(s, who) { const r = s.get('ou', who), i = r && INFOS[r.l]; return i && s.now() < r.j ? { ...i, l: r.l, depuis: r.t, auto: !!r.auto } : null; }
export function aller(s, l, { who = s.me, t = s.now(), auto = false } = {}) { return s.put('ou', who, INFOS[l] ? { l, t, j: t + INFOS[l].h * 3600e3, auto } : { l: '', t, j: 0, auto }); }

/** Endroits retenus : leurs coordonnées ne quittent jamais cet appareil, seul le nom de l'endroit est partagé. */
export const retenus = () => { const l = mem.get('endroits', []); return Array.isArray(l) ? l.filter((x) => INFOS[x.l] && Number.isFinite(x.lat) && Number.isFinite(x.lng)) : []; };
export const metres = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371000; };
export function reconnait(pos, liste) { let m = null, d = Math.max(150, Math.min(350, pos.acc || 0)); for (const e of liste) { const k = metres(pos, e); if (k <= d) { d = k; m = e; } } return m; }
export const position = () => new Promise((ok, non) => { if (!navigator.geolocation) return non(new Error('absente')); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }), non, { timeout: 12000, maximumAge: 60000, enableHighAccuracy: true }); });
export async function retenir(l) { const p = await position(), L = retenus().filter((x) => x.l !== l || metres(x, p) > 200); mem.set('endroits', [...L, { l, lat: p.lat, lng: p.lng }].slice(-30)); return p; }
export const oublier = (i) => mem.set('endroits', retenus().filter((_, k) => k !== i));
/** à l'ouverture : si l'on est à un endroit retenu, le dire ; si l'on en est parti, l'effacer */
export async function reperer(s) {
  const L = retenus(); if (!L.length) return null; let p; try { p = await position(); } catch { return null; }
  const e = reconnait(p, L), ici = ou(s, s.me);
  if (e) { if (ici?.l !== e.l && !(ici && !ici.auto && s.now() - ici.depuis < 1800e3)) aller(s, e.l, { auto: true }); return e.l; }
  if (ici?.auto && L.some((x) => x.l === ici.l)) aller(s, ''); return null;
}

// ── les pas ──
export const jourChez = (tz) => { try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; } catch { return iso(); } };
export const pas = (s, who, jour) => num(s.get('pas', `${jour}:${who}`)?.n);
export const but = (s, who) => num(s.get('pas', 'but:' + who)?.n) || BUT;
/** la journée de quelqu'un, chez lui ; s'il a déjà des pas le lendemain (en voyage plus à l'est), sa journée a tourné */
export function aujourdhui(app, who) { const s = app.store; if (who === s.me) return iso(); const j = jourChez(s.get('people', who)?.city?.tz), d = plus(j, 1); return pas(s, who, d) ? d : j; }
export function noter(s, n, jour = iso(), who = s.me, src = 'main') { const k = `${jour}:${who}`, a = s.get('pas', k); n = num(n); if (!a || a.n !== n || a.src !== src) s.put('pas', k, { ...(a || {}), n, src, t: s.now() }); }
export const semaine = (s, fin = iso()) => Array.from({ length: 7 }, (_, i) => { const j = plus(fin, i - 6); return { j, a: pas(s, 'a', j), b: pas(s, 'b', j) }; });
/** ce que vos pas mis bout à bout représentent du chemin entre vous */
export function chemin(s, depuis) { let n = 0; for (const r of s.all('pas')) if (/^\d{4}-/.test(r.id) && (!depuis || r.id.slice(0, 10) >= depuis)) n += num(r.n); return n * PAS_KM; }

// ── la boîte aux lettres : ce que les raccourcis et applis de santé ont déposé sur le serveur ──
export class Relais {
  constructor(app) { this.s = app.store; if (this.s.kind !== 'serveur') return; this.s.on('relais', () => this.tirer()); this.s.on('pret', () => { this.inscrire(); this.tirer(); }); this.inscrire(); this.tirer(); }
  get cle() { return this.s.get('relais', this.s.me)?.k || null; }
  inscrire() { if (this.cle) this.s.raw({ k: 'relais', t: this.cle }); }
  /** adresse secrète de cette personne, créée à la première demande */
  adresse() {
    if (!this.cle) this.neuve();
    let tz = 'UTC'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch {}
    return `${location.origin}/api/relais/${this.cle}?tz=${tz}`;
  }
  neuve() { this.s.put('relais', this.s.me, { k: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('') }); this.inscrire(); }
  couper() { this.s.del('relais', this.s.me); this.s.raw({ k: 'relais', t: null }); }
  async tirer() {
    if (this.actif) { this.encore = true; return; } this.actif = true;
    try { for (const w of ['a', 'b']) { const k = this.s.get('relais', w)?.k; if (!/^[0-9a-f]{32}$/.test(k || '')) continue; try { const r = await fetch('/api/relais/' + k); if (r.ok) this.ranger(w, k, await r.json()); } catch {} } }
    finally { this.actif = false; if (this.encore) { this.encore = false; this.tirer(); } }
  }
  ranger(w, k, d) {
    const s = this.s;
    for (const [j, n] of Object.entries(d.pas || {})) { const a = s.get('pas', `${j}:${w}`); if (/^\d{4}-\d\d-\d\d$/.test(j) && num(n) !== a?.n && !(a?.src === 'main' && a.n >= num(n))) noter(s, n, j, w, 'auto'); }
    if (d.lieu && d.lieu.t > (s.get('ou', w)?.t || 0)) aller(s, d.lieu.v, { who: w, t: d.lieu.t, auto: true });
    for (const r of d.reels || []) { const x = reel(r.u); if (x && !s.get('reels', r.id)) s.put('reels', r.id, { u: x.u, c: x.c, by: w, t: r.t }); fetch(`/api/relais/${k}/${r.id}`, { method: 'DELETE' }).catch(() => {}); }
  }
}

// ── la musique, par Last.fm : le seul carnet que Spotify et Deezer savent remplir tous les deux ──
export function lisLast(j) {
  if (j?.error) return { err: { 6: 'pseudo inconnu', 10: 'clé refusée', 17: 'écoutes cachées', 26: 'clé suspendue' }[j.error] || 'Last.fm ne répond pas' };
  const t = [].concat(j?.recenttracks?.track || [])[0]; if (!t) return { vide: true };
  const im = [].concat(t.image || []).map((x) => x?.['#text']).filter(Boolean).at(-1) || '';
  return { titre: String(t.name || ''), art: String(t.artist?.['#text'] || t.artist?.name || ''), img: /^https:\/\/lastfm\.freetls\.fastly\.net\//.test(im) && !im.includes('2a96cbd8b46e442fc41c2b86b821562f') ? im : '', now: t['@attr']?.nowplaying === 'true', t: +t.date?.uts * 1000 || 0 };
}
export class Ecoute {
  constructor(app) { this.s = app.store; this.etat = {}; this.fns = new Set(); }
  on(f) { this.fns.add(f); }
  get cle() { return this.s.get('musique', 'cle')?.k || ''; }
  async demande(u, k) {
    const q = `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&limit=1&format=json&user=${encodeURIComponent(u)}&api_key=${encodeURIComponent(k)}`;
    if (!this.detour) try { return lisLast(await (await fetch(q)).json()); } catch { if (this.s.kind !== 'serveur') return { err: 'Last.fm ne répond pas' }; }
    try { const r = await fetch('/api/ecoute/' + this.s.room, { method: 'POST', body: JSON.stringify({ u, k }) }); if (!r.ok) throw 0; const l = lisLast(await r.json()); this.detour = true; return l; } catch { return { err: 'Last.fm ne répond pas' }; }
  }
  async tirer(force) {
    if (this.actif || !this.cle || (!force && Date.now() - (this.der || 0) < 40000)) return; this.actif = true; this.der = Date.now();
    try { for (const w of ['a', 'b']) { const u = this.s.get('musique', w)?.lfm; if (!u) { delete this.etat[w]; continue; } const r = await this.demande(u, this.cle); if (!(r.err === 'Last.fm ne répond pas' && this.etat[w]?.titre)) this.etat[w] = r; } } finally { this.actif = false; }
    this.fns.forEach((f) => f());
  }
}
export const chercher = (svc, q) => svc === 'deezer' ? 'https://www.deezer.com/search/' + encodeURIComponent(q) : 'https://open.spotify.com/search/' + encodeURIComponent(q);
/** le lecteur et le lien qui conviennent à qui écoute : son propre service quand on a trouvé l'équivalent */
export function lecteur(c, svc) {
  const x = svc === 'deezer' && c.d ? chanson(c.d) : { s: c.s, k: c.k, c: c.c, u: c.u };
  return { embed: x.s === 'spotify' ? `https://open.spotify.com/embed/${x.k}/${x.c}` : `https://widget.deezer.com/widget/auto/${x.k}/${x.c}`, u: x.u, s: x.s, autre: svc && svc !== x.s && c.titre ? { s: svc, u: chercher(svc, `${c.titre} ${c.art || ''}`.trim()) } : null };
}
