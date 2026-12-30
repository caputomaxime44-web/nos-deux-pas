// Les règles de l'escape game, sans affichage : ce que fait chaque objet, l'inventaire, les indices. Tout tient dans des drapeaux qui ne font que s'ajouter,
// si bien que deux téléphones qui réunissent leurs drapeaux sont toujours d'accord.
import { SALLES } from '../data/evasion.js';
import { rng } from './outils.js';

const l = (x) => x == null ? [] : Array.isArray(x) ? x : [x];
export const DUREE = 15 * 60, PENALITE = 45;
export class Partie {
  constructor(id, seed) {
    this.id = id; this.S = SALLES[id]; Object.assign(this, this.S.objets(rng(seed))); this.f = new Set(); this.aides = new Set(); this.O = new Map(this.objets.map((o) => [o.id, o])); const T = this.connus = new Set();
    for (const o of this.objets) for (const r of o.r) { l(r.pose).forEach((x) => T.add(x)); l(r.donne).forEach((x) => T.add('+' + x)); if (!r.garde) l(r.besoin).forEach((x) => T.add('-' + x)); }
    for (const [k, e] of Object.entries(this.enigmes)) { T.add('e-' + k); l(e.donne).forEach((x) => T.add('+' + x)); l(e.pose).forEach((x) => T.add(x)); }
  }
  a(k) { return this.f.has(k); }
  /** ajoute des drapeaux connus ; rend les nouveaux */
  poser(L) { const N = [...new Set(l(L))].filter((x) => this.connus.has(x) && !this.f.has(x)); N.forEach((x) => this.f.add(x)); return N; }
  get sac() { return Object.keys(this.items).filter((k) => this.a('+' + k) && !this.a('-' + k)); }
  get finie() { return this.a('sortie'); }
  /** la règle qui s'applique à un objet en ce moment */
  regle(id) {
    const o = this.O.get(id); if (!o) return null;
    return o.r.find((r) => l(r.si).every((x) => this.a(x)) && !l(r.sauf).some((x) => this.a(x)) && !(r.e && this.a('e-' + r.e)) && !(r.pose && !r.e && l(r.pose).every((x) => this.a(x))) && !(r.donne && !r.e && l(r.donne).every((x) => this.a('+' + x)))) || null;
  }
  /** toucher un objet : rend ce qu'il faut montrer, et les drapeaux gagnés */
  toucher(id) {
    const r = this.regle(id); if (!r) return { dit: '' }; if (r.e) return { enigme: r.e }; if (r.vue) return { vue: r.vue };
    const B = l(r.besoin); if (B.length && !B.every((x) => this.sac.includes(x))) { const j = B.filter((x) => this.sac.includes(x)).length; return { dit: r.dit + (j ? ` (${j} sur ${B.length})` : ''), non: true }; }
    if (r.pose || r.donne) return { dit: r.ok || r.dit, gagne: [...l(r.pose), ...l(r.donne).map((x) => '+' + x), ...(r.garde ? [] : B.map((x) => '-' + x))], utilise: B };
    return { dit: Array.isArray(r.dit) ? r.dit : r.dit };
  }
  resoudre(k) { const e = this.enigmes[k]; return ['e-' + k, ...l(e.donne).map((x) => '+' + x), ...l(e.pose)]; }
  /** reste-t-il quelque chose à faire avec cet objet ? */
  utile(id) { const r = this.regle(id); return !!r && !!(r.e || r.donne || r.pose || r.vue); }
  /** l'étape en cours : [drapeau, premier indice, deuxième indice] */
  get etape() { return this.etapes.find(([k]) => !this.a(k)) || this.etapes.at(-1); }
  get avance() { return this.etapes.filter(([k]) => this.a(k)).length / this.etapes.length; }
  /** points et étoiles d'une évasion */
  bilan(s) { const t = s + this.aides.size * PENALITE, etoiles = t <= 9 * 60 ? 3 : t <= DUREE ? 2 : 1; return { etoiles, total: Math.max(100, Math.round(1000 + Math.max(0, DUREE - s) - this.aides.size * 60)) }; }
}
