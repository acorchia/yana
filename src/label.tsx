import { StyleSheet, Text, View } from 'react-native';
import { modMetres } from './blending';
import { formatNumber } from './form';
import { Language, Strings } from './i18n';

/** O2 percentage for display: whole number when it is one at 0.1 % resolution. */
export function formatPercent(fO2: number, language: Language): string {
  const p = Math.round(fO2 * 1000) / 10;
  return Number.isInteger(p) ? String(p) : formatNumber(p, 1, language);
}

function formatDate(d: Date, language: Language): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  return language === 'fr' ? `${dd}/${mm}/${yyyy}` : `${yyyy}-${mm}-${dd}`;
}

/** Cylinder label drawn from a calculated mix. The MOD is rounded down to the metre. */
export function NitroxLabel(props: {
  fO2: number;
  maxPpO2: number;
  t: Strings;
  language: Language;
  caption?: string;
}) {
  const { fO2, maxPpO2, t, language } = props;
  const mod = Math.floor(modMetres(fO2, maxPpO2));
  const nx = formatPercent(fO2, language);
  return (
    <View style={styles.wrapper}>
      {props.caption ? <Text style={styles.caption}>{props.caption}</Text> : null}
      <View
        style={styles.label}
        accessible
        accessibilityLabel={`Nitrox ${nx} %, MOD ${mod} m, ${t.labelPpO2} ${maxPpO2}`}
      >
        <View style={styles.band}>
          <Text style={styles.bandText}>NITROX</Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.nx}>
            Nx <Text style={styles.nxValue}>{nx}</Text>
          </Text>
          <View style={styles.line}>
            <Text style={styles.key}>MOD</Text>
            <Text style={styles.value}>{mod > 0 ? `${mod} m` : '—'}</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.key}>{t.labelPpO2}</Text>
            <Text style={styles.value}>{formatNumber(maxPpO2, 1, language)} bar</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.key}>{t.labelDate}</Text>
            <Text style={styles.value}>{formatDate(new Date(), language)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const green = '#1B7A3A';
const yellow = '#FFD60A';
const ink = '#111111';

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', marginTop: 4 },
  caption: { fontSize: 15, fontWeight: '600', color: ink, marginBottom: 6 },
  label: {
    width: 240,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: green,
    overflow: 'hidden',
    backgroundColor: yellow,
  },
  band: { backgroundColor: green, paddingVertical: 6, alignItems: 'center' },
  bandText: { color: yellow, fontSize: 22, fontWeight: '900', letterSpacing: 4 },
  body: { paddingHorizontal: 14, paddingVertical: 10 },
  nx: { fontSize: 26, fontWeight: '800', color: ink, textAlign: 'center', marginBottom: 6 },
  nxValue: { fontSize: 40, fontWeight: '900' },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.25)',
    paddingVertical: 4,
  },
  key: { fontSize: 16, fontWeight: '700', color: ink },
  value: { fontSize: 18, fontWeight: '800', color: ink },
});
