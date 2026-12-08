// Demo campaigns for the product CAPTCHA. The brands are made up for the demo.
// On a real site, these would come from your ad server, with each advertiser's URL kept here,
// on the server, so the "visit" route can never be used to send people anywhere else.
import { CAMPAIGNS } from '../../showcase/ads/campaigns.js';

export { CAMPAIGNS };

/** The campaign in one language, without its URL (the browser gets the visit route instead). */
export function localized(c, lang) {
  const pick = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] || v.en : v);
  const { url, ...rest } = c;
  return Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, pick(v)]));
}
