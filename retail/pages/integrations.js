import { code } from '../lib/parts.js';
const G = [['CRM', 'Les membres, leurs visites et leur rayon préféré, dans leur fiche client.', 'HubSpot, Salesforce, Microsoft Dynamics, Brevo'], ['Caisse', 'Le ticket retrouve la visite : on sait ce qui a été regardé avant l\'achat.', 'Export de caisse en CSV ou API de votre logiciel'], ['E-commerce', 'Le même catalogue et les mêmes prix en ligne et en rayon.', 'Shopify, PrestaShop, WooCommerce'], ['Tableaux de bord', 'Les chiffres du magasin à côté de vos autres chiffres.', 'Power BI, Looker Studio, Google Sheets, Excel'], ['Automatisation', 'Une action se lance dès qu\'une visite se termine.', 'Zapier, Make, n8n, par webhook'], ['Messages d\'équipe', 'Une caméra coupée ou une heure de pointe, signalée au bon endroit.', 'Slack, Microsoft Teams, par webhook']];
export default {
  title: 'Intégrations : CRM, caisse, e-commerce, tableaux de bord | HeadTrack Retail', desc: 'Reliez HeadTrack Retail à votre CRM, votre caisse, votre boutique en ligne et vos tableaux de bord, par API, événements ou CSV.',
  body: `<section class="page"><div class="wrap"><h1 class="h-xl">Branché sur<br>vos outils.</h1><p class="lead" style="margin-top:20px;max-width:660px">Chaque connexion est mise en place avec vous, à partir de trois briques : une API, des événements en direct et des fichiers CSV.</p></div></section>
<section class="sec" style="padding-top:24px"><div class="wrap"><div class="links">${G.map(([t, d, n]) => `<div class="rv"><h2 class="h-m">${t}</h2><p>${d}</p><p class="names">${n}</p></div>`).join('')}</div><p class="demo">Ces noms appartiennent à leurs propriétaires. Ils indiquent les outils que l'on peut relier, pas un partenariat.</p></div></section>
<section class="sec night"><div class="wrap split"><div class="rv"><h2 class="h-l">Prêt pour votre CRM.</h2><p class="lead">Demandez les membres au format de votre outil : les champs arrivent déjà nommés.</p><ul class="ticks"><li><b>HubSpot</b> avec <span style="font-family:ui-monospace,Menlo,monospace;font-size:.88em">?format=hubspot</span></li><li><b>Salesforce</b> avec <span style="font-family:ui-monospace,Menlo,monospace;font-size:.88em">?format=salesforce</span></li><li><b>Tous les autres</b> avec <span style="font-family:ui-monospace,Menlo,monospace;font-size:.88em">?format=csv</span></li></ul><div class="cta"><a class="more" href="/docs#crm">Voir les champs</a></div></div><div class="rv">${code(`GET /api/v1/members?format=hubspot

{
  "firstname": "Camille",
  "lastname": "R.",
  "headtrack_member_id": "mem_4100",
  "headtrack_visits": 6,
  "headtrack_favourite_aisle": "Maison",
  "headtrack_offers_ok": true
}`)}</div></div></section>
<section class="sec"><div class="wrap split flip"><div class="rv"><h2 class="h-l">Prévenu tout de suite.</h2><p class="lead">Un événement signé part vers votre adresse dès qu'il se passe quelque chose en rayon.</p><div class="cta"><a class="btn" href="/docs#evenements">Recevoir les événements</a></div></div><div class="rv">${code(`{
  "type": "product.looked",
  "data": {
    "product": "Bougie vanille",
    "aisle_id": "home",
    "seconds": 7.4,
    "picked_up": true
  }
}`)}</div></div></section>
<section class="sec mist center"><div class="wrap narrow rv"><h2 class="h-l">Votre outil n'est pas là ?</h2><p class="lead">S'il accepte une API ou un fichier CSV, on peut le relier.</p><div class="cta"><a class="btn" href="/projet">Préparer mon projet</a></div></div></section>`,
};
