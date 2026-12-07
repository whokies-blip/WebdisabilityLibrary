import { build } from 'esbuild';

const banner = { js: '/*! HeadTrackDisability (GazeAccess) | (c) Georges Antypas | MIT License | https://www.linkedin.com/in/georges-antypas-b1129418/ */' };
const common = { bundle: true, target: ['es2020'], legalComments: 'inline', logLevel: 'info', banner };
await Promise.all([
  build({ ...common, entryPoints: ['src/browser.js'], outfile: 'dist/gazeaccess.js', format: 'iife', globalName: 'GazeAccess', footer: { js: 'GazeAccess = GazeAccess.default;' } }),
  build({ ...common, entryPoints: ['src/browser.js'], outfile: 'dist/gazeaccess.min.js', format: 'iife', globalName: 'GazeAccess', minify: true, footer: { js: 'GazeAccess=GazeAccess.default;' } }),
  build({ ...common, entryPoints: ['src/index.js'], outfile: 'dist/gazeaccess.esm.js', format: 'esm' }),
]);
