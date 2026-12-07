// Nitrox blending calculations.
//
// Every computation works in moles per litre of cylinder volume, so the same
// mass balance serves both gas models; only the pressure <-> amount
// conversion (see gas.ts) changes with the model.
//
// Mass balance, with n0 the amount kept in the cylinder (after any bleed),
// a the amount of the rich gas added, t the amount of the lean gas added:
//   n0 + a + t           = nf
//   n0*x0 + a*xr + t*xl  = nf*xf
// Hence
//   a = (nf*(xf - xl) - n0*(x0 - xl)) / (xr - xl)
//   t = (nf*(xr - xf) - n0*(xr - x0)) / (xr - xl)
// Both must be >= 0. Bleeding only lowers n0 (the mix x0 is unchanged), so the
// smallest bleed is the largest n0 in [0, n0start] satisfying both bounds.
//
// Partial pressure: rich gas = fill O2, lean gas = top-off gas (air).
// Stick: the compressor delivers one mix s in [air, stick max]; the extreme
// values of s play the roles of the lean and rich gases, and s itself is
// (nf*xf - n0*x0) / (nf - n0).

import { GasModel, densityFromPressure, pressureFromDensity } from './gas';

export interface Settings {
  /** O2 fraction of the top-off air, and of the stick output with no O2 added. */
  airO2: number;
  /** O2 fraction of the fill gas used for partial pressure blending. */
  fillO2: number;
  /** Highest O2 fraction the stick / compressor may deliver. */
  stickMaxO2: number;
  gasModel: GasModel;
  /** Gas temperature, used by the van der Waals model only. */
  temperatureC: number;
  /** When true, pressures typed and shown are gauge pressures. */
  gaugePressures: boolean;
  /** Added to gauge pressures to get absolute pressures (bar). */
  atmosphericPressure: number;
}

export const DEFAULT_SETTINGS: Settings = {
  airO2: 0.209,
  fillO2: 1.0,
  stickMaxO2: 0.4,
  gasModel: 'ideal',
  temperatureC: 20,
  gaugePressures: true,
  atmosphericPressure: 1.01325,
};

export interface CylinderState {
  /** O2 fraction, 0..1. */
  fO2: number;
  /** Pressure in bar, gauge or absolute according to Settings.gaugePressures. */
  pressure: number;
}

export type BlendError =
  | 'invalidInput'
  | 'invalidSettings'
  | 'targetBelowLeanGas'
  | 'targetAboveRichGas'
  | 'impossible';

export interface PartialPressurePlan {
  ok: true;
  /** Pressure to bleed down to, or null when no bleed is needed. */
  bleedTo: number | null;
  /** Pressure to reach while adding fill O2 (equals the starting/bled pressure if none). */
  afterO2: number;
  /** Final pressure after topping off with air. */
  final: number;
  o2Added: number;
  topOffAdded: number;
}

export interface StickPlan {
  ok: true;
  bleedTo: number | null;
  /** O2 fraction the stick must deliver, or null when nothing is to be added. */
  stickO2: number | null;
  final: number;
  added: number;
}

export type Failure = { ok: false; error: BlendError };

const EPS = 1e-9;

function toAbsolute(p: number, s: Settings): number {
  return s.gaugePressures ? p + s.atmosphericPressure : p;
}

function fromAbsolute(p: number, s: Settings): number {
  return s.gaugePressures ? p - s.atmosphericPressure : p;
}

function amount(fO2: number, displayedPressure: number, s: Settings): number {
  return densityFromPressure(toAbsolute(displayedPressure, s), fO2, s.gasModel, s.temperatureC);
}

function pressureOf(n: number, fO2: number, s: Settings): number {
  return fromAbsolute(pressureFromDensity(n, fO2, s.gasModel, s.temperatureC), s);
}

function validState(c: CylinderState, s: Settings): boolean {
  return (
    Number.isFinite(c.fO2) &&
    Number.isFinite(c.pressure) &&
    c.fO2 >= 0 &&
    c.fO2 <= 1 &&
    toAbsolute(c.pressure, s) >= 0
  );
}

function validSettings(s: Settings): boolean {
  const fractions = [s.airO2, s.fillO2, s.stickMaxO2];
  return (
    fractions.every((f) => Number.isFinite(f) && f >= 0 && f <= 1) &&
    s.fillO2 > s.airO2 &&
    s.stickMaxO2 > s.airO2 &&
    Number.isFinite(s.temperatureC) &&
    s.temperatureC > -273.15 &&
    Number.isFinite(s.atmosphericPressure) &&
    s.atmosphericPressure >= 0
  );
}

/**
 * Largest amount n0 in [0, n0start] that can be kept so that the target is
 * reached with non-negative additions of the lean (xl) and rich (xr) gases.
 */
function maxKept(
  n0start: number,
  x0: number,
  nf: number,
  xf: number,
  xl: number,
  xr: number,
): { n0: number } | Failure {
  if (xf < xl - EPS) return { ok: false, error: 'targetBelowLeanGas' };
  if (xf > xr + EPS) return { ok: false, error: 'targetAboveRichGas' };
  let lo = 0;
  let hi = n0start;
  // Each bound has the form c*n0 <= d.
  const bounds: [number, number][] = [
    [x0 - xl, nf * (xf - xl)], // a >= 0
    [xr - x0, nf * (xr - xf)], // t >= 0
  ];
  for (const [c, d] of bounds) {
    if (Math.abs(c) < EPS) {
      if (d < -EPS) return { ok: false, error: 'impossible' };
    } else if (c > 0) {
      hi = Math.min(hi, d / c);
    } else {
      lo = Math.max(lo, d / c);
    }
  }
  if (lo > hi + EPS * Math.max(1, nf)) return { ok: false, error: 'impossible' };
  return { n0: Math.max(lo, Math.min(hi, n0start)) };
}

function bleedPressure(n0start: number, n0: number, x0: number, s: Settings): number | null {
  if (n0 >= n0start * (1 - 1e-9)) return null;
  return pressureOf(n0, x0, s);
}

export function planPartialPressure(
  start: CylinderState,
  target: CylinderState,
  s: Settings,
): PartialPressurePlan | Failure {
  if (!validSettings(s)) return { ok: false, error: 'invalidSettings' };
  if (!validState(start, s) || !validState(target, s)) return { ok: false, error: 'invalidInput' };

  const x0 = start.fO2;
  const xf = target.fO2;
  const xl = s.airO2;
  const xr = s.fillO2;
  const n0start = amount(x0, start.pressure, s);
  const nf = amount(xf, target.pressure, s);

  const kept = maxKept(n0start, x0, nf, xf, xl, xr);
  if (!('n0' in kept)) return kept;
  const n0 = kept.n0;

  const a = Math.max(0, (nf * (xf - xl) - n0 * (x0 - xl)) / (xr - xl));
  const bleedTo = bleedPressure(n0start, n0, x0, s);
  const startP = bleedTo ?? start.pressure;
  const nAfterO2 = n0 + a;
  const afterO2 =
    a > EPS * Math.max(1, nf) ? pressureOf(nAfterO2, (n0 * x0 + a * xr) / nAfterO2, s) : startP;

  return {
    ok: true,
    bleedTo,
    afterO2,
    final: target.pressure,
    o2Added: afterO2 - startP,
    topOffAdded: target.pressure - afterO2,
  };
}

export function planStick(
  start: CylinderState,
  target: CylinderState,
  s: Settings,
): StickPlan | Failure {
  if (!validSettings(s)) return { ok: false, error: 'invalidSettings' };
  if (!validState(start, s) || !validState(target, s)) return { ok: false, error: 'invalidInput' };

  const x0 = start.fO2;
  const xf = target.fO2;
  const n0start = amount(x0, start.pressure, s);
  const nf = amount(xf, target.pressure, s);

  const kept = maxKept(n0start, x0, nf, xf, s.airO2, s.stickMaxO2);
  if (!('n0' in kept)) return kept;
  const n0 = kept.n0;

  const bleedTo = bleedPressure(n0start, n0, x0, s);
  const startP = bleedTo ?? start.pressure;
  const added = nf - n0;
  let stickO2: number | null = null;
  if (added > EPS * Math.max(1, nf)) {
    const raw = (nf * xf - n0 * x0) / added;
    stickO2 = Math.min(s.stickMaxO2, Math.max(s.airO2, raw));
  }

  return {
    ok: true,
    bleedTo,
    stickO2,
    final: target.pressure,
    added: target.pressure - startP,
  };
}
