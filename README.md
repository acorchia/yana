# Yana

Yet Another Nitrox Application.

Nitrox blending web app, usable offline once added to the home screen. Written with
Expo / React Native and exported for the web only (react-native-web).

- **MOD**: analysed O2 and max ppO2 give the MOD and the cylinder label, which can be
  printed (browser print dialog, paper or PDF; `src/print.ts`).
- **Partial pressure**: cylinder now (O2 %, pressure) and wanted mix (O2 %, pressure)
  give the steps: bleed down to X bar if needed, add O2 up to Y bar, top off with air.
  Optional O2 bank (Settings): with the cylinder volume and the bank (e.g. B50) pressure,
  the plan also makes the O2 transfer possible by equalization and shows the bank
  pressure left.
- **Stick** (continuous blending): same inputs give the O2 % the stick must deliver and,
  if needed, the pressure to bleed the cylinder down to first.
- **Top-off**: cylinder now, top-off gas and final pressure give the mix in the cylinder.
- **Equalize**: two cylinders (O2 %, pressure, volume) give the common pressure and the mix
  in each. Gas only flows out of the higher-pressure cylinder, so its mix is unchanged.

Every mode draws a cylinder label: Nx (O2 %), MOD and date. MOD uses
`10 msw/bar × (ppO2max / FO2 − 1)` (<https://en.wikipedia.org/wiki/Maximum_operating_depth>),
rounded down to the metre (with a 1e-9 m tolerance, so 25 m for Nx40 at 1.4 bar is not
lost to floating point). The labels of the blending screens use ppO2max from Settings;
the MOD screen has its own ppO2max field.

## Running

Expo SDK 58 requires Node.js >= 22.13.

```
npm install
npm run web   # dev server with browser preview
```

## Web app (PWA)

Published at <https://acorchia.github.io/yana/> (GitHub Pages, `gh-pages` branch).
Once added to the home screen it works offline: Workbox generates `sw.js`, which precaches
the whole export.

```
npm run build:web   # expo export -p web + dist/version.json + workbox generateSW → dist/
npm run deploy:web  # build:web + push dist/ to the gh-pages branch
```

Before each deploy: bump `expo.version` in `app.json` (the only place the version is
kept) and add a short entry to `src/releaseNotes.ts`, shown from the Info tab.
`dist/version.json` carries the version and is kept out of the precache: the app fetches
it at launch and when it comes back to the foreground (at most once an hour) and shows a
notice, once per version, when a newer one is published (`src/update.ts`).

`experiments.baseUrl` in `app.json` must match the repository name (`/yana`).
The public and source addresses are in `app.json` (`expo.extra`).
`assets/share-qr.png` encodes the public address: regenerate it with
`node scripts/make-qr.js` if the address changes.
Icons (`assets/favicon.png`, `public/icons/`) come from `node scripts/make-icons.js`.

## Calculation

`src/blending.ts` works in moles per litre of cylinder, so both gas models share one
mass balance. With `n0` kept in the cylinder, `a` of the rich gas (`xr`) and `t` of the
lean gas (`xl`) added:

```
n0 + a + t          = nf
n0*x0 + a*xr + t*xl = nf*xf
```

Bleeding lowers `n0` without changing `x0`; the plan keeps the largest `n0` for which
`a >= 0` and `t >= 0` (smallest bleed). Bleeding stops at atmospheric pressure, so
`n0` never goes below the cylinder vented to the atmosphere (0 bar gauge). The target
may be leaner than air or richer than the rich gas when the gas kept makes up the
difference (e.g. a rich residual mix): only these bounds decide.

Displayed values: a bleed target is rounded down and a minimum bank pressure up;
pressures are shown to 0.1 bar, and an addition under 0.1 bar is shown as such. Pressures above 500 bar are rejected as
typing errors (a sanity bound, not a physical limit). Each calculation only checks the
settings it uses; with the ideal gas the temperature is not used. Partial pressure: `xr` = fill O2, `xl` = air.
Stick: `xr` = stick maximum, `xl` = air, and the stick setting is
`(nf*xf - n0*x0) / (nf - n0)`.

O2 bank: the fill O2 flows from a bank of volume `Vb` into the cylinder of volume `Vc`
by equalization, so at the end of the transfer the bank must still be at or above the
cylinder pressure:

```
P(bank: nb - a*Vc/Vb, xr) >= P(cylinder: n0 + a, mix after O2)
```

The plan keeps the largest `n0` that also meets this condition (exact for the ideal
gas, where the condition is linear in `n0`; for van der Waals it is assumed monotonic
over the feasible range). When even the smallest `n0` fails, it reports the lowest
bank pressure that would work. The bank holds the fill gas of Settings.

Gas models (`src/gas.ts`):

- Ideal gas: amount proportional to absolute pressure.
- Van der Waals, O2/N2 only (argon counted as N2). Constants:
  <https://en.wikipedia.org/wiki/Van_der_Waals_constants_(data_page)>; mixing rules
  (Redlich & Kwong 1949): <https://en.wikipedia.org/wiki/Van_der_Waals_equation>;
  R: <https://en.wikipedia.org/wiki/Gas_constant>. Not checked against measured
  compressibility data.

## Defaults (editable in Settings)

| Setting | Default |
|---|---|
| O2 in air | 20.9 % |
| Fill gas O2 (partial pressure) | 100 % |
| Stick maximum O2 | 40 % |
| Maximum ppO2 for the MOD | 1.4 bar |
| O2 bank (partial pressure) | off, 50 L |
| Gas model | ideal |
| Temperature (van der Waals only) | 20 °C |
| Pressures are gauge readings | yes, absolute = gauge + 1.01325 bar |

## License

MIT, see [LICENSE](LICENSE). No warranty: the calculations may be wrong, always analyse the mix.
