import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

import { getSettings, updateSettings, type SettingsPatch } from '@/db/settingsRepo';
import type { UserSettings } from '@/types/workout';

interface SettingsContextValue {
  settings: UserSettings;
  saving: boolean;
  saveSettings: (patch: SettingsPatch) => Promise<UserSettings>;
  refreshSettings: () => Promise<UserSettings>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

interface SettingsProviderProps {
  initialSettings: UserSettings;
  children: ReactNode;
}

export function SettingsProvider({ initialSettings, children }: SettingsProviderProps) {
  const [settings, setSettings] = useState<UserSettings>(initialSettings);
  const [pendingCount, setPendingCount] = useState(0);
  const saveQueueRef = useRef<Promise<unknown>>(Promise.resolve());

  const saveSettings = useCallback((patch: SettingsPatch): Promise<UserSettings> => {
    setPendingCount((n) => n + 1);

    const run = saveQueueRef.current.then(
      () => updateSettings(patch),
      () => updateSettings(patch)
    );

    saveQueueRef.current = run.catch(() => {});

    return run
      .then((updated) => {
        setSettings(updated);
        return updated;
      })
      .finally(() => {
        setPendingCount((n) => Math.max(0, n - 1));
      });
  }, []);

  const refreshSettings = useCallback(async (): Promise<UserSettings> => {
    await saveQueueRef.current;
    const latest = await getSettings();
    setSettings(latest);
    return latest;
  }, []);

  return (
    <SettingsContext.Provider
      value={{ settings, saving: pendingCount > 0, saveSettings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider.');
  }
  return ctx;
}

export function useOptionalSettings(): SettingsContextValue | null {
  return useContext(SettingsContext);
}
