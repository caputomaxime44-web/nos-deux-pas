// La vie en ville : argent, métiers, magasins, garde-manger, cadeaux, enfants, voitures. Que des règles, aucun affichage.
// Chacun n'écrit que dans son propre carnet (tiroir « bourse », fiche a ou b) et on additionne les deux : deux achats au même instant ne s'effacent pas.
import { uid } from '../store/base.js';
import { HABITS, propre, changer, porte } from '../tenues.js';

const H = 3600e3, J = 24 * H, lim = (v, a, b) => Math.max(a, Math.min(b, v)), nb = (v) => typeof v === 'number' && Number.isFinite(v) ? v : 0;
export const DEPART = 400, PRIME = 40, MAXLIVRET = 60, REMISE = .8;

// ── ce qui s'achète : nom, dessin, prix, sorte, énergie ──
const P = (n, e, p, k, en = 0) => ({ n, e, p, k, en });
export const PRODUITS = {
  pain: P('Baguette', '🥖', 4, 'repas', 10), lait: P('Lait', '🥛', 3, 'repas', 7), fruits: P('Panier de fruits', '🍎', 6, 'repas', 15), salade: P('Salade', '🥗', 7, 'repas', 16), pates: P('Pâtes', '🍝', 9, 'repas', 24), pizza: P('Pizza', '🍕', 12, 'repas', 30), poulet: P('Poulet rôti', '🍗', 14, 'repas', 35), fromage: P('Fromage', '🧀', 8, 'repas', 17), oeufs: P('Œufs', '🥚', 5, 'repas', 12), glace: P('Pot de glace', '🍨', 7, 'repas', 14), gateau: P('Gâteau', '🍰', 16, 'repas', 34), sushi: P('Sushis', '🍣', 15, 'repas', 34), crevette: P('Crevettes', '🍤', 13, 'repas', 30), coco: P('Noix de coco', '🥥', 6, 'repas', 14), fondue: P('Fondue', '🫕', 17, 'repas', 40), soupe: P('Soupe chaude', '🍲', 8, 'repas', 20), gouter: P('Goûter', '🍪', 5, 'enfant', 8),
  onigiri: P('Onigiri', '🍙', 5, 'repas', 12), ramen: P('Ramen minute', '🍜', 8, 'repas', 20), sandwich: P('Sandwich', '🥪', 7, 'repas', 17), chips: P('Chips', '🥔', 4, 'repas', 7), soda: P('Soda', '🥤', 4, 'repas', 7), barre: P('Barre au chocolat', '🍫', 4, 'repas', 9), bento: P('Bento', '🍱', 13, 'repas', 30), cafeg: P('Café à emporter', '☕', 5, 'repas', 14),
  sirop: P('Sirop pour la toux', '🧴', 12, 'soin'), pansement: P('Pansements rigolos', '🩹', 6, 'soin', 4), vitamine: P('Vitamines', '💊', 14, 'soin', 28), tisane: P('Tisane', '🍵', 7, 'soin', 14), creme: P('Crème solaire', '☀️', 10, 'soin', 6), baume: P('Baume à lèvres', '💋', 8, 'cadeau'),
  bouquet: P('Bouquet de roses', '💐', 25, 'cadeau'), rose: P('Une rose', '🌹', 9, 'cadeau'), tournesol: P('Tournesol', '🌻', 11, 'cadeau'), cactusc: P('Petit cactus', '🌵', 13, 'cadeau'), trefle: P('Trèfle à quatre feuilles', '🍀', 18, 'cadeau'),
  robe: P('Jolie robe', '👗', 70, 'cadeau'), chemise: P('Chemise', '👔', 55, 'cadeau'), pull: P('Gros pull', '🧶', 48, 'cadeau'), baskets: P('Baskets', '👟', 85, 'cadeau'), sacm: P('Sac à main', '👜', 110, 'cadeau'), chapeau: P('Chapeau', '👒', 38, 'cadeau'),
  tshirt: P('T-shirt', '👕', 32, 'cadeau'), manteau: P('Manteau', '🧥', 140, 'cadeau'), jean: P('Jean', '👖', 60, 'cadeau'), short: P('Short', '🩳', 30, 'cadeau'), bottes: P('Bottes', '👢', 95, 'cadeau'), casquette: P('Casquette', '🧢', 28, 'cadeau'), lunettes: P('Lunettes de soleil', '🕶️', 45, 'cadeau'), echarpe: P('Écharpe', '🧣', 26, 'cadeau'),
  bague: P('Bague', '💍', 220, 'cadeau'), collier: P('Collier de perles', '📿', 130, 'cadeau'), montre: P('Montre', '⌚', 160, 'cadeau'), couronne: P('Couronne', '👑', 300, 'cadeau'),
  doudou: P('Nounours', '🧸', 22, 'enfant'), puzzle: P('Puzzle', '🧩', 15, 'enfant'), cerf: P('Cerf-volant', '🪁', 18, 'enfant'), ballon: P('Ballon', '⚽', 12, 'enfant'), robot: P('Robot', '🤖', 34, 'enfant'), peinture: P('Peinture', '🎨', 16, 'enfant'),
  roman: P('Roman d’amour', '📖', 12, 'cadeau'), bd: P('Manga', '📚', 10, 'cadeau'), carnet: P('Carnet secret', '📔', 9, 'cadeau'), cahiers: P('Cahiers et crayons', '✏️', 15, 'ecole'), cartable: P('Cartable', '🎒', 30, 'ecole'), ordi: P('Ordinateur d’étudiant', '💻', 180, 'ecole'),
  casque: P('Casque audio', '🎧', 90, 'cadeau'), appareil: P('Appareil photo', '📷', 150, 'cadeau'), console: P('Console', '🎮', 210, 'cadeau'), telephone: P('Téléphone', '📱', 260, 'cadeau'),
  parfum: P('Parfum', '🌸', 62, 'cadeau'), savon: P('Savons', '🧼', 14, 'cadeau'), bougie: P('Bougie parfumée', '🕯️', 17, 'cadeau'), rouge: P('Rouge à lèvres', '💄', 24, 'cadeau'),
  chocolats: P('Boîte de chocolats', '🍬', 18, 'cadeau'), macarons: P('Sucettes', '🍭', 8, 'enfant'), donut: P('Donuts', '🍩', 12, 'cadeau'),
  croquettes: P('Croquettes', '🦴', 10, 'animal'), balle: P('Balle', '🎾', 8, 'animal'), poisson: P('Friandise', '🐟', 9, 'animal'),
  guitarej: P('Guitare', '🎸', 120, 'cadeau'), disque: P('Vinyle', '💿', 22, 'cadeau'),
};
export const BOUTIQUES = [
  ['mode', 'Fil et Bouton', '👗', '#ffc2d4', ['robe', 'tshirt', 'chemise', 'pull', 'manteau', 'jean', 'short', 'baskets', 'bottes', 'chapeau', 'casquette', 'lunettes', 'echarpe', 'sacm']], ['bijoux', 'L’Écrin', '💍', '#d9ccff', ['bague', 'collier', 'montre', 'couronne']], ['jouets', 'Le Coffre à jouets', '🧸', '#ffe08a', ['doudou', 'puzzle', 'cerf', 'ballon', 'robot', 'peinture']],
  ['livres', 'Page Blanche', '📚', '#ffd6a8', ['roman', 'bd', 'carnet', 'cahiers', 'cartable']], ['tech', 'Pixel et Cie', '🎧', '#b9dcff', ['casque', 'appareil', 'console', 'telephone', 'ordi']], ['beaute', 'Doux Nuage', '🌸', '#ffd0e6', ['parfum', 'savon', 'bougie', 'rouge', 'baume']],
  ['bonbons', 'Sucre d’Or', '🍭', '#c9f0dc', ['chocolats', 'macarons', 'donut', 'glace']], ['animaux', 'Poils et Plumes', '🐾', '#e8d5bd', ['croquettes', 'balle', 'poisson']], ['musique', 'La Note Bleue', '🎸', '#a9dcf0', ['guitarej', 'disque', 'casque']],
];
const RAYON = {
  epicerie: { ville: ['pain', 'lait', 'oeufs', 'fruits', 'salade', 'fromage', 'pates', 'pizza', 'poulet', 'glace', 'gateau', 'gouter', 'croquettes'], mer: ['pain', 'lait', 'coco', 'fruits', 'salade', 'crevette', 'sushi', 'pates', 'glace', 'gateau', 'gouter', 'croquettes'], mont: ['pain', 'lait', 'oeufs', 'fromage', 'soupe', 'fondue', 'pates', 'poulet', 'gateau', 'gouter', 'croquettes'] },
  nuit: ['onigiri', 'sandwich', 'ramen', 'bento', 'chips', 'barre', 'soda', 'cafeg', 'glace', 'baume'],
  pharma: { ville: ['sirop', 'vitamine', 'pansement', 'tisane', 'baume'], mer: ['sirop', 'vitamine', 'pansement', 'creme', 'baume'], mont: ['sirop', 'vitamine', 'pansement', 'tisane', 'baume'] },
  plantes: ['rose', 'bouquet', 'tournesol', 'cactusc', 'trefle'],
};
export const rayon = (lieu, v) => { const r = RAYON[lieu]; return !r ? [] : Array.isArray(r) ? r : r[v] || r.ville; };
/** ce qu'on mange au café, tout de suite */
export const CARTE = { ville: [['cafe', 'Café et croissant', '☕', 6, 20], ['tarte', 'Part de tarte', '🥧', 8, 24], ['brunch', 'Brunch', '🍳', 16, 45], ['diner', 'Dîner aux chandelles', '🍝', 34, 80]], mer: [['jus', 'Jus de mangue', '🥭', 6, 20], ['glacec', 'Coupe glacée', '🍧', 8, 24], ['poke', 'Poke bowl', '🥙', 16, 45], ['diner', 'Dîner les pieds dans le sable', '🦞', 36, 80]], mont: [['choco', 'Chocolat chaud', '☕', 6, 20], ['gaufre', 'Gaufre', '🧇', 8, 24], ['tartine', 'Tartine au fromage', '🧀', 16, 45], ['diner', 'Raclette au coin du feu', '🫕', 34, 80]] };

// ── métiers : où, quel petit jeu, salaire de base ──
export const METIERS = {
  caisse: ['Caisse de l’épicerie', '🛒', 'epicerie', 'monnaie', 46, 'Rends la monnaie juste et vite.'], pharma: ['Pharmacie', '💊', 'pharma', 'servir', 60, 'Prépare chaque ordonnance sans te tromper.'], cafe: ['Service au café', '☕', 'cafe', 'servir', 48, 'Apporte exactement ce qui est commandé.'],
  prof: ['Enseignement', '🍎', 'ecole', 'calcul', 56, 'Corrige les cahiers : juste ou faux ?'], coach: ['Coach de sport', '🏋️', 'sport', 'rythme', 54, 'Donne le rythme au bon moment.'], banque: ['Guichet de la banque', '🏦', 'banque', 'monnaie', 62, 'Compte les billets sans erreur.'],
  vente: ['Vente au centre commercial', '🛍️', 'mall', 'servir', 52, 'Trouve ce que cherche chaque client.'], meca: ['Mécanique auto', '🔧', 'auto', 'rythme', 58, 'Serre les boulons au bon moment.'], fleurs: ['Fleurs et plantes', '🌷', 'plantes', 'servir', 50, 'Compose le bouquet demandé.'],
  train: ['Chef de gare', '🚉', 'gare', 'trier', 56, 'Envoie chaque valise dans le bon train.'], avion: ['Bagages de l’aéroport', '🛫', 'aero', 'trier', 60, 'Envoie chaque valise vers le bon avion.'], cine: ['Projection au cinéma', '🎬', 'cine', 'rythme', 50, 'Lance la bobine pile au bon moment.'], livre: ['Livraison de meubles', '📦', 'meubles', 'trier', 54, 'Mets chaque carton dans le bon camion.'],
};
export const MANCHESW = 8, FATIGUE = 18, PALIERS = [0, 3, 8, 15, 25, 40, 60];
export const niveauDe = (x) => { let n = 1; PALIERS.forEach((p, i) => { if (x >= p) n = i + 1; }); return n; };
/** paie d'une journée : base, soin du travail (0 à 1) et ancienneté */
export const paie = (m, q, x) => Math.round(METIERS[m][4] * (.35 + 1.15 * lim(nb(q), 0, 1)) + 6 * (niveauDe(x) - 1));

// ── voitures : nom, prix, vitesse, consommation (litres pour cent pas), forme ──
export const AUTOS = { velo: ['Vélo', 120, 6.4, 0, 'velo'], scooter: ['Scooter', 480, 8, 1.5, 'scooter'], mini: ['Petite citadine', 950, 9.5, 2.5, 'mini'], break: ['Familiale', 1500, 10, 3, 'break'], cabrio: ['Cabriolet', 2600, 11.5, 3.5, 'cabrio'], van: ['Van de voyage', 3200, 9.5, 4, 'van'], buggy: ['Buggy des plages', 1300, 10.5, 3, 'buggy'], neige: ['Motoneige', 1200, 11, 3, 'neige'] };
export const CONCESSION = { ville: ['velo', 'scooter', 'mini', 'break', 'cabrio', 'van'], mer: ['velo', 'scooter', 'buggy', 'mini', 'cabrio', 'van'], mont: ['velo', 'neige', 'mini', 'break', 'cabrio', 'van'] };
export const LITRE = 2, RESERVOIR = 40, BILLETS = { train: 15, avion: 45, voyage: 120 };

// ── voisins ──
export const VOISINS = { ville: [['Lucette', { hair: 'chignon', hairColor: '#b9b4c4', skin: '#ffe9da', top: '#8d6bff', glasses: 'rondes' }], ['Karim', { hair: 'court', hairColor: '#2b2130', skin: '#c0845a', top: '#63c98a', beard: true }], ['Inès', { hair: 'queue', hairColor: '#553425', skin: '#e3a878', top: '#ffd04f', lash: true }]], mer: [['Teva', { hair: 'boucles', hairColor: '#2b2130', skin: '#c0845a', top: '#ff9b5c', hat: 'fleurs' }], ['Marina', { hair: 'longs', hairColor: '#f0c871', skin: '#f9c9a4', top: '#3fb8c9', lash: true }], ['Capitaine Yann', { hair: 'court', hairColor: '#b9b4c4', skin: '#f9c9a4', top: '#3a3f63', hat: 'casquette', hatColor: '#3a3f63', beard: true }]], mont: [['Hans', { hair: 'pics', hairColor: '#f0c871', skin: '#ffe9da', top: '#ff5d73', hat: 'bonnet', hatColor: '#63c98a' }], ['Mamie Edelweiss', { hair: 'tresses', hairColor: '#b9b4c4', skin: '#ffe9da', top: '#ff9ccb', glasses: 'rondes' }], ['Noé', { hair: 'ondules', hairColor: '#8a5230', skin: '#ffdcc2', top: '#4f8dff', hat: 'bonnet', hatColor: '#ffd04f' }]] };
export const DEMANDES = ['pain', 'lait', 'oeufs', 'fruits', 'gateau', 'tisane', 'rose', 'pizza', 'sandwich', 'bd', 'bougie', 'fromage', 'barre', 'savon', 'balle', 'pates'];
export const PAROLES = ['Quel beau couple vous faites !', 'Le boulanger sort le pain à sept heures pile.', 'J’ai entendu de la musique chez vous, c’était joli.', 'À la banque, l’argent grandit tout seul la nuit.', 'Un tour au cinéma, rien de mieux pour l’énergie !', 'Le meublier fait des prix, bien plus doux que la livraison.', 'Votre animal m’a fait un câlin ce matin.', 'Plus on travaille, mieux on est payé. C’est la règle ici.', 'Avec une voiture, tout devient plus près.', 'Un cadeau surprise, et la journée est gagnée.'];

// ── enfants ──
export const ETAPES = [[0, 'école maternelle', .56, 'ecole'], [4, 'école primaire', .64, 'ecole'], [8, 'collège', .74, 'ecole'], [12, 'lycée', .84, 'ecole'], [16, 'université', .93, 'univ'], [22, 'diplômé', .96, null]];
export const REPOS = 90 * 60e3, FRAIS = { ecole: 4, univ: 18 }, MAXENFANTS = 2;
export const etape = (e) => { let n = 0; ETAPES.forEach(([p], i) => { if (nb(e?.pts) >= p) n = i; }); return n; };
export const peau = (a, b, r) => { const m = (x, y) => r() < .5 ? x : y, A = a || {}, B = b || {}; return { skin: m(A.skin, B.skin) || '#ffdcc2', hair: ['couettes', 'boucles', 'pics', 'court', 'carre', 'tresses', 'queue'][Math.floor(r() * 7)], hairColor: m(A.hairColor, B.hairColor) || '#8a5230', eyes: m(A.eyes, B.eyes) || '#7a4a2b', top: ['#ffd04f', '#63c98a', '#ff9b5c', '#8d6bff', '#4f8dff', '#ff9ccb'][Math.floor(r() * 6)], bottom: '#4a6fa5', shoes: '#fff6ea', hat: '', heart: true, lash: r() < .5 }; };

// ── prix des meubles ──
const CHER = { piano: 420, jacuzzi: 620, piscine: 900, nordique: 560, sauna: 640, billard: 380, babyfoot: 260, arcade: 340, flipper: 360, tele: 180, lit: 150, baldaquin: 260, frigo: 140, four: 130, batterie: 300, trampoline: 220, fontaine: 240, cabinet: 380, barque: 260, igloo: 320, balancelle: 190, ordi: 160, bar: 240, bartiki: 260, cheminee: 260, aquarium: 180, telescope: 170 };
/** prix d'un meuble : sa taille, ce qu'il sait faire, et quelques pièces de choix */
export const prix = (k, d) => { if (CHER[k]) return CHER[k]; const s = d.l === 'm' ? 12 + 26 * d.w * d.h : d.l === 't' ? 12 + 16 * d.w * d.d : d.l === 'p' ? 9 + 60 * Math.cbrt(d.w * d.d * d.h) * .7 : 18 + 52 * d.w * d.d * (.45 + .5 * d.h); return Math.max(8, Math.round((s + (d.u ? 15 : 0) + (d.lum ? 12 : 0)) / 2) * 2); };
export const KIT = ['lit', 'frigo', 'four', 'evier', 'tabler', 'chaise', 'chaise', 'bain', 'lavabo', 'wc', 'canape', 'lampadaire'];

/** les comptes du couple, posés sur la mémoire commune */
export class Vie {
  constructor(app) { this.app = app; this.s = app.store; }
  carnet(w = this.s.me) { return this.s.get('bourse', w) || {}; }
  noter(p) { this.s.patch('bourse', this.s.me, p); }
  get commun() { return this.s.get('bourse', 'commun') || {}; }
  get ouverte() { return !!this.commun.debut; }
  somme(f) { return nb(f(this.carnet('a'))) + nb(f(this.carnet('b'))); }
  // ── argent ──
  get argent() { return Math.max(0, Math.round((this.ouverte ? DEPART : 0) + this.somme((c) => nb(c.e) - nb(c.s)) - this.epargne.mis)); }
  gagner(n) { n = Math.round(n); if (n > 0) this.noter({ e: nb(this.carnet().e) + n }); return n; }
  payer(n) { n = Math.round(n); if (!(n >= 0) || this.argent < n) return false; if (n) this.noter({ s: nb(this.carnet().s) + n }); return true; }
  // ── réserves : sac (magasins), ach (meubles) ──
  nombre(t, k) { return Math.max(0, this.somme((c) => c[t]?.[k])); }
  bouge(t, k, n) { const c = this.carnet()[t] || {}; this.noter({ [t]: { ...c, [k]: nb(c[k]) + n } }); }
  liste(t, f = () => true) { return [...new Set(['a', 'b'].flatMap((w) => Object.keys(this.carnet(w)[t] || {})))].filter((k) => this.nombre(t, k) > 0 && f(k)); }
  acheter(k, n = 1) { const p = PRODUITS[k]; if (!p || !this.payer(p.p * n)) return false; this.bouge('sac', k, n); return true; }
  // ── énergie ──
  get max() { return 100 + 5 * lim(nb(this.carnet().forme), 0, 10); }
  get energie() { const c = this.carnet(); return Math.round(lim(nb(c.en ?? 100) + (this.s.now() - nb(c.ent || this.s.now())) / 240e3, 0, this.max)); }
  forcer(d) { const e = lim(this.energie + d, 0, this.max); this.noter({ en: e, ent: this.s.now() }); return e; }
  manger(k) { const p = PRODUITS[k]; if (!p?.en || !this.nombre('sac', k)) return 0; this.bouge('sac', k, -1); this.forcer(p.en); return p.en; }
  // ── travail ──
  get metier() { const m = this.carnet().job; return METIERS[m] ? m : null; }
  get exp() { return nb(this.carnet().exp?.[this.metier]); }
  travailler(q) { const m = this.metier; if (!m) return 0; const g = paie(m, q, this.exp), c = this.carnet(); this.noter({ e: nb(c.e) + g, exp: { ...(c.exp || {}), [m]: this.exp + 1 } }); this.forcer(-FATIGUE); return g; }
  // ── banque ──
  get epargne() { const l = this.s.get('bourse', 'livret') || {}, j = lim(Math.floor((this.s.now() - nb(l.t || this.s.now())) / J), 0, 30); let v = nb(l.v); const mis = v; for (let i = 0; i < j; i++) v += Math.min(MAXLIVRET, v * .03); return { v: Math.floor(v), mis: Math.round(mis), j }; }
  /** les intérêts sont touchés au passage ; la somme mise de côté sort de la bourse */
  placer(d) { const l = this.epargne, g = l.v - l.mis; d = Math.round(d); if (d > 0 && this.argent < d || d < 0 && l.v < -d) return false; if (g > 0) this.gagner(g); this.s.put('bourse', 'livret', { v: l.v + d, t: this.s.now() }); return true; }
  get primeLe() { return Math.floor(this.s.now() / J) !== nb(this.carnet().prime); }
  prime() { if (!this.primeLe) return 0; const c = this.carnet(); this.noter({ e: nb(c.e) + PRIME, prime: Math.floor(this.s.now() / J) }); return PRIME; }
  // ── voitures ──
  get autos() { return ['a', 'b'].flatMap((w) => this.carnet(w).autos || []).filter((a) => AUTOS[a?.k]); }
  acheterAuto(k, c) { if (!AUTOS[k] || !this.payer(AUTOS[k][1])) return false; this.noter({ autos: [...(this.carnet().autos || []), { k, c, id: uid(6) }], ...(AUTOS[k][3] ? { ess: nb(this.carnet().ess) + Math.max(0, 15 - this.essence) } : {}) }); return true; }
  get essence() { return lim(Math.round(this.somme((c) => c.ess) * 10) / 10, 0, RESERVOIR); }
  rouler(k, d) { const l = AUTOS[k][3] * d / 100; if (!l) return true; if (this.essence <= 0) return false; this.noter({ ess: nb(this.carnet().ess) - Math.min(l, this.essence) }); return true; }
  plein(l) { l = Math.min(Math.ceil(RESERVOIR - this.essence), l); if (l <= 0 || !this.payer(l * LITRE)) return 0; this.noter({ ess: nb(this.carnet().ess) + l }); return l; }
  // ── meubles ──
  poses(M, k) { let n = 0; for (const d of this.s.all('appart')) if (d.k === k && M[d.k]) n++; return n; }
  reserve(M, k) { return Math.max(0, this.somme((c) => c.ach?.[k]) + nb(this.commun.don?.[k]) - this.poses(M, k)); }
  /** tous les meubles rangés, prêts à poser */
  rangees(M) { const n = {}; for (const d of this.s.all('appart')) if (M[d.k]) n[d.k] = (n[d.k] || 0) + 1; return [...new Set([...Object.keys(this.commun.don || {}), ...['a', 'b'].flatMap((w) => Object.keys(this.carnet(w).ach || {}))])].filter((k) => M[k]).map((k) => [k, this.somme((c) => c.ach?.[k]) + nb(this.commun.don?.[k]) - (n[k] || 0)]).filter(([, r]) => r > 0); }
  /** des meubles offerts : ils sont à vous, même une fois rangés */
  donner(L) { const a = { ...(this.carnet().ach || {}) }; for (const k of L) a[k] = nb(a[k]) + 1; this.noter({ ach: a }); }
  vendre(M, k) { if (!this.reserve(M, k)) return 0; const g = Math.round(prix(k, M[k]) / 2); this.bouge('ach', k, -1); return this.gagner(g); }
  acheterMeuble(M, k, r = 1) { if (!this.payer(Math.round(prix(k, M[k]) * r))) return false; this.bouge('ach', k, 1); return true; }
  // ── enfants ──
  get enfants() { return this.s.all('enfants').filter((e) => e.look).slice(0, MAXENFANTS); }
  accueillir(nom) { if (this.enfants.length >= MAXENFANTS) return null; const r = Math.random; return this.s.put('enfants', 'e-' + uid(6), { n: String(nom).trim().slice(0, 16), look: peau(this.app.look('a'), this.app.look('b'), r), pts: 0, hu: 70, pret: 0, by: this.s.me, t: this.s.now() }); }
  /** une journée de classe : rend l'étape atteinte si l'enfant change d'école */
  classe(id, lieu) { const e = this.s.get('enfants', id); if (!e) return { non: 'absent' }; const n = etape(e), E = ETAPES[n]; if (E[3] !== lieu) return { non: 'lieu' }; if (this.s.now() < nb(e.pret)) return { non: 'repos' }; if (e.rhume) return { non: 'rhume' }; if (!this.payer(FRAIS[lieu])) return { non: 'argent' }; const pts = nb(e.pts) + (nb(e.hu) > 60 ? 1.25 : 1), m = etape({ pts }), rhume = m === n && Math.random() < .09; this.s.patch('enfants', id, { pts, pret: this.s.now() + REPOS, hu: Math.max(10, nb(e.hu) - 8), ...(rhume ? { rhume: 1 } : {}) }); return { pts, monte: m > n ? m : 0, rhume }; }
  /** donner quelque chose à un enfant */
  offrirEnfant(id, k) { const e = this.s.get('enfants', id), p = PRODUITS[k]; if (!e || !p || !this.nombre('sac', k)) return false; if (k === 'sirop') { if (!e.rhume) return false; } else if (!['enfant', 'ecole'].includes(p.k) && !p.en) return false; this.bouge('sac', k, -1); this.s.patch('enfants', id, k === 'sirop' ? { rhume: 0, hu: Math.min(100, nb(e.hu) + 10) } : { hu: Math.min(100, nb(e.hu) + 10 + Math.round(p.p / 2)), ...(p.k === 'ecole' ? { pts: nb(e.pts) + .5 } : {}) }); return true; }
  // ── cadeaux ──
  offrir(k, mot) { const p = PRODUITS[k]; if (!p || !this.nombre('sac', k)) return false; this.bouge('sac', k, -1); if (porte(this.tenue(), k) && !this.offerts(k) && !this.nombre('sac', k)) this.porter(k); this.s.add('cadeaux', { k, mot: String(mot || '').slice(0, 120) }, 'cadeau'); return true; }
  get aOuvrir() { return this.s.all('cadeaux').filter((c) => c.by === this.s.other && !c.ouvert && PRODUITS[c.k]); }
  ouvrir(id) { const c = this.s.get('cadeaux', id); if (!c || c.ouvert) return null; this.s.patch('cadeaux', id, { ouvert: this.s.now() }); return c; }
  // ── garde-robe ──
  tenue(w = this.s.me) { return propre(this.s.get('people', w)?.tenue); }
  /** les vêtements qu'on m'a offerts sont à moi ; ceux du sac commun servent à tous les deux */
  offerts(k, w = this.s.me) { return this.s.all('cadeaux').filter((c) => c.k === k && c.ouvert && c.by && c.by !== w).length; }
  /** exemplaires que je peux porter : un vêtement du sac déjà sur l'autre n'est plus libre */
  libre(k) { const o = this.s.other, pris = porte(this.tenue(o), k) && !this.offerts(k, o) ? 1 : 0; return Math.max(0, this.offerts(k) + this.nombre('sac', k) - pris); }
  get garderobe() { return Object.keys(HABITS).filter((k) => PRODUITS[k] && (this.offerts(k) || this.nombre('sac', k))); }
  /** met, enlève ou recolore ; rend faux si le vêtement n'est pas libre */
  porter(k, c) { const t = this.tenue(); if (!HABITS[k] || !porte(t, k) && !this.libre(k)) return false; this.s.patch('people', this.s.me, { tenue: changer(t, k, c) }); return true; }
  deshabiller() { this.s.patch('people', this.s.me, { tenue: {} }); }
  // ── voisins ──
  amitie(v, n) { return Math.max(0, this.somme((c) => c.ami?.[v + n])); }
  /** la demande du jour d'un voisin, la même pour les deux ; null si elle est déjà faite */
  demande(v, n) { const j = Math.floor(this.s.now() / J), h = (j * 31 + n * 17 + v.length * 7) % DEMANDES.length, k = DEMANDES[h]; return ['a', 'b'].some((w) => this.carnet(w).fait?.[v + n] === j) ? null : { k, j, g: Math.round(PRODUITS[k].p * 1.5 + 14) }; }
  rendre(v, n) { const d = this.demande(v, n); if (!d || !this.nombre('sac', d.k)) return null; const c = this.carnet(); this.noter({ e: nb(c.e) + d.g, sac: { ...(c.sac || {}), [d.k]: nb(c.sac?.[d.k]) - 1 }, ami: { ...(c.ami || {}), [v + n]: nb(c.ami?.[v + n]) + 1 }, fait: { ...(c.fait || {}), [v + n]: d.j } }); return d; }
  /** première journée : don = meubles déjà là, qui restent acquis */
  commencer(don = {}) { if (!this.ouverte) this.s.put('bourse', 'commun', { debut: this.s.now(), don }); }
}
