// Draws the Yana icon (a nitrox "EAN" cylinder label with a large Y) and writes every
// icon file the web app uses: the favicon, the title logo and the PWA icons listed in
// public/manifest.json and public/index.html. Run `node scripts/make-icons.js` after
// changing the drawing.
//
// Letters are drawn as strokes, so the result does not depend on installed fonts.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const ROOT = path.join(__dirname, '..');
const SIZE = 1024;

const YELLOW = '#FFD60A';
const GREEN = '#1B7A3A';
const INK = '#111111';

/** "EAN" as stroked letters, centred on (cx, cy), letter height h. */
function eanPath(cx, cy, h) {
  const w = 0.72 * h;
  const gap = 0.36 * h;
  const total = 3 * w + 2 * gap;
  const y = cy - h / 2;
  let x = cx - total / 2;
  const e = `M${x + w},${y} L${x},${y} L${x},${y + h} L${x + w},${y + h} M${x},${y + h / 2} L${x + 0.85 * w},${y + h / 2}`;
  x += w + gap;
  const a = `M${x},${y + h} L${x + w / 2},${y} L${x + w},${y + h} M${x + 0.22 * w},${y + 0.66 * h} L${x + 0.78 * w},${y + 0.66 * h}`;
  x += w + gap;
  const n = `M${x},${y + h} L${x},${y} L${x + w},${y + h} L${x + w},${y}`;
  return `${e} ${a} ${n}`;
}

/** Large Y inside a square frame (x, y, size). */
function yPath(x, y, s) {
  const cx = x + s / 2;
  const top = y + 0.43 * s;
  const mid = y + 0.66 * s;
  const bottom = y + 0.9 * s;
  const arm = 0.25 * s;
  return `M${cx - arm},${top} L${cx},${mid} L${cx + arm},${top} M${cx},${mid} L${cx},${bottom}`;
}

const stroke = (d, color, width, cap = 'square', join = 'miter') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="${join}" stroke-miterlimit="2"/>`;

/** The whole square is the label: yellow body, green band over the top 30 %, "EAN" in
 * the band, a large Y below. */
function label() {
  return `<rect width="${SIZE}" height="${SIZE}" fill="${YELLOW}"/>
    <rect x="0" y="0" width="${SIZE}" height="${0.3 * SIZE}" fill="${GREEN}"/>
    ${stroke(eanPath(SIZE / 2, 0.15 * SIZE, 0.15 * SIZE), YELLOW, 0.03 * SIZE)}
    ${stroke(yPath(0, 0, SIZE), INK, 0.13 * SIZE, 'round', 'round')}`;
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${body}</svg>`;

const fullIcon = svg(label());

function write(svgText, file, size) {
  const png = new Resvg(svgText, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.writeFileSync(path.join(ROOT, file), png);
  console.log(`${file} (${size}x${size})`);
}

fs.writeFileSync(path.join(ROOT, 'assets', 'icon.svg'), fullIcon);
write(fullIcon, 'assets/favicon.png', 48);
// Logo next to the title, shown at 28 px: 96 px covers 3x screens.
write(fullIcon, 'assets/logo.png', 96);
write(fullIcon, 'public/icons/icon-512.png', 512);
write(fullIcon, 'public/icons/icon-192.png', 192);
write(fullIcon, 'public/icons/apple-touch-icon.png', 180);
