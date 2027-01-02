// La vie en ville : les plans, les chemins, l'argent, les métiers, les enfants.
import './navigateur.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const Q = await import('../public/js/games/quartier-plan.js'), V = await import('../public/js/games/vie.js'), { MEUBLES: M } = await import('../public/js/games/meubles.js'), { Store } = await import('../public/js/store/base.js');
const T = await import('../public/js/tenues.js');
const BOURGS = ['ville', 'mer', 'mont'];
const couple = () => { const s = new Store(), t = { v: 1.8e12 }; s.me = 'a'; s.now = () => t.v; const look = (w) => ({ skin: w === 'a' ? '#111111' : '#222222' }), de = (w) => ({ get store() { s.me = w; return s; }, look }); const a = new V.Vie(de('a')), b = new V.Vie(de('b')); return { s, t, a: new Proxy(a, moi('a', s)), b: new Proxy(b, moi('b', s)) }; };
const moi = (w, s) => ({ get(o, k) { s.me = w; const v = Reflect.get(o, k, o); return typeof v === 'function' ? (...x) => { s.me = w; return v.apply(o, x); } : v; } });

test('chaque bourg a tous les lieux, sans chevauchement, et toutes les portes se rejoignent à pied et en voiture', () => {
  for (const v of BOURGS) { const L = Q.lieuxDe(v); assert.deepEqual(L.map((p) => p.id).sort(), Object.keys(Q.LIEUXQ).sort(), v);
    for (const p of L) for (const q of L) if (p !== q && p.rang === q.rang) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > (p.w + q.w) / 2, v + p.id + q.id);
    for (const m of [.4, .9]) { const g = Q.grilleQ(v, m), d = L.find((p) => p.id === 'maison').porte; for (const p of L) { const [x, z] = Q.libreQ(g, ...p.porte); assert.ok(Math.hypot(x - p.porte[0], z - p.porte[1]) < 1.5, v + p.id + m); const c = Q.cheminQ(g, ...d, ...p.porte), e = c.at(-1); assert.ok(Math.hypot(e[0] - p.porte[0], e[1] - p.porte[1]) < 1.5, `${v} ${p.id} ${m}`); for (const [a, b] of c) assert.ok(Q.praticableQ(g, a, b), v + p.id); } } }
});
test('deux achats au même instant ne s’effacent pas, et on ne dépense jamais plus qu’on a', () => {
  const { a, b, s } = couple(); assert.equal(a.argent, 0); a.commencer(); assert.equal(a.argent, V.DEPART); b.commencer({ lit: 9 }); assert.ok(!a.commun.don.lit);
  assert.ok(a.acheter('pizza')); assert.ok(b.acheter('pizza', 2)); assert.equal(a.nombre('sac', 'pizza'), 3); assert.equal(b.argent, V.DEPART - 36); assert.ok(b.manger('pizza')); assert.ok(a.manger('pizza')); assert.ok(a.manger('pizza')); assert.ok(!b.manger('pizza')); assert.equal(a.nombre('sac', 'pizza'), 0);
  assert.ok(!a.acheterAuto('cabrio', '#fff')); assert.ok(!a.payer(-5)); assert.ok(!a.payer(NaN)); while (a.acheter('sirop')); assert.ok(a.argent >= 0 && a.argent < 12); assert.ok(s.get('bourse', 'a') && s.get('bourse', 'b'));
});
test('travailler rapporte, fatigue, et l’ancienneté paie mieux', () => {
  const { a, t } = couple(); a.commencer(); assert.equal(a.travailler(1), 0); for (const m in V.METIERS) { const [n, e, lieu, jeu, base, txt] = V.METIERS[m]; assert.ok(n && e && Q.LIEUXQ[lieu] && ['monnaie', 'servir', 'calcul', 'rythme', 'trier'].includes(jeu) && base > 40 && txt, m); }
  a.noter({ job: 'cafe' }); const g = a.travailler(1); assert.ok(g > 60 && g < 90, g); assert.equal(a.argent, V.DEPART + g); assert.equal(a.energie, 100 - V.FATIGUE); assert.ok(V.paie('cafe', 0, 0) < V.paie('cafe', 1, 0) && V.paie('cafe', 1, 0) < V.paie('cafe', 1, 30)); t.v += 3600e3; assert.equal(a.energie, 97); assert.equal(V.niveauDe(0), 1); assert.equal(V.niveauDe(100), V.PALIERS.length);
});
test('la banque garde l’argent et donne des intérêts', () => {
  const { a, b, t } = couple(); a.commencer(); assert.ok(a.placer(300)); assert.equal(b.argent, 100); assert.ok(!b.placer(200)); t.v += 2 * 86400e3; assert.equal(a.epargne.v, 318); assert.ok(b.placer(-318)); assert.equal(a.argent, 418); assert.ok(!a.placer(-1)); assert.equal(a.prime(), V.PRIME); assert.equal(a.prime(), 0); assert.equal(b.prime(), V.PRIME);
});
test('un enfant grandit de la maternelle à l’université, puis reçoit son diplôme', () => {
  const { a, t } = couple(); a.commencer(); a.gagner(2000); const id = a.accueillir(' Lou '); assert.equal(a.enfants[0].n, 'Lou'); assert.ok(['#111111', '#222222'].includes(a.enfants[0].look.skin)); assert.ok(a.accueillir('Max')); assert.equal(a.accueillir('Zoé'), null);
  const vus = new Set(); let n = 0; while (V.etape(a.s.get('enfants', id)) < 5 && n++ < 200) { const e = a.s.get('enfants', id), L = V.ETAPES[V.etape(e)][3]; vus.add(L); assert.equal(a.classe(id, L === 'ecole' ? 'univ' : 'ecole').non, 'lieu'); const r = a.classe(id, L); if (r.non === 'rhume') { a.acheter('sirop'); assert.ok(a.offrirEnfant(id, 'sirop')); continue; } assert.ok(!r.non, r.non); if (!r.monte && !r.rhume) assert.equal(a.classe(id, L).non, 'repos'); t.v += V.REPOS; }
  assert.deepEqual([...vus], ['ecole', 'univ']); assert.ok(n > 15 && n < 40, n); assert.equal(a.classe(id, 'univ').non, 'lieu');
});
test('meubles : on paie, on range sans perdre, on repose gratuitement', () => {
  const { a, b, s } = couple(); a.commencer({ canape: 1 }); s.put('appart', 'o1', { k: 'canape', x: 0, z: 0 }); assert.equal(a.reserve(M, 'canape'), 0); s.del('appart', 'o1'); assert.equal(b.reserve(M, 'canape'), 1); assert.ok(b.acheterMeuble(M, 'plante')); assert.equal(a.reserve(M, 'plante'), 1); assert.equal(a.argent, V.DEPART - V.prix('plante', M.plante));
  for (const k in M) { const p = V.prix(k, M[k]); assert.ok(Number.isInteger(p) && p >= 8 && p <= 900, k + p); } for (const k of V.KIT) assert.ok(M[k], k);
});
test('cadeaux, voisins, voitures et rayons', () => {
  const { a, b, t } = couple(); a.commencer(); a.gagner(3000); a.acheter('rose'); assert.ok(a.offrir('rose', 'pour toi')); assert.ok(!a.offrir('rose')); assert.equal(a.aOuvrir.length, 0); assert.equal(b.aOuvrir.length, 1); assert.ok(b.ouvrir(b.aOuvrir[0].id)); assert.equal(b.aOuvrir.length, 0);
  for (const v of BOURGS) { assert.equal(V.VOISINS[v].length, 3); assert.ok(V.CARTE[v].length > 3); for (const k of V.CONCESSION[v]) assert.ok(V.AUTOS[k], k); for (const l of ['epicerie', 'nuit', 'pharma', 'plantes']) for (const k of V.rayon(l, v)) assert.ok(V.PRODUITS[k], l + k); } for (const [, , , , L] of V.BOUTIQUES) for (const k of L) assert.ok(V.PRODUITS[k], k); assert.ok(V.BOUTIQUES.length >= 8);
  const d = a.demande('mer', 1); assert.ok(d); assert.equal(a.rendre('mer', 1), null); a.acheter(d.k); const av = a.argent; assert.equal(a.rendre('mer', 1).g, d.g); assert.equal(a.argent, av + d.g); assert.equal(b.demande('mer', 1), null); assert.equal(b.amitie('mer', 1), 1); t.v += 86400e3; assert.ok(b.demande('mer', 1));
  assert.ok(a.acheterAuto('mini', '#ff0000')); assert.equal(b.autos.length, 1); assert.equal(b.essence, 15); assert.ok(b.rouler('mini', 200)); assert.equal(a.essence, 10); while (a.rouler('mini', 100)); assert.equal(b.essence, 0); assert.equal(a.plein(100), V.RESERVOIR); assert.equal(a.essence, V.RESERVOIR); assert.ok(a.rouler('velo', 999));
});

test('garde-robe : on porte ce qu’on a, à deux sans se voler ses habits', () => {
  const { a, b, s } = couple(); s.put('people', 'a', { name: 'A' }); s.put('people', 'b', { name: 'B' }); a.commencer(); a.gagner(3000);
  for (const k in T.HABITS) { assert.ok(V.PRODUITS[k], k); assert.ok(T.PLACES.includes(T.HABITS[k][0]), k); assert.ok(V.BOUTIQUES.some((x) => x[4].includes(k)), k); }
  assert.equal(a.porter('robe'), false); a.acheter('robe'); assert.ok(a.porter('robe')); assert.equal(a.tenue().haut[0], 'robe'); assert.equal(s.get('people', 'a').name, 'A');
  assert.equal(b.libre('robe'), 0); assert.equal(b.porter('robe'), false); a.acheter('robe'); assert.ok(b.porter('robe')); assert.ok(b.porter('robe', '#3fb8c9')); assert.equal(b.tenue().haut[1], '#3fb8c9');
  a.acheter('pull'); assert.ok(a.porter('pull')); assert.deepEqual(Object.keys(a.tenue()), ['haut']); assert.ok(a.porter('pull')); assert.deepEqual(a.tenue(), {});
  a.acheter('chapeau'); a.porter('chapeau'); assert.ok(a.offrir('chapeau', '')); assert.deepEqual(a.tenue(), {}); assert.equal(b.libre('chapeau'), 0); b.ouvrir(b.aOuvrir[0].id); assert.equal(b.libre('chapeau'), 1); assert.equal(a.libre('chapeau'), 0); assert.ok(b.porter('chapeau')); assert.ok(b.garderobe.includes('chapeau')); assert.ok(!a.garderobe.includes('chapeau')); b.deshabiller(); assert.deepEqual(b.tenue(), {});
  assert.deepEqual(T.propre({ haut: ['jean', '#ffffff'], tete: ['couronne', '#000000'], cou: ['echarpe', 'rouge'], x: 1, yeux: 'non', pieds: ['constructor', ''] }), { tete: ['couronne', T.HABITS.couronne[1]], cou: ['echarpe', T.HABITS.echarpe[1]] }); const l = { top: 1 }; assert.equal(T.habille(l, null), l); assert.equal(T.habille(l, { yeux: ['lunettes'] }).tenue.yeux[0], 'lunettes');
});
