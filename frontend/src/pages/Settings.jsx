import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  ArrowLeft,
  Lock,
  Unlock,
  Building2,
  Download,
  Upload,
  Save,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { DEFAULT_TVA } from '@/lib/defaults';
import { exportAll, importAll, getSetting } from '@/lib/db';
import { downloadBlob } from '@/lib/share';
import { formatDateTime } from '@/lib/format';

export default function Settings() {
  const nav = useNavigate();
  const { pin, pinEnabled, setPin, setPinEnabled, company, updateCompany } = useApp();
  const [form, setForm] = useState(company);
  const [dirty, setDirty] = useState(false);
  const [counter, setCounter] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setForm(company);
  }, [company]);

  useEffect(() => {
    (async () => {
      const c = await getSetting('quoteCounter');
      setCounter(c);
    })();
  }, []);

  const patch = (partial) => {
    setForm((f) => ({ ...f, ...partial }));
    setDirty(true);
  };

  const onSaveCompany = async () => {
    await updateCompany(form);
    setDirty(false);
    toast.success('Informations entreprise enregistrées');
  };

  const resetPin = () => {
    if (!confirm('Réinitialiser le code PIN ? Il sera redemandé au prochain démarrage.')) return;
    setPin(null);
    toast.success('PIN réinitialisé');
  };

  const onExport = async () => {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(blob, `rls-devis-export-${stamp}.json`);
    toast.success(`Export téléchargé (${data.quotes.length} devis)`);
  };

  const onImportClick = () => fileRef.current?.click();

  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const mode = confirm(
        `Importer ${data.quotes?.length || 0} devis ?\n\nOK = FUSIONNER (ajouter aux devis existants)\nAnnuler = choisir REMPLACER (supprimer les devis actuels)`
      )
        ? 'merge'
        : confirm('REMPLACER tous les devis actuels par ceux du fichier ? Cette action est irréversible.')
        ? 'replace'
        : null;
      if (!mode) return;
      const res = await importAll(data, { mode });
      toast.success(`${res.count} devis importés (${mode === 'merge' ? 'fusion' : 'remplacement'})`);
      const c = await getSetting('quoteCounter');
      setCounter(c);
    } catch (err) {
      toast.error(`Import échoué : ${err.message}`);
    }
  };

  const onResetCounter = async () => {
    if (!confirm('Réinitialiser le compteur de devis à zéro pour l\'année en cours ?')) return;
    const { setSetting } = await import('@/lib/db');
    await setSetting('quoteCounter', { year: new Date().getFullYear(), seq: 0 });
    const c = await getSetting('quoteCounter');
    setCounter(c);
    toast.success('Compteur réinitialisé');
  };

  return (
    <div className="min-h-[100dvh] bg-slate-50 pb-28">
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
        {/* Company */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Building2 className="h-4 w-4 text-slate-500" />
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
              Entreprise
            </h2>
          </div>
          <div className="space-y-3">
            <Field label="Nom / Raison sociale" testId="company-name">
              <Input
                data-testid="input-company-name"
                value={form.name || ''}
                onChange={(e) => patch({ name: e.target.value })}
                className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
              />
            </Field>
            <Field label="Slogan / Activité" testId="company-tagline">
              <Input
                data-testid="input-company-tagline"
                value={form.tagline || ''}
                onChange={(e) => patch({ tagline: e.target.value })}
                className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
              />
            </Field>
            <Field label="Adresse">
              <Input
                data-testid="input-company-address"
                value={form.address || ''}
                onChange={(e) => patch({ address: e.target.value })}
                className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
                placeholder="Rue Exemple 10"
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="NPA">
                <Input
                  data-testid="input-company-postal"
                  value={form.postalCode || ''}
                  onChange={(e) => patch({ postalCode: e.target.value })}
                  className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
                />
              </Field>
              <div className="col-span-2">
                <Field label="Localité">
                  <Input
                    data-testid="input-company-city"
                    value={form.city || ''}
                    onChange={(e) => patch({ city: e.target.value })}
                    className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
                  />
                </Field>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Téléphone">
                <Input
                  data-testid="input-company-phone"
                  value={form.phone || ''}
                  onChange={(e) => patch({ phone: e.target.value })}
                  inputMode="tel"
                  className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
                  placeholder="+41 22 000 00 00"
                />
              </Field>
              <Field label="Email">
                <Input
                  data-testid="input-company-email"
                  value={form.email || ''}
                  onChange={(e) => patch({ email: e.target.value })}
                  type="email"
                  className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
                  placeholder="contact@rls-facility.ch"
                />
              </Field>
            </div>
            <Field label="Site web">
              <Input
                data-testid="input-company-website"
                value={form.website || ''}
                onChange={(e) => patch({ website: e.target.value })}
                className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white"
                placeholder="www.rls-facility.ch"
              />
            </Field>
            <Field label="IBAN">
              <Input
                data-testid="input-company-iban"
                value={form.iban || ''}
                onChange={(e) => patch({ iban: e.target.value })}
                className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white font-mono"
                placeholder="CH00 0000 0000 0000 0000 0"
              />
            </Field>
            <Field label="Numéro TVA">
              <Input
                data-testid="input-company-vat"
                value={form.vatNumber || ''}
                onChange={(e) => patch({ vatNumber: e.target.value })}
                className="h-11 text-base bg-slate-50 border-slate-300 focus:bg-white font-mono"
                placeholder="CHE-000.000.000 TVA"
              />
            </Field>
          </div>

          {dirty && (
            <div className="mt-4 flex gap-2">
              <Button
                data-testid="cancel-company-btn"
                variant="outline"
                onClick={() => {
                  setForm(company);
                  setDirty(false);
                }}
                className="flex-1 h-11 border-slate-300"
              >
                Annuler
              </Button>
              <Button
                data-testid="save-company-btn"
                onClick={onSaveCompany}
                className="flex-1 h-11 bg-slate-900 hover:bg-slate-800 text-white gap-2"
              >
                <Save className="h-4 w-4" /> Enregistrer
              </Button>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-0.5">
            <div>TVA par défaut : <span className="font-medium text-slate-700">{DEFAULT_TVA}%</span></div>
            <div>Devise : <span className="font-medium text-slate-700">CHF</span></div>
          </div>
        </section>

        {/* Quote counter */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-3">
            Numérotation des devis
          </h2>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-900 font-medium">Prochain numéro</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Format : DEV-{new Date().getFullYear()}-#### (remise à zéro chaque année)
              </div>
            </div>
            <div className="text-lg font-bold tabular-nums text-slate-900" data-testid="next-quote-number" style={{ fontFamily: 'IBM Plex Mono, monospace' }}>
              {counter
                ? `DEV-${counter.year}-${String((counter.year === new Date().getFullYear() ? counter.seq : 0) + 1).padStart(4, '0')}`
                : `DEV-${new Date().getFullYear()}-0001`}
            </div>
          </div>
          <Button
            data-testid="reset-counter-btn"
            variant="outline"
            onClick={onResetCounter}
            className="mt-3 w-full h-11 border-slate-300 gap-2"
          >
            <RotateCcw className="h-4 w-4" /> Réinitialiser le compteur
          </Button>
        </section>

        {/* Backup / Restore */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-3">
            Sauvegarde & transfert
          </h2>
          <p className="text-sm text-slate-600 mb-3 leading-relaxed">
            Exportez tous vos devis + réglages dans un fichier JSON, pour sauvegarder ou transférer sur un autre appareil.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              data-testid="export-btn"
              variant="outline"
              onClick={onExport}
              className="h-11 border-slate-300 gap-2"
            >
              <Download className="h-4 w-4" /> Exporter
            </Button>
            <Button
              data-testid="import-btn"
              variant="outline"
              onClick={onImportClick}
              className="h-11 border-slate-300 gap-2"
            >
              <Upload className="h-4 w-4" /> Importer
            </Button>
          </div>
          <input
            ref={fileRef}
            data-testid="import-file-input"
            type="file"
            accept="application/json,.json"
            onChange={onImportFile}
            className="hidden"
          />
        </section>

        {/* Security */}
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

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
        {label}
      </span>
      {children}
    </label>
  );
}
