import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Palette, useThemedStyles } from './theme';

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function NumberField(props: {
  label: string;
  value: string;
  unit: string;
  onChange: (text: string) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={props.value}
          onChangeText={props.onChange}
          keyboardType="decimal-pad"
          selectTextOnFocus
          accessibilityLabel={props.label}
        />
        <Text style={styles.unit}>{props.unit}</Text>
      </View>
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  return <View style={styles.row}>{children}</View>;
}

export function Segmented<T extends string | boolean>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.segmented}>
      {props.options.map((o) => {
        const selected = o.value === props.value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => props.onChange(o.value)}
            style={[styles.segment, selected && styles.segmentSelected]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Tab buttons laid out in the given rows. Tabs share the width of their row; a compact
 * tab only takes the width of its label.
 */
export function TabGrid<T extends string>(props: {
  rows: { value: T; label: string; compact?: boolean }[][];
  value: T;
  onChange: (value: T) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tabGrid}>
      {props.rows.map((row, r) => (
        <View key={r} style={styles.tabRow}>
          {row.map((o) => {
            const selected = o.value === props.value;
            return (
              <Pressable
                key={o.value}
                onPress={() => props.onChange(o.value)}
                style={[
                  styles.tab,
                  o.compact ? styles.tabCompact : styles.tabWide,
                  selected && styles.segmentSelected,
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.segmentText, styles.tabText, selected && styles.segmentTextSelected]}>
                  {o.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function Steps({ steps }: { steps: string[] }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View>
      {steps.map((s, i) => (
        <View key={i} style={styles.step}>
          <Text style={styles.stepNumber}>{i + 1}</Text>
          <Text style={styles.stepText}>{s}</Text>
        </View>
      ))}
    </View>
  );
}

export function Message({ text, warning }: { text: string; warning?: boolean }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={[styles.message, warning && styles.warning]} accessibilityLiveRegion="polite">
      {text}
    </Text>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.text, marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12 },
  field: { flex: 1, minWidth: 0, marginBottom: 8 },
  label: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1,
    minWidth: 0,
    width: 0,
    fontSize: 20,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 44,
  },
  unit: { fontSize: 16, color: colors.muted, marginLeft: 6, minWidth: 28 },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  segmentSelected: { backgroundColor: colors.accent },
  tabGrid: { gap: 6 },
  tabRow: { flexDirection: 'row', gap: 6 },
  tab: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  tabWide: { flex: 1, minWidth: 0 },
  tabCompact: { paddingHorizontal: 10 },
  tabText: { fontSize: 14 },
  segmentText: { color: colors.accent, fontSize: 15, fontWeight: '500', textAlign: 'center' },
  segmentTextSelected: { color: colors.accentText },
  step: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.accent,
    color: colors.accentText,
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '700',
    marginRight: 10,
    overflow: 'hidden',
  },
  stepText: { flex: 1, fontSize: 18, color: colors.text, lineHeight: 26 },
  message: { fontSize: 16, color: colors.text },
  warning: {
    color: colors.warning,
    backgroundColor: colors.warningBg,
    padding: 10,
    borderRadius: 8,
    overflow: 'hidden',
  },
});
