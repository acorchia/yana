// Generates dist/sw.js after `expo export -p web`; see the "build:web" script.
// A new version takes over as soon as it is installed (skipWaiting + clientsClaim),
// so the next launch of the app shows it.
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{js,html,css,png,ico,json,ttf,woff,woff2}'],
  // Fetched from the network to detect new versions (src/update.ts).
  globIgnores: ['version.json'],
  swDest: 'dist/sw.js',
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
};
