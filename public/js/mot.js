// Les règles du mot du jour : le même mot pour vous deux, un nouveau chaque jour, en français et en anglais.
import { iso, days, plus } from './dates.js';
export const LONG = 5, ESSAIS = 6;
export const simple = (t) => String(t).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const rang = (jour, n) => ((days('2026-01-01', jour) % n) + n) % n;
/** le mot avec ses accents */
export const motDu = (jour, l, JOUR) => { const L = JOUR[l].split(' '); return L[rang(jour, L.length)]; };
export function accepte(m, l, { JOUR, TOUS }) { const T = TOUS[l]; for (let i = 0; i < T.length; i += LONG) if (T.startsWith(m, i)) return true; return JOUR[l].split(' ').some((x) => simple(x) === m); }
/** 2 : bien placée, 1 : ailleurs, 0 : absente ; une lettre du mot ne sert qu'une fois */
export function juge(essai, mot) {
  const r = Array(LONG).fill(0), reste = {}; for (let i = 0; i < LONG; i++) if (essai[i] === mot[i]) r[i] = 2; else reste[mot[i]] = (reste[mot[i]] || 0) + 1;
  for (let i = 0; i < LONG; i++) if (!r[i] && reste[essai[i]] > 0) { r[i] = 1; reste[essai[i]]--; } return r;
}
export const cle = (jour, l, who) => `${jour}:${l}:${who}`;
export const essais = (r) => (Array.isArray(r?.g) ? r.g : []).filter((x) => typeof x === 'string' && /^[a-z]{5}$/.test(x)).slice(0, ESSAIS);
export const fini = (g, mot) => g.includes(mot) ? 'gagne' : g.length >= ESSAIS ? 'perdu' : '';
/** jours d'affilée où cette personne a trouvé un mot, dans l'une ou l'autre langue ; aujourd'hui peut encore manquer */
export function serie(s, who, jour = iso()) { const ok = (j) => ['fr', 'en'].some((l) => s.get('mot', cle(j, l, who))?.ok); let n = 0, j = ok(jour) ? jour : plus(jour, -1); while (ok(j)) { n++; j = plus(j, -1); } return n; }
export const carres = (g, mot) => g.map((e) => juge(e, mot).map((x) => ['⬛', '🟨', '🟩'][x]).join('')).join('\n');
