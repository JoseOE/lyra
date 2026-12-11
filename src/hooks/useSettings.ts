import { createContext, useContext } from 'react';
import { DEFAULT_SETTINGS, type Settings } from '../lib/settings';

export interface SettingsCtx {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  replace: (s: Settings) => void;
}

export const SettingsContext = createContext<SettingsCtx>({
  settings: DEFAULT_SETTINGS,
  update: () => {},
  replace: () => {},
});

export const useSettings = () => useContext(SettingsContext);
