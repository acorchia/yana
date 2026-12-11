// Writes assets/share-qr.png, the QR code shown in the Info tab, for the address in
// app.json (expo.extra.appUrl). Run again (`node scripts/make-qr.js`) if it changes.
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const APP_URL = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo.extra.appUrl;

QRCode.toFile(path.join(root, 'assets', 'share-qr.png'), APP_URL, {
  width: 600,
  margin: 2,
  errorCorrectionLevel: 'M',
}).then(() => console.log(`QR code written for ${APP_URL}`));
