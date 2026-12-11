// Equation-of-state helpers for O2/N2 mixtures.
//
// Sources:
// - Van der Waals constants (O2: a = 1.382 L^2.bar/mol^2, b = 0.03186 L/mol;
//   N2: a = 1.370, b = 0.0387):
//   https://en.wikipedia.org/wiki/Van_der_Waals_constants_(data_page)
// - Quadratic mixing rules (Redlich & Kwong, 1949), section "Mixing rules":
//   https://en.wikipedia.org/wiki/Van_der_Waals_equation
//     a_x = (sum_i sqrt(a_i) x_i)^2
//     b_x = 1/8 sum_i sum_j (b_i^(1/3) + b_j^(1/3))^3 x_i x_j
// - Gas constant R = 0.0831446261815324 L.bar/(K.mol):
//   https://en.wikipedia.org/wiki/Gas_constant
// - Critical temperature of the van der Waals equation, Tc = 8a / (27Rb), section
//   "Critical point": https://en.wikipedia.org/wiki/Van_der_Waals_equation
//
// The inert part of every gas (including air) is modelled as pure N2: argon
// and trace gases are not represented.

export type GasModel = 'ideal' | 'vanDerWaals';

export const R_L_BAR = 0.0831446261815324;

const O2 = { a: 1.382, b: 0.03186 };
const N2 = { a: 1.37, b: 0.0387 };

function mixtureConstants(fO2: number): { a: number; b: number } {
  const x = [fO2, 1 - fO2];
  const comps = [O2, N2];
  const sqrtA = x[0] * Math.sqrt(comps[0].a) + x[1] * Math.sqrt(comps[1].a);
  let b = 0;
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      b += Math.pow(Math.cbrt(comps[i].b) + Math.cbrt(comps[j].b), 3) * x[i] * x[j];
    }
  }
  return { a: sqrtA * sqrtA, b: b / 8 };
}

function kelvin(temperatureC: number): number {
  return temperatureC + 273.15;
}

/**
 * Lowest temperature (°C, exclusive) for the van der Waals model: the critical
 * temperature of O2 with the constants above (about -118.6 °C), the highest of the
 * two gases and so of their mixtures. Below it the isotherm is not monotonic and
 * densityFromPressure could return the wrong root.
 */
export const VDW_MIN_TEMPERATURE_C = Math.max(
  ...[O2, N2].map((g) => (8 * g.a) / (27 * R_L_BAR * g.b) - 273.15),
);

/** Absolute pressure (bar) of a gas at molar density rho (mol/L). */
export function pressureFromDensity(
  rho: number,
  fO2: number,
  model: GasModel,
  temperatureC: number,
): number {
  const RT = R_L_BAR * kelvin(temperatureC);
  if (model === 'ideal') return rho * RT;
  const { a, b } = mixtureConstants(fO2);
  return (RT * rho) / (1 - b * rho) - a * rho * rho;
}

/** Molar density (mol/L) of a gas at absolute pressure p (bar). */
export function densityFromPressure(
  p: number,
  fO2: number,
  model: GasModel,
  temperatureC: number,
): number {
  if (p <= 0) return 0;
  const RT = R_L_BAR * kelvin(temperatureC);
  if (model === 'ideal') return p / RT;
  // Above the critical temperature the van der Waals isotherm is monotonic,
  // so bisection on [0, 1/b) converges to the single root.
  const { b } = mixtureConstants(fO2);
  let lo = 0;
  let hi = 0.999999 / b;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (pressureFromDensity(mid, fO2, model, temperatureC) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
