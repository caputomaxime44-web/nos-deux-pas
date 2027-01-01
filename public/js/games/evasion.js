// Escape game : six salles en 3D à fouiller à deux. On touche un objet, son perso y court, et on règle l'énigme de près.
import * as THREE from '../../vendor/three.module.min.js';
import { h, $, $$, ic, esc } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { mem } from '../store/base.js';
import { stage, light, pin } from '../three/stage.js';
import { clayOf, disposeTree } from '../three/models.js';
import { Character } from '../three/character.js';
import { Pet } from '../three/pet.js';
import { Burst, blob } from '../three/fx.js';
import { SALLES, signe } from '../data/evasion.js';
import { Partie, DUREE, PENALITE } from './evasion-regles.js';
import { enigme, torche, lanterne } from './evasion-enigmes.js';
import { meuble, assembler, allumer } from './meubles.js';
import { Atelier } from './atelier.js';
import { clamp, num, turn } from './outils.js';

const IDS = Object.keys(SALLES), V = THREE.Vector3, R = 2.5, HM = 2.75;
const ICONE = { manoir: 'lune', station: 'etoile', pyramide: 'oeil', sousmarin: 'ancre', chocolat: 'coeur', train: 'eclair' };
const PHRASES = ['Viens voir !', 'Je lis, tu tapes', 'Tu vois quoi ?', 'Attends-moi', 'J’ai trouvé !', 'Essaie encore', 'Je t’aime', 'On est trop forts'];
const choix = () => { const k = mem.get('ev-salle', 'manoir'); return SALLES[k] ? k : 'manoir'; };
/** partie commencée et pas finie, gardée une journée sur ce téléphone */
const gardee = (id) => { const g = mem.get('ev-' + id); return g && Date.now() - g.le < 864e5 && Array.isArray(g.f) && g.f.length && Number.isInteger(g.g) ? g : null; };
export const salleDe = (seed) => IDS[seed % IDS.length];

/** assemble un atelier dont les formes partiront avec la salle */
const monter = (b, c) => { const f = {}; for (const k of 'AFGV') f[k] = b.fin(k, false); return assembler(f, c); };
/** construit l'objet 3D d'une salle */
function objet(o) {
  if (o.pet) { const p = new Pet(o.pet); p.dress(o.chapeau ? { head: 'beret', color: '#9168e8', neck: 'papillon', color2: '#ffc94d' } : { neck: 'echarpe', color2: o.ech }); p.root.scale.setScalar(o.chapeau ? 1.25 : 1.1); p.play('assis', 'joie'); p.rest = ['assis', 'joie']; const g = new THREE.Group(); p.root.position.y = o.chapeau ? .02 : .44; g.add(p.root); g.pet = p; return g; }
  if (o.m) return meuble(o.m, o.c); const b = new Atelier(); o.f(b); return monter(b, o.c);
}
/** petites images des objets ramassés */
const planches = new Map();
function icones(id, items) {
  if (planches.has(id)) return planches.get(id); const L = Object.entries(items).filter(([, x]) => x.f), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20), G = L.map(([, x]) => { const b = new Atelier(); x.f(b); const g = monter(b); g.visible = false; s.add(g); return g; }), B = new THREE.Box3(), m = new V(), t = new V(); light(s, { shadow: false });
  const u = L.length ? stage.planche(L.length, L.length, 128, s, cam, (i) => { G.forEach((g, j) => { g.visible = i === j; }); B.setFromObject(G[i]); B.getCenter(m); cam.position.copy(m).add(new V(.35, .45, 1).normalize().multiplyScalar(B.getSize(t).length() * 2.7)); cam.lookAt(m); }) : ''; disposeTree(s);
  const O = Object.fromEntries(Object.entries(items).map(([k, x]) => { const i = L.findIndex((y) => y[0] === k); return [k, i < 0 ? `<i class="ev-med" style="background:${x.c}">${signe(x.s, '#fff', 30)}</i>` : `<i class="ev-ico" style="background-image:url(${u});background-size:${L.length * 100}% 100%;background-position:${L.length > 1 ? i / (L.length - 1) * 100 : 0}% 0"></i>`]; })); planches.set(id, O); return O;
}

class Evasion {
  constructor(c) {
    this.c = c; this.id = salleDe(c.seed); const S = this.S = SALLES[this.id]; this.P = new Partie(this.id, c.seed); this.moi = c.solo ? null : c.me === 'a' ? 0 : 1; this.t = 0; this.temps = 0; this.on = false; this.envoi = 0; this.vue = null; this.loupe = 0; this.fini = 0; this.nd = 0;
    c.room.el.style.background = S.ciel; this.ico = icones(this.id, this.P.items); const g = gardee(this.id); if (g?.g === c.seed) { this.P.poser(g.f); g.a?.forEach((x) => this.P.aides.add(String(x))); this.temps = num(g.t); this.repris = this.P.f.size > 0; }
    this.batir(); this.ecran(); this.reseau(); this.maj();
  }
  // ── le décor ──
  batir() {
    const { S, P, c } = this, sc = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(26, 1, .5, 90); this.L = light(sc, { size: 4.6, pos: [4.5, 8, 6], amb: 2.2 * S.lum.amb, power: 2.2 * S.lum.force, sun: S.lum.soleil, map: 2048 }); const M = this.monde = new THREE.Group(); sc.add(M);
    const b = new Atelier(), n = 6, k = 2 * R / n, B = (w, y, d, x, yy, z, co) => b.add(new THREE.BoxGeometry(w, y, d), co, x, yy, z); B(2 * R + .36, .34, 2 * R + .36, 0, -.19, 0, S.plinthe); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B(k - .02, .06, k - .02, -R + k * (i + .5), -.02, -R + k * (j + .5), S.sol[(i + j) % 2]);
    B(2 * R + .36, HM, .18, 0, HM / 2, -R - .09, S.mur); B(.18, HM, 2 * R + .18, -R - .09, HM / 2, .09, S.mur); B(2 * R + .42, .13, .26, 0, HM + .06, -R - .09, S.plinthe); B(.26, .13, 2 * R + .24, -R - .09, HM + .06, .09, S.plinthe); B(2 * R, .2, .04, 0, .11, -R + .02, S.plinthe); B(.04, .2, 2 * R, -R + .02, .11, 0, S.plinthe);
    this.frise(B); const murs = monter(b); murs.traverse((o) => { o.castShadow = false; }); M.add(murs); this.sol = murs;
    if (S.tapis) { const t = meuble(S.tapis[0], S.tapis[1]); t.scale.setScalar(1.15); t.position.set(.1, .012, .5); M.add(t); }
    for (const [m, x, z, ry = 0, y = 0, co, s = 1] of P.deco || []) { const g = meuble(m, co); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); allumer(g, .7); M.add(g); }
    this.G = new Map(); for (const o of P.objets) { const g = objet(o), [x, z, ry = 0, y = 0] = o.at; g.position.set(x, y, z); g.rotation.y = ry; g.userData.id = o.id; allumer(g, .6); M.add(g); this.G.set(o.id, g); const bx = new THREE.Box3().setFromObject(g); g.haut = Math.min(2.6, bx.max.y); g.centre = bx.getCenter(new V()); g.pt = (o.pt || [x + Math.sin(ry) * .98, z + Math.cos(ry) * .98]).map((v) => clamp(v, -2.05, 2.05)); }
    this.durs = P.objets.filter((o) => !o.at[3] && Math.abs(o.at[0]) < 1.4 && Math.abs(o.at[1]) < 1.9 && o.id !== 'traces').map((o) => ({ x: o.at[0], z: o.at[1], id: o.id }));
    this.gens = {}; for (const [w, x] of [[c.me, -.4], [c.other, .4]]) { const ch = new Character(c.look(w)), o = blob(.42, .25), g = this.gens[w] = { w, ch, o, x, z: 1.1, but: null, a: 0 }; ch.rest = ['repos', 'joie']; ch.root.scale.setScalar(.8); M.add(ch.root, o); this.place(g); }
    this.etincelles = new Burst(sc, 'star', 60); this.coeurs = new Burst(sc, 'heart', 50); this.ray = new THREE.Raycaster(); this.yaw = .44; this.pitch = innerHeight > innerWidth ? .7 : .54; this.zoom = 1; this.vis = new V(0, 1, 0); this.ambiance();
    this.view = { scene: sc, camera: this.camera, resize: (w, h2) => { this.w = w; this.h = h2; }, update: (dt) => this.update(dt), creux: { ray: .3, force: .85 } };
  }
  /** détails des murs, propres à chaque salle ; B pose une boîte */
  frise(B) {
    const deux = (l, h2, e, u, y, c) => { B(l, h2, e, u, y, -R + e / 2, c); B(e, h2, l, -R + e / 2, y, u, c); }, k = this.id;
    if (k === 'train') { deux(2 * R, .8, .04, 0, .52, '#9a5f3c'); deux(2 * R, .06, .07, 0, .95, '#ffc94d'); for (let i = 0; i < 9; i++) deux(.03, .64, .055, -2.2 + i * .55, .54, '#7d4a2c'); }
    else if (k === 'pyramide') for (let i = 0; i < 14; i++) deux(.33, .2, .035, -2.32 + i * .357, 2.5, ['#2fa79b', '#e5655a', '#ffc94d'][i % 3]);
    else if (k === 'station') { deux(2 * R, .07, .04, 0, 1, '#7fb4ff'); for (const u of [-1.7, 0, 1.7]) deux(.05, HM - .2, .03, u, HM / 2 + .1, '#b8c4e6'); deux(2 * R, .1, .05, 0, 2.5, '#ff8a5c'); }
    else if (k === 'sousmarin') { for (const u of [-1.9, -.65, .65, 1.9]) deux(.12, HM, .05, u, HM / 2, '#3d7a8f'); for (let i = 0; i < 12; i++) deux(.06, .06, .09, -2.3 + i * .42, 2.55, '#ffc94d'); }
    else if (k === 'chocolat') { deux(2 * R, .16, .07, 0, HM - .08, '#7a4530'); for (let i = 0; i < 13; i++) deux(.2, .12 + (i * 7) % 5 * .07, .065, -2.35 + i * .39, HM - .16 - (.12 + (i * 7) % 5 * .07) / 2, '#7a4530'); for (let i = 0; i < 9; i++) deux(.28, .85, .025, -2.22 + i * .555, .5, '#fff0f4'); }
    else { deux(2 * R, .07, .06, 0, 1, '#4a3a78'); for (let i = 0; i < 9; i++) deux(.44, .7, .03, -2.22 + i * .555, .56, '#5d468c'); for (let i = 0; i < 14; i++) deux(.09, .09, .02, -2.3 + i * .355, 1.45 + (i * 5) % 4 * .3, '#c9a8ff'); }
  }
  /** ce qu'on voit autour de la salle */
  ambiance() {
    const k = this.S.ailleurs; if (!k) return; const n = k === 'etoiles' ? 130 : k === 'bulles' ? 46 : 70, bulles = k === 'bulles', p = new Float32Array(n * 3); this.amb = { k, p, v: Array.from({ length: n }, () => .3 + Math.random() * .8) }; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = 5 + Math.random() * 9; p[i * 3] = k === 'paysage' ? Math.random() * 30 - 15 : Math.cos(a) * d; p[i * 3 + 1] = Math.random() * 12 - 5; p[i * 3 + 2] = k === 'paysage' ? -5 - Math.random() * 8 : Math.sin(a) * d - 3; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.beginPath(); x.arc(16, 16, bulles ? 12 : 11, 0, 7); if (bulles) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#ffffff40'; } else x.fillStyle = '#fff'; x.fill();
    const pts = this.amb.g = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: bulles ? .3 : .11, color: k === 'paysage' ? '#ffe9b0' : '#ffffff', transparent: true, depthWrite: false, opacity: .85 })); pts.frustumCulled = false; this.scene.add(pts);
  }
  // ── l'écran ──
  ecran() {
    const { c } = this; c.top.innerHTML = `<div class="jeton num" data-t aria-label="Temps restant">15:00</div><div class="jeton ev-av" aria-label="Avancée"><i></i></div>`; this.jt = $('[data-t]', c.top); this.av = $('.ev-av i', c.top);
    const e = this.el = h(`<div class="ev"><div class="ev-pins"></div><div class="ev-dit" role="status" hidden></div><div class="ev-bas"><div class="ev-sac" role="list" aria-label="Objets trouvés"></div><div class="ev-outils"><button type="button" data-loupe>${ic('loupe')}<span>Fouiller</span></button><button type="button" data-aide>${ic('idee')}<span>Indice</span></button>${c.solo ? '' : `<button type="button" data-parle>${ic('bulle')}<span>Parler</span></button>`}</div></div></div>`); c.hud.append(e);
    this.dits = $('.ev-dit', e); this.sac = $('.ev-sac', e); this.pins = $('.ev-pins', e); this.noms = {}; for (const w of [c.me, c.other]) { const n = this.noms[w] = h(`<div class="ev-nom j${w}">${esc(c.name(w))}</div>`); this.pins.append(n); }
    e.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; const d = b.dataset; if ('loupe' in d) { sfx('pop'); this.chercher(); } else if ('aide' in d) { sfx('tap'); this.aide(); } else if ('parle' in d) { sfx('tap'); this.parler(); } else if (d.o) { sfx('tap'); this.dire(this.P.items[d.o].n); } });
    const cv = c.host, D = new Map(); let ecart = 0, tir = null; const pos = (ev) => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    this.dn = (ev) => { D.set(ev.pointerId, pos(ev)); tir = D.size === 1 ? { x: ev.clientX, y: ev.clientY, d: 0 } : null; if (D.size === 2) { const [a, b] = [...D.values()]; ecart = Math.hypot(a[0] - b[0], a[1] - b[1]); } }; this.mv = (ev) => { if (!D.has(ev.pointerId)) return; const [px, py] = D.get(ev.pointerId), q = pos(ev); D.set(ev.pointerId, q); if (D.size === 2) { const [a, b] = [...D.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoom = clamp(this.zoom * n / (ecart || n), 1, 2.4); ecart = n; return; } if (tir) tir.d += Math.hypot(q[0] - px, q[1] - py); if (!tir || tir.d > 9) { this.yaw = clamp(this.yaw - (q[0] - px) * .005, .12, 1.15); this.pitch = clamp(this.pitch + (q[1] - py) * .004, .28, 1.05); } };
    this.up = (ev) => { const ok = D.delete(ev.pointerId); if (ok && tir && tir.d <= 9 && ev.type === 'pointerup') this.viser(pos(ev)); if (!D.size) tir = null; }; this.wh = (ev) => { ev.preventDefault(); this.zoom = clamp(this.zoom * (1 - ev.deltaY * .001), 1, 2.4); }; cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', this.dn); cv.addEventListener('wheel', this.wh, { passive: false }); addEventListener('pointermove', this.mv); addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up);
  }
  dire(t, qui = '') { clearTimeout(this.td); this.dits.hidden = !t; if (!t) return; this.dits.innerHTML = `${qui ? `<b class="j${qui}">${esc(this.c.name(qui))}</b> ` : ''}${esc(t)}`; this.dits.classList.remove('neuf'); void this.dits.offsetWidth; this.dits.classList.add('neuf'); this.td = setTimeout(() => { this.dits.hidden = true; }, 2600 + t.length * 45); }
  /** met à jour l'inventaire et la progression */
  maj() { const L = this.P.sac; const cle = L.join(); if (cle !== this.sk) { this.sk = cle; this.sac.innerHTML = L.length ? L.map((k) => `<button type="button" role="listitem" data-o="${k}" aria-label="${esc(this.P.items[k].n)}">${this.ico[k]}</button>`).join('') : '<span>Votre sac est vide</span>'; } this.av.style.width = `${Math.round(this.P.avance * 100)}%`; for (const o of this.P.objets) if (o.cache) this.G.get(o.id).visible = !this.P.a(o.cache); }
  garder() { if (this.P.finie) mem.set('ev-' + this.id, null); else if (this.P.f.size) mem.set('ev-' + this.id, { g: this.c.seed, f: [...this.P.f], a: [...this.P.aides], t: Math.round(this.temps), le: Date.now() }); }
  // ── à deux ──
  reseau() {
    const { net, other, solo } = this.c; if (solo) return;
    net.on('ef', (m) => { if (!m || !Array.isArray(m.f)) return; const L = this.P.poser(m.f.slice(0, 80)); if (Array.isArray(m.a)) m.a.slice(0, 40).forEach((x) => { const [k, n] = String(x).split('/'); if (this.P.connus.has(k) && ['1', '2'].includes(n)) this.P.aides.add(k + '/' + n); }); if (!this.c.isHost && Number.isFinite(m.t) && Math.abs(m.t - this.temps) > 2) this.temps = clamp(m.t, 0, 86400); if (L.length) this.effets(L, other, typeof m.o === 'string' ? m.o : ''); });
    net.on('ep', (p) => { const g = this.gens[other]; if (Array.isArray(p)) { g.but = [clamp(num(p[0]), -2.2, 2.2), clamp(num(p[1]), -2.2, 2.2)]; g.fin = null; g.va = 0; } });
    net.on('ec', (t) => { if (typeof t !== 'string' || !t.trim()) return; sfx('recu'); buzz(12); this.bulle(other, t.trim().slice(0, 120)); });
    net.on('ed', (k) => { this.lui = { k, t: performance.now() }; }); net.on('eo', (k) => { const o = this.P.objets.find((x) => x.id === k); if (o && this.vue?.id !== k) { sfx('sonne'); this.dire(`t’attend : ${o.n.toLowerCase()}. Touche cet endroit aussi !`, other); this.appel = k; this.loupe = Math.max(this.loupe, 6); } });
  }
  pousser(o = '') { if (!this.c.solo) this.c.net.send('ef', { f: [...this.P.f], a: [...this.P.aides], o, ...(this.c.isHost ? { t: Math.round(this.temps) } : {}) }); }
  gagner(F, o, dit) { const L = this.P.poser(F); if (!L.length) return; this.pousser(o); this.effets(L, this.c.me, o, dit); }
  /** ce qui se passe quand des drapeaux tombent, chez soi ou chez l'autre */
  effets(L, w, o, dit) {
    this.maj(); this.garder(); const g = this.G.get(o), G = this.gens[w], pris = L.filter((x) => x[0] === '+').map((x) => this.P.items[x.slice(1)]?.n).filter(Boolean), e = L.find((x) => x.startsWith('e-'))?.slice(2); if (g) this.etincelles.emit(g.centre.clone().setY(g.haut), 16, { colors: ['#ffd23f', '#ffffff', '#ff8fa3'], up: 3, size: .16 }); if (G) G.ch.play('hourra', 'joie', 1.6); sfx('bien'); buzz(20);
    if (w !== this.c.me) { if (this.vue && (this.vue.e === e || this.vue.duo && L.includes('sortie'))) this.fermer(); const t = e && this.P.enigmes[e].ok || (g ? this.P.O.get(o).r.find((r) => [].concat(r.pose || []).some((x) => L.includes(x)) || [].concat(r.donne || []).some((x) => L.includes('+' + x)))?.ok : '') || (pris.length ? `a trouvé : ${pris.join(', ')}.` : ''); if (t && !this.P.finie) this.dire(t, w); } else if (dit) this.dire(dit);
    if (this.P.finie && !this.fini) this.sortir();
  }
  sortir() { this.fini = 1; this.tf = this.t; this.fermer(); this.dire(this.S.fin); this.c.shout('Évadés !'); sfx('gagne'); const p = this.G.get('porte') || this.G.get('capsule') || this.G.get('echelle'); this.porte = p; for (const [i, g] of Object.values(this.gens).entries()) { g.but = [p.pt[0] + (i ? .4 : -.4), p.pt[1] + .1]; g.va = 0; g.fin = () => { g.ch.rest = ['hourra', 'joie']; g.ch.play('hourra', 'joie'); g.vers = .5; }; } }
  finir() { if (this.fini > 1) return; this.fini = 2; const b = this.P.bilan(this.temps), s = Math.round(this.temps), { c, id, S } = this, k = `ev-${id}:${c.me}`, old = c.app.store.get('scores', k) || {}; c.app.store.patch('scores', k, { et: Math.max(num(old.et), b.etoiles), s: old.s ? Math.min(old.s, s) : s }); c.finish({ equipe: true, titre: 'Évasion réussie !', total: b.total, etoiles: b.etoiles, detail: `${S.n}, en ${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}${this.P.aides.size ? ` avec ${this.P.aides.size} indice${this.P.aides.size > 1 ? 's' : ''}` : ' et sans aucun indice'}` }); }
  // ── toucher ──
  viser([x, y]) {
    if (!this.on || this.vue || this.fini) return; this.ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera); const T = this.ray.intersectObjects([...this.G.values()].filter((g) => g.visible), true).find((q) => !q.object.isPoints); let id = null; if (T) { let o = T.object; while (o && !o.userData.id) o = o.parent; id = o?.userData.id; }
    if (!id) { let m = 44; const p = new V(); for (const [k, g] of this.G) { if (!g.visible) continue; p.copy(g.centre).project(this.camera); const d = Math.hypot((p.x + 1) / 2 * this.w - x, (1 - p.y) / 2 * this.h - y); if (d < m) { m = d; id = k; } } }
    if (id) return this.aller(id); const s = this.ray.intersectObject(this.sol, true)[0]; if (s && s.point.y < .1) this.marcher([clamp(s.point.x, -2.1, 2.1), clamp(s.point.z, -2, 2.2)]);
  }
  marcher(p, fin) { const g = this.gens[this.c.me]; g.but = p; g.va = 0; g.fin = fin || null; this.c.net.send('ep', p.map((v) => Math.round(v * 100) / 100)); if (this.c.solo) { const a = this.gens[this.c.other]; a.but = [clamp(p[0] + (p[0] > 0 ? -.85 : .85), -2, 2), clamp(p[1] + .35, -1.4, 2)]; a.va = 0; a.fin = null; } }
  aller(id) { const g = this.G.get(id), m = this.gens[this.c.me]; sfx('tap'); if (this.appel === id) this.appel = null; const f = () => { m.regard = Math.atan2(g.centre.x - m.x, g.centre.z - m.z); this.agir(id); }; if (Math.hypot(m.x - g.pt[0], m.z - g.pt[1]) < .25) f(); else this.marcher(g.pt.slice(), f); }
  agir(id) {
    if (this.fini) return; const x = this.P.toucher(id), o = this.P.O.get(id), g = this.G.get(id); g.pop = 1; if (g.pet) g.pet.play('joie', 'joie', 1.2);
    if (x.enigme) return this.ouvrir(id, x.enigme); if (x.vue) return this.lire(o, x.vue); if (x.gagne) return this.gagner(x.gagne, id, x.dit); if (Array.isArray(x.dit)) x.dit = x.dit[this.nd++ % x.dit.length]; if (x.non) { sfx('rate'); this.gens[this.c.me].ch.play('pense', 'oh', 1.8); } this.dire(x.dit);
  }
  // ── vues de près ──
  carte(titre, html, cl = '') { this.fermer(); const v = h(`<div class="ev-vue"><div class="ev-carte-v ${cl}" role="dialog" aria-label="${esc(titre)}"><header><h2>${esc(titre)}</h2><button type="button" class="ib" data-x aria-label="Fermer">${ic('x')}</button></header><div class="ev-corps">${html}</div></div></div>`), ne = performance.now(); v.addEventListener('click', (ev) => { if (ev.detail && performance.now() - ne < 320) { ev.stopPropagation(); ev.preventDefault(); } }, true); /* le toucher qui vient d'ouvrir ne doit ni refermer ni répondre */ v.addEventListener('click', (ev) => { if (ev.target === v || ev.target.closest('[data-x]')) { sfx('tap'); this.fermer(); } }); this.el.append(v); this.dire(''); this.vue = { el: v, corps: $('.ev-corps', v) }; return this.vue; }
  fermer() { if (!this.vue) return; this.vue.fin?.(); this.vue.el.remove(); this.vue = null; }
  lire(o, v) { sfx('pop'); const s = v.torche ? torche(v) : v.clignote ? lanterne(v) : { html: v.h(this.moi) }, w = this.carte(v.t, s.html); w.id = o.id; w.fin = s.vie?.(w.corps); }
  ouvrir(id, k) {
    const e = this.P.enigmes[k]; sfx('pop'); if (e.t === 'duo') return this.duo(id, k, e); const s = enigme(e, this.moi), w = this.carte(e.titre, `<p class="ev-mot">${esc(e.txt)}</p><div class="ev-jeu">${s.html}</div>`); w.id = id; w.e = k; let ok = false;
    w.fin = s.vie($('.ev-jeu', w.corps), () => { if (ok || this.vue !== w) return; ok = true; this.fermer(); this.gagner(this.P.resoudre(k), id, e.ok); }, (el, n) => { sfx('rate'); buzz([30, 40, 30]); el.classList.remove('ev-non'); void el.getBoundingClientRect(); el.classList.add('ev-non'); setTimeout(() => el.classList.remove('ev-non'), 450); if (n) this.temps += n; });
  }
  /** les deux doivent appuyer en même temps ; en solo, l'autre perso aide */
  duo(id, k, e) {
    const { c } = this, w = this.carte(e.titre, `<p class="ev-mot">${esc(e.txt)}</p><div class="ev-duo"><div class="ev-main j${c.other}"><b>${esc(c.name(c.other))}</b><span></span></div><button type="button" class="ev-main j${c.me}"><b>${esc(c.name(c.me))}</b><span>Appuie et tiens</span></button></div><div class="barre"><i></i></div><p class="ev-note" role="status"></p>`); Object.assign(w, { id, e: k, duo: true, tient: false, n: 0, env: 0 }); const b = $('button.ev-main', w.corps), off = () => { w.tient = false; }; b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); w.tient = true; w.dep = this.t; sfx('pose'); buzz(12); }); b.addEventListener('contextmenu', (ev) => ev.preventDefault()); b.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { w.tient = true; w.dep = this.t; } }); b.addEventListener('keyup', off); for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, off); w.fin = () => { for (const t of ['pointerup', 'pointercancel', 'blur']) removeEventListener(t, off); };
    c.net.send('eo', id); w.maj = (dt) => { const lui = c.solo ? w.tient && this.t - w.dep > .5 : this.lui?.k === k && performance.now() - this.lui.t < 900; if (w.tient && (w.env -= dt) <= 0) { w.env = .25; c.net.send('ed', k); } $(`div.ev-main`, w.corps).classList.toggle('on', !!lui); b.classList.toggle('on', w.tient); $('div.ev-main span', w.corps).textContent = lui ? 'Tient bon !' : 'Pas encore'; $('.ev-note', w.corps).textContent = w.tient && lui ? 'Ne lâchez pas !' : w.tient ? `On attend ${c.name(c.other)}…` : c.solo ? `${c.name(c.other)} t’aidera dès que tu appuies.` : `Dis à ${c.name(c.other)} de toucher le même endroit.`; w.n = clamp(w.n + (w.tient && lui ? dt / 2 : -dt), 0, 1); $('.barre i', w.corps).style.width = `${w.n * 100}%`; if (w.n >= 1) { this.fermer(); this.gagner(this.P.resoudre(k), id, e.ok); } };
  }
  chercher() { this.loupe = 4; this.dire('Les endroits à regarder brillent.'); }
  aide() {
    const [k, a, b] = this.P.etape, n = this.P.aides.has(k + '/2') ? 2 : this.P.aides.has(k + '/1') ? 1 : 0, w = this.carte('Un coup de pouce ?', `${n ? `<p class="ev-mot">${esc(a)}</p>` : '<p class="ev-mot">Un indice vous met sur la piste. Un deuxième donne la solution.</p>'}${n > 1 ? `<p class="ev-mot fort">${esc(b)}</p>` : `<button type="button" class="b full" data-v>${n ? 'Voir la solution' : 'Voir un indice'} (+${PENALITE} s)</button>`}<button type="button" class="b n full" data-x>Continuer à chercher</button>`); const v = $('[data-v]', w.corps); if (v) v.onclick = () => { this.P.aides.add(`${k}/${n + 1}`); this.pousser(); this.garder(); this.aide(); };
  }
  parler() { const w = this.carte('Dire quelque chose', `<div class="ev-phr">${PHRASES.map((p, i) => `<button type="button" class="b n s" data-i="${i}">${esc(p)}</button>`).join('')}</div><form class="row"><input class="champ grow" maxlength="120" placeholder="Ton message" aria-label="Ton message" enterkeyhint="send" autocomplete="off"><button class="b" aria-label="Envoyer">${ic('envoyer')}</button></form>`); const dire = (t) => { t = t.trim(); if (!t) return; this.c.net.send('ec', t); this.bulle(this.c.me, t); sfx('envoi'); this.fermer(); }; $('.ev-phr', w.corps).onclick = (ev) => { const b = ev.target.closest('button'); if (b) dire(PHRASES[b.dataset.i] || b.textContent); }; $('form', w.corps).onsubmit = (ev) => { ev.preventDefault(); dire($('input', w.corps).value); }; }
  bulle(w, t) { const g = this.gens[w]; g.b?.remove(); g.b = h(`<div class="ev-bulle j${w}"></div>`); g.b.textContent = t; this.pins.append(g.b); clearTimeout(g.tb); g.tb = setTimeout(() => { g.b?.remove(); g.b = null; }, 5200 + t.length * 40); g.ch.play('coucou', 'joie', 1.2); if (this.vue && w !== this.c.me) this.dire(t, w); }
  // ── à chaque image ──
  place(g) { g.ch.root.position.set(g.x, 0, g.z); g.o.position.set(g.x, .02, g.z); }
  vivre(g, dt) {
    if (g.but) { const dx = g.but[0] - g.x, dz = g.but[1] - g.z, d = Math.hypot(dx, dz); g.va += dt; if (d < .1 || g.va > 3.2) { g.but = null; g.ch.play(...g.ch.rest); const f = g.fin; g.fin = null; f?.(); } else { const p = Math.min(d, 3.4 * dt); let vx = dx / d, vz = dz / d;
      for (const o of this.durs) { const a = g.x - o.x, c = g.z - o.z, l = Math.hypot(a, c) || .01, nx = a / l, nz = c / l, rr = Math.min(.66, Math.hypot(g.but[0] - o.x, g.but[1] - o.z) - .06); if (l > rr) continue; if (vx * nx + vz * nz < 0) { const s = nx * vz - nz * vx >= 0 ? 1 : -1; vx = -nz * s; vz = nx * s; } g.x += nx * (rr - l) * Math.min(1, dt * 12); g.z += nz * (rr - l) * Math.min(1, dt * 12); }
      g.x = clamp(g.x + vx * p, -2.2, 2.2); g.z = clamp(g.z + vz * p, -2.2, 2.3); g.regard = Math.atan2(vx, vz); if (g.ch.pose !== 'marche') g.ch.play('marche', 'joie'); } }
    const cible = g.vers ?? (g.but ? g.regard : this.vue || this.t - (g.vu || 0) < 2 ? g.regard ?? .5 : g.regard ?? .5); g.a = turn(g.a, cible, Math.min(1, dt * 10)); g.ch.root.rotation.y = g.a; this.place(g); g.ch.update(dt);
  }
  update(dt) {
    this.t += dt; if (this.on && !this.fini) this.temps += dt; const r = DUREE - this.temps - this.P.aides.size * PENALITE, s = Math.abs(Math.trunc(r)), tx = `${r < 0 ? '+' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (this.jt._t !== tx) { this.jt.textContent = this.jt._t = tx; this.jt.classList.toggle('presse', r < 60 && r > 0); if (r < 0 && !this.tard) { this.tard = 1; this.dire('Le temps est écoulé, mais la porte vous attend encore. Finissez tranquillement !'); } }
    if (!this.c.solo && (this.envoi -= dt) <= 0) { this.envoi = 2.5; this.pousser(); } if ((this.sauve = (this.sauve || 0) + dt) > 10) { this.sauve = 0; this.garder(); }
    for (const w in this.gens) this.vivre(this.gens[w], dt); this.etincelles.update(dt); this.coeurs.update(dt); this.vue?.maj?.(dt); if (this.loupe > 0) this.loupe -= dt;
    const noir = this.S.noir && !this.P.a(this.S.noir) ? 1 : 0; this.nuit = this.nuit == null ? noir : this.nuit + (noir - this.nuit) * Math.min(1, dt * 2); this.L.hemi.intensity = this.L.hemi.userData.base * (1 - .5 * this.nuit); this.L.sun.intensity = this.L.sun.userData.base * (1 - .66 * this.nuit);
    for (const [k, g] of this.G) { if (g.pop > 0) { g.pop = Math.max(0, g.pop - dt * 2.6); g.scale.setScalar(1 + Math.sin(g.pop * 9) * g.pop * .07); } if (g.lampe) allumer(g, (.55 + Math.sin(this.t * 2.2 + g.centre.x * 3) * .18) * (this.nuit > .5 && k !== 'armoire' && k !== 'hublot' ? .15 : 1)); g.pet?.update(dt); }
    if (this.id === 'train' && !this.P.a('e-signal')) { this.monde.rotation.z = Math.sin(this.t * 3.1) * .0035; this.monde.position.y = Math.abs(Math.sin(this.t * 5.4)) * .012; } else if (this.id === 'sousmarin') this.monde.rotation.z = Math.sin(this.t * .7) * .008;
    if (this.amb) { const { k, p, v, g } = this.amb; if (k !== 'etoiles') { for (let i = 0; i < v.length; i++) { if (k === 'bulles') { p[i * 3 + 1] += v[i] * dt; if (p[i * 3 + 1] > 7) p[i * 3 + 1] = -5; } else { p[i * 3] -= v[i] * dt * (this.P.a('e-signal') ? 1 : 12); if (p[i * 3] < -15) p[i * 3] = 15; } } g.geometry.attributes.position.needsUpdate = true; } else g.rotation.y = this.t * .008; }
    if (this.fini === 1) { if (Math.random() < dt * 9) this.coeurs.emit(this.porte.centre.clone(), 2, { size: .2, up: 3 }); if (this.t - this.tf > (this.c.isHost ? 3.4 : 6)) this.finir(); }
    this.cadrer(dt); this.etiquettes();
  }
  cadrer(dt) {
    const c = this.camera, a = this.w / this.h || 1, me = this.gens[this.c.me], z = this.zoom - 1, k = Math.min(1, dt * 6), q = Math.min(1, z * 1.4), haut = a < .8 ? .75 : .8; this.vis.x += (me.x * q - this.vis.x) * k; this.vis.z += (me.z * q + .1 - this.vis.z) * k; this.vis.y += (haut - this.vis.y) * k; const dir = new V(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)), t = Math.tan(c.fov * Math.PI / 360), W = (Math.cos(this.yaw) + Math.sin(this.yaw)) * R * 2 + .35, H = a < .8 ? 6.2 : 7, d = Math.max(H / 2 / t, W / 2 / t / a) / this.zoom + (a < .8 ? 1.6 : 1); c.position.copy(this.vis).addScaledVector(dir, d); c.lookAt(this.vis); c.updateMatrixWorld();
  }
  etiquettes() {
    const v = this.tmp ||= new V(); for (const w in this.gens) { const g = this.gens[w]; v.set(g.x, 1.56, g.z); pin(this.noms[w], v, this.camera); if (g.b) { v.y = 1.86; pin(g.b, v, this.camera); } }
    const L = this.loupe > 0 && !this.vue ? this.P.objets.filter((o) => this.G.get(o.id).visible && (this.appel ? o.id === this.appel : o.pet && !this.P.a('e-enquete') || this.P.regle(o.id) && !(this.P.regle(o.id).dit && !this.P.utile(o.id)))) : []; this.pt ||= new Map(); for (const [k, e] of this.pt) if (!L.some((o) => o.id === k)) { e.remove(); this.pt.delete(k); } for (const o of L) { let e = this.pt.get(o.id); if (!e) { e = h(`<div class="ev-pt">${ic('loupe')}<span>${esc(o.n)}</span></div>`); this.pins.append(e); this.pt.set(o.id, e); } const g = this.G.get(o.id); v.copy(g.centre); v.y = g.haut; pin(e, v, this.camera, .08); } this.degager(); if (this.loupe <= 0) this.appel = null;
  }
  /** deux noms qui se chevauchent : on n'en garde qu'un */
  degager() { if (this.pt.size && (this.dg = (this.dg || 0) + 1) % 12 === 1) { const L = [...this.pt.values()].map((e) => e.firstElementChild.getBoundingClientRect()); for (const [i, e] of [...this.pt.values()].entries()) { const t = e.lastElementChild, r = t.getBoundingClientRect(); t.style.visibility = r.left < 2 || r.right > innerWidth - 2 || L.some((q, j) => j !== i && r.left < q.right + 3 && r.right > q.left - 3 && r.top < q.bottom && r.bottom > q.top) ? 'hidden' : (L.push(r), ''); } } }
  start() {
    const { S, c } = this, w = this.carte(S.n, `<p class="ev-mot">${esc(this.repris ? 'Vous reprenez là où vous en étiez. Votre sac et vos découvertes sont toujours là.' : S.intro)}</p><p class="ev-note">Touche un objet pour l’examiner. Glisse pour tourner la salle, pince pour zoomer.${c.solo ? '' : ' Vous n’avez pas toujours les mêmes indices : racontez-vous ce que vous voyez !'}</p><button type="button" class="b full" data-x>C’est parti</button>`); w.debut = true; this.on = true;
  }
  dispose() { this.garder(); this.fermer(); clearTimeout(this.td); for (const g of Object.values(this.gens)) { clearTimeout(g.tb); g.ch.dispose?.(); } for (const g of this.G.values()) g.pet?.dispose(); const cv = this.c.host; cv.removeEventListener('pointerdown', this.dn); cv.removeEventListener('wheel', this.wh); removeEventListener('pointermove', this.mv); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); this.el.remove(); disposeTree(this.scene); }
}
function create(c) { const E = new Evasion(c); return { view: E.view, start: () => E.start(), dispose: () => E.dispose(), test: E }; }
export default { id: 'evasion', titre: 'Escape game', court: 'Six salles à fouiller, des énigmes à résoudre à deux.', regle: 'Choisissez une salle. Fouillez, résolvez les énigmes et sortez avant quinze minutes. Les codes changent à chaque partie.', aide: '', direct: true, seul: 'Jouer sans attendre',
  avant: (r) => { const k = choix(), s = r.app.store; return `<div class="ev-salles" role="group" aria-label="Salle">${IDS.map((i) => { const e = Math.max(num(s.get('scores', `ev-${i}:a`)?.et), num(s.get('scores', `ev-${i}:b`)?.et)); return `<button type="button" data-x="${i}" aria-pressed="${i === k}" style="--c:${SALLES[i].f}">${signe(ICONE[i], '#2b2350', 30)}<b>${esc(SALLES[i].n)}</b><small>${e ? `<i aria-label="${e} étoiles">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</i>` : esc(SALLES[i].genre)}</small></button>`; }).join('')}</div>${gardee(k) ? '<button type="button" class="lien" data-x="!zero">Partie en cours gardée. Repartir de zéro ?</button>' : ''}`; },
  onextra(r, x) { if (x === '!zero') mem.set('ev-' + choix(), null); else mem.set('ev-salle', x); r.showLobby(); },
  /** la salle choisie voyage dans la graine ; une partie gardée reprend la sienne */
  graine() { const k = choix(), g = gardee(k); return g && salleDe(g.g) === k ? g.g : Math.floor(Math.random() * 1.5e8) * IDS.length + IDS.indexOf(k); },
  f: '#a78bfa', o: '#3a2a7a', ciel: 'linear-gradient(#2a1f5c,#6a4aa8)', create };
