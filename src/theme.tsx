import { ReactNode, createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Palette {
  background: string;
  card: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  border: string;
  warning: string;
  warningBg: string;
}

const light: Palette = {
  background: '#F2F5F8',
  card: '#FFFFFF',
  text: '#13212E',
  muted: '#5B6B7A',
  accent: '#0B6E99',
  accentText: '#FFFFFF',
  border: '#D3DCE4',
  warning: '#B3261E',
  warningBg: '#FCEBEA',
};

const dark: Palette = {
  background: '#0E1620',
  card: '#18232F',
  text: '#E6EDF3',
  muted: '#9AA9B7',
  accent: '#4FB3E0',
  accentText: '#0E1620',
  border: '#2C3B4A',
  warning: '#FF8A80',
  warningBg: '#3A1D1B',
};

interface Theme {
  dark: boolean;
  colors: Palette;
}

const ThemeContext = createContext<Theme>({ dark: false, colors: light });

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const system = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');
  const theme = useMemo(() => ({ dark: isDark, colors: isDark ? dark : light }), [isDark]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** Builds a style sheet from the current palette, rebuilt only when the palette changes. */
export function useThemedStyles<T>(factory: (c: Palette) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [colors, factory]);
}
