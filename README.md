# Yana

Yet Another Nitrox Application.

Expo / React Native app (Android and iOS) for nitrox blending.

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
rounded down to the metre, with ppO2max from Settings.

## Running

Expo SDK 58 requires Node.js >= 22.13.

```
npm install
npx expo start        # scan the QR code with Expo Go (Android / iOS)
npx expo start --web  # browser preview
```

Store builds: `npx eas-cli@latest build -p android|ios` (EAS, no Mac needed).

## Web app (PWA)

Published at <https://acorchia.github.io/yana/> (GitHub Pages, `gh-pages` branch).
Once added to the home screen it works offline: Workbox generates `sw.js`, which precaches
the whole export.

```
npm run build:web   # expo export -p web + workbox generateSW → dist/
npm run deploy:web  # build:web + push dist/ to the gh-pages branch
```

`experiments.baseUrl` in `app.json` must match the repository name (`/yana`).
`assets/share-qr.png` encodes the public address: regenerate it with
`node scripts/make-qr.js` if the address changes.
`ios.bundleIdentifier` and `android.package` in `app.json` are placeholders.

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
`n0` never goes below the cylinder vented to the atmosphere (0 bar gauge). Partial pressure: `xr` = fill O2, `xl` = air.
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
