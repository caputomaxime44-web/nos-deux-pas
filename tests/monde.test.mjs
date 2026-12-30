import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import './navigateur.mjs';
const { LIEUX, EUROPE } = await import('../public/js/data/lieux-monde.js'), { km, versY, versLat, paysDe } = await import('../public/js/games/carte-monde.js'), { tirer, propre, point, valeur, dist, bonPays, MODES } = await import('../public/js/games/monde.js'), { rng } = await import('../public/js/games/outils.js'), { villes } = await import('../public/js/data/cities.js');
test('chaque lieu a sa photo, son auteur, sa licence, et tombe dans le bon pays', () => {
  assert.ok(LIEUX.length >= 60, LIEUX.length); assert.equal(new Set(LIEUX.map((l) => l.id)).size, LIEUX.length); assert.ok(new Set(LIEUX.map((l) => l.cc)).size >= 25);
  for (const l of LIEUX) { assert.match(l.id, /^[a-z0-9-]{2,40}$/); assert.ok(l.nom && l.par && /^(CC|Licence Ouverte)/.test(l.lic), l.id); assert.match(l.page, /^https:..(api.panoramax.xyz|polyhaven.com)./); assert.ok('vn'.includes(l.k), l.id); const s = fs.statSync(new URL(`../public/pano/${l.id}.webp`, import.meta.url)).size; assert.ok(s > 5e4 && s < 1.6e6, l.id + s); assert.equal(bonPays(l, [l.la, l.lo]), true, l.id); }
  assert.equal(fs.readdirSync(new URL('../public/pano/', import.meta.url)).length, LIEUX.length, 'pas de photo en trop'); assert.ok(EUROPE.has('FR') && !EUROPE.has('US'));
});
test('carte : projection, distances et pays justes', () => {
  for (const la of [-80, -33, 0, 48.85, 80]) assert.ok(Math.abs(versLat(versY(la)) - la) < 1e-9); assert.ok(Math.abs(km([48.8566, 2.3522], [40.7128, -74.006]) - 5837) < 15); assert.ok(km([0, 179.9], [0, -179.9]) < 25); assert.equal(km([5, 5], [5, 5]), 0);
  let faux = 0; for (const v of villes) if (paysDe(v[2], v[3])?.cc !== v[1]) faux++; assert.ok(faux / villes.length < .02, faux); assert.equal(paysDe(0, -30), null); assert.equal(paysDe(-17.8, 178)?.cc, 'FJ');
});
test('tirage : lieux neufs d’abord, pays variés, rien d’inventé accepté', () => {
  for (const m of Object.keys(MODES)) { const N = LIEUX.filter(MODES[m][1]).length; let vus = []; for (let g = 0; g < Math.floor(N / 5); g++) { const L = tirer(m, rng(g + 1), vus); assert.equal(new Set(L).size, Math.min(5, N), m); vus = [...L, ...vus]; } } const L = tirer('tout', rng(4)); assert.equal(new Set(L.map((i) => LIEUX.find((l) => l.id === i).cc)).size, 5);
  assert.deepEqual(propre([L[0], 'x', 3, '__proto__', null]), [L[0]]); assert.deepEqual(propre('a'), []); assert.equal(point({ la: 95, lo: 0 }), null); assert.equal(point({ la: null, lo: null }), null); assert.deepEqual(point({ la: 1, lo: -2 }), [1, -2]); assert.equal(valeur(0), 5000); assert.ok(valeur(20000) < 2); assert.ok(valeur(1400) > 2400 && valeur(1400) < 2600); assert.equal(dist(4.25), '4,3 km'); assert.equal(dist(.2), 'moins d’1 km');
});
