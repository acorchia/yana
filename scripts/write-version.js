// Writes dist/version.json with the app version from app.json, after `expo export -p web`.
// The running app fetches it from time to time to tell the user a new version is out
// (src/update.ts). workbox-config.js keeps it out of the precache so it always comes
// from the network.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
fs.writeFileSync(path.join(root, 'dist', 'version.json'), JSON.stringify({ version }) + '\n');
console.log(`dist/version.json: ${version}`);
