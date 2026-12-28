# HeadTrack Retail

Site and client space of the store offer, deployed as its own Vercel project with `retail/` as root directory.

- `node build.mjs` writes the pages of `public/` from `pages/` (run it after a change, the result is committed).
- `node dev.mjs 8090` serves the site and the API locally, with the same routes as `vercel.json`.
- `lib/site.js` holds the name of the site. The contact address comes from the environment variable `CONTACT_EMAIL`, set in the Vercel project and read when the site is built. While it is empty, the project page offers "copy" and "print" only.
- `lib/data.js` makes the demonstration data: every store, shopper and number is made up.
- `api/v1.js` is the sandbox API used by the documentation and by the client space; `api/session.js` opens the two demonstration accounts of `lib/accounts.js`.

Not built yet: real customer accounts, a database, webhook delivery, and the connectors themselves.
Films and pictures in `public/media` were rendered in 3D for this site. The font is Inter (SIL Open Font License).
