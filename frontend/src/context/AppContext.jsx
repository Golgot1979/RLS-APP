import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { getSetting, setSetting, getNextQuoteNumber as dbGetNextQuoteNumber } from '@/lib/db';
import { DEFAULT_COMPANY } from '@/lib/defaults';

const AppContext = createContext(null);

const PIN_KEY = 'pin';
const PIN_ENABLED_KEY = 'pinEnabled';
const COMPANY_KEY = 'company';

export function AppProvider({ children }) {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [ready, setReady] = useState(false);
  const [pin, setPinState] = useState(null);
  const [pinEnabled, setPinEnabledState] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [installEvent, setInstallEvent] = useState(null);
  const [company, setCompanyState] = useState(DEFAULT_COMPANY);

  // Load settings from IndexedDB
  useEffect(() => {
    (async () => {
      const [storedPin, storedEnabled, storedCompany] = await Promise.all([
        getSetting(PIN_KEY, null),
        getSetting(PIN_ENABLED_KEY, null),
        getSetting(COMPANY_KEY, null),
      ]);
      const enabled = storedEnabled === null ? true : storedEnabled;
      setPinState(storedPin);
      setPinEnabledState(enabled);
      if (storedCompany) {
        setCompanyState({ ...DEFAULT_COMPANY, ...storedCompany });
      }
      if (!enabled) setUnlocked(true);
      setReady(true);
    })();
  }, []);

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
    if (newPin) setUnlocked(true);
  }, []);

  const setPinEnabled = useCallback(async (enabled) => {
    await setSetting(PIN_ENABLED_KEY, enabled);
    setPinEnabledState(enabled);
    if (!enabled) setUnlocked(true);
  }, []);

  const unlock = useCallback(
    (entered) => {
      if (!pin || entered === pin) {
        setUnlocked(true);
        return true;
      }
      return false;
    },
    [pin]
  );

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

  const updateCompany = useCallback(async (patch) => {
    const next = { ...company, ...patch };
    setCompanyState(next);
    // Only persist user-editable keys (skip URLs to avoid corrupting paths)
    const { logoUrl, cgvUrl, ...persistable } = next;
    await setSetting(COMPANY_KEY, persistable);
    return next;
  }, [company]);

  const getNextQuoteNumber = useCallback(async () => {
    return dbGetNextQuoteNumber();
  }, []);

  const value = useMemo(
    () => ({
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
      company,
      updateCompany,
      getNextQuoteNumber,
    }),
    [
      online,
      ready,
      pin,
      pinEnabled,
      unlocked,
      setPin,
      setPinEnabled,
      unlock,
      lock,
      installEvent,
      promptInstall,
      company,
      updateCompany,
      getNextQuoteNumber,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
}
