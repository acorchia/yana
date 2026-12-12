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
// smallest bleed is the largest n0 in [nAmbient, n0start] satisfying both bounds,
// where nAmbient is the cylinder vented to the atmosphere: bleeding cannot go
// below atmospheric pressure.
//
// Partial pressure: rich gas = fill O2, lean gas = top-off gas (air).
// Stick: the compressor delivers one mix s in [air, stick max]; the extreme
// values of s play the roles of the lean and rich gases, and s itself is
// (nf*xf - n0*x0) / (nf - n0).
//
// O2 bank (optional, partial pressure only): the fill O2 flows from a bank of
// volume Vb into the cylinder of volume Vc by equalization, so the transfer can
// only go on while the bank pressure stays at or above the cylinder pressure.
// With nb the bank amount per litre of bank, the condition at the end of the
// transfer is
//   P(bank: nb - a*Vc/Vb, xr) >= P(cylinder: n0 + a, mix after O2)
// The plan keeps the largest n0 that also meets this condition.

import { GasModel, VDW_MIN_TEMPERATURE_C, densityFromPressure, pressureFromDensity } from './gas';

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

/** Default maximum O2 partial pressure for the MOD (bar). */
export const DEFAULT_MAX_PPO2 = 1.4;

/**
 * Stick output above which the app warns. 40 % is a usual limit for blending with a
 * stick; not checked against a source.
 */
export const STICK_WARNING_O2 = 0.4;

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
  | 'impossible'
  | 'finalBelowStart'
  | 'bankTooLow'
  | 'pressureOutOfRange'
  | 'noGas';

/** O2 bank (e.g. a B50) feeding the fill O2 by equalization. */
export interface O2Bank {
  /** Bank pressure, gauge or absolute according to Settings.gaugePressures. */
  pressure: number;
  /** Bank water volume in litres. */
  volume: number;
  /** Water volume of the cylinder being filled, in litres. */
  cylinderVolume: number;
}

/** Compressor used to estimate the fill time. */
export interface Compressor {
  /** Water volume of the cylinder being filled, in litres. */
  cylinderVolume: number;
  /** Output in m³/h of free air, as rated by the maker. */
  capacity: number;
}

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
  /** Bank pressure after the O2 transfer, or null when no bank was given. */
  bankAfter: number | null;
  /** Gas the compressor delivers (the air top-off), in mol per litre of cylinder. */
  compressorAmount: number;
}

export interface StickPlan {
  ok: true;
  bleedTo: number | null;
  /** O2 fraction the stick must deliver, or null when nothing is to be added. */
  stickO2: number | null;
  final: number;
  added: number;
  /** Gas the compressor delivers, in mol per litre of cylinder. */
  compressorAmount: number;
}

export type Failure = {
  ok: false;
  error: BlendError;
  /** With 'bankTooLow': lowest bank pressure that would allow the mix. */
  bankNeeded?: number;
};

const EPS = 1e-9;

/**
 * Highest pressure accepted (bar, as typed). Not a physical limit: a sanity bound so
 * that typing errors (2000 for 200) are caught; diving cylinders are well below it.
 */
export const MAX_PRESSURE = 500;

function toAbsolute(p: number, s: Settings): number {
  return s.gaugePressures ? p + s.atmosphericPressure : p;
}

function fromAbsolute(p: number, s: Settings): number {
  return s.gaugePressures ? p - s.atmosphericPressure : p;
}

/**
 * Temperature for the gas model. Ideal-gas results do not depend on it (amounts are
 * all proportional to 1/T), so a fixed value is used and the setting may be empty.
 */
function temperature(s: Settings): number {
  return s.gasModel === 'ideal' ? 20 : s.temperatureC;
}

function amount(fO2: number, displayedPressure: number, s: Settings): number {
  return densityFromPressure(toAbsolute(displayedPressure, s), fO2, s.gasModel, temperature(s));
}

function pressureOf(n: number, fO2: number, s: Settings): number {
  return fromAbsolute(pressureFromDensity(n, fO2, s.gasModel, temperature(s)), s);
}

function validFraction(f: number): boolean {
  return Number.isFinite(f) && f >= 0 && f <= 1;
}

/** Why a setting is invalid; the Settings screen shows it under the field. */
export type SettingsIssue =
  | 'notANumber'
  | 'notPercent'
  | 'notAboveAir'
  | 'negative'
  | 'notPositive'
  | 'tooCold';

export type SettingsField =
  | 'airO2'
  | 'fillO2'
  | 'stickMaxO2'
  | 'temperatureC'
  | 'atmosphericPressure';

/** Issue with a value that must be above 0 (volumes, ppO2), or null. */
export function positiveIssue(v: number): SettingsIssue | null {
  if (!Number.isFinite(v)) return 'notANumber';
  return v > 0 ? null : 'notPositive';
}

/**
 * Issues with the settings, by field. The temperature is only checked for the van
 * der Waals model, the only one that uses it. Each calculation looks at the fields
 * it uses, the Settings screen at all of them.
 */
export function settingsIssues(s: Settings): Partial<Record<SettingsField, SettingsIssue>> {
  const issues: Partial<Record<SettingsField, SettingsIssue>> = {};
  const fraction = (f: number): SettingsIssue | null =>
    !Number.isFinite(f) ? 'notANumber' : validFraction(f) ? null : 'notPercent';
  const set = (field: SettingsField, issue: SettingsIssue | null) => {
    if (issue) issues[field] = issue;
  };
  set('airO2', fraction(s.airO2));
  for (const field of ['fillO2', 'stickMaxO2'] as const) {
    const own = fraction(s[field]);
    set(field, own ?? (Number.isFinite(s.airO2) && s[field] <= s.airO2 ? 'notAboveAir' : null));
  }
  set(
    'atmosphericPressure',
    !Number.isFinite(s.atmosphericPressure)
      ? 'notANumber'
      : s.atmosphericPressure < 0
        ? 'negative'
        : null,
  );
  if (s.gasModel === 'vanDerWaals')
    set(
      'temperatureC',
      !Number.isFinite(s.temperatureC)
        ? 'notANumber'
        : s.temperatureC <= VDW_MIN_TEMPERATURE_C
          ? 'tooCold'
          : null,
    );
  return issues;
}

/** True when none of the fields a calculation uses has an issue. */
function settingsOk(s: Settings, fields: SettingsField[]): boolean {
  const issues = settingsIssues(s);
  return fields.every((f) => !issues[f]);
}

/** Fields every calculation uses: the gauge offset and the gas model's temperature. */
const COMMON_FIELDS: SettingsField[] = ['atmosphericPressure', 'temperatureC'];

/** Checks a cylinder; null when it is valid. */
function stateError(c: CylinderState, s: Settings): BlendError | null {
  if (!validFraction(c.fO2) || !Number.isFinite(c.pressure)) return 'invalidInput';
  if (toAbsolute(c.pressure, s) < 0 || c.pressure > MAX_PRESSURE) return 'pressureOutOfRange';
  return null;
}

function firstError(...errors: (BlendError | null)[]): Failure | null {
  const error = errors.find((e) => e !== null);
  return error ? { ok: false, error } : null;
}

/** Checks the O2 bank; null when it is valid. Its volume is a setting. */
function bankError(bank: O2Bank, s: Settings): BlendError | null {
  if (positiveIssue(bank.volume)) return 'invalidSettings';
  if (positiveIssue(bank.cylinderVolume) || !Number.isFinite(bank.pressure)) return 'invalidInput';
  if (toAbsolute(bank.pressure, s) < 0 || bank.pressure > MAX_PRESSURE) return 'pressureOutOfRange';
  return null;
}

/** Amount left in a cylinder of mix fO2 vented to the atmosphere. */
function ambientAmount(fO2: number, s: Settings): number {
  return densityFromPressure(s.atmosphericPressure, fO2, s.gasModel, temperature(s));
}

/**
 * Largest amount n0 that can be kept so that the target is reached with
 * non-negative additions of the lean (xl) and rich (xr) gases, and the smallest
 * such amount (lo). n0 cannot exceed n0start, nor go below the cylinder vented
 * to the atmosphere (or n0start if it is already lower).
 *
 * The target may lie outside [xl, xr] when the gas kept in the cylinder makes up
 * the difference (e.g. a rich residual mix), so only the bounds decide.
 */
function maxKept(
  n0start: number,
  x0: number,
  nf: number,
  xf: number,
  xl: number,
  xr: number,
  s: Settings,
): { n0: number; lo: number } | Failure {
  const infeasible = (): Failure => {
    if (xf > Math.max(xr, x0) + EPS) return { ok: false, error: 'targetAboveRichGas' };
    if (xf < Math.min(xl, x0) - EPS) return { ok: false, error: 'targetBelowLeanGas' };
    return { ok: false, error: 'impossible' };
  };
  let lo = Math.min(ambientAmount(x0, s), n0start);
  let hi = n0start;
  // Each bound has the form c*n0 <= d.
  const bounds: [number, number][] = [
    [x0 - xl, nf * (xf - xl)], // a >= 0
    [xr - x0, nf * (xr - xf)], // t >= 0
  ];
  for (const [c, d] of bounds) {
    if (Math.abs(c) < EPS) {
      if (d < -EPS) return infeasible();
    } else if (c > 0) {
      hi = Math.min(hi, d / c);
    } else {
      lo = Math.max(lo, d / c);
    }
  }
  if (lo > hi + EPS * Math.max(1, nf)) return infeasible();
  const n0 = Math.max(lo, Math.min(hi, n0start));
  return { n0, lo: Math.min(lo, n0) };
}

function bleedPressure(n0start: number, n0: number, x0: number, s: Settings): number | null {
  if (n0 >= n0start * (1 - 1e-9)) return null;
  return pressureOf(n0, x0, s);
}

export function planPartialPressure(
  start: CylinderState,
  target: CylinderState,
  s: Settings,
  bank?: O2Bank,
): PartialPressurePlan | Failure {
  if (!settingsOk(s, [...COMMON_FIELDS, 'airO2', 'fillO2']))
    return { ok: false, error: 'invalidSettings' };
  const inputError = firstError(
    stateError(start, s),
    stateError(target, s),
    bank ? bankError(bank, s) : null,
  );
  if (inputError) return inputError;

  const x0 = start.fO2;
  const xf = target.fO2;
  const xl = s.airO2;
  const xr = s.fillO2;
  const n0start = amount(x0, start.pressure, s);
  const nf = amount(xf, target.pressure, s);
  const tiny = EPS * Math.max(1, nf);
  /** Fill O2 to add when n0 is kept. */
  const o2For = (n0: number) => Math.max(0, (nf * (xf - xl) - n0 * (x0 - xl)) / (xr - xl));

  const kept = maxKept(n0start, x0, nf, xf, xl, xr, s);
  if (!('n0' in kept)) return kept;
  let n0 = kept.n0;

  let bankAfter: number | null = null;
  if (bank) {
    const nb = amount(xr, bank.pressure, s);
    const ratio = bank.cylinderVolume / bank.volume;
    const cylinderAfterO2 = (k: number, a: number) => pressureOf(k + a, (k * x0 + a * xr) / (k + a), s);
    // Bank pressure minus cylinder pressure at the end of the transfer.
    const margin = (k: number) => {
      const a = o2For(k);
      if (a <= tiny) return Infinity;
      return pressureOf(nb - a * ratio, xr, s) - cylinderAfterO2(k, a);
    };
    // Bank pressure that would leave exactly the cylinder pressure at the end.
    const needed = (k: number) => {
      const a = o2For(k);
      return pressureOf(amount(xr, cylinderAfterO2(k, a), s) + a * ratio, xr, s);
    };
    if (margin(n0) < 0) {
      // For an ideal gas the margin is linear in n0, so checking both ends of
      // [lo, n0] is exact; for van der Waals it is assumed monotonic there.
      if (margin(kept.lo) < 0)
        return {
          ok: false,
          error: 'bankTooLow',
          bankNeeded: Math.min(needed(kept.lo), needed(n0)),
        };
      let ok = kept.lo;
      let bad = n0;
      for (let i = 0; i < 200; i++) {
        const mid = (ok + bad) / 2;
        if (margin(mid) >= 0) ok = mid;
        else bad = mid;
      }
      n0 = ok;
    }
    bankAfter = pressureOf(nb - o2For(n0) * ratio, xr, s);
  }

  const a = o2For(n0);
  const bleedTo = bleedPressure(n0start, n0, x0, s);
  const startP = bleedTo ?? start.pressure;
  const nAfterO2 = n0 + a;
  const afterO2 = a > tiny ? pressureOf(nAfterO2, (n0 * x0 + a * xr) / nAfterO2, s) : startP;

  return {
    ok: true,
    bleedTo,
    afterO2,
    final: target.pressure,
    o2Added: afterO2 - startP,
    topOffAdded: target.pressure - afterO2,
    bankAfter,
    compressorAmount: Math.max(0, nf - n0 - a),
  };
}

export function planStick(
  start: CylinderState,
  target: CylinderState,
  s: Settings,
): StickPlan | Failure {
  if (!settingsOk(s, [...COMMON_FIELDS, 'airO2', 'stickMaxO2']))
    return { ok: false, error: 'invalidSettings' };
  const inputError = firstError(stateError(start, s), stateError(target, s));
  if (inputError) return inputError;

  const x0 = start.fO2;
  const xf = target.fO2;
  const n0start = amount(x0, start.pressure, s);
  const nf = amount(xf, target.pressure, s);

  const kept = maxKept(n0start, x0, nf, xf, s.airO2, s.stickMaxO2, s);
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
    compressorAmount: Math.max(0, added),
  };
}

export interface TopOffResult {
  ok: true;
  /** O2 fraction in the cylinder after topping off. */
  fO2: number;
  pressure: number;
  added: number;
  /** Gas the compressor delivers, in mol per litre of cylinder. */
  compressorAmount: number;
}

/**
 * Tops off a cylinder holding `start` with a gas of O2 fraction `topO2` up to
 * `finalPressure`, and returns the resulting mix.
 */
export function planTopOff(
  start: CylinderState,
  topO2: number,
  finalPressure: number,
  s: Settings,
): TopOffResult | Failure {
  if (!settingsOk(s, COMMON_FIELDS)) return { ok: false, error: 'invalidSettings' };
  const final = { fO2: topO2, pressure: finalPressure };
  const inputError = firstError(stateError(start, s), stateError(final, s));
  if (inputError) return inputError;
  if (finalPressure < start.pressure - EPS) return { ok: false, error: 'finalBelowStart' };
  if (toAbsolute(finalPressure, s) <= EPS) return { ok: false, error: 'noGas' };

  const n0 = amount(start.fO2, start.pressure, s);
  // The final amount depends on the final mix only through the gas model, so a
  // fixed-point iteration converges at once for an ideal gas and in a few steps
  // for van der Waals.
  let xf = start.fO2;
  let nf = n0;
  for (let i = 0; i < 50; i++) {
    nf = amount(xf, finalPressure, s);
    const next = nf > EPS ? (n0 * start.fO2 + (nf - n0) * topO2) / nf : topO2;
    if (Math.abs(next - xf) < 1e-12) {
      xf = next;
      break;
    }
    xf = next;
  }
  return {
    ok: true,
    fO2: xf,
    pressure: finalPressure,
    added: finalPressure - start.pressure,
    compressorAmount: Math.max(0, nf - n0),
  };
}

/**
 * Estimated compressor time in minutes to deliver `amountPerLitre` (mol per litre of
 * cylinder), or null when the inputs do not allow it. The gas is counted as free air
 * (at the atmospheric pressure setting) and divided by the rated output:
 *   time = cylinder volume * amount / free-air density / output
 * which for an ideal gas is the usual volume * pressure rise / atmospheric pressure /
 * output (https://calculator.academy/air-compressor-fill-time-calculator/). The output
 * is taken as constant; a real fill usually takes longer.
 */
export function fillMinutes(amountPerLitre: number, c: Compressor, s: Settings): number | null {
  if (positiveIssue(c.cylinderVolume) || positiveIssue(c.capacity)) return null;
  if (!(amountPerLitre > 0) || !settingsOk(s, [...COMMON_FIELDS, 'airO2'])) return null;
  const freeAirDensity = ambientAmount(s.airO2, s);
  if (!(freeAirDensity > 0)) return null;
  const freeAirLitres = (amountPerLitre * c.cylinderVolume) / freeAirDensity;
  return freeAirLitres / ((c.capacity * 1000) / 60);
}

export interface CylinderWithVolume extends CylinderState {
  /** Water volume in litres. */
  volume: number;
}

export interface EqualizeResult {
  ok: true;
  /** Common pressure after equalizing. */
  pressure: number;
  /** Which cylinder gives gas, or null when the pressures are already equal. */
  donor: 'a' | 'b' | null;
  /** O2 fractions after equalizing. */
  aO2: number;
  bO2: number;
}

/**
 * Connects two cylinders until their pressures are equal. Gas only flows from
 * the higher-pressure cylinder, so its mix is unchanged; the other cylinder
 * receives that gas and its mix changes.
 */
export function planEqualize(
  a: CylinderWithVolume,
  b: CylinderWithVolume,
  s: Settings,
): EqualizeResult | Failure {
  if (!settingsOk(s, COMMON_FIELDS)) return { ok: false, error: 'invalidSettings' };
  const inputError = firstError(stateError(a, s), stateError(b, s));
  if (inputError) return inputError;
  const volumesOk = [a.volume, b.volume].every((v) => Number.isFinite(v) && v > 0);
  if (!volumesOk) return { ok: false, error: 'invalidInput' };
  if (Math.max(toAbsolute(a.pressure, s), toAbsolute(b.pressure, s)) <= EPS)
    return { ok: false, error: 'noGas' };

  if (Math.abs(a.pressure - b.pressure) < EPS)
    return { ok: true, pressure: a.pressure, donor: null, aO2: a.fO2, bO2: b.fO2 };

  const [hi, lo, donor] = a.pressure > b.pressure ? [a, b, 'a' as const] : [b, a, 'b' as const];
  const nHi = amount(hi.fO2, hi.pressure, s) * hi.volume;
  const nLo = amount(lo.fO2, lo.pressure, s) * lo.volume;

  // For a common pressure p, the donor keeps amount(hi.fO2, p) and the rest
  // goes to the receiver. The root of (receiver pressure - p) lies between
  // the two starting pressures.
  const receiver = (p: number) => {
    const moved = nHi - amount(hi.fO2, p, s) * hi.volume;
    const n = nLo + moved;
    const x = (nLo * lo.fO2 + moved * hi.fO2) / n;
    return { x, p: pressureOf(n / lo.volume, x, s) };
  };
  let pLo = lo.pressure;
  let pHi = hi.pressure;
  for (let i = 0; i < 200; i++) {
    const mid = (pLo + pHi) / 2;
    if (receiver(mid).p > mid) pLo = mid;
    else pHi = mid;
  }
  const pressure = (pLo + pHi) / 2;
  const loO2 = receiver(pressure).x;
  return donor === 'a'
    ? { ok: true, pressure, donor, aO2: a.fO2, bO2: loO2 }
    : { ok: true, pressure, donor, aO2: loO2, bO2: b.fO2 };
}

/**
 * Maximum operating depth in metres of sea water:
 *   MOD = 10 msw/bar * (ppO2max / FO2 - 1)
 * Source: https://en.wikipedia.org/wiki/Maximum_operating_depth (section "Formula").
 */
export function modMetres(fO2: number, maxPpO2: number): number {
  return 10 * (maxPpO2 / fO2 - 1);
}

/**
 * MOD rounded down to the whole metre, or null when there is none (no O2, or the
 * mix already exceeds maxPpO2 at the surface). The small tolerance keeps exact
 * results whole despite floating point: 10 * (1.4 / 0.4 - 1) is 24.999999999999996.
 */
export function modWholeMetres(fO2: number, maxPpO2: number): number | null {
  if (!(fO2 > 0) || !(maxPpO2 > 0)) return null;
  const mod = Math.floor(modMetres(fO2, maxPpO2) + 1e-9);
  return Number.isFinite(mod) && mod > 0 ? mod : null;
}
