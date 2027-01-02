// Les vêtements achetés en ville, en volume : chacun remplace ou recouvre un morceau du personnage.
import * as THREE from '../../vendor/three.module.min.js';
import { part, clayOf } from './models.js';

const PI = Math.PI, uni = (c, o) => clayOf(c, { vertex: false, ...o }), metal = (c) => uni(c, { roughness: .22, metalness: .35, rim: .8 }), CREME = '#fffaf1', OR = '#ffd98a';
const formes = new Map(), forme = (k, f) => { if (!formes.has(k)) { const g = f(); g.userData.shared = true; formes.set(k, g); } return formes.get(k); };
const mk = (k, f, m, x = 0, y = 0, z = 0, r) => { const o = new THREE.Mesh(forme(k, f), typeof m === 'string' ? uni(m) : m); o.position.set(x, y, z); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
const tor = (r, t, m, x, y, z, rot = [PI / 2, 0, 0]) => mk(`t${r},${t}`, () => new THREE.TorusGeometry(r, t, 10, 36), m, x, y, z, rot);
const sph = (r, m, x, y, z) => mk(`s${r}`, () => new THREE.SphereGeometry(r, 18, 12), m, x, y, z);
const cyl = (a, b, h, m, x, y, z, rot) => mk(`c${a},${b},${h}`, () => new THREE.CylinderGeometry(a, b, h, 24), m, x, y, z, rot);
const tour = (k, P, m, x, y, z) => mk('l' + k, () => { const g = new THREE.LatheGeometry(P.map(([r, h]) => new THREE.Vector2(r, h)), 40); g.computeVertexNormals(); return g; }, m, x, y, z);
/** un tissu se voit des deux côtés */
const tissu = (c) => uni(c, { side: THREE.DoubleSide });
export const sombre = (c, k = .78) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const clair = (c, k = .55) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getHexString();
const coeur = (c, s, x, y, z, ry = 0) => { const h = part('heart', uni(c)); h.scale.setScalar(s); h.position.set(x, y, z); h.rotation.y = ry; return h; };
/** plis doux d'une jupe */
const plisse = (k, P, n, a) => () => { const g = new THREE.LatheGeometry(P.map(([r, h]) => new THREE.Vector2(r, h)), 72), p = g.attributes.position, y0 = P[0][1], y1 = P.at(-1)[1]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = (p.getY(i) - y0) / (y1 - y0), q = 1 + a * u * Math.sin(Math.atan2(z, x) * n); p.setX(i, x * q); p.setZ(i, z * q); } g.computeVertexNormals(); return g; };

/** ce que la tenue change dans la construction du corps : coupe, couleurs, manches, chapeau */
export function coupe(look) {
  const t = look.tenue || {}, h = t.haut, b = t.bas, p = t.pieds, k = t.tete, L = { ...look };
  if (h) { L.top = h[1]; L.heart = false; L.cut = h[0] === 'pull' ? 'maille' : ''; L.manches = ['robe', 'tshirt'].includes(h[0]) ? 'courtes' : ''; }
  if (b) L.bottom = b[1]; L.jambes = b?.[0] === 'short' || h?.[0] === 'robe' ? 'nues' : ''; if (h?.[0] === 'robe') L.bottom = h[1];
  if (p) L.shoes = p[1]; if (k) { L.hat = k[0] === 'casque' ? '' : k[0] === 'chapeau' ? 'chapeau' : k[0]; L.hatColor = k[1]; } if (t.yeux) L.glasses = 'soleil'; return L;
}
/** ajoute les pièces cousues par-dessus ; c : le personnage, L : son allure après la coupe, gros : cheveux volumineux */
export function coudre(c, L, gros) {
  const t = L.tenue; c.jupe = null; if (!t) return; const { chest, body, head, armL, armR, legL, legR } = c, [h, hc] = t.haut || [], [b, bc] = t.bas || [], [p, pc] = t.pieds || [], [k, kc] = t.tete || [], J = [legL, legR], B = [armL, armR];
  if (h === 'robe') {
    const j = c.jupe = new THREE.Group(); j.position.y = .02; j.add(mk('robe', plisse('robe', [[.232, .1], [.262, .03], [.315, -.07], [.365, -.155]], 9, .05), tissu(hc)), mk('ourlet', plisse('ourlet', [[.366, -.15], [.386, -.165], [.39, -.19], [.372, -.2]], 9, .05), tissu(clair(hc)))); body.add(j);
    chest.add(tor(.238, .021, clair(hc), 0, .105, 0)); const n = part('bow', uni(clair(hc))); n.scale.setScalar(.34); n.position.set(0, .12, .25); chest.add(n); for (const a of B) a.add(mk('ballon', () => new THREE.SphereGeometry(.115, 20, 14), hc, 0, -.01, 0), tor(.082, .016, clair(hc), 0, -.09, 0));
  }
  if (h === 'tshirt') { for (const a of B) a.add(cyl(.088, .105, .15, hc, 0, -.03, 0), sph(.088, hc, 0, .04, 0), tor(.1, .012, clair(hc), 0, -.1, 0)); chest.add(coeur(clair(hc, .75), .085, 0, .24, .232)); }
  if (h === 'chemise') { const f = sombre(hc, .86); chest.add(mk('patte', () => new THREE.CapsuleGeometry(.022, .22, 4, 10), f, 0, .22, .226, [-.14, 0, 0])); for (let i = 0; i < 3; i++) chest.add(sph(.014, sombre(hc, .6), 0, .14 + i * .075, .252 - i * .012)); for (const s of [-1, 1]) { const q = mk('col', () => new THREE.ConeGeometry(.062, .13, 4), clair(hc, .5), s * .078, .345, .2, [-.35, 0, PI + s * .6]); q.scale.z = .45; chest.add(q); } const n = part('bow', uni('#e5546f')); n.scale.setScalar(.3); n.position.set(0, .335, .225); chest.add(n); for (const a of B) a.add(tor(.084, .016, clair(hc, .5), 0, -.235, 0)); }
  if (h === 'pull') { chest.add(tor(.262, .026, CREME, 0, .2, 0), tor(.27, .018, clair(hc), 0, .145, 0)); for (const a of B) a.add(tor(.092, .02, CREME, 0, -.12, 0)); }
  if (h === 'manteau') {
    const j = c.jupe = new THREE.Group(); j.position.y = .02; j.add(mk('manteau', plisse('manteau', [[.262, .13], [.285, .02], [.305, -.08], [.318, -.15]], 0, 0), tissu(hc)), tor(.314, .026, CREME, 0, -.15, 0)); body.add(j);
    const o = part('torso', uni(hc)); o.scale.set(1.09, 1, 1.09); chest.add(o); chest.add(tor(.175, .058, CREME, 0, .385, .015, [PI / 2 + .12, 0, 0]), mk('bande', () => new THREE.CapsuleGeometry(.024, .2, 4, 10), CREME, 0, .22, .245, [-.1, 0, 0])); for (const s of [0, 1]) for (const x of [-1, 1]) chest.add(sph(.02, '#7d553b', x * .07, .15 + s * .1, .262 - s * .012)); for (const a of B) a.add(cyl(.088, .1, .22, hc, 0, -.09, 0), tor(.085, .032, CREME, 0, -.225, 0));
  }
  if (b === 'jean' && h !== 'robe') for (const l of J) l.add(cyl(.108, .104, .2, bc, 0, -.04, 0), tor(.101, .014, clair(bc, .3), 0, p === 'bottes' ? -.06 : -.125, 0));
  if (b === 'short' && h !== 'robe') for (const l of J) l.add(cyl(.118, .132, .15, bc, 0, .005, 0), tor(.13, .013, clair(bc), 0, -.065, 0));
  if (p === 'baskets') for (const l of J) { const s = mk('semelle', () => new THREE.CapsuleGeometry(.102, .12, 6, 18).rotateX(PI / 2), CREME, 0, -.241, .035); s.scale.y = .34; l.add(s, tor(.082, .02, CREME, 0, -.1, -.01)); for (const i of [0, 1]) l.add(mk('lacet', () => new THREE.CapsuleGeometry(.01, .07, 3, 8).rotateZ(PI / 2), CREME, 0, -.1 - i * .024, .1 + i * .042)); }
  if (p === 'bottes') for (const l of J) l.add(cyl(.119, .104, .1, pc, 0, -.125, -.005), tor(.114, .02, clair(pc), 0, -.078, -.005));
  const gr = gros ? 1.13 : 1.04;
  if (k === 'chapeau') { const g = new THREE.Group(); g.add(tour('bord', [[.5, .03], [.62, .01], [.76, -.035], [.8, -.055], [.79, -.035], [.66, .03], [.5, .055]], tissu(kc), 0, 0, 0), tour('calotte', [[.525, .02], [.525, .12], [.5, .25], [.42, .345], [.26, .385], [0, .39]], kc, 0, 0, 0), tour('ruban', [[.532, .035], [.542, .05], [.537, .125], [.522, .13]], tissu('#e5546f'), 0, 0, 0)); const f = part('flower'); f.scale.setScalar(.34); f.position.set(.4, .02, .4); f.rotation.set(.9, .7, 0); g.add(f); g.scale.setScalar(gr); g.position.set(0, gros ? .6 : .57, -.05); g.rotation.x = -.17; head.add(g); }
  if (k === 'casque') { const g = new THREE.Group(); g.add(mk('arceau', () => new THREE.TorusGeometry(.6, .036, 12, 44, PI), kc, 0, 0, 0)); for (const s of [-1, 1]) g.add(cyl(.15, .15, .09, kc, s * .6, -.03, 0, [0, 0, PI / 2]), cyl(.125, .125, .06, CREME, s * .545, -.03, 0, [0, 0, PI / 2]), coeur(CREME, .075, s * .652, -.03, 0, s * PI / 2)); g.position.set(0, .36, -.02); g.scale.set(gros ? 1.1 : .97, gros ? 1.24 : 1.04, gros ? 1.25 : 1); head.add(g); }
  const [n, nc] = t.cou || []; if (n === 'echarpe') { const e = part('scarf', uni(nc)); e.scale.set(1.2, 1, 1.2); e.position.set(0, .4, .01); chest.add(e); }
  if (n === 'collier') { const g = new THREE.Group(), r = h === 'manteau' ? .29 : .245; for (let i = 0; i < 15; i++) { const a = (i - 7) / 7 * 1.25; g.add(sph(.023, metal(nc), Math.sin(a) * r, .345 - Math.cos(a) * .075, Math.cos(a) * r)); } g.add(coeur('#ff5d73', .05, 0, .225, r + .012)); chest.add(g); }
  if (t.poignet) { const c2 = t.poignet[1]; armL.add(tor(.084, .021, c2, 0, -.205, 0), cyl(.05, .05, .03, metal(OR), .088, -.205, .03, [0, 0, PI / 2]), cyl(.04, .04, .034, CREME, .09, -.205, .03, [0, 0, PI / 2])); }
  if (t.doigt) { const g = new THREE.Group(); g.add(tor(.068, .012, metal(OR), 0, 0, 0), mk('diamant', () => new THREE.OctahedronGeometry(.036), metal('#cdf3ff'), 0, 0, .085)); g.position.set(0, -.31, .015); armR.add(g); }
  if (t.bras) { const c2 = t.bras[1], g = new THREE.Group(), s = mk('sac', () => new THREE.CapsuleGeometry(.085, .1, 6, 20).rotateZ(PI / 2), c2, 0, -.2, 0); s.scale.set(1, 1.05, .72); g.add(s, tor(.082, .013, sombre(c2), 0, -.085, 0, [0, 0, 0]), mk('rabat', () => new THREE.CapsuleGeometry(.06, .11, 5, 16).rotateZ(PI / 2), clair(c2, .3), 0, -.165, .022), coeur(OR, .045, 0, -.2, .075)); g.position.set(.045, -.215, .02); g.rotation.y = PI / 2; armL.add(g); }
}
/** la jupe suit les jambes : assise, elle s'étale sur les genoux */
export function flotter(j, c) { const a = (c.gx + c.dx) / 2, e = Math.abs(c.gx - c.dx); const s = Math.min(1, Math.max(0, -a / 1.4)); j.rotation.x = Math.min(0, a) * (.42 - s * .2); j.position.z = s * .07; j.scale.set(1 + e * .03 + s * .06, 1 - s * .52, 1 + e * .09 + s * .1); }
