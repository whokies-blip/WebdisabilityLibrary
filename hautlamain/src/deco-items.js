// The catalogue of "Deco!": every object, its size, its colour, its style and what it is good for. Only data: the drawings are in deco-models.js. One unit is about 60 cm.
// Colours: [French, English, colour, family]
export const COLORS = {
  blanc: ['blanc', 'white', '#f7f3ea', 'blanc'], creme: ['crème', 'cream', '#efe0c4', 'blanc'], bois: ['chêne', 'oak', '#d8a362', 'bois'], noyer: ['noyer', 'walnut', '#8b5733', 'bois'], noir: ['noir', 'black', '#33313d', 'noir'], gris: ['gris', 'grey', '#9ea4b2', 'gris'],
  rouge: ['rouge', 'red', '#dc4639', 'rouge'], bordeaux: ['bordeaux', 'burgundy', '#8a2d42', 'rouge'], corail: ['corail', 'coral', '#ff8068', 'rose'], rose: ['rose', 'pink', '#f7a3c1', 'rose'], fuchsia: ['fuchsia', 'fuchsia', '#e34d91', 'rose'], orange: ['orange', 'orange', '#f28c30', 'orange'], terre: ['terre cuite', 'terracotta', '#c9714b', 'orange'], cuivre: ['cuivre', 'copper', '#c98052', 'orange'],
  moutarde: ['moutarde', 'mustard', '#e6b032', 'jaune'], jaune: ['jaune', 'yellow', '#ffd64f', 'jaune'], or: ['doré', 'gold', '#e4b542', 'jaune'], olive: ['olive', 'olive', '#97a146', 'vert'], sapin: ['vert sapin', 'forest green', '#2f7253', 'vert'], menthe: ['menthe', 'mint', '#93dfc3', 'vert'], sauge: ['sauge', 'sage', '#aac5a1', 'vert'], vert: ['vert', 'green', '#57b356', 'vert'],
  bleu: ['bleu', 'blue', '#4384dc', 'bleu'], marine: ['bleu marine', 'navy', '#2b4778', 'bleu'], ciel: ['bleu ciel', 'sky blue', '#a3d3f4', 'bleu'], turquoise: ['turquoise', 'turquoise', '#2aabab', 'bleu'], violet: ['violet', 'purple', '#8059b8', 'violet'], lilas: ['lilas', 'lilac', '#cab2ea', 'violet'],
};
export const HUES = { blanc: ['blanc', 'white', '#f7f3ea'], bois: ['bois', 'wood', '#c08a50'], noir: ['noir', 'black', '#33313d'], gris: ['gris', 'grey', '#9ea4b2'], rouge: ['rouge', 'red', '#dc4639'], rose: ['rose', 'pink', '#f7a3c1'], orange: ['orange', 'orange', '#f28c30'], jaune: ['jaune', 'yellow', '#ffd64f'], vert: ['vert', 'green', '#57b356'], bleu: ['bleu', 'blue', '#4384dc'], violet: ['violet', 'purple', '#8059b8'] };
export const STYLES = { scandi: ['scandinave', 'Scandinavian'], retro: ['rétro', 'retro'], boheme: ['bohème', 'boho'], moderne: ['moderne', 'modern'], classique: ['classique', 'classic'], enfant: ['pour enfants', 'for kids'], usine: ['industriel', 'industrial'] };
export const CATS = [['assise', '🛋️', 'Assises', 'Seats'], ['table', '🍽️', 'Tables', 'Tables'], ['lit', '🛏️', 'Chambre', 'Bedroom'], ['range', '📚', 'Rangement', 'Storage'], ['lum', '💡', 'Lumières', 'Lights'], ['plante', '🪴', 'Plantes', 'Plants'], ['mur', '🖼️', 'Aux murs', 'On walls'], ['tapis', '🧶', 'Tapis', 'Rugs'], ['cuisine', '🍳', 'Cuisine et bain', 'Kitchen and bath'], ['loisir', '🎸', 'Loisirs', 'Leisure'], ['enfant', '🧸', 'Enfants', 'Kids'], ['animal', '🐈', 'Animaux', 'Pets'], ['deco', '🏺', 'Petites choses', 'Little things'], ['peinture', '🎨', 'Murs et sols', 'Walls and floors']];
// F(model, category, kind, [width, depth, height], French, English, what it is good for, style, colours, more)
// kind: floor, rug, top (on a table, or on the floor when `low`), wall (width, height), paint, ground. surf: things can stand on it, at that height.
const rows = [], F = (key, cat, kind, size, fr, en, tags, style, cols, o = {}) => cols.split(' ').forEach((c, i) => { const [col, st] = c.split(':'); rows.push({ key, cat, kind, w: size[0], d: kind === 'wall' ? 0.2 : size[1], h: kind === 'wall' ? size[1] : size[2], name: [fr, en], tags: tags ? tags.split(' ') : [], style: st || style, col, hue: COLORS[col][3], v: i, ...o }); });
// ---- Seats
F('canape', 'assise', 'floor', [3.2, 1.45, 1.35], 'Canapé trois places', 'Three-seat sofa', 'canape assise', 'scandi', 'marine corail moutarde sapin creme:moderne gris:moderne rose', { seat: 0.72 });
F('haricot', 'assise', 'floor', [3.3, 1.6, 1.25], 'Canapé haricot', 'Kidney sofa', 'canape assise', 'retro', 'rose orange menthe violet', { seat: 0.7 });
F('chester', 'assise', 'floor', [3.3, 1.45, 1.2], 'Canapé capitonné', 'Tufted sofa', 'canape assise', 'classique', 'bordeaux sapin noyer marine', { seat: 0.68 });
F('duo', 'assise', 'floor', [2.2, 1.35, 1.3], 'Petit canapé', 'Loveseat', 'canape assise', 'boheme', 'terre sauge jaune ciel', { seat: 0.72 });
F('club', 'assise', 'floor', [1.45, 1.4, 1.3], 'Fauteuil rond', 'Round armchair', 'fauteuil assise', 'moderne', 'corail bleu olive creme moutarde', { seat: 0.7 });
F('oreilles', 'assise', 'floor', [1.35, 1.35, 2.05], 'Fauteuil à oreilles', 'Wingback chair', 'fauteuil assise', 'classique', 'sapin bordeaux rose:retro marine', { seat: 0.75 });
F('oeuf', 'assise', 'floor', [1.45, 1.3, 2], 'Fauteuil œuf', 'Egg chair', 'fauteuil assise', 'retro', 'rouge blanc:moderne orange noir:moderne', { seat: 0.72 });
F('bascule', 'assise', 'floor', [1.15, 1.6, 2], 'Fauteuil à bascule', 'Rocking chair', 'fauteuil assise', 'scandi', 'bois noyer:classique blanc', { seat: 0.75 });
F('chaise', 'assise', 'floor', [0.85, 0.85, 1.65], 'Chaise scandinave', 'Scandinavian chair', 'chaise assise', 'scandi', 'blanc menthe jaune rouge noir ciel', { seat: 0.85 });
F('bistrot', 'assise', 'floor', [0.85, 0.85, 1.65], 'Chaise bistrot', 'Bistro chair', 'chaise assise', 'classique', 'noyer noir rouge', { seat: 0.85 });
F('tabouret', 'assise', 'floor', [0.7, 0.7, 1.15], 'Tabouret', 'Stool', 'chaise assise', 'usine', 'gris rouge jaune turquoise', { seat: 1.05 });
F('pouf', 'assise', 'floor', [1, 1, 0.65], 'Pouf tressé', 'Woven pouffe', 'pouf assise', 'boheme', 'terre sauge moutarde creme fuchsia', { seat: 0.6 });
F('poire', 'assise', 'floor', [1.4, 1.4, 1.25], 'Pouf poire', 'Beanbag', 'pouf assise', 'enfant', 'vert:moderne orange bleu violet:moderne', { seat: 0.55 });
F('banc', 'assise', 'floor', [2.2, 0.7, 0.85], 'Banc', 'Bench', 'assise', 'scandi', 'bois noyer blanc', { seat: 0.8 });
F('bureauch', 'assise', 'floor', [1.05, 1.05, 1.85], 'Chaise de bureau', 'Desk chair', 'chaise assise', 'moderne', 'noir bleu corail', { seat: 0.9 });
F('hamac', 'assise', 'floor', [3.2, 1.2, 1.7], 'Hamac', 'Hammock', 'assise repos', 'boheme', 'corail turquoise creme', { seat: 0.7 });
// ---- Tables
F('ronde', 'table', 'floor', [1.9, 1.9, 1.3], 'Table ronde', 'Round table', 'table', 'scandi', 'bois blanc noyer:classique', { surf: 1.3, sw: 1.5 });
F('manger', 'table', 'floor', [2.8, 1.45, 1.3], 'Grande table', 'Dining table', 'table', 'scandi', 'bois noyer:classique blanc:moderne noir:usine', { surf: 1.3, sw: 2.6 });
F('basse', 'table', 'floor', [1.9, 1.1, 0.7], 'Table basse', 'Coffee table', 'table', 'scandi', 'bois noyer:retro blanc noir:moderne', { surf: 0.7, sw: 1.7 });
F('verre', 'table', 'floor', [1.45, 1.45, 0.7], 'Table basse en verre', 'Glass coffee table', 'table', 'moderne', 'ciel or:classique', { surf: 0.7, sw: 1.2 });
F('bureau', 'table', 'floor', [2.3, 1.1, 1.3], 'Bureau', 'Desk', 'bureau table', 'scandi', 'bois blanc:moderne noyer:classique gris:usine', { surf: 1.3, sw: 2.1 });
F('console', 'table', 'floor', [1.8, 0.6, 1.4], 'Console', 'Console table', 'table', 'classique', 'or noyer turquoise:boheme', { surf: 1.4, sw: 1.6 });
F('chevet', 'table', 'floor', [0.85, 0.75, 1], 'Table de chevet', 'Bedside table', 'chevet table', 'scandi', 'bois blanc menthe:retro noyer:classique', { surf: 1, sw: 0.7 });
F('bar', 'table', 'floor', [2.3, 0.9, 1.75], 'Bar', 'Bar counter', 'bar table', 'usine', 'noyer turquoise:retro noir:moderne', { surf: 1.75, sw: 2.1 });
F('dinette', 'table', 'floor', [1.3, 1.3, 0.9], 'Petite table d\'enfant', 'Kids\' table', 'table jouet', 'enfant', 'jaune rose bleu', { surf: 0.9, sw: 1.1 });
// ---- Bedroom
F('double', 'lit', 'floor', [2.6, 3.4, 1.55], 'Grand lit', 'Double bed', 'lit', 'scandi', 'bleu rose sauge blanc:moderne moutarde violet:boheme', { seat: 0.85 });
F('simple', 'lit', 'floor', [1.7, 3.3, 1.4], 'Lit simple', 'Single bed', 'lit', 'scandi', 'ciel corail vert jaune:enfant gris:usine', { seat: 0.85 });
F('baldaquin', 'lit', 'floor', [2.7, 3.4, 3.7], 'Lit à baldaquin', 'Four-poster bed', 'lit', 'classique', 'bordeaux marine lilas:boheme', { seat: 0.9 });
F('cabane', 'lit', 'floor', [1.8, 3.3, 3], 'Lit cabane', 'House bed', 'lit jouet', 'enfant', 'blanc bois menthe', { seat: 0.75 });
F('etages', 'lit', 'floor', [1.75, 3.3, 3.2], 'Lits superposés', 'Bunk bed', 'lit', 'enfant', 'bois rouge bleu', { seat: 0.75 });
F('berceau', 'lit', 'floor', [1.3, 0.9, 1.25], 'Berceau', 'Cradle', 'berceau', 'scandi', 'blanc bois lilas');
F('coiffeuse', 'lit', 'floor', [1.7, 0.8, 2.5], 'Coiffeuse', 'Dressing table', 'miroir table', 'classique', 'blanc rose:retro noyer', { surf: 1.25, sw: 1.4 });
// ---- Storage
F('biblio', 'range', 'floor', [1.9, 0.7, 3.4], 'Bibliothèque', 'Bookcase', 'livres rangement', 'classique', 'noyer bois:scandi blanc:moderne sapin');
F('cubes', 'range', 'floor', [1.95, 0.7, 1.35], 'Étagère à cases', 'Cube shelf', 'livres rangement', 'moderne', 'blanc bois:scandi noir jaune:enfant', { surf: 1.35, sw: 1.8 });
F('armoire', 'range', 'floor', [1.95, 1, 3.5], 'Armoire', 'Wardrobe', 'rangement', 'classique', 'noyer blanc:scandi turquoise:boheme noir:moderne');
F('commode', 'range', 'floor', [1.85, 0.85, 1.55], 'Commode', 'Chest of drawers', 'rangement', 'scandi', 'bois blanc rose:retro bleu:boheme noyer:classique', { surf: 1.55, sw: 1.7 });
F('buffet', 'range', 'floor', [2.7, 0.8, 1.35], 'Buffet années 60', 'Sixties sideboard', 'rangement', 'retro', 'noyer orange menthe', { surf: 1.35, sw: 2.5 });
F('meubletv', 'range', 'floor', [2.4, 0.8, 0.8], 'Meuble télé', 'TV stand', 'rangement', 'moderne', 'blanc noyer:retro noir', { surf: 0.8, sw: 2.2 });
F('manteaux', 'range', 'floor', [0.85, 0.85, 3], 'Portemanteau', 'Coat stand', 'rangement', 'classique', 'noyer noir:usine rouge:retro');
F('malle', 'range', 'floor', [1.5, 0.9, 0.95], 'Malle de voyage', 'Travel trunk', 'rangement voyage', 'classique', 'noyer bleu:retro jaune:enfant', { surf: 0.95, sw: 1.3 });
F('casier', 'range', 'floor', [1.05, 0.8, 3], 'Casier en métal', 'Metal locker', 'rangement', 'usine', 'gris rouge turquoise');
F('echelle', 'range', 'floor', [1.15, 0.85, 2.9], 'Échelle à plantes', 'Plant ladder', 'plante rangement', 'boheme', 'bois blanc');
F('valise', 'range', 'floor', [1.35, 0.6, 1], 'Valises empilées', 'Stacked suitcases', 'voyage rangement', 'retro', 'terre turquoise bordeaux', { surf: 1, sw: 1 });
// ---- Lights
F('trepied', 'lum', 'floor', [1.05, 1.05, 3], 'Lampadaire trépied', 'Tripod floor lamp', 'lumiere', 'scandi', 'blanc moutarde sauge noir:usine');
F('arc', 'lum', 'floor', [1.8, 0.8, 3.2], 'Lampe arc', 'Arc lamp', 'lumiere', 'moderne', 'or noir orange:retro');
F('globes', 'lum', 'floor', [0.75, 0.75, 2.9], 'Lampadaire à boules', 'Globe floor lamp', 'lumiere', 'retro', 'or noir rose');
F('chevetl', 'lum', 'top', [0.55, 0.55, 0.95], 'Lampe de chevet', 'Bedside lamp', 'lumiere', 'classique', 'blanc sapin rose ciel moutarde');
F('champignon', 'lum', 'top', [0.6, 0.6, 0.75], 'Lampe champignon', 'Mushroom lamp', 'lumiere', 'retro', 'orange blanc rouge lilas');
F('archi', 'lum', 'top', [0.6, 0.6, 1.05], 'Lampe d\'architecte', 'Anglepoise lamp', 'lumiere', 'usine', 'noir rouge menthe');
F('lave', 'lum', 'top', [0.4, 0.4, 1.05], 'Lampe à lave', 'Lava lamp', 'lumiere', 'retro', 'fuchsia bleu orange');
F('bougies', 'lum', 'top', [0.55, 0.45, 0.55], 'Bougies', 'Candles', 'lumiere bougie', 'boheme', 'blanc bordeaux:classique');
F('chandelier', 'lum', 'top', [0.75, 0.35, 1], 'Chandelier', 'Candelabra', 'lumiere bougie', 'classique', 'or noir');
F('guirlande', 'lum', 'wall', [2.8, 0.8], 'Guirlande lumineuse', 'String lights', 'lumiere', 'boheme', 'jaune rose bleu');
F('applique', 'lum', 'wall', [0.6, 0.8], 'Applique', 'Wall lamp', 'lumiere', 'classique', 'or noir:usine corail:retro');
F('neon', 'lum', 'wall', [1.3, 1.2], 'Néon', 'Neon sign', 'lumiere fete', 'moderne', 'fuchsia jaune bleu violet');
F('disco', 'lum', 'floor', [0.85, 0.85, 2.7], 'Boule à facettes', 'Disco ball', 'lumiere fete', 'retro', 'gris or');
F('lanterne', 'lum', 'top', [0.5, 0.5, 0.85], 'Lanterne', 'Lantern', 'lumiere bougie', 'boheme', 'noir turquoise', { low: true });
// ---- Plants
F('monstera', 'plante', 'floor', [1.2, 1.2, 2.2], 'Monstera', 'Monstera', 'plante', 'boheme', 'vert:scandi menthe', { pot: ['#f7f3ea', '#c9714b'] });
F('ficus', 'plante', 'floor', [1.2, 1.2, 2.9], 'Ficus', 'Ficus', 'plante', 'classique', 'sapin vert:scandi', { pot: ['#2b4778', '#f7f3ea'] });
F('palmier', 'plante', 'floor', [1.4, 1.4, 3.1], 'Palmier', 'Palm tree', 'plante', 'boheme', 'vert sauge', { pot: ['#c9714b', '#e6b032'] });
F('grandcactus', 'plante', 'floor', [0.9, 0.9, 2.3], 'Grand cactus', 'Tall cactus', 'plante cactus', 'boheme', 'vert sapin', { pot: ['#c9714b', '#f7a3c1'] });
F('langue', 'plante', 'floor', [0.75, 0.75, 1.75], 'Sansevieria', 'Snake plant', 'plante', 'moderne', 'olive vert', { pot: ['#33313d', '#f7f3ea'] });
F('citronnier', 'plante', 'floor', [1.2, 1.2, 2.5], 'Arbre fruitier', 'Fruit tree', 'plante', 'boheme', 'jaune orange', { pot: ['#c9714b', '#4384dc'] });
F('tournesols', 'plante', 'floor', [0.85, 0.85, 2.2], 'Tournesols', 'Sunflowers', 'plante fleur', 'boheme', 'jaune', { pot: ['#4384dc'] });
F('bambou', 'plante', 'floor', [1, 1, 3.2], 'Bambou', 'Bamboo', 'plante', 'moderne', 'vert', { pot: ['#33313d'] });
F('jardiniere', 'plante', 'floor', [1.8, 0.65, 1.1], 'Jardinière', 'Planter', 'plante fleur', 'boheme', 'rose jaune', { pot: ['#d8a362', '#f7f3ea'] });
F('bonsai', 'plante', 'top', [0.75, 0.5, 0.75], 'Bonsaï', 'Bonsai', 'plante', 'classique', 'sapin', { pot: ['#2b4778'] });
F('minicactus', 'plante', 'top', [0.4, 0.4, 0.55], 'Mini cactus', 'Mini cactus', 'plante cactus', 'scandi', 'vert menthe rose jaune', { pot: ['#f7f3ea', '#c9714b', '#a3d3f4', '#33313d'] });
F('succulente', 'plante', 'top', [0.45, 0.45, 0.4], 'Succulente', 'Succulent', 'plante', 'scandi', 'sauge violet corail', { pot: ['#f7f3ea', '#9ea4b2', '#ffd64f'] });
F('bouquet', 'plante', 'top', [0.55, 0.55, 1], 'Bouquet', 'Bunch of flowers', 'plante fleur', 'classique', 'rouge blanc violet rose jaune', { pot: ['#a3d3f4', '#4384dc', '#f7f3ea', '#93dfc3', '#8059b8'] });
F('serre', 'plante', 'top', [0.6, 0.6, 0.8], 'Jardin sous cloche', 'Bell-jar garden', 'plante', 'boheme', 'vert', { pot: ['#8b5733'] });
F('suspendue', 'plante', 'wall', [0.8, 1.6], 'Plante suspendue', 'Hanging plant', 'plante', 'boheme', 'vert sauge', { pot: ['#c9714b', '#f7f3ea'] });
// ---- On walls
[['soleil', 'Soleil levant', 'Sunrise', 'orange'], ['monts', 'Montagnes', 'Mountains', 'bleu'], ['vague', 'La vague', 'The wave', 'marine', 'mer'], ['ronds', 'Ronds', 'Circles', 'jaune'], ['lignes', 'Lignes', 'Lines', 'rouge'], ['chat', 'Portrait de chat', 'Portrait of a cat', 'rose', 'chat'], ['dame', 'La dame en vert', 'The lady in green', 'sapin'], ['poires', 'Deux poires', 'Two pears', 'olive'], ['fusee', 'Fusée', 'Rocket', 'violet', 'jouet'], ['fleurs', 'Fleurs', 'Flowers', 'fuchsia'], ['lune', 'Clair de lune', 'Moonlight', 'marine'], ['phare', 'Le phare', 'The lighthouse', 'ciel', 'mer'], ['damier', 'Damier', 'Checks', 'noir'], ['arcenciel', 'Arc-en-ciel', 'Rainbow', 'corail', 'jouet'], ['bateau', 'Voilier', 'Sailing boat', 'turquoise', 'mer'], ['foret', 'Forêt', 'Forest', 'vert'], ['ville', 'Ville la nuit', 'City at night', 'violet'], ['oeil', 'L\'œil', 'The eye', 'or'], ['coeur', 'Grand cœur', 'Big heart', 'rouge'], ['yeti', 'Le yéti', 'The yeti', 'blanc']].forEach(([a, fr, en, c, tag], i) => F('tableau', 'mur', 'wall', [[1.5, 1.2], [1.2, 1.6], [1.9, 1.3], [1.3, 1.3]][i % 4], `Tableau « ${fr} »`, `Painting "${en}"`, `tableau${tag ? ' ' + tag : ''}`, ['moderne', 'classique', 'boheme', 'retro'][i % 4], c, { art: a }));
F('miroir', 'mur', 'wall', [1.4, 1.4], 'Miroir rond', 'Round mirror', 'miroir', 'scandi', 'bois or:classique noir:usine');
F('miroirsol', 'mur', 'wall', [1.7, 1.7], 'Miroir soleil', 'Sunburst mirror', 'miroir', 'retro', 'or cuivre');
F('arche', 'mur', 'wall', [1.2, 2.2], 'Miroir arche', 'Arched mirror', 'miroir', 'moderne', 'blanc noir');
F('horloge', 'mur', 'wall', [1.1, 1.1], 'Horloge', 'Wall clock', 'horloge', 'scandi', 'blanc rouge:retro menthe:retro noir:usine');
F('coucou', 'mur', 'wall', [0.9, 1.5], 'Coucou', 'Cuckoo clock', 'horloge', 'classique', 'noyer');
F('horlochat', 'mur', 'wall', [0.7, 1.5], 'Horloge chat', 'Cat clock', 'horloge chat', 'retro', 'noir');
F('etagere', 'mur', 'wall', [1.7, 0.9], 'Étagère murale', 'Wall shelf', 'livres rangement', 'scandi', 'bois blanc noyer:classique');
F('macrame', 'mur', 'wall', [1.1, 1.7], 'Macramé', 'Macramé', 'textile', 'boheme', 'creme terre');
F('trophee', 'mur', 'wall', [1, 1.3], 'Tête en carton', 'Cardboard head', 'tableau', 'moderne', 'blanc rose:enfant bois:scandi');
F('trio', 'mur', 'wall', [2.4, 1], 'Trois petits cadres', 'Three small frames', 'tableau photo', 'scandi', 'bois noir:moderne or:classique');
F('carte', 'mur', 'wall', [2.4, 1.5], 'Carte du monde', 'World map', 'tableau science voyage', 'classique', 'ciel');
F('ardoise', 'mur', 'wall', [1.8, 1.3], 'Ardoise', 'Blackboard', 'ecole', 'enfant', 'noir');
F('fanions', 'mur', 'wall', [2.8, 0.8], 'Fanions', 'Bunting', 'fete', 'enfant', 'rose bleu jaune');
F('pateres', 'mur', 'wall', [1.6, 0.6], 'Patères', 'Wall hooks', 'rangement', 'scandi', 'bois menthe:enfant');
// ---- Rugs
F('rond', 'tapis', 'rug', [2.6, 2.6, 0.06], 'Tapis rond', 'Round rug', 'tapis', 'boheme', 'terre bleu creme:scandi rose sapin');
F('raye', 'tapis', 'rug', [3.4, 2.2, 0.06], 'Tapis à rayures', 'Striped rug', 'tapis', 'scandi', 'noir corail moutarde turquoise lilas');
F('losange', 'tapis', 'rug', [3.4, 2.3, 0.06], 'Tapis berbère', 'Berber rug', 'tapis', 'boheme', 'creme rouge gris:moderne');
F('persan', 'tapis', 'rug', [3.6, 2.4, 0.06], 'Tapis persan', 'Persian rug', 'tapis', 'classique', 'bordeaux marine sapin');
F('mouton', 'tapis', 'rug', [1.9, 1.35, 0.1], 'Peau de mouton', 'Sheepskin', 'tapis', 'scandi', 'blanc rose');
F('marelle', 'tapis', 'rug', [1.4, 3.2, 0.06], 'Tapis marelle', 'Hopscotch rug', 'tapis jouet', 'enfant', 'jaune');
F('demilune', 'tapis', 'rug', [2.8, 1.5, 0.06], 'Tapis arc-en-ciel', 'Rainbow rug', 'tapis', 'enfant', 'rose menthe');
F('carreaux', 'tapis', 'rug', [3, 3, 0.06], 'Tapis damier', 'Checkerboard rug', 'tapis', 'retro', 'noir jaune');
F('fleur', 'tapis', 'rug', [2.5, 2.5, 0.06], 'Tapis fleur', 'Flower rug', 'tapis', 'retro', 'orange fuchsia blanc');
F('paillasson', 'tapis', 'rug', [1.5, 0.85, 0.06], 'Paillasson', 'Doormat', 'tapis', 'classique', 'bois');
F('yoga', 'tapis', 'rug', [2.5, 0.95, 0.06], 'Tapis de yoga', 'Yoga mat', 'tapis sport', 'moderne', 'violet menthe corail');
// ---- Kitchen and bath
F('frigo', 'cuisine', 'floor', [1.35, 1.2, 3.1], 'Frigo rétro', 'Retro fridge', 'cuisine froid', 'retro', 'menthe rouge creme rose ciel');
F('four', 'cuisine', 'floor', [1.35, 1.2, 1.7], 'Cuisinière', 'Cooker', 'cuisine', 'classique', 'blanc noir:usine rouge:retro', { surf: 1.62, sw: 1 });
F('evier', 'cuisine', 'floor', [2.3, 1.15, 1.65], 'Évier et plan de travail', 'Sink and worktop', 'cuisine', 'scandi', 'blanc sapin:classique', { surf: 1.65, sw: 0.9 });
F('microondes', 'cuisine', 'top', [0.95, 0.6, 0.55], 'Micro-ondes', 'Microwave', 'cuisine', 'moderne', 'blanc rouge:retro');
F('cafe', 'cuisine', 'top', [0.6, 0.65, 0.75], 'Machine à café', 'Coffee machine', 'cuisine boisson', 'usine', 'gris turquoise:retro');
F('toaster', 'cuisine', 'top', [0.6, 0.4, 0.5], 'Grille-pain', 'Toaster', 'cuisine', 'retro', 'rouge menthe creme');
F('theiere', 'cuisine', 'top', [0.6, 0.45, 0.5], 'Théière', 'Teapot', 'cuisine boisson the', 'classique', 'bleu rose blanc:scandi terre:boheme');
F('robotp', 'cuisine', 'top', [0.55, 0.75, 0.8], 'Robot pâtissier', 'Stand mixer', 'cuisine', 'retro', 'rose ciel');
F('fruits', 'cuisine', 'top', [0.8, 0.8, 0.45], 'Corbeille de fruits', 'Fruit bowl', 'cuisine', 'boheme', 'orange');
F('gateau', 'cuisine', 'top', [0.6, 0.6, 0.65], 'Gâteau', 'Cake', 'cuisine fete', 'enfant', 'rose blanc:classique');
F('tasses', 'cuisine', 'top', [0.7, 0.4, 0.3], 'Tasses', 'Mugs', 'cuisine boisson', 'scandi', 'bleu jaune');
F('bonbons', 'cuisine', 'floor', [0.75, 0.75, 2.3], 'Distributeur de bonbons', 'Gumball machine', 'jouet fete', 'retro', 'rouge');
F('baignoire', 'cuisine', 'floor', [3, 1.4, 1.35], 'Baignoire sur pieds', 'Clawfoot bath', 'bain', 'classique', 'blanc rose:retro turquoise:boheme', { seat: 0.6 });
F('lavabo', 'cuisine', 'floor', [1.15, 0.9, 1.7], 'Lavabo', 'Washbasin', 'bain', 'classique', 'blanc menthe:retro');
F('toilettes', 'cuisine', 'floor', [0.95, 1.3, 1.65], 'Toilettes', 'Toilet', 'bain', 'classique', 'blanc', { seat: 0.85 });
F('serviettes', 'cuisine', 'floor', [1, 0.55, 2.7], 'Échelle à serviettes', 'Towel ladder', 'textile rangement', 'scandi', 'corail ciel');
F('linge', 'cuisine', 'floor', [0.95, 0.95, 1.2], 'Panier à linge', 'Laundry basket', 'rangement textile', 'boheme', 'bois blanc');
F('canard', 'cuisine', 'top', [0.4, 0.45, 0.4], 'Canard en plastique', 'Rubber duck', 'jouet', 'enfant', 'jaune');
// ---- Leisure
F('tele', 'loisir', 'top', [1.7, 0.4, 1.15], 'Télévision', 'Television', 'tele ecran', 'moderne', 'noir blanc');
F('postetv', 'loisir', 'floor', [1.55, 0.95, 1.95], 'Télé des années 60', 'Sixties TV set', 'tele ecran', 'retro', 'noyer orange');
F('piano', 'loisir', 'floor', [2.5, 1.05, 2.05], 'Piano droit', 'Upright piano', 'musique', 'classique', 'noir noyer blanc:moderne', { surf: 2.05, sw: 2.2 });
F('queue', 'loisir', 'floor', [2.5, 2.7, 2], 'Piano à queue', 'Grand piano', 'musique', 'classique', 'noir blanc');
F('guitare', 'loisir', 'floor', [0.85, 0.75, 2.05], 'Guitare', 'Guitar', 'musique', 'boheme', 'bois rouge:retro noir:moderne turquoise:retro');
F('batterie', 'loisir', 'floor', [2.3, 1.8, 1.9], 'Batterie', 'Drum kit', 'musique', 'usine', 'rouge bleu');
F('platine', 'loisir', 'top', [0.85, 0.7, 0.45], 'Tourne-disque', 'Record player', 'musique', 'retro', 'noyer rouge turquoise');
F('enceinte', 'loisir', 'floor', [0.75, 0.75, 1.75], 'Enceinte', 'Speaker', 'musique', 'moderne', 'noir noyer:retro', { surf: 1.75, sw: 0.6 });
F('jukebox', 'loisir', 'floor', [1.45, 0.95, 2.6], 'Juke-box', 'Jukebox', 'musique fete lumiere', 'retro', 'orange');
F('arcade', 'loisir', 'floor', [1.15, 1.2, 3], 'Borne d\'arcade', 'Arcade machine', 'ecran jeu', 'retro', 'violet rouge bleu');
F('babyfoot', 'loisir', 'floor', [2.4, 1.4, 1.5], 'Baby-foot', 'Table football', 'jeu sport', 'usine', 'noyer');
F('pingpong', 'loisir', 'floor', [3.3, 1.8, 1.5], 'Table de ping-pong', 'Ping-pong table', 'jeu sport', 'moderne', 'bleu');
F('telescope', 'loisir', 'floor', [1.2, 1.2, 2.3], 'Télescope', 'Telescope', 'science', 'classique', 'or blanc:moderne');
F('chevalet', 'loisir', 'floor', [1.3, 1.15, 2.6], 'Chevalet', 'Easel', 'art', 'boheme', 'bleu corail');
F('velo', 'loisir', 'floor', [2.7, 0.75, 1.75], 'Vélo', 'Bicycle', 'sport', 'usine', 'rouge menthe:retro noir jaune');
F('ordi', 'loisir', 'top', [1.1, 0.6, 0.95], 'Ordinateur', 'Computer', 'ecran', 'moderne', 'noir blanc');
F('ecrire', 'loisir', 'top', [0.75, 0.65, 0.5], 'Machine à écrire', 'Typewriter', 'ecriture', 'retro', 'noir menthe');
F('globe', 'loisir', 'top', [0.6, 0.6, 0.85], 'Globe terrestre', 'Globe', 'science voyage', 'classique', 'bleu');
F('echecs', 'loisir', 'top', [0.85, 0.85, 0.45], 'Jeu d\'échecs', 'Chess set', 'jeu', 'classique', 'noir');
F('coudre', 'loisir', 'top', [0.85, 0.45, 0.65], 'Machine à coudre', 'Sewing machine', 'textile art', 'retro', 'noir');
F('radio', 'loisir', 'top', [0.8, 0.4, 0.6], 'Radio', 'Radio', 'musique', 'retro', 'rouge creme turquoise');
F('cheminee', 'loisir', 'floor', [2.4, 0.85, 2.5], 'Cheminée', 'Fireplace', 'chaleur lumiere', 'classique', 'blanc terre noir:moderne', { surf: 2.5, sw: 2.1 });
F('poele', 'loisir', 'floor', [1.05, 1.05, 3.6], 'Poêle à bois', 'Wood stove', 'chaleur lumiere', 'usine', 'noir rouge:retro');
// ---- Kids
F('cheval', 'enfant', 'floor', [1.7, 0.75, 1.6], 'Cheval à bascule', 'Rocking horse', 'jouet', 'enfant', 'bois blanc rose');
F('tipi', 'enfant', 'floor', [2, 2, 2.9], 'Tipi', 'Tepee', 'jouet textile', 'enfant', 'creme menthe corail');
F('ours', 'enfant', 'floor', [1.35, 1.25, 1.8], 'Ours géant', 'Giant bear', 'jouet', 'enfant', 'noyer blanc rose');
F('train', 'enfant', 'floor', [2, 0.6, 0.75], 'Petit train', 'Toy train', 'jouet', 'enfant', 'rouge');
F('poupees', 'enfant', 'floor', [1.5, 0.9, 1.8], 'Maison de poupées', 'Doll\'s house', 'jouet', 'enfant', 'rose bleu');
F('blocs', 'enfant', 'top', [0.7, 0.45, 0.65], 'Cubes', 'Building blocks', 'jouet', 'enfant', 'jaune', { low: true });
F('toboggan', 'enfant', 'floor', [2.5, 1, 1.8], 'Toboggan', 'Slide', 'jouet sport', 'enfant', 'rouge turquoise');
F('dino', 'enfant', 'floor', [1.8, 0.8, 1.5], 'Dinosaure', 'Dinosaur', 'jouet', 'enfant', 'vert orange');
F('robotj', 'enfant', 'top', [0.5, 0.4, 0.75], 'Robot jouet', 'Toy robot', 'jouet', 'enfant', 'gris rouge', { low: true });
F('ballon', 'enfant', 'floor', [0.75, 0.75, 0.75], 'Gros ballon', 'Big ball', 'jouet sport', 'enfant', 'rouge ciel');
F('lapin', 'enfant', 'top', [0.5, 0.45, 0.8], 'Lapin en peluche', 'Plush rabbit', 'jouet', 'enfant', 'blanc rose gris', { low: true });
// ---- Pets
F('couffin', 'animal', 'floor', [1.15, 1.15, 0.5], 'Panier douillet', 'Cosy pet bed', 'chat chien', 'boheme', 'creme bleu rose');
F('arbrechat', 'animal', 'floor', [1.2, 1.2, 2.8], 'Arbre à chat', 'Cat tree', 'chat', 'scandi', 'creme gris');
F('niche', 'animal', 'floor', [1.55, 1.6, 1.75], 'Niche', 'Kennel', 'chien', 'classique', 'rouge bois:scandi bleu');
F('perroquet', 'animal', 'floor', [0.95, 0.95, 2.7], 'Perroquet sur perchoir', 'Parrot on a perch', 'oiseau mer', 'boheme', 'rouge vert');
F('aquarium', 'animal', 'floor', [1.6, 0.75, 2.05], 'Aquarium', 'Aquarium', 'poisson mer', 'moderne', 'noir blanc');
F('bocal', 'animal', 'top', [0.55, 0.55, 0.55], 'Poisson rouge', 'Goldfish', 'poisson mer', 'classique', 'orange ciel');
F('gamelles', 'animal', 'floor', [1, 0.5, 0.2], 'Gamelles', 'Pet bowls', 'chat chien', 'classique', 'rouge turquoise');
F('griffoir', 'animal', 'floor', [0.8, 0.8, 1.4], 'Griffoir', 'Scratching post', 'chat', 'boheme', 'bois');
// ---- Little things
F('vase', 'deco', 'top', [0.45, 0.45, 0.85], 'Vase du potier', 'Potter\'s vase', 'vase', 'boheme', 'bleu terre sapin:classique blanc:moderne moutarde:retro', { low: true });
F('livres', 'deco', 'top', [0.65, 0.5, 0.45], 'Pile de livres', 'Pile of books', 'livres', 'classique', 'rouge bleu:scandi jaune:retro violet:boheme');
F('cadre', 'deco', 'top', [0.55, 0.25, 0.65], 'Photo encadrée', 'Framed photo', 'photo', 'classique', 'or bois:scandi noir:moderne');
F('neige', 'deco', 'top', [0.45, 0.45, 0.5], 'Boule à neige', 'Snow globe', 'froid', 'retro', 'ciel');
F('buste', 'deco', 'top', [0.55, 0.45, 0.95], 'Buste antique', 'Antique bust', 'art', 'classique', 'blanc');
F('sablier', 'deco', 'top', [0.4, 0.4, 0.65], 'Sablier', 'Hourglass', 'science', 'classique', 'noyer');
F('telephone', 'deco', 'top', [0.6, 0.5, 0.4], 'Téléphone à cadran', 'Rotary phone', 'telephone', 'retro', 'rouge noir creme menthe');
F('coquillage', 'deco', 'top', [0.55, 0.45, 0.4], 'Grand coquillage', 'Big seashell', 'mer', 'boheme', 'rose');
F('flamant', 'deco', 'floor', [0.9, 0.6, 2.1], 'Flamant rose', 'Pink flamingo', 'fete', 'retro', 'rose');
F('nain', 'deco', 'floor', [0.65, 0.65, 1.35], 'Nain de jardin', 'Garden gnome', 'fete', 'retro', 'rouge bleu');
F('coupe', 'deco', 'top', [0.55, 0.4, 0.75], 'Coupe de champion', 'Champion\'s cup', 'sport', 'classique', 'or');
F('musiqueb', 'deco', 'top', [0.55, 0.45, 0.6], 'Boîte à musique', 'Music box', 'musique', 'classique', 'rose noyer');
F('parapluies', 'deco', 'floor', [0.65, 0.65, 1.4], 'Porte-parapluies', 'Umbrella stand', 'rangement', 'classique', 'rouge');
F('mannequin', 'deco', 'floor', [0.85, 0.85, 2.6], 'Mannequin de couture', 'Dressmaker\'s dummy', 'art textile', 'classique', 'creme bordeaux');
F('paravent', 'deco', 'floor', [2.4, 0.5, 2.8], 'Paravent', 'Folding screen', 'textile', 'boheme', 'sauge rouge:classique creme');
F('comtoise', 'deco', 'floor', [0.85, 0.65, 3.4], 'Horloge comtoise', 'Grandfather clock', 'horloge', 'classique', 'noyer noir');
F('sapin', 'deco', 'floor', [1.7, 1.7, 3.5], 'Sapin décoré', 'Christmas tree', 'fete plante lumiere', 'classique', 'sapin blanc:moderne');
F('crane', 'deco', 'top', [0.45, 0.5, 0.5], 'Crâne', 'Skull', 'frisson', 'classique', 'blanc');
F('chaudron', 'deco', 'floor', [1.1, 1.1, 1], 'Chaudron', 'Cauldron', 'frisson cuisine', 'usine', 'noir');
F('coussins', 'deco', 'floor', [1.1, 1.1, 0.55], 'Coussins de sol', 'Floor cushions', 'assise textile', 'boheme', 'corail turquoise moutarde violet', { seat: 0.4 });
F('ruche', 'deco', 'floor', [1, 1, 1.5], 'Panier de laine', 'Yarn basket', 'textile', 'scandi', 'rose bleu');
F('gong', 'deco', 'floor', [1.5, 0.6, 2], 'Gong', 'Gong', 'musique', 'boheme', 'or');
// ---- Walls and floors
F('paint', 'peinture', 'paint', [0.8, 0.8, 0.8], 'Peinture', 'Paint', '', '', 'blanc creme gris noir rouge terre corail rose moutarde sauge sapin menthe ciel bleu marine turquoise lilas violet');
[['rayures', 'Papier peint à rayures', 'Striped wallpaper', 'rose ciel sauge', 'classique'], ['pois', 'Papier peint à pois', 'Polka-dot wallpaper', 'moutarde menthe', 'retro'], ['etoiles', 'Papier peint étoilé', 'Starry wallpaper', 'marine lilas', 'enfant'], ['feuilles', 'Papier peint jungle', 'Jungle wallpaper', 'sapin sauge', 'boheme'], ['damas', 'Papier peint baroque', 'Damask wallpaper', 'bordeaux noir', 'classique'], ['briques', 'Mur de briques', 'Brick wall', 'terre blanc', 'usine']].forEach(([motif, fr, en, cols, st]) => F('paint', 'peinture', 'paint', [0.8, 0.8, 0.8], fr, en, '', st, cols, { motif }));
[['parquet', 'Parquet', 'Wood floor', 'bois noyer blanc', 'scandi'], ['chevrons', 'Parquet à chevrons', 'Herringbone floor', 'bois noyer', 'classique'], ['dalles', 'Sol en damier', 'Checkered floor', 'noir menthe rouge', 'retro'], ['tomettes', 'Tomettes', 'Terracotta tiles', 'terre', 'boheme'], ['moquette', 'Moquette', 'Carpet', 'gris rose bleu sapin', 'moderne'], ['beton', 'Béton ciré', 'Polished concrete', 'gris', 'usine']].forEach(([motif, fr, en, cols, st]) => F('sol', 'peinture', 'ground', [0.9, 0.9, 0.5], fr, en, '', st, cols, { motif }));
/** Every object, its number is its place in the list. */
export const ITEMS = rows.map((r, id) => ({ id, ...r })), MODELS = new Set(rows.map((r) => r.key + (r.art || r.motif || ''))).size;
export const byTag = (tag) => ITEMS.filter((i) => i.tags.includes(tag));
export const label = (it, L) => `${it.name[L]}${it.key === 'tableau' ? '' : `, ${COLORS[it.col][L]}`}`;
