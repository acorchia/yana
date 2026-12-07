// Writes assets/share-qr.png, the QR code shown in the Info tab.
// Run again (`node scripts/make-qr.js`) if the public address changes.
const QRCode = require('qrcode');
const path = require('path');

const APP_URL = 'https://acorchia.github.io/yana/';

QRCode.toFile(path.join(__dirname, '..', 'assets', 'share-qr.png'), APP_URL, {
  width: 600,
  margin: 2,
  errorCorrectionLevel: 'M',
}).then(() => console.log(`QR code written for ${APP_URL}`));
