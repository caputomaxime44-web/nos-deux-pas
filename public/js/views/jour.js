// Les cartes « la journée » de l'accueil et leurs fenêtres : endroits, pas, musique, reels, et les guides de réglage.
import { LOCALE } from '../langue.js';
import { h, $, $$, ic, esc, put, sheet, toast, ask, hearts } from '../ui/dom.js';
import { sfx } from '../ui/sfx.js';
import { iso, days, parse, long } from '../dates.js';
import { km } from '../three/globe.js';
import { portraitAvec } from '../three/portraits.js';
import { country } from '../ui/ville.js';
import { INFOS, ENDROITS, BUT, PAS_KM, Relais, Ecoute, ou, aller, retenus, retenir, oublier, reperer, reel, chanson, pas, but, aujourdhui, noter, semaine, chemin, lecteur, chercher } from '../jour.js';

const heure = (t) => new Date(t).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
const nb = (n) => n.toLocaleString(LOCALE);
const ilya = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 2 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const quand = (t) => iso(new Date(t)) === iso() ? heure(t) : days(iso(new Date(t)), iso()) === 1 ? 'hier' : long(iso(new Date(t)), { day: 'numeric', month: 'short' });
const lien = (u, t, c = 'b') => `<a class="${c}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const SVC = { spotify: 'Spotify', deezer: 'Deezer' };
const REP = ['Mdr', 'Trop mignon', 'On le fait !', 'C’est nous', 'J’adore'];
const copier = async (t) => { try { await navigator.clipboard.writeText(t); toast('Copié.'); return true; } catch { return false; } };
const coller = async () => { try { return await navigator.clipboard.readText(); } catch { return null; } };

export class Jour {
  constructor(app) {
    this.app = app; this.s = app.store; this.relais = new Relais(app); this.ecoute = new Ecoute(app); this.ecoute.on(() => this.peindre());
    this.s.watch(['ou', 'pas', 'reels', 'musique', 'chansons', 'people', 'couple'], () => { this.gagner(); this.peindre(); });
    this.reprise = () => { if (document.hidden) return; if (Date.now() - (this.vu || 0) > 240e3) { this.vu = Date.now(); reperer(this.s); this.relais.tirer?.(); } this.ecoute.tirer(); };
    document.addEventListener('visibilitychange', this.reprise); setTimeout(this.reprise, 2500);
  }
  nom(w) { return esc(this.app.name(w)); }
  get svc() { return this.s.get('musique', this.s.me)?.svc || ''; }
  /** objectif atteint : dix cœurs, une fois par jour, comptés sur l'appareil de la personne */
  gagner() {
    const s = this.s, k = `${iso()}:${s.me}`, r = s.get('pas', k); if (!r || r.ok || pas(s, s.me, iso()) < but(s, s.me)) return;
    s.patch('pas', k, { ok: true }); this.app.earn(10, 'Objectif de pas atteint, bravo !'); hearts(20); sfx('gagne');
  }
  // ── les cartes de l'accueil ──
  monter(el) { this.el = el; el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; sfx('tap'); if ('lieu' in d) this.lieux(); else if ('autre' in d) this.lieuAutre(); else if ('pas' in d) this.pas(); else if ('mus' in d) this.musique(); else if ('reel' in d) this.voir(d.reel); else if ('plus' in d) this.ajouter(); else if ('reels' in d) this.reels(); }; this.peindre(); }
  peindre() {
    if (!this.el || this.app.tab !== 'accueil') return; const { s, app } = this, moi = s.me, lui = s.other, deux = app.partner ? [moi, lui] : [moi];
    const place = (w) => { const o = ou(s, w), m = w === moi; return `<button class="ici" ${m ? 'data-lieu' : 'data-autre'}><span class="rond p${w}">${ic(o ? o.i : 'repere')}</span><span class="grow"><b>${this.nom(w)}</b><span>${o ? o.t : m ? 'Où es-tu ?' : 'Pas indiqué'}</span>${o ? `<small>depuis ${heure(o.depuis)}</small>` : ''}</span></button>`; };
    put($('[data-ici]', this.el), `<div class="card icis">${deux.map(place).join('')}</div>`);
    const c = app.couple, A = s.get('people', 'a')?.city, B = s.get('people', 'b')?.city, d = A && B && !c.together ? km(A, B) : 0, fait = chemin(s, c.apart), tot = deux.reduce((n, w) => n + pas(s, w, aujourdhui(app, w)), 0);
    const lp = (w) => { const n = pas(s, w, aujourdhui(app, w)), g = but(s, w); return `<div class="lp"><p><span>${this.nom(w)}</span><b class="num">${n ? nb(n) : '–'}${n >= g ? ic('etoile') : ''}</b></p><div class="barre p"><i class="p${w}" style="width:${Math.min(100, n / g * 100)}%"></i></div></div>`; };
    put($('[data-pasj]', this.el), `<button class="card pasj" data-pas><span class="tj">${ic('chaussure')}<span class="grow">Nos pas aujourd’hui</span>${ic('jouer', 'dim')}</span>${deux.map(lp).join('')}<span class="sm dim">${d > 3 && fait > 0 ? `En marchant l’un vers l’autre, vous auriez fait ${fait < 10 ? fait.toFixed(1).replace('.', ',') : nb(Math.round(fait))} km sur ${nb(Math.round(d))}.` : tot ? `${(tot * PAS_KM).toFixed(1).replace('.', ',')} km à vous deux.` : 'Touche pour noter tes pas ou les compter tout seuls.'}</span></button>`);
    put($('[data-musj]', this.el), `<button class="card musj" data-mus><span class="tj">${ic('note')}<span class="grow">On écoute</span>${ic('jouer', 'dim')}</span>${deux.map((w) => this.ligneMusique(w)).join('')}</button>`);
    const R = s.all('reels').filter((r) => reel(r.u)).sort((a, b) => b.t - a.t), auj = R.filter((r) => iso(new Date(r.t)) === iso()), neufs = R.filter((r) => r.by !== moi && !r.vu), mont = [...new Set([...neufs, ...auj])].slice(0, 12);
    put($('[data-reelj]', this.el), `<div class="card reelj"><span class="tj">${ic('reel')}<span class="grow">Reels du jour</span>${R.length ? '<button class="lien" data-reels>Tous</button>' : ''}</span><div class="bande"><button class="tuile plus" data-plus>${ic('plus')}<span>Ajouter</span></button>${mont.map((r) => this.tuile(r)).join('')}${mont.length ? '' : '<p class="dim sm">Colle un lien Instagram, vous le regardez chacun quand vous voulez.</p>'}</div></div>`);
  }
  tuile(r) { return `<button class="tuile p${r.by === 'a' ? 'a' : 'b'}" data-reel="${esc(r.id)}">${ic('jouer')}<span>${r.by === this.s.me ? 'De toi' : 'De ' + this.nom(r.by)}<small>${quand(r.t)}</small></span>${r.by !== this.s.me && !r.vu ? '<i aria-label="Nouveau"></i>' : r.rep ? `<em>${esc(r.rep)}</em>` : ''}</button>`; }
  ligneMusique(w) {
    const s = this.s, e = this.ecoute.etat[w], m = s.get('musique', w), ch = s.all('chansons').filter((c) => c.by === w).at(-1);
    const l = (img, t, a, st, now) => `<div class="lm"><span class="poch">${img ? `<img alt="" src="${esc(img)}" referrerpolicy="no-referrer">` : ic('note')}</span><span class="grow"><small>${this.nom(w)}${st ? ', ' + st : ''}</small><b translate="no">${esc(t)}</b>${a ? `<span translate="no">${esc(a)}</span>` : ''}</span>${now ? '<span class="egal" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</div>`;
    if (e?.titre && !(ch && ch.t > (e.t || Infinity))) return l(e.img, e.titre, e.art, e.now ? 'en ce moment' : e.t ? ilya(s.now() - e.t) : '', e.now);
    if (ch) return l('', ch.titre || `Un lien ${SVC[ch.s] || ''}`, ch.art, 'à faire écouter, ' + quand(ch.t));
    return l('', e?.err ? `Musique : ${e.err}` : m?.lfm ? 'Rien pour l’instant' : w === s.me ? 'Partage un morceau' : 'Rien de partagé', '');
  }

  // ── où je suis ──
  lieux() {
    const { s, app } = this, look = app.look(s.me), ici = ou(s, s.me), w = sheet(`<h2>Où es-tu ?</h2><p class="dim">${app.partner ? this.nom(s.other) : 'Ta moitié'} verra ton personnage avec l’accessoire qui va avec. Seul le nom de l’endroit est partagé, jamais ta position.</p><div class="vign lieuxv">${ENDROITS.map((l) => `<button data-l="${l}" class="${ici?.l === l ? 'oui' : ''}"><img alt="" width="78" height="78">${INFOS[l].t}</button>`).join('')}</div><div data-suite class="col"></div>`);
    let vivant = true; w.el.closest('dialog').addEventListener('close', () => { vivant = false; });
    // un portrait à la fois : la fenêtre s'ouvre tout de suite, même sur un petit téléphone
    const im = $$('[data-l]', w.el); (function suite(i) { if (!vivant || i >= im.length) return; const o = INFOS[im[i].dataset.l]; try { $('img', im[i]).src = portraitAvec(look, o.p || 'coucou', o.f || 'joie', o.o); } catch {} setTimeout(() => suite(i + 1), 16); })(0);
    const suite = () => {
      const o = ou(s, s.me), L = retenus(), z = $('[data-suite]', w.el); $$('[data-l]', w.el).forEach((b) => b.classList.toggle('oui', b.dataset.l === o?.l));
      z.innerHTML = `${o ? `<button class="b full" data-ret>${ic('repere')}Reconnaître cet endroit</button><p class="sm dim">Quand tu ouvriras l’application ici, elle affichera « ${o.t} » toute seule. Tes coordonnées restent sur cet appareil.</p><button class="b n full" data-non>Je n’y suis plus</button>` : ''}
        ${L.length ? `<div><p class="lab">Endroits reconnus sur cet appareil</p>${L.map((x, i) => `<div class="ligne">${ic(INFOS[x.l].i)}<span class="grow">${INFOS[x.l].t}</span><button class="ib dim" data-ou="${i}" aria-label="Oublier">${ic('x')}</button></div>`).join('')}</div>` : ''}${s.kind === 'serveur' ? `<button class="ligne" data-guide>${ic('idee')}<span class="grow">Le faire sans ouvrir l’application</span></button>` : ''}`;
    }; suite();
    w.el.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.l) { aller(s, d.l); sfx('pop'); suite(); $('[data-suite]', w.el).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      else if ('non' in d) { aller(s, ''); suite(); sfx('tap'); } else if ('ou' in d) { oublier(+d.ou); suite(); } else if ('guide' in d) { w.close(); this.guide('lieux'); }
      else if ('ret' in d) { const o = ou(s, s.me); if (!o) return suite(); b.disabled = true; try { await retenir(o.l); suite(); toast(`C’est retenu : ${o.t}.`); sfx('bien'); $('[data-suite] .lab', w.el)?.scrollIntoView({ block: 'nearest' }); } catch (er) { b.disabled = false; b.nextElementSibling.textContent = er?.code === 1 ? 'Le téléphone refuse la position. Autorise-la pour ce site dans ses réglages, puis réessaie.' : 'Position introuvable. Réessaie près d’une fenêtre.'; } }
    });
  }
  lieuAutre() { const o = ou(this.s, this.s.other), n = this.app.name(this.s.other); toast(o ? `${n} : ${o.t}, depuis ${heure(o.depuis)}.` : `${n} n’a pas dit où.`); }

  // ── les pas ──
  pas(sel = iso()) {
    const { s, app } = this, moi = s.me, W = app.partner ? [moi, s.other] : [moi], w = sheet(`<h2>Nos pas</h2><div data-g></div><form class="col"><label class="f"><span data-q></span><input id="p-n" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="8432"></label><p class="err" role="alert"></p><button class="b full">Enregistrer</button></form>${s.kind === 'serveur' ? `<button class="ligne" data-guide>${ic('idee')}<span class="grow">Les compter tout seuls</span></button>` : ''}<label class="ligne" for="p-b">${ic('etoile')}<span class="grow">Mon objectif par jour</span><select id="p-b" style="width:auto">${[4000, 6000, 8000, 10000, 12000, 15000].map((n) => `<option value="${n}" ${n === but(s, moi) ? 'selected' : ''}>${nb(n)}</option>`).join('')}</select></label>`);
    const dessine = () => {
      const S = semaine(s), mx = Math.max(but(s, moi), ...S.flatMap((x) => [x.a, x.b])), j = S.find((x) => x.j === sel) || S[6]; sel = j.j;
      const tot = (q) => S.reduce((n, x) => n + x[q], 0), nomj = (x) => x === iso() ? 'Aujourd’hui' : parse(x).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric' }).replace(/^./, (c) => c.toUpperCase());
      put($('[data-g]', w.el), `<p class="t" style="font-size:19px">${nomj(sel)}</p><div class="legende">${W.map((q) => `<span><i class="p${q}"></i>${this.nom(q)} <b class="num">${j[q] ? nb(j[q]) : '–'}</b></span>`).join('')}</div>
        <div class="graphe" role="group" aria-label="Pas des sept derniers jours">${S.map((x) => `<button type="button" data-j="${x.j}" aria-pressed="${x.j === sel}" aria-label="${nomj(x.j)} : ${W.map((q) => `${this.nom(q)} ${x[q]}`).join(', ')}"><span>${W.map((q) => `<i class="p${q}" style="height:${x[q] ? Math.max(3, x[q] / mx * 100) : 0}%"></i>`).join('')}</span><small>${parse(x.j).toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '')}</small></button>`).join('')}</div>
        <p class="sm dim">Sur sept jours : ${W.map((q) => `${this.nom(q)} ${nb(tot(q))}`).join(', ')}, soit ${nb(Math.round(W.reduce((n, q) => n + tot(q), 0) * PAS_KM))} km à ${W.length > 1 ? 'vous deux' : 'pied'}.</p>`);
      $('[data-q]', w.el).textContent = `Mes pas, ${sel === iso() ? 'aujourd’hui' : nomj(sel).toLowerCase()}`; const i = $('#p-n', w.el); if (document.activeElement !== i) i.value = pas(s, moi, sel) || '';
    }; dessine();
    const fin = s.watch('pas', () => { if (w.el.isConnected) dessine(); }); w.el.closest('dialog').addEventListener('close', fin);
    w.el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.dataset.j) { sel = b.dataset.j; document.activeElement?.blur(); dessine(); } else if (b && 'guide' in b.dataset) { w.close(); this.guide('pas'); } });
    $('#p-b', w.el).onchange = (e) => { s.put('pas', 'but:' + moi, { n: +e.target.value }); };
    $('form', w.el).onsubmit = (e) => { e.preventDefault(); const t = $('#p-n', w.el).value.replace(/\D/g, ''), n = +t, er = $('.err', w.el); if (!t || n > 150000) { er.textContent = 'Écris un nombre de pas, par exemple 8432.'; return; } er.textContent = ''; $('#p-n', w.el).blur(); noter(s, n, sel); sfx('bien'); dessine(); };
  }

  // ── les reels ──
  ajouter(texte = '') {
    const x0 = reel(texte), w = sheet(`<h2>Partager un reel</h2><p class="dim">Dans Instagram, touche l’avion en papier puis « Copier le lien ».</p><form class="col"><div class="row"><input id="r-u" class="grow" inputmode="url" autocomplete="off" aria-label="Lien Instagram" placeholder="https://www.instagram.com/reel/…" value="${esc(x0?.u || '')}"><button type="button" class="b n" data-col>Coller</button></div><input id="r-m" maxlength="120" aria-label="Un petit mot" placeholder="Un petit mot (facultatif)"><p class="err" role="alert"></p><button class="b full">${ic('envoyer')}Envoyer</button></form>${this.s.kind === 'serveur' ? `<button class="ligne" data-guide>${ic('idee')}<span class="grow">Partager directement depuis Instagram</span></button>` : ''}`), er = $('.err', w.el);
    $('[data-col]', w.el).onclick = async () => { const t = await coller(); if (t === null) { $('#r-u', w.el).focus(); er.textContent = 'Appuie longuement dans la case, puis « Coller ».'; } else { $('#r-u', w.el).value = reel(t)?.u || t.trim().slice(0, 200); er.textContent = reel(t) ? '' : 'Ce n’est pas un lien Instagram.'; } };
    const g = $('[data-guide]', w.el); if (g) g.onclick = () => { w.close(); this.guide('reels'); };
    $('form', w.el).onsubmit = (e) => { e.preventDefault(); const x = reel($('#r-u', w.el).value); if (!x) { er.textContent = 'Il me faut le lien d’un reel Instagram.'; return; } this.s.add('reels', { u: x.u, c: x.c, mot: $('#r-m', w.el).value.trim() }, 'reel'); w.close(); sfx('envoi'); toast('Reel envoyé.'); };
  }
  voir(id) {
    const { s } = this, r = s.get('reels', id), x = r && reel(r.u); if (!x) return; const mien = r.by === s.me; if (!mien && !r.vu) s.patch('reels', id, { vu: s.now() });
    const w = sheet(`<h2>${mien ? 'Ton reel' : `De ${this.nom(r.by)}`}</h2>${r.mot ? `<p translate="no">${esc(r.mot)}</p>` : ''}${x.c ? `<iframe class="reelv" src="${esc(x.u)}embed/" title="Reel Instagram" allow="autoplay; encrypted-media; picture-in-picture; clipboard-write" allowfullscreen></iframe>` : `<p class="dim">Ce lien raccourci ne se lit pas ici, il s’ouvre dans Instagram.</p>`}
      ${mien ? `<p class="dim sm">${r.rep ? `${this.nom(s.other)} : « ${esc(r.rep)} »` : r.vu ? `Vu par ${this.nom(s.other)}, ${quand(r.vu)}.` : 'Pas encore vu.'}</p>` : `<div class="puces">${REP.map((t) => `<button data-r="${esc(t)}" class="${r.rep === t ? 'oui' : ''}">${t}</button>`).join('')}</div>`}<div class="row">${mien ? `<button class="b n" data-x aria-label="Retirer ce reel">${ic('poub')}</button>` : ''}${lien(x.u, 'Ouvrir dans Instagram', 'b grow')}</div>${x.c ? '<p class="dim sm">Rien ne s’affiche ? Le compte est privé ou refuse la lecture ailleurs : ouvre-le dans Instagram.</p>' : ''}`, { cls: 'large' });
    w.el.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r) { const n = $$('[data-r]', w.el); n.forEach((q) => q.classList.toggle('oui', q === b)); s.patch('reels', id, { rep: b.dataset.r }); sfx('pop'); } else if ('x' in b.dataset) { w.close(); if (await ask('Retirer ce reel ?', 'Il disparaîtra pour vous deux.', 'Retirer')) s.del('reels', id); } });
  }
  reels() {
    const L = this.s.all('reels').filter((r) => reel(r.u)).sort((a, b) => b.t - a.t).slice(0, 120), J = new Map(); for (const r of L) { const j = iso(new Date(r.t)); if (!J.has(j)) J.set(j, []); J.get(j).push(r); }
    const w = sheet(`<h2>Tous vos reels</h2>${[...J].map(([j, l]) => `<div><p class="lab">${j === iso() ? 'Aujourd’hui' : long(j, { weekday: 'long', day: 'numeric', month: 'long' })}</p><div class="tuiles">${l.map((r) => this.tuile(r)).join('')}</div></div>`).join('') || '<p class="dim">Aucun reel pour l’instant.</p>'}`);
    w.el.addEventListener('click', (e) => { const b = e.target.closest('[data-reel]'); if (b) { w.close(); this.voir(b.dataset.reel); } });
  }

  // ── la musique ──
  musique(lienDonne = '') {
    const { s, app } = this, W = app.partner ? [s.me, s.other] : [s.me], w = sheet(`<h2>On écoute</h2><div data-e class="col"></div><form class="col"><label class="f"><span>Faire écouter un morceau</span><div class="row"><input id="m-u" class="grow" inputmode="url" autocomplete="off" placeholder="Lien Spotify ou Deezer" value="${esc(lienDonne)}"><button type="button" class="b n" data-col>Coller</button></div></label><p class="err" role="alert"></p><button class="b full" data-env>${ic('envoyer')}Envoyer</button></form><div data-l></div><div><p class="lab">J’écoute sur</p><div class="puces" data-svc>${Object.entries(SVC).map(([k, t]) => `<button data-s="${k}">${t}</button>`).join('')}</div></div><button class="ligne" data-guide>${ic('idee')}<span class="grow">Voir en direct ce que l’autre écoute</span></button>`), er = $('.err', w.el);
    const dessine = () => {
      if (!w.el.isConnected) return; const svc = this.svc;
      put($('[data-e]', w.el), W.map((q) => { const e = this.ecoute.etat[q]; return `<div class="card doux">${this.ligneMusique(q)}${e?.titre ? `<div class="row wrap" style="margin-top:10px">${lien(chercher(svc || 'deezer', `${e.titre} ${e.art}`), `Écouter sur ${SVC[svc || 'deezer']}`, 'b s n')}${q !== s.me ? `<button class="b s" data-aime>${ic('coeur')}J’aime</button>` : ''}</div>` : ''}</div>`; }).join(''));
      const L = s.all('chansons').sort((a, b) => b.t - a.t).slice(0, 12);
      put($('[data-l]', w.el), L.length ? `<p class="lab">À faire écouter</p>${L.map((c) => `<button class="ligne" data-c="${esc(c.id)}">${ic('jouer')}<span class="grow"><b>${esc(c.titre || `Lien ${SVC[c.s] || ''}`)}</b><span class="dim sm" style="display:block">${c.art ? esc(c.art) + ', ' : ''}${c.by === s.me ? 'de toi' : 'de ' + this.nom(c.by)}, ${quand(c.t)}</span></span></button>`).join('')}` : '');
      $$('[data-s]', w.el).forEach((b) => b.classList.toggle('oui', b.dataset.s === svc));
    }; dessine(); this.ecoute.tirer(true);
    const f = () => dessine(); this.ecoute.fns.add(f); const fin = s.watch(['chansons', 'musique'], dessine); w.el.closest('dialog').addEventListener('close', () => { fin(); this.ecoute.fns.delete(f); });
    w.el.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.s) s.patch('musique', s.me, { svc: d.s }); else if (d.c) { w.close(); this.jouer(d.c); } else if ('guide' in d) { w.close(); this.guide('musique'); }
      else if ('col' in d) { const t = await coller(); if (t === null) { $('#m-u', w.el).focus(); er.textContent = 'Appuie longuement dans la case, puis « Coller ».'; } else $('#m-u', w.el).value = t.trim().slice(0, 300); }
      else if ('aime' in d) { const x = this.ecoute.etat[s.other]; if (!x?.titre) return; s.add('msgs', { text: `J’adore ce que tu écoutes : ${x.titre}, ${x.art}` }, 'message'); b.disabled = true; sfx('coeur'); w.close(); toast('Mot doux envoyé dans les messages.'); }
    });
    $('form', w.el).onsubmit = async (e) => {
      e.preventDefault(); const t = $('#m-u', w.el).value, x = chanson(t), b = $('[data-env]', w.el); if (!x) { er.textContent = 'Il me faut un lien Spotify ou Deezer.'; return; } er.textContent = ''; b.disabled = true;
      let r = x.court ? null : { ...x }; if (s.kind === 'serveur') try { const a = await fetch(`/api/morceau/${s.room}?u=${encodeURIComponent(x.u || x.court)}`); if (a.ok) r = await a.json(); } catch {}
      b.disabled = false; if (!r?.c) { er.textContent = 'Ce lien court n’a pas pu être lu. Ouvre-le, puis copie l’adresse complète.'; return; }
      s.add('chansons', { s: r.s, k: r.k, c: r.c, u: r.u, titre: r.t || '', art: r.a || '', ...(r.d ? { d: r.d } : {}) }, 'musique'); $('#m-u', w.el).value = ''; $('#m-u', w.el).blur(); sfx('envoi'); toast('Morceau envoyé.');
    };
    if (lienDonne) $('[data-env]', w.el).focus();
  }
  jouer(id) {
    const { s } = this, c = s.get('chansons', id); if (!c || !SVC[c.s] || !/^\w{1,40}$/.test(c.c) || !/^[a-z]+$/.test(c.k)) return; const l = lecteur(c, this.svc);
    const w = sheet(`<h2>${esc(c.titre || 'À écouter')}</h2><p class="dim">${c.art ? esc(c.art) + ', ' : ''}${c.by === s.me ? 'de toi' : 'de ' + this.nom(c.by)}</p><iframe class="lect" src="${esc(l.embed)}" title="Lecteur ${SVC[l.s]}" allow="autoplay; encrypted-media; clipboard-write; fullscreen"></iframe>${lien(l.u, `Ouvrir dans ${SVC[l.s]}`, 'b full')}${l.autre ? lien(l.autre.u, `Le chercher sur ${SVC[l.autre.s]}`, 'b n full') : ''}${c.by === s.me ? '<button class="lien" data-x>Retirer</button>' : ''}`);
    const x = $('[data-x]', w.el); if (x) x.onclick = () => { w.close(); s.del('chansons', id); };
  }

  /** depuis les réglages : tout ce qui peut se faire tout seul, et de quoi l'arrêter */
  reglages() {
    const { s, relais } = this, r = s.kind === 'serveur', w = sheet(`<h2>Pas, endroits et musique</h2><p class="dim">Rien n’est partagé tant que tu ne l’as pas réglé.</p><div>${r ? `<button class="ligne" data-gu="pas">${ic('chaussure')}<span class="grow">Compter mes pas tout seuls</span></button><button class="ligne" data-gu="lieux">${ic('repere')}<span class="grow">Dire où je suis tout seul</span></button><button class="ligne" data-gu="reels">${ic('reel')}<span class="grow">Partager depuis Instagram</span></button>` : ''}<button class="ligne" data-gu="musique">${ic('note')}<span class="grow">Montrer ce que j’écoute</span></button></div>${r && relais.cle ? '<button class="b n full" data-coupe>Couper mon adresse secrète</button>' : ''}`);
    w.el.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.gu) { w.close(); this.guide(b.dataset.gu); } else if ('coupe' in b.dataset) { w.close(); if (await ask('Couper l’adresse ?', 'Tes raccourcis n’enverront plus rien. Ce qui attendait sur le serveur est effacé.', 'Couper')) { relais.couper(); toast('C’est coupé.'); } } });
  }
  // ── les guides : ce qui se règle une fois sur le téléphone ──
  guide(quoi) {
    const { s, relais } = this, apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent), li = (l) => `<ol class="etapes">${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
    const adr = (suite, nom) => `<button class="b n s copie" data-copie="${esc(relais.adresse() + suite)}">${ic('copie')}${nom}</button>`;
    const secret = `<p class="sm dim">Cette adresse est secrète et n’appartient qu’à toi. Notre petit serveur voit ce qu’elle reçoit (un nombre de pas, un nom d’endroit, un lien), sans ton prénom. Les messages et photos restent chiffrés.</p><button class="lien" data-neuf>Changer d’adresse</button>`;
    const T = {
      pas: () => ['Compter les pas tout seuls', `<div class="card doux col"><h3>Avec une petite appli (Android et iPhone)</h3>${li([`Installe ${lien('https://play.google.com/store/apps/details?id=com.hcwebhook.app', 'HC Webhook sur Android', 'lk')} ou ${lien('https://apps.apple.com/app/health-webhook/id6763619597', 'Health Webhook sur iPhone', 'lk')} (payante sur iPhone, regarde le prix avant). Elle est faite par un développeur indépendant, pas par nous.`, 'Autorise uniquement les pas (« Steps »).', `Ajoute une adresse (« Webhook ») et colle la tienne : ${adr('', 'Copier mon adresse')}`, 'Choisis un envoi toutes les 30 ou 60 minutes, puis enregistre.'])}</div>
        <div class="card doux col"><h3>Sur iPhone, sans rien installer</h3>${li(['Ouvre l’app Raccourcis, onglet Automatisation, puis « + ».', 'Choisis « App », puis une appli que tu ouvres souvent, « Est ouverte », « Exécuter immédiatement ».', 'Ajoute « Rechercher les échantillons de santé » : type Pas, date de début aujourd’hui.', 'Ajoute « Calculer les statistiques » : Somme.', `Ajoute « Obtenir le contenu de l’URL », colle ceci, puis place le résultat juste après : ${adr('&pas=', 'Copier l’adresse des pas')}`])}<p class="sm dim">Le nom des actions change un peu selon la version de l’iPhone.</p></div>${secret}`],
      lieux: () => ['Dire où tu es sans ouvrir l’appli', `<p>Une page web ne peut pas te suivre quand elle est fermée. L’iPhone, lui, sait lancer une action en arrivant quelque part.</p><div class="card doux col"><h3>Sur iPhone</h3>${li(['Raccourcis, onglet Automatisation, « + », puis « Arrivée ».', 'Choisis l’adresse, par exemple ta salle de sport, et « Exécuter immédiatement ».', 'Ajoute « Obtenir le contenu de l’URL » et colle l’adresse de l’endroit, ci-dessous.', `Refais la même chose avec « Départ » : ${adr('&lieu=parti', 'Copier : je suis parti')}`])}<div class="puces">${ENDROITS.map((l) => `<button data-copie="${esc(relais.adresse() + '&lieu=' + l)}">${INFOS[l].t}</button>`).join('')}</div></div><div class="card doux col"><h3>Sur Android</h3><p>Le plus simple est « Reconnaître cet endroit » : l’application te repère dès que tu l’ouvres. Avec une appli d’automatisation comme MacroDroid, utilise les mêmes adresses.</p></div>${secret}`],
      reels: () => ['Partager depuis Instagram', `<div class="card doux col"><h3>Sur Android</h3>${li(['Installe « À deux pas » depuis Chrome : menu, « Ajouter à l’écran d’accueil », « Installer ».', 'Dans Instagram, touche l’avion en papier, « Partager sur… », puis « À deux pas ».'])}</div><div class="card doux col"><h3>Sur iPhone</h3>${li(['Dans Raccourcis, touche « + » et appelle-le « Reel pour nous ».', 'Dans les détails (le « i »), active « Afficher dans la feuille de partage ».', `Ajoute « Obtenir le contenu de l’URL », colle ceci, puis place « Entrée du raccourci » juste après : ${adr('&reel=', 'Copier l’adresse des reels')}`, 'Dans Instagram : avion en papier, « Partager sur… », « Reel pour nous ».'])}</div>${secret}`],
      musique: () => ['La musique en direct', `<p>Spotify et Deezer ne se parlent pas, mais les deux savent remplir le même carnet : Last.fm, gratuit. À faire une fois.</p><div class="card doux col">${li([`Chacun crée un compte sur ${lien('https://www.last.fm/join', 'last.fm', 'lk')}.`, `Avec Spotify : dans Last.fm, ${lien('https://www.last.fm/settings/applications', 'Réglages, Applications', 'lk')}, connecte Spotify.`, `Avec Deezer : sur un navigateur, ouvre ${lien('https://www.deezer.com/account/share', 'deezer.com/account/share', 'lk')} et relie Last.fm.`, `L’un de vous deux demande une clé gratuite sur ${lien('https://www.last.fm/api/account/create', 'cette page', 'lk')} et la colle ici.`])}</div>
        <form class="col"><label class="f"><span>Mon pseudo Last.fm</span><input id="g-u" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(s.get('musique', s.me)?.lfm || '')}"></label><label class="f"><span>La clé (« API key »), une pour vous deux</span><input id="g-k" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(s.get('musique', 'cle')?.k || '')}"></label><p class="err" role="alert"></p><button class="b full">Enregistrer et essayer</button></form><p class="sm dim">Deezer transmet avec un peu de retard, et pas le morceau en cours : tu verras son dernier titre terminé. Un profil Last.fm est public par défaut.</p>`],
    };
    if (quoi !== 'musique' && s.kind !== 'serveur') return toast('Il faut la version en ligne de l’application.');
    const [t, c] = T[quoi](), w = sheet(`<h2>${t}</h2>${c}`); if (apple && quoi !== 'musique') $$('.card', w.el).filter((x) => /iPhone/.test($('h3', x)?.textContent)).reverse().forEach((x) => x.parentNode.insertBefore(x, $('.card', w.el)));
    w.el.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.copie) { if (await copier(b.dataset.copie)) { b.classList.add('oui'); sfx('pop'); } else { const i = h(`<input readonly aria-label="Adresse à copier" value="${esc(b.dataset.copie)}">`); b.after(i); i.focus(); i.select(); } }
      else if ('neuf' in b.dataset) { w.close(); if (await ask('Changer d’adresse ?', 'L’ancienne ne marchera plus : il faudra la remplacer dans tes raccourcis.', 'Changer')) { relais.neuve(); this.guide(quoi); } }
    });
    const f = $('form', w.el); if (f) f.onsubmit = async (e) => {
      e.preventDefault(); const u = $('#g-u', w.el).value.trim(), k = $('#g-k', w.el).value.trim().toLowerCase(), er = $('.err', w.el), b = $('.b.full', f);
      if (!/^[\w-]{2,40}$/.test(u)) { er.textContent = 'Écris ton pseudo Last.fm, sans espace.'; return; } if (k && !/^[0-9a-f]{32}$/.test(k)) { er.textContent = 'La clé fait 32 lettres et chiffres. Prends « API key », pas « Shared secret ».'; return; }
      s.patch('musique', s.me, { lfm: u }); if (k) s.put('musique', 'cle', { k }); if (!this.ecoute.cle) { w.close(); return toast('Pseudo enregistré. Il manque la clé, elle peut être ajoutée par l’un de vous.'); }
      b.disabled = true; const r = await this.ecoute.demande(u, this.ecoute.cle); b.disabled = false; if (r.err) { er.textContent = `Last.fm répond : ${r.err}.`; return; } w.close(); sfx('bien'); toast(r.titre ? `Ça marche : ${r.titre}` : 'Ça marche. Lance un morceau pour le voir apparaître.'); this.ecoute.tirer(true);
    };
  }
  /** ce que le menu « Partager » d'Android nous confie */
  recu(t) { if (reel(t)) this.ajouter(t); else if (chanson(t)) this.musique(/https?:\/\/\S+/.exec(t)[0]); else toast('Je sais ranger les liens Instagram, Spotify et Deezer.'); }
}
