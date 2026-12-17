import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { preferences } from '@/services/storage';

export type TextSize = 'normal' | 'grande';

interface PreferencesValue {
  textSize: TextSize;
  setTextSize: (s: TextSize) => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

/** Preferências de acessibilidade, guardadas no navegador. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [textSize, setTextSizeState] = useState<TextSize>(() => preferences.get<TextSize>('textSize', 'normal'));

  useEffect(() => {
    document.documentElement.style.fontSize = textSize === 'grande' ? '112.5%' : '';
    preferences.set('textSize', textSize);
  }, [textSize]);

  return (
    <PreferencesContext.Provider value={{ textSize, setTextSize: setTextSizeState }}>{children}</PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences deve ser usado dentro de PreferencesProvider');
  return ctx;
}
