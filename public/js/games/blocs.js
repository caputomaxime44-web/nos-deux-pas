// Blocs en folie : on pose des pièces sur une grille, les lignes pleines éclatent. Seul pour le record, ou en duel avec les mêmes pièces.
import { sfx, buzz } from '../ui/sfx.js';
import { h, $, $$ } from '../ui/dom.js';
import { clamp, num, rng } from './outils.js';
import { plateau } from './plateau.js';

export const N = 8, DUREE = 150;
const BASE = [['11'], ['111'], ['1111'], ['11111'], ['11', '11'], ['111', '111'], ['111', '111', '111'], ['10', '11'], ['100', '111'], ['100', '100', '111'], ['010', '111'], ['110', '011'], ['10', '01'], ['1']], POIDS = [3, 4, 4, 2, 5, 3, 2, 5, 5, 3, 4, 3, 1, 1];
const tourne = (p) => [...p[0]].map((_, x) => p.map((l) => l[x]).reverse().join('')), miroir = (p) => p.map((l) => [...l].reverse().join(''));
/** toutes les pièces, dans tous les sens : { c: cases [x, y], l, h, p: poids } */
export const FORMES = BASE.flatMap((b, i) => { const vu = new Set(), L = []; for (let p of [b, miroir(b)]) for (let r = 0; r < 4; r++) { const k = p.join('/'); if (!vu.has(k)) { vu.add(k); L.push(p); } p = tourne(p); } return L.map((p) => ({ c: p.flatMap((l, y) => [...l].map((v, x) => v === '1' && [x, y]).filter(Boolean)), l: p[0].length, h: p.length, p: POIDS[i] / L.length })); });
const SOMME = FORMES.reduce((n, f) => n + f.p, 0);
export const vide = () => new Array(N * N).fill(0);
export const peut = (g, f, x, y) => FORMES[f].c.every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && Y >= 0 && X < N && Y < N && !g[Y * N + X]; });
export const place = (g, f) => { for (let y = 0; y <= N - FORMES[f].h; y++) for (let x = 0; x <= N - FORMES[f].l; x++) if (peut(g, f, x, y)) return true; return false; };
/** lignes et colonnes pleines : { cases, n } */
export function pleines(g) { const s = new Set(); let n = 0; for (let i = 0; i < N; i++) { const L = [], C = []; for (let k = 0; k < N; k++) { L.push(i * N + k); C.push(k * N + i); } for (const q of [L, C]) if (q.every((k) => g[k])) { n++; q.forEach((k) => s.add(k)); } } return { cases: s, n }; }
/** pose une pièce : grille d'après, points, suite de lignes */
export function jouer(e, f, x, y, coul) {
  const g = e.g.slice(); for (const [a, b] of FORMES[f].c) g[(y + b) * N + x + a] = coul; const { cases, n } = pleines(g); let pts = FORMES[f].c.length, suite = e.suite, rate = e.rate;
  if (n) { suite++; rate = 0; pts += 10 * n * (n + 1) / 2 * Math.min(8, suite); for (const k of cases) g[k] = 0; } else if (++rate > 2) suite = 0;
  const net = n && g.every((k) => !k); if (net) pts += 150; return { g, pts, suite, rate, n, cases, net: !!net };
}
/** le tirage du tour n, le même pour les deux ; en solo on tient compte de la grille pour ne pas bloquer d'un coup */
export function tirage(seed, n, g) { const r = rng(seed + n * 7919), une = () => { let v = r() * SOMME; for (let i = 0; i < FORMES.length; i++) if ((v -= FORMES[i].p) <= 0) return i; return 0; }; let L; for (let k = 0; k < 14; k++) { L = [une(), une(), une()]; if (!g || L.every((f) => place(g, f))) break; } return L.map((f) => ({ f, c: 1 + r.int(7) })); }

function create(c) {
  let e = { g: vide(), suite: 0, rate: 0 }, tour = 0, main = [], pts = 0, lignes = 0, max = 0, reste = DUREE, on = false, fini = false, prise = null, choisi = -1, pause = 0, autre = { s: 0, g: '' }, fins = {}, attente = 0, envoi = 0;
  const T = plateau(c, 'blocs', maj), t0 = $('.pl-jeu', T.el); t0.innerHTML = `<div class="bl-grille">${'<i></i>'.repeat(N * N)}</div>`; const G = $('.bl-grille', t0), C = $$('i', G); T.bas.classList.add('bl-main');
  c.top.innerHTML = c.solo ? '<div class="jeton num" data-r></div>' : '<div class="jeton num" data-t></div>'; if (!c.solo) { const m = h('<canvas class="bl-mini" width="8" height="8" aria-label="La grille de l’autre"></canvas>'); T.el.append(m); }
  if (c.solo) { const b = c.app.store.get('scores', `blocs:${c.me}`)?.best; $('[data-r]', c.top).textContent = b ? `Record ${b}` : 'À toi de jouer'; }
  const COUL = ['#e9ecff', '#ff6f86', '#ffb03d', '#ffd84d', '#56cf8b', '#4fb7f0', '#8f7bff', '#ff8fd0'];
  const carre = (f, k) => { const F = FORMES[f]; return `<span class="bl-p" style="--l:${F.l};--h:${F.h};--n:${Math.max(3, F.l, F.h)}">${F.c.map(([x, y]) => `<i class="c${k}" style="grid-area:${y + 1}/${x + 1}"></i>`).join('')}</span>`; };
  const peindre = () => C.forEach((n, k) => { const v = e.g[k]; if (n._v !== v) { n._v = v; n.className = v ? 'c' + v : ''; } });
  const marques = (L, cl) => { C.forEach((n) => n.classList.remove('omb', 'ecl', 'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7')); L?.forEach((k) => C[k].classList.add(...cl)); };
  function montrer() { T.bas.innerHTML = main.map((m, i) => `<button type="button" data-i="${i}" aria-label="Pièce ${i + 1}" aria-pressed="${choisi === i}" class="${m && !place(e.g, m.f) ? 'non' : ''}" ${m ? '' : 'disabled'}>${m ? carre(m.f, m.c) : ''}</button>`).join(''); }
  function piocher() { main = tirage(c.seed, tour++, c.solo ? e.g : null); montrer(); $$('.bl-p', T.bas).forEach((p, i) => { p.style.animation = `bl-arrive .35s ${i * .07}s backwards cubic-bezier(.2,1.6,.4,1)`; }); }
  const bloque = () => main.some(Boolean) && !main.some((m) => m && place(e.g, m.f));
  function poser(i, x, y) {
    const m = main[i]; if (!m || !on || pause || !peut(e.g, m.f, x, y)) return false; const r = jouer(e, m.f, x, y, m.c), F = FORMES[m.f]; main[i] = null; choisi = -1; e = { g: r.g, suite: r.suite, rate: r.rate }; pts += r.pts; lignes += r.n; max = Math.max(max, r.suite); T.score(c.me, pts); buzz(r.n ? [15, 25, 30] : 10);
    if (r.n) { for (const k of r.cases) { const [a, b] = [k % N, Math.floor(k / N)]; C[k]._v = -1; C[k].className = `c${m.c} part`; C[k].style.animationDelay = `${(Math.abs(a - x) + Math.abs(b - y)) * .022}s`; } setTimeout(() => { if (fini === 2) return; C.forEach((n) => { n.style.animationDelay = ''; if (n._v === -1) n._v = null; }); peindre(); }, 420); sfx(r.suite > 1 || r.n > 1 ? 'gagne' : 'bien'); const cx = (x + F.l / 2) / N * 100, cy = (y + F.h / 2) / N * 100; T.mot(r.net ? `Grille vide !\n+${r.pts}` : r.suite > 1 ? `Combo ×${r.suite}\n+${r.pts}` : r.n > 1 ? `${r.n} lignes !\n+${r.pts}` : `+${r.pts}`, cx, cy, r.suite > 1 || r.n > 1 || r.net ? 'gros' : ''); T.joue(c.me, r.n > 1 || r.suite > 1 ? 'hourra' : 'danse', 'joie', 1.5); T.fete(c.me, 6 + r.n * 5); } else sfx('pose');
    C.forEach((n, k) => { if (n._v !== -1 && n._v !== e.g[k]) { n._v = e.g[k]; n.className = e.g[k] ? `c${e.g[k]} neuf` : ''; } });
    if (main.every((q) => !q)) piocher(); else montrer(); dire(); if (bloque()) coince(); return true;
  }
  function coince() {
    if (c.solo) { on = false; fini = 1; T.joue(c.me, 'boude', 'triste', 3); T.joue(c.other, 'coeur', 'joie', 3); c.shout('Plus de place !', true); sfx('perdu'); setTimeout(() => { if (fini !== 2) c.finish({ equipe: true, total: pts, etoiles: [150, 500, 1200].filter((n) => pts >= n).length, detail: `${pts} points, ${lignes} ligne${lignes > 1 ? 's' : ''}${max > 1 ? `, combo ×${max}` : ''}` }); }, 1300); return; }
    pause = 2.2; T.joue(c.me, 'boude', 'oh', 2); c.shout('Bloqué ! On nettoie…', true); sfx('rate'); buzz([30, 30, 30]);   // en duel, on repart d'une grille propre
  }
  let sale = false; const dire = (tout) => { sale = true; if (!c.solo && (tout || envoi <= 0)) { sale = false; envoi = .15; c.net.send('bl', { s: pts, g: e.g.join('') }); } };
  c.net.on('bl', (m) => { if (!m) return; const s = clamp(num(m.s), 0, 1e6); if (s > autre.s + 9) { T.joue(c.other, 'hourra', 'joie', 1.2); } autre = { s, g: /^[0-7]{64}$/.test(m.g) ? m.g : autre.g }; T.score(c.other, s); mini(); if (m.f) fins[c.other] = s; });
  function mini() { const x = $('.bl-mini', T.el)?.getContext('2d'); if (x) for (let k = 0; k < 64; k++) { x.fillStyle = COUL[+autre.g[k] || 0]; x.fillRect(k % N, Math.floor(k / N), 1, 1); } }
  // ── le doigt : la pièce flotte au-dessus de lui ──
  const viser = (ev) => { const r = G.getBoundingClientRect(), q = r.width / N, F = FORMES[main[prise.i].f], X = ev.clientX, Y = ev.clientY - prise.haut; prise.el.style.transform = `translate(${X - F.l * q / 2}px,${Y - F.h * q}px)`; const x = Math.round((X - F.l * q / 2 - r.left) / q), y = Math.round((Y - F.h * q - r.top) / q); let b = null, bd = 1.3; for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) { const e2 = Math.hypot((X - F.l * q / 2 - r.left) / q - (x + a), (Y - F.h * q - r.top) / q - (y + d)); if (e2 < bd && peut(e.g, main[prise.i].f, x + a, y + d)) { bd = e2; b = [x + a, y + d]; } } const k = b && b.join(); if (k === prise.k) return; prise.k = k; prise.b = b; ombre(b, main[prise.i]); };
  function ombre(b, m) { if (!b) return marques(); const L = FORMES[m.f].c.map(([a, d]) => (b[1] + d) * N + b[0] + a), g = e.g.slice(); L.forEach((k) => { g[k] = m.c; }); const { cases } = pleines(g); marques(L, ['omb', 'o' + m.c]); cases.forEach((k) => C[k].classList.add('ecl', 'o' + m.c)); }
  const lacher = (ev, ok) => { if (!prise || ev.pointerId !== prise.id) return; const p = prise; prise = null; p.el.remove(); p.src.classList.remove('vole'); marques(); if (!ok) return; if (!p.bouge) { choisi = choisi === p.i ? -1 : p.i; sfx('tap'); montrer(); } else if (!(p.b && poser(p.i, ...p.b))) sfx('rate'); };
  T.bas.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-i]'); if (!b || prise || !on || pause) return; const i = +b.dataset.i; if (!main[i]) return; ev.preventDefault(); try { T.bas.setPointerCapture(ev.pointerId); } catch {} const q = G.getBoundingClientRect().width / N; prise = { i, id: ev.pointerId, src: b, x: ev.clientX, y: ev.clientY, haut: ev.pointerType === 'mouse' ? -FORMES[main[i].f].h * q / 2 : q * 1.3, el: h(`<div class="bl-vol" style="--q:${q}px;visibility:hidden">${carre(main[i].f, main[i].c)}</div>`) }; document.body.append(prise.el); });
  T.bas.addEventListener('pointermove', (ev) => { if (!prise || ev.pointerId !== prise.id) return; if (!prise.bouge) { if (Math.hypot(ev.clientX - prise.x, ev.clientY - prise.y) < 6) return; prise.bouge = true; prise.el.style.visibility = ''; prise.src.classList.add('vole'); choisi = -1; sfx('prend'); } viser(ev); });
  T.bas.addEventListener('pointerup', (ev) => lacher(ev, true)); T.bas.addEventListener('pointercancel', (ev) => lacher(ev)); T.bas.addEventListener('keydown', (ev) => { const b = ev.target.closest('[data-i]'); if (b && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); choisi = +b.dataset.i; montrer(); } });
  // une pièce touchée puis une case touchée : on la pose là
  G.addEventListener('click', (ev) => { const k = C.indexOf(ev.target.closest('i')); if (k < 0 || choisi < 0) return; const F = FORMES[main[choisi].f], x = k % N, y = Math.floor(k / N); let b = null, bd = 9; for (const [a, d] of F.c) if (peut(e.g, main[choisi].f, x - a, y - d)) { const z = Math.hypot(a - (F.l - 1) / 2, d - (F.h - 1) / 2); if (z < bd) { bd = z; b = [x - a, y - d]; } } if (!b || !poser(choisi, ...b)) sfx('rate'); });
  function maj(dt) {
    envoi -= dt; if (sale && envoi <= 0) dire(); if (pause > 0 && (pause -= dt) <= 0) { pause = 0; e = { g: vide(), suite: 0, rate: 0 }; peindre(); montrer(); dire(true); sfx('pouf'); }
    if (c.solo || !on && !fini) return; const t = $('[data-t]', c.top);
    if (on) { reste -= dt; const s = Math.max(0, Math.ceil(reste)), x = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (t.textContent !== x) { t.textContent = x; if (s <= 10 && s) sfx('bip'); if (s % 3 === 0) dire(true); }
      if (reste <= 0) { on = false; fini = 1; fins[c.me] = pts; prise?.el.remove(); prise = null; marques(); c.shout('Temps !'); sfx('gagne'); c.net.send('bl', { s: pts, g: e.g.join(''), f: 1 }); } }
    else if (fini === 1) { attente += dt; if (attente > .8 && Math.floor(attente * 2) !== Math.floor((attente - dt) * 2)) c.net.send('bl', { s: pts, g: e.g.join(''), f: 1 }); if (c.isHost && attente > 1 && (fins[c.other] != null || attente > 5)) { fini = 3; const a = pts, b = fins[c.other] ?? autre.s; c.finish({ gagnant: a === b ? null : a > b ? c.me : c.other, points: { [c.me]: a, [c.other]: b } }); } }
  }
  T.score(c.me, 0); if (!c.solo) T.score(c.other, 0); peindre(); mini();
  return { view: T.view, start() { on = true; piocher(); T.joue(c.other, c.solo ? 'coucou' : 'repos', 'joie', 2); }, dispose() { fini = 2; on = false; prise?.el.remove(); T.fermer(); }, test: { poser, get e() { return e; }, get main() { return main; }, get pts() { return pts; }, get pause() { return pause; }, grille(g) { e = { ...e, g }; peindre(); montrer(); if (bloque()) coince(); }, set reste(x) { reste = x; }, piocher } };
}
export default { id: 'blocs', titre: 'Blocs en folie', court: 'Remplis des lignes, fais-les éclater !', regle: 'Glisse les pièces sur la grille. Une ligne ou une colonne pleine éclate, et les combos rapportent gros. À deux : mêmes pièces, 2 min 30, le meilleur score gagne.', aide: '', seul: 'Jouer pour le record', f: '#a99bff', o: '#4a3aa8', ciel: 'linear-gradient(#b7aaff,#ffd9ec)', create };
