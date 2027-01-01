// Une carte du monde à déplacer et à zoomer au doigt, dessinée ici même (aucune image à télécharger).
import { t as tr } from '../langue.js';
import { pas, arcs, pays } from '../data/monde.js';
import { villes } from '../data/cities.js';
import { h, $, ic } from '../ui/dom.js';
import { clamp } from './outils.js';

const RAD = Math.PI / 180, MER = '#9fdcf0', TEINTES = ['#ffd6a8', '#c9e8b0', '#ffc4d2', '#d9ccff', '#fff0a8', '#b9ecd9'], ENCRE = '#2b2350';
/** latitude ↔ hauteur sur la carte (projection de Mercator, en degrés) */
export const versY = (la) => Math.log(Math.tan(Math.PI / 4 + clamp(la, -85, 85) * RAD / 2)) / RAD, versLat = (y) => (2 * Math.atan(Math.exp(y * RAD)) - Math.PI / 2) / RAD;
/** distance entre deux points du globe, en kilomètres */
export function km([a, b], [c, d]) { const x = Math.sin((c - a) * RAD / 2), y = Math.sin((d - b) * RAD / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a * RAD) * Math.cos(c * RAD) * y * y))); }

let formes;
/** déplie les arcs en contours, une seule fois */
function lire() {
  if (formes) return formes; const [sx, sy, tx, ty] = pas, A = arcs.map((a) => { const o = new Float32Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o[i] = x * sx + tx; o[i + 1] = versY(y * sy + ty); } return o; });
  return formes = pays.map(([cc, nom, x, y, place, c, P]) => {
    const R = P.flatMap((p) => p.map((L) => { const o = []; for (const i of L) { const a = A[i < 0 ? ~i : i], n = a.length / 2; for (let k = o.length ? 1 : 0; k < n; k++) { const j = i < 0 ? n - 1 - k : k; let X = a[j * 2]; if (o.length) { const d = X - o[o.length - 2]; if (Math.abs(d) > 180) X -= Math.sign(d) * 360; } o.push(X, a[j * 2 + 1]); } } let x0 = 999, y0 = 999, x1 = -999, y1 = -999; for (let k = 0; k < o.length; k += 2) { x0 = Math.min(x0, o[k]); x1 = Math.max(x1, o[k]); y0 = Math.min(y0, o[k + 1]); y1 = Math.max(y1, o[k + 1]); } return { o, b: [x0, y0, x1, y1] }; }));
    return { cc, nom, x, y, place, c, R };
  });
}
/** le pays où tombe un point, ou null en pleine mer ; au bord de l'eau, on regarde juste à côté */
export function paysDe(la, lo) { const p = dedans(la, lo); if (p) return p; for (const r of [.12, .3]) for (let i = 0; i < 8; i++) { const q = dedans(la + r * Math.sin(i * .7854), lo + r * Math.cos(i * .7854)); if (q) return q; } return null; }
function dedans(la, lo) { const y = versY(la), x_ = ((lo + 180) % 360 + 360) % 360 - 180; for (const p of lire()) { let dans = false; for (const { o, b } of p.R) for (const x of [x_, x_ - 360, x_ + 360]) { if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; for (let i = 0, j = o.length - 2; i < o.length; j = i, i += 2) if (o[i + 1] > y !== o[j + 1] > y && x < (o[j] - o[i]) * (y - o[i + 1]) / (o[j + 1] - o[i + 1]) + o[i]) dans = !dans; } if (dans) return p; } return null; }

export class Carte {
  /** toucher(lat, lng) : appelé quand on touche la carte sans la déplacer */
  constructor(toucher) {
    this.F = lire(); this.toucher = toucher; this.x = 12; this.y = 22; this.z = 1; this.pts = new Map(); this.traits = []; this.D = new Map(); this.w = this.h = 0;
    const e = this.el = h(`<div class="cm"><canvas></canvas><div class="cm-pts"></div><div class="cm-z"><button type="button" data-z="2" aria-label="Zoomer">${ic('plus')}</button><button type="button" data-z=".5" aria-label="Dézoomer">${ic('moins')}</button></div></div>`); this.cv = $('canvas', e); this.g = this.cv.getContext('2d'); this.lieu = $('.cm-pts', e);
    const pos = (ev) => { const r = e.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }, deux = () => { const [a, b] = [...this.D.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1]; }; let tir = null, avant = 0;
    this.cv.addEventListener('pointerdown', (ev) => { try { this.cv.setPointerCapture(ev.pointerId); } catch {} this.vol = null; this.D.set(ev.pointerId, pos(ev)); tir = this.D.size === 1 ? { d: 0 } : null; });
    this.cv.addEventListener('pointermove', (ev) => { if (!this.D.has(ev.pointerId)) return; const a = this.D.get(ev.pointerId), q = pos(ev); if (this.D.size === 2) { const u = deux(); this.D.set(ev.pointerId, q); const v = deux(); this.glisser(v[0] - u[0], v[1] - u[1]); this.zoomer(v[2] / u[2], v[0], v[1]); return; } this.D.set(ev.pointerId, q); if (tir) tir.d += Math.hypot(q[0] - a[0], q[1] - a[1]); if (!tir || tir.d > 7) this.glisser(q[0] - a[0], q[1] - a[1]); });
    const fin = (ev) => { const la = this.D.delete(ev.pointerId); if (la && tir && tir.d <= 7 && ev.type === 'pointerup') { const p = pos(ev), t = performance.now(); if (t - avant < 280) { this.aller(...this.vers(...p), this.z * 2.4); avant = 0; } else { avant = t; this.toucher?.(...this.vers(...p)); } } tir = null; }; this.cv.addEventListener('pointerup', fin); this.cv.addEventListener('pointercancel', fin);
    this.cv.addEventListener('wheel', (ev) => { ev.preventDefault(); this.vol = null; this.zoomer(Math.exp(-ev.deltaY * .0022), ...pos(ev)); }, { passive: false }); $('.cm-z', e).onclick = (ev) => { const b = ev.target.closest('[data-z]'); if (b) this.aller(versLat(this.y), this.x, this.z * b.dataset.z); };
    this.oeil = window.ResizeObserver && new ResizeObserver(() => this.taille()); this.oeil?.observe(e); this.rond = () => this.taille(); addEventListener('resize', this.rond);
  }
  taille() { const w = this.el.clientWidth, hh = this.el.clientHeight; if (!w || !hh || w === this.w && hh === this.h) return; const neuf = !this.w; this.w = w; this.h = hh; const r = this.dpr = Math.min(devicePixelRatio || 1, 2); this.cv.width = Math.round(w * r); this.cv.height = Math.round(hh * r); if (neuf) this.z = this.min; this.borner(); if (this.cadre) this.montrer(this.cadre, 0); this.sale = true; }
  /** pixels par degré ; le zoom 1 montre la terre entière dans la largeur */
  get k() { return this.w / 360 * this.z; }
  get min() { return Math.max(1, this.h / (290 * this.w / 360)); }
  borner() { this.z = clamp(this.z, this.min, 4200); const d = this.h / 2 / this.k; this.y = d > 140 ? 5 : clamp(this.y, -140 + d, 150 - d); this.x = ((this.x + 180) % 360 + 360) % 360 - 180; this.sale = true; }
  glisser(dx, dy) { this.x -= dx / this.k; this.y += dy / this.k; this.borner(); }
  zoomer(f, px, py) { const X = this.x + (px - this.w / 2) / this.k, Y = this.y - (py - this.h / 2) / this.k; this.z = clamp(this.z * f, this.min, 4200); this.x = X - (px - this.w / 2) / this.k; this.y = Y + (py - this.h / 2) / this.k; this.borner(); }
  /** pixel → [lat, lng] */
  vers(px, py) { const x = this.x + (px - this.w / 2) / this.k; return [versLat(this.y - (py - this.h / 2) / this.k), ((x + 180) % 360 + 360) % 360 - 180]; }
  /** [lat, lng] → pixel, du côté du monde le plus proche du centre */
  pixel(la, lo) { let d = lo - this.x; d -= Math.round(d / 360) * 360; return [this.w / 2 + d * this.k, this.h / 2 - (versY(la) - this.y) * this.k]; }
  aller(la, lo, z, s = .4) { let dx = lo - this.x; dx -= Math.round(dx / 360) * 360; const b = { x: this.x + dx, y: versY(la), z: clamp(z, this.min, 4200) }; if (!s) { Object.assign(this, b); this.vol = null; this.borner(); return; } this.vol = { a: { x: this.x, y: this.y, z: this.z }, b, t: 0, s }; }
  /** cadre une liste de points [lat, lng], en prenant le plus court tour de la terre */
  montrer(L, s = 1.1) { this.cadre = s ? null : this.cadre; if (!this.w) { this.cadre = L; return; } const o = L[0][1], X = L.map(([, b]) => o + ((b - o + 540) % 360 + 360) % 360 - 180), Y = L.map(([a]) => versY(a)), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.min(this.w * .68 / Math.max(x1 - x0, .02), this.h * .5 / Math.max(y1 - y0, .02), this.w / 360 * 260); this.aller(versLat((y0 + y1) / 2), (x0 + x1) / 2, k * 360 / this.w, s); }
  /** pose, déplace ou retire (la = null) un repère fait de HTML */
  repere(id, la, lo, html) { let p = this.pts.get(id); if (la == null) { p?.e.remove(); this.pts.delete(id); this.sale = true; return; } if (!p) { p = { e: h(`<div class="cm-pt">${html}</div>`) }; this.pts.set(id, p); this.lieu.append(p.e); } p.la = la; p.lo = lo; p.e.classList.remove('pose'); void p.e.offsetWidth; p.e.classList.add('pose'); this.sale = true; }
  vider() { for (const id of [...this.pts.keys()]) this.repere(id); this.traits = []; this.cadre = null; this.sale = true; }
  /** à appeler à chaque image */
  update(dt) {
    if (this.vol) { const v = this.vol; v.t = Math.min(1, v.t + dt / v.s); const e = v.t < .5 ? 2 * v.t * v.t : 1 - (2 - 2 * v.t) ** 2 / 2; this.z = Math.exp(Math.log(v.a.z) + (Math.log(v.b.z) - Math.log(v.a.z)) * e); this.x = v.a.x + (v.b.x - v.a.x) * e; this.y = v.a.y + (v.b.y - v.a.y) * e; const x = this.x; this.borner(); if (v.t >= 1) this.vol = null; else this.x = x; }
    if (this.traits.some((t) => t.n < 1)) { for (const t of this.traits) t.n = Math.min(1, t.n + dt / .9); this.sale = true; } if (this.sale && this.w) { this.sale = false; this.peindre(); }
  }
  peindre() {
    const { g, w, h: H, k, dpr } = this, x0 = this.x - w / 2 / k, x1 = this.x + w / 2 / k, y0 = this.y - H / 2 / k, y1 = this.y + H / 2 / k; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = MER; g.fillRect(0, 0, this.cv.width, this.cv.height); const fin = 1.2 / k; g.lineJoin = 'round';
    for (const d of [-360, 0, 360]) { if (200 + d < x0 || -200 + d > x1) continue; g.setTransform(dpr * k, 0, 0, -dpr * k, dpr * (w / 2 + (d - this.x) * k), dpr * (H / 2 + this.y * k)); g.lineWidth = fin; g.strokeStyle = '#ffffff';
      for (const p of this.F) { let n = 0; for (const { o, b } of p.R) { if (b[2] + d < x0 || b[0] + d > x1 || b[3] < y0 || b[1] > y1 || (b[2] - b[0]) * k < 1.2 && (b[3] - b[1]) * k < 1.2) continue; if (!n++) g.beginPath(); /* de loin, on saute les détails plus petits qu'un pixel */ let px = o[0], py = o[1]; g.moveTo(px, py); for (let i = 2; i < o.length; i += 2) { const x = o[i], y = o[i + 1]; if (Math.abs(x - px) + Math.abs(y - py) < .8 / k) continue; g.lineTo(x, y); px = x; py = y; } g.closePath(); } if (n) { g.fillStyle = TEINTES[p.c]; g.fill('evenodd'); g.stroke(); } } }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); this.noms(); for (const t of this.traits) { const [a, b] = t.p.map((q) => this.pixel(...q)); g.beginPath(); g.setLineDash([3, 9]); g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = t.c; g.moveTo(...a); g.lineTo(a[0] + (b[0] - a[0]) * t.n, a[1] + (b[1] - a[1]) * t.n); g.stroke(); g.setLineDash([]); }
    for (const p of this.pts.values()) { const [x, y] = this.pixel(p.la, p.lo); p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  }
  /** noms des pays, puis des villes quand on s'approche ; jamais deux l'un sur l'autre */
  noms() {
    const { g, w, h: H, k } = this, pris = [], libre = (x, y, l, t) => { if (x - l / 2 < 2 || x + l / 2 > w - 2 || y < t || y > H - 4) return false; for (const q of pris) if (Math.abs(q[0] - x) < (q[2] + l) / 2 + 6 && Math.abs(q[1] - y) < (q[3] + t) / 2 + 3) return false; pris.push([x, y, l, t]); return true; }, ecrire = (s, x, y) => { g.strokeText(s, x, y); g.fillText(s, x, y); }; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#ffffffd9'; g.lineWidth = 3.500;
    const T = clamp(9 + Math.log2(this.k) * 1.6, 11, 17); g.fillStyle = ENCRE; for (const p of this.L ||= this.F.filter((p) => p.nom).sort((a, b) => b.place - a.place)) { const [x, y] = this.pixel(versLat(p.y), p.x); if (x < -40 || x > w + 40 || y < -10 || y > H + 10 || k > 95) continue; const t = Math.round(T); g.font = `600 ${t}px "Fredoka", system-ui, sans-serif`; const nom = tr(p.nom), l = g.measureText(nom).width; if (p.place * k * 3.2 < l * .8 && !(k > 26)) continue; if (libre(x, y, l, t)) ecrire(nom, x, y); }
    if (k < 7) return; const max = k < 12 ? 130 : k < 25 ? 500 : k < 60 ? 1800 : villes.length; let n = 0; for (let i = 0; i < max && n < 46; i++) { const v = villes[i], [x, y] = this.pixel(v[2], v[3]); if (x < 0 || x > w || y < 0 || y > H) continue; g.font = `700 ${k > 60 ? 14 : 12.500}px "Nunito", system-ui, sans-serif`; const nom = tr(v[0]), l = g.measureText(nom).width; if (!libre(x, y + 11, l, 22)) continue; n++; g.fillStyle = '#5a4f86'; ecrire(nom, x, y + 13); g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#5a4f86'; g.stroke(); g.strokeStyle = '#ffffffd9'; g.lineWidth = 3.500; }
  }
  dispose() { this.oeil?.disconnect(); removeEventListener('resize', this.rond); this.el.remove(); }
}
