// Ce que tiennent les personnages selon l'endroit où ils sont : haltères, tasse, livre, valise…
import * as THREE from '../../vendor/three.module.min.js';
import { part, clayOf, rboxMesh } from './models.js';

const uni = (c, o) => clayOf(c, { vertex: false, ...o });
const mk = (g, c, x = 0, y = 0, z = 0, r = [0, 0, 0], o) => { const m = new THREE.Mesh(g, typeof c === 'string' ? uni(c, o) : c); m.position.set(x, y, z); m.rotation.set(...r); m.castShadow = true; return m; };
const cyl = (a, b, h, c, x, y, z, r, o) => mk(new THREE.CylinderGeometry(a, b, h, 24), c, x, y, z, r, o);
const sph = (r, c, x, y, z, o) => mk(new THREE.SphereGeometry(r, 18, 12), c, x, y, z, undefined, o);
const tor = (r, t, c, x, y, z, rot, o) => mk(new THREE.TorusGeometry(r, t, 10, 28), c, x, y, z, rot, o);
const box = (w, h, d, c, x, y, z, r = .03) => { const m = rboxMesh(w, h, d, c, r); m.position.set(x, y, z); return m; };
const grp = (...l) => { const g = new THREE.Group(); g.add(...l); return g; };
const COUCHE = [0, 0, Math.PI / 2];

const HALTERE = () => {
  const l = [cyl(.024, .024, .30, '#c9ccda', 0, 0, 0, COUCHE, { roughness: .3, metalness: .3 })];
  for (const s of [-1, 1]) l.push(cyl(.112, .112, .055, '#37334a', s * .115, 0, 0, COUCHE), cyl(.082, .082, .05, '#ff5d73', s * .165, 0, 0, COUCHE));
  return grp(...l);
};
/** ancres : d et g = les mains, t = devant le torse, b = le corps. Dans une main, « debout » suit l'inclinaison du bras (inc). */
const OBJETS = {
  haltere: () => [['d', HALTERE(), 0], ['g', HALTERE(), 0]],
  tasse: () => {
    const t = grp(cyl(.105, .08, .19, '#fffaf1', 0, .06, 0), cyl(.107, .098, .07, '#e5546f', 0, .07, 0), cyl(.09, .09, .012, '#7d4a2b', 0, .152, 0), tor(.055, .018, '#fffaf1', -.125, .06, 0));
    const h = part('heart'); h.scale.setScalar(.05); h.position.set(0, .07, .107); t.add(h); return [['d', t, 1.45]];
  },
  ordi: () => {
    const e = box(.46, .30, .022, '#e9ecf6', 0, .165, .13), h = part('heart'); e.rotation.x = .22; h.scale.setScalar(.07); h.position.set(0, 0, .02); e.add(h);
    return [['t', grp(box(.46, .028, .30, '#d5d9e8', 0, 0, 0, .012), box(.38, .01, .17, '#5b5f7d', 0, .016, -.03, .005), e), [0, .19, .40]]];
  },
  livre: () => {
    const l = []; for (const s of [-1, 1]) { const c = box(.21, .29, .022, '#4f8dff', s * .1, 0, .016, .01), p = box(.19, .26, .03, '#fffaf1', s * .098, 0, -.008, .012); for (const m of [c, p]) m.rotation.y = s * .28; l.push(c, p); }
    const o = part('star'); o.scale.setScalar(.055); o.position.set(.1, .02, .055); o.rotation.y = .28; const g = grp(...l, o); g.rotation.x = -.42; return [['t', g, [0, .30, .43]]];
  },
  couverts: () => {
    const f = grp(cyl(.014, .017, .2, '#d9dce8', 0, .02, 0, undefined, { roughness: .3 }), box(.085, .03, .02, '#d9dce8', 0, .13, 0, .008)); for (const x of [-.032, 0, .032]) f.add(cyl(.0085, .0085, .09, '#d9dce8', x, .18, 0));
    const c = grp(cyl(.017, .017, .13, '#37334a', 0, -.01, 0), box(.05, .19, .014, '#e6e9f3', .006, .14, 0, .007)), s = box(.24, .16, .02, '#fffaf1', 0, .24, .205, .01); s.rotation.x = .12;
    return [['d', f, 1.3], ['g', c, 1.3], ['t', s, [0, 0, 0]]];
  },
  sac: () => {
    const s = grp(box(.26, .27, .15, '#e0b07a', 0, -.21, 0, .02), tor(.055, .011, '#b57e4f', 0, -.075, 0), cyl(.034, .03, .25, '#e8a95b', -.06, -.05, -.02, [.1, 0, .2]), sph(.06, '#ff5d73', .06, -.07, .02));
    for (let i = -1; i < 2; i++) s.add(cyl(.013, .016, .17, '#5fb36a', .02 + i * .022, -.02, -.045, [0, 0, -i * .25])); const h = part('heart'); h.scale.setScalar(.06); h.position.set(0, -.22, .08); s.add(h); return [['d', s, 0]];
  },
  valise: () => {
    const v = grp(box(.25, .27, .15, '#ff9b5c', 0, -.155, 0, .045), box(.255, .035, .155, '#fff6ea', 0, -.105, 0, .015), box(.255, .035, .155, '#fff6ea', 0, -.205, 0, .015), tor(.04, .012, '#37334a', 0, -.015, 0)); const h = part('heart'); h.scale.setScalar(.055); h.position.set(.0, -.155, .08); v.add(h); return [['d', v, 0]];
  },
  fleur: () => { const g = new THREE.Group(); for (const [x, c, y] of [[-.05, '#ff9ccb', .22], [.05, '#ffd04f', .24], [0, '#ff5d73', .30]]) { g.add(cyl(.009, .009, .22, '#5fb36a', x * .5, y - .12, 0, [0, 0, -x * 2])); for (let i = 0; i < 5; i++) g.add(sph(.03, c, x + Math.cos(i * 1.257) * .036, y + Math.sin(i * 1.257) * .036, 0)); g.add(sph(.024, '#fff6ea', x, y, .02)); } g.add(cyl(.05, .024, .12, '#a9cdec', 0, .02, 0)); return [['d', g, 1.45]]; },
  popcorn: () => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fffaf1' : '#e5345a'; x.fillRect(i * 16, 0, 16, 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const g = grp(mk(new THREE.CylinderGeometry(.145, .10, .25, 24, 1), new THREE.MeshStandardMaterial({ map: t, roughness: .7 }))); for (let i = 0; i < 15; i++) { const a = i * 2.4, r = .115 * Math.sqrt(i / 15); g.add(sph(.042 + (i % 3) * .007, i % 4 ? '#fff3c9' : '#ffd66b', Math.cos(a) * r, .145 + (.115 - r) * .55, Math.sin(a) * r)); }
    return [['t', g, [0, .20, .40]]];
  },
  verre: () => { const v = { transparent: true, opacity: .55, roughness: .15 }; return [['d', grp(cyl(.105, .018, .12, '#e8f7ff', 0, .17, 0, undefined, v), cyl(.088, .02, .09, '#ff8fa6', 0, .165, 0), cyl(.01, .01, .13, '#e8f7ff', 0, .05, 0), cyl(.055, .055, .012, '#e8f7ff', 0, -.015, 0), sph(.03, '#e5345a', .05, .235, 0), cyl(.007, .007, .2, '#ffd04f', -.03, .25, 0, [0, 0, .35])), 1.7]]; },
  bouee: () => {
    const g = new THREE.Group(), c = ['#ff5d73', '#fffaf1']; for (let i = 0; i < 8; i++) { const m = mk(new THREE.TorusGeometry(.30, .085, 14, 10, Math.PI / 4 + .01), c[i % 2]); m.rotation.set(Math.PI / 2, 0, i * Math.PI / 4); g.add(m); }
    return [['b', g, [0, .12, 0]]];
  },
};
/** fabrique l'objet et le pose dans les mains du personnage ; rend ce qu'il faudra retirer */
export function tenir(c, k) {
  if (!OBJETS[k]) return [];
  return OBJETS[k]().map(([a, o, p]) => {
    if (a === 'd' || a === 'g') { o.position.set(0, -.315, .04); o.rotation.x = p; (a === 'd' ? c.armR : c.armL).add(o); if (a === 'd') o.scale.x = -1; }
    else { o.position.set(...p); (a === 't' ? c.chest : c.body).add(o); }
    return o;
  });
}
