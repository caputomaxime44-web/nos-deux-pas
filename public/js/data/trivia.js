// Les questions du quiz : question | bonne réponse | trois fausses | petit plus (facultatif). L'ordre des réponses est mélangé pendant la partie.
import { NIVEAUX, PLUS } from './trivia-plus.js';
const Q = {
geo: ['Géographie', `
Quelle est la capitale de l’Australie ?|Canberra|Sydney|Melbourne|Perth|Elle a été construite exprès pour départager Sydney et Melbourne.
Quelle est la capitale du Canada ?|Ottawa|Toronto|Montréal|Vancouver
Quel est le plus grand pays du monde ?|La Russie|Le Canada|La Chine|Les États-Unis|Elle s’étend sur onze fuseaux horaires.
Quel est le plus petit pays du monde ?|Le Vatican|Monaco|Saint-Marin|Malte|Il tient dans moins d’un demi-kilomètre carré.
Quel est le plus grand océan ?|Le Pacifique|L’Atlantique|L’océan Indien|L’Arctique
Dans quel pays se trouve le Machu Picchu ?|Le Pérou|Le Mexique|La Bolivie|Le Chili
Quelle ville était la capitale du Japon avant Tokyo ?|Kyoto|Osaka|Hiroshima|Sapporo
Quel est le plus grand désert chaud du monde ?|Le Sahara|Le Gobi|Le Kalahari|L’Atacama
Quel est le plus haut sommet du monde ?|L’Everest|Le K2|Le Mont Blanc|Le Kilimandjaro
Quel fleuve traverse Paris, Rouen et Le Havre ?|La Seine|La Loire|Le Rhône|La Garonne
Quel fleuve traverse Londres ?|La Tamise|Le Danube|Le Rhin|La Tweed
Dans quel pays peut-on visiter les temples d’Angkor ?|Le Cambodge|La Thaïlande|Le Vietnam|Le Laos
Quelle est la capitale du Brésil ?|Brasilia|Rio de Janeiro|São Paulo|Salvador
Quel pays a la forme d’une botte ?|L’Italie|La Grèce|Le Portugal|La Croatie
Combien d’États composent les États-Unis ?|50|48|51|52
Dans quelle ville se trouve la Sagrada Família ?|Barcelone|Madrid|Séville|Valence|Sa construction a commencé en 1882.
Quelle est la capitale de la Turquie ?|Ankara|Istanbul|Izmir|Antalya
Quel pays est surnommé le pays du matin calme ?|La Corée|Le Japon|La Mongolie|Le Népal
Quelle mer est si salée qu’on y flotte tout seul ?|La mer Morte|La mer Noire|La mer Rouge|La mer Baltique
Quelle est la plus grande île du monde ?|Le Groenland|Madagascar|Bornéo|L’Islande
Dans quel pays se trouve la ville de Marrakech ?|Le Maroc|La Tunisie|L’Algérie|L’Égypte
Quelle ville est bâtie sur l’eau et célèbre pour ses gondoles ?|Venise|Amsterdam|Bruges|Naples
Quel est le plus long fleuve de France ?|La Loire|La Seine|Le Rhône|La Garonne
Quelle est la capitale de la Nouvelle-Zélande ?|Wellington|Auckland|Christchurch|Queenstown
Sur quel continent se trouve l’Égypte ?|L’Afrique|L’Asie|L’Europe|L’Océanie`],
science: ['Sciences', `
Quelle planète est la plus proche du Soleil ?|Mercure|Vénus|Mars|La Terre
Quelle est la plus grande planète du système solaire ?|Jupiter|Saturne|Neptune|Uranus|Plus de mille Terres tiendraient à l’intérieur.
Quel est le symbole chimique de l’or ?|Au|Or|Ag|Go|Il vient du latin aurum.
De quel gaz l’air est-il surtout composé ?|L’azote|L’oxygène|Le gaz carbonique|L’hydrogène|Il représente environ 78 % de l’air.
Combien d’os compte un squelette adulte ?|206|156|256|306|Un bébé en a bien plus : certains se soudent en grandissant.
Quel est l’organe le plus étendu du corps humain ?|La peau|Le foie|Les poumons|L’intestin
À quelle température l’eau bout-elle au niveau de la mer ?|100 °C|90 °C|110 °C|120 °C
Que mesure un sismographe ?|Les tremblements de terre|Le vent|La pluie|Les marées
Quelle vitamine notre peau fabrique-t-elle au soleil ?|La vitamine D|La vitamine C|La vitamine A|La vitamine B12
Quelle planète est célèbre pour ses grands anneaux ?|Saturne|Mars|Vénus|Mercure
Combien de temps la Terre met-elle pour tourner autour du Soleil ?|Environ 365 jours|Environ 30 jours|24 heures|Environ 700 jours
Quel scientifique a proposé la théorie de la relativité ?|Albert Einstein|Isaac Newton|Galilée|Louis Pasteur
Qui a découvert le radium avec Pierre Curie ?|Marie Curie|Ada Lovelace|Rosalind Franklin|Irène Joliot-Curie|Elle a reçu deux prix Nobel, en physique et en chimie.
Quelle partie de la plante absorbe l’eau du sol ?|Les racines|Les feuilles|Les fleurs|Les fruits
Comment appelle-t-on la fabrication de sucre par les plantes grâce à la lumière ?|La photosynthèse|La fermentation|L’évaporation|La germination
Quel est l’élément chimique le plus léger ?|L’hydrogène|L’hélium|L’oxygène|Le carbone
De combien de chromosomes disposent la plupart de nos cellules ?|46|23|48|64
Quel est le nom de notre galaxie ?|La Voie lactée|Andromède|La Grande Ourse|Orion
Quel métal est liquide à température ambiante ?|Le mercure|Le plomb|L’étain|L’aluminium
Combien de couleurs compte-t-on d’habitude dans l’arc-en-ciel ?|7|5|6|8
Où se trouve le plus petit os du corps humain ?|Dans l’oreille|Dans le nez|Dans l’orteil|Dans le poignet|C’est l’étrier : il mesure environ trois millimètres.
Quelle force nous retient au sol ?|La gravité|Le magnétisme|L’électricité|La friction
Quel instrument sert à observer les étoiles ?|Le télescope|Le microscope|Le périscope|Le stéthoscope
En quelle année un humain a-t-il marché sur la Lune pour la première fois ?|1969|1959|1975|1981`],
histoire: ['Histoire', `
En quelle année la Bastille a-t-elle été prise ?|1789|1799|1815|1848
Quel roi était surnommé le Roi-Soleil ?|Louis XIV|Louis XVI|François Ier|Henri IV
Quel château Louis XIV a-t-il fait agrandir pour y installer sa cour ?|Versailles|Chambord|Chenonceau|Fontainebleau
Qui était le premier empereur des Français ?|Napoléon Ier|Charlemagne|Louis XVIII|Clovis
En quelle année le mur de Berlin est-il tombé ?|1989|1979|1991|1985
Dans quel pays vivaient les pharaons ?|L’Égypte|La Grèce|L’Iran|L’Inde
Quelle ville romaine a été ensevelie par le Vésuve ?|Pompéi|Rome|Florence|Pise|C’était en l’an 79.
Qui a été la première femme à traverser l’Atlantique en avion, seule aux commandes ?|Amelia Earhart|Bessie Coleman|Hélène Boucher|Valentina Terechkova|C’était en 1932.
Quel paquebot a coulé en avril 1912 ?|Le Titanic|Le Queen Mary|Le France|Le Normandie
Quelle reine d’Égypte a aimé Jules César puis Marc Antoine ?|Cléopâtre|Néfertiti|Hatchepsout|Isis
Qui a été le premier président noir d’Afrique du Sud ?|Nelson Mandela|Desmond Tutu|Kofi Annan|Thabo Mbeki
Quel navigateur a atteint l’Amérique en 1492 ?|Christophe Colomb|Vasco de Gama|Magellan|Jacques Cartier
Pour quelle exposition la tour Eiffel a-t-elle été construite ?|L’Exposition universelle de 1889|L’Exposition universelle de 1900|Les Jeux olympiques de 1924|L’Exposition universelle de 1937
Quel pays a offert la statue de la Liberté aux États-Unis ?|La France|Le Royaume-Uni|L’Italie|L’Espagne
En quelle année la Première Guerre mondiale a-t-elle commencé ?|1914|1912|1918|1939
Qui a prononcé le discours « I have a dream » ?|Martin Luther King|Malcolm X|John F. Kennedy|Barack Obama
Quel peuple naviguait sur des drakkars ?|Les Vikings|Les Romains|Les Aztèques|Les Perses
Où se déroulaient les combats de gladiateurs à Rome ?|Au Colisée|Au Panthéon|Au Forum|Au Vatican
Qui a été le premier humain dans l’espace ?|Youri Gagarine|Neil Armstrong|Buzz Aldrin|John Glenn|Son vol, en 1961, a duré moins de deux heures.
Quelle civilisation a bâti Tenochtitlan, la future Mexico ?|Les Aztèques|Les Incas|Les Mayas|Les Olmèques
En quelle année les femmes françaises ont-elles obtenu le droit de vote ?|1944|1918|1936|1968
Quelle héroïne a délivré Orléans en 1429 ?|Jeanne d’Arc|Aliénor d’Aquitaine|Anne de Bretagne|Jeanne Hachette`],
cinema: ['Films et séries', `
Dans Titanic, qui joue Jack ?|Leonardo DiCaprio|Brad Pitt|Johnny Depp|Matt Damon
Qui a réalisé Jurassic Park ?|Steven Spielberg|James Cameron|George Lucas|Ridley Scott
Dans Le Roi lion, comment s’appelle le père de Simba ?|Mufasa|Scar|Rafiki|Zazu
Dans Harry Potter, dans quelle maison est Harry ?|Gryffondor|Serdaigle|Poufsouffle|Serpentard
Dans Friends, comment s’appelle le café ?|Central Perk|Le MacLaren’s|Monk’s Café|Moe’s
Quelle est la couleur de la pilule que Neo avale dans Matrix ?|Rouge|Bleue|Verte|Blanche
Quel film raconte la vie de Truman, filmée à son insu ?|The Truman Show|Inception|Forrest Gump|Matrix
Dans quel film entend-on « Hakuna Matata » ?|Le Roi lion|Aladdin|Le Livre de la jungle|Tarzan
Qui interprète Iron Man au cinéma ?|Robert Downey Jr.|Chris Evans|Chris Hemsworth|Mark Ruffalo
Dans Stranger Things, comment s’appelle l’héroïne aux pouvoirs ?|Onze|Max|Nancy|Robin
Dans La Casa de papel, quel masque portent les braqueurs ?|Dalí|Picasso|Zorro|Guy Fawkes
Dans La Reine des neiges, comment s’appelle le bonhomme de neige ?|Olaf|Sven|Kristoff|Hans
Dans Ratatouille, quel animal est le cuisinier Rémy ?|Un rat|Une souris|Un hamster|Un écureuil
Dans quelle ville se passe Le Fabuleux Destin d’Amélie Poulain ?|Paris|Lyon|Marseille|Nantes
Quel acteur joue dans Intouchables aux côtés de François Cluzet ?|Omar Sy|Jamel Debbouze|Kad Merad|Jean Dujardin
Qui a réalisé Avatar et Titanic ?|James Cameron|Steven Spielberg|Peter Jackson|Christopher Nolan
Dans Star Wars, qui est le père de Luke ?|Dark Vador|Obi-Wan Kenobi|Yoda|Han Solo
Comment s’appelle le cow-boy de Toy Story ?|Woody|Buzz|Rex|Zigzag
Dans quel film un poisson-clown cherche-t-il son fils ?|Le Monde de Nemo|La Petite Sirène|Gang de requins|Vaiana
Quelle série suit la famille Stark à Winterfell ?|Game of Thrones|The Witcher|Vikings|Outlander
Dans E.T., que répète l’extraterrestre ?|Téléphoner maison|Manger une pizza|Apprendre à nager|Conduire un bus
Quel studio japonais a créé Totoro et Le Voyage de Chihiro ?|Ghibli|Toei|Pixar|Mappa
Qui joue Barbie dans le film de 2023 ?|Margot Robbie|Emma Stone|Ana de Armas|Florence Pugh
Dans Shrek, quel animal accompagne l’ogre partout ?|Un âne|Un cheval|Un chien|Une chèvre`],
musique: ['Musique', `
Qui était surnommé le roi de la pop ?|Michael Jackson|Elvis Presley|Prince|Stevie Wonder
Combien de cordes a une guitare classique ?|6|4|5|8
De quelle ville viennent les Beatles ?|Liverpool|Londres|Manchester|Dublin
Quel groupe a chanté Bohemian Rhapsody ?|Queen|Les Rolling Stones|Pink Floyd|U2
Quel compositeur est devenu sourd ?|Beethoven|Mozart|Chopin|Vivaldi|Il a pourtant écrit sa Neuvième Symphonie en n’entendant presque plus rien.
Qui a composé Les Quatre Saisons ?|Vivaldi|Bach|Mozart|Verdi
De quel pays vient le groupe ABBA ?|La Suède|La Norvège|Le Danemark|Les Pays-Bas
Qui chante « Someone Like You » ?|Adele|Rihanna|Beyoncé|Dua Lipa
Quel chanteur belge a sorti « Alors on danse » ?|Stromae|Damso|Hamza|Roméo Elvis
Qui a chanté « La Vie en rose » ?|Édith Piaf|Barbara|Dalida|Juliette Gréco
D’où vient Bad Bunny ?|Porto Rico|La Colombie|Cuba|L’Espagne
Quelle chanteuse a sorti l’album « 1989 » ?|Taylor Swift|Katy Perry|Lady Gaga|Ariana Grande|C’est son année de naissance.
De quel pays vient Céline Dion ?|Le Canada|La France|La Belgique|La Suisse
Quel duo français porte des casques de robots ?|Daft Punk|Justice|Air|Cassius
Combien de touches a un piano classique ?|88|76|92|100
Quel groupe coréen a chanté « Dynamite » ?|BTS|Blackpink|EXO|Stray Kids
Qui chante « Shape of You » ?|Ed Sheeran|Shawn Mendes|Sam Smith|Harry Styles
Quel chanteur jamaïcain a fait connaître le reggae au monde ?|Bob Marley|Jimi Hendrix|Shaggy|Sean Paul
Quelle famille d’instruments comprend le violon ?|Les cordes|Les vents|Les cuivres|Les percussions
Qui a composé La Flûte enchantée ?|Mozart|Beethoven|Wagner|Haydn
Qui chante « Bad Guy » ?|Billie Eilish|Olivia Rodrigo|Doja Cat|Lorde
Quelle chanteuse est surnommée Queen B ?|Beyoncé|Britney Spears|Björk|Bebe Rexha
Quel rappeur a sorti « Lose Yourself » ?|Eminem|Drake|50 Cent|Jay-Z
Quelle chanteuse colombienne a sorti « Hips Don’t Lie » ?|Shakira|Karol G|Jennifer Lopez|Rosalía`],
animaux: ['Animaux', `
Quel est le plus grand animal du monde ?|La baleine bleue|L’éléphant d’Afrique|Le requin-baleine|La girafe|Son cœur pèse plus de cent kilos.
Quel animal terrestre court le plus vite ?|Le guépard|Le lion|L’antilope|Le lévrier
Combien de cœurs a une pieuvre ?|3|1|2|8
Comment appelle-t-on le petit du cheval ?|Le poulain|Le veau|Le faon|L’agneau
Que mange surtout le panda géant ?|Du bambou|Du poisson|Des fruits|Du miel
Combien de pattes a une araignée ?|8|6|10|12
Quel oiseau ne vole pas mais nage très bien ?|Le manchot|Le cygne|Le canard|Le goéland
Comment s’appelle la femelle du sanglier ?|La laie|La biche|La truie|La hase
Quel est le seul mammifère qui vole vraiment ?|La chauve-souris|L’écureuil volant|Le phalanger|Le lémurien volant
Quel reptile change de couleur ?|Le caméléon|La tortue|Le hérisson|Le castor
Quel est le cri de la chouette ?|Elle hulule|Elle jacasse|Elle roucoule|Elle cacarde
Où vivent les kangourous à l’état sauvage ?|En Australie|En Afrique|En Amérique du Sud|En Inde
Que font les loutres de mer pour ne pas se perdre en dormant ?|Elles se tiennent la patte|Elles s’enterrent|Elles grimpent aux arbres|Elles chantent|Elles s’enroulent aussi dans des algues.
Chez l’hippocampe, qui porte les bébés ?|Le mâle|La femelle|Personne|Les deux
Qui dirige une ruche ?|La reine|Le roi|Le faux bourdon|L’ouvrière la plus âgée
Quel félin vit en groupe, en troupe ?|Le lion|Le tigre|Le léopard|Le lynx
Quelle est la particularité du paresseux ?|Il est très lent|Il ne dort jamais|Il vit sous l’eau|Il a huit pattes
Comment appelle-t-on la maison du lapin sauvage ?|Le terrier|Le nid|La ruche|La tanière
Combien de bosses a un dromadaire ?|1|2|3|Aucune|Le chameau de Bactriane, lui, en a deux.
Quel animal a des empreintes digitales très proches des nôtres ?|Le koala|Le chat|Le dauphin|L’ours
Quel est le plus grand oiseau du monde ?|L’autruche|L’albatros|L’aigle royal|Le condor
De quelle couleur est la langue d’une girafe ?|Violet foncé|Vert|Jaune|Blanc
Combien de temps un chat dort-il par jour, en moyenne ?|12 à 16 heures|4 à 6 heures|8 heures|20 à 22 heures
Quel oiseau est célèbre pour ses plumes en éventail ?|Le paon|Le perroquet|Le flamant rose|Le toucan`],
cuisine: ['Cuisine', `
De quel pays vient la pizza Margherita ?|L’Italie|La Grèce|L’Espagne|Les États-Unis|Rouge, blanc, vert : ce sont les couleurs du drapeau italien.
Quel est l’ingrédient principal du guacamole ?|L’avocat|Le petit pois|Le concombre|Le poivron vert
Avec quoi fait-on le houmous ?|Des pois chiches|Des lentilles|Des haricots blancs|Des fèves
Quel fruit sec entre dans la recette du Nutella ?|La noisette|L’amande|La noix|La cacahuète
Quel fromage met-on dans le tiramisu ?|Le mascarpone|La ricotta|La mozzarella|Le parmesan
De quel pays viennent les sushis ?|Le Japon|La Chine|La Corée|La Thaïlande
Quel plat coréen est fait de chou fermenté et pimenté ?|Le kimchi|Le bibimbap|Le ramen|Le bulgogi
Quelle épice est la plus chère du monde ?|Le safran|La vanille|La cannelle|Le poivre|Il vient d’une fleur, le crocus.
De quelle région vient la quiche lorraine ?|La Lorraine|La Bretagne|La Provence|La Normandie
Quel ingrédient fait lever le pain ?|La levure|Le sel|L’huile|Le sucre glace
Quelle boisson est faite de feuilles infusées ?|Le thé|Le café|Le cidre|La limonade
De quel pays vient la feta ?|La Grèce|La Turquie|L’Italie|La Bulgarie
Quel est l’ingrédient principal d’une meringue, avec le sucre ?|Le blanc d’œuf|Le jaune d’œuf|La crème|Le beurre
De quoi est fait le tofu ?|De soja|De riz|De blé|De lait
Quel légume donne sa couleur rose au bortsch ?|La betterave|La tomate|Le radis|Le chou rouge
Quel dessert flambe-t-on avec de la liqueur d’orange ?|La crêpe Suzette|Le mille-feuille|La tarte Tatin|Le paris-brest
De quel pays vient le plat appelé paella ?|L’Espagne|Le Portugal|Le Mexique|L’Italie
Quelle sauce est faite de basilic, pignons et parmesan ?|Le pesto|L’aïoli|La béchamel|Le tzatziki
Avec quel fruit fait-on la tarte Tatin ?|La pomme|La poire|La prune|L’abricot
De quel pays vient la raclette ?|La Suisse|L’Italie|La Belgique|L’Autriche
De quel pays viennent les tacos ?|Le Mexique|Le Brésil|L’Argentine|L’Espagne
Quelle pâtisserie est faite de deux choux posés l’un sur l’autre ?|La religieuse|Le macaron|Le financier|L’opéra
Quelle est la base d’une béchamel ?|Beurre, farine et lait|Œufs et huile|Tomate et oignon|Crème et citron
Quel fruit séché donne le pruneau ?|La prune|Le raisin|La figue|L’abricot`],
sport: ['Sport', `
Combien de joueurs une équipe de football aligne-t-elle sur le terrain ?|11|10|12|9
Tous les combien les Jeux olympiques d’été ont-ils lieu ?|Tous les 4 ans|Tous les 2 ans|Tous les 5 ans|Tous les ans
Dans quelle ville les Jeux olympiques d’été de 2024 ont-ils eu lieu ?|Paris|Tokyo|Los Angeles|Londres
Quelle distance fait un marathon ?|42,195 km|40 km|50 km|38,5 km
Quelle couleur porte le leader du Tour de France ?|Jaune|Vert|Blanc à pois rouges|Bleu
Quel pays a gagné la Coupe du monde de football 2022 ?|L’Argentine|La France|Le Brésil|La Croatie
Dans quel sport s’est illustré Rafael Nadal ?|Le tennis|Le golf|Le football|Le cyclisme
Combien d’anneaux a le drapeau olympique ?|5|4|6|7|Ils représentent l’union des cinq continents.
Dans quel sport marque-t-on des paniers ?|Le basket-ball|Le handball|Le volley-ball|Le rugby
Quel Jamaïcain détient le record du monde du 100 mètres ?|Usain Bolt|Yohan Blake|Asafa Powell|Carl Lewis|9 secondes 58, à Berlin en 2009.
Combien de points vaut un essai au rugby à XV ?|5|3|7|4
Dans quel sport utilise-t-on un volant ?|Le badminton|Le squash|Le padel|Le ping-pong
Quel art martial japonais signifie « voie de la souplesse » ?|Le judo|Le karaté|Le sumo|Le kendo
Combien de sets faut-il gagner chez les hommes à Roland-Garros ?|3|2|4|5
Au judo, quelle ceinture vient juste avant la noire ?|La marron|La bleue|La verte|La orange
Quel nageur a gagné le plus de médailles olympiques ?|Michael Phelps|Ian Thorpe|Mark Spitz|Léon Marchand|Il en a 28, dont 23 en or.
Dans quel sport fait-on un strike ?|Le bowling|Le billard|Le golf|Les fléchettes
Quelle gymnaste américaine a donné son nom à plusieurs figures ?|Simone Biles|Nadia Comaneci|Serena Williams|Suni Lee
En quelle année la France a-t-elle gagné sa première Coupe du monde de football ?|1998|1984|2000|2018
Sur quelle surface joue-t-on à Roland-Garros ?|La terre battue|Le gazon|Le parquet|Le béton
Comment s’appelle le terrain de boxe ?|Le ring|Le tatami|Le court|La piste
Combien de joueuses une équipe de volley a-t-elle sur le terrain ?|6|5|7|8`],
art: ['Arts et langue', `
Qui a peint La Joconde ?|Léonard de Vinci|Michel-Ange|Raphaël|Botticelli
Dans quel musée est exposée La Joconde ?|Le Louvre|Le musée d’Orsay|Le Prado|Les Offices
Qui a peint La Nuit étoilée ?|Vincent van Gogh|Claude Monet|Paul Cézanne|Paul Gauguin
Qui a écrit Les Misérables ?|Victor Hugo|Émile Zola|Honoré de Balzac|Gustave Flaubert
Qui a écrit Le Petit Prince ?|Antoine de Saint-Exupéry|Jules Verne|Marcel Pagnol|Albert Camus
Que demande le Petit Prince à l’aviateur de dessiner ?|Un mouton|Une rose|Un renard|Un avion
Qui a écrit Roméo et Juliette ?|William Shakespeare|Molière|Charles Dickens|Oscar Wilde
Quel peintre est célèbre pour ses nymphéas ?|Claude Monet|Edgar Degas|Pablo Picasso|Henri Matisse
Quel peintre espagnol a peint Guernica ?|Pablo Picasso|Salvador Dalí|Joan Miró|Francisco de Goya
Qui a écrit Harry Potter ?|J. K. Rowling|J. R. R. Tolkien|Philip Pullman|Rick Riordan
Quelle est la langue qui compte le plus de locuteurs natifs ?|Le chinois mandarin|L’anglais|L’espagnol|L’hindi
Quel est le pluriel de « cheval » ?|Chevaux|Chevals|Chevauls|Chevales
Que veut dire « sayonara » en japonais ?|Au revoir|Bonjour|Merci|Je t’aime
Quel sculpteur a créé Le Penseur ?|Auguste Rodin|Camille Claudel|Donatello|Michel-Ange
Quel auteur a écrit Vingt Mille Lieues sous les mers ?|Jules Verne|Alexandre Dumas|Victor Hugo|Stendhal
Quel détective habite au 221B Baker Street ?|Sherlock Holmes|Hercule Poirot|Arsène Lupin|Maigret
Comment dit-on « je t’aime » en italien ?|Ti amo|Te quiero|Ich liebe dich|Eu te amo
Quelle artiste mexicaine a peint de nombreux autoportraits ?|Frida Kahlo|Tamara de Lempicka|Georgia O’Keeffe|Berthe Morisot
Combien de lettres compte l’alphabet français ?|26|24|25|28
Quel alphabet utilise-t-on en Russie ?|Le cyrillique|Le latin|Le grec|L’arabe
Qui a écrit L’Avare et Le Malade imaginaire ?|Molière|Racine|Corneille|Voltaire
Quel mot désigne un poème japonais de trois vers ?|Le haïku|Le sonnet|Le manga|L’origami
Quelle fable met en scène un oiseau et son fromage ?|Le Corbeau et le Renard|La Cigale et la Fourmi|Le Lièvre et la Tortue|Le Loup et l’Agneau`],
pop: ['Jeux et mangas', `
Quel métier Mario exerce-t-il ?|Plombier|Cuisinier|Pompier|Boulanger|Dans son tout premier jeu, il était charpentier.
Quel Pokémon accompagne Sacha partout ?|Pikachu|Évoli|Salamèche|Carapuce
De quelle couleur est Sonic ?|Bleu|Rouge|Vert|Jaune
Dans Zelda, comment s’appelle le héros ?|Link|Zelda|Ganon|Epona
Dans Minecraft, quel monstre vert explose ?|Le Creeper|Le Zombie|L’Enderman|Le Squelette
Quel est le rêve de Luffy dans One Piece ?|Devenir le roi des pirates|Devenir Hokage|Devenir maître Pokémon|Devenir cuisinier
Quel démon-renard est enfermé dans Naruto ?|Kyubi|Shukaku|Gamabunta|Itachi
Combien faut-il de Dragon Ball pour invoquer le dragon ?|7|5|6|9
Dans Among Us, qui faut-il démasquer ?|L’imposteur|Le capitaine|Le robot|Le fantôme
Dans quel jeu fait-on tomber des blocs de quatre carrés ?|Tetris|Pac-Man|Pong|Snake
Dans Animal Crossing, qui te vend ta maison ?|Tom Nook|Marie|Kéké|Rounard
Quel personnage rose aspire ses ennemis ?|Kirby|Rondoudou|Yoshi|Toad
Quelle amie de Mario règne sur le royaume Champignon ?|La princesse Peach|Daisy|Harmonie|Pauline
Dans Mario Kart, que lance-t-on pour viser le premier ?|La carapace bleue|La banane|Le champignon|L’étoile
Dans Death Note, qu’arrive-t-il si un nom est écrit dans le carnet ?|La personne meurt|Elle devient riche|Elle oublie tout|Elle rajeunit
Dans L’Attaque des Titans, qu’est-ce qui protège l’humanité ?|De grands murs|Un dôme|Une île volante|Un volcan
Comment s’appelle la petite sœur de Tanjiro dans Demon Slayer ?|Nezuko|Mitsuri|Kanao|Shinobu
Dans quel jeu construit-on tout en étant cent joueurs sur une île ?|Fortnite|FIFA|Rocket League|Overwatch
Quel célèbre personnage jaune mange des pastilles dans un labyrinthe ?|Pac-Man|Bomberman|Crash|Rayman
Avec quelle pierre Pikachu évolue-t-il ?|La pierre foudre|La pierre feu|La pierre eau|La pierre lune
Dans Détective Conan, qui était Conan avant de rajeunir ?|Un lycéen détective|Un policier|Un médecin|Un journaliste
Dans Les Sims, comment appelle-t-on le losange vert au-dessus des personnages ?|Le plumbob|Le simcoin|Le diamant|Le curseur
Dans My Hero Academia, comment appelle-t-on un super-pouvoir ?|Un Alter|Un Stand|Un Chakra|Un Zanpakuto`],
amour: ['Amour', `
Quel jour fête-t-on la Saint-Valentin ?|Le 14 février|Le 14 mars|Le 1er février|Le 21 juin
Qui est le dieu romain de l’amour ?|Cupidon|Mars|Mercure|Neptune
Quelle déesse grecque est celle de l’amour ?|Aphrodite|Athéna|Héra|Artémis
Dans quelle ville vivent Roméo et Juliette ?|Vérone|Venise|Rome|Milan
Quelle fleur effeuille-t-on en disant « il m’aime, un peu, beaucoup » ?|La marguerite|La rose|La tulipe|Le lys
Au bout de combien d’années fête-t-on les noces d’or ?|50 ans|25 ans|40 ans|60 ans
Au bout de combien d’années fête-t-on les noces d’argent ?|25 ans|10 ans|20 ans|30 ans
Quel monument indien a été bâti par amour pour une épouse disparue ?|Le Taj Mahal|Le Fort Rouge|Le temple du Lotus|Le palais des Vents
Quelle hormone est surnommée hormone des câlins ?|L’ocytocine|L’adrénaline|L’insuline|La mélatonine
Sur quel pont parisien les couples accrochaient-ils des cadenas ?|Le pont des Arts|Le pont Alexandre III|Le pont Mirabeau|Le Pont-Neuf
À quel doigt porte-t-on l’alliance en France ?|L’annulaire|L’index|Le majeur|Le pouce
Qui est l’amoureux de la Belle dans le conte ?|La Bête|Gaston|Le prince Éric|Aladdin
Dans La La Land, dans quelle ville les amoureux se rencontrent-ils ?|Los Angeles|New York|Chicago|Paris
Comment dit-on « je t’aime » en allemand ?|Ich liebe dich|Ti amo|I love you|Jag älskar dig
Que signifie « te quiero » ?|Je t’aime, en espagnol|Tu me manques, en italien|Bonne nuit, en portugais|Merci, en espagnol
Quel animal est connu pour former des couples très fidèles ?|Le cygne|Le coucou|Le chat|Le lapin
Que scelle-t-on en croisant les petits doigts ?|Une promesse|Une dispute|Un pari|Un secret de famille
Dans Coup de foudre à Notting Hill, quel est le métier d’Anna Scott ?|Actrice|Libraire|Chanteuse|Journaliste
Quelle ville est surnommée la Ville de l’amour ?|Paris|Londres|Berlin|Lisbonne
Dans La Belle et le Clochard, quel plat partagent-ils ?|Des spaghettis|Une pizza|Une glace|Un poulet
Au Japon, qui offre d’habitude du chocolat le 14 février ?|Les femmes|Les hommes|Les enfants|Les grands-parents|Les hommes répondent un mois plus tard, pour le White Day.`],
};
const lire = (x, n) => { const [q, a, b, c, d, i] = x.split('|'); return { q, r: [a, b, c, d], i: i || '', n }; }, liste = (t) => t.trim().split('\n');
Q.tech = ['Techno et internet', ''];
/** v : niveau de chaque question (n), de 1 débutant à 3 expert */
export const THEMES = Object.fromEntries(Object.entries(Q).map(([k, [n, t]]) => [k, { n, l: [...(t ? liste(t).map((x, i) => lire(x, +NIVEAUX[k][i])) : []), ...PLUS[k].flatMap((p, v) => liste(p).map((x) => lire(x, v + 1)))] }]));
export const DIFFICULTES = [[0, 'Tous niveaux'], [1, 'Débutant'], [2, 'Intermédiaire'], [3, 'Expert']];
/** toutes les questions, à la suite : [thème, numéro] */
export const TOUTES = Object.entries(THEMES).flatMap(([k, { l }]) => l.map((_, i) => [k, i]));
/** passe le quiz en anglais (voir trivia-en.js) */
export function anglais({ NOMS, EN }) { for (const [k, T] of Object.entries(THEMES)) { T.n = NOMS[k]; liste(EN[k]).forEach((x, i) => { const [q, a, b, c, d, f] = x.split('|'), o = T.l[i]; o.q = q; if (a) o.r = [a, b, c, d].map((y, j) => y === '=' ? o.r[j] : y); o.i = f || ''; }); } }
