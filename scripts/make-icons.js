// Draws the Yana icon (a nitrox "EAN" cylinder label with a large Y) and writes every
// icon file the app uses. Run `node scripts/make-icons.js` after changing the drawing.
//
// Sizes follow:
// - Expo app config: 1024x1024 PNG; iOS icons must fill the square with no transparency.
//   https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/
// - Android adaptive icons: 108 dp layers, logo within the central 66 dp.
//   https://developer.android.com/develop/ui/views/launch/icon_design_adaptive
//
// Letters are drawn as strokes, so the result does not depend on installed fonts.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const ROOT = path.join(__dirname, '..');
const SIZE = 1024;
// Android safe zone: 66 dp out of 108 dp, centred.
const SAFE = Math.round((SIZE * 66) / 108);
const SAFE_OFFSET = (SIZE - SAFE) / 2;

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

/**
 * Label layers in a square frame (x, y, s): yellow body, green band over the top 30 %
 * (extended up to the canvas top), "EAN" in the band, a large Y below.
 */
function background(x, y, s) {
  return `<rect width="${SIZE}" height="${SIZE}" fill="${YELLOW}"/>
    <rect x="0" y="0" width="${SIZE}" height="${y + 0.3 * s}" fill="${GREEN}"/>`;
}

function foreground(x, y, s, color = { ean: YELLOW, y: INK }) {
  return (
    stroke(eanPath(x + s / 2, y + 0.15 * s, 0.15 * s), color.ean, 0.03 * s) +
    stroke(yPath(x, y, s), color.y, 0.13 * s, 'round', 'round')
  );
}

/** Single-colour version for Android themed icons: band outline with EAN cut out, and the Y. */
function monochrome(x, y, s) {
  return `<mask id="band" maskUnits="userSpaceOnUse" x="0" y="0" width="${SIZE}" height="${SIZE}">
      <rect width="${SIZE}" height="${SIZE}" fill="#fff"/>
      ${stroke(eanPath(x + s / 2, y + 0.15 * s, 0.15 * s), '#000', 0.03 * s)}
    </mask>
    <rect x="${x + 0.08 * s}" y="${y + 0.04 * s}" width="${0.84 * s}" height="${0.24 * s}" rx="${0.05 * s}" fill="#fff" mask="url(#band)"/>
    ${stroke(yPath(x, y, s), '#fff', 0.13 * s, 'round', 'round')}`;
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${body}</svg>`;

// Full icon: the whole square is the label.
const fullIcon = svg(background(0, 0, SIZE) + foreground(0, 0, SIZE));
// Adaptive icon: the same drawing laid out in the safe zone; the band of the background
// layer reaches the top edge so it shows whatever mask the launcher applies.
const adaptiveBackground = svg(background(SAFE_OFFSET, SAFE_OFFSET, SAFE));
const adaptiveForeground = svg(foreground(SAFE_OFFSET, SAFE_OFFSET, SAFE));
const themed = svg(monochrome(SAFE_OFFSET, SAFE_OFFSET, SAFE));
// Splash image: transparent background, full drawing on a rounded label.
const splash = svg(
  `<clipPath id="card"><rect x="112" y="112" width="800" height="800" rx="120"/></clipPath>
   <g clip-path="url(#card)">
     <rect x="112" y="112" width="800" height="800" fill="${YELLOW}"/>
     <rect x="112" y="112" width="800" height="${0.3 * 800}" fill="${GREEN}"/>
   </g>
   ${foreground(112, 112, 800)}`,
);

function write(svgText, file, size) {
  const png = new Resvg(svgText, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.writeFileSync(path.join(ROOT, file), png);
  console.log(`${file} (${size}x${size})`);
}

fs.writeFileSync(path.join(ROOT, 'assets', 'icon.svg'), fullIcon);
write(fullIcon, 'assets/icon.png', 1024);
write(adaptiveForeground, 'assets/android-icon-foreground.png', 1024);
write(adaptiveBackground, 'assets/android-icon-background.png', 1024);
write(themed, 'assets/android-icon-monochrome.png', 1024);
write(splash, 'assets/splash-icon.png', 1024);
write(fullIcon, 'assets/favicon.png', 48);
write(fullIcon, 'public/icons/icon-512.png', 512);
write(fullIcon, 'public/icons/icon-192.png', 192);
write(fullIcon, 'public/icons/apple-touch-icon.png', 180);
