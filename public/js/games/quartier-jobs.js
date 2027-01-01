// Les petits jeux des métiers. Chacun dure huit manches ; la justesse et la vitesse font la paie.
import { $ } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { MANCHESW } from './vie.js';

const ri = (n) => Math.floor(Math.random() * n), pick = (L) => L[ri(L.length)], mel = (L) => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SERVIR = { pharma: ['💊', '🧴', '🩹', '🌡️', '🍵', '🧼', '🧪', '🩺'], cafe: ['☕', '🥐', '🍰', '🧃', '🍪', '🥪', '🍩', '🍵'], vente: ['👗', '👟', '👜', '🧢', '🧸', '📚', '⌚', '🕶️'], fleurs: ['🌹', '🌻', '🌷', '🌵', '🌿', '🌸', '🍀', '🌼'] };
const TRIER = { train: [['🏖️', '🏔️', '🏙️'], [['🩱', '🕶️', '🐚', '🏄', '🍹'], ['🎿', '🧣', '🧤', '🏂', '🍫'], ['💼', '📰', '🎩', '☂️', '🎭']]], avion: [['🗼', '🗽', '🏯'], [['🥐', '🧀', '🍷', '🥖', '🎨'], ['🍔', '🏈', '🎷', '🍩', '🚕'], ['🍣', '🍙', '🎏', '🍵', '🎎']]], livre: [['🍳', '🛏️', '🌳'], [['🍽️', '🫖', '🥄', '🍞', '🥘'], ['🧸', '🛋️', '🌙', '⏰', '🧦'], ['🌻', '🪴', '🦆', '🌷', '🐝']]] };
const RYTHME = { coach: ['🏋️', 'Soulève !'], meca: ['🔧', 'Serre !'], cine: ['🎬', 'Lance la bobine !'], forme: ['💪', 'Pousse !'] };
/** secondes accordées à chaque manche */
const TEMPSJ = { monnaie: 16, servir: 12, calcul: 8, rythme: 6, trier: 6 };
/** un calcul à corriger : [texte, juste ?] */
export function calcul(n, r = Math.random) { const f = (a, b) => a + Math.floor(r() * (b - a + 1)), o = f(0, n < 3 ? 1 : 2), a = o === 2 ? f(2, 9) : f(4 + n, 20 + n * 4), b = o === 2 ? f(3, 9) : f(2, o ? Math.min(a - 1, 14) : 15 + n), v = o === 2 ? a * b : o ? a - b : a + b, ok = r() < .5, e = ok ? v : v + (r() < .5 ? -1 : 1) * f(1, 3); return [`${a} ${['+', '−', '×'][o]} ${b} = ${e}`, e === v]; }
/** la monnaie à rendre : [prix, billet donné] */
export function rendu(n, r = Math.random) { const B = n < 3 ? 10 : n < 6 ? 20 : 50, p = 1 + Math.floor(r() * (B - 1)); return [p, B]; }
export const note = (bon, t, max) => bon ? .6 + .4 * Math.max(0, Math.min(1, 1.25 - t / max)) : 0;

/** joue dans l'élément el ; fin(qualité de 0 à 1) ; rend de quoi tout arrêter */
export function jouer(el, jeu, metier, fin, N = MANCHESW) {
  let n = -1, total = 0, t0 = 0, fini = false, raf = 0, att = 0, pris = null; const max = TEMPSJ[jeu], hist = [];
  el.innerHTML = '<div class="jeub"><div class="jb-t"><i></i></div><div class="jb-p"></div><div class="jb-s"></div></div>'; const bar = $('.jb-t i', el), pts = $('.jb-p', el), sc = $('.jb-s', el);
  const points = () => { pts.innerHTML = Array.from({ length: N }, (_, i) => `<i class="${i < hist.length ? (hist[i] ? 'ok' : 'non') : i === n ? 'la' : ''}"></i>`).join(''); };
  const donne = (bon, k = 1) => { if (pris) return; pris = true; const t = (performance.now() - t0) / 1000; total += note(bon, t, max) * k; hist.push(bon ? 1 : 0); points(); sfx(bon ? 'bien' : 'rate'); buzz(bon ? 10 : [20, 30, 20]); sc.classList.add(bon ? 'bon' : 'faux'); att = setTimeout(suite, bon ? 420 : 900); };
  let zone = null, clic = null;
  function suite() {
    sc.className = 'jb-s'; pris = null; if (++n >= N) { fini = true; cancelAnimationFrame(raf); el.innerHTML = ''; return fin(total / N); } points(); zone = null; t0 = performance.now();
    if (jeu === 'monnaie') { const [p, b] = rendu(n); let s = 0; const M = [20, 10, 5, 2, 1]; sc.innerHTML = `<p class="jb-q">À payer : <b>${p}</b>. On te donne <b>${b}</b>.</p><div class="jb-m"><span>Monnaie rendue :</span> <b data-v>0</b></div><div class="jb-g c5">${M.map((v) => `<button class="sou-b s${v}" data-j="${v}">${v}</button>`).join('')}</div><div class="jb-g c2"><button class="b n" data-j="x">Effacer</button><button class="b" data-j="ok">Rendre</button></div>`; clic = (j) => { if (j === 'ok') return donne(s === b - p); s = j === 'x' ? 0 : s + +j; sfx('piece'); $('[data-v]', sc).textContent = s; }; }
    else if (jeu === 'servir') { const S = SERVIR[metier] || SERVIR.vente, k = n < 2 ? 2 : n < 5 ? 3 : 4, C = mel(S).slice(0, k), reste = new Set(C); sc.innerHTML = `<div class="jb-c"><small>Je voudrais…</small><span>${C.map((x) => `<i data-c="${x}">${x}</i>`).join('')}</span></div><div class="jb-g c4">${mel(S).map((x) => `<button data-j="${x}">${x}</button>`).join('')}</div>`; clic = (j, B) => { if (!reste.has(j)) return donne(false); reste.delete(j); B.classList.add('pris'); $(`[data-c="${j}"]`, sc).classList.add('ok'); sfx('pop'); if (!reste.size) donne(true); }; }
    else if (jeu === 'calcul') { const [q, v] = calcul(n); sc.innerHTML = `<div class="jb-c cahier"><b>${q}</b></div><div class="jb-g c2"><button class="b vrai" data-j="1">✓ Juste</button><button class="b non" data-j="0">✗ Faux</button></div>`; clic = (j) => donne((j === '1') === v); }
    else if (jeu === 'trier') { const [B, I] = TRIER[metier] || TRIER.livre, k = ri(3), x = pick(I[k]); sc.innerHTML = `<div class="jb-v"><span>${x}</span></div><p class="jb-q">Où va ce bagage ?</p><div class="jb-g c3">${B.map((b, i) => `<button data-j="${i}">${b}</button>`).join('')}</div>`; clic = (j) => donne(+j === k); }
    else { const [e, mot] = RYTHME[metier] || RYTHME.forme, l = 26 - n * 1.6, a = 12 + ri(Math.round(76 - l)); zone = { a, l, v: .5 + n * .065 }; sc.innerHTML = `<div class="jb-v"><span>${e}</span></div><div class="jb-r"><i style="left:${a}%;width:${l}%"></i><b></b></div><button class="b full" data-j="1">${mot}</button>`; clic = () => { const p = pos(); donne(p >= zone.a - 1 && p <= zone.a + zone.l + 1); }; }
  }
  const pos = () => { const u = ((performance.now() - t0) / 1000 * zone.v) % 2; return (u < 1 ? u : 2 - u) * 100; };
  const boucle = () => { if (fini) return; raf = requestAnimationFrame(boucle); if (pris) return; const t = (performance.now() - t0) / 1000; bar.style.transform = `scaleX(${Math.max(0, 1 - t / max)})`; if (zone) $('.jb-r b', sc).style.left = pos() + '%'; if (t > max) donne(false); };
  const f = (e) => { const b = e.target.closest('[data-j]'); if (!b || pris || n < 0) return; e.stopPropagation(); clic?.(b.dataset.j, b); }; el.addEventListener('click', f); suite(); boucle();
  return () => { fini = true; cancelAnimationFrame(raf); clearTimeout(att); el.removeEventListener('click', f); el.innerHTML = ''; };
}
