// Le grand quiz : dix questions à quatre réponses, chronomètre, série de bonnes réponses, joker moitié-moitié et question finale double.
import { THEMES, TOUTES, DIFFICULTES } from '../data/trivia.js';
import { mem } from '../store/base.js';
import { sfx, buzz } from '../ui/sfx.js';
import { $, $$, ic, esc, toast } from '../ui/dom.js';
import { clamp, num, rng } from './outils.js';
import { plateau } from './plateau.js';

export const MANCHES = 10, TEMPS = 16;
/** 100 à 200 points selon la vitesse, plus un bonus de série ; la dernière compte double */
export const valeur = (s, serie, fin) => (Math.round(100 + 100 * clamp(1 - s / TEMPS, 0, 1)) + 25 * clamp(serie - 1, 0, 4)) * (fin ? 2 : 1);
const melange = (L, r) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = r.int(i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L; };
/** choisit les questions : d'abord celles jamais vues, et des thèmes variés pour le mélange */
export function tirer(k, r, vues = [], n = MANCHES, niv = 0) {
  const J = new Map(vues.map((x, i) => [x, vues.length - i])), age = (x) => J.get(x.join(':')) || 0, L = melange((THEMES[k] ? THEMES[k].l.map((_, i) => [k, i]) : TOUTES).filter(([q, i]) => !niv || THEMES[q].l[i].n === niv), r).sort((a, b) => age(a) - age(b)); if (THEMES[k]) return L.slice(0, n);
  const pris = {}, R = []; for (const vu of [false, true]) for (const tour of [1, 2, 99]) for (const x of L) { if (age(x) > 0 !== vu) continue; if (R.length === n) return melange(R, r); if (R.includes(x) || (pris[x[0]] || 0) >= tour) continue; pris[x[0]] = (pris[x[0]] || 0) + 1; R.push(x); } return R;
}
/** questions reçues de l'autre téléphone : on ne garde que ce qui existe */
export const propre = (l) => Array.isArray(l) ? l.filter((x) => Array.isArray(x) && Object.hasOwn(THEMES, x[0]) && THEMES[x[0]].l[x[1]]).slice(0, 20) : [];
export const ordre = (seed, n) => melange([0, 1, 2, 3], rng((seed + n * 7919) >>> 0));
const theme = () => { const t = mem.get('quiz-theme', 'tout'); return THEMES[t] ? t : 'tout'; }, niveau = () => { const n = mem.get('quiz-niveau', 0); return DIFFICULTES[n] ? n : 0; };

function create(c) {
  let L = null, O = [], n = -1, phase = 'attente', t = 0, pts = 0, lui = 0, bons = 0, serie = 0, rep = null, sien = null, futur = null, on = false, fini = false, envoi = 0, ack = false, joker = true, attente = 0, tic = 0, vite = false;
  const T = plateau(c, 'quiz', maj); T.jeu.innerHTML = '<div class="qz-carte"><span class="qz-theme"></span><p class="qz-q" aria-live="polite">On choisit les questions…</p><p class="qz-info" hidden></p></div><div class="qz-rang"><div class="ch-barre"><i></i></div><button type="button" class="b j s" data-joker hidden>50/50</button></div>'; T.bas.classList.add('ch-choix'); const q = $('.qz-q', T.jeu), chip = $('.qz-theme', T.jeu), info = $('.qz-info', T.jeu), barre = $('.ch-barre i', T.jeu), bJ = $('[data-joker]', T.jeu); c.top.innerHTML = '<div class="jeton num" data-t></div>'; const haut = $('[data-t]', c.top), fin = () => n === L.length - 1; haut.textContent = theme() === 'tout' ? 'Mélange' : THEMES[theme()].n;
  if (c.isHost) L = tirer(theme(), rng(c.seed), mem.get('quiz-vues', []), MANCHES, niveau());
  c.net.on('ql', (l) => { if (c.isHost) return; if (!L) { const x = propre(l); if (x.length < 4) return; L = x; } c.net.send('qa', 1); }); c.net.on('qa', () => { ack = true; });
  c.net.on('qg', (m) => { if (!c.isHost && L && Number.isInteger(m) && m > n && m < L.length) lancer(m); });
  const compter = (m) => { sien = m; if (O[m.i] === 0) lui += clamp(Math.round(num(m.v)), 0, 700); };
  c.net.on('qr', (m) => { if (!m || !Number.isInteger(m.n)) return; if (m.n > n) { futur = m; return; } if (m.n !== n || sien) return; compter(m); $(`[data-j=${c.other}]`, T.el).classList.add('ok'); if (phase === 'question') { sfx('tap'); T.joue(c.other, 'pense', 'malin', 1.5); } else montrer(); });
  function lancer(m) {
    n = m; phase = 'question'; t = tic = 0; rep = sien = null; vite = false; const [k, i] = L[n], x = THEMES[k].l[i]; O = ordre(c.seed, n); mem.set('quiz-vues', [`${k}:${i}`, ...mem.get('quiz-vues', []).filter((y) => y !== `${k}:${i}`)].slice(0, TOUTES.length));
    $$('.pl-noms .ok', T.el).forEach((e) => e.classList.remove('ok')); haut.textContent = `${n + 1}/${L.length} ${'★'.repeat(x.n)}`; haut.title = DIFFICULTES[x.n][1]; chip.textContent = THEMES[k].n + (fin() ? ' · points doublés' : ''); chip.dataset.k = k; q.setAttribute('translate', 'no'); info.setAttribute('translate', 'no'); q.textContent = x.q.replace(/ ([?!:»])/g, '\u00a0$1'); info.hidden = true; $('.qz-carte', T.jeu).classList.toggle('double', fin()); bJ.hidden = !joker; bJ.disabled = false;
    T.bas.classList.remove('fige'); T.bas.innerHTML = O.map((o, j) => `<button type="button" data-i="${j}" style="animation-delay:${.25 + j * .07}s"><b translate="no">${esc(x.r[o])}</b><i class="qz-qui"></i></button>`).join(''); T.tous('pense', 'calme', 2); if (fin()) sfx('sonne');
    if (futur?.n === n) { const f = futur; futur = null; compter(f); $(`[data-j=${c.other}]`, T.el).classList.add('ok'); }
  }
  bJ.onclick = () => { if (!joker || phase !== 'question' || rep) return; joker = false; bJ.hidden = true; sfx('pop'); const F = [0, 1, 2, 3].filter((j) => O[j]), g = F[rng((c.seed + n) >>> 0).int(3)]; for (const j of F) if (j !== g) { const b = $(`[data-i="${j}"]`, T.bas); b.disabled = true; b.classList.add('parti'); } };
  T.bas.addEventListener('click', (e) => {
    if (phase === 'reponse') { if (c.solo && t > .8) vite = true; return; }
    const b = e.target.closest('[data-i]'); if (!b || b.disabled || phase !== 'question' || rep) return; const i = +b.dataset.i, s = Math.round(t * 10) / 10, ok = O[i] === 0; buzz(10); let v = 0;
    if (ok) { serie++; bons++; v = valeur(s, serie, fin()); pts += v; sfx('bien'); T.mot(serie > 2 ? `+${v}\nSérie de ${serie} !` : `+${v}`, 50, 40, 'gros'); T.joue(c.me, 'hourra', 'joie', 2); T.fete(c.me, 8 + serie * 3); } else { serie = 0; sfx('rate'); T.joue(c.me, 'boude', 'oh', 2); }
    rep = { n, i, s, v }; c.net.send('qr', rep); b.classList.add('choisi', ok ? 'juste' : 'faux'); T.bas.classList.add('fige'); bJ.disabled = true; T.score(c.me, pts); $(`[data-j=${c.me}]`, T.el).classList.add('ok');
  });
  /** qui a répondu quoi */
  function montrer() { $$('[data-i]', T.bas).forEach((b, i) => { b.disabled = true; b.classList.toggle('juste', !O[i]); b.classList.toggle('faux', !!O[i] && (rep?.i === i || sien?.i === i)); if (!c.solo) $('.qz-qui', b).innerHTML = [[rep, c.me], [sien, c.other]].filter(([r]) => r?.i === i).map(([, w]) => `<em class="q${w}">${esc(c.name(w).slice(0, 10))}</em>`).join(''); }); T.score(c.other, c.solo ? 0 : lui); }
  function reveler() {
    phase = 'reponse'; t = 0; T.bas.classList.remove('fige'); bJ.disabled = true; montrer(); const x = THEMES[L[n][0]].l[L[n][1]]; if (x.i) { info.textContent = x.i; info.hidden = false; }
    if (!rep) { serie = 0; T.joue(c.me, 'pense', 'oh', 2); } if (!c.solo && sien) { if (O[sien.i] === 0) { T.joue(c.other, 'hourra', 'joie', 2); T.fete(c.other, 8); } else T.joue(c.other, 'boude', 'oh', 2); }
  }
  function maj(dt) {
    if (!c.solo && c.isHost && !ack && (envoi -= dt) <= 0) { envoi = 1; c.net.send('ql', L); } if (!on) return; t += dt;
    if (phase === 'attente') { attente += dt; if (c.isHost && (c.solo || ack)) { c.net.send('qg', 0); lancer(0); } else if (attente > 18) { on = false; toast('La partie n’a pas pu démarrer.'); c.room.bye(); } return; }
    if (phase === 'question') { barre.style.transform = `scaleX(${clamp(1 - t / TEMPS, 0, 1)})`; barre.classList.toggle('presse', t > TEMPS - 5); if (!rep && t > TEMPS - 5 && Math.floor(t) > tic) { tic = Math.floor(t); sfx('bip'); } if (t >= TEMPS || rep && (c.solo || sien) && t - rep.s > .35) reveler(); }
    else if (phase === 'reponse' && (vite || t > (c.isHost ? (info.hidden ? 3 : 4.6) : 8))) { if (n + 1 < L.length) { if (c.isHost) { c.net.send('qg', n + 1); lancer(n + 1); } else if (t > 14) { on = false; toast('La partie s’est arrêtée.'); c.room.bye(); } } else { on = false; phase = 'fin'; if (c.solo) c.finish({ equipe: true, total: pts, etoiles: [4, 6, 9].filter((x) => bons >= x).length, titre: bons === L.length ? 'Sans faute !' : undefined, detail: `${bons} bonne${bons > 1 ? 's' : ''} réponse${bons > 1 ? 's' : ''} sur ${L.length}` }); else if (c.isHost) c.finish({ gagnant: pts === lui ? null : pts > lui ? c.me : c.other, points: { [c.me]: pts, [c.other]: lui } }); else { on = true; phase = 'fin'; } } }
  }
  T.score(c.me, 0); if (!c.solo) T.score(c.other, 0);
  return { view: T.view, start() { on = true; }, dispose() { fini = true; on = false; T.fermer(); }, test: { get L() { return L; }, get O() { return O; }, get n() { return n; }, get phase() { return phase; }, get pts() { return pts; }, get lui() { return lui; }, get bons() { return bons; } } };
}
export default { id: 'trivia', titre: 'Le grand quiz', court: 'Dix questions, quatre réponses, et pas de triche !', regle: 'Dix questions, quatre réponses. Plus tu es rapide, plus tu marques, et les séries rapportent un bonus. La dernière compte double.', aide: '', seul: 'Jouer sans attendre',
  avant: () => { const k = theme(); return `<div class="ch-themes" role="group" aria-label="Thème">${[['tout', 'Mélange'], ...Object.entries(THEMES).map(([i, x]) => [i, x.n])].map(([i, x]) => `<button type="button" data-x="${i}" aria-pressed="${i === k}">${esc(x)}</button>`).join('')}</div><div class="ch-themes qz-niv" role="group" aria-label="Difficulté">${DIFFICULTES.map(([i, x]) => `<button type="button" data-x="n${i}" class="nv${i}" aria-pressed="${i === niveau()}">${esc(x)}</button>`).join('')}</div>`; },
  onextra(r, x) { /^n\d$/.test(x) ? mem.set('quiz-niveau', +x[1]) : mem.set('quiz-theme', x); r.showLobby(); }, f: '#ffd76b', o: '#8a5a00', ciel: 'linear-gradient(#ffd98a,#ffb7c9)', create };
