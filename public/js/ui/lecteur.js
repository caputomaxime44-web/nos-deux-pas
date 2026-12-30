// Le lecteur de musique des jeux. L'iPhone est capricieux : un son ne part qu'après un toucher, et le mode silencieux coupe
// les sons fabriqués par la page. On télécharge donc le morceau, on le joue par la sortie déjà ouverte des petits bruits,
// et un silence en boucle dans un vrai lecteur dit au téléphone « c'est de la musique ». Si ça bloque, l'autre voie prend le relais.
import { contexte } from './sfx.js';

let veille = null, secours = null, sortie = null, oreille = null, onde = null, ouvert = false, voie = 1;
let cours = null;                                    // { url, src, depart, decalage, tampon, r }
const bruts = new Map(), clairs = new Map();
/** petit fichier de silence, en vrai son : certains iPhone refusent un fichier vide */
function silence() { const n = 8000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), t = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }; t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }
const session = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };
const reveil = async () => { const ac = contexte(); if (!ac) return false; if (ac.state !== 'running') { try { await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 700))]); } catch {} } return ac.state === 'running'; };
/** à appeler dans un toucher : ouvre les deux voies */
export function ouvrir() {
  ouvert = true; session('playback'); const ac = contexte(); if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  if (ac && !sortie) { sortie = ac.createGain(); oreille = ac.createAnalyser(); oreille.fftSize = 256; onde = new Uint8Array(oreille.frequencyBinCount); sortie.connect(oreille); oreille.connect(ac.destination); }
  if (!veille) { veille = new Audio(silence()); veille.loop = true; veille.setAttribute('playsinline', ''); secours = new Audio(); secours.preload = 'auto'; secours.src = veille.src; const p = secours.play(); p?.then(() => { if (!cours) secours.pause(); }).catch(() => {}); }
  if (veille.paused) veille.play().catch(() => {});
}
export function fermer() { couper(); ouvert = false; cours = null; bruts.clear(); clairs.clear(); try { veille?.pause(); } catch {} session('auto'); }
/** télécharge un morceau d'avance */
export function charger(url) {
  if (!bruts.has(url)) { const p = (async () => { for (let i = 0; ; i++) { try { const c = new AbortController(), m = setTimeout(() => c.abort(), 9000), a = await fetch(url, { signal: c.signal, credentials: 'omit' }); if (!a.ok) throw new Error('son ' + a.status); const b = await a.arrayBuffer(); clearTimeout(m); return b; } catch (e) { if (i) throw e; } } })(); p.catch(() => {}); bruts.set(url, p); }
  return bruts.get(url);
}
/** prêt à partir sans attendre ; on n'en garde que trois, un morceau ouvert pèse lourd */
export function preparer(url) {
  if (!clairs.has(url)) { const p = charger(url).then((b) => new Promise((ok, ko) => { const ac = contexte(); if (!ac) return ko(new Error('pas de sortie')); const q = ac.decodeAudioData(b.slice(0), ok, (e) => ko(e || new Error('illisible'))); q?.catch?.(() => {}); })); p.catch(() => {}); clairs.set(url, p); for (const k of clairs.keys()) { if (clairs.size <= 3) break; if (k !== url && k !== cours?.url) clairs.delete(k); } }
  return clairs.get(url);
}
function couper() { try { cours?.src?.stop(); } catch {} if (cours) cours.src = null; try { secours?.pause(); } catch {} }
function lancer(c, a) { const ac = contexte(), s = ac.createBufferSource(); s.buffer = c.tampon; s.connect(sortie); s.start(0, a % c.tampon.duration); c.src = s; c.depart = ac.currentTime; c.decalage = a; }
/** r : { joue(), bloque(), erreur() } */
export async function jouer(url, r = {}) {
  couper(); const c = cours = { url, r, voie, src: null, tampon: null, decalage: 0 }; volume(1); if (!ouvert) ouvrir(); const encore = () => cours === c;
  if (voie === 1) try { c.tampon = await preparer(url); if (!encore()) return; if (await reveil()) { if (!encore()) return; lancer(c, 0); r.joue?.(); return; } if (encore()) r.bloque?.(); return; } catch { if (!encore()) return; }
  c.voie = 2; let parti = false; secours.onplaying = () => { if (encore() && !parti) { parti = true; r.joue?.(); } }; secours.onerror = () => { if (encore() && !parti) r.erreur?.(); }; secours.src = url; secours.play().catch((e) => { if (encore() && e.name !== 'AbortError') r.bloque?.(); }); setTimeout(() => { if (encore() && !parti) r.bloque?.(); }, 3500);
}
/** dans un toucher : relance ce qui devait jouer ; autre = passer par l'autre voie */
export function relancer(autre = false) { ouvrir(); if (!cours) return; if (autre) voie = 3 - voie; const { url, r } = cours; jouer(url, r); }
export function pause() { if (!cours) return; if (cours.src) { cours.decalage += contexte().currentTime - cours.depart; try { cours.src.stop(); } catch {} cours.src = null; cours.arret = 1; } else if (cours.voie === 2) secours.pause(); }
export async function reprendre() { const c = cours; if (!c) return; if (veille?.paused) veille.play().catch(() => {}); if (c.voie === 2) return secours.play().catch(() => c.r.bloque?.()); if (!c.arret || c.src) return; c.arret = 0; if (await reveil()) { if (cours === c && !c.src) lancer(c, c.decalage); } else c.r.bloque?.(); }
export function volume(v) { if (sortie) sortie.gain.value = v; if (secours) secours.volume = v; }
/** force du son entendu à cet instant, de 0 à 1 (inconnue par la voie de secours) */
export function niveau() { if (!cours?.src || !oreille) return cours?.voie === 2 && !secours.paused ? .5 : 0; oreille.getByteTimeDomainData(onde); let s = 0; for (const x of onde) s += (x - 128) ** 2; return Math.min(1, Math.sqrt(s / onde.length) / 40); }
export const etat = () => ({ voie: cours?.voie, joue: !!cours?.src || cours?.voie === 2 && !secours.paused, sortie: contexte()?.state, niveau: niveau() });
/** petit air pour vérifier que le téléphone laisse passer le son */
export async function essai() {
  ouvrir(); if (!await reveil()) return false; const ac = contexte(); volume(1); [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .2; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.45, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g); g.connect(sortie); o.start(t); o.stop(t + .55); }); return true;
}
