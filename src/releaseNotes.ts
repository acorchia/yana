import { Language } from './i18n';

/** One published version, newest first. Keep each change to one short line. */
export interface ReleaseNote {
  version: string;
  /** Publication date, YYYY-MM-DD. */
  date: string;
  changes: Record<Language, string[]>;
}

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    version: '1.3.0',
    date: '2026-12-11',
    changes: {
      fr: ["Bouton « Signaler un problème » dans Info : un formulaire pré-rempli avec vos valeurs."],
      en: ['"Report a problem" button in Info: a form pre-filled with your values.'],
    },
  },
  {
    version: '1.2.0',
    date: '2026-12-11',
    changes: {
      fr: [
        "Mélanges corrigés quand le gaz déjà dans le bloc aide à atteindre la cible.",
        "MOD exacte (Nx40 à 1,4 : 25 m), Nx de l'étiquette arrondi au pourcent inférieur.",
        "Règles d'arrondi dans Info ; pressions au 0,1 bar.",
        'Erreurs signalées sous les champs des Réglages.',
        "Bouton « Valeurs par défaut » sur chaque écran, avertissement stick au-delà de 40 %.",
        'Bouton de mise à jour plus fiable.',
      ],
      en: [
        'Mixes fixed when the gas already in the cylinder helps reach the target.',
        'Exact MOD (Nx40 at 1.4: 25 m), label Nx rounded down to the whole percent.',
        'Rounding rules in Info; pressures to 0.1 bar.',
        'Errors shown under the Settings fields.',
        '"Restore defaults" on every screen, warning for a stick above 40 %.',
        'More reliable update button.',
      ],
    },
  },
  {
    version: '1.1.0',
    date: '2026-12-10',
    changes: {
      fr: [
        "Nouvel écran MOD : O2 analysé et ppO2 max donnent la MOD et l'étiquette.",
        "Impression de l'étiquette (papier ou PDF).",
        'Avertissement quand une nouvelle version est disponible.',
        'Notes de version dans Info.',
        'Onglets plus compacts, logo dans le titre.',
      ],
      en: [
        'New MOD screen: analysed O2 and max ppO2 give the MOD and the label.',
        'Label printing (paper or PDF).',
        'Notice when a new version is available.',
        'Release notes in Info.',
        'More compact tabs, logo in the title.',
      ],
    },
  },
  {
    version: '1.0.0',
    date: '2026-12-08',
    changes: {
      fr: [
        'Pression partielle, stick, remplissage et équilibrage.',
        'Étiquette EAN avec MOD et date.',
        "Option bouteille d'O2 en pression partielle.",
        'Application web utilisable hors ligne.',
      ],
      en: [
        'Partial pressure, stick, top-off and equalize.',
        'EAN label with MOD and date.',
        'O2 bank option for partial pressure.',
        'Web app that works offline.',
      ],
    },
  },
];
