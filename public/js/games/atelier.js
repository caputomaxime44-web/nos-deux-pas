// L'atelier : chaque objet est assemblé en pièces rondes, puis fondu en deux ou trois maillages.
import * as THREE from '../../vendor/three.module.min.js';
import { geo, rbox } from '../three/models.js';

export const TEINTES = ['#fff6ea', '#ecd9bd', '#c98f5e', '#7d553b', '#ff9db4', '#e5546f', '#ff9b5c', '#ffd25a', '#94d18c', '#3f9c74', '#86cbe8', '#4f7fd9', '#a990ea', '#474d7a', '#332d3d'];
export const BOIS = '#d7a06b', BOIS2 = '#b57e4f', CREME = '#fffaf1', NUIT = '#37334a', GRIS = '#c9ccda', OR = '#ffc94d', VERT = '#5fb36a';

const col = new THREE.Color(), m4 = new THREE.Matrix4(), ET = new THREE.Matrix4(), eu = new THREE.Euler(), qt = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3();
/** réunit des pièces : A = couleur choisie, F = couleurs fixes, G = ce qui s'allume, V = verre et eau */
export class Atelier {
  constructor(dz = 0) { this.dz = dz; this.l = { A: [], F: [], G: [], V: [] }; }
  add(g, c, x, y, z, { rx = 0, ry = 0, rz = 0, s = 1, e = null } = {}) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const k = c === 'A' ? 'A' : c[0] === '*' ? 'G' : c[0] === '~' ? 'V' : 'F', h = k === 'A' ? null : k === 'F' ? c : c.slice(1);
    m4.compose(P.set(0, 0, 0), qt.setFromEuler(eu.set(rx, ry, rz)), Array.isArray(s) ? Sc.set(...s) : Sc.setScalar(s)); if (e) m4.premultiply(ET.makeScale(...e)); m4.setPosition(x, y, z + this.dz);
    this.l[k].push([g, m4.clone(), h]); return this;
  }
  box(w, h, d, x, y, z, c = 'A', r = .05, o) { return this.add(rbox(w, h, d, r, Math.max(w, h, d) < .34 ? 1 : 2), c, x, y + h / 2, z, o); }        // y = dessous de la boîte
  cyl(r, h, x, y, z, c = 'A', r2 = r, o) { return this.add(new THREE.CylinderGeometry(r2, r, h, Math.max(r, r2) < .03 ? 9 : Math.max(r, r2) < .09 ? 12 : 22, 1), c, x, y + h / 2, z, o); }
  sph(r, x, y, z, c = 'A', o) { return this.add(new THREE.SphereGeometry(r, ...(r < .035 ? [9, 7] : r < .1 ? [11, 8] : r < .22 ? [16, 11] : [20, 14])), c, x, y, z, o); }
  tor(r, t, x, y, z, c = 'A', o) { return this.add(new THREE.TorusGeometry(r, t, 7, r < .12 ? 16 : 24), c, x, y, z, { rx: Math.PI / 2, ...o }); }
  pil(r, l, x, y, z, c = 'A', o) { return this.add(new THREE.CapsuleGeometry(r, l, 4, 12), c, x, y, z, o); }
  obj(n, x, y, z, s = 1, ry = 0, c = '#ffffff', o) { return this.add(geo(n), c, x, y, z, { ry, s, ...o }); }
  legs(w, d, h, c = BOIS2, r = .035, y = 0) { for (const i of [-1, 1]) for (const j of [-1, 1]) this.cyl(r * .75, h, i * w, y, j * d, c, r); return this; }
  /** garde : la forme sert ailleurs et survit à la scène */
  fin(k, garde = true) {
    const l = this.l[k]; if (!l.length) return null;
    let n = 0, t = 0; for (const [g] of l) { n += g.attributes.position.count; t += g.index.count; }
    const p = new Float32Array(n * 3), no = new Float32Array(n * 3), c = new Float32Array(n * 3).fill(1), id = new Uint32Array(t), nm = new THREE.Matrix3(); let v = 0, i = 0;
    for (const [g, m, h] of l) {
      const gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color; nm.getNormalMatrix(m); if (h) col.set(h); else col.setRGB(1, 1, 1);
      for (let q = 0; q < gp.count; q++) { P.fromBufferAttribute(gp, q).applyMatrix4(m).toArray(p, (v + q) * 3); P.fromBufferAttribute(gn, q).applyMatrix3(nm).normalize().toArray(no, (v + q) * 3); const o = (v + q) * 3; c[o] = col.r * (gc ? gc.getX(q) : 1); c[o + 1] = col.g * (gc ? gc.getY(q) : 1); c[o + 2] = col.b * (gc ? gc.getZ(q) : 1); }
      for (let q = 0; q < g.index.count; q++) id[i++] = g.index.getX(q) + v; v += gp.count; if (!g.userData.shared) g.dispose();
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.BufferAttribute(no, 3)); out.setAttribute('color', new THREE.BufferAttribute(c, 3)); out.setIndex(new THREE.BufferAttribute(id, 1)); out.computeBoundingSphere(); out.computeBoundingBox(); out.userData.shared = garde; return out;
  }
}

export const assis = (x, y, z, a = 0, f = 'joie') => [x, y, z, a, 'assis', f];
export const bouq = (b, x, y, z, s) => { for (const [i, [a, q]] of [[-.11, .05], [.10, -.03], [0, .10], [.02, -.09]].entries()) b.obj('flower', x + a * s, y, z + q * s, s * (.62 + i * .06), i * 1.7); };
