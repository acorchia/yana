Yana is a nitrox blending calculator written with Expo / React Native and exported for the
**web only** (react-native-web), published as a PWA on GitHub Pages. There is no native
Android/iOS build and no EAS. Prioritize mobile-first layouts (phone browsers, home-screen
install) and offline use.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Structure

- No Expo Router: `App.tsx` holds the tabs and screens; shared code lives in `src/`
  (`blending.ts` calculations, `gas.ts` gas models, `form.ts` form values and formatting,
  `i18n.ts` French/English strings, `ui.tsx` shared components).
- Web build: `npm run build:web` (export, `dist/version.json`, Workbox service worker);
  `npm run deploy:web` publishes `dist/` to GitHub Pages. See README.md.
- The version lives only in `app.json` (`expo.version`); bump it and add an entry to
  `src/releaseNotes.ts` before each deploy.
- Do not add native-only libraries: everything must run in a browser.
