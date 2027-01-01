import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import './navigateur.mjs';
globalThis.localStorage = { getItem: (k) => k === 'adp:langue' ? '"en"' : null, setItem() {}, removeItem() {} };
const L = await import('../public/js/langue.js'), dico = (await import('../public/js/en/ui.js')).default; L.apprendre(dico); const manque = L.surveiller();
const js = new URL('../public/js/', import.meta.url), lire = (f) => fs.readFileSync(new URL(f, js), 'utf8');
/** rend ce qui reste en français parmi ces textes (les noms propres de « bien » sont permis) */
const reste = (T, bien = /^$/) => { manque.clear(); const S = new Set(); for (const x of T) { L.t(x);  } for (const x of manque) if (!bien.test(x.replace('↳ ', ''))) S.add(x); return [...S]; };
const mots = (h) => String(h).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, '\u0002').split('\u0002').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => /\p{L}{2}/u.test(x));
// les mots pareils dans les deux langues, et les prénoms des voisins
const MEMES = /^(piano|barbecue|parasol|cactus|bar|aquarium|jukebox|pizza|trampoline|igloo|sauna|fondue|scooter|skateboard|constellation|monstera|terrarium|gramophone|brunch|poke bowl|baguette|onigiri|sandwich|bento|puzzle|robot|manga|donuts|lucette|karim|inès|teva|marina|hans|noé|dragon|croissant|burger|spaghetti|train|tennis|ski|surf|pirate|vampire|moustache)$/i;

test('le choix est bien l’anglais', () => { assert.equal(L.langue, 'en'); assert.equal(L.LOCALE, 'en-GB'); assert.equal(L.t('Accueil'), 'Home'); });
test('le dictionnaire est bien formé', () => {
  const V = new Map(); for (const l of dico.split('\n').filter(Boolean)) { const P = l.split('¦'); assert.equal(P.length, 2, l); const [a, b] = P; assert.ok(a && b, l); const n = a.split('{}').length - 1, k = b.match(/\{\}/g)?.length || 0; if (!/\{s?\d\}/.test(b)) assert.ok(k <= n, l); for (const m of b.matchAll(/\{s?(\d)\}/g)) assert.ok(+m[1] <= n, l + ' ' + n); if (V.has(a)) assert.equal(V.get(a), b, 'deux traductions : ' + a); V.set(a, b); }
});
test('pluriels, ordre, prénoms, ponctuation', () => {
  assert.equal(L.t('3 chansons trouvées sur 10'), '3 songs found out of 10'); assert.equal(L.t('1 chanson trouvée sur 10'), '1 song found out of 10'); assert.equal(L.t('Invite Sam'), 'Invite Sam');
  assert.equal(L.t('Inviter Sam'), 'Invite Sam'); assert.equal(L.t('« Il me faudrait : œufs »'), '“I’d need: eggs”'); assert.equal(L.t('Cuisiner avec le robot de Sam'), 'Cook with Sam’s robot'); assert.equal(L.t(L.t('Mexique')), 'Mexico');
});
test('les six salles d’évasion se jouent en anglais', async () => {
  const { SALLES } = await import('../public/js/data/evasion.js'), { rng } = await import('../public/js/games/outils.js'), T = new Set(), voir = (v) => { for (const m of mots(v)) T.add(m); };
  for (const S of Object.values(SALLES)) { [S.n, S.genre, S.intro, S.fin].forEach(voir); for (let g = 1; g < 60; g++) { const P = S.objets(rng(g * 977)); for (const o of P.objets) { voir(o.n); for (const r of o.r) { [r.dit, r.ok].flat().filter(Boolean).forEach(voir); if (r.vue) { voir(r.vue.t); if (r.vue.txt) voir(r.vue.txt); if (r.vue.h) for (const moi of [0, 1, null]) voir(r.vue.h(moi)); } } } for (const i of Object.values(P.items)) voir(i.n); for (const e of Object.values(P.enigmes)) { [e.titre, e.txt, e.ok, ...(e.noms || [])].filter(Boolean).forEach(voir); } for (const [, a, b] of P.etapes) { voir(a); voir(b); } } }
  assert.ok(T.size > 400); assert.deepEqual(reste(T, /^([A-F][1-6]|Bruges|Prague)$/), []);
});
test('meubles, lieux, métiers, sac, questions et mots à dessiner', async () => {
  const { CATALOGUE } = await import('../public/js/games/meubles.js').then((m) => ({ CATALOGUE: m.CATALOGUE || m.MEUBLES || m.CAT })), vie = await import('../public/js/games/vie.js'); const T = new Set(); const fouille = (o, d = 0) => { if (typeof o === 'string') { if (/^[A-ZÀ-ÝŒ]/.test(o) && /\p{Ll}{2}/u.test(o)) T.add(o); } else if (o && typeof o === 'object' && d < 5) Object.values(o).forEach((x) => fouille(x, d + 1)); };
  for (const [k, c] of Object.entries(CATALOGUE || {})) if (c.n) T.add(c.n); for (const v of Object.values(vie)) fouille(v); for (const q of Object.values(await import('../public/js/data/questions.js')).flat()) if (typeof q === 'string') q.split('\n').filter(Boolean).forEach((x) => T.add(x)); for (const q of Object.values(await import('../public/js/data/mots.js')).flat(2)) if (typeof q === 'string') T.add(q);
  assert.ok(T.size > 500, String(T.size)); assert.deepEqual(reste(T, MEMES), []);
});
test('aucun texte accentué du code n’est oublié', () => {
  const T = new Set(); for (const f of fs.readdirSync(js, { recursive: true }).filter((f) => f.endsWith('.js') && !/^(en|three)[/\\]|vendor|data[/\\](cities|monde|land|chansons|trivia|motdujour|lieux|evasion)|langue|atelier/.test(f))) for (const m of lire(f).replace(/^\s*(\/\/|\/?\*).*$/gm, '').matchAll(/'([^'\\\n]*[À-ÿ’œ][^'\\\n]*)'/g)) if (!/[<>{}]|\$|=>|\/\//.test(m[1])) for (const x of m[1].split('\n')) if (/\p{L}{3}/u.test(x)) T.add(x.trim());
  assert.ok(T.size > 500, String(T.size)); assert.deepEqual(reste(T, /^(À deux pas|Guess today’s.*|.*(replace|x ===|refermer).*)$/), []);
});
