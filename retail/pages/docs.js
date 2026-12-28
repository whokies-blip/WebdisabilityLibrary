import { code } from '../lib/parts.js';
import { WEBHOOK_SECRET } from '../lib/accounts.js';
const tb = (h, rows) => `<div class="tw"><table><thead><tr>${h.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, c = (s) => `<code>${s}</code>`, g = '<span class="verb">GET</span> ', p = '<span class="verb p">POST</span> ';
const TOC = [['Démarrer', [['demarrer', 'Première requête'], ['essayer', 'Essayer l\'API'], ['cles', 'Clés et droits'], ['periodes', 'Périodes et pages']]], ['Lire les données', [['resume', 'Résumé'], ['produits', 'Produits'], ['visites', 'Visites'], ['membres', 'Membres'], ['cameras', 'Caméras']]], ['Agir', [['offres', 'Offres'], ['evenements', 'Événements']]], ['Relier', [['crm', 'CRM'], ['csv', 'Fichiers CSV'], ['erreurs', 'Erreurs'], ['vocabulaire', 'Vocabulaire']]]];
export default {
  title: 'Documentation de l\'API | HeadTrack Retail', desc: 'Référence de l\'API HeadTrack Retail : visites, produits, membres, offres, événements signés, CSV et formats CRM, avec un bac à sable.', js: 'docs',
  body: `<section class="page" style="padding-bottom:0"><div class="wrap"><h1 class="h-xl">Documentation</h1><p class="lead" style="margin-top:18px;max-width:680px">Tout ce que voit l'espace client passe par cette API. Le bac à sable est ouvert : mêmes adresses et mêmes champs, avec des données fictives.</p></div></section>
<div class="wrap docs"><nav class="toc" aria-label="Sommaire">${TOC.map(([t, L]) => `<b>${t}</b>${L.map(([h, n]) => `<a href="#${h}">${n}</a>`).join('')}`).join('')}<b>Fichier</b><a href="/openapi.json">openapi.json</a></nav><div>
<section id="demarrer"><h2>Première requête</h2><p>Copiez cette commande dans un terminal. La clé ${c('demo_store_lyon')} est publique, elle n'ouvre que des données fictives.</p>${code(`curl "https://VOTRE-SITE/api/v1/summary?days=7" \\
  -H "Authorization: Bearer demo_store_lyon"`)}<p>En JavaScript :</p>${code(`const res = await fetch('https://VOTRE-SITE/api/v1/products?days=7', {
  headers: { Authorization: 'Bearer demo_store_lyon' },
});
const { data } = await res.json();
// Les produits les plus regardés en premier
console.table(data.slice(0, 5));`)}</section>
<section id="essayer"><h2>Essayer l'API</h2><p>Choisissez une adresse et une clé : la vraie réponse du bac à sable s'affiche en dessous.</p><form class="try" id="try"><div class="l"><label>Adresse<select id="t-path"></select></label><label>Clé<select id="t-key"><option value="demo_store_lyon">Un magasin (demo_store_lyon)</option><option value="demo_chain_lumen">Une chaîne (demo_chain_lumen)</option></select></label><button class="btn">Envoyer</button></div><p class="st" id="t-st" role="status"></p><pre class="code" id="t-out" tabindex="0" aria-label="Réponse">Appuyez sur « Envoyer ».</pre></form></section>
<section id="cles"><h2>Clés et droits</h2><p>Chaque requête porte une clé dans l'en-tête ${c('Authorization: Bearer …')}. Une clé ouvre un magasin ou toute la chaîne.</p>${tb(['Clé de démonstration', 'Donne accès à'], [[c('demo_store_lyon'), 'Un seul magasin : Lyon Bellecour'], [c('demo_chain_lumen'), 'Les cinq magasins de la chaîne']])}<p>Gardez vos vraies clés sur votre serveur, jamais dans une page web ou une application.</p></section>
<section id="periodes"><h2>Périodes et pages</h2>${tb(['Paramètre', 'Rôle'], [[c('store'), 'Limite à un magasin. Sans lui, tous ceux de la clé.'], [c('date'), 'Un jour, au format AAAA-MM-JJ'], [c('from') + ' ' + c('to'), 'Une période de 31 jours au plus'], [c('days'), 'Les derniers jours, aujourd\'hui compris. Par défaut : 1'], [c('limit'), 'Lignes par page, de 1 à 200. Par défaut : 50'], [c('cursor'), 'Reprenez la valeur de ' + c('next_cursor') + ' pour la page suivante']])}<p>Les heures sont données avec leur décalage, par exemple ${c('2026-10-17T15:42:10+02:00')}. Les montants sont en euros, les durées en secondes.</p></section>
<section id="resume"><h2>Résumé</h2><p>${g}${c('/summary')}</p><p>Les chiffres d'une période : au total, par heure, par jour et par magasin.</p>${tb(['Champ', 'Sens'], [[c('visits'), 'Nombre de visites'], [c('buyers') + ' ' + c('conversion'), 'Visites avec achat, et leur part (0 à 1)'], [c('attention_s'), 'Temps total passé à regarder des produits'], [c('average_visit_s'), 'Durée moyenne d\'une visite'], [c('by_hour') + ' ' + c('by_day') + ' ' + c('by_store'), 'Le même détail, découpé']])}</section>
<section id="produits"><h2>Produits</h2><p>${g}${c('/products')}</p><p>L'intérêt et les ventes de chaque produit, du plus regardé au moins regardé.</p>${code(`{
  "product_id": "prd_ecouteurs",
  "product": "Écouteurs sans fil",
  "attention_s": 993.7,
  "visitors": 117,
  "pick_ups": 78,
  "buyers": 10,
  "conversion": 0.085,
  "reactions": {
    "sample": 20,
    "counts": { "info": 16, "interested": 3, "happy": 1, "bored": 1 }
  }
}`)}<p>${c('reactions')} vaut ${c('null')} tant que moins de cinq personnes ont donné leur accord et regardé le produit.</p></section>
<section id="visites"><h2>Visites</h2><p>${g}${c('/visits')} &nbsp; ${g}${c('/visits/{id}')}</p><p>La trame complète d'une visite : les rayons, les produits regardés dans l'ordre, puis l'achat.</p>${code(`{
  "id": "vis_lyo_20261017_012",
  "duration_s": 431,
  "member": { "id": "mem_4100", "name": "Camille R.", "matched_by": "card" },
  "aisles": [{
    "id": "home", "name": "Maison",
    "entered_at": "…", "left_at": "…", "stopped": true
  }],
  "looks": [{
    "product": "Bougie vanille", "aisle_id": "home", "at": "…", "seconds": 7.4,
    "picked_up": true, "reaction": { "type": "happy", "seconds": 2.6 }, "bought": true
  }],
  "order": { "total": 9.9, "currency": "EUR", "items": [ … ] }
}`)}${tb(['Filtre', 'Rôle'], [[c('bought=false'), 'Seulement les visites sans achat'], [c('member=mem_4100'), 'Les visites d\'un membre'], [c('order=desc'), 'La plus récente en premier']])}<p>${c('member')} vaut ${c('null')} pour une visite anonyme. Dans ce cas, aucune réaction n'est donnée.</p></section>
<section id="membres"><h2>Membres</h2><p>${g}${c('/members')}</p><p>Les membres du programme vus sur la période (14 jours par défaut), avec leurs accords. Vérifiez toujours ${c('consent.offers')} avant d'écrire à quelqu'un.</p>${tb(['Accord', 'Autorise'], [[c('visits'), 'Relier ses visites à sa carte'], [c('recognition'), 'Le reconnaître par son visage'], [c('reactions'), 'Lire son expression devant les produits'], [c('offers'), 'Lui envoyer des offres']])}</section>
<section id="cameras"><h2>Caméras</h2><p>${g}${c('/cameras')}</p><p>L'état de chaque caméra (${c('online')} ou ${c('offline')}), son rayon et le nombre de produits qu'elle sait reconnaître.</p></section>
<section id="offres"><h2>Offres</h2><p>${p}${c('/offers')}</p><p>Prépare un code promo sur un rayon. Dans le bac à sable, rien n'est envoyé au client.</p>${code(`curl -X POST "https://VOTRE-SITE/api/v1/offers" \\
  -H "Authorization: Bearer demo_store_lyon" \\
  -H "Content-Type: application/json" \\
  -d '{ "member_id": "mem_4100", "aisle_id": "home", "percent": 10, "valid_days": 7 }'`)}<p>Si le membre a refusé les offres, la réponse est ${c('403 consent_missing')}. Ce refus ne se contourne pas.</p></section>
<section id="evenements"><h2>Événements</h2><p>Un événement part vers votre adresse HTTPS dès que quelque chose se passe.</p>${tb(['Type', 'Quand'], [[c('visit.started'), 'Une visite commence'], [c('product.looked'), 'Un produit vient d\'être regardé'], [c('member.matched'), 'La visite est reliée à une carte'], [c('visit.ended'), 'La visite est finie, avec sa trame complète'], [c('camera.offline'), 'Une caméra ne répond plus']])}<h3>Vérifier la signature</h3><p>L'en-tête ${c('HeadTrack-Signature')} contient l'heure et une empreinte HMAC-SHA256 du message. Refusez tout message mal signé ou vieux de plus de cinq minutes.</p>${code(`import crypto from 'node:crypto';

// body : le texte reçu, avant tout JSON.parse
function verify(body, header, secret) {
  const { t, v1 } = Object.fromEntries(header.split(',').map((x) => x.split('=')));
  if (Math.abs(Date.now() / 1000 - t) > 300) return false;
  const good = crypto.createHmac('sha256', secret).update(t + '.' + body).digest('hex');
  return good.length === v1.length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(v1));
}`)}<h3>Tester votre code</h3><p>${p}${c('/webhooks/test')} renvoie un événement d'exemple, signé avec le secret public ${c(WEBHOOK_SECRET)}. Le bac à sable ne l'envoie nulle part : passez-le vous-même à votre fonction.</p><form class="try" id="hook"><div class="l"><label>Type d'événement<select id="h-type"><option>visit.ended</option><option>visit.started</option><option>product.looked</option><option>member.matched</option><option>camera.offline</option></select></label><span></span><button class="btn">Créer l'événement</button></div><p class="st" id="h-st" role="status"></p><pre class="code" id="h-out" tabindex="0" aria-label="Événement signé">Appuyez sur « Créer l'événement ».</pre></form></section>
<section id="crm"><h2>CRM</h2><p>Ajoutez ${c('format=hubspot')} ou ${c('format=salesforce')} à ${c('/members')} : les champs portent déjà les noms attendus. Créez d'abord les champs personnalisés dans votre CRM.</p>${tb(['Donnée', 'HubSpot', 'Salesforce'], [['Numéro de membre', c('headtrack_member_id'), c('HeadTrack_Member_Id__c')], ['Visites', c('headtrack_visits'), c('HeadTrack_Visits__c')], ['Rayon préféré', c('headtrack_favourite_aisle'), c('HeadTrack_Favourite_Aisle__c')], ['Dernière visite', c('headtrack_last_visit'), c('HeadTrack_Last_Visit__c')], ['Accord pour les offres', c('headtrack_offers_ok'), c('HeadTrack_Offers_Ok__c')]])}</section>
<section id="csv"><h2>Fichiers CSV</h2><p>Ajoutez ${c('format=csv')} à ${c('/visits')}, ${c('/products')} ou ${c('/members')}. Le fichier s'ouvre dans Excel, Google Sheets ou Power BI, accents compris.</p>${code(`curl "https://VOTRE-SITE/api/v1/visits?days=7&format=csv" \\
  -H "Authorization: Bearer demo_store_lyon" -o visites.csv`)}</section>
<section id="erreurs"><h2>Erreurs</h2><p>Une erreur donne toujours un code stable et une phrase lisible.</p>${code(`{ "error": { "code": "invalid_parameter", "message": "date doit être au format AAAA-MM-JJ.", "field": "date" } }`)}${tb(['Statut', 'Codes'], [['400', c('invalid_parameter') + ' ' + c('invalid_body')], ['401', c('missing_key') + ' ' + c('invalid_key')], ['403', c('forbidden_store') + ' ' + c('consent_missing')], ['404', c('not_found')], ['405', c('method_not_allowed')]])}</section>
<section id="vocabulaire" style="padding-bottom:0"><h2>Vocabulaire</h2>${tb(['Mot', 'Sens'], [['<b>Regard</b>', 'Le client est face au produit, à portée de main, plus d\'une seconde'], ['<b>Prise en main</b>', 'Le produit a quitté l\'étagère'], ['<b>Réaction</b>', 'Une expression du visage, pas un sentiment : on peut sourire à autre chose qu\'au produit'], ['<b>Profil</b>', c('passing') + ' de passage, ' + c('browses') + ' flâne, ' + c('explores') + ' explore, ' + c('compares') + ' compare, ' + c('decided') + ' décidé']])}</section>
</div></div>`,
};
