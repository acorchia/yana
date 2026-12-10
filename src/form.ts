import AsyncStorage from '@react-native-async-storage/async-storage';
import { CylinderState, DEFAULT_SETTINGS, O2Bank, Settings } from './blending';
import { GasModel } from './gas';
import { Language } from './i18n';
import type { ThemeMode } from './theme';

/** Values exactly as typed by the user; numbers are parsed on use. */
export interface MixForm {
  startO2: string;
  startPressure: string;
  targetO2: string;
  targetPressure: string;
  /** Partial pressure with an O2 bank only. */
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
  language: Language;
  theme: ThemeMode;
}

export interface TopOffForm {
  startO2: string;
  startPressure: string;
  topO2: string;
  finalPressure: string;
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

function percent(f: number): string {
  return String(Math.round(f * 1000) / 10);
}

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
  maxPpO2: String(DEFAULT_SETTINGS.maxPpO2),
  o2Bank: false,
  o2BankVolume: '50',
  language: 'fr',
  theme: 'system',
};

export const DEFAULT_TOP_OFF: TopOffForm = {
  startO2: '40',
  startPressure: '50',
  topO2: '20.9',
  finalPressure: '200',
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
  maxPpO2: String(DEFAULT_SETTINGS.maxPpO2),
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
  return language === 'fr' ? s.replace('.', ',') : s;
}

export function toCylinders(form: MixForm): { start: CylinderState; target: CylinderState } {
  return {
    start: { fO2: parseNumber(form.startO2) / 100, pressure: parseNumber(form.startPressure) },
    target: { fO2: parseNumber(form.targetO2) / 100, pressure: parseNumber(form.targetPressure) },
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
    maxPpO2: parseNumber(form.maxPpO2),
  };
}

export function fromPercent(text: string): number {
  return parseNumber(text) / 100;
}

const STORAGE_KEY = 'yana/state/v1';

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return {
      mod: { ...DEFAULT_MOD, ...saved.mod },
      partialPressure: { ...DEFAULT_MIX, ...saved.partialPressure },
      stick: { ...DEFAULT_MIX, ...saved.stick },
      topOff: { ...DEFAULT_TOP_OFF, ...saved.topOff },
      equalize: { ...DEFAULT_EQUALIZE, ...saved.equalize },
      settings: { ...DEFAULT_SETTINGS_FORM, ...saved.settings },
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
