import test from 'node:test'; import assert from 'node:assert/strict'; import './navigateur.mjs';
const { THEMES, TOUTES } = await import('../public/js/data/trivia.js');
test('questions du quiz bien formées et sans doublon', () => {
  const vues = new Set(); assert.ok(TOUTES.length >= 240, TOUTES.length); assert.ok(Object.keys(THEMES).length >= 10);
  for (const [k, { n, l }] of Object.entries(THEMES)) { assert.ok(l.length >= 20, k + l.length); for (const x of l) { assert.ok(x.q.endsWith(' ?') && x.q.length < 100, x.q); assert.equal(x.r.length, 4); assert.equal(new Set(x.r).size, 4, x.q); for (const r of x.r) assert.ok(r && r.length <= 40, x.q + r); assert.ok(x.i.length < 110, x.q); assert.ok(!vues.has(x.q), x.q); vues.add(x.q); assert.ok(!/['"]/.test(x.q + x.r.join('') + x.i), 'apostrophe ' + x.q); } }
});
test('tirage : questions neuves d’abord, thèmes variés, rien de faux accepté', async () => {
  const { tirer, propre, ordre, valeur, MANCHES } = await import('../public/js/games/trivia.js'), { rng } = await import('../public/js/games/outils.js'); let vues = [];
  for (let g = 0; g < Math.floor(TOUTES.length / MANCHES); g++) { const L = tirer('tout', rng(g), vues), C = L.map((x) => x.join(':')); assert.equal(L.length, 10); assert.equal(new Set(C).size, 10); assert.ok(C.every((x) => !vues.includes(x)), 'jamais deux fois la même avant la fin, partie ' + g); if (g < 8) assert.ok(new Set(L.map((x) => x[0])).size >= 6); vues = [...C, ...vues]; }
  assert.ok(tirer('geo', rng(1)).every(([k]) => k === 'geo')); assert.deepEqual(propre([['geo', 1], ['geo', 999], ['constructor', 0], 'x', null]), [['geo', 1]]); assert.deepEqual(propre('x'), []);
  for (let i = 0; i < 50; i++) assert.deepEqual([...ordre(i, 3)].sort(), [0, 1, 2, 3]); assert.equal(valeur(0, 1, false), 200); assert.equal(valeur(99, 1, true), 200); assert.equal(valeur(0, 9, true), 600);
});
