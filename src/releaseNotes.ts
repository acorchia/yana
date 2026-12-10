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
    version: '1.1.0',
    date: '2026-12-10',
    changes: {
      fr: [
        'Nouvel écran MOD : O2 analysé et ppO2 max donnent la MOD et l’étiquette.',
        'Impression de l’étiquette (papier ou PDF).',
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
        'Option bouteille d’O2 en pression partielle.',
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
