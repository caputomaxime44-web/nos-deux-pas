// Les paires : un jeu de mémoire avec nos petits objets ou nos photos. Seul en trois grilles, ou chacun son tour.
import * as THREE from '../../vendor/three.module.min.js';
import { meuble, allumer } from './meubles.js';
import { disposeTree } from '../three/models.js';
import { light, stage } from '../three/stage.js';
import { mem } from '../store/base.js';
import { sfx, buzz } from '../ui/sfx.js';
import { h, $, $$, ic, toast } from '../ui/dom.js';
import { clamp, num, rng } from './outils.js';
import { plateau } from './plateau.js';

export const OBJETS = ['ours', 'canard', 'cactus', 'burger', 'pizza', 'gateau', 'lapinp', 'chatp', 'pingp', 'citrouille', 'fantome', 'avion', 'voilier', 'eiffel', 'boules', 'cocktail', 'crepes', 'taxi', 'gramo', 'tulipes', 'coquillage', 'trophee', 'phare', 'vin', 'reveil', 'fondue', 'boiteam', 'globe'];
const SOLO = [6, 8, 10], DUO = 10, TOUR = 20;
/** mélange partagé : la même graine donne la même table */
export function table(seed, faces) { const r = rng(seed), L = [...faces, ...faces]; for (let i = L.length - 1; i > 0; i--) { const j = r.int(i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L; }
/** rejoue une suite de coups : cartes retournées une à une, -1 = temps écoulé. À qui le tour, qui a trouvé quoi. */
export function derouler(T, coups, premier) {
  const qui = new Array(T.length).fill(null); let q = premier, ouv = [], n = 0; const autre = { a: 'b', b: 'a' };
  for (const k of coups) { if (k === -1) { ouv = []; q = autre[q]; continue; } if (!Number.isInteger(k) || k < 0 || k >= T.length || qui[k]) continue; if (ouv.length === 2) ouv = []; if (ouv.includes(k)) continue; ouv.push(k); if (ouv.length === 2) { n++; if (T[ouv[0]] === T[ouv[1]]) { qui[ouv[0]] = qui[ouv[1]] = q; ouv = []; } else { q = autre[q]; } } }
  return { qui, q, ouv, n };
}
/** les photos partagées, les plus récentes d'abord */
const photos = (s) => [...new Set([...s.all('photos'), ...s.all('msgs').filter((m) => m.kind === 'photo')].sort((a, b) => b.t - a.t).map((p) => p.blob).filter(Boolean))];
let images = null;
function dessins() {
  if (images) return images; const L = OBJETS.map((k) => meuble(k)), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .1, 60), b = new THREE.Box3(), o = new THREE.Vector3(), z = new THREE.Vector3(); light(s, { shadow: false, amb: 2.3, power: 2.3 }); L.forEach((g) => { allumer(g, .4); g.visible = false; s.add(g); });
  const u = stage.planche(L.length, 7, 190, s, cam, (i) => { L.forEach((g, j) => { g.visible = i === j; }); b.setFromObject(L[i]); b.getCenter(o); const r = b.getSize(z).length() / 2; cam.position.copy(o).addScaledVector(new THREE.Vector3(.5, .45, 1).normalize(), r / Math.sin(11 * Math.PI / 180)); cam.lookAt(o); }); disposeTree(s); if (stage.renderer) images = u; return u;
}
function create(c) {
  const S = c.app.store, avec = mem.get('paires-photos', false) && photos(S).length >= 6, urls = new Map(); let tirees, cartes = [], coups = [], premier, on = false, vu = { à: [], q: c.me, ouv: [], n: 0 }, montre = [], bloc = 0, chrono = 0, manche = 0, total = 0, joues = 0, temps = 0, fini = false, sac = 0, cap = 0, recu = 0, pret = false;
  const T = plateau(c, 'paires', maj); c.top.innerHTML = '<div class="jeton num" data-t></div>'; const haut = $('[data-t]', c.top), u = dessins();
  const choisir = (n, r) => { const O = OBJETS.slice(); for (let i = O.length - 1; i > 0; i--) { const j = r.int(i + 1); [O[i], O[j]] = [O[j], O[i]]; } const ph = avec ? photos(S).slice(0, 24) : []; const L = []; while (L.length < n && ph.length) L.push('=' + ph.splice(r.int(ph.length), 1)[0]); return [...L, ...O].slice(0, n); };
  const face = (k) => { if (k[0] === '=') return `<img alt="Une photo de vous" data-b="${k.slice(1)}">`; const i = OBJETS.indexOf(k); return `<i style="background-image:url(${u});background-size:700% ${Math.ceil(OBJETS.length / 7) * 100}%;background-position:${(i % 7) / 6 * 100}% ${Math.floor(i / 7) / Math.max(1, Math.ceil(OBJETS.length / 7) - 1) * 100}%"></i>`; };
  function dresser(L, seed) {
    cartes = table(seed, L); coups = []; vu = derouler(cartes, coups, premier); montre = []; pret = true; const n = cartes.length, k = n === 12 ? [3, 4] : n === 16 ? [4, 4] : [4, 5]; T.jeu.style.setProperty('--c', k[0]); T.jeu.style.setProperty('--l', k[1]); T.jeu.innerHTML = `<div class="pa-table">${cartes.map((x, i) => `<button type="button" class="pa" data-n="${i}" aria-label="Carte ${i + 1}" style="animation-delay:${i * .025}s"><span><b>${ic('coeur')}</b><em>${face(x)}</em></span></button>`).join('')}</div>`;
    for (const im of $$('img[data-b]', T.jeu)) { const b = im.dataset.b; (urls.has(b) ? Promise.resolve(urls.get(b)) : S.url(b).then((v) => (urls.set(b, v), v))).then((v) => { im.src = v; }).catch(() => { im.replaceWith(h(`<strong>${1 + L.indexOf('=' + b)}</strong>`)); }); }
    dire();
  }
  function dire() {
    const B = $$('.pa', T.jeu); B.forEach((b, i) => { b.classList.toggle('recto', !!vu.qui[i] || montre.includes(i)); b.classList.toggle('ja', vu.qui[i] === 'a' && !c.solo); b.classList.toggle('jb', vu.qui[i] === 'b' && !c.solo); b.classList.toggle('prise', !!vu.qui[i]); });
    if (c.solo) { T.score(c.me, total); haut.textContent = `${vu.qui.filter(Boolean).length / 2}/${cartes.length / 2} paires`; } else { for (const w of 'ab') T.score(w, vu.qui.filter((x) => x === w).length / 2); T.tour(on ? vu.q : null); }
  }
  /** montre un coup, le mien comme celui de l'autre */
  function voir(k) {
    const av = vu; coups.push(k); vu = derouler(cartes, coups, premier); chrono = TOUR;
    if (k === -1) { montre = []; sfx('rate'); dire(); if (!c.solo) annoncer(); return; }
    if (av.ouv.length === 2 || !av.ouv.length) montre = []; montre.push(k); sfx('glisse'); buzz(8);
    if (vu.n === av.n) return dire(); joues++; const ok = !!vu.qui[k], w = av.q; bloc = ok ? .45 : 1.05;
    if (ok) { setTimeout(() => { if (fini) return; sfx('bien'); T.fete(w, 12); T.joue(w, 'hourra', 'joie', 1.6); if (!c.solo && !vu.qui.every(Boolean)) T.joue(w === c.me ? c.other : c.me, 'boude', 'boude', 1.2); if (cartes[k][0] === '=') T.mot('Trop mignon !'); }, 320); }
    else setTimeout(() => { if (!fini) { sfx('pop'); T.joue(w, 'pense', 'oh', 1.3); } }, 420);
    dire(); if (vu.qui.every(Boolean)) finir();
  }
  const FACE = { q: null }; const annoncer = () => { if (!on || c.solo || FACE.q === vu.q) return; FACE.q = vu.q; T.tour(vu.q); if (vu.q === c.me) { c.shout('À toi !', true); sfx('bip'); buzz(20); } };
  T.jeu.addEventListener('click', (e) => { const b = e.target.closest('.pa'); if (!b || !on || !pret || bloc > 0) return; const k = +b.dataset.n; if (!c.solo && vu.q !== c.me) { sfx('rate'); return; } if (vu.qui[k] || (vu.ouv.length === 1 && vu.ouv[0] === k)) return; voir(k); envoyer(); });
  const envoyer = () => c.net.send('pa', { c: coups });
  c.net.on('pa', (m) => { if (!m || c.solo) return; if (!pret || !Array.isArray(m.c)) return; recu = 0; const L = m.c.slice(0, 600); if (L.length > coups.length && coups.every((x, i) => x === L[i])) file.push(...L.slice(coups.length + file.length)); });
  const file = [];
  c.net.on('pd', (m) => { if (c.isHost || pret || !m || !Array.isArray(m.l) || m.l.length !== DUO || !m.l.every((x) => typeof x === 'string' && (OBJETS.includes(x) || /^=[\w:.\-]{1,120}$/.test(x)))) return; dresser(m.l, c.seed); c.net.send('po', 1); });
  c.net.on('po', () => { recu = 1; sac = 1; });
  function finir() {
    on = false; if (!c.solo) { fini = 0; T.tour(null); const a = vu.qui.filter((x) => x === 'a').length / 2, b = vu.qui.filter((x) => x === 'b').length / 2; setTimeout(() => { if (fini === true) return; if (c.isHost) c.finish({ gagnant: a === b ? null : a > b ? 'a' : 'b', points: { a, b } }); }, 1300); return; }
    const n = cartes.length / 2, g = Math.max(20, Math.round(n * 25 - Math.max(0, vu.n - n * 1.4) * 8 - temps * .8)); total += g; T.score(c.me, total); T.tous('danse', 'joie', 2.5); sfx('gagne'); T.fete(null, 24); c.shout(`+${g}`, true);
    setTimeout(() => { if (fini) return; if (++manche < SOLO.length) { poserSolo(); on = true; c.shout(`Grille ${manche + 1}`, true); } else c.finish({ equipe: true, total, etoiles: [120, 260, 380].filter((x) => total >= x).length, detail: `${SOLO.reduce((x, y) => x + y)} paires en ${joues} essais` }); }, 1900);
  }
  const poserSolo = () => { temps = 0; const r = rng(c.seed + manche * 97); premier = c.me; dresser(choisir(SOLO[manche], r), c.seed + manche * 31); };
  function maj(dt) {
    if (bloc > 0 && (bloc -= dt) <= 0) { bloc = 0; if (vu.ouv.length !== 1) { montre = montre.filter((k) => vu.qui[k]); dire(); } annoncer(); }
    if (c.solo) { if (on) temps += dt; return; }
    if (c.isHost && !sac && tirees && (cap -= dt) <= 0) { cap = 1.2; c.net.send('pd', { l: tirees }); }
    if (!on || !pret) return; if (file.length && (!bloc || file.length > 2)) voir(file.shift());
    chrono -= dt; const s = `${Math.max(0, Math.ceil(chrono))} s`; if (haut._t !== s) { haut.textContent = haut._t = s; haut.classList.toggle('vite', chrono < 6); if (chrono < 6 && vu.q === c.me && chrono > 0) sfx('bip'); }
    if (vu.q === c.me && chrono <= 0 && !bloc) { voir(-1); envoyer(); } else if ((recu += dt) > 2) { recu = 0; envoyer(); }   // la suite des coups est renvoyée de temps en temps : rien ne se perd
  }
  if (c.solo) poserSolo(); else { premier = c.seed % 2 ? 'a' : 'b'; if (c.isHost) { tirees = choisir(DUO, rng(c.seed)); dresser(tirees, c.seed); } haut.textContent = `${TOUR} s`; }
  return { view: T.view, start() { on = true; chrono = TOUR; annoncer(); dire(); }, dispose() { fini = true; on = false; T.fermer(); }, test: { get cartes() { return cartes; }, get vu() { return vu; }, get bloc() { return bloc; }, get on() { return on; }, get coups() { return coups; }, set chrono(x) { chrono = x; }, get manche() { return manche; } } };
}
export default { id: 'paires', titre: 'Les paires', court: 'Retrouve les cartes jumelles, même avec vos photos.', regle: 'Retourne deux cartes. Si elles sont pareilles, tu les gardes et tu rejoues. À deux : chacun son tour, le plus de paires gagne.', aide: '', seul: 'Jouer sans attendre',
  extra: (r) => { const n = photos(r.s).length, o = mem.get('paires-photos', false) && n >= 6; return `<button class="b ${o ? 'j' : 'n'} full" data-x="photos" aria-pressed="${o}">${ic(o ? 'ok' : 'album')}${o ? 'Avec vos photos' : 'Mettre vos photos sur les cartes'}</button>`; },
  onextra(r) { if (photos(r.s).length < 6) return toast('Il faut au moins 6 photos dans votre album ou vos messages.'); mem.set('paires-photos', !mem.get('paires-photos', false)); r.showLobby(); },
  f: '#ffb3c8', o: '#b03a66', ciel: 'linear-gradient(#ffc2d4,#fff0d9)', create };
