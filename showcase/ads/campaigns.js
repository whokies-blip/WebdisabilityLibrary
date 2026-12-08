// Demo campaigns of the product CAPTCHA (made-up brands). Shared by the demo server
// (api/captcha/_campaigns.js) and the brand page (showcase/marque.html).
export const CAMPAIGNS = {
  nomade: {
    id: 'nomade', color: '#2563eb', url: '/showcase/marque.html?c=nomade', image: '/showcase/ads/nomade.svg',
    brand: 'Altitude', price: '29,90 €',
    title: { fr: 'Gourde isotherme Nomade 750 ml', en: 'Nomade insulated bottle 750 ml' },
    tagline: { fr: 'Froid 24 h, chaud 12 h', en: 'Cold 24 h, hot 12 h' },
    details: {
      fr: ['Acier inoxydable double paroi', 'Sans BPA, passe au lave-vaisselle', 'Garantie à vie'],
      en: ['Double-walled stainless steel', 'BPA free, dishwasher safe', 'Lifetime warranty'],
    },
  },
  lumen: {
    id: 'lumen', color: '#6d28d9', url: '/showcase/marque.html?c=lumen', image: '/showcase/ads/lumen.svg',
    brand: 'Lumen Audio', price: '149 €',
    title: { fr: 'Casque sans fil Lumen Air', en: 'Lumen Air wireless headphones' },
    tagline: { fr: 'Réduction de bruit, 40 h d\'autonomie', en: 'Noise cancelling, 40 h battery' },
    details: {
      fr: ['Réduction de bruit active', 'Charge rapide : 10 min = 5 h', 'Pliable, 240 g'],
      en: ['Active noise cancelling', 'Fast charge: 10 min = 5 h', 'Foldable, 240 g'],
    },
  },
  terra: {
    id: 'terra', color: '#9a3412', url: '/showcase/marque.html?c=terra', image: '/showcase/ads/terra.svg',
    brand: 'Terra Alta', price: '24,50 €',
    title: { fr: 'Café en grains Terra Alta bio, 1 kg', en: 'Terra Alta organic coffee beans, 1 kg' },
    tagline: { fr: 'Torréfié en France, commerce équitable', en: 'Roasted in France, fair trade' },
    details: {
      fr: ['Arabica d\'altitude, Pérou', 'Notes de cacao et de noisette', 'Livraison offerte dès 2 sachets'],
      en: ['High-altitude arabica, Peru', 'Cocoa and hazelnut notes', 'Free delivery from 2 bags'],
    },
  },
};
