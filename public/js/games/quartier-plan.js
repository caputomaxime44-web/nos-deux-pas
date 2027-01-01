// Le plan des trois bourgs : quatre rues, une avenue, et tous les lieux de la vie. Aucun affichage ici.
// Chaque façade regarde vers z+ ; la fonction courbe() donne à chaque bourg sa forme : droite en ville, en baie à la plage, en lacets à la montagne.
export const LIEUXQ = {                                        // largeur, profondeur
  maison: [7, 5.6], voisin0: [5.4, 5], voisin1: [5.4, 5], voisin2: [5.4, 5], epicerie: [7.4, 5.4], pharma: [5.8, 5], cafe: [6, 4.8], nuit: [5.2, 4.8], banque: [6.6, 5.4], mairie: [7.4, 5.6], sport: [7.4, 5.4], mall: [13.5, 6.4], cine: [8.6, 6], univ: [9, 6], ecole: [8, 5.4], parc: [8.4, 6], gare: [11.4, 5.6], aero: [13, 6.4], plantes: [8.2, 5.4], meubles: [9.2, 6], auto: [9, 5.6], essence: [7.2, 5],
};
/** les rangées, du fond vers l'avant : à gauche de l'avenue, puis à droite */
const RANGS = {
  ville: [[['aero', 'gare'], ['univ', 'ecole', 'parc']], [['banque', 'mairie', 'sport'], ['mall', 'cine']], [['voisin0', 'maison', 'voisin1'], ['epicerie', 'pharma', 'cafe', 'nuit']], [['voisin2', 'plantes', 'meubles'], ['auto', 'essence']]],
  mer: [[['gare', 'mairie', 'banque'], ['aero', 'meubles']], [['ecole', 'univ', 'pharma'], ['mall', 'auto']], [['epicerie', 'plantes', 'sport'], ['essence', 'cine', 'nuit']], [['voisin0', 'maison', 'voisin1'], ['cafe', 'parc', 'voisin2']]],
  mont: [[['parc', 'univ', 'ecole'], ['gare', 'aero']], [['sport', 'cine', 'meubles'], ['mairie', 'banque', 'plantes']], [['mall', 'pharma'], ['voisin0', 'maison', 'voisin1']], [['auto', 'essence', 'nuit'], ['voisin2', 'cafe', 'epicerie']]],
};
export const FACADE = [-20, -4, 12, 28], AVENUE = 2.6, LARGEUR = 30.5, RUE = [2.2, 6.6], BORDQ = [-38, -34, 38, 42];
const PENTE = { ville: () => 0, mer: (x) => .0055 * x * x, mont: (x) => 1.9 * Math.sin(x * .1) }, DER = { ville: () => 0, mer: (x) => .011 * x, mont: (x) => .19 * Math.cos(x * .1) };
/** place un point du plan droit dans le bourg v */
export const courbe = (v, x, z) => [x, z + PENTE[v](x)];
export const angleQ = (v, x) => -Math.atan(DER[v](x));
const versM = (p, lx, lz) => { const c = Math.cos(p.a), s = Math.sin(p.a); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };

/** tous les lieux du bourg : { id, x, z, a, w, d, porte } (x, z au milieu du bâtiment) */
export function lieuxDe(v) {
  const L = []; RANGS[v].forEach((R, n) => R.forEach((G, cote) => {
    const t = G.reduce((a, k) => a + LIEUXQ[k][0], 0), dispo = LARGEUR - AVENUE, e = (dispo - t) / (G.length + 1); let x = cote ? AVENUE + e : -LARGEUR + e;
    for (const id of G) { const [w, d] = LIEUXQ[id], cx = x + w / 2, [X, Zf] = courbe(v, cx, FACADE[n]), a = angleQ(v, cx), p = { id, rang: n, w, d, a, x: X - Math.sin(a) * d / 2, z: Zf - Math.cos(a) * d / 2 }; p.porte = versM(p, 0, d / 2 + .9); L.push(p); x += w + e; }
  })); return L;
}
export const versLieu = versM;
/** les arbres : derrière chaque rangée et le long des trottoirs, jamais devant une porte */
export function arbresDe(v, L = lieuxDe(v)) {
  const T = [], libre = (x, z, r) => L.every((p) => { const c = Math.cos(p.a), s = Math.sin(p.a), dx = x - p.x, dz = z - p.z, u = dx * c - dz * s, w = dx * s + dz * c; return Math.abs(u) > p.w / 2 + r || Math.abs(w) > p.d / 2 + r; }) && L.every((p) => Math.hypot(x - p.porte[0], z - p.porte[1]) > 2);
  let g = 7; const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (const f of FACADE) { for (let x = -30; x <= 30; x += 3.4) { if (Math.abs(x) < 4) continue; const [X, Z] = courbe(v, x + r() * 1.2, f + 8.6 + r() * .5); if (Z < 38 && libre(X, Z, .8)) T.push([X, Z, .75 + r() * .35, r() * 6]); } }
  for (let i = 0; i < 60; i++) { const a = r() * 6.283, k = .9 + r() * .1, X = Math.sin(a) * 37 * k, Z = 4 + Math.cos(a) * 38 * k; if (Math.abs(X) > 32.5 || Z < -28.5 || Z > 38) { if (libre(X, Z, 1.4) && !(v === 'mer' && Z > 34)) T.push([X, Z, .9 + r() * .7, r() * 6]); } }
  return T;
}

// ── marcher et rouler ──
const Q = .5, NX = (BORDQ[2] - BORDQ[0]) / Q, NZ = (BORDQ[3] - BORDQ[1]) / Q;
const ctr = (n) => [BORDQ[0] + (n % NX + .5) * Q, BORDQ[1] + (Math.floor(n / NX) + .5) * Q], cel = (x, z) => Math.max(0, Math.min(NX - 1, Math.floor((x - BORDQ[0]) / Q))) + Math.max(0, Math.min(NZ - 1, Math.floor((z - BORDQ[1]) / Q))) * NX;
/** les cases fermées ; m : marge autour des bâtiments (plus large en voiture) */
export function grilleQ(v, m = .4, L = lieuxDe(v), T = arbresDe(v, L)) {
  const g = new Uint8Array(NX * NZ);
  for (let n = 0; n < g.length; n++) { const [x, z] = ctr(n); if ((x / 36.5) ** 2 + ((z - 4) / 37) ** 2 > 1 && !(Math.abs(x) < 32.5 && z > -28 && z < 38)) g[n] = 1; if (v === 'mer' && z > 37.6) g[n] = 1; }
  for (const p of L) { if (p.id === 'parc') continue; const c = Math.cos(p.a), s = Math.sin(p.a), R = Math.hypot(p.w, p.d) / 2 + 1; for (let x = p.x - R; x <= p.x + R; x += Q) for (let z = p.z - R; z <= p.z + R; z += Q) { const n = cel(x, z), [a, b] = ctr(n), dx = a - p.x, dz = b - p.z; if (Math.abs(dx * c - dz * s) < p.w / 2 + m && Math.abs(dx * s + dz * c) < p.d / 2 + Math.min(m, .6)) g[n] = 1; } }
  for (const [x, z, k] of T) { const r = .35 * k + Math.min(m, .5); for (let a = x - r; a <= x + r; a += Q / 2) for (let b = z - r; b <= z + r; b += Q / 2) if (Math.hypot(a - x, b - z) <= r) g[cel(a, b)] = 1; }
  return g;
}
export const praticableQ = (g, x, z) => x > BORDQ[0] && x < BORDQ[2] && z > BORDQ[1] && z < BORDQ[3] && !g[cel(x, z)];
export function libreQ(g, x, z) { if (praticableQ(g, x, z)) return [x, z]; let b = -1, bd = 1e9; for (let n = 0; n < g.length; n++) if (!g[n]) { const [a, c] = ctr(n), d = (a - x) ** 2 + (c - z) ** 2; if (d < bd) { bd = d; b = n; } } return b < 0 ? [x, z] : ctr(b); }
const vueQ = (g, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(Math.hypot(dx, dz) / .2); for (let i = 0; i <= n; i++) if (g[cel(a[0] + dx * i / n, a[1] + dz * i / n)]) return false; return true; };
/** le chemin le plus court, puis tendu comme un fil */
export function cheminQ(g, x, z, gx, gz) {
  const s = cel(...libreQ(g, x, z)), [fx, fz] = libreQ(g, gx, gz), t = cel(fx, fz), G = new Float32Array(g.length).fill(1e9), D = new Int32Array(g.length).fill(-1), F = [], V = []; G[s] = 0;
  const h = (n) => Math.hypot(n % NX - t % NX, Math.floor(n / NX) - Math.floor(t / NX)) * Q, push = (n, f) => { let i = F.length; F.push(f); V.push(n); while (i) { const p = (i - 1) >> 1; if (F[p] <= F[i]) break; [F[p], F[i]] = [F[i], F[p]]; [V[p], V[i]] = [V[i], V[p]]; i = p; } }, pop = () => { const n = V[0], f = F.pop(), v = V.pop(); if (F.length) { F[0] = f; V[0] = v; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= F.length) break; if (c + 1 < F.length && F[c + 1] < F[c]) c++; if (F[c] >= F[i]) break; [F[c], F[i]] = [F[i], F[c]]; [V[c], V[i]] = [V[i], V[c]]; i = c; } } return n; };
  push(s, h(s)); const fait = new Uint8Array(g.length);
  while (F.length) { const n = pop(); if (n === t) break; if (fait[n]) continue; fait[n] = 1; const cx = n % NX, cz = Math.floor(n / NX); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if (!i && !j) continue; const a = cx + i, b = cz + j; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const m = a + b * NX; if (g[m] || i && j && (g[a + cz * NX] || g[cx + b * NX])) continue; const e = G[n] + (i && j ? 1.414 : 1) * Q; if (e < G[m] - 1e-4) { G[m] = e; D[m] = n; push(m, e + h(m)); } } }
  if (D[t] < 0 && t !== s) return [[x, z]]; const L = []; for (let n = t; n >= 0; n = D[n]) L.unshift(ctr(n)); L[L.length - 1] = [fx, fz]; L[0] = praticableQ(g, x, z) ? [x, z] : L[0];
  const R = [L[0]]; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 90); while (j > i + 1 && !vueQ(g, L[i], L[j])) j--; R.push(L[j]); i = j; } return R;
}
