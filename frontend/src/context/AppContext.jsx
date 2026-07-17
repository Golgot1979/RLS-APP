import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getSetting, setSetting } from '@/lib/db';

const AppContext = createContext(null);

const PIN_KEY = 'pin';
const PIN_ENABLED_KEY = 'pinEnabled';

export function AppProvider({ children }) {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [ready, setReady] = useState(false);
  const [pin, setPinState] = useState(null); // stored PIN
  const [pinEnabled, setPinEnabledState] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [installEvent, setInstallEvent] = useState(null);

  // Load settings from IndexedDB
  useEffect(() => {
    (async () => {
      const [storedPin, storedEnabled] = await Promise.all([
        getSetting(PIN_KEY, null),
        getSetting(PIN_ENABLED_KEY, null),
      ]);
      const enabled = storedEnabled === null ? true : storedEnabled;
      setPinState(storedPin);
      setPinEnabledState(enabled);
      // Auto-unlock only when PIN is explicitly disabled.
      // When enabled but no PIN yet → show PinLock in "create" mode.
      if (!enabled) {
        setUnlocked(true);
      }
      setReady(true);
    })();
  }, []);

  // Online/offline
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // PWA install prompt
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const setPin = useCallback(async (newPin) => {
    await setSetting(PIN_KEY, newPin);
    setPinState(newPin);
    // Immediately unlock the app after PIN creation/change
    if (newPin) setUnlocked(true);
  }, []);

  const setPinEnabled = useCallback(async (enabled) => {
    await setSetting(PIN_ENABLED_KEY, enabled);
    setPinEnabledState(enabled);
    if (!enabled) setUnlocked(true);
  }, []);

  const unlock = useCallback((entered) => {
    if (!pin || entered === pin) {
      setUnlocked(true);
      return true;
    }
    return false;
  }, [pin]);

  const lock = useCallback(() => {
    if (pinEnabled && pin) setUnlocked(false);
  }, [pin, pinEnabled]);

  const promptInstall = useCallback(async () => {
    if (!installEvent) return false;
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    setInstallEvent(null);
    return outcome === 'accepted';
  }, [installEvent]);

  return (
    <AppContext.Provider
      value={{
        online,
        ready,
        pin,
        pinEnabled,
        unlocked,
        setPin,
        setPinEnabled,
        unlock,
        lock,
        canInstall: !!installEvent,
        promptInstall,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}
