// electron-builder "afterPack" hook: without an Apple Developer ID certificate, sign the macOS app
// ad hoc. Apple Silicon Macs refuse to open an app whose signature was broken by packaging
// ("damaged"); an ad hoc signature fixes that (Gatekeeper still asks to confirm the first opening).
const { execFileSync } = require('node:child_process');
const path = require('node:path');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'darwin' || process.env.CSC_LINK) return;
  const app = path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.app`);
  const ent = path.join(__dirname, 'entitlements.mac.plist');
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', '--entitlements', ent, app], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' });
  console.log('  • ad hoc signed', app);
};
