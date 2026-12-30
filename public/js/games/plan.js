// Le plan de l'appartement : pièces, murs, portes, règles de placement et chemins. Aucun affichage ici.
export const MUR = 2.3, EP = .06, PAS = .125;                   // hauteur des murs, demi-épaisseur, finesse du placement
export const PIECES = {                                          // x0, z0, x1, z1
  salon: { n: 'Salon', b: [-4.75, 0, .75, 4.25] }, cuisine: { n: 'Cuisine', b: [.75, 0, 4.75, 4.25] },
  chambre: { n: 'Chambre', b: [-4.75, -4, .5, 0] }, bain: { n: 'Salle de bain', b: [.5, -4, 4.75, 0] },
  balcon: { n: 'Balcon', b: [-4.75, 4.25, 4.75, 6.75] }, jardin: { n: 'Jardin', b: [-4.75, 6.75, 4.75, 11.25] },
};
export const BORD = [-4.75, -4, 4.75, 11.25];
// les trois maisons : même plan, autre décor. « ville » est la première, ses fiches n'ont pas de champ v
export const LIEUX = { ville: { n: 'En ville', a: 'en ville', i: 'maison' }, mer: { n: 'À la plage', a: 'à la plage', i: 'soleil' }, mont: { n: 'À la montagne', a: 'à la montagne', i: 'sapin' } };
export const lieuDe = (d) => LIEUX[d?.v] ? d.v : 'ville';
/** identifiant d'une fiche commune (style, réglages) dans une maison */
export const fiche = (v, nom, r = '') => nom + (v === 'ville' ? '' : '-' + v) + (r && '-' + r);
// murs : axe ('x' = court le long de x), position, début, fin, ouvertures ; ext = mur extérieur ; bas = garde-corps
export const MURS = [
  { a: 'x', p: -4, d: -4.75, f: 4.75, o: [], ext: [0, -1] },
  { a: 'z', p: -4.75, d: -4, f: 4.25, o: [], ext: [-1, 0] },
  { a: 'z', p: 4.75, d: -4, f: 4.25, o: [], ext: [1, 0] },
  { a: 'x', p: 0, d: -4.75, f: 4.75, o: [[-1.5, 0]] },            // chambre et salon
  { a: 'z', p: .5, d: -4, f: 0, o: [[-1.5, -.25]] },              // chambre et salle de bain
  { a: 'z', p: .75, d: 0, f: 4.25, o: [[.875, 2.375]] },            // salon et cuisine
  { a: 'x', p: 4.25, d: -4.75, f: 4.75, o: [[-3.25, -.75], [2, 3.25]] },
  { a: 'x', p: 6.75, d: -4.75, f: 4.75, o: [[-1.75, .25]], bas: 1 }, { a: 'z', p: -4.75, d: 4.25, f: 6.75, o: [], bas: 1 }, { a: 'z', p: 4.75, d: 4.25, f: 6.75, o: [], bas: 1 },
  { a: 'x', p: 11.25, d: -4.75, f: 4.75, o: [], bas: 2 }, { a: 'z', p: -4.75, d: 6.75, f: 11.25, o: [], bas: 2 }, { a: 'z', p: 4.75, d: 6.75, f: 11.25, o: [], bas: 2 },   // la clôture du jardin
];
export const STYLES = {
  ville: { salon: { m: ['uni', '#ffe9cf'], s: ['parquet', '#dcab76'] }, cuisine: { m: ['carreaux', '#d3efe1'], s: ['damier', '#f0dcc0'] }, chambre: { m: ['coeurs', '#ffd3dc'], s: ['parquet', '#e8c197'] }, bain: { m: ['carreaux', '#c6e6f7'], s: ['carrelage', '#dbe6f2'] }, balcon: { m: ['briques', '#f2b89c'], s: ['planches', '#c98f5e'] }, jardin: { s: ['herbe', '#9ed48a'] } },
  mer: { salon: { m: ['bardage', '#e6f4fa'], s: ['planches', '#ecd9b8'] }, cuisine: { m: ['carreaux', '#a9dfe0'], s: ['hexagones', '#f3e6cf'] }, chambre: { m: ['vagues', '#c3e6f5'], s: ['planches', '#e6cfa6'] }, bain: { m: ['coquilles', '#ffd9cc'], s: ['galets', '#e9dfcc'] }, balcon: { m: ['bardage', '#8fd0e0'], s: ['planches', '#d9b98a'] }, jardin: { s: ['sable', '#f5dfae'] } },
  mont: { salon: { m: ['rondins', '#dba873'], s: ['chevrons', '#b57e4f'] }, cuisine: { m: ['pierres', '#d8d0c8'], s: ['dalles', '#b9b2ab'] }, chambre: { m: ['sapins', '#dcebdf'], s: ['parquet', '#c98f5e'] }, bain: { m: ['lambris', '#e8c79c'], s: ['galets', '#c4c9d4'] }, balcon: { m: ['rondins', '#c08a58'], s: ['planches', '#a8744a'] }, jardin: { s: ['neige', '#f1f7ff'] } },
};

/** un meuble sur lequel on peut poser quelque chose */
export const porte = (e) => !!e && (e.l === 's' || (e.l === 'm' && !!e.sup));
export const piece = (x, z) => { for (const [k, { b }] of Object.entries(PIECES)) if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) return k; return null; };
/** le mur d'une pièce : 0 au fond (z-), 1 à droite (x+), 2 devant (z+), 3 à gauche (x-) */
export function cote(r, n) {
  const b = PIECES[r].b, a = n % 2 ? 'z' : 'x', p = [b[1], b[2], b[3], b[0]][n], d = n % 2 ? b[1] : b[0], f = n % 2 ? b[3] : b[2];
  const m = MURS.find((w) => w.a === a && w.p === p && w.d <= d && w.f >= f); if (!m || m.bas) return null;
  return { a, p, d: d + EP, f: f - EP, o: m.o.filter(([x, y]) => y > d && x < f), nx: [0, 1, 0, -1][n], nz: [-1, 0, 1, 0][n], mur: m, r, n };
}
export const angleMur = [0, -Math.PI / 2, Math.PI, Math.PI / 2];

/** encombrement au sol d'un objet tourné de o huitièmes de tour */
export function taille(d, o = 0) { const a = o * Math.PI / 4, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [d.w * c + d.d * s, d.w * s + d.d * c]; }
const pas = (v, p = PAS) => Math.round(v / p) * p, lim = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));

/** garde l'objet dans la pièce visée, calé contre les murs */
export function caler(d, o, x, z) {
  const B = BORD, r = piece(lim(x, B[0], B[2]), lim(z, B[1], B[3])), b = PIECES[r].b, [w, h] = taille(d, o), e = d.l === 't' ? EP : EP + .01;
  return { r, x: lim(pas(x), b[0] + e + w / 2, b[2] - e - w / 2), z: lim(pas(z), b[1] + e + h / 2, b[3] - e - h / 2) };
}
const boite = (d, i) => { const [w, h] = taille(d, i.o); return [i.x - w / 2, i.z - h / 2, i.x + w / 2, i.z + h / 2]; };
const touche = (a, b, m = .03) => a[0] < b[2] - m && a[2] > b[0] + m && a[1] < b[3] - m && a[3] > b[1] + m;
/** les passages à laisser libres devant les portes */
export const PASSAGES = MURS.flatMap((m) => m.o.map(([a, b]) => { const g = Math.min((b - a) / 2 - .4, .25), l = .34; return m.a === 'x' ? [a + g, m.p - l, b - g, m.p + l] : [m.p - l, a + g, m.p + l, b - g]; }));

const SUPERPOSE = ['rideaux', 'guirlande', 'fenetre'];
/** l'objet i (d'identifiant id) peut-il aller là ? rend '' ou la raison */
export function verifier(M, items, id, i) {
  const d = M[i.k]; if (!d) return 'inconnu';
  if (d.l === 't') { const [w, h] = taille(d, i.o), b = PIECES[piece(i.x, i.z)]?.b; return b && w <= b[2] - b[0] && h <= b[3] - b[1] ? '' : 'Ce tapis est trop grand pour cette pièce'; }
  if (d.l === 'm') {
    const c = cote(i.r, i.n); if (!c) return 'Il faut un mur'; const a = i.u - d.w / 2, b = i.u + d.w / 2; if (a < c.d - .01 || b > c.f + .01) return 'Il n’y a pas assez de mur';
    if (c.o.some(([x, y]) => a < y - .02 && b > x + .02)) return 'Il y a une ouverture ici';
    for (const [j, q] of items) { const e = M[q.k]; if (j === id || e?.l !== 'm' || q.r !== i.r || q.n !== i.n || (e !== d && (SUPERPOSE.includes(i.k) || SUPERPOSE.includes(q.k)))) continue; if (Math.abs(q.u - i.u) < (d.w + e.w) / 2 - .02 && Math.abs(q.y - i.y) < (d.h + e.h) / 2 - .02) return 'C’est déjà pris'; }
    return '';
  }
  if (i.p) {
    const q = items.get(i.p), e = q && M[q.k]; if (!porte(e) || q.p) return 'Rien pour le poser'; if (Math.abs(i.x) > e.w / 2 + .02 || (e.l === 'm' ? i.z < -.02 || i.z > e.d + .02 : Math.abs(i.z) > e.d / 2 + .02)) return 'C’est trop au bord';
    const [w, h] = taille(d, i.o); for (const [j, c] of items) { if (j === id || c.p !== i.p || !M[c.k]) continue; const [a, b] = taille(M[c.k], c.o); if (Math.abs(c.x - i.x) < (a + w) * .36 && Math.abs(c.z - i.z) < (b + h) * .36) return 'C’est déjà pris'; } return '';
  }
  const r = piece(i.x, i.z), b = PIECES[r]?.b, me = boite(d, i); if (!b) return 'Hors de la maison';
  if (me[0] < b[0] || me[1] < b[1] || me[2] > b[2] || me[3] > b[3]) return 'Trop grand pour cette pièce';
  if (d.l !== 'p' && PASSAGES.some((p) => touche(me, p))) return 'Laissez le passage libre';
  for (const [j, q] of items) { const e = M[q.k]; if (j === id || !e || e.l === 't' || e.l === 'm' || q.p) continue; if (touche(me, boite(e, q))) return 'C’est déjà pris'; }
  return '';
}

/** une place libre dans la pièce r ; murs = côtés visibles à essayer */
export function place(M, items, k, r, murs = [0, 3, 1, 2]) {
  const d = M[k], b = PIECES[r].b, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2;
  if (d.l === 'm') {
    for (const n of murs) { const c = cote(r, n); if (!c) continue; const L = []; for (let u = c.d + d.w / 2; u <= c.f - d.w / 2 + .001; u += .125) L.push(u); const m = (c.d + c.f) / 2; L.sort((x, y) => Math.abs(x - m) - Math.abs(y - m)); for (const u of L) { const i = { k, r, n, u: Math.round(u * 1000) / 1000, y: d.y, o: 0 }; if (!verifier(M, items, '', i)) return i; } }
    return null;
  }
  if (d.l === 'p') {                                             // d'abord les tables et les plans de travail, puis tout ce qui a un dessus plat, étagères comprises
    const L = [...items].filter(([, q]) => { const e = M[q.k]; return porte(e) && !q.p && !e.u && !e.mou && e.h < 1.5 && (e.l === 'm' ? q.r === r : piece(q.x, q.z) === r); }).sort(([, a], [, b]) => (M[b.k].top != null) - (M[a.k].top != null));
    for (const [j, q] of L) { const e = M[q.k], mur = e.l === 'm', mx = e.w / 2 - d.w / 2 + .03, mz = Math.max(0, e.d / 2 - d.d / 2 + .03), Z = mur ? [e.d / 2] : mz > .12 ? [0, .14, -.14] : [0]; for (const z of Z) for (let n = 0; n * .125 <= mx; n++) for (const s of n ? [-1, 1] : [1]) { const i = { k, p: j, x: s * n * .125, z, o: 0 }; if (e.dessus(i.x, z, d.w, d.d).plat && !verifier(M, items, '', i)) return i; } }
  }
  const L = []; for (const o of [0, 2]) for (let x = b[0]; x <= b[2]; x += .25) for (let z = b[1]; z <= b[3]; z += .25) L.push([x, z, o, Math.hypot(x - cx, z - cz) + o * .5]);
  L.sort((p, q) => p[3] - q[3]); for (const [x, z, o] of L) { const c = caler(d, o, x, z); if (c.r !== r) continue; const i = { k, x: c.x, z: c.z, o }; if (!verifier(M, items, '', i)) return i; }
  return null;
}

/** orientation d'un porteur, en huitièmes de tour (un mur compte aussi) */
export const tour = (M, q) => M[q.k].l === 'm' ? [0, 6, 4, 2][q.n] : q.o || 0;
/** position réelle d'un objet dans l'appartement : [x, y, z, angle] */
export function pose3(M, items, i) {
  const d = M[i.k];
  if (d.l === 'm') { const c = cote(i.r, i.n); if (!c) return null; const e = EP + .012; return c.a === 'x' ? [i.u, i.y, c.p - c.nz * e, angleMur[i.n]] : [c.p - c.nx * e, i.y, i.u, angleMur[i.n]]; }
  const a = (i.o || 0) * Math.PI / 4;
  if (i.p) { const q = items.get(i.p), e = q && M[q.k], b = porte(e) && !q.p && pose3(M, items, q); if (!b) return null; const c = Math.cos(b[3]), s = Math.sin(b[3]); return [b[0] + i.x * c + i.z * s, b[1] + e.dessus(i.x, i.z, ...taille(d, i.o)).y, b[2] - i.x * s + i.z * c, a + b[3]]; }
  return [i.x, 0, i.z, a];
}
export const versMonde = ([x, , z, a], lx, lz) => { const c = Math.cos(a), s = Math.sin(a); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
export const versLocal = ([x, , z, a], wx, wz) => { const c = Math.cos(a), s = Math.sin(a), dx = wx - x, dz = wz - z; return [dx * c - dz * s, dx * s + dz * c]; };

// ── marcher ──
const Q = .25, NX = Math.round((BORD[2] - BORD[0]) / Q), NZ = Math.round((BORD[3] - BORD[1]) / Q);
const centre = (n) => [BORD[0] + (n % NX + .5) * Q, BORD[1] + (Math.floor(n / NX) + .5) * Q];
const cellule = (x, z) => lim(Math.floor((x - BORD[0]) / Q), 0, NX - 1) + lim(Math.floor((z - BORD[1]) / Q), 0, NZ - 1) * NX;
export function grille(M, items) {
  const g = new Uint8Array(NX * NZ), R = .17, W = .2, L = [];
  for (const i of items.values()) { const d = M[i.k]; if (!d || d.l === 't' || d.l === 'm' || i.p || (d.l === 'p' && d.w < .5)) continue; const b = boite(d, i); L.push([b[0] - R, b[1] - R, b[2] + R, b[3] + R]); }
  for (let n = 0; n < g.length; n++) {
    const [x, z] = centre(n);
    if (MURS.some((m) => { const [p, q] = m.a === 'x' ? [z, x] : [x, z]; return Math.abs(p - m.p) < W && q > m.d - W && q < m.f + W && !m.o.some(([a, b]) => q > a + W * .7 && q < b - W * .7); }) || L.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) g[n] = 1;
  }
  return g;
}
const vue = (g, a, b) => { const [x, z] = a, dx = b[0] - x, dz = b[1] - z, n = Math.ceil(Math.hypot(dx, dz) / .08); for (let i = 0; i <= n; i++) if (g[cellule(x + dx * i / n, z + dz * i / n)]) return false; return true; };
/** cette case est-elle libre ? */
export const praticable = (g, x, z) => x > BORD[0] + .15 && x < BORD[2] - .15 && z > BORD[1] + .15 && z < BORD[3] - .15 && !g[cellule(x, z)];
export function libre(g, x, z) { let best = -1, bd = 1e9; const c = cellule(x, z); if (!g[c]) return centre(c); for (let n = 0; n < g.length; n++) if (!g[n]) { const [a, b] = centre(n), d = (a - x) ** 2 + (b - z) ** 2; if (d < bd) { bd = d; best = n; } } return best < 0 ? [x, z] : centre(best); }
/** chemin de (x, z) vers le point accessible le plus proche de (gx, gz) */
export function chemin(g, x, z, gx, gz) {
  const s = cellule(...libre(g, x, z)), D = new Float64Array(g.length).fill(1e9), P = new Int32Array(g.length).fill(-1), T = [[0, s]]; D[s] = 0;
  while (T.length) { let b = 0; for (let i = 1; i < T.length; i++) if (T[i][0] < T[b][0]) b = i; const [d, n] = T[b]; T[b] = T.at(-1); T.pop(); if (d > D[n]) continue; const cx = n % NX, cz = (n / NX) | 0;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if (!i && !j) continue; const a = cx + i, c = cz + j; if (a < 0 || c < 0 || a >= NX || c >= NZ) continue; const m = a + c * NX; if (g[m] || (i && j && (g[cx + i + cz * NX] || g[cx + c * NX]))) continue; const e = d + (i && j ? 1.414 : 1); if (e < D[m] - 1e-4) { D[m] = e; P[m] = n; T.push([e, m]); } } }
  let t = s, bd = 1e9; for (let n = 0; n < g.length; n++) if (D[n] < 1e9) { const [a, c] = centre(n), d = (a - gx) ** 2 + (c - gz) ** 2 + D[n] * 1e-5; if (d < bd) { bd = d; t = n; } }
  const L = []; for (let n = t; n >= 0; n = P[n]) L.unshift(centre(n)); if (g[cellule(gx, gz)] === 0 && bd < .05) L[L.length - 1] = [gx, gz];
  const R = [L[0]]; let i = 0; while (i < L.length - 1) { let j = L.length - 1; while (j > i + 1 && !vue(g, L[i], L[j])) j--; R.push(L[j]); i = j; }
  return R;
}

// ── de quoi démarrer ──
const S = (k, x, z, o = 0, c) => ({ k, x, z, o, ...(c ? { c } : {}) }), W = (k, r, n, u, y, c) => ({ k, r, n, u, y, o: 0, ...(c ? { c } : {}) }), T = (k, p, x, z, o = 0, c) => ({ k, p: 's' + p, x, z, o, ...(c ? { c } : {}) });
/** une liste numérotée devient des fiches : identifiants à préfixe, objets posés rattachés, maison notée */
const fiches = (pre, v, L) => Object.fromEntries(Object.entries(L).map(([n, i]) => [pre + n, { ...i, ...(i.p ? { p: pre + i.p.slice(1) } : {}), ...(v === 'ville' ? {} : { v }) }]));
const JARDIN = {
  1: S('arbre', -4.1, 7.45), 2: S('cerisier', 4.05, 10.6), 3: S('balancoire', 2.9, 7.55), 4: S('lampv', .95, 7.15), 5: S('massif', -2.45, 7.3), 6: S('fontaine', -.8, 9.25), 7: S('potager', -3.75, 10.55), 8: S('bancj', -.8, 10.85, 4),
  9: S('nappe', 2, 9.7), 10: S('paniera', 2.4, 9.4), 11: S('velo', -4.3, 8.9), 12: S('nain', -2.5, 10.9), 13: S('buisson', 1.1, 10.8), 14: S('topiaire', 4.35, 8.9),
};
export const DEPARTS = {
  ville: { s1: S('canape', -4.125, 2.5, 2), s2: S('tapisr', -2.625, 2.5, 0), s3: S('basse', -2.625, 2.5, 2), s4: S('lampadaire', -4.375, 1.125), s5: S('plante', -4.25, 3.8), s6: S('meubletv', .42, 3.25, 6), s7: T('tele', 6, 0, 0), s8: T('bougies', 3, .25, 0), s9: S('biblio', -2.625, .31),
  s10: S('plan', 1.35, .45), s11: S('evier', 2.35, .45), s12: S('four', 3.35, .45), s13: S('frigo', 4.25, .45), s14: S('tabler', 3.5, 2.75), s15: S('chaise', 2.65, 2.75, 2), s16: S('chaise', 4.35, 2.75, 6), s17: T('fruits', 14, 0, 0), s18: T('cafe', 10, 0, -.05),
  s19: S('lit', -2.9, -2.85), s20: S('chevet', -4.15, -3.65), s21: S('chevet', -1.65, -3.65), s22: T('lampe', 20, 0, 0), s23: T('livres', 21, 0, 0), s24: S('tapis', -2.9, -1.5, 0, '#a990ea'), s25: S('armoire', -.45, -3.6), s26: S('panier', -4.1, -.65),
  s27: S('bain', 3.75, -3.45), s28: S('lavabo', 1.75, -3.65), s29: S('wc', 4.3, -1.75, 6), s30: S('linge', 4.4, -.45), s31: S('tapisb', 3.6, -2.5), s32: S('canard', 2.75, -2.75, 1),
  s33: S('transat', -3.9, 5.75, 0), s34: S('jardiniere', 1, 6.45), s35: S('bistrot', 3.75, 5.75), s36: S('chaisej', 3.05, 5.75, 2), s37: S('chaisej', 4.42, 5.75, 6), s38: S('citron', -2.8, 6.3),
  s39: W('cadre', 'salon', 3, 2.5, 1.5), s40: W('neon', 'chambre', 0, -2.9, 1.65), s41: W('miroir', 'bain', 0, 1.75, 1.4), s42: W('etagere', 'cuisine', 0, 1.5, 1.35), s43: W('fenetre', 'chambre', 3, -1.75, 1.4), s44: W('guirlande', 'balcon', 0, .75, 1.75), s45: W('hotte', 'cuisine', 0, 3.35, 1.6),
    ...fiches('j', 'ville', JARDIN) },
  mer: fiches('m', 'mer', {
    1: S('canape', -4.125, 2.25, 2), 2: S('tapisvague', -2.5, 2.4), 3: S('basser', -2.6, 2.4), 4: S('surf', -4.2, .4), 5: S('palmierp', -4.25, 3.75), 6: S('meubletv', .42, 3.25, 6), 7: T('tele', 6, 0, 0), 8: T('cocktail', 3, .2, 0), 9: T('coquillage', 3, -.2, .1), 10: W('etagerel', 'salon', 0, -2.75, 1.45), 11: T('phare', 10, .4, .14), 12: T('voilier', 10, -.35, .14), 13: W('gouvernail', 'salon', 3, 2.25, 1.5), 14: S('bibliob', -2.75, .31, 0, '#fff6ea'),
    20: S('plan', 1.35, .45, 0, '#86cbe8'), 21: S('evier', 2.35, .45, 0, '#86cbe8'), 22: S('four', 3.35, .45), 23: S('frigo', 4.25, .45, 0, '#ffd25a'), 24: S('tabler', 3.5, 2.75, 0, '#fff6ea'), 25: S('chaise', 2.65, 2.75, 2, '#86cbe8'), 26: S('chaise', 4.35, 2.75, 6, '#ff9b5c'), 27: T('carafe', 24, 0, 0), 28: T('cafe', 20, 0, -.05), 29: W('poissons', 'cuisine', 0, 1.7, 1.5), 30: W('hotte', 'cuisine', 0, 3.35, 1.6),
    31: S('baldaquin', -2.9, -2.8, 0, '#86cbe8'), 32: S('chevet', -4.2, -3.65, 0, '#fff6ea'), 33: S('chevet', -1.6, -3.65, 0, '#fff6ea'), 34: T('lampe', 32, 0, 0, 0, '#ff9b5c'), 35: T('corail', 33, 0, 0), 36: S('tapisd', -2.9, -.95), 37: S('armoire', -.45, -3.6, 0, '#fff6ea'), 38: S('panier', -4.1, -.65), 39: W('filet', 'chambre', 3, -1.4, 1.45), 40: W('hublot', 'chambre', 0, -.4, 2.0 - .1),
    41: S('baignoire', 3.9, -3.2), 42: S('lavabo', 1.75, -3.65, 0, '#94d18c'), 43: S('wc', 4.3, -1.4, 6), 44: S('linge', 4.4, -.45), 45: S('tapisbain', 2.5, -2.5), 46: W('bouee', 'bain', 0, 3.9, 1.6), 47: W('miroir', 'bain', 0, 1.75, 1.4),
    49: S('transatb', -4.1, 5.7), 50: S('transatb', -3.1, 5.7, 0, '#ffd25a'), 51: S('glaciere', -2.3, 6.35), 52: S('rotin', 4.1, 5.5, 7), 53: S('bout', 3.2, 5.7), 54: T('cocktail', 53, 0, 0), 55: W('guirlande', 'balcon', 0, .75, 1.75),
    56: S('bartiki', 3.3, 10.5), 57: S('parasolp', -2.4, 9.2), 58: S('serviettep', -3.15, 9.4), 59: S('serviettep', -1.65, 9.4, 0, '#ff9db4'), 60: S('chateaus', -.2, 10.3), 61: S('palmier', -4.1, 7.45), 62: S('palmier', 4.1, 7.45), 63: S('tiki', 2, 10.2), 64: S('barque', -4.1, 9.7, 0, '#e5546f'), 65: S('flamant', 2.3, 8.3), 66: S('seau', .4, 10), 67: S('tiki', 1, 7.2), 68: S('surf', -1.6, 10.9, 0, '#94d18c'),
  }),
  mont: fiches('n', 'mont', {
    1: S('canape', -4.125, 2.25, 2, '#e5546f'), 2: S('peau', -2.5, 2.4), 3: S('souche', -2.6, 2.4), 4: S('poele', -4.1, .45), 5: S('bibliob', -2.6, .31, 0, '#c98f5e'), 6: S('meubletv', .42, 3.25, 6), 7: T('tele', 6, 0, 0), 8: T('chocolat', 3, 0, 0), 9: S('plaids', -4.35, 3.75), 10: W('renne', 'salon', 3, 2.25, 1.5), 11: W('coucouh', 'salon', 0, -2.6, 1.55), 12: T('boules', 5, .45, 0),
    20: S('plan', 1.35, .45, 0, '#c98f5e'), 21: S('evier', 2.35, .45, 0, '#c98f5e'), 22: S('four', 3.35, .45, 0, '#574a55'), 23: S('frigo', 4.25, .45, 0, '#e5546f'), 24: S('tabler', 3.5, 2.75), 25: S('chaise', 2.65, 2.75, 2, '#3f9c74'), 26: S('chaise', 4.35, 2.75, 6, '#e5546f'), 27: T('fondue', 24, 0, 0), 28: T('cafe', 20, 0, -.05), 29: W('barre', 'cuisine', 0, 1.7, 1.4), 30: W('hotte', 'cuisine', 0, 3.35, 1.6),
    31: S('lit', -2.9, -2.85, 0, '#3f9c74'), 32: S('chevet', -4.15, -3.65), 33: S('chevet', -1.65, -3.65), 34: T('lampe', 32, 0, 0, 0, '#e5546f'), 35: T('ours', 33, 0, 0), 36: S('peau', -2.9, -1), 37: S('armoire', -.45, -3.6), 38: S('panier', -4.1, -.65), 39: W('skism', 'chambre', 0, -2.9, 1.65), 40: W('montag', 'chambre', 3, -1.5, 1.45),
    41: S('bain', 3.75, -3.45), 42: S('lavabo', 1.75, -3.65), 43: S('wc', 4.3, -1.75, 6), 44: S('linge', 4.4, -.45), 45: S('tapisb', 3.6, -2.5), 47: W('miroir', 'bain', 0, 1.75, 1.4),
    49: S('bucher', -4.1, 4.62), 50: S('skis', 1.2, 4.55), 51: S('brasero', 3.4, 5.65), 52: S('chaisej', 2.5, 5.65, 2, '#e5546f'), 53: S('chaisej', 4.35, 5.65, 6, '#e5546f'), 54: W('guirlande', 'balcon', 0, .75, 1.75), 55: S('luges', -3.8, 5.9, 2),
    56: S('nordique', 3.7, 7.85), 57: S('sapinv', -4, 7.55), 58: S('sapinn', 4, 10.5), 59: S('bonhomme', -1.9, 10.55), 60: S('igloo', -3.65, 10.15), 61: S('cerf', -.4, 9.6, 1), 62: S('sauna', 1.6, 10.3, 2), 63: S('lampj', 1, 7.2), 64: S('lanterne', .4, 10.9), 65: S('sapinn', -2.4, 7.7),
  }),
};
export const JARDIN_VILLE = fiches('j', 'ville', JARDIN);
// ── petites idées à cocher ──
const a = (I, r, ...k) => k.every((q) => [].concat(q).some((x) => I.some((i) => i.k === x && i.r === r)));
export const IDEES = [
  ['film', 'Soirée film : un canapé, une télé et une lumière au salon', (I) => a(I, 'salon', ['canape', 'angle'], 'tele', ['lampadaire', 'lampe', 'bougies', 'guirlande', 'neon'])],
  ['chef', 'Vrais chefs : cuisinière, évier et frigo dans la cuisine', (I) => a(I, 'cuisine', 'four', 'evier', 'frigo')],
  ['repas', 'Dîner à deux : une table et deux chaises, au même endroit', (I) => Object.keys(PIECES).some((r) => a(I, r, ['tablem', 'tabler', 'bistrot']) && I.filter((i) => i.r === r && ['chaise', 'chaisej', 'tabouret'].includes(i.k)).length > 1)],
  ['nid', 'Le nid : un grand lit, deux tables de nuit et un nounours dans la chambre', (I) => a(I, 'chambre', 'lit', 'ours') && I.filter((i) => i.k === 'chevet' && i.r === 'chambre').length > 1],
  ['spa', 'Le spa : baignoire, bougies et canard dans la salle de bain', (I) => a(I, 'bain', 'bain', 'bougies', 'canard')],
  ['matin', 'La salle de bain au complet : toilettes, lavabo, miroir et serviettes', (I) => a(I, 'bain', 'wc', 'lavabo', 'miroir', 'serviettes')],
  ['jungle', 'La jungle : cinq plantes en tout', (I) => I.filter((i) => ['plante', 'cactus', 'suspendue', 'citron', 'jardiniere', 'vase', 'monstera', 'roses', 'tulipes', 'orchidee', 'succul', 'bonsai', 'terrarium', 'palmierp', 'olivier', 'bambou', 'herbes'].includes(i.k)).length >= 5],
  ['etoiles', 'Nuit sous les étoiles : hamac ou transat, et télescope sur le balcon', (I) => a(I, 'balcon', ['hamac', 'transat'], 'telescope')],
  ['nous', 'Nos souvenirs : une de vos photos dans un cadre', (I) => I.some((i) => i.ph)],
  ['jardin', 'Le jardin : un arbre, des fleurs et de quoi s’asseoir dehors', (I) => a(I, 'jardin', ['arbre', 'cerisier', 'pommier', 'palmier', 'sapinv', 'sapinn', 'olivier'], ['massif', 'tulipesj', 'tournesols', 'rosier', 'lavande', 'jardiniere', 'buisson', 'brouette', 'arche'], ['bancj', 'piquenique', 'balancoire', 'pergola', 'balancelle', 'transatb', 'transat', 'rotin', 'chaisej', 'nappe', 'hamac'])],
  ['plage', 'Vacances à la mer : parasol, serviette de plage et glacière, au même endroit', (I) => Object.keys(PIECES).some((r) => a(I, r, ['parasolp', 'parasol'], 'serviettep', 'glaciere'))],
  ['chalet', 'Au coin du feu : un poêle ou une cheminée, un tapis tout doux et du chocolat chaud', (I) => Object.keys(PIECES).some((r) => a(I, r, ['poele', 'cheminee'], 'peau', 'chocolat'))],
  ['jeux', 'La salle de jeux : deux grands jeux dans la même pièce', (I) => Object.keys(PIECES).some((r) => ['billard', 'babyfoot', 'arcade', 'flipper', 'panierb', 'trampoline'].filter((k) => a(I, r, k)).length > 1)],
  ['pose', 'Le sens du détail : dix petits objets posés sur des meubles', (I) => I.filter((i) => i.p).length >= 10],
  ['compagnon', 'Une place pour votre compagnon : son panier', (I) => I.some((i) => ['panier', 'niche'].includes(i.k))],
];
/** la pièce où se trouve chaque objet */
export const inventaire = (M, items) => [...items.values()].filter((i) => M[i.k]).map((i) => { const p = M[i.k].l === 'm' ? null : pose3(M, items, i); return { k: i.k, ph: i.ph, p: i.p, r: i.r || (p && piece(p[0], p[2])) }; });
