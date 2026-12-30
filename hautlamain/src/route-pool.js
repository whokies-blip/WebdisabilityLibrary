// The questions of "The Road" that somebody wrote: level | French | English | the right answer | wrong ones. "a = b": French = English.
// Short on purpose: they are read while running. Only facts that do not change. scripts in the tests check the shape of each line.
export const POOL = `
1|Combien de pattes a une araignée ?|How many legs does a spider have?|8|6|10
1|Combien de pattes a un insecte ?|How many legs does an insect have?|6|8|4
1|Quel animal produit le miel ?|Which animal makes honey?|L'abeille = The bee|La guêpe = The wasp|La fourmi = The ant
1|Quel est le petit de la vache ?|What is a baby cow called?|Le veau = A calf|Le poulain = A foal|L'agneau = A lamb
1|Quel est le petit de la jument ?|What is a baby horse called?|Le poulain = A foal|Le veau = A calf|Le chevreau = A kid
1|Que mange surtout le panda géant ?|What does the giant panda mostly eat?|Du bambou = Bamboo|Du poisson = Fish|Des baies = Berries
1|Quel est le plus grand animal du monde ?|What is the largest animal in the world?|La baleine bleue = Blue whale|L'éléphant = Elephant|Le requin-baleine = Whale shark
1|Quel animal terrestre court le plus vite ?|Which land animal runs the fastest?|Le guépard = The cheetah|Le lion = The lion|Le cheval = The horse
1|Quel est l'animal le plus haut ?|Which animal is the tallest?|La girafe = The giraffe|L'éléphant = The elephant|L'autruche = The ostrich
1|Quel oiseau ne sait pas voler ?|Which bird cannot fly?|Le manchot = The penguin|L'aigle = The eagle|Le pélican = The pelican
1|Où vivent les ours polaires ?|Where do polar bears live?|En Arctique = The Arctic|En Antarctique = Antarctica|En Patagonie = Patagonia
1|Quel arbre donne des glands ?|Which tree bears acorns?|Le chêne = The oak|Le sapin = The fir|Le bouleau = The birch
1|Que devient la chenille ?|What does a caterpillar turn into?|Un papillon = A butterfly|Une abeille = A bee|Une araignée = A spider
1|Que devient le têtard ?|What does a tadpole turn into?|Une grenouille = A frog|Un poisson = A fish|Un lézard = A lizard
1|Quel animal dort la tête en bas ?|Which animal sleeps upside down?|La chauve-souris = The bat|La chouette = The owl|L'écureuil = The squirrel
1|Un animal nocturne est actif…|A nocturnal animal is active…|la nuit = at night|à midi = at noon|en hiver = in winter
1|Quel animal construit des barrages ?|Which animal builds dams?|Le castor = The beaver|La loutre = The otter|Le hérisson = The hedgehog
1|Quel insecte brille la nuit ?|Which insect glows at night?|La luciole = The firefly|La coccinelle = The ladybird|Le grillon = The cricket
1|Que mange un herbivore ?|What does a herbivore eat?|Des plantes = Plants|De la viande = Meat|Des insectes = Insects
1|Quel dinosaure avait trois cornes ?|Which dinosaur had three horns?|Le tricératops = Triceratops|Le tyrannosaure = Tyrannosaurus|Le diplodocus = Diplodocus
1|Lequel peut vivre plus de 100 ans ?|Which can live over 100 years?|La tortue géante = Giant tortoise|Le chat = The cat|Le cheval = The horse
2|Où vivent les manchots empereurs ?|Where do emperor penguins live?|En Antarctique = Antarctica|En Arctique = The Arctic|En Alaska = Alaska
2|Combien de bosses a un dromadaire ?|How many humps does a dromedary have?|1|2|3
2|Combien de cœurs a une pieuvre ?|How many hearts does an octopus have?|3|1|8
2|Quel mammifère sait vraiment voler ?|Which mammal can truly fly?|La chauve-souris = The bat|L'écureuil volant = Flying squirrel|Le paresseux = The sloth
2|Le dauphin est…|A dolphin is…|un mammifère = a mammal|un poisson = a fish|un amphibien = an amphibian
2|Le requin est…|A shark is…|un poisson = a fish|un mammifère = a mammal|un reptile = a reptile
2|Pour les botanistes, la tomate est…|To a botanist, a tomato is…|un fruit = a fruit|une racine = a root|une feuille = a leaf
2|Quel gaz sert à la photosynthèse ?|Which gas do plants need for photosynthesis?|Le CO₂ = CO₂|L'hélium = Helium|Le méthane = Methane
2|Quel est le plus grand félin ?|What is the largest cat?|Le tigre = The tiger|Le lion = The lion|Le jaguar = The jaguar
2|Quel oiseau pond le plus gros œuf ?|Which bird lays the largest egg?|L'autruche = The ostrich|Le cygne = The swan|L'aigle = The eagle
2|Quel mammifère pond des œufs ?|Which mammal lays eggs?|L'ornithorynque = The platypus|Le kangourou = The kangaroo|Le tatou = The armadillo
2|Quel oiseau est le plus rapide en piqué ?|Which bird is the fastest in a dive?|Le faucon pèlerin = Peregrine falcon|L'aigle royal = Golden eagle|L'hirondelle = The swallow
2|Qui étudie les fossiles ?|Who studies fossils?|Un paléontologue = A palaeontologist|Un astronome = An astronomer|Un botaniste = A botanist
3|Quel conifère perd ses aiguilles en hiver ?|Which conifer loses its needles in winter?|Le mélèze = The larch|Le sapin = The fir|Le pin = The pine
3|Combien de temps une éléphante porte-t-elle son petit ?|How long is an elephant pregnant?|22 mois = 22 months|9 mois = 9 months|14 mois = 14 months
3|Combien de poches a l'estomac d'une vache ?|How many chambers has a cow's stomach?|4|2|6
3|Quel animal a des empreintes digitales comme nous ?|Which animal has fingerprints like ours?|Le koala = The koala|Le panda = The panda|Le castor = The beaver
3|De quoi est fait le squelette d'un requin ?|What is a shark's skeleton made of?|De cartilage = Cartilage|D'os = Bone|De corne = Horn
3|Les grands dinosaures ont disparu il y a…|The big dinosaurs died out … years ago|66 millions d'années = 66 million|6 millions d'années = 6 million|600 millions d'années = 600 million
1|Quel organe pompe le sang ?|Which organ pumps blood?|Le cœur = The heart|Le foie = The liver|Le poumon = The lung
1|À quelle température l'eau gèle-t-elle ?|At what temperature does water freeze?|0 °C|10 °C|20 °C
1|À quelle température l'eau bout-elle ?|At what temperature does water boil?|100 °C|60 °C|200 °C
1|Quelle est la formule de l'eau ?|What is the formula for water?|H₂O|CO₂|O₂
1|Quelle étoile est la plus proche de nous ?|Which star is closest to us?|Le Soleil = The Sun|Sirius|L'étoile polaire = The North Star
1|Quelle planète est célèbre pour ses anneaux ?|Which planet is famous for its rings?|Saturne = Saturn|Mars|Vénus = Venus
1|Quelle est la planète rouge ?|Which is the red planet?|Mars|Jupiter|Neptune
1|La Terre fait le tour du Soleil en…|The Earth goes round the Sun in…|un an = one year|un mois = one month|un jour = one day
1|La Terre tourne sur elle-même en…|The Earth spins once in…|24 heures = 24 hours|7 jours = 7 days|1 an = 1 year
1|Quelle force nous retient au sol ?|Which force keeps us on the ground?|La gravité = Gravity|Le magnétisme = Magnetism|Le vent = The wind
1|En peinture, bleu et jaune donnent…|In paint, blue and yellow make…|du vert = green|de l'orange = orange|du violet = purple
1|En peinture, rouge et jaune donnent…|In paint, red and yellow make…|de l'orange = orange|du vert = green|du violet = purple
1|En peinture, bleu et rouge donnent…|In paint, blue and red make…|du violet = purple|du vert = green|de l'orange = orange
1|Combien de couleurs compte-t-on dans l'arc-en-ciel ?|How many colours do we count in a rainbow?|7|5|10
1|De quoi est fait un nuage ?|What is a cloud made of?|D'eau = Water|De fumée = Smoke|De poussière = Dust
1|Que crache un volcan ?|What comes out of a volcano?|De la lave = Lava|Du pétrole = Oil|Du sable = Sand
1|Combien de jours a une année bissextile ?|How many days are in a leap year?|366|365|364
1|Combien de minutes dans deux heures ?|How many minutes in two hours?|120|100|90
1|Combien font deux douzaines ?|How many is two dozen?|24|20|12
1|Combien de côtés a un hexagone ?|How many sides does a hexagon have?|6|5|8
1|Combien de côtés a un pentagone ?|How many sides does a pentagon have?|5|6|4
1|Qui étudie les étoiles ?|Who studies the stars?|Un astronome = An astronomer|Un géologue = A geologist|Un biologiste = A biologist
2|Combien de côtés a un octogone ?|How many sides does an octagon have?|8|6|10
2|Combien de faces a un cube ?|How many faces does a cube have?|6|4|8
2|Combien de degrés a un angle droit ?|How many degrees in a right angle?|90|45|180
2|Avec les dents de sagesse, un adulte a…|Counting wisdom teeth, an adult has…|32 dents = 32 teeth|24 dents = 24 teeth|40 dents = 40 teeth
2|Quel est l'os le plus long du corps ?|What is the longest bone in the body?|Le fémur = The femur|Le tibia = The tibia|L'humérus = The humerus
2|Combien d'os a un adulte ?|How many bones does an adult have?|206|106|406
2|Quel est le plus grand organe du corps ?|What is the body's largest organ?|La peau = The skin|Le foie = The liver|Le cerveau = The brain
2|Quelle vitamine la peau fabrique-t-elle au soleil ?|Which vitamin does skin make in sunlight?|La D = D|La C = C|La B12 = B12
2|Quel est le symbole de l'or ?|What is the symbol for gold?|Au|Ag|Go
2|Quel est le symbole du fer ?|What is the symbol for iron?|Fe|Fr|Ir
2|Quelle est la plus grande planète ?|Which is the largest planet?|Jupiter|Saturne = Saturn|Neptune
2|Combien de planètes a le Système solaire ?|How many planets are in the Solar System?|8|7|10
2|Quelle planète est la plus proche du Soleil ?|Which planet is closest to the Sun?|Mercure = Mercury|Vénus = Venus|Mars
2|Qui a marché le premier sur la Lune ?|Who first walked on the Moon?|Neil Armstrong|Buzz Aldrin|Youri Gagarine = Yuri Gagarin
2|En quelle année a-t-on marché sur la Lune ?|In what year did people first walk on the Moon?|1969|1959|1979
2|La lumière du Soleil nous arrive en…|Sunlight reaches us in about…|8 minutes|8 secondes = 8 seconds|8 heures = 8 hours
2|Qui a énoncé la loi de la gravitation ?|Who stated the law of gravitation?|Newton|Einstein|Pasteur
2|Qui est l'auteur de E = mc² ?|Who gave us E = mc²?|Einstein|Newton|Galilée = Galileo
2|Que cherchait à comprendre Marie Curie ?|What did Marie Curie study?|La radioactivité = Radioactivity|Les volcans = Volcanoes|Les étoiles = The stars
2|Quel métal est liquide à 20 °C ?|Which metal is liquid at 20 °C?|Le mercure = Mercury|Le plomb = Lead|L'étain = Tin
2|Quel minéral est le plus dur ?|Which mineral is the hardest?|Le diamant = Diamond|Le quartz = Quartz|Le talc = Talc
2|Que mesure un baromètre ?|What does a barometer measure?|La pression = Pressure|Le vent = Wind|La pluie = Rain
2|Que détecte un sismographe ?|What does a seismograph detect?|Les séismes = Earthquakes|Les orages = Storms|Les marées = Tides
2|Que mesure-t-on en décibels ?|What is measured in decibels?|Le son = Sound|La lumière = Light|Le poids = Weight
2|Qu'est-ce qui provoque surtout les marées ?|What mainly causes the tides?|La Lune = The Moon|Le vent = The wind|Les volcans = Volcanoes
2|Combien vaut à peu près pi ?|About how much is pi?|3,14 = 3.14|2,71 = 2.71|1,41 = 1.41
2|Quelle est la racine carrée de 81 ?|What is the square root of 81?|9|8|18
2|Quel nombre est premier ?|Which number is prime?|17|15|21
3|Quel gaz est le plus présent dans l'air ?|Which gas makes up most of the air?|L'azote = Nitrogen|L'oxygène = Oxygen|Le CO₂ = CO₂
3|Quel est le symbole du sodium ?|What is the symbol for sodium?|Na|So|Sd
3|Quel est le symbole de l'argent ?|What is the symbol for silver?|Ag|Ar|Si
3|Quel est le symbole du potassium ?|What is the symbol for potassium?|K|P|Po
3|Qui a découvert la pénicilline ?|Who discovered penicillin?|Fleming|Pasteur|Darwin
3|Qui a écrit « L'Origine des espèces » ?|Who wrote "On the Origin of Species"?|Darwin|Mendel|Pasteur
3|En quelle unité mesure-t-on le courant électrique ?|Which unit measures electric current?|L'ampère = The ampere|Le volt = The volt|Le watt = The watt
3|Combien de zéros a un milliard ?|How many zeros are in one billion?|9|6|12
3|Quelle part de la Terre est couverte d'eau ?|How much of the Earth is covered in water?|71 %|51 %|91 %
3|La Lune revient à la même phase tous les…|The Moon returns to the same phase every…|29 jours environ = 29 days or so|14 jours environ = 14 days or so|60 jours environ = 60 days or so
1|Quel est le plus grand océan ?|Which is the largest ocean?|Le Pacifique = The Pacific|L'Atlantique = The Atlantic|L'océan Indien = The Indian Ocean
1|Quel est le plus haut sommet du monde ?|What is the highest mountain in the world?|L'Everest = Everest|Le mont Blanc = Mont Blanc|Le Kilimandjaro = Kilimanjaro
1|Dans quelle ville est la tour Eiffel ?|Which city has the Eiffel Tower?|Paris|Lyon|Bruxelles = Brussels
1|Dans quelle ville est la statue de la Liberté ?|Which city has the Statue of Liberty?|New York|Los Angeles|Chicago
1|Dans quelle ville est Big Ben ?|Which city has Big Ben?|Londres = London|Dublin|Édimbourg = Edinburgh
1|Où est la tour de Pise ?|Where is the Leaning Tower of Pisa?|En Italie = Italy|En Espagne = Spain|En Grèce = Greece
1|Où sont les pyramides de Gizeh ?|Where are the pyramids of Giza?|En Égypte = Egypt|Au Maroc = Morocco|En Turquie = Turkey
1|Où est la Grande Muraille ?|Where is the Great Wall?|En Chine = China|Au Japon = Japan|En Inde = India
1|Sur quel continent est le Sahara ?|Which continent has the Sahara?|L'Afrique = Africa|L'Asie = Asia|L'Amérique = America
1|Où vivent les kangourous sauvages ?|Where do wild kangaroos live?|En Australie = Australia|Au Brésil = Brazil|En Inde = India
1|Où est le mont Fuji ?|Where is Mount Fuji?|Au Japon = Japan|En Chine = China|Au Népal = Nepal
1|Quel pays a la forme d'une botte ?|Which country is shaped like a boot?|L'Italie = Italy|L'Espagne = Spain|La Suède = Sweden
1|Quel pays n'est pas en Europe ?|Which country is not in Europe?|Le Pérou = Peru|La Norvège = Norway|La Hongrie = Hungary
2|Quel est le plus grand pays du monde ?|What is the largest country in the world?|La Russie = Russia|Le Canada = Canada|La Chine = China
2|Quel est le plus petit pays du monde ?|What is the smallest country in the world?|Le Vatican = Vatican City|Monaco|Malte = Malta
2|Dans quelle ville est le Colisée ?|Which city has the Colosseum?|Rome|Athènes = Athens|Naples
2|Où est le Machu Picchu ?|Where is Machu Picchu?|Au Pérou = Peru|Au Mexique = Mexico|Au Chili = Chile
2|Où est le Taj Mahal ?|Where is the Taj Mahal?|En Inde = India|En Iran = Iran|En Turquie = Turkey
2|Dans quelle ville est la Sagrada Família ?|Which city has the Sagrada Família?|Barcelone = Barcelona|Madrid|Lisbonne = Lisbon
2|Quel fleuve traverse Paris ?|Which river runs through Paris?|La Seine = The Seine|La Loire = The Loire|Le Rhône = The Rhône
2|Quel fleuve traverse Londres ?|Which river runs through London?|La Tamise = The Thames|La Severn = The Severn|Le Rhin = The Rhine
2|Quel fleuve traverse l'Égypte ?|Which river runs through Egypt?|Le Nil = The Nile|Le Niger = The Niger|Le Congo = The Congo
2|Dans quel pays l'Amazone finit-il sa course ?|In which country does the Amazon reach the sea?|Au Brésil = Brazil|Au Pérou = Peru|En Colombie = Colombia
2|Quelle île fait partie de l'Italie ?|Which island is part of Italy?|La Sardaigne = Sardinia|La Corse = Corsica|La Crète = Crete
2|À quel pays appartient la Crète ?|Which country does Crete belong to?|La Grèce = Greece|L'Italie = Italy|Chypre = Cyprus
2|Quelle est la monnaie du Japon ?|What is the currency of Japan?|Le yen = The yen|Le yuan = The yuan|Le won = The won
2|Quelle est la monnaie du Royaume-Uni ?|What is the currency of the United Kingdom?|La livre = The pound|L'euro = The euro|Le dollar = The dollar
2|Quelle langue parle-t-on au Brésil ?|Which language is spoken in Brazil?|Le portugais = Portuguese|L'espagnol = Spanish|Le français = French
2|Quelle langue parle-t-on en Autriche ?|Which language is spoken in Austria?|L'allemand = German|Le hongrois = Hungarian|L'italien = Italian
2|Quel désert est en Asie ?|Which desert is in Asia?|Le Gobi = The Gobi|Le Kalahari = The Kalahari|L'Atacama = The Atacama
2|Quel détroit sépare l'Espagne du Maroc ?|Which strait separates Spain and Morocco?|Gibraltar|Le Bosphore = The Bosphorus|Magellan
2|Quel canal relie la Méditerranée à la mer Rouge ?|Which canal links the Mediterranean and the Red Sea?|Suez|Panama|Corinthe = Corinth
2|Dans quelle mer flotte-t-on sans nager ?|In which sea do you float without swimming?|La mer Morte = The Dead Sea|La mer Noire = The Black Sea|La mer Baltique = The Baltic Sea
2|Où est le volcan Etna ?|Where is the volcano Etna?|En Italie = Italy|En Grèce = Greece|En Islande = Iceland
2|Quel pays est à cheval sur deux continents ?|Which country lies on two continents?|La Turquie = Turkey|La Norvège = Norway|Le Pérou = Peru
3|Où est Angkor Vat ?|Where is Angkor Wat?|Au Cambodge = Cambodia|Au Vietnam = Vietnam|En Thaïlande = Thailand
3|Où est Pétra ?|Where is Petra?|En Jordanie = Jordan|En Égypte = Egypt|En Irak = Iraq
3|Quel fleuve traverse Vienne et Budapest ?|Which river runs through Vienna and Budapest?|Le Danube = The Danube|Le Rhin = The Rhine|L'Elbe = The Elbe
3|Quelle est la monnaie de la Suisse ?|What is the currency of Switzerland?|Le franc = The franc|L'euro = The euro|La couronne = The krona
3|Quelle est la monnaie de l'Inde ?|What is the currency of India?|La roupie = The rupee|Le rial = The rial|Le baht = The baht
3|Où est le Kilimandjaro ?|Where is Kilimanjaro?|En Tanzanie = Tanzania|En Éthiopie = Ethiopia|Au Cameroun = Cameroon
3|Quelle langue a le plus de locuteurs natifs ?|Which language has the most native speakers?|Le mandarin = Mandarin|L'anglais = English|L'espagnol = Spanish
3|Outre-mer compris, qui a le plus de fuseaux horaires ?|Counting overseas lands, who has the most time zones?|La France = France|La Russie = Russia|Les États-Unis = The United States
1|Quel peuple a construit le Colisée ?|Who built the Colosseum?|Les Romains = The Romans|Les Grecs = The Greeks|Les Vikings = The Vikings
1|Comment écrivaient les anciens Égyptiens ?|How did the ancient Egyptians write?|En hiéroglyphes = In hieroglyphs|En runes = In runes|En braille = In braille
1|Qui portait une armure et une épée ?|Who wore armour and carried a sword?|Un chevalier = A knight|Un moine = A monk|Un pharaon = A pharaoh
1|Quel navire a coulé en 1912 ?|Which ship sank in 1912?|Le Titanic = The Titanic|Le Bismarck = The Bismarck|Le Mayflower = The Mayflower
2|Quand a commencé la Révolution française ?|When did the French Revolution begin?|1789|1689|1889
2|Quand le mur de Berlin est-il tombé ?|When did the Berlin Wall fall?|1989|1969|2001
2|Quand a commencé la Première Guerre mondiale ?|When did the First World War begin?|1914|1939|1870
2|Quand a fini la Seconde Guerre mondiale ?|When did the Second World War end?|1945|1918|1962
2|Quand Colomb a-t-il atteint l'Amérique ?|When did Columbus reach America?|1492|1392|1692
2|Qui était surnommé le Roi-Soleil ?|Who was called the Sun King?|Louis XIV|Louis XVI|Charlemagne
2|Quel peuple a construit le Machu Picchu ?|Who built Machu Picchu?|Les Incas = The Incas|Les Mayas = The Maya|Les Aztèques = The Aztecs
2|Quelle reine d'Égypte a aimé Marc Antoine ?|Which queen of Egypt loved Mark Antony?|Cléopâtre = Cleopatra|Néfertiti = Nefertiti|Athéna = Athena
2|Quelle ville le Vésuve a-t-il ensevelie ?|Which city did Vesuvius bury?|Pompéi = Pompeii|Carthage|Sparte = Sparta
2|Qui a lancé l'imprimerie en Europe ?|Who brought printing to Europe?|Gutenberg|Galilée = Galileo|Magellan
2|Sur quelle île Napoléon est-il né ?|On which island was Napoleon born?|La Corse = Corsica|La Sicile = Sicily|Malte = Malta
2|Qui a conduit l'Inde vers l'indépendance sans violence ?|Who led India to independence without violence?|Gandhi|Mandela|Bolívar
2|Quel pays Nelson Mandela a-t-il présidé ?|Which country did Nelson Mandela lead?|L'Afrique du Sud = South Africa|Le Kenya = Kenya|Le Nigeria = Nigeria
2|Qui fut le premier président des États-Unis ?|Who was the first US president?|George Washington|Abraham Lincoln|Thomas Jefferson
2|Qui fut le premier humain dans l'espace ?|Who was the first human in space?|Youri Gagarine = Yuri Gagarin|Neil Armstrong|John Glenn
2|Que voit-on dans la grotte de Lascaux ?|What can be seen in the Lascaux cave?|Des animaux peints = Painted animals|Des momies = Mummies|Des mosaïques = Mosaics
2|Quelle ville s'appelait Constantinople ?|Which city was called Constantinople?|Istanbul|Athènes = Athens|Le Caire = Cairo
3|Sur quelle île Napoléon est-il mort ?|On which island did Napoleon die?|Sainte-Hélène = Saint Helena|Elbe = Elba|La Corse = Corsica
3|Qui fut la première femme dans l'espace ?|Who was the first woman in space?|Terechkova = Tereshkova|Sally Ride|Claudie Haigneré
3|Qui a construit Chichén Itzá ?|Who built Chichén Itzá?|Les Mayas = The Maya|Les Incas = The Incas|Les Romains = The Romans
3|Dans quelle ville Jeanne d'Arc est-elle morte ?|In which city did Joan of Arc die?|Rouen|Orléans|Reims
1|Qui a peint la Joconde ?|Who painted the Mona Lisa?|Léonard de Vinci = Leonardo da Vinci|Picasso|Van Gogh
1|Combien de nains vivent avec Blanche-Neige ?|How many dwarfs live with Snow White?|7|5|9
1|Que perd Cendrillon au bal ?|What does Cinderella lose at the ball?|Une chaussure = A shoe|Une bague = A ring|Un gant = A glove
1|Quand Pinocchio ment, que voit-on grandir ?|When Pinocchio lies, what grows?|Son nez = His nose|Ses oreilles = His ears|Ses pieds = His feet
1|Qui refuse de grandir ?|Who refuses to grow up?|Peter Pan|Robin des Bois = Robin Hood|Merlin
1|Qui est le père de Simba ?|Who is Simba's father?|Mufasa|Scar|Timon
1|Qui a écrit « Harry Potter » ?|Who wrote "Harry Potter"?|J. K. Rowling|Agatha Christie|Roald Dahl
1|Quel chien accompagne Tintin ?|Which dog travels with Tintin?|Milou = Snowy|Idéfix = Dogmatix|Pluto
1|Lequel a des touches noires et blanches ?|Which one has black and white keys?|Le piano = The piano|La trompette = The trumpet|Le tambour = The drum
1|Quel plombier de jeu vidéo porte une casquette rouge ?|Which video game plumber wears a red cap?|Mario|Sonic|Pac-Man
2|Où est exposée la Joconde ?|Where is the Mona Lisa on display?|Au Louvre = The Louvre|Au Prado = The Prado|Au Vatican = The Vatican
2|Qui a peint « La Nuit étoilée » ?|Who painted "The Starry Night"?|Van Gogh|Monet|Picasso
2|Qui a peint « Guernica » ?|Who painted "Guernica"?|Picasso|Dalí|Goya
2|Qui a peint les Nymphéas ?|Who painted the Water Lilies?|Monet|Renoir|Cézanne
2|Qui a sculpté « Le Penseur » ?|Who sculpted "The Thinker"?|Rodin|Michel-Ange = Michelangelo|Bernin = Bernini
2|Qui a écrit « Roméo et Juliette » ?|Who wrote "Romeo and Juliet"?|Shakespeare|Molière|Goethe
2|Qui a écrit « Les Misérables » ?|Who wrote "Les Misérables"?|Victor Hugo|Émile Zola|Balzac
2|Qui a écrit « Le Petit Prince » ?|Who wrote "The Little Prince"?|Saint-Exupéry|Jules Verne|Roald Dahl
2|Qui a imaginé le capitaine Nemo ?|Who imagined Captain Nemo?|Jules Verne|H. G. Wells|Tolkien
2|Qui a écrit « Don Quichotte » ?|Who wrote "Don Quixote"?|Cervantes|Dante|Voltaire
2|Qui a écrit « Le Seigneur des anneaux » ?|Who wrote "The Lord of the Rings"?|Tolkien|C. S. Lewis|J. K. Rowling
2|Qui a écrit « Les Trois Mousquetaires » ?|Who wrote "The Three Musketeers"?|Alexandre Dumas|Victor Hugo|Jules Verne
2|Qui a créé Sherlock Holmes ?|Who created Sherlock Holmes?|Conan Doyle|Agatha Christie|Charles Dickens
2|Qui a créé Hercule Poirot ?|Who created Hercule Poirot?|Agatha Christie|Conan Doyle|Ian Fleming
2|Qui a dessiné Tintin ?|Who drew Tintin?|Hergé|Uderzo|Walt Disney
2|Combien de cordes a un violon ?|How many strings does a violin have?|4|6|8
2|Combien de cordes a une guitare classique ?|How many strings does a classical guitar have?|6|4|10
2|Qui a composé « La Flûte enchantée » ?|Who composed "The Magic Flute"?|Mozart|Beethoven|Vivaldi
2|Qui a composé « Les Quatre Saisons » ?|Who composed "The Four Seasons"?|Vivaldi|Bach|Chopin
2|Qui a mis en musique l'Hymne à la joie ?|Who set the "Ode to Joy" to music?|Beethoven|Mozart|Verdi
2|De quel pays vient le flamenco ?|Which country does flamenco come from?|D'Espagne = Spain|D'Italie = Italy|Du Mexique = Mexico
2|De quelle ville venaient les Beatles ?|Which city were the Beatles from?|Liverpool|Londres = London|Dublin
2|De quel pays vient le groupe ABBA ?|Which country is ABBA from?|De Suède = Sweden|De Finlande = Finland|D'Islande = Iceland
2|Qui a réalisé « E.T. » ?|Who directed "E.T."?|Steven Spielberg|George Lucas|Stanley Kubrick
2|Qui a réalisé « Titanic » et « Avatar » ?|Who directed "Titanic" and "Avatar"?|James Cameron|Ridley Scott|Tim Burton
3|Qui a peint « Le Cri » ?|Who painted "The Scream"?|Munch|Klimt|Kandinsky
3|Qui a peint « La Jeune Fille à la perle » ?|Who painted "Girl with a Pearl Earring"?|Vermeer|Rembrandt|Rubens
3|À qui attribue-t-on « L'Odyssée » ?|Who is said to have written "The Odyssey"?|Homère = Homer|Virgile = Virgil|Platon = Plato
3|Combien de touches a un piano moderne ?|How many keys does a modern piano have?|88|66|100
3|Qui a composé « Carmen » ?|Who composed "Carmen"?|Bizet|Verdi|Rossini
3|Qui a composé le « Boléro » ?|Who composed "Boléro"?|Ravel|Debussy|Satie
3|De quel pays vient surtout le tango ?|Which country is tango best known from?|D'Argentine = Argentina|De Cuba = Cuba|Du Portugal = Portugal
1|Au football, une équipe aligne combien de joueurs ?|How many players does a football team field?|11|9|13
1|Combien d'anneaux a le drapeau olympique ?|How many rings are on the Olympic flag?|5|4|6
1|Les Jeux d'été ont lieu tous les…|The Summer Games take place every…|4 ans = 4 years|2 ans = 2 years|5 ans = 5 years
1|Où ont eu lieu les Jeux d'été de 2024 ?|Where were the 2024 Summer Games?|Paris|Tokyo|Rio
1|À quel sport joue-t-on à Wimbledon ?|Which sport is played at Wimbledon?|Au tennis = Tennis|Au golf = Golf|Au rugby = Rugby
1|Quel maillot porte le leader du Tour de France ?|What colour does the Tour de France leader wear?|Jaune = Yellow|Vert = Green|Rouge = Red
1|Au judo, un débutant porte une ceinture…|In judo, a beginner wears a … belt|blanche = white|noire = black|marron = brown
1|Au tennis, que vient-il après 15 ?|In tennis, what comes after 15?|30|20|25
1|Au basket, un tir de très loin vaut…|In basketball, a long-range shot is worth…|3 points|2 points|5 points
2|Au basket, une équipe aligne combien de joueurs ?|How many players does a basketball team field?|5|6|7
2|Au volley, une équipe aligne combien de joueurs ?|How many players does a volleyball team field?|6|5|8
2|Un marathon fait environ…|A marathon is about…|42 km|32 km|52 km
2|Dans quel sport cherche-t-on le « strike » ?|In which sport do you want to bowl a "strike"?|Le bowling = Bowling|L'escrime = Fencing|Le golf = Golf
2|Aux échecs, laquelle va seulement en diagonale ?|In chess, which piece only moves diagonally?|Le fou = The bishop|La tour = The rook|Le roi = The king
2|Combien de cases a un échiquier ?|How many squares are on a chessboard?|64|81|100
2|De quel pays vient le judo ?|Which country does judo come from?|Du Japon = Japan|De Chine = China|De Thaïlande = Thailand
3|Au handball, une équipe aligne combien de joueurs ?|How many players does a handball team field?|7|6|9
3|Où ont eu lieu les Jeux olympiques de 1896 ?|Where were the 1896 Olympic Games?|Athènes = Athens|Paris|Londres = London
1|Avec quel fruit fait-on les pruneaux ?|Which fruit are prunes made from?|La prune = Plums|Le raisin = Grapes|La figue = Figs
1|Quel fruit pousse sur un palmier ?|Which fruit grows on a palm tree?|La noix de coco = The coconut|L'ananas = The pineapple|La pastèque = The watermelon
1|De quel pays vient la pizza ?|Which country does pizza come from?|D'Italie = Italy|De Grèce = Greece|D'Espagne = Spain
1|De quel pays viennent les sushis ?|Which country does sushi come from?|Du Japon = Japan|De Chine = China|De Corée = Korea
1|Quel légume fait pleurer quand on le coupe ?|Which vegetable makes you cry when you cut it?|L'oignon = Onion|La carotte = Carrot|Le navet = Turnip
1|Avec quoi fait-on le chocolat ?|What is chocolate made from?|Du cacao = Cocoa|Du café = Coffee|Des châtaignes = Chestnuts
2|De quel pays vient la paella ?|Which country does paella come from?|D'Espagne = Spain|Du Portugal = Portugal|D'Argentine = Argentina
2|De quoi est fait le houmous ?|What is hummus made from?|De pois chiches = Chickpeas|De lentilles = Lentils|De maïs = Maize
2|Quel fruit met-on dans le guacamole ?|Which fruit goes into guacamole?|L'avocat = Avocado|Le kiwi = Kiwi|Le melon = Melon
2|Quelle épice est la plus chère ?|Which spice is the most expensive?|Le safran = Saffron|Le poivre = Pepper|Le cumin = Cumin
2|De quel pays vient la feta ?|Which country does feta come from?|De Grèce = Greece|De Suisse = Switzerland|De France = France
2|Avec quoi fait-on le tofu ?|What is tofu made from?|Du soja = Soya beans|Du blé = Wheat|Des noix = Walnuts
2|Quel pays récolte le plus de café ?|Which country grows the most coffee?|Le Brésil = Brazil|La Colombie = Colombia|L'Éthiopie = Ethiopia
2|Quel poisson donne le caviar ?|Which fish gives caviar?|L'esturgeon = Sturgeon|Le thon = Tuna|La sardine = Sardine
3|Avec quel lait fait-on le roquefort ?|Which milk is Roquefort made from?|De brebis = Sheep's|De vache = Cow's|De chèvre = Goat's
1|Combien de roues a un tricycle ?|How many wheels does a tricycle have?|3|2|4
1|Combien de lettres a l'alphabet ?|How many letters are in the alphabet?|26|24|30
1|Quel mois a 31 jours ?|Which month has 31 days?|Mai = May|Juin = June|Avril = April
1|Combien de jours a février, en général ?|How many days does February usually have?|28|30|31
1|Quel jour vient après mardi ?|Which day comes after Tuesday?|Mercredi = Wednesday|Jeudi = Thursday|Lundi = Monday
1|Quelle saison suit l'hiver ?|Which season follows winter?|Le printemps = Spring|L'été = Summer|L'automne = Autumn
1|Où se lève le Soleil ?|Where does the Sun rise?|À l'est = In the east|À l'ouest = In the west|Au nord = In the north
1|Un panneau solaire produit…|A solar panel makes…|de l'électricité = electricity|du gaz = gas|de l'eau = water
1|Combien de faces a un dé classique ?|How many faces does an ordinary die have?|6|8|4
2|Que montre l'aiguille d'une boussole ?|What does a compass needle point to?|Le nord = North|Le Soleil = The Sun|La mer = The sea
2|En chiffres romains, X vaut…|In Roman numerals, X is…|10|5|50
2|En chiffres romains, IX vaut…|In Roman numerals, IX is…|9|11|4
2|Quelle écriture se lit du bout des doigts ?|Which writing is read with the fingertips?|Le braille = Braille|Le morse = Morse|Les runes = Runes
2|Combien de cartes a un grand jeu, sans joker ?|How many cards in a full deck, without jokers?|52|42|64
2|Combien de bits dans un octet ?|How many bits are in a byte?|8|10|4
2|Que veulent dire les lettres WWW ?|What does WWW stand for?|World Wide Web|World Web Window|Wide World Wire
2|Qui a fait voler le premier avion à moteur ?|Who flew the first powered plane?|Les frères Wright = The Wright brothers|Les frères Lumière = The Lumière brothers|Les frères Grimm = The Brothers Grimm
2|Qu'ont inventé les frères Montgolfier ?|What did the Montgolfier brothers invent?|Le ballon à air chaud = The hot-air balloon|Le sous-marin = The submarine|Le vélo = The bicycle
2|À quel art pense-t-on avec les frères Lumière ?|Which art are the Lumière brothers known for?|Le cinéma = Cinema|L'opéra = Opera|La danse = Dance
2|Qui a breveté le téléphone en 1876 ?|Who patented the telephone in 1876?|Graham Bell|Thomas Edison|Nikola Tesla
3|En chiffres romains, L vaut…|In Roman numerals, L is…|50|100|500
3|En chiffres romains, D vaut…|In Roman numerals, D is…|500|50|1000
2|Qui est le roi des dieux grecs ?|Who is the king of the Greek gods?|Zeus|Poséidon = Poseidon|Hadès = Hades
2|Qui est le dieu grec de la mer ?|Who is the Greek god of the sea?|Poséidon = Poseidon|Apollon = Apollo|Hermès = Hermes
2|Quel dieu nordique tient un marteau ?|Which Norse god holds a hammer?|Thor|Odin|Loki
2|Quel était le point faible d'Achille ?|What was the weak spot of Achilles?|Le talon = His heel|Le coude = His elbow|L'œil = His eye
2|Combien de travaux Hercule a-t-il accomplis ?|How many labours did Hercules perform?|12|7|10
2|Quel cheval a des ailes ?|Which horse has wings?|Pégase = Pegasus|Bucéphale = Bucephalus|Le cheval de Troie = The Trojan Horse
2|Son regard change les gens en pierre :|Whose gaze turns people to stone?|Méduse = Medusa|Aphrodite|Pénélope = Penelope
3|Qui a tué le Minotaure ?|Who killed the Minotaur?|Thésée = Theseus|Ulysse = Odysseus|Persée = Perseus
`.trim().split('\n');

// Country | English | capital | level | part of the world | a big city people take for the capital
export const CAPITALS = `
de la France|France|Paris|1|eu
de l'Allemagne|Germany|Berlin|1|eu|Munich
de l'Italie|Italy|Rome|1|eu|Milan
de l'Espagne|Spain|Madrid|1|eu|Barcelone = Barcelona
du Portugal|Portugal|Lisbonne = Lisbon|1|eu|Porto
du Royaume-Uni|the United Kingdom|Londres = London|1|eu|Manchester
de l'Irlande|Ireland|Dublin|2|eu
de la Belgique|Belgium|Bruxelles = Brussels|1|eu|Anvers = Antwerp
des Pays-Bas|the Netherlands|Amsterdam|2|eu|Rotterdam
de la Suisse|Switzerland|Berne = Bern|3|eu|Genève = Geneva
de l'Autriche|Austria|Vienne = Vienna|2|eu|Salzbourg = Salzburg
de la Grèce|Greece|Athènes = Athens|1|eu
de la Pologne|Poland|Varsovie = Warsaw|2|eu|Cracovie = Kraków
de la Suède|Sweden|Stockholm|2|eu|Göteborg = Gothenburg
de la Norvège|Norway|Oslo|2|eu|Bergen
du Danemark|Denmark|Copenhague = Copenhagen|2|eu
de la Finlande|Finland|Helsinki|2|eu
de l'Islande|Iceland|Reykjavik|3|eu
de la Hongrie|Hungary|Budapest|2|eu
de la Tchéquie|Czechia|Prague|2|eu
de la Roumanie|Romania|Bucarest = Bucharest|3|eu
de la Bulgarie|Bulgaria|Sofia|3|eu
de la Croatie|Croatia|Zagreb|3|eu|Dubrovnik
de la Slovaquie|Slovakia|Bratislava|3|eu
de la Slovénie|Slovenia|Ljubljana|3|eu
de l'Ukraine|Ukraine|Kiev = Kyiv|2|eu|Odessa
de la Russie|Russia|Moscou = Moscow|1|eu|Saint-Pétersbourg = Saint Petersburg
de la Lettonie|Latvia|Riga|3|eu
de la Lituanie|Lithuania|Vilnius|3|eu
de l'Estonie|Estonia|Tallinn|3|eu
de la Turquie|Turkey|Ankara|2|as|Istanbul
du Japon|Japan|Tokyo|1|as|Kyoto
de la Chine|China|Pékin = Beijing|1|as|Shanghai
de l'Inde|India|New Delhi|2|as|Mumbai
de la Corée du Sud|South Korea|Séoul = Seoul|2|as|Busan
de la Thaïlande|Thailand|Bangkok|2|as
du Vietnam|Vietnam|Hanoï = Hanoi|3|as|Hô Chi Minh-Ville = Ho Chi Minh City
des Philippines|the Philippines|Manille = Manila|3|as
du Népal|Nepal|Katmandou = Kathmandu|3|as
de la Mongolie|Mongolia|Oulan-Bator = Ulaanbaatar|3|as
du Pakistan|Pakistan|Islamabad|3|as|Karachi
de l'Iran|Iran|Téhéran = Tehran|2|as
de l'Irak|Iraq|Bagdad = Baghdad|2|as
du Liban|Lebanon|Beyrouth = Beirut|2|as
de la Jordanie|Jordan|Amman|3|as
de l'Arabie saoudite|Saudi Arabia|Riyad = Riyadh|3|as|La Mecque = Mecca
de l'Égypte|Egypt|Le Caire = Cairo|1|af|Alexandrie = Alexandria
du Maroc|Morocco|Rabat|2|af|Casablanca
de l'Algérie|Algeria|Alger = Algiers|2|af|Oran
de la Tunisie|Tunisia|Tunis|2|af
du Sénégal|Senegal|Dakar|2|af
du Kenya|Kenya|Nairobi|2|af|Mombasa
de l'Éthiopie|Ethiopia|Addis-Abeba = Addis Ababa|3|af
du Nigeria|Nigeria|Abuja|3|af|Lagos
du Ghana|Ghana|Accra|3|af
du Mali|Mali|Bamako|3|af|Tombouctou = Timbuktu
de Madagascar|Madagascar|Antananarivo|3|af
des États-Unis|the United States|Washington|1|am|New York
du Canada|Canada|Ottawa|2|am|Toronto
du Mexique|Mexico|Mexico = Mexico City|1|am|Cancún
du Brésil|Brazil|Brasília|2|am|Rio
de l'Argentine|Argentina|Buenos Aires|1|am
du Chili|Chile|Santiago|2|am
du Pérou|Peru|Lima|2|am|Cuzco = Cusco
de la Colombie|Colombia|Bogota = Bogotá|2|am|Medellín
du Venezuela|Venezuela|Caracas|3|am
de l'Équateur|Ecuador|Quito|3|am
de l'Uruguay|Uruguay|Montevideo|3|am
de Cuba|Cuba|La Havane = Havana|2|am
de l'Australie|Australia|Canberra|2|oc|Sydney
de la Nouvelle-Zélande|New Zealand|Wellington|3|oc|Auckland
`.trim().split('\n');

// Flags easy to draw. v: upright bands, h: lying bands, x: a Nordic cross [ground, cross, inside], o: a disc, +: a cross in the middle
export const FLAGS = `
la France|France|v|#0055a4 #ffffff #ef4135|1
l'Italie|Italy|v|#009246 #ffffff #ce2b37|1
l'Irlande|Ireland|v|#169b62 #ffffff #ff883e|2
la Belgique|Belgium|v|#000000 #fdda24 #ef3340|1
la Roumanie|Romania|v|#002b7f #fcd116 #ce1126|3
le Nigeria|Nigeria|v|#008751 #ffffff #008751|2
le Pérou|Peru|v|#d91023 #ffffff #d91023|3
le Mali|Mali|v|#14b53a #fcd116 #ce1126|3
la Côte d'Ivoire|Ivory Coast|v|#f77f00 #ffffff #009e60|3
l'Allemagne|Germany|h|#000000 #dd0000 #ffce00|1
les Pays-Bas|the Netherlands|h|#ae1c28 #ffffff #21468b|2
la Russie|Russia|h|#ffffff #0039a6 #d52b1e|2
l'Autriche|Austria|h|#ed2939 #ffffff #ed2939|2
la Hongrie|Hungary|h|#cd2a3e #ffffff #436f4d|3
la Bulgarie|Bulgaria|h|#ffffff #00966e #d62612|3
l'Estonie|Estonia|h|#0072ce #000000 #ffffff|3
la Lituanie|Lithuania|h|#fdb913 #006a44 #c1272d|3
l'Ukraine|Ukraine|h|#0057b7 #ffd700|1
la Pologne|Poland|h|#ffffff #dc143c|2
la Suède|Sweden|x|#006aa7 #fecc00|1
le Danemark|Denmark|x|#c8102e #ffffff|2
la Finlande|Finland|x|#ffffff #003580|2
la Norvège|Norway|x|#ba0c2f #ffffff #00205b|3
l'Islande|Iceland|x|#02529c #ffffff #dc1e35|3
le Japon|Japan|o|#ffffff #bc002d|1
le Bangladesh|Bangladesh|o|#006a4e #f42a41|3
la Suisse|Switzerland|+|#da291c #ffffff|1
`.trim().split('\n');

// Things to put in order: [French, English, how much]. The first in the order has the smallest number.
export const ORDERS = [
  { level: 1, ask: ['Du plus léger au plus lourd', 'From lightest to heaviest'], first: ['Le plus léger ?', 'The lightest?'], apart: 2.4, list: [['La souris', 'Mouse', 0.02], ['Le chat', 'Cat', 4], ['Le mouton', 'Sheep', 70], ['Le lion', 'Lion', 190], ['Le cheval', 'Horse', 500], ['L\'éléphant', 'Elephant', 5000], ['La baleine bleue', 'Blue whale', 120000]] },
  { level: 1, ask: ['Du plus court au plus long', 'From shortest to longest'], first: ['Le plus court ?', 'The shortest?'], apart: 2, list: [['Une seconde', 'A second', 1], ['Une minute', 'A minute', 60], ['Une heure', 'An hour', 3600], ['Un jour', 'A day', 86400], ['Une semaine', 'A week', 604800], ['Un mois', 'A month', 2.6e6], ['Un an', 'A year', 3.15e7], ['Un siècle', 'A century', 3.15e9]] },
  { level: 1, ask: ['Du plus lent au plus rapide', 'From slowest to fastest'], first: ['Le plus lent ?', 'The slowest?'], apart: 1.8, list: [['L\'escargot', 'Snail', 0.05], ['Un marcheur', 'Someone walking', 5], ['Un cycliste', 'Someone cycling', 20], ['Le guépard', 'Cheetah', 100], ['Un avion de ligne', 'Airliner', 900], ['Une fusée', 'Space rocket', 28000], ['La lumière', 'Light', 1.08e9]] },
  { level: 1, ask: ['Du plus bas au plus haut', 'From lowest to highest'], first: ['Le plus bas ?', 'The lowest?'], apart: 1.7, list: [['Une chaise', 'A chair', 0.9], ['Une girafe', 'A giraffe', 5], ['La tour de Pise', 'Tower of Pisa', 56], ['La tour Eiffel', 'Eiffel Tower', 330], ['Le mont Blanc', 'Mont Blanc', 4806], ['L\'Everest', 'Everest', 8849]] },
  { level: 2, ask: ['En partant du Soleil', 'Starting from the Sun'], first: ['La plus proche ?', 'The closest?'], apart: 1, list: [['Mercure', 'Mercury', 58], ['Vénus', 'Venus', 108], ['La Terre', 'Earth', 150], ['Mars', 'Mars', 228], ['Jupiter', 'Jupiter', 778], ['Saturne', 'Saturn', 1430], ['Uranus', 'Uranus', 2870], ['Neptune', 'Neptune', 4500]] },
  { level: 2, ask: ['Du plus petit pays au plus grand', 'From smallest country to largest'], first: ['Le plus petit ?', 'The smallest?'], apart: 1.7, list: [['Le Vatican', 'Vatican City', 0.44], ['Le Luxembourg', 'Luxembourg', 2586], ['La Belgique', 'Belgium', 30528], ['La France', 'France', 551695], ['L\'Inde', 'India', 3287590], ['Le Canada', 'Canada', 9984670], ['La Russie', 'Russia', 17098242]] },
];
// What came first: year, words
export const EVENTS = [[-2560, 'La pyramide de Khéops', 'The Great Pyramid'], [-776, 'Les Jeux d\'Olympie', 'The first Olympics'], [80, 'Le Colisée', 'The Colosseum'], [800, 'Charlemagne empereur', 'Charlemagne crowned'], [1066, 'Guillaume le Conquérant', 'William the Conqueror'], [1492, 'Colomb en Amérique', 'Columbus in America'], [1682, 'Louis XIV à Versailles', 'Louis XIV at Versailles'], [1789, 'La Révolution française', 'The French Revolution'], [1889, 'La tour Eiffel', 'The Eiffel Tower'], [1912, 'Le Titanic', 'The Titanic'], [1945, 'La fin de la 2de Guerre', 'End of World War II'], [1969, 'Un homme sur la Lune', 'People on the Moon'], [1989, 'La chute du mur de Berlin', 'Fall of the Berlin Wall'], [2007, 'Le premier iPhone', 'The first iPhone']];
