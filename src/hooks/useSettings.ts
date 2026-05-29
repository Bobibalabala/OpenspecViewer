import { useState, useEffect, useCallback } from 'react';
import { fetchSettings, updateSettings as apiUpdateSettings, testConnection as apiTestConnection, Settings, ModelProfile } from '../lib/api';

export type { Settings, ModelProfile };

const DEFAULT_SETTINGS: Settings = {
  profiles: [],
  activeProfileId: '',
  pollingInterval: 0,
  sourceLang: 'auto',
  targetLang: 'zh',
};

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchSettings();
        setSettings({ ...DEFAULT_SETTINGS, ...s });
      } catch {}
    })();
  }, []);

  const updateSettings = useCallback(async (partial: Partial<Settings>) => {
    const next = { ...settings, ...partial };
    setSettings(next);
    try {
      await apiUpdateSettings(partial);
    } catch {}
  }, [settings]);

  const testConnection = useCallback(async (): Promise<string> => {
    return apiTestConnection();
  }, []);

  return { settings, updateSettings, testConnection };
}
