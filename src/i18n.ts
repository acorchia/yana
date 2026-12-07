import { BlendError } from './blending';

export type Language = 'fr' | 'en';

const en = {
  appTitle: 'Yana',
  tabPartialPressure: 'Partial pressure',
  tabStick: 'Stick',
  tabSettings: 'Settings',
  start: 'Cylinder now',
  target: 'Wanted',
  o2: 'O2',
  pressure: 'Pressure',
  result: 'What to do',
  nothingToDo: 'Nothing to do: the cylinder already holds the wanted mix.',
  stepBleed: (p: string) => `Bleed the cylinder down to ${p} bar`,
  stepAddO2: (p: string, d: string) => `Add O2 up to ${p} bar (+${d} bar)`,
  stepTopOff: (p: string, d: string) => `Top off with air up to ${p} bar (+${d} bar)`,
  stepStick: (f: string, p: string, d: string) =>
    `Set the stick to ${f} % O2 and fill up to ${p} bar (+${d} bar)`,
  analyse: 'Always check the final mix with an analyser.',
  errors: {
    invalidInput: 'Enter valid O2 percentages and pressures.',
    invalidSettings: 'The settings are invalid (see the Settings tab).',
    targetBelowLeanGas: 'The wanted O2 is below the O2 of air: cannot be made with these gases.',
    targetAboveRichGas: 'The wanted O2 is above what the available gas can deliver.',
    impossible: 'This mix cannot be made from this cylinder, even after bleeding it empty.',
  } as Record<BlendError, string>,
  settingAirO2: 'O2 in air',
  settingFillO2: 'O2 of the fill gas (partial pressure)',
  settingStickMax: 'Maximum O2 from the stick',
  settingModel: 'Gas model',
  modelIdeal: 'Ideal gas',
  modelVdW: 'Real gas (van der Waals)',
  settingTemperature: 'Gas temperature (real gas only)',
  settingGauge: 'Pressures are gauge readings',
  settingAtm: 'Atmospheric pressure',
  settingLanguage: 'Language',
  yes: 'Yes',
  no: 'No',
  resetDefaults: 'Restore defaults',
  modelNote:
    'The real-gas model uses van der Waals constants for O2 and N2 (argon counted as N2). It is an approximation.',
};

export type Strings = typeof en;

const fr: Strings = {
  appTitle: 'Yana',
  tabPartialPressure: 'Pression partielle',
  tabStick: 'Stick',
  tabSettings: 'Réglages',
  start: 'Bouteille au départ',
  target: 'Souhaité',
  o2: 'O2',
  pressure: 'Pression',
  result: 'À faire',
  nothingToDo: 'Rien à faire : la bouteille contient déjà le mélange souhaité.',
  stepBleed: (p) => `Purger la bouteille jusqu'à ${p} bar`,
  stepAddO2: (p, d) => `Ajouter de l'O2 jusqu'à ${p} bar (+${d} bar)`,
  stepTopOff: (p, d) => `Compléter à l'air jusqu'à ${p} bar (+${d} bar)`,
  stepStick: (f, p, d) => `Régler le stick à ${f} % d'O2 et gonfler jusqu'à ${p} bar (+${d} bar)`,
  analyse: 'Toujours vérifier le mélange final à l’analyseur.',
  errors: {
    invalidInput: 'Saisir des pourcentages d’O2 et des pressions valides.',
    invalidSettings: 'Les réglages sont invalides (voir l’onglet Réglages).',
    targetBelowLeanGas: "L'O2 souhaité est inférieur à celui de l'air : impossible avec ces gaz.",
    targetAboveRichGas: "L'O2 souhaité dépasse ce que le gaz disponible peut fournir.",
    impossible: 'Ce mélange est impossible à partir de cette bouteille, même vidée.',
  },
  settingAirO2: "O2 de l'air",
  settingFillO2: 'O2 du gaz de gonflage (pression partielle)',
  settingStickMax: 'O2 maximal du stick',
  settingModel: 'Modèle de gaz',
  modelIdeal: 'Gaz parfait',
  modelVdW: 'Gaz réel (van der Waals)',
  settingTemperature: 'Température du gaz (gaz réel seulement)',
  settingGauge: 'Pressions lues au manomètre (relatives)',
  settingAtm: 'Pression atmosphérique',
  settingLanguage: 'Langue',
  yes: 'Oui',
  no: 'Non',
  resetDefaults: 'Valeurs par défaut',
  modelNote:
    "Le modèle gaz réel utilise les constantes de van der Waals de l'O2 et du N2 (argon compté comme N2). C'est une approximation.",
};

export const STRINGS: Record<Language, Strings> = { en, fr };
