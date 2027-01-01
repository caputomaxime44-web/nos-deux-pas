// Devine la chanson : un extrait passe, quatre réponses, le plus rapide marque le plus. Seul ou en duel.
import { THEMES } from '../data/chansons.js';
import { mem } from '../store/base.js';
import { sfx, buzz } from '../ui/sfx.js';
import * as son from '../ui/lecteur.js';
import { h, $, $$, ic, esc, toast } from '../ui/dom.js';
import { clamp, num, rng } from './outils.js';
import { plateau } from './plateau.js';

export const MANCHES = 8, TEMPS = 20;
/** l'iPhone n'autorise le son qu'après un toucher : on ouvre le lecteur dès les boutons du salon */
const geste = () => son.ouvrir();
const nu = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
/** points d'une bonne réponse : de 100 à 200 selon la vitesse */
export const valeur = (s) => Math.round(100 + 100 * clamp(1 - s / TEMPS, 0, 1));
/** prépare les manches : morceaux écoutables et trois fausses réponses crédibles */
export function manches(extraits, liste, r, n = MANCHES) {
  const M = [], pris = new Set(); for (const x of extraits) { if (M.length === n) break; const cle = nu(x.a + x.t); if (!x.p || pris.has(cle)) continue; pris.add(cle);
    const F = [], vu = new Set([nu(x.t)]), art = new Set([nu(x.a)]), L = liste.slice(); for (let i = L.length - 1; i > 0; i--) { const j = r.int(i + 1); [L[i], L[j]] = [L[j], L[i]]; }
    for (const strict of [1, 0]) for (const [a, t] of L) { if (F.length === 3) break; if (vu.has(nu(t)) || strict && art.has(nu(a))) continue; vu.add(nu(t)); art.add(nu(a)); F.push([a, t]); }
    if (F.length < 3) continue; const b = r.int(4); F.splice(b, 0, [x.a, x.t]); M.push({ p: x.p, c: x.c || '', o: F, b }); }
  return M;
}
const propre = (l) => Array.isArray(l) ? l.slice(0, 12).filter((m) => m && /^https:\/\/[\w.-]+\.dzcdn\.net\//.test(m.p) && Array.isArray(m.o) && m.o.length === 4 && m.o.every((o) => Array.isArray(o) && o.length === 2 && o.every((x) => typeof x === 'string')) && [0, 1, 2, 3].includes(m.b)).map((m) => ({ p: m.p, c: /^https:\/\/[\w.-]+\.dzcdn\.net\//.test(m.c) ? m.c : '', b: m.b, o: m.o.map((o) => o.map((x) => x.slice(0, 90))) })) : [];
const theme = () => { const t = mem.get('theme', '2000'); return t === 'top' || THEMES[t] ? t : '2000'; };

async function chercher(c, k) {
  const r = rng(c.seed), S = c.app.store; let L, q; if (k === 'top') q = 'top'; else { const T = THEMES[k].l.slice(), J = new Set(mem.get('chansons-vues', [])); for (let i = T.length - 1; i > 0; i--) { const j = r.int(i + 1); [T[i], T[j]] = [T[j], T[i]]; } T.sort((a, b) => J.has(a[0]) - J.has(b[0])); L = THEMES[k].l.map(([, a, t]) => [a, t]); q = 'i=' + T.slice(0, 11).map((x) => x[0]).join(); }
  const a = await fetch(`/api/extraits/${S.room}?${q}`); if (!a.ok) throw new Error('extraits ' + a.status); let E = await a.json(); if (k === 'top') { L = E.map((x) => [x.a, x.t]); for (let i = E.length - 1; i > 0; i--) { const j = r.int(i + 1); [E[i], E[j]] = [E[j], E[i]]; } }
  const M = manches(E, L, r); if (M.length < 4) throw new Error('trop peu d’extraits'); mem.set('chansons-vues', [...new Set([...E.map((x) => x.id), ...mem.get('chansons-vues', [])])].slice(0, 160)); return M;
}
function create(c) {
  let M = null, n = -1, phase = 'attente', t = 0, pts = 0, lui = 0, bons = 0, rep = null, sien = null, on = false, fini = false, envoi = 0, ack = false, pretL = false, joue = false, suite = 0, passe = 0, attente = 0, k = theme();
  const T = plateau(c, 'chanson', maj); T.jeu.innerHTML = '<div class="ch-disque"><i></i><img alt="" hidden><button type="button" class="b j" data-ecoute hidden></button><div class="ch-onde" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><p class="ch-titre" aria-live="polite">On prépare la playlist…</p><div class="ch-barre"><i></i></div><button type="button" class="ch-aide" data-son hidden>Tu n’entends rien ?</button>'; const ondes = $$('.ch-onde i', T.jeu), bS = $('[data-son]', T.jeu); const D = $('.ch-disque', T.jeu), img = $('img', D), titre = $('.ch-titre', T.jeu), barre = $('.ch-barre i', T.jeu), bE = $('[data-ecoute]', D); bE.innerHTML = `${ic('jouer')}Écouter`; T.bas.classList.add('ch-choix'); c.top.innerHTML = '<div class="jeton num" data-t></div>'; const haut = $('[data-t]', c.top); haut.textContent = k === 'top' ? 'Du moment' : THEMES[k].n; geste();
  const rate = () => { if (fini || M) return; toast('Impossible de charger les chansons pour l’instant. Réessayez dans un moment.'); c.room.bye(); };
  if (c.isHost) (c.app.store.kind === 'serveur' ? chercher(c, k) : Promise.reject(new Error('hors ligne'))).then((L) => { if (!fini) { M = L; pretes(); } }).catch((e) => { console.warn(e.message); rate(); });
  const pretes = () => { titre.textContent = 'Tendez l’oreille…'; const deux = Promise.allSettled(M.slice(0, 2).map((m) => son.preparer(m.p))); Promise.race([deux, new Promise((r) => setTimeout(r, 9000))]).then(() => { if (fini) return; charge = true; if (!c.isHost) c.net.send('sp', 1); M.forEach((m) => son.charger(m.p)); }); };
  c.net.on('sg', (m) => { if (c.isHost || !m) return; if (!M) { const L = propre(m.l); if (L.length < 4) return; M = L; if (typeof m.n === 'string') haut.dataset.n = m.n.slice(0, 30); pretes(); } else if (charge) c.net.send('sp', 1); });
  c.net.on('sp', () => { ack = true; });
  c.net.on('go', (m) => { if (!c.isHost && M && m > n && m < M.length) lancer(m); });
  c.net.on('rp', (m) => { if (!m || m.n !== n || sien) { if (m && m.n > n) futur = m; return; } sien = m; lui += m.i === M[n].b ? valeur(num(m.s, TEMPS)) : 0; T.joue(c.other, 'pense', 'malin', 1.5); $(`[data-j=${c.other}]`, T.el).classList.add('ok'); if (phase === 'ecoute') sfx('tap'); });
  c.net.on('fz', () => { if (!c.isHost || phase !== 'ecoute') return; passe = 1; });
  let futur = null, charge = false, force = 0, avis = 0;
  function ecouter() {
    joue = false; bE.hidden = true; D.classList.remove('enroute'); const m = n; if (M[n + 1]) setTimeout(() => { if (!fini) son.preparer(M[n + 1]?.p || M[n].p); }, 2500);
    son.jouer(M[n].p, { joue() { if (m === n) { joue = true; bE.hidden = true; D.classList.add('enroute'); } }, bloque() { if (m === n && phase === 'ecoute') bE.hidden = false; }, erreur() { if (m === n && phase === 'ecoute' && !joue) { titre.textContent = 'Cet extrait ne veut pas passer, on continue !'; passe = 1; c.net.send('fz', n); } } });
  }
  bE.onclick = () => son.relancer(); bS.onclick = () => { son.relancer(avis++ > 0); toast(avis === 1 ? 'Monte le volume avec les boutons du téléphone, et enlève le mode silencieux.' : 'On essaie autrement. Vérifie aussi qu’aucun écouteur Bluetooth n’est connecté.'); };
  function lancer(m) {
    n = m; phase = 'ecoute'; t = 0; rep = sien = null; passe = 0; img.hidden = true; D.classList.remove('vu', 'enroute'); $$('.pl-noms .ok', T.el).forEach((x) => x.classList.remove('ok')); titre.textContent = 'C’est quoi, cette chanson ?'; haut.textContent = `${n + 1}/${M.length}`; T.bas.innerHTML = M[n].o.map(([a, x], i) => `<button type="button" translate="no" data-i="${i}" style="animation-delay:${i * .06}s"><b>${esc(x)}</b><span>${esc(a)}</span></button>`).join(''); bS.hidden = false; T.tous('danse', 'joie'); ecouter(); if (futur?.n === n) { const f = futur; futur = null; sien = f; lui += f.i === M[n].b ? valeur(num(f.s, TEMPS)) : 0; }
  }
  T.bas.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b || phase !== 'ecoute' || rep) return; const i = +b.dataset.i, s = Math.round(t * 10) / 10; rep = { n, i, s }; c.net.send('rp', rep); b.classList.add('choisi'); T.bas.classList.add('fige'); buzz(10); const ok = i === M[n].b; if (ok) { const v = valeur(s); pts += v; bons++; suite++; sfx('bien'); T.mot(`+${v}`, 50, 30, 'gros'); T.joue(c.me, 'hourra', 'joie', 2); T.fete(c.me, 12); } else { suite = 0; sfx('rate'); T.joue(c.me, 'boude', 'oh', 2); } b.classList.add(ok ? 'juste' : 'faux'); T.score(c.me, pts); $(`[data-j=${c.me}]`, T.el).classList.add('ok'); if (!c.solo && !sien) titre.textContent = `On attend ${c.name(c.other)}…`; });
  function reveler() { phase = 'reponse'; t = 0; T.bas.classList.remove('fige'); $$('[data-i]', T.bas).forEach((b, i) => { b.disabled = true; b.classList.toggle('juste', i === M[n].b); b.classList.toggle('faux', rep?.i === i && i !== M[n].b); }); const [a, x] = M[n].o[M[n].b]; titre.innerHTML = `<span translate="no"><b>${esc(x)}</b> · ${esc(a)}</span>`; if (M[n].c) { img.onload = () => { img.hidden = false; D.classList.add('vu'); }; img.src = M[n].c; } T.score(c.me, pts); if (!c.solo) { T.score(c.other, lui); if (sien?.i === M[n].b) { T.joue(c.other, 'hourra', 'joie', 2); T.fete(c.other, 8); } } if (!rep) { suite = 0; T.joue(c.me, 'pense', 'oh', 2); } }
  function maj(dt) {
    if (!c.solo && c.isHost && M && !ack && (envoi -= dt) <= 0) { envoi = 1; c.net.send('sg', { l: M }); }
    if (!on) return; t += dt; if (phase !== 'attente') { force += (son.niveau() - force) * Math.min(1, dt * 14); ondes.forEach((x, i) => { x.style.transform = `scaleY(${(.12 + force * (1.1 + .75 * Math.sin(t * (7 + i * 2.3) + i * 1.7))).toFixed(2)})`; }); }
    if (phase === 'attente') { attente += dt; if (M && charge && c.isHost && (c.solo || ack)) { c.net.send('go', 0); lancer(0); } else if (attente > 26) { on = false; rate(); if (M) { toast('La partie n’a pas pu démarrer.'); c.room.bye(); } } return; }
    if (phase === 'ecoute') { if (!joue && t > 6) joue = true; barre.style.transform = `scaleX(${clamp(1 - t / TEMPS, 0, 1)})`; if (t >= TEMPS || passe && (passe += dt) > 2.6 || rep && (c.solo || sien)) { if (!(rep && t < .4)) reveler(); } }
    else if (phase === 'reponse') { if (t > 3.2) son.volume(clamp(1 - (t - 3.2) * 1.2, 0, 1)); if (t > (c.isHost ? 4 : 7)) { if (n + 1 < M.length) { if (c.isHost) { c.net.send('go', n + 1); lancer(n + 1); } } else { on = false; phase = 'fin'; son.pause(); bS.hidden = true; if (c.solo) c.finish({ equipe: true, total: pts, etoiles: [3, 5, 7].filter((x) => bons >= x).length, detail: `${bons} chanson${bons > 1 ? 's' : ''} trouvée${bons > 1 ? 's' : ''} sur ${M.length}` }); else if (c.isHost) c.finish({ gagnant: pts === lui ? null : pts > lui ? c.me : c.other, points: { [c.me]: pts, [c.other]: lui } }); } } }
  }
  const cache = () => { if (document.hidden) son.pause(); else if (phase === 'ecoute') son.reprendre(); }; document.addEventListener('visibilitychange', cache);
  T.score(c.me, 0); if (!c.solo) T.score(c.other, 0);
  return { view: T.view, start() { on = true; }, dispose() { fini = true; on = false; document.removeEventListener('visibilitychange', cache); son.fermer(); T.fermer(); }, test: { get M() { return M; }, get n() { return n; }, get phase() { return phase; }, get pts() { return pts; }, get lui() { return lui; }, get joue() { return joue; }, son: son.etat } };
}
export default { id: 'chanson', titre: 'Devine la chanson', court: '30 secondes pour trouver le titre, à fond le son.', regle: 'Un extrait passe : trouve le bon titre parmi quatre. Plus tu réponds vite, plus tu marques. Monte le son !', aide: '', seul: 'Jouer sans attendre',
  avant: () => { const k = theme(); return `<div class="ch-themes" role="group" aria-label="Thème">${[['top', 'Du moment'], ...Object.entries(THEMES).map(([i, x]) => [i, x.n])].map(([i, x]) => `<button type="button" data-x="${i}" aria-pressed="${i === k}">${esc(x)}</button>`).join('')}</div><button class="b n full" data-x="!son">${ic('son')}Tester le son</button>`; },
  onextra(r, x) { if (x === '!son') return son.essai().then((ok) => toast(ok ? 'Tu entends l’air ? Sinon, monte le volume et enlève le mode silencieux.' : 'Le téléphone bloque encore le son : touche une nouvelle fois.')); mem.set('theme', x); r.showLobby(); },
  geste, f: '#7fd6c4', o: '#1b7a6c', ciel: 'linear-gradient(#8fe0d0,#fff0c9)', create };
