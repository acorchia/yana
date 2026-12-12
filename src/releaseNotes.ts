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
    version: '1.6.0',
    date: '2026-12-13',
    changes: {
      fr: ['Logos du Royal Wolu Plongée Club, de la Lifras et de la CMAS en bas d\'Info, avec un lien vers leur site.'],
      en: ['Royal Wolu Plongée Club, Lifras and CMAS logos at the bottom of Info, each linking to its site.'],
      nl: ['Logo\'s van de Royal Wolu Plongée Club, Lifras en CMAS onderaan Info, met een link naar hun site.'],
    },
  },
  {
    version: '1.5.1',
    date: '2026-12-12',
    changes: {
      fr: ['Avertissement raccourci ; termes néerlandais corrigés (aftoppen, regel de stick).'],
      en: ['Shorter disclaimer; Dutch terms corrected (aftoppen, regel de stick).'],
      nl: ['Kortere waarschuwing; Nederlandse termen verbeterd (aftoppen, regel de stick).'],
    },
  },
  {
    version: '1.5.0',
    date: '2026-12-12',
    changes: {
      fr: ['Temps de gonflage estimé selon le débit du compresseur (option dans les Réglages).'],
      en: ['Estimated fill time from the compressor output (option in the Settings).'],
      nl: ['Geschatte vultijd volgens het debiet van de compressor (optie in de Instellingen).'],
    },
  },
  {
    version: '1.4.1',
    date: '2026-12-11',
    changes: {
      fr: ['Le choix de langue « Vlaams » devient « Nederlands ».'],
      en: ['The "Vlaams" language choice is now "Nederlands".'],
      nl: ['De taalkeuze "Vlaams" heet nu "Nederlands".'],
    },
  },
  {
    version: '1.4.0',
    date: '2026-12-11',
    changes: {
      fr: ['Yana en flamand : Réglages, Langue, Vlaams.'],
      en: ['Yana in Flemish: Settings, Language, Vlaams.'],
      nl: ['Yana in het Vlaams: Instellingen, Taal, Vlaams.'],
    },
  },
  {
    version: '1.3.0',
    date: '2026-12-11',
    changes: {
      fr: ["Bouton « Signaler un problème » dans Info : un formulaire pré-rempli avec vos valeurs."],
      en: ['"Report a problem" button in Info: a form pre-filled with your values.'],
      nl: ['Knop "Een probleem melden" in Info: een formulier, al ingevuld met uw waarden.'],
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
      nl: [
        'Mengsels gecorrigeerd wanneer het gas dat al in de fles zit helpt om het doel te bereiken.',
        'Exacte MOD (Nx40 bij 1,4: 25 m), Nx op het etiket afgerond naar beneden op het hele procent.',
        'Afrondingsregels in Info; drukken op 0,1 bar.',
        'Fouten getoond onder de velden van de Instellingen.',
        'Knop "Standaardwaarden" op elk scherm, waarschuwing voor een stick boven 40 %.',
        'Betrouwbaardere updateknop.',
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
      nl: [
        'Nieuw MOD-scherm: geanalyseerde O2 en max ppO2 geven de MOD en het etiket.',
        'Etiket afdrukken (papier of PDF).',
        'Melding wanneer een nieuwe versie beschikbaar is.',
        'Versienotities in Info.',
        'Compactere tabbladen, logo in de titel.',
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
      nl: [
        'Partiële druk, stick, aftoppen en overvullen.',
        'EAN-etiket met MOD en datum.',
        'Optie zuurstoffles bij partiële druk.',
        'Webapp die ook zonder verbinding werkt.',
      ],
    },
  },
];
