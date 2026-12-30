// Le mot du jour, à l'écran : grille, clavier, et la grille colorée de l'autre.
import { h, $, $$, ic, esc, put, toast, hearts } from '../ui/dom.js';
import { sfx, buzz } from '../ui/sfx.js';
import { iso } from '../dates.js';
import { mem } from '../store/base.js';
import { LONG, ESSAIS, simple, motDu, accepte, juge, cle, essais, fini, serie, carres } from '../mot.js';

const LANG = { fr: 'Français', en: 'English' }, CLAV = { fr: ['azertyuiop', 'qsdfghjklm', '>wxcvbn<'], en: ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'] };
const DIT = { fr: ['Incroyable !', 'Génial !', 'Superbe !', 'Bien joué !', 'Ouf, trouvé !', 'De justesse !'], en: ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great!', 'Phew!'] };
export class Mot {
  constructor(app) { this.app = app; this.s = app.store; this.l = mem.get('langue-mot', 'fr') === 'en' ? 'en' : 'fr'; this.s.watch('mot', () => { if (this.el) this.autre(); }); addEventListener('keydown', (e) => this.touche(e)); }
  /** ce que montre la carte dans l'onglet Jeux */
  etat() {
    const s = this.s, j = iso(), un = (w) => ['fr', 'en'].map((l) => { const r = s.get('mot', cle(j, l, w)), g = essais(r); return `<span class="ej ${r?.ok ? 'ok' : r?.fin ? 'non' : ''}">${l.toUpperCase()} ${r?.ok ? `${g.length}/${ESSAIS}` : r?.fin ? 'X' : g.length ? `${g.length}…` : '–'}</span>`; }).join('');
    const n = serie(s, s.me);
    return `<button class="motj" data-mot><span class="cubes" aria-hidden="true"><i>M</i><i class="u">O</i><i class="d">T</i></span><span class="grow"><h2>Mot du jour</h2><p>Cinq lettres, six essais, le même mot pour vous deux.</p><span class="mj"><span>${esc(this.app.name(s.me))} ${un(s.me)}</span>${this.app.partner ? `<span>${esc(this.app.name(s.other))} ${un(s.other)}</span>` : ''}</span></span>${n > 1 ? `<span class="score num">${n} jours de suite</span>` : ''}</button>`;
  }
  async ouvrir(l = this.l) {
    if (this.el || this.ouvre) return; this.ouvre = true;
    try { this.D ||= await import('../data/motdujour.js'); } catch { this.ouvre = false; return toast('Les mots n’ont pas pu se charger. Vérifie ta connexion.'); } this.ouvre = false;
    this.el = h(`<div id="mdj" role="dialog" aria-modal="true" aria-label="Mot du jour"><header><button class="ib" data-q aria-label="Fermer">${ic('x')}</button><h2 class="grow">Mot du jour</h2><div class="ap-mode">${Object.entries(LANG).map(([k, t]) => `<button data-lang="${k}">${t}</button>`).join('')}</div></header><div class="mdjc"><div class="mg"><p class="dit" role="status" aria-live="polite"></p><div class="grille"></div></div><div class="md"><div data-a></div><div class="clavier-m"></div><div data-fin class="col"></div></div></div></div>`);
    document.body.append(this.el); this.el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('q' in d) this.fermer(); else if (d.lang) { sfx('tap'); this.langue(d.lang); } else if (d.k) this.taper(d.k); else if ('env' in d) this.raconter(b); };
    this.langue(l);
  }
  fermer() { this.el?.remove(); this.el = null; clearInterval(this.tic); sfx('tap'); const v = this.app.views[this.app.tab]; v.show?.(); }
  langue(l) {
    this.l = l; mem.set('langue-mot', l); this.jour = iso(); this.mot = simple(this.vrai = motDu(this.jour, l, this.D.JOUR)); this.cur = ''; this.g = essais(this.s.get('mot', cle(this.jour, l, this.s.me)));
    $$('[data-lang]', this.el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === l));
    $('.grille', this.el).innerHTML = Array.from({ length: ESSAIS }, () => `<div>${'<i></i>'.repeat(LONG)}</div>`).join('');
    $('.clavier-m', this.el).innerHTML = CLAV[l].map((r) => `<div>${[...r].map((c) => c === '>' ? `<button class="gr" data-k="Enter">${l === 'fr' ? 'Valider' : 'Enter'}</button>` : c === '<' ? `<button class="gr" data-k="Backspace" aria-label="${l === 'fr' ? 'Effacer' : 'Delete'}">${ic('efface')}</button>` : `<button data-k="${c}">${c}</button>`).join('')}</div>`).join('');
    this.dire(this.g.length ? '' : l === 'fr' ? 'Les accents ne comptent pas.' : 'Guess today’s English word.'); this.peindre(); this.autre();
  }
  dire(t, fort) { const p = $('.dit', this.el); p.textContent = t; p.classList.toggle('fort', !!fort); }
  peindre(anime = -1) {
    const R = $$('.grille>div', this.el), k = {};
    R.forEach((r, i) => { const e = this.g[i], v = e && juge(e, this.mot), t = e || (i === this.g.length ? this.cur : ''); [...r.children].forEach((c, n) => { c.textContent = t[n] || ''; c.className = v ? 'v' + v[n] + (i === anime ? ' tourne' : '') : t[n] ? 'plein' : ''; c.style.animationDelay = i === anime ? n * .12 + 's' : ''; if (v) c.setAttribute('aria-label', `${t[n]}, ${['absente', 'ailleurs', 'bien placée'][v[n]]}`); else c.removeAttribute('aria-label'); }); if (e) v.forEach((x, n) => { k[e[n]] = Math.max(k[e[n]] ?? 0, x); }); });
    $$('[data-k]', this.el).forEach((b) => { const x = k[b.dataset.k]; if (b.dataset.k.length === 1) b.className = x === undefined ? '' : 'v' + x; });
    const f = fini(this.g, this.mot), z = $('[data-fin]', this.el); $('.clavier-m', this.el).hidden = !!f; clearInterval(this.tic);
    if (!f) return z.replaceChildren();
    const n = serie(this.s, this.s.me, this.jour), fr = this.l === 'fr', autre = fr ? 'en' : 'fr', reste = !fini(essais(this.s.get('mot', cle(this.jour, autre, this.s.me))), simple(motDu(this.jour, autre, this.D.JOUR)));
    z.innerHTML = `<p class="c">${f === 'perdu' ? 'Le mot était' : 'Bravo, c’était'} <b class="rep-m">${esc(this.vrai)}</b></p>${n > 1 ? `<p class="c dim">${n} jours de suite, continue !</p>` : ''}${this.app.partner ? `<button class="b full" data-env>${ic('envoyer')}Envoyer mon résultat</button>` : ''}${reste ? `<button class="b n full" data-lang="${autre}">Jouer en ${fr ? 'anglais' : 'français'}</button>` : ''}<p class="c dim sm">Prochain mot dans <span class="num" data-h></span></p>`;
    const tic = () => { if (iso() !== this.jour) return this.langue(this.l); const d = new Date(), m = Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 60000); $('[data-h]', z).textContent = m > 59 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; }; tic(); this.tic = setInterval(tic, 15000);
  }
  /** la grille de l'autre : des couleurs seulement, les lettres se dévoilent quand on a fini aussi */
  autre() {
    const z = $('[data-a]', this.el), s = this.s; if (!this.app.partner) return put(z, ''); const r = s.get('mot', cle(this.jour, this.l, s.other)), g = essais(r), f = fini(g, this.mot), vu = !!fini(this.g, this.mot), n = esc(this.app.name(s.other));
    put(z, `<div class="lui"><span>${n} ${f === 'gagne' ? `a trouvé en ${g.length}` : f ? 'n’a pas trouvé' : g.length ? 'cherche encore' : 'n’a pas commencé'}</span>${g.length ? `<div class="mini ${vu ? 'lisible' : ''}">${g.map((e) => `<div>${juge(e, this.mot).map((x, i) => `<i class="v${x}">${vu ? e[i] : ''}</i>`).join('')}</div>`).join('')}</div>` : ''}</div>`);
  }
  touche(e) { if (!this.el || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') return this.fermer(); const k = e.key === 'Enter' || e.key === 'Backspace' ? e.key : simple(e.key); if (e.key === 'Enter' && document.activeElement?.matches('#mdj header button,#mdj [data-fin] button')) return; if (k === 'Enter' || k === 'Backspace' || /^[a-z]$/.test(k)) { e.preventDefault(); this.taper(k); } }
  taper(k) {
    if (iso() !== this.jour) { this.langue(this.l); return toast('Un nouveau mot vient d’arriver.'); }
    if (fini(this.g, this.mot)) return; const fr = this.l === 'fr';
    if (k === 'Backspace') { this.cur = this.cur.slice(0, -1); sfx('tac'); } else if (k.length === 1) { if (this.cur.length >= LONG) return; this.cur += k; sfx('tap'); buzz(6); }
    else {
      const non = (t) => { this.dire(t, 1); sfx('rate'); buzz([30, 30, 30]); const r = $$('.grille>div', this.el)[this.g.length]; r.classList.remove('non'); void r.offsetWidth; r.classList.add('non'); };
      if (this.cur.length < LONG) return non(fr ? 'Il manque des lettres.' : 'Not enough letters.'); if (this.g.includes(this.cur)) return non(fr ? 'Déjà essayé.' : 'Already tried.'); if (!accepte(this.cur, this.l, this.D)) return non(fr ? 'Je ne connais pas ce mot.' : 'Not in word list.');
      this.g = [...this.g, this.cur]; this.cur = ''; const f = fini(this.g, this.mot), i = this.g.length - 1;
      this.s.put('mot', cle(this.jour, this.l, this.s.me), { g: this.g, ...(f ? { fin: true, ok: f === 'gagne' } : {}), t: this.s.now() }, f ? 'mot' : undefined);
      this.dire(''); this.peindre(i); this.autre(); sfx('pose');
      const l = this.l; if (f) setTimeout(() => { const ici = this.el && this.l === l; if (f === 'gagne') { sfx('gagne'); hearts(36); this.app.earn(Math.max(5, 35 - i * 5), 'Mot du jour trouvé !'); if (ici) this.dire(DIT[l][i], 1); } else { sfx('perdu'); if (ici) this.dire(fr ? 'Ce sera pour demain.' : 'Better luck tomorrow.', 1); } }, 700);
      return;
    }
    this.dire(''); this.peindre();
  }
  raconter(b) { const g = this.g, ok = g.includes(this.mot); this.s.add('msgs', { text: `Mot du jour (${LANG[this.l].toLowerCase()}) : ${ok ? g.length : 'X'}/${ESSAIS}\n${carres(g, this.mot)}` }, 'message'); b.disabled = true; sfx('envoi'); toast('Résultat envoyé, sans dévoiler le mot.'); }
}
