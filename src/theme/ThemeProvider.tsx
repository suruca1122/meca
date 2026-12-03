import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { cssVars, THEMES, type PaletteId, type ThemeId } from './themes';

type ThemeState = { theme: ThemeId; setTheme: (t: ThemeId) => void };

const ThemeContext = createContext<ThemeState>({ theme: 'auto', setTheme: () => {} });
const STORAGE_KEY = 'mecarey.theme';

function systemPalette(): PaletteId {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
}

export function applyTheme(theme: ThemeId) {
  const palette = THEMES[theme === 'auto' ? systemPalette() : theme];
  const root = document.documentElement;
  for (const [k, v] of Object.entries(cssVars(palette))) root.style.setProperty(k, v);
  root.dataset.theme = theme;
}

/** onChange se usa para guardar el tema en el perfil cuando hay sesión. */
export function ThemeProvider({ initial, onChange, children }: { initial?: ThemeId; onChange?: (t: ThemeId) => void; children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => initial ?? (localStorage.getItem(STORAGE_KEY) as ThemeId | null) ?? 'auto');

  useEffect(() => {
    if (initial) setThemeState(initial);
  }, [initial]);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'auto') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const listener = () => applyTheme('auto');
    mq?.addEventListener('change', listener);
    return () => mq?.removeEventListener('change', listener);
  }, [theme]);

  const setTheme = (t: ThemeId) => {
    setThemeState(t);
    localStorage.setItem(STORAGE_KEY, t);
    onChange?.(t);
  };
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
