import test from 'node:test'; import assert from 'node:assert/strict'; import './navigateur.mjs';
const { SALLES, SIGNES, basculer, coule, tourne } = await import('../public/js/data/evasion.js'), { Partie } = await import('../public/js/games/evasion-regles.js');
/** vérifie qu'une énigme a bien une solution, avec exactement ce que voit le joueur */
function verifier(e, t) {
  if (e.t === 'code') { assert.equal(e.sol.length, e.roues.length, t); e.sol.forEach((s, i) => assert.ok(e.roues[i][s] != null, t + i)); }
  else if (e.t === 'ordre') { assert.equal(new Set(e.sol).size, e.cases.length, t); e.sol.forEach((s) => assert.ok(s >= 0 && s < e.cases.length, t)); }
  else if (e.t === 'melange') { assert.equal(e.sol.length, e.noms.length, t); e.sol.forEach((s) => assert.ok(s >= 1 && s <= e.max, t)); assert.equal(e.coul.length, e.noms.length); }
  else if (e.t === 'simon') { assert.equal(e.sol.length, 5); e.sol.forEach((s) => assert.ok(e.coul[s], t)); }
  else if (e.t === 'fils') assert.deepEqual([...e.sol].sort(), [0, 1, 2, 3], t);
  else if (e.t === 'lumieres') { let ok = false; for (let m = 0; m < 512 && !ok; m++) { const G = e.depart.slice(); for (let i = 0; i < 9; i++) if (m >> i & 1) basculer(G, 3, i); ok = G.every((x) => x); } assert.ok(ok, t); assert.ok(!e.depart.every((x) => x)); }
  else if (e.t === 'laby') { const P = new Set(e.pieges); let [x, y] = e.chemin[0]; assert.deepEqual([x, y], [0, e.n - 1]); for (const [a, b] of e.chemin) { assert.ok(a >= 0 && b >= 0 && a < e.n && b < e.n && !P.has(b * e.n + a), t); assert.ok(Math.abs(a - x) + Math.abs(b - y) <= 1, t); [x, y] = [a, b]; } assert.deepEqual([x, y], [e.n - 1, 0], t); }
  else if (e.t === 'tuyaux') { assert.ok(coule(e.sol, e.n), t + ' solution'); assert.ok(!coule(e.depart, e.n), t + ' déjà résolu'); e.depart.forEach((m, i) => { let k = m, ok = false; for (let j = 0; j < 4; j++) { ok ||= k === e.sol[i]; k = tourne(k); } assert.ok(ok, t); }); }
  else if (e.t === 'balance') { let ok = false; for (let m = 1; m < 64; m++) if (e.poids.reduce((n, p, i) => n + (m >> i & 1 ? p : 0), 0) === e.but) ok = true; assert.ok(ok, t); assert.equal(new Set(e.poids).size, 6, t); }
  else if (e.t === 'anneaux') e.sol.forEach((s) => assert.ok(SIGNES.includes(e.signes[s]), t));
  else if (e.t === 'puzzle') { assert.deepEqual([...e.depart].sort((a, b) => a - b), [...Array(9).keys()], t); assert.ok(e.depart.some((x, i) => x !== i)); }
  else if (e.t === 'suite') for (const m of e.manches) { assert.equal(m.o.length, 4, t); assert.equal(new Set(m.o.map(String)).size, 4, t); assert.ok(m.o[m.b]); assert.ok(m.l.length >= 5); }
  else if (e.t === 'choix') assert.ok(e.cases[e.sol], t); else assert.equal(e.t, 'duo', t);
}
const jouer = (P, melange) => { let n = 0; while (!P.finie && n++ < 60) { let bouge = 0; for (const o of melange(P.objets)) { const x = P.toucher(o.id); if (x.enigme) { bouge += P.poser(P.resoudre(x.enigme)).length; } else if (x.gagne) bouge += P.poser(x.gagne).length; else if (!x.vue) assert.ok(x.dit && !/undefined|null|NaN/.test(x.dit), P.id + o.id + JSON.stringify(x)); } assert.ok(bouge, P.id + ' : bloqué avec ' + [...P.f]); } return n; };
for (const id of Object.keys(SALLES)) test(`salle ${id} : toujours faisable, dans n'importe quel ordre`, () => {
  assert.ok(Object.keys(SALLES).length >= 6);
  for (let g = 0; g < 250; g++) {
    const P = new Partie(id, g * 7919 + 3); for (const [k, e] of Object.entries(P.enigmes)) verifier(e, `${id} ${k} graine ${g}`);
    const s = (L) => L.map((x) => [Math.sin(g * 97 + x.id.length * 31 + x.id.charCodeAt(0) * (g + 1)), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); jouer(P, s); assert.ok(P.finie); assert.equal(P.sac.length, id === 'train' ? 1 : P.sac.includes('torche') ? 1 : 0, `${id} : objets jamais utilisés ${P.sac}`);
    for (const k of P.connus) assert.ok(P.f.has(k), `${id} : ${k} jamais obtenu`); for (const [k, a, b] of P.etapes) { assert.ok(P.connus.has(k), id + k); assert.ok(a && b && !/undefined|NaN/.test(a + b), b); }
  }
});
test('les indices suivent l’ordre du possible', () => { for (const id of Object.keys(SALLES)) { const P = new Partie(id, 5); let n = 0; while (!P.finie && n++ < 40) { const [k] = P.etape, o = P.objets.find((o) => { const x = P.toucher(o.id); return (x.enigme ? P.resoudre(x.enigme) : x.gagne || []).includes(k); }); assert.ok(o, `${id} : étape ${k} impossible à ce moment`); const x = P.toucher(o.id); P.poser(x.enigme ? P.resoudre(x.enigme) : x.gagne); } assert.ok(P.finie); } });
test('chaque vue s’affiche, coupée en deux ou entière, et les moitiés se complètent', () => { for (const id of Object.keys(SALLES)) for (let g = 0; g < 20; g++) { const P = new Partie(id, g); for (const o of P.objets) for (const r of o.r) if (r.vue?.h) { const [t, a, b] = [null, 0, 1].map((m) => r.vue.h(m)); for (const x of [t, a, b]) assert.ok(x.length > 20 && !/undefined|NaN|null/.test(x), id + o.id); if (a.includes('cache')) { assert.ok(!t.includes('cache')); assert.notEqual(a, b); } } } });
test('drapeaux inconnus refusés, étoiles', () => { const P = new Partie('manoir', 1); assert.deepEqual(P.poser(['x', '+inventé', 'e-simon', 'e-simon', 4, null]), ['e-simon']); assert.equal(P.bilan(300).etoiles, 3); assert.equal(P.bilan(800).etoiles, 2); assert.equal(P.bilan(2000).etoiles, 1); assert.ok(P.bilan(9000).total >= 100); });
