// Name and contact of the site, in one place. Run `node build.mjs` after a change.
export const NAME = 'HeadTrack Retail';
/** Public address, used in the code samples and in link previews. */
export const SITE_URL = 'https://headtrack-retail.vercel.app';
/** Address that receives project requests, shown on the project page. It is read from CONTACT_EMAIL when the site is built, so it is never in the repository.
 *  While it is empty, the project page offers "copy" and "print" only. */
export const CONTACT = (process.env.CONTACT_EMAIL || '').trim();
if (CONTACT && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CONTACT)) throw new Error('CONTACT_EMAIL is not an e-mail address');
