# À deux pas

La petite application des couples à distance : messages, photos, distance, retrouvailles, un animal élevé à deux et douze jeux à partager, dont vos trois maisons de rêve. En 3D, sur téléphone et ordinateur.

## Ce qu'il y a dedans

- **Accueil** : vos deux personnages sur la planète, les kilomètres et l'heure de chacun, le compte à rebours des retrouvailles, les jours ensemble et à distance, les prochains anniversaires, une question du jour, et des bisous, câlins et pensées à envoyer.
- **Votre journée** (sur l'accueil) : l'endroit où est chacun, avec l'accessoire dans les mains du personnage (haltères à la salle, tasse au café…), les pas de chacun et leur objectif, les reels du jour, et ce que chacun écoute.
- **Messages** : texte, photos, vocaux, autocollants avec vos têtes, réactions, réponses.
- **Animal** : un compagnon à nourrir, laver, câliner, faire jouer et habiller. Vous gagnez des cœurs en vous en occupant tous les deux.
- **Jeux** : blocs en folie, les paires (avec vos photos si vous voulez), le grand quiz (695 questions en douze thèmes, trois difficultés : débutant, intermédiaire, expert), l'escape game, où sommes-nous, devine la chanson (extraits de 30 secondes de Deezer), bataille de neige, minigolf, luge, crêperie à deux, dessine et devine. En direct ensemble ou, si l'autre dort, contre un robot (pour le dessin : laisse-lui un dessin à deviner).
- **Escape game** (dans Jeux) : six salles à fouiller en 3D (manoir du sorcier, station spatiale, pyramide, sous-marin, chocolaterie, train de nuit), trente énigmes dont les codes changent à chaque partie. À deux, chacun ne voit que la moitié de certains indices, et il faut parfois agir en même temps. Une partie interrompue se reprend où elle en était. Jouable seul aussi.
- **Où sommes-nous ?** (dans Jeux) : on se réveille quelque part sur Terre dans une photo à 360°, on regarde autour de soi, puis chacun place sa tête sur la carte du monde. Quatre-vingt-trois lieux dans trente-six pays et territoires, cinq par partie, sans répétition tant qu'il en reste. À deux ou seul. Photos libres de [Panoramax](https://panoramax.fr) (CC BY-SA 4.0 ou Licence Ouverte 2.0) et de [Poly Haven](https://polyhaven.com) (CC0), réduites et parfois masquées en bas ; l'auteur, la licence et le lien de chacune sont dans `public/js/data/lieux-monde.js` et affichés à chaque réponse. Fond de carte : Natural Earth (domaine public).
- **Mot du jour** (dans Jeux) : un mot de cinq lettres à trouver en six essais, en français et en anglais, le même pour vous deux, nouveau chaque jour.
- **Notre appart** (dans Jeux) : trois maisons, en ville, à la plage et à la montagne, chacune avec salon, cuisine, chambre, salle de bain, balcon et jardin. Plus de 385 meubles et objets à placer, tourner et recolorer ; les petits objets se posent sur n'importe quel meuble. Des murs et des sols à choisir, et vos photos dans les cadres. En mode « Vivre », vos personnages s'y promènent, s'assoient, cuisinent, dorment et s'embrassent, vus d'en haut ou à la première personne.
- **La ville autour de l'appart** (bouton « Sortir ») : un bourg différent pour chaque maison, à pied, à la manette du pouce ou en voiture. Épicerie, pharmacie, café, supérette de nuit, école, université, salle de sport, galerie marchande, cinéma, banque, mairie, magasin de meubles, plantes, garage, station-service, gare, aéroport, parc et voisins. On y travaille (métiers au choix, un petit jeu chacun) pour gagner des pièces communes, qui paient meubles, courses, essence, billets, cadeaux et voyages. On peut y accueillir un enfant et l'accompagner de la maternelle à l'université. À la première ouverture, vous choisissez de garder vos meubles ou de repartir de zéro.
- **La garde-robe** (cintre dans la rue, dans l'appart en mode « Vivre » et dans l'onglet Nous) : les vêtements et bijoux achetés en ville ou reçus en cadeau se portent, se recolorent et s'enlèvent ; la tenue se voit partout, des deux côtés. Règles dans `public/js/tenues.js`, modèles 3D dans `public/js/three/habits.js`.
- **Français ou anglais** : dans Nous, Réglages, Langue (ou sur l'écran d'arrivée). Chacun la sienne : les jeux à deux marchent même avec une langue différente sur chaque téléphone. Vos messages, lettres et prénoms ne sont jamais traduits. Les textes sont écrits en français dans le code ; `public/js/en/ui.js` donne l'anglais, une ligne par texte (`français¦anglais`), et `tests/langue.test.mjs` signale les oublis.
- **Notifications** : messages, bisous, invitations à jouer, et rappels (retrouvailles, fêtes, question du soir, animal), à choisir un par un dans les réglages. Sur iPhone, l'appli doit être posée sur l'écran d'accueil.
- **Fond et couleurs** : douze couleurs ou la vôtre, des motifs, ou une photo en fond d'écran.
- **Vos personnages** : deux looks déjà prêts, ou à composer soi-même dans le profil.
- **Nous** : dates, album, lettres à ouvrir un jour précis, liste d'envies, réglages.

## La lancer chez soi

Pour l'essayer sur ton ordinateur. Il faut [Node.js](https://nodejs.org) 22.13 ou plus récent.

```sh
cd a-deux-pas
npm install
npm start
```

Ouvre `http://localhost:3000`, choisis « Créer notre espace », puis envoie le lien d'invitation à ta moitié. Pour qu'il marche depuis un autre appareil, le serveur doit être en ligne (voir ci-dessous).

## La mettre en ligne pour vous deux, sans Claude

Un seul de vous deux s'en occupe, une seule fois. L'autre ouvre simplement le lien d'invitation : aucun compte à créer.

### Le plus simple : Cloudflare (offre gratuite)

[![Mettre en ligne sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/webmaxxingstudio-cmd/AI-CHOIR-HARMONY-/tree/main/a-deux-pas)

1. Touche le bouton, crée un compte Cloudflare et relie ton compte GitHub.
2. Laisse les réglages proposés et lance la mise en ligne.
3. Ouvre l'adresse obtenue (elle finit par `workers.dev`), choisis « Créer notre espace », puis envoie le lien d'invitation.

L'offre gratuite donne 5 Go de stockage (l'application en utilise 4 au plus pour les photos et vocaux) et bien plus d'échanges par jour qu'un couple n'en fait. Si une limite est atteinte, ça se met en pause jusqu'au lendemain. Réglages : `wrangler.jsonc`. À la main : `npm install`, `npx wrangler login`, `npm run deploy`. Pour essayer chez soi : `npm run dev`.

### Sur ton propre serveur

Il faut un hébergement qui garde un programme Node allumé, avec un **disque qui persiste** et une adresse en **HTTPS** (sans HTTPS : pas de vocaux, de notifications ni d'installation).

- **Avec Docker** (petit serveur, NAS…) : `docker build -t a-deux-pas . && docker run -d -p 3000:3000 -v a-deux-pas:/data a-deux-pas`, derrière un proxy HTTPS comme Caddy.
- **Avec Render** : « New > Blueprint », choisis ce dépôt et indique `a-deux-pas/render.yaml` comme fichier. Le disque demande une offre payante. Sans disque, tout s'efface à chaque redémarrage.

Une fois l'espace créé, mets `MAX_ROOMS=1` : personne d'autre ne pourra en créer un chez vous.

Réglages de cette version :

| Réglage | Rôle | Par défaut |
| --- | --- | --- |
| `PORT` | port du serveur | 3000 |
| `DATA_DIR` | dossier des données, à sauvegarder | `./data` |
| `MAX_ROOMS` | nombre de couples acceptés | 500 |
| `ROOM_MB` | place pour les photos et vocaux d'un couple, en Mo | 2000 |
| `PUSH_CONTACT` | contact transmis aux services de notification, par exemple `mailto:toi@exemple.fr` | adresse d'exemple |

**Téléphones acceptés** : iPhone et iPad sous iOS 15.4 ou plus, Android avec Chrome à jour. Sans 3D sur l'appareil, les messages, photos et dates marchent quand même.

**Sur le téléphone** : ouvre l'adresse puis « Ajouter à l'écran d'accueil ». Sur iPhone, c'est obligatoire pour recevoir les notifications. Active-les ensuite dans Nous > Réglages.

## Votre code, votre clé

Le code de 20 caractères ouvre et déchiffre tout. Gardez-le chacun en lieu sûr : perdu sur tous vos appareils, il est irrécupérable, et quiconque l'a peut tout lire et écrire.

Messages, photos, vocaux, dates et lettres sont chiffrés sur vos appareils avant d'être envoyés. Le serveur voit seulement quand vous êtes connectés, le nombre et la taille des envois, et leur type (« photo », « message »). Une lettre datée est cachée par l'application jusqu'au jour dit ; quelqu'un de très bricoleur pourrait la lire avant sur son propre appareil.

## Pas, endroits, reels et musique

Tout peut se noter à la main. Pour l'automatique, l'application donne à chacun une adresse secrète (« Nous > Réglages > Pas, endroits et musique ») :

- **Pas** : une appli comme HC Webhook (Android) ou Health Webhook (iPhone, payante) les envoie, ou bien l'app Raccourcis de l'iPhone. Une page web n'a pas accès au podomètre.
- **Endroits** : « Reconnaître cet endroit » compare la position à l'ouverture de l'application. Les coordonnées restent sur l'appareil, seul le nom de l'endroit est partagé. Sur iPhone, un raccourci « Arrivée » le fait sans ouvrir l'application.
- **Reels** : lien collé, menu « Partager » (Android, application installée) ou raccourci (iPhone).
- **Musique** : lien Spotify ou Deezer partagé, ou écoute en direct grâce à Last.fm, le seul carnet que les deux services remplissent. Il faut une clé gratuite Last.fm.

Un téléphone ne sait pas chiffrer comme l'application : ce qui arrive par l'adresse secrète (nombre de pas, nom d'endroit, lien) est lisible par le serveur. Il garde dix jours de pas. Couper ou changer l'adresse efface tout.

## Pour bricoler

- `npm test` : règles des jeux, appartement, dates, animal et serveur.
- `relais.js` : la boîte aux lettres des téléphones et les fiches des morceaux, partagées par les deux serveurs.
- `server.js` et `cloudflare/serveur.js` : les deux versions du petit serveur, aux mêmes règles.
- `public/` : l'application, sans étape de construction (Three.js est fourni dans `public/vendor`).
- `blender/build.sh` : refabrique les personnages et les décors (modelés par script, nettoyés avec Blender) vers `public/assets/models.js`.
- `node tools/icones.mjs` : redessine les icônes (demande Playwright).

Three.js (licence MIT), TweetNaCl (domaine public), polices Fredoka et Nunito (licence OFL).
