import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import app from '../app.json';
import { Strings } from './i18n';
import { Palette, useThemedStyles } from './theme';
import { Card } from './ui';

export const SOURCE_URL = 'https://github.com/acorchia/yana';

// Must stay identical to the LICENSE file at the repository root.
const LICENSE_TEXT = `MIT License

Copyright (c) 2026 acorchia

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

export function InfoScreen({ t }: { t: Strings }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <>
      <Card>
        <Text style={styles.name}>Yana</Text>
        <Text style={styles.tagline}>{t.infoTagline}</Text>
        <Text style={styles.version}>{t.infoVersion(app.expo.version)}</Text>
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
});
