import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Strings } from './i18n';
import { UpdateButton } from './info';
import { Palette, useThemedStyles } from './theme';
import { LinkButton } from './ui';
import { CHECK_INTERVAL_MS, newVersionToAnnounce } from './update';

/** Banner telling the user, once per version, that a newer version is published. */
export function UpdateNotice({ t }: { t: Strings }) {
  const styles = useThemedStyles(makeStyles);
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let lastCheck = 0;
    let stopped = false;
    const check = async (force = false) => {
      if (!force && Date.now() - lastCheck < CHECK_INTERVAL_MS) return;
      lastCheck = Date.now();
      const found = await newVersionToAnnounce();
      if (found && !stopped) setVersion(found);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    check(true);
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(() => check(true), CHECK_INTERVAL_MS);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(timer);
    };
  }, []);

  if (!version) return null;
  return (
    <View style={styles.banner} accessibilityLiveRegion="polite">
      <Text style={styles.text}>{t.updateAvailable(version)}</Text>
      <UpdateButton t={t} />
      <LinkButton label={t.updateLater} onPress={() => setVersion(null)} />
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    banner: {
      marginHorizontal: 16,
      marginBottom: 12,
      padding: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.accent,
      backgroundColor: colors.card,
    },
    text: { fontSize: 16, color: colors.text, textAlign: 'center' },
  });
