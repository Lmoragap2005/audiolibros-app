import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeType = 'lavender' | 'oldpaper' | 'night' | 'forest' | 'custom';

interface ThemeConfig {
  primary: string;
  surface: string;
  surfaceContainer: string;
  surfaceHigh: string;
  surfaceHighest: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outlineVariant: string;
}

export const THEMES: Record<ThemeType, ThemeConfig> = {
  lavender: {
    primary: '#aba3ff',
    surface: '#0d0e13',
    surfaceContainer: '#181920',
    surfaceHigh: '#222330',
    surfaceHighest: '#2c2d3a',
    surfaceContainerHigh: '#1f2028',
    onSurface: '#f7f5fd',
    onSurfaceVariant: '#abaab1',
    outlineVariant: '#47474e',
  },
  oldpaper: {
    primary: '#8b5e3c',
    surface: '#f4ecd8',
    surfaceContainer: '#e8dfc4',
    surfaceHigh: '#dcd3b0',
    surfaceHighest: '#d0c79c',
    surfaceContainerHigh: '#e0d7bc',
    onSurface: '#2c1e14',
    onSurfaceVariant: '#5d473a',
    outlineVariant: '#d4c7a9',
  },
  night: {
    primary: '#3b82f6',
    surface: '#020617',
    surfaceContainer: '#0f172a',
    surfaceHigh: '#1a2540',
    surfaceHighest: '#253456',
    surfaceContainerHigh: '#141e35',
    onSurface: '#f8fafc',
    onSurfaceVariant: '#94a3b8',
    outlineVariant: '#1e293b',
  },
  forest: {
    primary: '#10b981',
    surface: '#064e3b',
    surfaceContainer: '#065f46',
    surfaceHigh: '#047857',
    surfaceHighest: '#059669',
    surfaceContainerHigh: '#057050',
    onSurface: '#ecfdf5',
    onSurfaceVariant: '#a7f3d0',
    outlineVariant: '#064e40',
  },
  custom: {
    primary: '#aba3ff',
    surface: '#0d0e13',
    surfaceContainer: '#181920',
    surfaceHigh: '#222330',
    surfaceHighest: '#2c2d3a',
    surfaceContainerHigh: '#1f2028',
    onSurface: '#f7f5fd',
    onSurfaceVariant: '#abaab1',
    outlineVariant: '#47474e',
  }
};

interface ThemeContextType {
  theme: ThemeType;
  config: ThemeConfig;
  customBg: string | null;
  customColor: string;
  customSurface: string;
  bgBlur: number;
  bgOpacity: number;
  setTheme: (t: ThemeType) => void;
  setCustomBg: (uri: string | null) => void;
  setCustomColor: (hex: string) => void;
  setCustomSurface: (hex: string) => void;
  setBgBlur: (val: number) => void;
  setBgOpacity: (val: number) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeType>('lavender');
  const [customBg, setCustomBgState] = useState<string | null>(null);
  const [customColor, setCustomColorState] = useState('#aba3ff');
  const [customSurface, setCustomSurfaceState] = useState('#0d0e13');
  const [bgBlur, setBgBlurState] = useState(10);
  const [bgOpacity, setBgOpacityState] = useState(0.4);

  useEffect(() => {
    async function load() {
      const stored = await AsyncStorage.getItem('@theme_settings');
      if (stored) {
        const data = JSON.parse(stored);
        setThemeState(data.theme || 'lavender');
        setCustomBgState(data.customBg || null);
        setCustomColorState(data.customColor || '#aba3ff');
        setCustomSurfaceState(data.customSurface || '#0d0e13');
        setBgBlurState(data.bgBlur ?? 10);
        setBgOpacityState(data.bgOpacity ?? 0.4);
      }
    }
    load();
  }, []);

  // Función de guardado robusta
  const save = async (values: Partial<{ theme: ThemeType, customBg: string | null, customColor: string, customSurface: string, bgBlur: number, bgOpacity: number }>) => {
    try {
      const current = await AsyncStorage.getItem('@theme_settings');
      const existing = current ? JSON.parse(current) : {};
      const merged = { ...existing, ...values };
      await AsyncStorage.setItem('@theme_settings', JSON.stringify(merged));
    } catch (e) {
      console.error('Error saving theme settings:', e);
    }
  };

  const setTheme = (t: ThemeType) => {
    setThemeState(t);
    save({ theme: t });
  };

  const setCustomBg = (uri: string | null) => {
    setCustomBgState(uri);
    save({ customBg: uri });
  };

  const setCustomColor = (hex: string) => {
    setCustomColorState(hex);
    save({ customColor: hex });
  };

  const setCustomSurface = (hex: string) => {
    setCustomSurfaceState(hex);
    save({ customSurface: hex });
  };

  const setBgBlur = (val: number) => {
    setBgBlurState(val);
    save({ bgBlur: val });
  };

  const setBgOpacity = (val: number) => {
    setBgOpacityState(val);
    save({ bgOpacity: val });
  };

  const currentConfig: ThemeConfig = {
    ...THEMES[theme],
    primary: theme === 'custom' ? customColor : THEMES[theme].primary,
    surface: theme === 'custom' ? customSurface : THEMES[theme].surface,
  };

  return (
    <ThemeContext.Provider value={{
      theme, config: currentConfig, customBg, customColor, customSurface, bgBlur, bgOpacity,
      setTheme, setCustomBg, setCustomColor, setCustomSurface, setBgBlur, setBgOpacity
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used within ThemeProvider');
  return context;
}
