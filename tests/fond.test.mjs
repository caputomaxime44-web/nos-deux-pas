import test from 'node:test'; import assert from 'node:assert/strict'; import './navigateur.mjs';
globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
const { COULEURS, palette, contraste, propre } = await import('../public/js/fond.js');
test('chaque couleur reste lisible, en clair comme en sombre, même choisie au hasard', () => {
  const L = Object.values(COULEURS).map(([, a, b]) => [a, b]); for (let i = 0; i < 300; i++) { const c = '#' + ((i * 7919 * 2147) % 16777216).toString(16).padStart(6, '0'); L.push([c, c]); } L.push(['#000000', '#000000'], ['#ffffff', '#ffffff'], ['#ffff00', '#ffff00']);
  for (const [i, [a, b]] of L.entries()) for (const nuit of [false, true]) { const p = palette(a, b, nuit), t = `${a} ${b} ${nuit}`; for (const v of Object.values(p)) assert.match(v, /^#[0-9a-f]{6}$/, t); assert.ok(contraste('#ffffff', p['--rose']) >= 4.5, 'bouton ' + t); assert.ok(contraste(p['--rosetxt'], p['--card']) >= 4.4, 'lien ' + t); assert.ok(contraste(p['--ink'], p['--card']) >= 7, 'texte ' + t); assert.ok(contraste(p['--dim'], p['--card']) >= 4.5, 'texte doux ' + t); if (nuit || i < 12) assert.ok(contraste(p['--ink'], p['--bg']) >= 7, 'fond ' + t); }
});
test('un fond reçu de l’autre est nettoyé', () => { assert.deepEqual(propre({ c: 'url(x)', m: 'zz', p: '../x', v: 999, n: 1, t: 'a' }), { c: 'ciel', m: '', p: '', v: 90, n: '', t: 0 }); assert.equal(propre({ c: '#12ab9f' }).c, '#12ab9f'); assert.equal(propre(null).c, 'ciel'); });
