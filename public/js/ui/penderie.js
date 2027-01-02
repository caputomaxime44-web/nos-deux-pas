// La garde-robe : essayer, mettre, enlever et recolorer les vêtements achetés en ville ou reçus en cadeau.
import { $, esc, toast, sheet, put } from './dom.js';
import { sfx } from './sfx.js';
import { essayage } from '../three/portraits.js';
import { CLOTHES } from '../three/character.js';
import { HABITS, porte } from '../tenues.js';
import { Vie, PRODUITS } from '../games/vie.js';

/** rayons de l'armoire ; les accessoires se cumulent, un par endroit du corps */
const RANGS = [['Les hauts', ['haut']], ['Les bas', ['bas']], ['Chaussures', ['pieds']], ['Accessoires', ['tete', 'yeux', 'cou', 'poignet', 'doigt', 'bras']]];
const COTES = [.15, 1.2, 2.7, -1.1];
/** k : vêtement à mettre en ouvrant ; fin : quand on referme */
export function penderie(app, k = '', fin) {
  const s = app.store, v = new Vie(app), L0 = () => v.garderobe; let sel = '', cote = 0, pose = 'repos', off = null, vu = '';
  const w = sheet('<h2>Ma garde-robe</h2><div class="pd"><button class="pd-gl" data-tourne aria-label="Tourner le personnage"><img alt=""></button><div class="pd-d"></div></div>', { onclose: () => { off?.(); fin?.(); } }), D = $('.pd-d', w.el), im = $('.pd-gl img', w.el);
  const glace = () => { const look = app.look(s.me), q = JSON.stringify([look, cote, pose]); if (q === vu) return; vu = q; im.src = essayage(look, COTES[cote], pose); };
  const nuances = (t) => { const H = HABITS[sel]; if (!H || H[2] || !porte(t, sel)) return ''; const c = t[H[0]][1], C = [...new Set([H[1], ...CLOTHES])]; return `<div class="pd-co"><p class="lab">Couleur : ${PRODUITS[sel].n.toLowerCase()}</p><div class="ap-teintes" role="group" aria-label="Couleur">${C.map((x, i) => `<button data-c="${x}" style="--c:${x}" aria-label="Couleur ${i + 1}" aria-pressed="${x === c}"></button>`).join('')}</div></div>`; };
  const peindre = () => {
    const t = v.tenue(), L = L0(), G = RANGS.map(([n, ps]) => [n, L.filter((x) => ps.includes(HABITS[x][0]))]).filter(([, l]) => l.length);
    put(D, !L.length ? '<p>Elle est encore vide. En ville, la boutique Fil et Bouton de la galerie marchande vend des vêtements, et L’Écrin des bijoux.</p>' : `${nuances(t)}${G.map(([n, l]) => `<h3>${n}</h3><div class="qr-gr">${l.map((x) => { const m = porte(t, x), li = m || v.libre(x); return `<button class="qr-art pd-h" data-h="${x}" aria-pressed="${m}" ${li ? '' : 'aria-disabled="true"'}><i>${PRODUITS[x].e}</i><b>${PRODUITS[x].n}</b><span>${m ? 'Porté' : li ? 'À enfiler' : `Sur ${esc(app.name(s.other))}`}</span></button>`; }).join('')}</div>`).join('')}${Object.keys(t).length ? '<button class="b n full" data-nu>Tout enlever</button>' : ''}<p class="dim sm">Touche un vêtement porté pour l’enlever. Ta moitié voit cette tenue partout : en ville, à la maison, dans les jeux et sur les autocollants.</p>`); glace();
  };
  const mettre = (x) => { const avant = porte(v.tenue(), x); if (!v.porter(x)) { sfx('rate'); return toast(`${app.name(s.other)} porte déjà ce vêtement. Il en faudrait un deuxième !`); } sel = avant ? '' : x; pose = avant ? 'repos' : HABITS[x][0] === 'haut' ? 'hourra' : 'coucou'; cote = 0; sfx(avant ? 'pop' : 'bien'); peindre(); };
  w.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.h) { if (porte(v.tenue(), d.h) && sel !== d.h && !HABITS[d.h][2]) { sel = d.h; sfx('tap'); peindre(); return; } mettre(d.h); } else if (d.c) { v.porter(sel, d.c); sfx('pop'); peindre(); } else if ('nu' in d) { sel = ''; pose = 'repos'; v.deshabiller(); sfx('glisse'); peindre(); } else if ('tourne' in d) { cote = (cote + 1) % COTES.length; pose = 'repos'; sfx('glisse'); glace(); } });
  if (k && HABITS[k] && !porte(v.tenue(), k) && v.libre(k)) mettre(k); else { if (k && porte(v.tenue(), k)) sel = k; peindre(); }
  off = s.watch(['people', 'bourse', 'cadeaux'], peindre); return w;
}
