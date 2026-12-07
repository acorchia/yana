// Draws the Yana icon (a nitrox cylinder on an ocean background) and writes every
// icon file the app uses. Run `node scripts/make-icons.js` after changing the drawing.
//
// Sizes follow:
// - Expo app config: 1024x1024 PNG; iOS icons must fill the square with no transparency.
//   https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/
// - Android adaptive icons: 108 dp layers, logo within the central 66 dp.
//   https://developer.android.com/develop/ui/views/launch/icon_design_adaptive
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const ROOT = path.join(__dirname, '..');
const SIZE = 1024;

const OCEAN_TOP = '#0E86B8';
const OCEAN_BOTTOM = '#05324A';
const YELLOW = '#FFD60A';
const GREEN = '#1B7A3A';
const INK = '#13212E';
const STEEL = '#C8D1D9';

// Cylinder in its own 360 x 700 box: valve on top, dome, body, nitrox band, "Y".
const BODY = 'M30,240 A150,150 0 0 1 330,240 L330,640 Q330,690 280,690 L80,690 Q30,690 30,640 Z';
const Y_STROKES = 'M112,390 L180,480 L248,390 M180,480 L180,600';

function cylinder({ mono = false } = {}) {
  if (mono) {
    // Single colour silhouette; the band and the "Y" are cut out so the shape still reads.
    return `
      <mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="700">
        <rect x="0" y="0" width="360" height="700" fill="#fff"/>
        <rect x="0" y="196" width="360" height="14" fill="#000"/>
        <rect x="0" y="296" width="360" height="14" fill="#000"/>
        <path d="${Y_STROKES}" stroke="#000" stroke-width="46" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </mask>
      <rect x="110" y="26" width="140" height="34" rx="17" fill="#fff"/>
      <rect x="152" y="0" width="56" height="96" rx="10" fill="#fff"/>
      <path d="${BODY}" fill="#fff" mask="url(#cut)"/>`;
  }
  return `
    <clipPath id="body"><path d="${BODY}"/></clipPath>
    <rect x="110" y="26" width="140" height="34" rx="17" fill="${STEEL}"/>
    <rect x="152" y="0" width="56" height="96" rx="10" fill="${STEEL}"/>
    <path d="${BODY}" fill="${YELLOW}"/>
    <g clip-path="url(#body)">
      <rect x="0" y="200" width="360" height="106" fill="${GREEN}"/>
      <rect x="0" y="0" width="360" height="700" fill="url(#shade)"/>
    </g>
    <rect x="62" y="330" width="26" height="300" rx="13" fill="#fff" opacity="0.35"/>
    <path d="${Y_STROKES}" stroke="${INK}" stroke-width="46" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}

const DEFS = `
  <defs>
    <linearGradient id="ocean" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${OCEAN_TOP}"/>
      <stop offset="1" stop-color="${OCEAN_BOTTOM}"/>
    </linearGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0"/>
      <stop offset="0.7" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.22"/>
    </linearGradient>
  </defs>`;

const background = () => `<rect width="${SIZE}" height="${SIZE}" fill="url(#ocean)"/>`;

const bubbles = (dx, dy, s) => `
  <g transform="translate(${dx} ${dy}) scale(${s})" fill="#fff">
    <circle cx="0" cy="0" r="34" opacity="0.55"/>
    <circle cx="-40" cy="-110" r="24" opacity="0.45"/>
    <circle cx="10" cy="-200" r="16" opacity="0.35"/>
  </g>`;

/** Places the 360 x 700 cylinder box with its height set to `height`, centred on (cx, cy). */
function placed(height, cx, cy, opts) {
  const s = height / 700;
  return `<g transform="translate(${cx - 180 * s} ${cy - 350 * s}) scale(${s})">${cylinder(opts)}</g>`;
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">${DEFS}${body}</svg>`;

// Full icon: opaque, fills the square.
const fullIcon = svg(`${background()}${placed(780, 470, 530)}${bubbles(800, 560, 1.4)}`);
// Adaptive foreground: transparent; the cylinder (about 600 px diagonal) stays within
// the 66/108 safe zone, a circle of about 626 px.
const adaptiveForeground = svg(`${placed(560, 512, 512)}`);
const adaptiveBackground = svg(background());
const monochrome = svg(`${placed(560, 512, 512, { mono: true })}`);
// Splash image: transparent background.
const splash = svg(`${placed(780, 470, 530)}${bubbles(800, 560, 1.4)}`);

function write(svgText, file, size) {
  const png = new Resvg(svgText, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.writeFileSync(path.join(ROOT, file), png);
  console.log(`${file} (${size}x${size})`);
}

fs.writeFileSync(path.join(ROOT, 'assets', 'icon.svg'), fullIcon);
write(fullIcon, 'assets/icon.png', 1024);
write(adaptiveForeground, 'assets/android-icon-foreground.png', 1024);
write(adaptiveBackground, 'assets/android-icon-background.png', 1024);
write(monochrome, 'assets/android-icon-monochrome.png', 1024);
write(splash, 'assets/splash-icon.png', 1024);
write(fullIcon, 'assets/favicon.png', 48);
write(fullIcon, 'public/icons/icon-512.png', 512);
write(fullIcon, 'public/icons/icon-192.png', 192);
write(fullIcon, 'public/icons/apple-touch-icon.png', 180);
