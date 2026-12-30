// Les notifications : les activer, choisir lesquelles, et programmer les rappels (le serveur les envoie à l'heure dite, appli fermée).
import { h, $, ic, esc, sheet, toast } from './ui/dom.js';
import { sfx } from './ui/sfx.js';
import { mem } from './store/base.js';
import { iso, plus, parse, days, valid } from './dates.js';
import { now as animal } from './pet-life.js';
import { upcoming } from './views/accueil.js';

export const FAMILLES = [['mots', 'Messages, photos, vocaux et lettres', 'bulle'], ['gestes', 'Bisous, câlins et pensées', 'coeur'], ['jeux', 'Invitations à jouer, question et mot du jour', 'manette'], ['partage', 'Reels et musique', 'note'], ['rappels', 'Rappels : retrouvailles, fêtes, compagnon', 'cloche']];
export const etat = (s) => !s.canPush?.() ? 'absent' : Notification.permission === 'denied' ? 'refus' : Notification.permission === 'granted' && !mem.get('notif-stop') ? 'oui' : 'non';
const a = (jour, hh, mm = 0) => { const d = parse(jour); d.setHours(hh, mm, 0, 0); return d.getTime(); };
/** les rendez-vous à venir, à l'heure du téléphone : [[instant, genre], …] */
export function agenda(app, now = Date.now()) {
  const L = [], j = iso(new Date(now)), c = app.couple, s = app.store;
  if (c.meet && !c.together) { const d = iso(new Date(c.meet)); for (const [n, k, hh] of [[30, 'j30', 18], [7, 'j7', 18], [1, 'j1', 18], [0, 'j0', 8]]) L.push([a(plus(d, -n), hh, 34), k]); }
  const moi = app.me.birthday; for (const e of upcoming(app)) { if (!valid(e.date) || e.dans > 380 || moi && e.t === 'Ton anniversaire') continue; L.push([a(plus(e.date, -1), 18, 12), 'fete1'], [a(e.date, 9, 4), 'fete']); }
  for (const n of [1, 2, 4, 7]) L.push([a(plus(j, n), 19, 7), 'jour']);
  const p = animal(app); if (p && !p.sleep) { const hh = Math.min((p.food - 34) / 3.2, (p.fun - 30) / 3, (p.clean - 28) / 1.6), t = new Date(now + Math.max(3, hh) * 3600e3); if (t.getHours() >= 21) t.setHours(20, 41); if (t.getHours() < 9) t.setHours(9, 41); if (t.getTime() > now + 2 * 3600e3) L.push([t.getTime(), 'animal']); }
  return L.filter(([t]) => t > now + 60e3).sort((x, y) => x[0] - y[0]).slice(0, 40);
}
let minuteur; const programmer = (app) => { if (app.store.kind === 'serveur' && etat(app.store) === 'oui') app.store.raw({ k: 'rappels', l: agenda(app) }); };
export function suivre(app) {
  const s = app.store; if (s.kind !== 'serveur') return;
  const dire = () => { caches?.open('adp-1').then((c) => c.put('./nom-autre', new Response(app.partner?.name || ''))).catch(() => {}); };
  const plusTard = () => { clearTimeout(minuteur); minuteur = setTimeout(() => { programmer(app); dire(); }, 2500); };
  s.watch(['couple', 'events', 'people', 'pet'], plusTard); s.on('pret', plusTard); document.addEventListener('visibilitychange', () => { if (document.hidden) programmer(app); });
  if (etat(s) === 'oui') s.askPush(mem.get('notif-non', [])).catch(() => {});
}
/** dans un toucher */
export async function activer(app) {
  const s = app.store; if (!s.canPush?.()) { guide('absent'); return false; }
  mem.set('notif-stop', null); let ok = false; try { ok = await s.askPush(mem.get('notif-non', [])); } catch (e) { console.warn('notifications', e.message); toast('Le téléphone n’a pas répondu. Vérifie ta connexion et réessaie.'); return false; }
  if (!ok) { guide('refus'); return false; } programmer(app); sfx('bien'); return true;
}
const guide = (k) => sheet(k === 'refus' ? `<h2>Les notifications sont bloquées</h2><p>Ton téléphone les refuse pour cette appli. Pour les autoriser :</p><ol class="pas-l"><li>Ouvre les <b>Réglages</b> du téléphone</li><li>Touche <b>Notifications</b>, puis <b>À deux pas</b></li><li>Active <b>Autoriser les notifications</b></li></ol>` : `<h2>Presque !</h2><p>Sur iPhone, les notifications marchent seulement quand l’appli est ouverte <b>depuis l’icône de l’écran d’accueil</b> (iOS 16.4 ou plus).</p><ol class="pas-l"><li>Dans Safari, touche le bouton <b>Partager</b></li><li>Choisis <b>Sur l’écran d’accueil</b></li><li>Ouvre « À deux pas » depuis la nouvelle icône, puis reviens ici</li></ol>`);
/** envoie une vraie notification à cet appareil, quelques secondes plus tard */
export function essai(app) { const s = app.store; return new Promise((ok) => { let fin = false; const off = s.on('essai', (c) => { if (fin) return; fin = true; off(); ok(c); }); if (!s.raw({ k: 'essai', d: 5000 })) { fin = true; off(); ok(null); } setTimeout(() => { if (!fin) { fin = true; off(); ok(null); } }, 16000); }); }

export function reglages(app) {
  const s = app.store, w = sheet('<h2>Notifications</h2><div data-n class="col" style="gap:12px"></div>'), box = $('[data-n]', w.el);
  const peindre = () => {
    const e = etat(s), non = mem.get('notif-non', []);
    box.innerHTML = `<button class="ligne" data-tout role="switch" aria-checked="${e === 'oui'}">${ic('cloche')}<span class="grow">Recevoir des notifications</span><span class="inter"></span></button>${e === 'oui' ? `<div class="card doux">${FAMILLES.map(([k, t, i]) => `<button class="ligne" data-f="${k}" role="switch" aria-checked="${!non.includes(k)}">${ic(i)}<span class="grow">${t}</span><span class="inter"></span></button>`).join('')}</div><button class="b n full" data-essai>M’envoyer une notification d’essai</button><p class="dim sm" data-r role="status">Touche le bouton, puis verrouille ton téléphone : elle arrive cinq secondes après.</p>` : e === 'refus' ? '<p>Ton téléphone les bloque. Va dans <b>Réglages</b>, <b>Notifications</b>, <b>À deux pas</b>, puis active <b>Autoriser les notifications</b>.</p>' : '<p class="dim">Un message, un bisou, une invitation à jouer : ton téléphone te préviendra même quand l’appli est fermée.</p>'}`;
  };
  peindre();
  box.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; sfx('tap');
    if ('tout' in d) { if (etat(s) === 'oui') { mem.set('notif-stop', 1); await s.stopPush?.(); } else if (await activer(app)) toast('C’est activé sur cet appareil.'); peindre(); }
    else if (d.f) { const n = new Set(mem.get('notif-non', [])); n.has(d.f) ? n.delete(d.f) : n.add(d.f); mem.set('notif-non', [...n]); peindre(); s.askPush([...n]).catch(() => {}); }
    else if ('essai' in d) { const r = $('[data-r]', box); b.disabled = true; r.textContent = 'Elle part dans cinq secondes, verrouille ton téléphone…'; const c = await essai(app); b.disabled = false; r.textContent = !c ? 'Pas de réponse du serveur. Vérifie ta connexion et réessaie.' : !c.length ? 'Ce téléphone n’est pas encore inscrit. Coupe puis rallume l’interrupteur du haut.' : c.some((x) => x >= 200 && x < 300) ? 'Envoyée ! Si tu ne l’as pas vue, regarde si le mode Concentration ou Ne pas déranger est actif.' : `Le service de notifications l’a refusée (code ${c[0]}). Coupe puis rallume l’interrupteur du haut.`; }
  };
}
/** la proposition sur l'accueil, tant que ce n'est ni accepté ni repoussé */
export function invite(app, el) {
  const s = app.store, dit = mem.get('notif-tard', 0), voir = s.kind === 'serveur' && app.partner && etat(s) === 'non' && !mem.get('notif-stop') && Date.now() - dit > 5 * 864e5;
  if (!voir) { el.replaceChildren(); return; } if (el.firstChild) return;
  const c = h(`<div class="card notif"><span class="rondn">${ic('cloche')}</span><div class="grow"><b class="t">Ne rate rien de ${esc(app.name(s.other))}</b><p class="dim sm">Messages, bisous et invitations à jouer, même appli fermée.</p></div><div class="row"><button class="b s" data-oui>Activer les notifications</button><button class="lien" data-tard>Plus tard</button></div></div>`);
  $('[data-oui]', c).onclick = async () => { if (await activer(app)) { toast('C’est activé ! Tu peux choisir lesquelles dans Nous, Réglages.', { ms: 5000 }); } invite(app, el); }; $('[data-tard]', c).onclick = () => { mem.set('notif-tard', Date.now()); el.replaceChildren(); }; el.replaceChildren(c);
}
