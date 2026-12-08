import { build } from 'esbuild';

const banner = { js: '/*! HeadTrackDisability (GazeAccess) | (c) Georges Antypas | MIT License | https://www.linkedin.com/in/georges-antypas-b1129418/ */' };
const captchaBanner = { js: '/*! HeadTrack.js movement CAPTCHA | (c) Georges Antypas | MIT License | https://headtrackjs.vercel.app */' };
const common = { bundle: true, target: ['es2020'], legalComments: 'inline', logLevel: 'info', banner };
await Promise.all([
  build({ ...common, entryPoints: ['src/browser.js'], outfile: 'dist/gazeaccess.js', format: 'iife', globalName: 'GazeAccess', footer: { js: 'GazeAccess = GazeAccess.default;' } }),
  build({ ...common, entryPoints: ['src/browser.js'], outfile: 'dist/gazeaccess.min.js', format: 'iife', globalName: 'GazeAccess', minify: true, footer: { js: 'GazeAccess=GazeAccess.default;' } }),
  build({ ...common, entryPoints: ['src/index.js'], outfile: 'dist/gazeaccess.esm.js', format: 'esm' }),
  // Movement CAPTCHA (separate file: sites that only want the captcha don't load the rest).
  build({ ...common, banner: captchaBanner, entryPoints: ['src/captcha/browser.js'], outfile: 'dist/headtrack-captcha.js', format: 'iife', globalName: 'HeadTrackCaptcha', footer: { js: 'HeadTrackCaptcha = HeadTrackCaptcha.default;' } }),
  build({ ...common, banner: captchaBanner, entryPoints: ['src/captcha/browser.js'], outfile: 'dist/headtrack-captcha.min.js', format: 'iife', globalName: 'HeadTrackCaptcha', minify: true, footer: { js: 'HeadTrackCaptcha=HeadTrackCaptcha.default;' } }),
  build({ ...common, banner: captchaBanner, entryPoints: ['src/captcha/index.js'], outfile: 'dist/headtrack-captcha.esm.js', format: 'esm' }),
]);
