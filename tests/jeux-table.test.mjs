// Les jeux de table : blocs, paires, chanson.
import './navigateur.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const B = await import('../public/js/games/blocs.js'), Q = await import('../public/js/games/paires.js'), C = await import('../public/js/games/chanson.js'), { THEMES } = await import('../public/js/data/chansons.js'), { MEUBLES } = await import('../public/js/games/meubles.js'), { rng } = await import('../public/js/games/outils.js');
const un = B.FORMES.findIndex((f) => f.c.length === 1);

test('blocs : les pièces, la pose et les lignes', () => {
  assert.ok(B.FORMES.length > 30); assert.equal(new Set(B.FORMES.map((f) => JSON.stringify(f.c))).size, B.FORMES.length);
  const g = B.vide(); for (let i = 0; i < 7; i++) g[i] = 1; for (let y = 1; y < 8; y++) g[y * 8 + 7] = 2; g[20] = 3;
  assert.ok(B.peut(g, un, 7, 0)); assert.ok(!B.peut(g, un, 0, 0)); assert.ok(!B.peut(g, un, 8, 0));
  const r = B.jouer({ g, suite: 0, rate: 0 }, un, 7, 0, 4); assert.equal(r.n, 2); assert.equal(r.g.filter(Boolean).length, 1); assert.equal(r.pts, 1 + 30); assert.equal(r.suite, 1); assert.ok(!r.net);
  let e = r; for (let i = 0; i < 3; i++) e = B.jouer(e, un, i, 7, 1); assert.equal(e.suite, 0);
});
test('blocs : même tirage pour les deux, et jamais de blocage immédiat en solo', () => {
  assert.deepEqual(B.tirage(12, 3), B.tirage(12, 3)); assert.notDeepEqual(B.tirage(12, 3), B.tirage(12, 4));
  for (let s = 0; s < 200; s++) assert.ok(B.tirage(s, 0, B.vide()).every((p) => B.place(B.vide(), p.f)));
  assert.ok(!B.place(new Array(64).fill(1), un));
});
test('paires : même table, tours et trouvailles rejoués à l’identique', () => {
  assert.ok(Q.OBJETS.every((k) => MEUBLES[k])); assert.equal(new Set(Q.OBJETS).size, Q.OBJETS.length); const T = Q.table(5, Q.OBJETS.slice(0, 10)); assert.equal(T.length, 20); assert.deepEqual(T, Q.table(5, Q.OBJETS.slice(0, 10)));
  const D = ['x', 'y', 'x', 'y']; let r = Q.derouler(D, [0, 1], 'a'); assert.equal(r.q, 'b'); r = Q.derouler(D, [0, 1, 0, 2], 'a'); assert.equal(r.qui[0], 'b'); assert.equal(r.q, 'b'); r = Q.derouler(D, [0, 1, 0, 2, 1, 3], 'a'); assert.ok(r.qui.every((w) => w === 'b')); assert.equal(Q.derouler(D, [0, -1], 'a').q, 'b'); assert.equal(Q.derouler(D, [0, 0, 9, 'z'], 'a').ouv.length, 1);
});
test('chanson : quatre réponses distinctes dont la bonne', () => {
  for (const k in THEMES) { const l = THEMES[k].l, M = C.manches(l.slice(0, 11).map(([id, a, t]) => ({ id, a, t, p: 'https://x.dzcdn.net/' + id })), l.map(([, a, t]) => [a, t]), rng(4)); assert.ok(M.length >= 7, k); for (const m of M) { assert.equal(m.o.length, 4); assert.equal(new Set(m.o.map((o) => o[1])).size, 4); assert.ok(m.p.endsWith(String(l.find((x) => x[2] === m.o[m.b][1] && x[1] === m.o[m.b][0])[0]))); } }
  assert.equal(C.valeur(0), 200); assert.equal(C.valeur(20), 100); assert.ok(C.valeur(5) > C.valeur(6));
});
test('chanson : le serveur ne cherche que les morceaux de la liste', async () => {
  const { extraits } = await import('../relais.js'), vus = [], id = THEMES['80'].l[0][0], bon = (i) => ({ id: i, title_short: 'T' + i, artist: { name: 'A' }, preview: 'https://cdnt-preview.dzcdn.net/' + i + '.mp3', album: { cover_medium: 'https://ailleurs.example/x.jpg' } });
  const va = async (u) => { vus.push(u); return { ok: true, json: async () => u.includes('chart') ? { data: [bon(1), { ...bon(2), preview: 'https://ailleurs.example/2.mp3' }] } : bon(+u.split('/').pop()) }; };
  assert.deepEqual(await extraits(new URLSearchParams({ i: `${id},999999999,../user` }), va), [{ id, a: 'A', t: 'T' + id, p: `https://cdnt-preview.dzcdn.net/${id}.mp3`, c: '' }]); assert.deepEqual(vus, ['https://api.deezer.com/track/' + id]);
  assert.equal(await extraits(new URLSearchParams({ i: '5' }), va), null); assert.equal((await extraits(new URLSearchParams('top'), va)).length, 1); assert.equal(await extraits(new URLSearchParams('top'), async () => { throw new Error('x'); }), null);
});
