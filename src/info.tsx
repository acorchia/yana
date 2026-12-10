import { useState } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import app from '../app.json';
import { Language, Strings } from './i18n';
import { RELEASE_NOTES } from './releaseNotes';
import { Palette, useThemedStyles } from './theme';
import { Card } from './ui';
import { UpdateResult, checkForUpdate } from './update';

export const SOURCE_URL = 'https://github.com/acorchia/yana';
/** Public address of the web app; assets/share-qr.png encodes it (scripts/make-qr.js). */
export const APP_URL = 'https://acorchia.github.io/yana/';

const shareQr = require('../assets/share-qr.png');

// Must stay identical to the LICENSE file at the repository root.
const LICENSE_TEXT = `MIT License

Copyright (c) 2026 acorchia

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

type UpdateStatus = 'idle' | 'checking' | UpdateResult;

export function UpdateButton({ t }: { t: Strings }) {
  const styles = useThemedStyles(makeStyles);
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const busy = status === 'checking' || status === 'reloading';
  const messages: Record<UpdateStatus, string | null> = {
    idle: null,
    checking: t.updateChecking,
    reloading: t.updateReloading,
    upToDate: t.updateUpToDate,
    offline: t.updateOffline,
    unavailable: t.updateUnavailable,
  };
  const run = async () => {
    setStatus('checking');
    setStatus(await checkForUpdate());
  };
  return (
    <>
      <Pressable
        onPress={run}
        disabled={busy}
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        style={[styles.button, busy && styles.buttonBusy]}
      >
        <Text style={styles.buttonText}>{t.updateButton}</Text>
      </Pressable>
      {messages[status] ? (
        <Text style={styles.status} accessibilityLiveRegion="polite">
          {messages[status]}
        </Text>
      ) : null}
    </>
  );
}

function ReleaseNotes({ t, language }: { t: Strings; language: Language }) {
  const styles = useThemedStyles(makeStyles);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.notesToggle}
      >
        <Text style={styles.link}>{open ? t.releaseNotesHide : t.releaseNotesShow}</Text>
      </Pressable>
      {open
        ? RELEASE_NOTES.map((note) => (
            <View key={note.version} style={styles.note}>
              <Text style={styles.noteTitle}>
                {t.infoVersion(note.version)} · {note.date}
              </Text>
              {note.changes[language].map((change, i) => (
                <Text key={i} style={styles.body}>
                  • {change}
                </Text>
              ))}
            </View>
          ))
        : null}
    </>
  );
}

export function InfoScreen({ t, language }: { t: Strings; language: Language }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <>
      <Card>
        <Text style={styles.name}>Yana</Text>
        <Text style={styles.tagline}>{t.infoTagline}</Text>
        <Text style={styles.version}>{t.infoVersion(app.expo.version)}</Text>
        {Platform.OS === 'web' ? <UpdateButton t={t} /> : null}
        <ReleaseNotes t={t} language={language} />
      </Card>
      {Platform.OS === 'web' ? (
        <Card title={t.infoInstallTitle}>
          <Text style={styles.body}>{t.infoInstall}</Text>
          <Text style={[styles.body, styles.spaced]}>{t.infoInstallIos}</Text>
          <Text style={[styles.body, styles.spaced]}>{t.infoInstallAndroid}</Text>
        </Card>
      ) : null}
      <Card title={t.infoShareTitle}>
        <Text style={styles.body}>{t.infoShare}</Text>
        <Pressable
          onPress={() => Linking.openURL(APP_URL)}
          accessibilityRole="link"
          style={styles.linkTarget}
        >
          <Text style={styles.link}>{APP_URL.replace('https://', '')}</Text>
        </Pressable>
        <View style={styles.qrFrame}>
          <Image source={shareQr} style={styles.qr} accessibilityLabel={APP_URL} />
        </View>
      </Card>
      <Card title={t.infoDisclaimerTitle}>
        <Text style={styles.disclaimer}>{t.infoDisclaimer}</Text>
      </Card>
      <Card title={t.infoOpenSourceTitle}>
        <Text style={styles.body}>{t.infoOpenSource}</Text>
        <Pressable
          onPress={() => Linking.openURL(SOURCE_URL)}
          accessibilityRole="link"
          style={styles.linkTarget}
        >
          <Text style={styles.link}>{SOURCE_URL.replace('https://', '')}</Text>
        </Pressable>
      </Card>
      <Card title={t.infoLicenseTitle}>
        <Text style={styles.license}>{LICENSE_TEXT}</Text>
      </Card>
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  name: { fontSize: 32, fontWeight: '800', color: colors.text, textAlign: 'center' },
  tagline: { fontSize: 16, color: colors.muted, textAlign: 'center', marginTop: 2 },
  version: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 8 },
  disclaimer: { fontSize: 16, color: colors.warning, lineHeight: 23, fontWeight: '500' },
  body: { fontSize: 16, color: colors.text },
  linkTarget: { minHeight: 44, justifyContent: 'center' },
  link: { fontSize: 16, color: colors.accent, textDecorationLine: 'underline' },
  license: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  spaced: { marginTop: 8 },
  button: {
    alignSelf: 'center',
    marginTop: 14,
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    minHeight: 44,
    justifyContent: 'center',
  },
  buttonBusy: { opacity: 0.6 },
  buttonText: { color: colors.accentText, fontSize: 16, fontWeight: '600' },
  status: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 8 },
  notesToggle: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', marginTop: 6 },
  note: { marginTop: 10 },
  noteTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  // White frame so the code stays scannable in the dark theme.
  qrFrame: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  qr: { width: 220, height: 220 },
});
