// Ce que portent les personnages : chaque vêtement a sa place sur le corps et sa couleur d'origine. Que des règles, aucun affichage.
// Une tenue s'écrit { place: [vêtement, couleur] } dans la fiche de chacun ; elle passe par-dessus les habits de l'atelier.
export const PLACES = ['haut', 'bas', 'pieds', 'tete', 'yeux', 'cou', 'poignet', 'doigt', 'bras'];
/** place, couleur d'origine ; true : la couleur ne se change pas */
export const HABITS = {
  robe: ['haut', '#ff9ccb'], chemise: ['haut', '#fff6ea'], pull: ['haut', '#63c98a'], tshirt: ['haut', '#ffd04f'], manteau: ['haut', '#c98a4b'],
  jean: ['bas', '#4a6fa5'], short: ['bas', '#ff9b5c'],
  baskets: ['pieds', '#ff5d73'], bottes: ['pieds', '#8a5230'],
  chapeau: ['tete', '#f0d49a'], casquette: ['tete', '#4f8dff'], couronne: ['tete', '#ffd04f', true], casque: ['tete', '#8d6bff'],
  lunettes: ['yeux', '#2b2350', true], echarpe: ['cou', '#ff5d73'], collier: ['cou', '#fff6ea'], montre: ['poignet', '#3a3f63'], bague: ['doigt', '#ffd98a', true], sacm: ['bras', '#e5546f'],
};
const COUL = /^#[0-9a-f]{6}$/i;
/** ne garde que ce qui a du sens */
export function propre(t) { const r = {}; for (const p of PLACES) { const v = t?.[p]; if (!Array.isArray(v) || !Object.hasOwn(HABITS, v[0]) || HABITS[v[0]][0] !== p) continue; r[p] = [v[0], !HABITS[v[0]][2] && COUL.test(v[1]) ? v[1] : HABITS[v[0]][1]]; } return r; }
/** met ou enlève un vêtement ; c : couleur choisie */
export function changer(t, k, c) { const r = propre(t), H = HABITS[k]; if (!H) return r; if (r[H[0]]?.[0] === k && !c) delete r[H[0]]; else r[H[0]] = [k, c || H[1]]; return propre(r); }
export const porte = (t, k) => !!HABITS[k] && t?.[HABITS[k][0]]?.[0] === k;
/** le personnage tel qu'on le voit, habillé */
export function habille(look, t) { const r = propre(t); return Object.keys(r).length ? { ...look, tenue: r } : look; }
