import { StyleSheet, Text, View } from 'react-native';
import { modWholeMetres } from './blending';
import { formatCompact } from './form';
import { LANGUAGES, Language, Strings } from './i18n';
import { useTheme } from './theme';

function formatDate(d: Date, language: Language): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  return LANGUAGES[language].european ? `${dd}/${mm}/${yyyy}` : `${yyyy}-${mm}-${dd}`;
}

/** Texts shown on a cylinder label. The MOD is rounded down to the metre. */
export interface LabelFields {
  nx: string;
  /** "28 m", or "—" when the MOD is not positive. */
  mod: string;
  ppO2: string;
  date: string;
}

export function labelFields(fO2: number, maxPpO2: number, language: Language): LabelFields {
  const mod = modWholeMetres(fO2, maxPpO2);
  return {
    // Whole percent on the label, rounded down. The MOD uses the exact fO2, not this
    // value. The tolerance keeps whole values whole: 0.29 * 100 is 28.999999999999996.
    nx: String(Math.floor(fO2 * 100 + 1e-9)),
    mod: mod !== null ? `${mod} m` : '—',
    // The value used for the MOD, not rounded: 1,35 bar must not read 1,4 bar.
    ppO2: `${formatCompact(maxPpO2, 3, language)} bar`,
    date: formatDate(new Date(), language),
  };
}

/** Cylinder label drawn on screen. */
export function NitroxLabel(props: {
  fO2: number;
  maxPpO2: number;
  t: Strings;
  language: Language;
  caption?: string;
}) {
  const { fO2, maxPpO2, t, language } = props;
  const f = labelFields(fO2, maxPpO2, language);
  const { colors } = useTheme();
  return (
    <View style={styles.wrapper}>
      {props.caption ? (
        <Text style={[styles.caption, { color: colors.text }]}>{props.caption}</Text>
      ) : null}
      <View
        style={styles.label}
        accessible
        accessibilityLabel={`Nitrox ${f.nx} %, MOD ${f.mod}, ${t.labelPpO2} ${f.ppO2}`}
      >
        <View style={styles.band}>
          <Text style={styles.bandText}>NITROX</Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.nx}>
            Nx <Text style={styles.nxValue}>{f.nx}</Text>
          </Text>
          <View style={styles.line}>
            <Text style={styles.key}>MOD</Text>
            <Text style={styles.value}>{f.mod}</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.key}>{t.labelPpO2}</Text>
            <Text style={styles.value}>{f.ppO2}</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.key}>{t.labelDate}</Text>
            <Text style={styles.value}>{f.date}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export const LABEL_GREEN = '#1B7A3A';
export const LABEL_YELLOW = '#FFD60A';
export const LABEL_INK = '#111111';

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', marginTop: 4 },
  caption: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  label: {
    width: 240,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: LABEL_GREEN,
    overflow: 'hidden',
    backgroundColor: LABEL_YELLOW,
  },
  band: { backgroundColor: LABEL_GREEN, paddingVertical: 6, alignItems: 'center' },
  bandText: { color: LABEL_YELLOW, fontSize: 22, fontWeight: '900', letterSpacing: 4 },
  body: { paddingHorizontal: 14, paddingVertical: 10 },
  nx: { fontSize: 26, fontWeight: '800', color: LABEL_INK, textAlign: 'center', marginBottom: 6 },
  nxValue: { fontSize: 40, fontWeight: '900' },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.25)',
    paddingVertical: 4,
  },
  key: { fontSize: 16, fontWeight: '700', color: LABEL_INK },
  value: { fontSize: 18, fontWeight: '800', color: LABEL_INK },
});
