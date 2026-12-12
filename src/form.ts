import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CylinderState,
  Compressor,
  CylinderWithVolume,
  DEFAULT_MAX_PPO2,
  DEFAULT_SETTINGS,
  O2Bank,
  Settings,
} from './blending';
import { GasModel } from './gas';
import { LANGUAGES, Language } from './i18n';
import type { ThemeMode } from './theme';

/** Values exactly as typed by the user; numbers are parsed on use. */
export interface MixForm {
  startO2: string;
  startPressure: string;
  targetO2: string;
  targetPressure: string;
  /** With an O2 bank (partial pressure) or the compressor fill time. */
  cylinderVolume: string;
  bankPressure: string;
}

export interface SettingsForm {
  airO2: string;
  fillO2: string;
  stickMaxO2: string;
  gasModel: GasModel;
  temperatureC: string;
  gaugePressures: boolean;
  atmosphericPressure: string;
  maxPpO2: string;
  /** Partial pressure: take the fill O2 from a bank by equalization. */
  o2Bank: boolean;
  o2BankVolume: string;
  /** Estimate the compressor fill time on the partial pressure, stick and top-off screens. */
  compressor: boolean;
  /** Compressor output in m³/h of free air. */
  compressorCapacity: string;
  language: Language;
  theme: ThemeMode;
}

export interface TopOffForm {
  startO2: string;
  startPressure: string;
  topO2: string;
  finalPressure: string;
  /** With the compressor fill time only. */
  cylinderVolume: string;
}

export interface EqualizeForm {
  aO2: string;
  aPressure: string;
  aVolume: string;
  bO2: string;
  bPressure: string;
  bVolume: string;
}

/** Analysed gas for the MOD screen. */
export interface ModForm {
  o2: string;
  maxPpO2: string;
}

export interface AppState {
  mod: ModForm;
  partialPressure: MixForm;
  stick: MixForm;
  topOff: TopOffForm;
  equalize: EqualizeForm;
  settings: SettingsForm;
}

/** Default form value for an O2 fraction: as typed, with a dot ("20.9"). */
const percent = (f: number) => formatPercent(f, 'en');

export const DEFAULT_MIX: MixForm = {
  startO2: '20.9',
  startPressure: '0',
  targetO2: '32',
  targetPressure: '200',
  cylinderVolume: '12',
  bankPressure: '200',
};

export const DEFAULT_SETTINGS_FORM: SettingsForm = {
  airO2: percent(DEFAULT_SETTINGS.airO2),
  fillO2: percent(DEFAULT_SETTINGS.fillO2),
  stickMaxO2: percent(DEFAULT_SETTINGS.stickMaxO2),
  gasModel: DEFAULT_SETTINGS.gasModel,
  temperatureC: String(DEFAULT_SETTINGS.temperatureC),
  gaugePressures: DEFAULT_SETTINGS.gaugePressures,
  atmosphericPressure: String(DEFAULT_SETTINGS.atmosphericPressure),
  maxPpO2: String(DEFAULT_MAX_PPO2),
  o2Bank: false,
  o2BankVolume: '50',
  compressor: false,
  compressorCapacity: '6',
  language: 'fr',
  theme: 'system',
};

export const DEFAULT_TOP_OFF: TopOffForm = {
  startO2: '40',
  startPressure: '50',
  topO2: '20.9',
  finalPressure: '200',
  cylinderVolume: '12',
};

export const DEFAULT_EQUALIZE: EqualizeForm = {
  aO2: '32',
  aPressure: '200',
  aVolume: '12',
  bO2: '20.9',
  bPressure: '50',
  bVolume: '12',
};

export const DEFAULT_MOD: ModForm = {
  o2: '32',
  maxPpO2: String(DEFAULT_MAX_PPO2),
};

export const DEFAULT_STATE: AppState = {
  mod: DEFAULT_MOD,
  partialPressure: DEFAULT_MIX,
  stick: DEFAULT_MIX,
  topOff: DEFAULT_TOP_OFF,
  equalize: DEFAULT_EQUALIZE,
  settings: DEFAULT_SETTINGS_FORM,
};

/** Accepts both "32.5" and "32,5". Returns NaN for anything else. */
export function parseNumber(text: string): number {
  const t = text.trim().replace(',', '.');
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(t)) return NaN;
  return Number(t);
}

export function formatNumber(n: number, digits: number, language: Language): string {
  const s = n.toFixed(digits);
  return LANGUAGES[language].european ? s.replace('.', ',') : s;
}

/** Like formatNumber, rounding down: for a value that must not be exceeded. */
export function formatDown(n: number, digits: number, language: Language): string {
  const k = 10 ** digits;
  return formatNumber(Math.floor(n * k + 1e-9) / k, digits, language);
}

/** Like formatNumber, rounding up: for a value that must at least be reached. */
export function formatUp(n: number, digits: number, language: Language): string {
  const k = 10 ** digits;
  return formatNumber(Math.ceil(n * k - 1e-9) / k, digits, language);
}

/** Rounded to maxDigits decimals, trailing zeros dropped: 32 / 32,5 / 1,35. */
export function formatCompact(n: number, maxDigits: number, language: Language): string {
  const s = n.toFixed(maxDigits).replace(/\.?0+$/, '');
  return LANGUAGES[language].european ? s.replace('.', ',') : s;
}

/** A duration in whole minutes, rounded up: 24 min / 1 h 05 min. */
export function formatDuration(minutes: number): string {
  const total = Math.max(1, Math.ceil(minutes - 1e-9));
  if (total < 60) return `${total} min`;
  return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')} min`;
}

/** O2 fraction as a percentage at 0.1 % resolution: 32 / 32,5. */
export function formatPercent(fO2: number, language: Language): string {
  return formatCompact(fO2 * 100, 1, language);
}

function cylinder(o2: string, pressure: string): CylinderState {
  return { fO2: fromPercent(o2), pressure: parseNumber(pressure) };
}

export function toCylinders(form: MixForm): { start: CylinderState; target: CylinderState } {
  return {
    start: cylinder(form.startO2, form.startPressure),
    target: cylinder(form.targetO2, form.targetPressure),
  };
}

export function toTopOff(form: TopOffForm): {
  start: CylinderState;
  topO2: number;
  finalPressure: number;
} {
  return {
    start: cylinder(form.startO2, form.startPressure),
    topO2: fromPercent(form.topO2),
    finalPressure: parseNumber(form.finalPressure),
  };
}

export function toEqualize(form: EqualizeForm): { a: CylinderWithVolume; b: CylinderWithVolume } {
  return {
    a: { ...cylinder(form.aO2, form.aPressure), volume: parseNumber(form.aVolume) },
    b: { ...cylinder(form.bO2, form.bPressure), volume: parseNumber(form.bVolume) },
  };
}

/**
 * Cylinder volume (L) and compressor output (m³/h) for the fill time, or undefined
 * when the setting is off.
 */
export function toCompressor(
  cylinderVolume: string,
  settings: SettingsForm,
): Compressor | undefined {
  if (!settings.compressor) return undefined;
  return {
    cylinderVolume: parseNumber(cylinderVolume),
    capacity: parseNumber(settings.compressorCapacity),
  };
}

/** The O2 bank to use for partial pressure, or undefined when the setting is off. */
export function toO2Bank(form: MixForm, settings: SettingsForm): O2Bank | undefined {
  if (!settings.o2Bank) return undefined;
  return {
    pressure: parseNumber(form.bankPressure),
    volume: parseNumber(settings.o2BankVolume),
    cylinderVolume: parseNumber(form.cylinderVolume),
  };
}

export function toSettings(form: SettingsForm): Settings {
  return {
    airO2: parseNumber(form.airO2) / 100,
    fillO2: parseNumber(form.fillO2) / 100,
    stickMaxO2: parseNumber(form.stickMaxO2) / 100,
    gasModel: form.gasModel,
    temperatureC: parseNumber(form.temperatureC),
    gaugePressures: form.gaugePressures,
    atmosphericPressure: parseNumber(form.atmosphericPressure),
  };
}

export function fromPercent(text: string): number {
  return parseNumber(text) / 100;
}

const STORAGE_KEY = 'yana/state/v1';

/**
 * The defaults, with each saved value of the same type put in their place; anything
 * else (missing, other type, unknown choice) keeps the default.
 */
function merge<T extends object>(
  defaults: T,
  saved: unknown,
  choices: { [K in keyof T]?: readonly T[K][] } = {},
): T {
  const result = { ...defaults };
  if (typeof saved !== 'object' || saved === null) return result;
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = (saved as Partial<T>)[key];
    const allowed = choices[key];
    if (typeof value === typeof defaults[key] && (!allowed || allowed.includes(value as T[keyof T])))
      result[key] = value as T[keyof T];
  }
  return result;
}

const SETTINGS_CHOICES = {
  gasModel: ['ideal', 'vanDerWaals'],
  language: Object.keys(LANGUAGES) as Language[],
  theme: ['system', 'light', 'dark'],
} as const;

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const saved = (JSON.parse(raw) ?? {}) as Record<keyof AppState, unknown>;
    return {
      mod: merge(DEFAULT_MOD, saved.mod),
      partialPressure: merge(DEFAULT_MIX, saved.partialPressure),
      stick: merge(DEFAULT_MIX, saved.stick),
      topOff: merge(DEFAULT_TOP_OFF, saved.topOff),
      equalize: merge(DEFAULT_EQUALIZE, saved.equalize),
      settings: merge(DEFAULT_SETTINGS_FORM, saved.settings, SETTINGS_CHOICES),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Persistence is a convenience; the calculator works without it.
  }
}
