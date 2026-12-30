// Le fond de l'application : une couleur, un petit motif ou une photo, pour soi ou pour les deux.
import { h, $, $$, ic, esc, sheet, toast } from './ui/dom.js';
import { sfx } from './ui/sfx.js';
import { mem } from './store/base.js';
import { shrink } from './views/messages.js';

/** nom, teinte du fond, couleur des boutons */
export const COULEURS = { ciel: ['Ciel', '#d6effc', '#e5345a'], rose: ['Barbe à papa', '#ffdbe6', '#d9306a'], lavande: ['Lavande', '#e5dcff', '#7a4fd6'], menthe: ['Menthe', '#cdf3e1', '#0f7f63'], peche: ['Pêche', '#ffe1cd', '#cf4a1f'], citron: ['Citron', '#fff0b8', '#a86400'], corail: ['Corail', '#ffd6cf', '#cc3340'], ocean: ['Océan', '#c5e4f7', '#1566b3'], foret: ['Forêt', '#d8ecc8', '#3d7a2c'], sable: ['Sable', '#f3e6d2', '#95572b'], cerise: ['Cerise', '#ffd3dc', '#a8173f'], nuage: ['Nuage', '#e6e9f2', '#4b5a8c'] };
export const MOTIFS = { '': 'Uni', coeurs: 'Cœurs', etoiles: 'Étoiles', pois: 'Pois', nuages: 'Nuages', pattes: 'Pattes' };
const DESSIN = {
  coeurs: '<path d="M20 28s-9-5.500-9-11.500a4.800 4.800 0 0 1 9-2.300 4.800 4.800 0 0 1 9 2.300C29 22.500 20 28 20 28z"/><path transform="translate(38 36) rotate(14 20 20) scale(.75)" d="M20 28s-9-5.500-9-11.500a4.800 4.800 0 0 1 9-2.300 4.800 4.800 0 0 1 9 2.300C29 22.500 20 28 20 28z"/>',
  etoiles: '<path d="m20 9 3.200 6.700 7.300.9-5.400 5 1.400 7.200L20 25.300l-6.500 3.500 1.400-7.200-5.400-5 7.300-.9z"/><circle cx="60" cy="24" r="2.400"/><path transform="translate(38 38) scale(.8)" d="m20 9 3.200 6.700 7.300.9-5.400 5 1.400 7.200L20 25.300l-6.500 3.500 1.400-7.200-5.400-5 7.300-.9z"/><circle cx="18" cy="60" r="2.400"/>',
  pois: '<circle cx="20" cy="20" r="6"/><circle cx="60" cy="60" r="6"/><circle cx="60" cy="20" r="3"/><circle cx="20" cy="60" r="3"/>',
  nuages: '<path d="M11 28h20a5.500 5.500 0 0 0 .5-11 8 8 0 0 0-15-1.500A6.300 6.300 0 0 0 11 28z"/><path transform="translate(38 38) scale(.8)" d="M11 28h20a5.500 5.500 0 0 0 .5-11 8 8 0 0 0-15-1.500A6.300 6.300 0 0 0 11 28z"/>',
  pattes: '<g id="p"><ellipse cx="20" cy="24" rx="6" ry="5"/><circle cx="12" cy="17" r="2.600"/><circle cx="17" cy="12.500" r="2.600"/><circle cx="23" cy="12.500" r="2.600"/><circle cx="28" cy="17" r="2.600"/></g><g transform="translate(38 40) rotate(20 20 20) scale(.8)"><ellipse cx="20" cy="24" rx="6" ry="5"/><circle cx="12" cy="17" r="2.600"/><circle cx="17" cy="12.500" r="2.600"/><circle cx="23" cy="12.500" r="2.600"/><circle cx="28" cy="17" r="2.600"/></g>',
};
const HEX = /^#[0-9a-f]{6}$/i;
const lire = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
const ecrire = (r) => '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
function tsl(x) { const [r, g, b] = lire(x).map((v) => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const t = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [t / 6, d / (1 - Math.abs(2 * l - 1)), l]; }
function deTsl(t, s, l) { const f = (n) => { const k = (n + t * 12) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return ecrire([f(0), f(8), f(4)]); }
const clarte = (x) => { const [r, g, b] = lire(x).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contraste = (a, b) => { const x = clarte(a), y = clarte(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/** fonce ou éclaircit une couleur jusqu'à ce qu'elle se lise bien sur l'autre */
function lisible(c, sur, min) { let [t, s, l] = tsl(c); const sens = clarte(sur) > .4 ? -.02 : .02; let r = c; for (let i = 0; i < 50 && contraste(r, sur) < min; i++) { l = Math.max(.04, Math.min(.96, l + sens)); r = deTsl(t, s, l); } return r; }
/** toutes les couleurs de l'interface à partir d'une teinte */
export function palette(fond, bouton, sombre) {
  const [t, s, l] = tsl(fond), v = Math.min(1, s); if (l < .87) fond = deTsl(t, s, .88);   // toujours un fond pâle : le reste est écrit dessus
  const ac = lisible(bouton, '#ffffff', 4.6), [at, as, al] = tsl(ac), p = {};
  if (sombre) { const g = v < .15 ? .14 : .42; Object.assign(p, { '--bg': deTsl(t, g, .13), '--card': deTsl(t, g * .9, .215), '--soft': deTsl(t, g * .85, .285), '--line': deTsl(t, g * .8, .37), '--ink': '#f6f2ff', '--dim': deTsl(t, Math.min(.45, g), .81), '--roselight': deTsl(at, Math.min(as, .5), .27) }); }
  else { const g = Math.max(.12, v); Object.assign(p, { '--bg': fond, '--card': '#ffffff', '--soft': deTsl(t, g * .8, .955), '--line': deTsl(t, g * .55, .865), '--ink': '#2b2350', '--dim': '#5b5680', '--roselight': deTsl(at, Math.min(as, .9), .935) }); }
  p['--rose'] = ac; p['--rose2'] = deTsl(at, as, al * .74); p['--rosetxt'] = lisible(sombre ? deTsl(at, Math.min(1, as * 1.1), .76) : ac, p['--card'], 4.7); if (contraste(p['--rosetxt'], p['--bg']) < 4.5) p['--rosetxt'] = lisible(p['--rosetxt'], p['--bg'], 4.6); return p;
}
export const propre = (f) => { f = f && typeof f === 'object' ? f : {}; const c = COULEURS[f.c] || HEX.test(f.c || '') ? f.c : 'ciel'; return { c, m: MOTIFS[f.m] ? f.m : '', p: typeof f.p === 'string' && /^[\w-]{6,80}$/.test(f.p) ? f.p : '', v: Math.max(0, Math.min(90, Number.isFinite(f.v) ? f.v : 35)), n: ['clair', 'sombre'].includes(f.n) ? f.n : '', t: Number.isFinite(f.t) ? f.t : 0 }; };
const nuit = matchMedia('(prefers-color-scheme:dark)');
let vu = '', image = '', cle = '';
function toile() { let e = $('#fond'); if (!e) document.body.prepend(e = h('<div id="fond" aria-hidden="true"><i></i><b></b></div>')); return e; }
/** applique un fond ; url : adresse de la photo, déjà prête */
export function appliquer(f, url = '') {
  const R = document.documentElement, sombre = f.n ? f.n === 'sombre' : nuit.matches, e = toile(), C = COULEURS[f.c], k = JSON.stringify([f, url, sombre]); if (k === vu) return; vu = k;
  if (f.n) R.dataset.theme = f.n === 'sombre' ? 'dark' : 'light'; else delete R.dataset.theme;
  const p = f.c === 'ciel' ? {} : C ? palette(C[1], C[2], sombre) : palette(f.c, f.c, sombre);
  for (const x of ['--bg', '--card', '--soft', '--line', '--ink', '--dim', '--roselight', '--rose', '--rose2', '--rosetxt']) p[x] ? R.style.setProperty(x, p[x]) : R.style.removeProperty(x);
  const bg = getComputedStyle(R).getPropertyValue('--bg').trim(), a = Math.round((url ? f.v : 0) * 2.55).toString(16).padStart(2, '0');
  $('i', e).style.backgroundImage = url ? `url("${url}")` : ''; $('b', e).style.backgroundColor = url && HEX.test(bg) ? bg + a : ''; R.style.setProperty('--voile', url && HEX.test(bg) ? bg + (sombre ? 'a6' : '9c') : 'var(--bg)');
  const trait = encodeURIComponent(sombre ? '#ffffff' : p['--rose'] || '#ffffff'); $('b', e).style.backgroundImage = f.m && !url ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" fill="${decodeURIComponent(trait)}" fill-opacity="${sombre ? .07 : p['--rose'] ? .1 : .55}">${DESSIN[f.m]}</svg>`)}")` : '';
  document.body.classList.toggle('photo-fond', !!url); document.body.classList.toggle('motif-fond', !!f.m && !url); $('meta[name=theme-color]')?.setAttribute('content', url || f.c === 'ciel' ? '#4ab6f2' : bg);
}
const garde = async (b) => { try { const c = await caches.open('adp-1'); b ? await c.put('./fond-photo', new Response(b)) : await c.delete('./fond-photo'); } catch {} };
/** au tout début, avant même la connexion : le dernier fond connu */
export async function debut() { const f = mem.get('fond'); if (!f) return; const p = propre(f); if (!p.p) return appliquer(p); appliquer({ ...p, p: '' }); try { const r = await (await caches.open('adp-1')).match('./fond-photo'); if (r && !image) { image = URL.createObjectURL(await r.blob()); cle = p.p; appliquer(p, image); } } catch {} }
/** le plus récent entre le sien et celui choisi pour deux */
export const choisi = (app) => { const a = app.me.fond, b = app.couple.fond; return propre((b?.t || 0) > (a?.t || 0) ? b : a); };
export function suivre(app) {
  const s = app.store, voir = async () => {
    const f = choisi(app); mem.set('fond', f); if (!f.p) { image = cle = ''; garde(null); return appliquer(f); }
    if (cle === f.p && image) return appliquer(f, image);
    try { const u = await s.url(f.p), m = choisi(app); if (m.p !== f.p) return; image = u; cle = f.p; appliquer(m, u); fetch(u).then((r) => r.blob()).then(garde).catch(() => {}); } catch { appliquer(f, cle ? image : ''); }
  };
  s.watch(['people', 'couple'], voir); nuit.addEventListener?.('change', voir);
}
/** la fenêtre de choix */
export function reglages(app) {
  const s = app.store, w = sheet('<h2>Couleurs et fond</h2><div data-f class="col" style="gap:14px"></div>', { cls: 'bas-fond' }), box = $('[data-f]', w.el); let f = choisi(app);
  const poser = (x) => { const vieux = f.p; f = propre({ ...f, ...x, t: s.now() }); s.patch('people', s.me, { fond: f }); if (vieux && vieux !== f.p && app.couple.fond?.p !== vieux && app.partner?.fond?.p !== vieux) s.removeBlob?.(vieux); peindre(); };
  const peindre = () => {
    const perso = HEX.test(f.c);
    box.innerHTML = `<div><p class="lab">Couleur</p><div class="tein">${Object.entries(COULEURS).map(([k, [n, a, b]]) => `<button data-c="${k}" aria-pressed="${f.c === k}" aria-label="${n}"><i style="background:linear-gradient(135deg,${a} 55%,${b} 55.5%)"></i><span>${n}</span></button>`).join('')}<label class="${perso ? 'oui' : ''}"><i style="${perso ? `background:${f.c}` : 'background:conic-gradient(#ff6f86,#ffd84d,#56cf8b,#4fb7f0,#8f7bff,#ff6f86)'}"></i><span>La mienne</span><input type="color" value="${perso ? f.c : '#8f7bff'}" aria-label="Choisir ma couleur"></label></div></div>
      <div><p class="lab">Photo</p>${f.p ? `<div class="fphoto"><i style="background-image:url('${image}')"></i><div class="grow col"><label class="lab" for="f-v" style="margin:0">Voile de couleur</label><input id="f-v" type="range" min="0" max="85" step="5" value="${f.v}"><div class="row"><button class="b n s" data-photo>Changer</button><button class="lien" data-sans>Retirer</button></div></div></div>` : `<button class="b n full" data-photo>${ic('photo')}Mettre une photo en fond</button>`}<input type="file" accept="image/*" hidden></div>
      <div ${f.p ? 'hidden' : ''}><p class="lab">Motif</p><div class="puces">${Object.entries(MOTIFS).map(([k, n]) => `<button data-m="${k}" class="${f.m === k ? 'oui' : ''}">${n}</button>`).join('')}</div></div>
      <div><p class="lab">Luminosité</p><div class="puces">${[['', 'Comme le téléphone'], ['clair', 'Clair'], ['sombre', 'Sombre']].map(([k, n]) => `<button data-l="${k}" class="${f.n === k ? 'oui' : ''}">${n}</button>`).join('')}</div></div>
      ${app.partner ? `<button class="b full" data-deux>${ic('coeur')}Le mettre aussi chez ${esc(app.name(s.other))}</button>` : ''}`;
    $('input[type=color]', box).onchange = (e) => poser({ c: e.target.value });
    const v = $('#f-v', box); if (v) { v.oninput = () => appliquer({ ...f, v: +v.value }, image); v.onchange = () => poser({ v: +v.value }); }
    const i = $('input[type=file]', box); i.onchange = async () => { if (!i.files[0]) return; const end = toast('On prépare ta photo…', { ms: 60000 }); try { const p = await shrink(i.files[0], 1500), id = await s.upload(p.blob); image = URL.createObjectURL(p.blob); cle = id; garde(p.blob); poser({ p: id }); sfx('bien'); } catch (er) { toast(er.message); } end(); };
  };
  peindre();
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, y = w.el.scrollTop; sfx('tap'); if (d.c) poser({ c: d.c }); else if ('m' in d) poser({ m: d.m }); else if ('l' in d) poser({ n: d.l }); else if ('photo' in d) $('input[type=file]', box).click(); else if ('sans' in d) poser({ p: '' }); else if ('deux' in d) { s.patch('couple', 'main', { fond: { ...f, t: s.now() } }); sfx('coeur'); toast(`${app.name(s.other)} a maintenant le même fond que toi.`); } w.el.scrollTop = y; };
}
