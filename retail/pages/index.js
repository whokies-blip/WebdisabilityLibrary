import { film, img, code } from '../lib/parts.js';
import { band, shelf, MOODS, PICS, portrait, secs, eur, pct } from '../public/assets/ui.js';
import { STORES, visitsOf, productStats, shift } from '../lib/data.js';
const DAY = '2026-10-17', S = STORES[0], stats = productStats([S], [DAY]);
// The clearest visit of the month: several aisles, several reactions, one purchase
const kinds = (x) => new Set(x.looks.map((l) => l.reaction?.type).filter(Boolean)).size;
const v = Array.from({ length: 30 }, (_, i) => visitsOf(S, shift(DAY, -i))).flat().filter((x) => x.member && x.order && x.looks.length >= 4 && x.looks.length <= 6 && x.aisles.filter((q) => q.stopped).length >= 2).sort((x, y) => kinds(y) - kinds(x) || y.looks.filter((l) => l.reaction).length - x.looks.filter((l) => l.reaction).length)[0];
const weak = stats.filter((p) => p.visitors > 8).sort((a, b) => a.conversion - b.conversion).slice(0, 3);
export default {
  title: 'HeadTrack Retail : voyez ce qui attire vos clients', desc: 'HeadTrack Retail montre quels produits sont regardés, pris en main, reposés ou achetés. Pour les magasins, boutiques éphémères, supermarchés et événements.',
  body: `
<section class="hero"><div class="wrap"><h1 class="h-xl">Voyez ce qui attire<br>vos clients.</h1><p class="lead">Quels produits sont regardés, pris en main, reposés ou achetés : votre rayon vous le dit, en direct.</p><div class="cta"><a class="btn" href="/projet">Préparer mon projet</a><a class="more" href="/connexion">Voir l'espace client</a></div></div>${film('hero', 'Un rayon de magasin la nuit : les étagères regardées par deux clientes s\'éclairent une à une.', { eager: true, still: true })}</section>

<section class="sec"><div class="wrap"><div class="top center rv"><h2 class="h-l">Partout où l'on hésite devant un produit.</h2><p class="lead">Une boutique, une chaîne, un stand de trois jours : la solution s'adapte à la taille du lieu.</p></div>
<div class="who">
<a class="rv" href="/solutions#retail">${img('boutique', 'Une boutique en bois clair, deux clientes devant les étagères')}<div><h3 class="h-m">Retail</h3><p>Boutiques et chaînes : comparez vos magasins et placez chaque produit au bon endroit.</p><span class="more">Pour les magasins</span></div></a>
<a class="rv" href="/solutions#ephemere">${img('popup', 'Une petite boutique éphémère sous un auvent coloré')}<div><h3 class="h-m">Boutiques éphémères</h3><p>Quelques jours pour apprendre ce qui plaît, avant d'ouvrir pour de bon.</p><span class="more">Pour les pop-up</span></div></a>
<a class="rv" href="/solutions#supermarche">${img('market', 'Une allée de supermarché, des clients de chaque côté')}<div><h3 class="h-m">Supermarchés</h3><p>Des milliers de références : repérez celles que l'on regarde sans les acheter.</p><span class="more">Pour la grande distribution</span></div></a>
<a class="rv" href="/solutions#evenement">${img('event', 'Un produit sur un socle lumineux, entouré de visiteurs')}<div><h3 class="h-m">Événements</h3><p>Salons et lancements : mesurez l'intérêt réel pour ce que vous présentez.</p><span class="more">Pour les stands et les marques</span></div></a>
</div></div></section>

<section class="sec night"><div class="wrap wide"><div class="split wide r"><div class="rv"><h2 class="h-l">Une caméra par rayon. C'est tout.</h2><p class="lead">Elle se fixe au-dessus de l'étagère. Elle repère les produits en main, le temps passé à les regarder et le chemin suivi dans le magasin.</p><ul class="ticks"><li>Aucun geste à apprendre pour vos clients</li><li>Aucune étiquette à coller sur les produits</li><li>Installée et réglée par notre équipe</li></ul><div class="cta"><a class="more" href="/services#cameras">Comment se passe l'installation</a></div></div><div class="pic rv">${film('cam', 'La caméra fixée au-dessus d\'un rayon, vue de près')}</div></div></div></section>

<section class="sec mist"><div class="wrap"><div class="top center rv"><h2 class="h-l">Le rayon s'allume là où l'on regarde.</h2><p class="lead">Plus la lumière est chaude sous un produit, plus vos clients se sont arrêtés devant.</p></div>
<div class="bento">
<div class="full rv"><h3 class="h-m">La carte chaude</h3><p>Une journée dans une boutique, produit par produit : temps passé à regarder.</p>${shelf(stats, 'attention_s', null, 'div')}<p class="demo">Données de démonstration.</p></div>
<div class="dk rv"><h3 class="h-m">Regardés, mais pas achetés</h3><p>Les produits qui attirent sans se vendre. Souvent une question de prix, d'étiquette ou de place.</p><ul class="weak">${weak.map((p) => `<li><i>${PICS[p.product_id]}</i><span>${p.product}<small>${p.visitors} personnes l'ont regardé, ${p.buyers > 1 ? p.buyers + ' l\'ont' : p.buyers ? 'une l\'a' : 'aucune ne l\'a'} acheté</small></span><b>${pct(p.conversion)}</b></li>`).join('')}</ul><p class="demo foot">Données de démonstration.</p></div>
<div class="rv"><h3 class="h-m">Les réactions</h3><p>Sourire, surprise, recherche d'une information : l'expression du visage devant le produit, pour les clients qui l'ont accepté.</p><div class="moods">${Object.values(MOODS).map(([e, n]) => `<div><span>${e}</span>${n}</div>`).join('')}</div></div>
<div class="full rv"><h3 class="h-m">La visite, du début à la fin</h3><p>Les rayons traversés, les produits regardés, la réaction, puis la caisse.</p><div class="vhead">${portrait(v.member)}<div><b>${v.member.name}</b><small>${secs(v.duration_s)} dans le magasin, ${v.order ? 'achat de ' + eur(v.order.total) : 'sans achat'}</small></div></div>${band(v)}<p class="demo">Membre fictif du programme de fidélité, portrait dessiné.</p></div>
</div></div></section>

<section class="sec"><div class="wrap"><div class="top center rv"><h2 class="h-l">Tout le magasin sur un écran.</h2><p class="lead">Patron d'une boutique ou responsable d'une chaîne : chacun voit ce qui le concerne.</p></div><div class="window rv">${film('app', 'L\'espace client : la journée du magasin, la carte chaude, puis le détail d\'une visite')}</div><div class="cta" style="justify-content:center"><a class="btn" href="/connexion">Ouvrir l'espace de démonstration</a></div></div></section>

<section class="sec mist"><div class="wrap wide"><div class="split wide r"><div class="rv"><h2 class="h-l">On s'occupe de la mise en place.</h2><p class="lead">Cinq services, à prendre ensemble ou séparément.</p></div><div class="pic rv">${film('prep', 'Un produit tourne sur un plateau pendant qu\'une caméra le filme')}</div></div>
<ul class="serv rv" style="margin-top:56px">${[['cameras', 'Installation des caméras', 'Repérage, pose et réglage dans chaque rayon.'], ['produits', 'Préparation des produits', 'Chaque produit est filmé sous tous les angles, pour être reconnu même à moitié caché par une main.'], ['fidelite', 'Programme de fidélité', 'Une inscription claire, avec une autorisation séparée pour chaque usage.'], ['rapprochement', 'Rapprochement client', 'La visite retrouve la carte du membre, par sa carte ou par son visage s\'il l\'a accepté.'], ['crm', 'Intégration CRM', 'Les visites et les préférences arrivent dans l\'outil que vos équipes utilisent déjà.']].map(([h, t, d]) => `<li><h3 class="h-s">${t}</h3><p>${d}</p><a class="more" href="/services#${h}" aria-label="En savoir plus : ${t}">En savoir plus</a></li>`).join('')}</ul></div></section>

<section class="sec"><div class="wrap"><div class="split"><div class="rv"><h2 class="h-l">Vos données, dans vos outils.</h2><p class="lead">Une API simple, des événements en direct et des exports CSV. Essayez-la tout de suite, sans créer de compte.</p><div class="cta"><a class="btn" href="/docs">Lire la documentation</a><a class="more" href="/integrations">Voir les intégrations</a></div></div><div class="rv">${code(`curl "https://VOTRE-SITE/api/v1/products?days=7" \\
  -H "Authorization: Bearer demo_store_lyon"

{
  "product": "${stats[0].product}",
  "aisle": "${stats[0].aisle}",
  "attention_s": ${stats[0].attention_s},
  "pick_ups": ${stats[0].pick_ups},
  "buyers": ${stats[0].buyers}
}`)}</div></div></div></section>

<section class="sec night"><div class="wrap"><div class="top rv"><h2 class="h-l">Vos clients gardent la main.</h2><p class="lead">On ne gagne pas la confiance d'un client en le suivant à son insu. La vie privée fait partie du produit.</p></div><div class="serie"><div class="rv"><h3 class="h-s">Anonyme au départ</h3><p>Un visiteur est un numéro de visite. Il n'a ni nom ni fiche.</p></div><div class="rv"><h3 class="h-s">Un accord par usage</h3><p>Visites, reconnaissance, réactions, offres : quatre cases séparées, aucune cochée d'avance.</p></div><div class="rv"><h3 class="h-s">La carte suffit toujours</h3><p>Un membre qui refuse la reconnaissance du visage garde les mêmes avantages.</p></div><div class="rv"><h3 class="h-s">Annoncé à l'entrée</h3><p>Un panneau explique ce qui est mesuré, et comment s'y opposer.</p></div></div><div class="cta"><a class="more" href="/confidentialite">Nos règles en détail</a></div></div></section>

<section class="sec center"><div class="wrap narrow rv"><h2 class="h-l">Décrivez votre lieu.</h2><p class="lead">Quelques questions, et vous repartez avec un résumé clair de votre projet.</p><div class="cta"><a class="btn" href="/projet">Préparer mon projet</a></div></div></section>`,
};
