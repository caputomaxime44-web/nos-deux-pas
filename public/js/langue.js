// La langue de l'application : français ou anglais, choisie sur chaque téléphone.
// Le code est écrit en français. En anglais, tout texte qui s'affiche passe par le dictionnaire (en/ui.js) juste avant d'être dessiné.
import { mem } from './store/base.js';
export const LANGUES = { fr: 'Français', en: 'English' };
export const langue = mem.get('langue') === 'en' ? 'en' : 'fr', anglaise = langue === 'en';
export const LOCALE = anglaise ? 'en-GB' : 'fr-FR';

const D = new Map(), M = [], vus = new Map(), ATTR = ['aria-label', 'placeholder', 'title', 'alt'], TROU = '{}', lettres = /\p{L}/u;
let propres = () => [], manque = null; const sortis = new Set(); // ce que t() a déjà traduit ne l'est pas une deuxième fois
/** charge un dictionnaire : une ligne par texte, « français¦anglais », {} pour une partie variable ({1}, {2}… pour changer l'ordre, {s1} pour un pluriel) */
export function apprendre(txt) {
  for (const l of txt.split('\n')) { const i = l.indexOf('¦'); if (i < 1) continue; const a = l.slice(0, i), b = l.slice(i + 1); if (!a.includes(TROU)) { D.set(a, b); continue; } const P = a.split(TROU); M.push({ re: new RegExp('^' + P.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$', 'u'), cle: P.reduce((m, x) => x.length > m.length ? x : m, ''), n: P.join('').length, b }); }
  M.sort((x, y) => y.n - x.n); vus.clear();
}
function chercher(s, d) {
  if (!lettres.test(s) || propres().includes(s) || sortis.has(s)) return s; if (D.has(s)) return D.get(s); if (d > 5) return null;
  let q = /^« (.+) »$/.exec(s), r = q && chercher(q[1], d + 1); if (r != null) return `“${r}”`; const C = s[0].toUpperCase() + s.slice(1); if (C !== s && D.has(C)) { r = D.get(C); return r[0].toLowerCase() + r.slice(1); }
  for (const m of M) { if (!s.includes(m.cle)) continue; const r = m.re.exec(s); if (!r) continue; let k = 0; return m.b.replace(/\{(s?)(\d?)\}/g, (_, p, n) => { const v = r[n ? +n : ++k] ?? ''; return p ? /^\s*1$/.test(v) ? '' : 's' : tr(v, d + 1); }); }
  q = /^([^\p{L}\d«(]+)(.+)$/u.exec(s); r = q && chercher(q[2], d + 1); if (r != null) return q[1] + r;
  const S = s.split(/( : | · |, | – |\. |\n|\((?=\p{L})|\))/u); if (S.length > 1) { let ok = 0; const o = S.map((x, i) => { if (i % 2) return x === ' : ' ? ': ' : x; if (!lettres.test(x)) return x; const q = chercher(x.trim(), d + 1); if (q == null) return x; ok++; return x.replace(x.trim(), () => q); }); if (ok) return o.join(''); }
  return null;
}
function tr(s, d = 0) {
  if (typeof s !== 'string' || !lettres.test(s)) return s; const c = s.replace(/\s+/g, ' ').trim(); let v = vus.get(c); if (v === undefined) { v = chercher(c, d); if (v == null && manque) manque.add((d ? '↳ ' : '') + c); if (vus.size > 4000) vus.clear(); vus.set(c, v); }
  return v == null || v === c ? s : s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0];
}
/** traduit un texte ; en français, il ressort tel quel */
export const t = (s) => { if (!anglaise) return s; const r = tr(s); if (r !== s) { if (sortis.size > 3000) sortis.clear(); sortis.add(r.trim()); } return r; };

// ── la traduction de la page, au fil de l'eau ──
const faits = new WeakMap(), libre = (e) => !!e?.closest?.('[translate=no],script,style');
function noeud(n) {
  if (n.nodeType === 3) { const v = n.nodeValue; if (faits.get(n) === v || !lettres.test(v) || libre(n.parentElement)) return; const r = tr(v); faits.set(n, r); if (r !== v) n.nodeValue = r; return; }
  if (n.nodeType !== 1 && n.nodeType !== 9 && n.nodeType !== 11) return; if (n.nodeType === 1) { if (libre(n)) return; attributs(n); }
  const w = document.createTreeWalker(n, 5, { acceptNode: (e) => e.nodeType === 1 && (e.getAttribute('translate') === 'no' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE') ? 2 : 1 }); while (w.nextNode()) { const e = w.currentNode; if (e.nodeType === 1) attributs(e); else { const v = e.nodeValue; if (!lettres.test(v) || faits.get(e) === v) continue; const r = tr(v); faits.set(e, r); if (r !== v) e.nodeValue = r; } }
}
function attributs(e) { for (const a of ATTR) { const v = e.getAttribute(a); if (!v || !lettres.test(v) || (a === 'alt' || a === 'aria-label') && e.dataset.libre != null) continue; const f = faits.get(e) || {}; if (f[a] === v) continue; const r = tr(v); f[a] = r; faits.set(e, f); if (r !== v) e.setAttribute(a, r); } }
/** à appeler avant d'afficher quoi que ce soit ; noms() rend les prénoms, qu'on ne traduit jamais */
export async function parler(noms) {
  if (!anglaise) return; document.documentElement.lang = 'en'; self.caches?.open('adp-1').then((c) => c.put('./langue', new Response('en'))).catch(() => {}); let der = 0, L = []; propres = () => { const x = Date.now(); if (x - der > 1500) { der = x; L = noms(); } return L; };
  try { const [u, q, e] = await Promise.all([import('./en/ui.js'), import('./data/trivia.js'), import('./data/trivia-en.js')]); apprendre(u.default); q.anglais(e); } catch (x) { console.error(x); return; }
  noeud(document.body); new MutationObserver((R) => { for (const r of R) { if (r.type === 'childList') r.addedNodes.forEach(noeud); else if (r.type === 'characterData') noeud(r.target); else if (!libre(r.target)) attributs(r.target); } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
/** pour les essais : note les textes sans traduction */
export const surveiller = () => manque ||= new Set();
/** le choix de la langue, à poser dans une page */
export const choisir = (l) => { if (!LANGUES[l] || l === langue) return; mem.set('langue', l); self.caches?.open('adp-1').then((c) => c.put('./langue', new Response(l))).catch(() => {}).finally(() => location.reload()); if (!self.caches) location.reload(); };
export const boutons = () => `<div class="langues" role="group" aria-label="${anglaise ? 'Language' : 'Langue'}" translate="no">${Object.entries(LANGUES).map(([k, n]) => `<button type="button" data-langue="${k}" aria-pressed="${k === langue}" lang="${k}">${n}</button>`).join('')}</div>`;
