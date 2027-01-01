// L'appartement : le plan, les règles de placement, les chemins, l'appartement de départ.
import './navigateur.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const P = await import('../public/js/games/plan.js'), { MEUBLES: M, RAYONS, meuble } = await import('../public/js/games/meubles.js');
const vide = new Map(), depart = (v = 'ville') => new Map(Object.entries(P.DEPARTS[v])), LIEUX = Object.keys(P.LIEUX);

test('chaque pièce demandée existe, avec ses meubles', () => {
  for (const r of ['salon', 'cuisine', 'chambre', 'bain', 'balcon', 'jardin']) { assert.ok(P.PIECES[r], r); assert.ok(Object.values(M).filter((d) => d.t === r).length >= 8, r); }
  assert.equal(RAYONS.length, 13); assert.ok(Object.keys(M).length > 385); assert.deepEqual(LIEUX, ['ville', 'mer', 'mont']); assert.ok(Object.values(M).every((d) => RAYONS.some(([k]) => k === d.t)));
});
test('tous les meubles se construisent et tiennent dans leur encombrement', () => {
  for (const k of Object.keys(M)) { const g = meuble(k), d = M[k]; assert.ok(g.children.length, k);
    let w = 0, dd = 0, hh = 0; for (const c of g.children) { const b = c.geometry.boundingBox; assert.ok(Number.isFinite(b.max.x), k); w = Math.max(w, b.max.x, -b.min.x); dd = Math.max(dd, b.max.z, -b.min.z); hh = Math.max(hh, b.max.y); }
    if (k !== 'parasol' && k !== 'guitare' && !d.aer) assert.ok(w <= d.w / 2 + .09 && (d.l === 'm' || dd <= d.d / 2 + .09), `${k} déborde : ${w.toFixed(2)} pour ${d.w / 2}, ${dd.toFixed(2)} pour ${d.d / 2}`);
    if (d.l !== 'm') assert.ok(Math.abs(hh - d.h) < .22, `${k} hauteur ${hh.toFixed(2)} pour ${d.h}`); }
});
test('chaque meuble trouve une place dans chaque pièce vide où il peut entrer', () => {
  for (const k of Object.keys(M)) { const r = P.PIECES[M[k].t] ? M[k].t : M[k].ou || 'salon', i = P.place(M, vide, k, r); assert.ok(i, k); assert.equal(P.verifier(M, vide, '', i), '', k); }
});

test('l’appartement de départ respecte les règles', () => {
  const vus = new Set(); for (const v of LIEUX) { const I = depart(v); assert.ok(I.size > 50, v); for (const [id, i] of I) { assert.equal(P.verifier(M, I, id, i), '', `${v} ${id} ${i.k}`); assert.equal(P.lieuDe(i), v, id); assert.ok(!vus.has(id), id); vus.add(id); } assert.ok([...I.values()].some((i) => i.z > 6.75), `jardin ${v}`); }
  const s = Object.entries(P.JARDIN_VILLE); assert.ok(s.length > 8); for (const [, i] of s) assert.ok(i.z > 6.75 || i.p);
});
test('on peut aller à pied dans toutes les pièces, vides ou meublées', () => {
  for (const I of [vide, ...LIEUX.map(depart)]) { const g = P.grille(M, I); for (const r in P.PIECES) { const b = P.PIECES[r].b, [x, z] = P.libre(g, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2), c = P.chemin(g, -1, 1.2, x, z), e = c.at(-1); assert.ok(Math.hypot(e[0] - x, e[1] - z) < .3, r); for (const p of c) assert.ok(P.piece(...p)); } }
});
test('chaque siège de départ est atteignable', () => {
  for (const v of LIEUX) { const I = depart(v), g = P.grille(M, I); for (const [id, i] of I) for (const u of M[i.k].u || []) { const [x, z] = P.versMonde(P.pose3(M, I, i), u[0], u[2]), e = P.chemin(g, -1, 1.2, x, z).at(-1); assert.ok(Math.hypot(e[0] - x, e[1] - z) < 1.6, `${id} ${i.k} à ${Math.hypot(e[0] - x, e[1] - z).toFixed(2)}`); } }
});
test('les refus : chevauchement, porte, hors du mur, ouverture', () => {
  const I = new Map([['a', { k: 'canape', x: -3, z: 2, o: 0 }]]);
  assert.ok(P.verifier(M, I, 'b', { k: 'basse', x: -3, z: 2, o: 0 })); assert.equal(P.verifier(M, I, 'a', { k: 'canape', x: -3, z: 2, o: 0 }), '');
  assert.ok(P.verifier(M, I, 'b', { k: 'fauteuil', x: -.75, z: .57, o: 0 })); assert.ok(P.verifier(M, I, 'b', { k: 'cadre', r: 'salon', n: 0, u: -.75, y: 1.4 }));
  assert.ok(P.verifier(M, I, 'b', { k: 'cadre', r: 'balcon', n: 2, u: 0, y: 1.4 })); assert.equal(P.verifier(M, I, 'b', { k: 'tapisr', x: -3, z: 2, o: 0 }), '');
});
test('un petit objet suit le meuble qui le porte', () => {
  const I = new Map([['t', { k: 'tablem', x: 2, z: 2, o: 2 }], ['v', { k: 'vase', p: 't', x: .5, z: .1, o: 0 }]]), p = P.pose3(M, I, I.get('v'));
  assert.ok(Math.abs(p[0] - 2.1) < .001 && Math.abs(p[2] - 1.5) < .001 && Math.abs(p[1] - M.tablem.top) < .04); const l = P.versLocal([2, 0, 2, Math.PI / 2], p[0], p[2]); assert.ok(Math.abs(l[0] - .5) < 1e-6 && Math.abs(l[1] - .1) < 1e-6);
});
test('les petits objets se posent sur tous les meubles qui ont un dessus', () => {
  const P1 = Object.keys(M).filter((k) => M[k].l === 'p'), S = Object.keys(M).filter((k) => P.porte(M[k])); assert.ok(P1.length > 60); for (const k of ['frigo', 'lit', 'canape', 'four', 'lavabo', 'biblio', 'plan', 'commode', 'piano', 'etagere']) if (M[k]) assert.ok(S.includes(k), k);
  for (const s of S) { const d = M[s], I = new Map([['m', d.l === 'm' ? { k: s, r: 'salon', n: 0, u: -3, y: d.y, o: 0 } : { k: s, x: -2, z: 2, o: 2 }]]); for (const k of ['grille', 'cafe', 'vase']) { const i = { k, p: 'm', x: 0, z: d.l === 'm' ? d.d / 2 : 0, o: 0 }; assert.equal(P.verifier(M, I, 'v', i), '', `${k} sur ${s}`); I.set('v', i); const p = P.pose3(M, I, i); assert.ok(p.every(Number.isFinite) && p[1] > 0 && p[1] < 3.2, `${k} sur ${s} à ${p[1]}`); I.delete('v'); } }
});
test('les murs et les sols de chaque maison', () => {
  for (const v of LIEUX) for (const r in P.PIECES) { const s = P.STYLES[v][r]; assert.ok(Array.isArray(s.s) && s.s.length === 2, v + r); assert.equal(!!s.m, r !== 'jardin', v + r); }
  assert.notEqual(P.fiche('ville', 'maison'), P.fiche('mer', 'maison')); assert.equal(P.fiche('ville', 'maison'), 'maison'); assert.equal(P.fiche('ville', 'r', 'salon'), 'r-salon'); assert.equal(P.lieuDe({ k: 'lit' }), 'ville');
});
test('les idées se cochent', () => {
  const I = P.inventaire(M, depart()), ok = P.IDEES.filter(([, , f]) => f(I)).map(([k]) => k); assert.deepEqual(ok, ['film', 'chef', 'repas', 'jardin', 'compagnon']);
  assert.equal(P.IDEES.filter(([, , f]) => f([])).length, 0);
});
