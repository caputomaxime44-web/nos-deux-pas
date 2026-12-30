// Ce qu'il y a autour de la maison : la ville, la plage ou la montagne, sur une petite île dans le ciel.
// En vue de base, ce qui cacherait la maison s'efface ; à la première personne, tout est là, avec le ciel, le toit et l'horizon.
import * as THREE from '../../vendor/three.module.min.js';
import { clayOf, geo, many, rboxMesh, disposeTree } from '../three/models.js';
import { snowfall } from '../three/fx.js';
import { Atelier, BOIS, BOIS2, CREME, NUIT } from './atelier.js';
import { MUR, PIECES } from './plan.js';

const PI = Math.PI, TAU = PI * 2, CZ = 3.6, SECT = 10, SOL = -.06, uni = (c) => clayOf(c, { vertex: false, rim: 0 });
/** réglages : rayons de l'île, couleur du sol, du dessous, du lointain ; ciel de jour et de soir, de haut en bas */
const L = {
  ville: { r: [14.2, 17.4], sol: '#d3dae3', bas: '#b9a7b8', loin: '#a9cf97', jour: ['#6fb9f2', '#bfe4fb', '#ffeeda'], soir: ['#171a4d', '#454391', '#c98aa6'] },
  mer: { r: [15.5, 19], sol: '#4fc3dc', bas: '#c9a98a', loin: '#4fbfd9', jour: ['#4fb4f0', '#a8e2fa', '#eafaff'], soir: ['#1a1c55', '#5b4796', '#ff9f8a'] },
  mont: { r: [14.6, 17.8], sol: '#f4f9ff', bas: '#a99aa8', loin: '#eaf2fb', jour: ['#6caee6', '#bfdff5', '#f4faff'], soir: ['#12183f', '#36467f', '#8f8fc4'] },
};
const hasard = (g) => () => (g = (g * 16807) % 2147483647) / 2147483647;
const at = (v, a, k) => [Math.sin(a) * L[v].r[0] * k, CZ + Math.cos(a) * L[v].r[1] * k];

/** immeuble arrondi avec ses fenêtres */
function immeuble(b, x, z, w, d, h, c, toit, ry, r) {
  const o = { ry }, W = new THREE.BoxGeometry(.2, .26, .03), cs = Math.cos(ry), sn = Math.sin(ry), m = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  b.box(w, h, d, x, SOL, z, c, .09, o).box(w + .14, .14, d + .14, x, SOL + h, z, toit, .05, o);
  const pose = (lx, lz, y, q) => { const [a, e] = m(lx, lz); b.add(W, r() > .32 ? '*#ffe3a0' : '*#ffd0b0', a, y, e, { ry: ry + q }); };
  const n = Math.max(2, Math.round(w / .5)), nd = Math.max(2, Math.round(d / .5)), e = Math.floor((h - .5) / .55);
  for (let f = 0; f < e; f++) { const y = SOL + .75 + f * .55; for (let i = 0; i < n; i++) pose((i - (n - 1) / 2) * w / n * .92, d / 2 + .005, y, 0); for (let i = 0; i < nd; i++) for (const s of [-1, 1]) pose(s * (w / 2 + .005), (i - (nd - 1) / 2) * d / nd * .92, y, PI / 2); }
  const [px, pz] = m(0, d / 2 + .01); b.box(.34, .5, .04, px, SOL, pz, NUIT, .015, o);
  const t = r(); if (t > .66) { const [a, q] = m(w * .2, 0); b.box(.4, .3, .4, a, SOL + h + .12, q, CREME, .05, o).cyl(.02, .7, a, SOL + h + .3, q, NUIT); } else if (t > .33) { for (const s of [-1, 1]) { const [a, q] = m(s * w * .22, 0); b.sph(.22, a, SOL + h + .2, q, '#7cc97a', { s: [1.2, .7, 1] }); } } else { const [a, q] = m(0, 0); b.add(new THREE.ConeGeometry(Math.min(w, d) * .62, .75, 4), toit, a, SOL + h + .48, q, { ry: ry + PI / 4 }); }
}
const voiture = (c) => { const b = new Atelier(); b.box(1.05, .26, .56, 0, .14, 0, c, .1).box(.6, .24, .48, -.04, .36, 0, c, .1).box(.5, .16, .49, -.04, .4, 0, '#bfe6ff', .05); for (const x of [-.33, .33]) for (const z of [-.25, .25]) b.cyl(.12, .09, x, .06, z, NUIT, .12, { rx: PI / 2 }); for (const z of [-.17, .17]) b.sph(.05, .52, .28, z, '*#fff3c4').sph(.04, -.52, .28, z, '*#ff7a7a'); return b; };
const cabine = (c) => { const b = new Atelier(); b.box(.62, .34, .5, 0, -.72, 0, c, .1).box(.56, .26, .44, 0, -.4, 0, '*#d9f0ff', .04).box(.64, .1, .52, 0, -.15, 0, c, .05).cyl(.02, .2, 0, -.06, 0, NUIT).box(.24, .05, .08, 0, .1, 0, NUIT, .02); return b; };
const dauphin = () => { const b = new Atelier(); b.add(new THREE.SphereGeometry(.3, 18, 12), '#7fa9d8', 0, 0, 0, { s: [1.7, .8, .75] }).sph(.2, .06, -.08, 0, '#eaf6ff', { s: [1.7, .75, .8] }).sph(.11, .5, -.02, 0, '#7fa9d8', { s: [1.5, .5, .7] }).add(new THREE.ConeGeometry(.11, .24, 8), '#7fa9d8', -.05, .3, 0, { rz: .5, s: [1, 1, .4] }).pil(.09, .3, -.52, .06, 0, '#7fa9d8', { rz: 1.75 }); for (const s of [-1, 1]) b.sph(.1, -.76, .12, s * .12, '#7fa9d8', { s: [1, .3, 1.4], ry: -s * .5 }).sph(.09, .12, -.14, s * .24, '#7fa9d8', { s: [1, .3, 1.5], ry: s * .5, rx: s * .4 }).sph(.03, .36, .04, s * .17, NUIT).sph(.035, .34, -.05, s * .18, '#ff9db4'); return b; };
const mouette = () => { const b = new Atelier(); b.sph(.12, 0, 0, 0, '#ffffff', { s: [.8, .7, 1.6] }).sph(.08, 0, .05, .2, '#ffffff').add(new THREE.ConeGeometry(.025, .1, 6), '#ffb03d', 0, .04, .31, { rx: PI / 2 }); for (const s of [-1, 1]) b.sph(.2, s * .26, .06, 0, '#ffffff', { s: [1.4, .14, .5], rz: s * .3 }).sph(.09, s * .5, .14, -.02, '#8f97ad', { s: [1.2, .16, .6], rz: s * .3 }); return b; };
/** voile d'un ciel peint : dégradé, horizon de la ville, de la mer ou des montagnes, étoiles le soir */
function ciel(v, nuit) {
  const e = document.createElement('canvas'), W = e.width = 1536, H = e.height = 768, g = e.getContext('2d'), C = L[v][nuit ? 'soir' : 'jour'], r = hasard(77 + v.length), y0 = H / 2, G = g.createLinearGradient(0, 0, 0, y0); G.addColorStop(0, C[0]); G.addColorStop(.62, C[1]); G.addColorStop(1, C[2]); g.fillStyle = G; g.fillRect(0, 0, W, H);
  if (nuit) { for (let i = 0; i < 420; i++) { const y = r() ** 1.4 * y0 * .86; g.fillStyle = `rgba(255,255,255,${.35 + r() * .65})`; g.beginPath(); g.arc(r() * W, y, .6 + r() * 1.3, 0, 7); g.fill(); } g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(W * .3, H * .17, 25, 0, 7); g.fill(); g.fillStyle = 'rgba(255,243,207,.16)'; g.beginPath(); g.arc(W * .3, H * .17, 46, 0, 7); g.fill(); }
  else { const s = g.createRadialGradient(W * .3, H * .2, 8, W * .3, H * .2, 90); s.addColorStop(0, '#fffbe6'); s.addColorStop(.3, '#fff3c4'); s.addColorStop(1, 'rgba(255,243,196,0)'); g.fillStyle = s; g.fillRect(0, 0, W, y0); }
  g.fillStyle = nuit ? 'rgba(160,150,215,.22)' : 'rgba(255,255,255,.85)'; for (let i = 0; i < 11; i++) { const x = r() * W, y = H * (.16 + r() * .22), k = .6 + r() * .9; for (const [a, b, q] of [[0, 0, 20], [24, -9, 25], [50, -2, 21], [72, 4, 14], [-20, 5, 13]]) { g.beginPath(); g.ellipse(x + a * k, y + b * k, q * k * 1.25, q * k * .8, 0, 0, 7); g.fill(); } }
  const mont = (n, h, c, neige) => { for (let i = 0; i < n; i++) { const x = (i + r() * .7) / n * W, w = W / n * (1.1 + r() * .5), q = h * (.6 + r() * .4); for (const o of [-W, 0, W]) { g.fillStyle = c; g.beginPath(); g.moveTo(x + o - w, y0 + 4); g.quadraticCurveTo(x + o - w * .25, y0 - q * .7, x + o, y0 - q); g.quadraticCurveTo(x + o + w * .3, y0 - q * .6, x + o + w, y0 + 4); g.fill(); if (neige) { g.fillStyle = neige; g.beginPath(); g.moveTo(x + o - w * .2, y0 - q * .66); g.quadraticCurveTo(x + o - w * .08, y0 - q * .9, x + o, y0 - q); g.quadraticCurveTo(x + o + w * .1, y0 - q * .88, x + o + w * .23, y0 - q * .62); g.lineTo(x + o + w * .1, y0 - q * .7); g.lineTo(x + o, y0 - q * .58); g.lineTo(x + o - w * .09, y0 - q * .72); g.fill(); } } } };
  if (v === 'ville') for (const [c, n, h] of nuit ? [['#4b4a8c', 46, 104], ['#34356e', 38, 74]] : [['#c3d3ea', 46, 104], ['#a5bbdb', 38, 74]]) for (let i = 0; i < n; i++) { const x = i / n * W, w = W / n * (.7 + r() * .4), q = h * (.35 + r() * .65); g.fillStyle = c; g.fillRect(x, y0 - q, w, q + 4); if (r() > .8) g.fillRect(x + w / 2 - 1.5, y0 - q - 18, 3, 18); for (let y = y0 - q + 7; y < y0 - 6; y += 10) for (let a = 5; a < w - 5; a += 9) if (r() > .45) { g.fillStyle = nuit ? 'rgba(255,220,140,.85)' : 'rgba(255,255,255,.5)'; g.fillRect(x + a, y, 4, 5); } }
  if (v === 'mont') { mont(9, 178, nuit ? '#3f4a82' : '#a9c1de', nuit ? '#9aa6d8' : '#f7fbff'); mont(13, 98, nuit ? '#2f396c' : '#86a6cb', nuit ? '#7f8bc4' : '#ffffff'); }
  if (v === 'mer') { mont(4, 36, nuit ? '#3d3f7a' : '#8fc6b4'); g.fillStyle = '#ffffff'; for (const x of [.12, .47, .8]) { g.globalAlpha = nuit ? .4 : .95; g.beginPath(); g.moveTo(W * x, y0 - 24); g.lineTo(W * x + 14, y0 - 4); g.lineTo(W * x, y0 - 4); g.fill(); g.globalAlpha = 1; } }
  g.fillStyle = L[v].loin; g.fillRect(0, y0 + 1, W, y0); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Lieu {
  constructor(v) {
    this.v = v; const g = this.g = new THREE.Group(), [rx, rz] = L[v].r, l = L[v]; this.S = Array.from({ length: SECT }, () => { const s = new THREE.Group(); s.k = 1; g.add(s); return s; }); this.lum = []; this.vifs = [];
    const disque = (a, b, h, c, y, ax = 1, az = 1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 56), uni(c)); m.scale.set(rx * ax, 1, rz * az); m.position.set(0, y - h / 2, CZ); m.receiveShadow = true; g.add(m); return m; };
    disque(1, .97, .7, l.sol, SOL); disque(.95, .5, 3, l.bas, SOL - .68); this.pose(many('cloud_loin', [[-13, -5, -6, 3.4], [14, -6, 2, 4], [-12, -6, 14, 3.6], [11, -5.5, 19, 3], [2, -7, -14, 4.4], [-17, -4, 4, 2.6], [17, -4.4, -8, 3]], null, false));
    this[v](disque, hasard(31 + v.charCodeAt(1) * 7)); this.ballon();
  }
  pose(m, s) { m.castShadow = false; if (m.isInstancedMesh) m.receiveShadow = false; (s == null ? this.g : this.S[s]).add(m); return m; }
  secteur(a) { return ((Math.round(a / TAU * SECT) % SECT) + SECT) % SECT; }
  /** met un assemblage dans la scène ; ses vitres s'allument le soir */
  monte(b, s) { const o = new THREE.Group(), F = b.fin('F', false), G = b.fin('G', false); if (F) o.add(new THREE.Mesh(F, clayOf())); if (G) { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); o.add(new THREE.Mesh(G, m)); this.lum.push(m); } if (s !== null) this.pose(o, s); return o; }
  /** répartit des modèles : liste de [angle, distance, échelle, rotation], rangée par secteur ; bas = toujours visible */
  seme(n, T, bas) { const P = Array.from({ length: SECT + 1 }, () => []); for (const [a, k, s = 1, r = a, y = SOL] of T) { const [x, z] = at(this.v, a, k); P[bas ? SECT : this.secteur(a)].push([x, y, z, s, r]); } P.forEach((q, i) => { if (q.length) this.pose(many(n, q, null, false), i === SECT ? null : i); }); }
  anneau(a, b, c, y) { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 72), uni(c)); m.rotation.x = -PI / 2; m.scale.set(L[this.v].r[0], L[this.v].r[1], 1); m.position.set(0, y, CZ); m.receiveShadow = true; this.g.add(m); return m; }
  ballon() { const m = new THREE.Mesh(geo('balloon'), clayOf()); m.scale.setScalar(1.3); this.g.add(m); this.vifs.push((t, dt, voir) => { const a = t * .035 + 2.4, [x, z] = at(this.v, a, .98); m.position.set(x, 5.4 + Math.sin(t * .5) * .35, z); m.rotation.y = a; m.visible = voir(a); }); }

  ville(disque, r) {
    disque(1, 1, .02, '#a9d993', SOL + .012, .55, .6); this.anneau(.68, .84, '#666b88', SOL + .006); this.anneau(.665, .682, '#f4f1ea', SOL + .009); this.anneau(.838, .855, '#f4f1ea', SOL + .009);
    const T = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, [x, z] = at('ville', a, .76); T.push([x, SOL + .012, z, 1, Math.atan2(Math.cos(a) * L.ville.r[0], -Math.sin(a) * L.ville.r[1]) + PI / 2]); } this.pose(many(new THREE.BoxGeometry(.09, .012, .42), T.map(([x, y, z, s, q]) => [x, y, z, s, q + PI / 2]), uni('#fff8ea'), false));
    const C = [['#ffd3dc', '#e5768c'], ['#ffe0b8', '#d98a5c'], ['#cfe6f7', '#6f8fc9'], ['#d8efd6', '#6fa889'], ['#e6daf9', '#9080c9'], ['#fff2dc', '#c98f5e']], B = Array.from({ length: SECT }, () => new Atelier());
    for (let i = 0; i < 22; i++) { const a = (i + r() * .3) / 22 * TAU, [x, z] = at('ville', a, .93), [c, t] = C[i % 6], w = 1.5 + r() * .8; immeuble(B[this.secteur(a)], x, z, w, 1.3 + r() * .5, 2.2 + r() * 3.6 + (i % 5 === 2 ? 1.8 : 0), c, t, Math.atan2(-x, CZ - z), r); } B.forEach((b, i) => this.monte(b, i));
    const R = new Atelier(), F = []; for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, [x, z] = at('ville', a, .645); if (i % 2) R.cyl(.035, 1.25, x, SOL, z, NUIT).sph(.12, x, 1.25, z, '*#fff0c0').cyl(.13, .04, x, 1.33, z, NUIT, .04); else F.push([a, .62, .85 + r() * .25, r() * 6]); } this.monte(R); this.seme('tree_loin', F.filter((_, i) => i % 3 !== 1)); this.seme('cherry_loin', F.filter((_, i) => i % 3 === 1));
    ['#ffd25a', '#e5546f', '#86cbe8', '#94d18c', '#ff9db4', '#fff6ea'].forEach((c, i) => { const o = this.monte(voiture(c)), sens = i % 2 ? 1 : -1, k = i % 2 ? .725 : .795; this.vifs.push((t, dt, voir, yeux) => { const a = sens * (t * (.075 + i * .004)) + i * 1.05, [x, z] = at('ville', a, k); o.position.set(x, SOL + .01, z); o.rotation.y = Math.atan2(-sens * -Math.sin(a) * L.ville.r[1], sens * Math.cos(a) * L.ville.r[0]); }); });
  }
  mer(disque, r) {
    this.ecume = [this.anneau(.7, .735, '#d6f6fb', SOL + .004), this.anneau(.8, .812, '#8fe0ee', SOL + .003)]; disque(1, 1, .05, '#fbe9c0', SOL + .02, .69, .7); disque(1, 1, .02, '#f5dca6', SOL + .03, .65, .66);
    const pal = palmier(), T = []; for (let i = 0; i < 13; i++) T.push([(i + r() * .6) / 13 * TAU, .57 + r() * .07, .85 + r() * .4, r() * 6]); this.seme(pal, T);
    this.seme('rock', [[.4, .67, .9], [1.9, .68, 1.3], [2.2, .66, .7], [3.6, .69, 1.1], [5.2, .67, .8], [5.45, .7, 1.2], [2.9, .9, 1.7], [4.3, .88, 1.4]], true);
    const P = new Atelier(), C = [['#ff9db4', CREME], ['#ffd25a', CREME], ['#86cbe8', CREME], ['#94d18c', CREME]]; [[.9, .6], [2.6, .61], [4, .6], [5.7, .6]].forEach(([a, k], i) => { const [x, z] = at('mer', a, k), g = new THREE.ConeGeometry(.72, .34, 8); P.cyl(.025, 1.25, x, SOL, z, CREME).add(g, C[i][0], x, 1.25, z).box(.5, .02, 1, x + .75, SOL + .03, z, C[(i + 1) % 4][0], .01, { ry: a }); }); this.monte(P);
    // un phare au large, des voiliers, des mouettes et un dauphin
    const [px, pz] = at('mer', 3.75, .9), H = new Atelier(); H.sph(1.1, px, SOL - .1, pz, '#c9ccda', { s: [1, .4, 1] }); for (let i = 0; i < 5; i++) H.cyl(.5 - i * .06, .75, px, .25 + i * .75, pz, i % 2 ? CREME : '#e5546f', .44 - i * .06); H.cyl(.34, .08, px, 4, pz, NUIT).cyl(.17, .4, px, 4.05, pz, '*#ffe9a0').add(new THREE.ConeGeometry(.3, .35, 16), '#e5546f', px, 4.62, pz); this.monte(H, this.secteur(3.75));
    [['#4f7fd9', 1.3], ['#ff9b5c', 5.4], ['#e5546f', 3]].forEach(([c, a0], i) => { const b = new Atelier(); b.sph(.4, 0, .05, 0, c, { s: [1.7, .5, .7] }).box(1, .06, .4, 0, .18, 0, BOIS, .02).cyl(.025, 1.5, 0, .2, 0, BOIS2); for (const [s, w, h] of [[1, .55, 1.15], [-1, .42, .95]]) b.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(s * w, 0), new THREE.Vector2(0, h)]), { depth: .02, bevelEnabled: false }), CREME, s * .05, .36, -.01); const o = this.monte(b); this.vifs.push((t, dt, voir) => { const a = a0 + t * .012 * (i % 2 ? -1 : 1), [x, z] = at('mer', a, .87); o.position.set(x, SOL - .02 + Math.sin(t * 1.3 + i) * .04, z); o.rotation.set(Math.sin(t * 1.1 + i) * .06, a + (i % 2 ? PI : 0), Math.sin(t * .9 + i * 2) * .07); o.visible = voir(a); }); });
    const d = this.monte(dauphin()), bond = 7; this.vifs.push((t) => { const n = Math.floor(t / bond), u = (t % bond) / 1.5, a0 = 1.2 + n * 2.1; d.visible = u < 1; if (u < 1) { const a = a0 + u * .22, [x, z] = at('mer', a, .82); d.position.set(x, SOL - .5 + Math.sin(u * PI) * 1.7, z); d.rotation.set(0, a, (u - .5) * -2.2); } });
    for (let i = 0; i < 4; i++) { const o = this.monte(mouette()); this.vifs.push((t) => { const a = t * (.16 + i * .02) + i * 1.7, k = .45 + i * .1; o.position.set(Math.sin(a) * L.mer.r[0] * k, 4.6 + i * .5 + Math.sin(t * .8 + i) * .3, CZ + Math.cos(a) * L.mer.r[1] * k); o.rotation.set(0, a + PI / 2, .25); o.scale.y = 1 + Math.sin(t * 6 + i) * .35; }); }
  }
  mont(disque, r) {
    disque(1, 1, .06, '#e9f3ff', SOL + .03, .6, .63);
    const T = [], N = []; for (let i = 0; i < 46; i++) { const a = (i + r() * .5) / 46 * TAU, k = .62 + (i % 3) * .095 + r() * .04; (i % 4 === 3 ? N : T).push([a, k, 1 + r() * .75, r() * 6]); } this.seme('pine_loin', T); this.seme('sapin_loin', N);
    const B = Array.from({ length: SECT }, () => new Atelier()); for (let i = 0; i < 12; i++) { const a = (i + r() * .3) / 12 * TAU, [x, z] = at('mont', a, .99), h = 4.6 + r() * 3.4, w = 2.2 + r() * .9, q = r() * 3, b = B[this.secteur(a)], cime = new THREE.ConeGeometry(w * .42, h * .42, 7); b.add(new THREE.ConeGeometry(w, h, 7), i % 2 ? '#93a5c6' : '#a9b8d6', x, h / 2 - .3, z, { ry: q }).add(cime, '#ffffff', x, h * .79 - .3 + .03, z, { ry: q }); } B.forEach((b, i) => this.monte(b, i));
    this.seme('house', [[.55, .71, 1.1, .5 + PI], [2.35, .72, 1.25, 2.3 + PI], [3.5, .7, 1.1, 3.6 + PI], [4.9, .72, 1.2, 4.8 + PI]]); this.seme('rock', [[1.2, .64, .8], [2, .66, 1.1], [5.6, .65, .9], [4.2, .63, .7]], true); this.seme('snowman', [[1.5, .64, 1], [5.2, .63, .85]], true);
    // les œufs du téléphérique tournent sur leur câble
    const cable = 4.1; for (let i = 0; i < SECT; i++) { const P = []; for (let j = -3; j <= 3; j++) { const [x, z] = at('mont', (i + j / 6) / SECT * TAU, .86); P.push(new THREE.Vector3(x, cable, z)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 12, .022, 5), uni('#474d7a')); this.pose(m, i); if (i % 2) { const b = new Atelier(), [x, z] = at('mont', i / SECT * TAU, .86); b.cyl(.09, cable + .1, x, SOL, z, '#c9ccda', .06).box(.6, .1, .14, x, cable - .02, z, '#c9ccda', .03, { ry: i / SECT * TAU }); this.monte(b, i); } }
    ['#e5546f', '#ffd25a', '#4f7fd9', '#94d18c', '#ff9b5c'].forEach((c, i) => { const o = this.monte(cabine(c)); this.vifs.push((t, dt, voir) => { const a = t * .045 + i * TAU / 5, [x, z] = at('mont', a, .86); o.position.set(x, cable - .06, z); o.rotation.set(Math.sin(t * 1.4 + i) * .05, a, 0); o.visible = voir(a); }); });
    const n = this.neige = snowfall(260, [27, 10, 34], .17), p = n.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i) + CZ; if (Math.abs(x) < 5.2 && z > -4.5 && z < 4.7) x = (x < 0 ? -1 : 1) * (5.4 + r() * 7); p.setX(i, x); p.setZ(i, z); } this.g.add(n);
  }

  /** premiers pas à hauteur d'yeux : ciel peint, lointain, plafonds et toit */
  dehors() {
    const g = this.fond = new THREE.Group(), v = this.v, dome = new THREE.SphereGeometry(100, 40, 24), voile = (n) => { const m = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ map: ciel(v, n), side: THREE.BackSide, transparent: !!n, opacity: n ? 0 : 1, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = -3 + n; m.frustumCulled = false; g.add(m); return m; }; voile(0); this.voute = voile(1);
    const s = new THREE.Mesh(new THREE.CircleGeometry(99, 48), uni(L[v].loin)); s.rotation.x = -PI / 2; s.position.y = SOL - .05; g.add(s);
    const b = PIECES, P = [b.salon.b[0], b.chambre.b[1], b.cuisine.b[2], b.salon.b[3]], w = P[2] - P[0], d = P[3] - P[1], cz = (P[1] + P[3]) / 2, pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), uni(v === 'mont' ? '#e2bd92' : '#fffaf1')); pl.rotation.x = PI / 2; pl.position.set(0, MUR - .002, cz); g.add(pl);
    const t = new Atelier(), C = { ville: ['#e07a6a', CREME], mer: ['#e6c27a', '#d9b36a'], mont: ['#8a5f45', '#ffffff'] }[v]; t.box(w + .5, .12, d + .5, 0, MUR + .002, cz, v === 'mont' ? BOIS2 : CREME, .03).add(new THREE.CylinderGeometry(.001, .7072, 1, 4, 1), C[0], 0, MUR + 1.2, cz, { ry: PI / 4, e: [w + .9, 2.2, d + .9] }); if (v === 'mont') t.add(new THREE.CylinderGeometry(.001, .7072, 1, 4, 1), '#ffffff', 0, MUR + 1.34, cz, { ry: PI / 4, e: [w + .5, 2.2, d + .5] }); if (v === 'mer') t.add(new THREE.CylinderGeometry(.001, .7072, 1, 4, 1), C[1], 0, MUR + 1.72, cz, { ry: PI / 4, e: [w * .72, 1.7, d * .72] });
    t.box(.6, 1.5, .6, 2.6, MUR + .9, -1.2, v === 'mer' ? CREME : '#c98a78', .05).box(.74, .12, .74, 2.6, MUR + 2.35, -1.2, CREME, .03); for (const m of [t.fin('F', false)]) { const o = new THREE.Mesh(m, clayOf()); g.add(o); } if (v === 'mont') for (let i = 0; i < 7; i++) { const o = rboxMesh(.16, .14, d - .2, BOIS2, .03); o.position.set(-4 + i * 1.33, MUR - .07, cz); o.castShadow = false; g.add(o); } this.g.add(g);
  }
  yeux(on) { this.fp = on; if (on && !this.fond) this.dehors(); if (this.fond) this.fond.visible = on; if (on) for (const s of this.S) { s.visible = true; s.k = s.scale.y = 1; } }
  update(dt, t, N, yaw) {
    const c = (a) => Math.sin(a) * Math.sin(yaw) + Math.cos(a) * Math.cos(yaw), voir = (a) => this.fp || c(a) < .12;
    if (!this.fp) this.S.forEach((s, i) => { const v = voir(i / SECT * TAU) ? 1 : 0; if (s.k !== v) { s.k = Math.abs(v - s.k) < .02 ? v : s.k + (v - s.k) * Math.min(1, dt * 7); s.visible = s.k > .03; s.scale.y = Math.max(.01, s.k); } });
    for (const f of this.vifs) f(t, dt, voir); this.neige?.tick(dt, t); if (this.ecume) this.ecume.forEach((m, i) => { const k = 1 + Math.sin(t * .9 + i * 2) * .012; m.scale.set(L.mer.r[0] * k, L.mer.r[1] * k, 1); });
    if (this.nk !== N) { this.nk = N; for (const m of this.lum) m.color.setRGB(.62 + .38 * N, .74 + .22 * N, .95 - .1 * N); if (this.voute) this.voute.material.opacity = N; } else if (this.voute && this.voute.material.opacity !== N) this.voute.material.opacity = N;
  }
  dispose() { this.g.removeFromParent(); disposeTree(this.g); }
}
/** palmier léger, dessiné une fois pour tous */
let pal;
function palmier() {
  if (pal) return pal; const b = new Atelier(); for (let i = 0; i < 7; i++) b.cyl(.1 - i * .005, .3, Math.sin(i * .25) * .06 * i, i * .28, 0, i % 2 ? BOIS2 : BOIS, .088 - i * .005);
  for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1, 6, 10), p = g.attributes.position, h = i % 2 ? .4 : .25, l = .95; g.rotateX(PI / 2); for (let j = 0; j < p.count; j++) { const t = (p.getZ(j) + 1) / 2, x = p.getX(j); p.setXYZ(j, x * .17 * l, p.getY(j) * .025 - Math.abs(x) * .06 + Math.sin(t * 2.5) * h - t * t * h * .95, t * l); } g.computeVertexNormals(); b.add(g, i % 2 ? '#5fb36a' : '#7cc97a', .36, 2.0, 0, { ry: i * TAU / 8 }); } for (const [x, z] of [[.28, .1], [.44, .08], [.36, -.1]]) b.sph(.09, x, 1.92, z, '#7d553b');
  pal = b.fin('F'); pal.userData.shared = true; return pal;
}
