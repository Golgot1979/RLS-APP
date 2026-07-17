import { useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { COMPANY, DEFAULT_TVA } from '@/lib/defaults';

export default function Settings() {
  const nav = useNavigate();
  const { pin, pinEnabled, setPin, setPinEnabled } = useApp();

  const resetPin = () => {
    if (!confirm('Réinitialiser le code PIN ? Il sera redemandé au prochain démarrage.')) return;
    setPin(null);
    toast.success('PIN réinitialisé');
  };

  return (
    <div className="min-h-[100dvh] bg-slate-50 pb-12">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-lg px-4 py-3 flex items-center gap-2">
          <button
            data-testid="settings-back-btn"
            onClick={() => nav('/')}
            className="h-10 w-10 flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:scale-95 transition-transform"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-base font-semibold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Réglages
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-5 space-y-4">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-3">
            Entreprise
          </h2>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Nom</dt>
              <dd className="font-medium text-slate-900">{COMPANY.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Activité</dt>
              <dd className="font-medium text-slate-900">{COMPANY.tagline}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">TVA par défaut</dt>
              <dd className="font-medium text-slate-900">{DEFAULT_TVA}%</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Devise</dt>
              <dd className="font-medium text-slate-900">CHF</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-3">
            Sécurité
          </h2>
          <div className="flex items-center justify-between py-1">
            <div className="pr-3">
              <Label htmlFor="pin-toggle" className="text-sm font-medium text-slate-900 flex items-center gap-2">
                {pinEnabled ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                Code PIN au démarrage
              </Label>
              <p className="text-xs text-slate-500 mt-0.5">
                Verrouille l'accès aux devis sauvegardés sur cet appareil.
              </p>
            </div>
            <Switch
              id="pin-toggle"
              data-testid="pin-toggle"
              checked={pinEnabled}
              onCheckedChange={(v) => {
                setPinEnabled(!!v);
                toast.success(v ? 'PIN activé' : 'PIN désactivé');
              }}
            />
          </div>

          {pinEnabled && (
            <Button
              data-testid="reset-pin-btn"
              variant="outline"
              onClick={resetPin}
              disabled={!pin}
              className="mt-3 w-full h-11 border-slate-300"
            >
              {pin ? 'Réinitialiser le code PIN' : 'Aucun code défini'}
            </Button>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-2">
            Application
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Cette application fonctionne <strong>100% hors-ligne</strong>. Vos devis, signatures et
            PDFs sont générés et stockés localement sur l'appareil.
          </p>
        </section>
      </main>
    </div>
  );
}
