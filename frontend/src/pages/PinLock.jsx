import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Delete } from 'lucide-react';
import { COMPANY } from '@/lib/defaults';

export default function PinLock() {
  const { pin, setPin, unlock } = useApp();
  const [entered, setEntered] = useState('');
  const [shake, setShake] = useState(false);
  const [confirming, setConfirming] = useState('');
  const isSetup = !pin;
  const step = isSetup ? (confirming ? 'confirm' : 'create') : 'unlock';
  const tRef = useRef(null);

  useEffect(() => {
    return () => {
      if (tRef.current) clearTimeout(tRef.current);
    };
  }, []);

  const press = (d) => {
    if (entered.length >= 4) return;
    const next = entered + d;
    setEntered(next);
    if (next.length === 4) {
      tRef.current = setTimeout(() => handleFull(next), 120);
    }
  };

  const back = () => setEntered((v) => v.slice(0, -1));

  const handleFull = (val) => {
    if (step === 'create') {
      setConfirming(val);
      setEntered('');
      return;
    }
    if (step === 'confirm') {
      if (val === confirming) {
        setPin(val);
      } else {
        setShake(true);
        setEntered('');
        setConfirming('');
        setTimeout(() => setShake(false), 500);
      }
      return;
    }
    // unlock
    if (unlock(val)) {
      // parent shows app
    } else {
      setShake(true);
      setEntered('');
      setTimeout(() => setShake(false), 500);
    }
  };

  const titleByStep = {
    create: 'Créez votre code PIN',
    confirm: 'Confirmez votre code PIN',
    unlock: 'Entrez votre code PIN',
  };
  const subByStep = {
    create: 'Ce code protège l’accès aux devis sur cet appareil.',
    confirm: 'Ressaisissez le même code pour confirmer.',
    unlock: 'Bienvenue chez ' + COMPANY.name,
  };

  return (
    <div
      data-testid="pin-lock-screen"
      className="min-h-[100dvh] w-full bg-slate-50 flex items-center justify-center p-6"
    >
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center bg-slate-900 rounded-xl">
            <div className="h-4 w-4 bg-[#D52B1E]" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" style={{ fontFamily: 'Outfit, sans-serif' }}>
            {titleByStep[step]}
          </h1>
          <p className="mt-1 text-sm text-slate-500 text-center">{subByStep[step]}</p>
        </div>

        <div
          data-testid="pin-dots"
          className={`flex justify-center gap-4 mb-10 ${shake ? 'animate-[shake_0.4s]' : ''}`}
        >
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-4 w-4 rounded-full border-2 ${
                i < entered.length ? 'bg-slate-900 border-slate-900' : 'border-slate-300'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              data-testid={`pin-key-${n}`}
              onClick={() => press(String(n))}
              className="h-16 rounded-2xl bg-white border border-slate-200 text-2xl font-medium text-slate-900 active:scale-95 active:bg-slate-100 transition-transform"
              style={{ fontFamily: 'IBM Plex Mono, monospace' }}
            >
              {n}
            </button>
          ))}
          <div />
          <button
            data-testid="pin-key-0"
            onClick={() => press('0')}
            className="h-16 rounded-2xl bg-white border border-slate-200 text-2xl font-medium text-slate-900 active:scale-95 active:bg-slate-100 transition-transform"
            style={{ fontFamily: 'IBM Plex Mono, monospace' }}
          >
            0
          </button>
          <button
            data-testid="pin-key-back"
            onClick={back}
            className="h-16 rounded-2xl border border-transparent text-slate-500 flex items-center justify-center active:scale-95 active:bg-slate-100 transition-transform"
          >
            <Delete className="h-6 w-6" />
          </button>
        </div>
      </div>
      <style>{`
        @keyframes shake {
          0%,100%{transform:translateX(0)}
          20%{transform:translateX(-8px)}
          40%{transform:translateX(8px)}
          60%{transform:translateX(-6px)}
          80%{transform:translateX(6px)}
        }
      `}</style>
    </div>
  );
}
