// Le décor commun aux jeux de table : nos deux persos qui regardent la partie, un plateau et une zone de pièces.
import * as THREE from '../../vendor/three.module.min.js';
import { Character } from '../three/character.js';
import { disposeTree } from '../three/models.js';
import { light } from '../three/stage.js';
import { Burst, blob } from '../three/fx.js';
import { h, $, esc } from '../ui/dom.js';
import { clamp } from './outils.js';

/** c : contexte de la partie ; classe : nom du jeu ; maj(dt) : appelé à chaque image */
export function plateau(c, classe, maj) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 60), coeurs = new Burst(scene, 'heart', 50), P = {}; light(scene, { sky: '#fff', ground: '#dcd2ff', amb: 2.3, power: 2.3, size: 4 });
  for (const [w, s] of [[c.me, -1], [c.other, 1]]) { const ch = new Character(c.look(w)), o = blob(.55, .24); ch.rest = ['repos', 'joie']; ch.root.rotation.y = -s * .3; scene.add(ch.root, o); P[w] = { ch, o, s }; }
  const el = h(`<div class="plateau ${classe}"><div class="pl-scene"></div><div class="pl-noms">${[c.me, c.other].map((w) => `<span class="jeton j${w}" data-j="${w}"><i>${esc(c.name(w))}</i><b class="num"></b></span>`).join('')}</div><div class="pl-jeu actif"></div><div class="pl-bas actif"></div></div>`); c.hud.prepend(el); c.room.el.classList.add('avec-plateau'); if (c.solo) $(`[data-j=${c.other}]`, el).hidden = true;
  const points = {}, vue = $('.pl-scene', el); let fini = false;
  /** la scène se glisse dans la place que laisse le plateau */
  const caler = () => { const a = vue.getBoundingClientRect(), b = c.room.el.getBoundingClientRect(); if (a.width) Object.assign(c.host.style, { inset: 'auto', left: a.left - b.left + 'px', top: a.top - b.top + 'px', width: a.width + 'px', height: a.height + 'px' }); }; caler(); addEventListener('resize', caler); const oeil = window.ResizeObserver && new ResizeObserver(caler); oeil?.observe(vue);
  const T = {
    el, scene, P, coeurs, jeu: $('.pl-jeu', el), bas: $('.pl-bas', el),
    joue(w, pose, face, d) { P[w].ch.play(pose, face, d); },
    /** les deux à la fois */
    tous(pose, face, d) { T.joue(c.me, pose, face, d); T.joue(c.other, pose, face, d); },
    fete(w, n = 14) { const x = w ? P[w].ch.root.position.x : 0; coeurs.emit(new THREE.Vector3(x, 1.1, 0), n, { size: .2, up: 3 }); },
    score(w, v) { if (points[w] === v) return; const b = $(`[data-j=${w}] b`, el), neuf = points[w] != null; points[w] = v; b.textContent = v; if (neuf) { b.classList.remove('saute'); void b.offsetWidth; b.classList.add('saute'); } },
    /** à qui de jouer */
    tour(w) { for (const x of [c.me, c.other]) $(`[data-j=${x}]`, el).classList.toggle('joue', x === w); },
    /** petit mot qui s'envole du plateau */
    mot(t, x = 50, y = 45, cl = '') { const e = h(`<span class="pl-mot ${cl}" style="left:${clamp(x, Math.min(44, 14 + t.split('\n')[0].length * 1.7), Math.max(56, 86 - t.split('\n')[0].length * 1.7))}%;top:${clamp(y, 10, 88)}%"></span>`); e.textContent = t; T.jeu.append(e); setTimeout(() => e.remove(), 1100); },
    view: { scene, camera, resize(W, H) { const a = W / H, d = Math.max(6.2, 6.7 / a), hw = Math.tan(camera.fov * Math.PI / 360) * d * a; camera.position.set(0, .98, d); camera.lookAt(0, .86, 0); for (const p of Object.values(P)) p.ch.root.position.x = p.o.position.x = p.s * clamp(hw * .48, .5, 1.25); }, update(dt) { for (const p of Object.values(P)) p.ch.update(dt); coeurs.update(dt); if (!fini) maj(dt); } },
    fermer() { fini = true; removeEventListener('resize', caler); oeil?.disconnect(); el.remove(); c.room.el.classList.remove('avec-plateau'); for (const p of Object.values(P)) p.ch.dispose(); disposeTree(scene); },
  };
  return T;
}
