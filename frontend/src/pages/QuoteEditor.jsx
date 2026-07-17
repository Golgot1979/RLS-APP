import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getQuote, saveQuote } from '@/lib/db';
import {
  createEmptyQuote,
  computeTotals,
  ROOM_PRESETS,
  getFurniturePresetsForRoom,
  ELECTRONICS_PRESETS,
  GENERIC_PRESETS,
  roomSubtotal,
} from '@/lib/defaults';
import { uid, formatCHF } from '@/lib/format';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Stepper } from '@/components/Stepper';
import { SignatureBox } from '@/components/SignatureBox';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Save,
  Trash2,
  Plus,
  X,
  Home as HomeIcon,
  Sparkles,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';
import { buildQuotePDF, pdfFileName } from '@/lib/pdf';
import { downloadBlob } from '@/lib/share';
import { DEFAULT_COMPANY } from '@/lib/defaults';

export default function QuoteEditor({ isNewRoute = false }) {
  const { id } = useParams();
  const nav = useNavigate();
  const isNew = isNewRoute || !id || id === 'new';
  const [quote, setQuote] = useState(null);
  const [saving, setSaving] = useState(false);
  const { company, getNextQuoteNumber } = useApp();

  useEffect(() => {
    (async () => {
      if (isNew) {
        const fresh = createEmptyQuote();
        fresh.quoteNumber = await getNextQuoteNumber();
        setQuote(fresh);
      } else {
        const q = await getQuote(id);
        if (!q) {
          toast.error('Devis introuvable');
          nav('/');
          return;
        }
        setQuote(q);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  const totals = useMemo(() => (quote ? computeTotals(quote) : null), [quote]);

  if (!quote) {
    return <div className="min-h-[100dvh] bg-slate-50" />;
  }

  const patch = (partial) =>
    setQuote((q) => ({ ...q, ...partial, updatedAt: new Date().toISOString() }));

  const patchClient = (partial) =>
    patch({ client: { ...quote.client, ...partial } });

  const persist = async (opts = {}) => {
    setSaving(true);
    const status = quote.signature ? 'signed' : 'draft';
    const toSave = { ...quote, status, updatedAt: new Date().toISOString() };
    await saveQuote(toSave);
    setQuote(toSave);
    setSaving(false);
    if (!opts.silent) toast.success('Devis enregistré');
    return toSave;
  };

  const onSaveAndBack = async () => {
    await persist({ silent: true });
    nav('/');
  };

  const openCGV = () => {
    // Open the CGV PDF in a new tab (works offline thanks to Service Worker cache)
    window.open(DEFAULT_COMPANY.cgvUrl, '_blank', 'noopener,noreferrer');
    if (!quote.cgvRead) {
      patch({ cgvRead: true });
      toast.success('CGV ouvertes — vous pouvez maintenant les valider');
    }
  };

  const canFinalize = () => {
    if (!quote.signature?.dataUrl) {
      toast.error('La signature du client est requise avant de finaliser.');
      return false;
    }
    if (!quote.cgvRead) {
      toast.error('Le client doit consulter les CGV via le bouton "Lire les CGV" avant de finaliser.');
      return false;
    }
    if (!quote.cgvAccepted) {
      toast.error('Le client doit accepter les CGV avant de finaliser.');
      return false;
    }
    return true;
  };

  const onSaveAndView = async () => {
    if (!canFinalize()) return;
    const saved = await persist({ silent: true });
    nav(`/quote/${saved.id}`);
  };

  const onDownloadPDF = async () => {
    if (!canFinalize()) return;
    const saved = await persist({ silent: true });
    const blob = await buildQuotePDF(saved, company);
    downloadBlob(blob, pdfFileName(saved));
    toast.success('PDF généré');
  };

  // Services
  const addService = () =>
    patch({
      services: [
        ...quote.services,
        { id: uid(), label: 'Nouvelle prestation', price: 0, quantity: 1 },
      ],
    });
  const updateService = (sid, partial) =>
    patch({
      services: quote.services.map((s) => (s.id === sid ? { ...s, ...partial } : s)),
    });
  const removeService = (sid) =>
    patch({ services: quote.services.filter((s) => s.id !== sid) });

  // Rooms
  const addRoom = (name) =>
    patch({
      rooms: [...quote.rooms, { id: uid(), name: name || 'Pièce', furniture: [] }],
    });
  const updateRoom = (rid, partial) =>
    patch({ rooms: quote.rooms.map((r) => (r.id === rid ? { ...r, ...partial } : r)) });
  const removeRoom = (rid) => patch({ rooms: quote.rooms.filter((r) => r.id !== rid) });

  const addFurniture = (rid, name, price = 0, category = '') => {
    updateRoom(rid, {
      furniture: [
        ...(quote.rooms.find((r) => r.id === rid)?.furniture || []),
        { id: uid(), name: name || 'Meuble', category, price: Number(price) || 0, quantity: 1 },
      ],
    });
  };
  const updateFurniture = (rid, fid, partial) => {
    const room = quote.rooms.find((r) => r.id === rid);
    if (!room) return;
    updateRoom(rid, {
      furniture: room.furniture.map((f) => (f.id === fid ? { ...f, ...partial } : f)),
    });
  };
  const removeFurniture = (rid, fid) => {
    const room = quote.rooms.find((r) => r.id === rid);
    if (!room) return;
    updateRoom(rid, { furniture: room.furniture.filter((f) => f.id !== fid) });
  };

  // Formulas
  const toggleFormula = (fid, selected) =>
    patch({
      formulas: quote.formulas.map((f) => (f.id === fid ? { ...f, selected } : f)),
    });
  const updateFormulaPrice = (fid, price) =>
    patch({
      formulas: quote.formulas.map((f) =>
        f.id === fid ? { ...f, price: Number(price) || 0 } : f
      ),
    });

  return (
    <div className="min-h-[100dvh] bg-slate-50 pb-32">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-lg px-4 py-3 flex items-center gap-2">
          <button
            data-testid="editor-back-btn"
            onClick={() => nav('/')}
            className="h-10 w-10 flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:scale-95 transition-transform"
            aria-label="Retour"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
              {quote.quoteNumber}
            </div>
            <div className="text-base font-semibold text-slate-900 truncate" style={{ fontFamily: 'Outfit, sans-serif' }}>
              {isNew ? 'Nouveau devis' : (quote.client?.name || 'Devis')}
            </div>
          </div>
          <Button
            data-testid="editor-save-btn"
            variant="outline"
            size="sm"
            onClick={() => persist()}
            disabled={saving}
            className="h-10 gap-2 border-slate-300"
          >
            <Save className="h-4 w-4" /> Enregistrer
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-5 space-y-4">
        {/* Client */}
        <Section title="Informations client" testId="section-client">
          <Field label="Nom / Société" testId="client-name">
            <Input
              data-testid="input-client-name"
              value={quote.client.name}
              onChange={(e) => patchClient({ name: e.target.value })}
              className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
              placeholder="Jean Dupont"
            />
          </Field>
          <div className="grid grid-cols-1 gap-3">
            <Field label="Adresse">
              <Input
                data-testid="input-client-address"
                value={quote.client.address}
                onChange={(e) => patchClient({ address: e.target.value })}
                className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
                placeholder="Rue Exemple 10"
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="NPA">
                <Input
                  data-testid="input-client-postal"
                  value={quote.client.postalCode}
                  onChange={(e) => patchClient({ postalCode: e.target.value })}
                  className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
                  placeholder="1000"
                />
              </Field>
              <div className="col-span-2">
                <Field label="Localité">
                  <Input
                    data-testid="input-client-city"
                    value={quote.client.city}
                    onChange={(e) => patchClient({ city: e.target.value })}
                    className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
                    placeholder="Lausanne"
                  />
                </Field>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Téléphone">
                <Input
                  data-testid="input-client-phone"
                  value={quote.client.phone}
                  onChange={(e) => patchClient({ phone: e.target.value })}
                  inputMode="tel"
                  className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
                  placeholder="+41 79 000 00 00"
                />
              </Field>
              <Field label="Email">
                <Input
                  data-testid="input-client-email"
                  value={quote.client.email}
                  onChange={(e) => patchClient({ email: e.target.value })}
                  type="email"
                  inputMode="email"
                  className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
                  placeholder="client@exemple.ch"
                />
              </Field>
            </div>
          </div>
        </Section>

        {/* Intervention */}
        <Section title="Détails de l'intervention" testId="section-intervention">
          <div className="grid grid-cols-1 gap-3">
            <Field label="Date d'intervention">
              <Input
                data-testid="input-move-date"
                type="date"
                value={quote.moveDate}
                onChange={(e) => patch({ moveDate: e.target.value })}
                className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
              />
            </Field>
            <Field label="Adresse de départ">
              <Input
                data-testid="input-from-address"
                value={quote.fromAddress}
                onChange={(e) => patch({ fromAddress: e.target.value })}
                className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
                placeholder="—"
              />
            </Field>
            <Field label="Adresse d'arrivée">
              <Input
                data-testid="input-to-address"
                value={quote.toAddress}
                onChange={(e) => patch({ toAddress: e.target.value })}
                className="h-12 text-base bg-slate-50 border-slate-300 focus:bg-white"
                placeholder="—"
              />
            </Field>
          </div>
        </Section>

        {/* Services */}
        <Section
          title="Prestations"
          testId="section-services"
          action={
            <Button
              data-testid="add-service-btn"
              onClick={addService}
              size="sm"
              variant="outline"
              className="h-9 border-slate-300 gap-1.5"
            >
              <Plus className="h-4 w-4" /> Ajouter
            </Button>
          }
        >
          <ul className="space-y-3" data-testid="services-list">
            {quote.services.map((s) => (
              <li
                key={s.id}
                data-testid={`service-item-${s.id}`}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <Input
                  data-testid={`service-label-${s.id}`}
                  value={s.label}
                  onChange={(e) => updateService(s.id, { label: e.target.value })}
                  className="h-11 text-base bg-white border-slate-300 mb-3"
                />
                <div className="flex items-center justify-between gap-3">
                  <Stepper
                    value={s.quantity}
                    onChange={(v) => updateService(s.id, { quantity: v })}
                    testId={`service-qty-${s.id}`}
                    min={0}
                  />
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-semibold">CHF</span>
                    <Input
                      data-testid={`service-price-${s.id}`}
                      type="number"
                      inputMode="decimal"
                      value={s.price}
                      onChange={(e) => updateService(s.id, { price: Number(e.target.value) || 0 })}
                      className="h-11 w-24 text-right text-base tabular-nums bg-white border-slate-300"
                    />
                  </div>
                  <button
                    data-testid={`service-remove-${s.id}`}
                    onClick={() => removeService(s.id)}
                    className="h-11 w-11 rounded-lg text-red-600 hover:bg-red-50 flex items-center justify-center active:scale-95 transition-transform"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 text-right text-xs text-slate-500 tabular-nums">
                  Sous-total : <span className="font-semibold text-slate-900">{formatCHF((Number(s.price) || 0) * (Number(s.quantity) || 0))}</span>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        {/* Rooms */}
        <Section
          title="Pièces & meubles"
          testId="section-rooms"
          action={
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  data-testid="add-room-btn"
                  size="sm"
                  variant="outline"
                  className="h-9 border-slate-300 gap-1.5"
                >
                  <Plus className="h-4 w-4" /> Pièce
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-72 overflow-auto">
                <DropdownMenuLabel>Ajouter une pièce</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ROOM_PRESETS.map((name) => (
                  <DropdownMenuItem
                    key={name}
                    data-testid={`room-preset-${name}`}
                    onClick={() => addRoom(name)}
                  >
                    <HomeIcon className="h-4 w-4 mr-2 text-slate-500" /> {name}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  data-testid="room-preset-custom"
                  onClick={() => addRoom('Pièce personnalisée')}
                >
                  <Plus className="h-4 w-4 mr-2 text-slate-500" /> Personnalisée
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        >
          {quote.rooms.length === 0 ? (
            <p className="text-sm text-slate-500">
              Aucune pièce. Ajoutez-en une pour inventorier les meubles à déplacer.
            </p>
          ) : (
            <Accordion type="multiple" className="space-y-2" data-testid="rooms-list">
              {quote.rooms.map((room) => (
                <AccordionItem
                  key={room.id}
                  value={room.id}
                  data-testid={`room-item-${room.id}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden"
                >
                  <AccordionTrigger className="px-3 py-3 hover:no-underline">
                    <div className="flex items-center gap-2 min-w-0 flex-1 text-left">
                      <HomeIcon className="h-4 w-4 text-slate-500 shrink-0" />
                      <span className="font-medium text-slate-900 truncate">{room.name}</span>
                      <span className="ml-auto mr-2 flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-medium">
                          {room.furniture.length}
                        </span>
                        <span
                          className="text-xs font-semibold text-slate-900 tabular-nums"
                          data-testid={`room-subtotal-${room.id}`}
                        >
                          {formatCHF(roomSubtotal(room))}
                        </span>
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-3 pb-3">
                    <div className="mb-3 flex items-center gap-2">
                      <Input
                        data-testid={`room-name-${room.id}`}
                        value={room.name}
                        onChange={(e) => updateRoom(room.id, { name: e.target.value })}
                        className="h-11 text-base bg-white border-slate-300"
                        placeholder="Nom de la pièce"
                      />
                      <button
                        data-testid={`room-remove-${room.id}`}
                        onClick={() => removeRoom(room.id)}
                        className="h-11 w-11 rounded-lg text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0 active:scale-95 transition-transform"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {room.furniture.length > 0 && (
                      <ul className="space-y-2 mb-3">
                        {room.furniture.map((f) => (
                          <li
                            key={f.id}
                            data-testid={`furniture-item-${f.id}`}
                            className="rounded-md border border-slate-200 bg-white p-2.5"
                          >
                            <div className="flex items-center gap-2">
                              <Input
                                data-testid={`furniture-name-${f.id}`}
                                value={f.name}
                                onChange={(e) => updateFurniture(room.id, f.id, { name: e.target.value })}
                                className="h-10 text-sm border-slate-300 flex-1"
                              />
                              <button
                                data-testid={`furniture-remove-${f.id}`}
                                onClick={() => removeFurniture(room.id, f.id)}
                                className="h-10 w-10 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center active:scale-95 transition-transform"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <Stepper
                                value={f.quantity}
                                onChange={(v) => updateFurniture(room.id, f.id, { quantity: v })}
                                min={1}
                                testId={`furniture-qty-${f.id}`}
                              />
                              <span className="text-xs text-slate-400">
                                {f.category || 'Divers'}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          data-testid={`add-furniture-${room.id}`}
                          size="sm"
                          variant="outline"
                          className="w-full h-11 border-slate-300 gap-2 border-dashed"
                        >
                          <Plus className="h-4 w-4" /> Ajouter un meuble
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="max-h-80 overflow-auto w-64">
                        {(() => {
                          const preset = getFurniturePresetsForRoom(room.name);
                          return (
                            <>
                              <DropdownMenuLabel>{preset.label}</DropdownMenuLabel>
                              {preset.items.map((it) => (
                                <DropdownMenuItem
                                  key={`${preset.label}-${it.name}`}
                                  onClick={() => addFurniture(room.id, it.name, it.price, preset.label)}
                                  className="flex justify-between gap-3"
                                >
                                  <span className="truncate">{it.name}</span>
                                  <span className="text-xs tabular-nums text-slate-500 shrink-0">
                                    {formatCHF(it.price)}
                                  </span>
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel>Électronique</DropdownMenuLabel>
                              {ELECTRONICS_PRESETS.map((it) => (
                                <DropdownMenuItem
                                  key={`elec-${it.name}`}
                                  onClick={() => addFurniture(room.id, it.name, it.price, 'Électronique')}
                                  className="flex justify-between gap-3"
                                >
                                  <span className="truncate">{it.name}</span>
                                  <span className="text-xs tabular-nums text-slate-500 shrink-0">
                                    {formatCHF(it.price)}
                                  </span>
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel>Générique</DropdownMenuLabel>
                              {GENERIC_PRESETS.map((it) => (
                                <DropdownMenuItem
                                  key={`gen-${it.name}`}
                                  onClick={() => addFurniture(room.id, it.name, it.price, 'Divers')}
                                  className="flex justify-between gap-3"
                                >
                                  <span className="truncate">{it.name}</span>
                                  <span className="text-xs tabular-nums text-slate-500 shrink-0">
                                    {formatCHF(it.price)}
                                  </span>
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => addFurniture(room.id, 'Meuble personnalisé', 0, 'Divers')}
                              >
                                <Plus className="h-4 w-4 mr-2" /> Personnalisé
                              </DropdownMenuItem>
                            </>
                          );
                        })()}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </Section>

        {/* Formulas */}
        <Section title="Formules complémentaires" testId="section-formulas">
          <ul className="space-y-2" data-testid="formulas-list">
            {quote.formulas.map((f) => (
              <li
                key={f.id}
                data-testid={`formula-${f.id}`}
                className={`rounded-lg border p-3 transition-colors ${
                  f.selected ? 'border-slate-900 bg-white' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Checkbox
                    data-testid={`formula-select-${f.id}`}
                    id={`formula-${f.id}`}
                    checked={f.selected}
                    onCheckedChange={(v) => toggleFormula(f.id, !!v)}
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0">
                    <Label htmlFor={`formula-${f.id}`} className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
                      {f.id === 'premium' && <Sparkles className="h-4 w-4 text-amber-500" />}
                      Formule {f.label}
                    </Label>
                    <p className="text-xs text-slate-500 mt-0.5">{f.description}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-semibold">CHF</span>
                      <Input
                        data-testid={`formula-price-${f.id}`}
                        type="number"
                        inputMode="decimal"
                        value={f.price}
                        onChange={(e) => updateFormulaPrice(f.id, e.target.value)}
                        className="h-10 w-28 text-right text-base tabular-nums bg-white border-slate-300"
                      />
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        {/* Totals */}
        <Section title="Totaux" testId="section-totals">
          <div className="space-y-2 text-sm">
            <Row label="Sous-total prestations" value={formatCHF(totals.servicesHT)} />
            {totals.furnitureHT > 0 && (
              <Row label="Sous-total meubles" value={formatCHF(totals.furnitureHT)} />
            )}
            {totals.formulaHT > 0 && <Row label="Formule" value={formatCHF(totals.formulaHT)} />}
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Remise</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-semibold">CHF</span>
                <Input
                  data-testid="input-discount"
                  type="number"
                  inputMode="decimal"
                  value={quote.discount}
                  onChange={(e) => patch({ discount: Number(e.target.value) || 0 })}
                  className="h-10 w-24 text-right text-base tabular-nums bg-slate-50 border-slate-300"
                />
              </div>
            </div>
            <div className="border-t border-slate-200 pt-2">
              <Row label="Total HT" value={formatCHF(totals.totalHT)} strong />
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">TVA</span>
              <div className="flex items-center gap-2">
                <Input
                  data-testid="input-tva-rate"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={quote.tvaRate}
                  onChange={(e) => patch({ tvaRate: Number(e.target.value) || 0 })}
                  className="h-10 w-20 text-right text-base tabular-nums bg-slate-50 border-slate-300"
                />
                <span className="text-xs text-slate-500 font-semibold">%</span>
                <span className="w-24 text-right text-slate-900 tabular-nums font-medium" data-testid="tva-amount">
                  {formatCHF(totals.tvaAmount)}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-slate-900 text-white p-4 flex items-center justify-between mt-2">
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-slate-400 font-semibold">
                  Total TTC
                </div>
                <div className="text-xl font-bold tabular-nums" data-testid="total-ttc" style={{ fontFamily: 'IBM Plex Mono, monospace' }}>
                  {formatCHF(totals.totalTTC)}
                </div>
              </div>
              {totals.isOverridden && (
                <span className="text-[10px] uppercase tracking-wider font-semibold text-[#D52B1E] bg-white/10 px-2 py-1 rounded">
                  Ajusté
                </span>
              )}
            </div>
            <div className="flex items-center justify-between py-1 pt-2">
              <span className="text-slate-600 text-xs">Ajuster manuellement le total TTC</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-semibold">CHF</span>
                <Input
                  data-testid="input-override-total"
                  type="number"
                  inputMode="decimal"
                  value={quote.overrideTotal ?? ''}
                  onChange={(e) =>
                    patch({
                      overrideTotal: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="—"
                  className="h-10 w-28 text-right text-base tabular-nums bg-slate-50 border-slate-300"
                />
              </div>
            </div>
          </div>
        </Section>

        {/* Notes */}
        <Section title="Notes internes" testId="section-notes">
          <Textarea
            data-testid="input-notes"
            value={quote.notes}
            onChange={(e) => patch({ notes: e.target.value })}
            className="min-h-[100px] text-base bg-slate-50 border-slate-300 focus:bg-white"
            placeholder="Ajouter des informations utiles pour ce devis…"
          />
        </Section>

        {/* Signature */}
        <Section title="Signature du client" testId="section-signature">
          <SignatureBox
            initialDataUrl={quote.signature?.dataUrl}
            onChange={(dataUrl) =>
              patch({
                signature: dataUrl ? { dataUrl, signedAt: new Date().toISOString() } : null,
              })
            }
          />

          {/* CGV read + validate */}
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Conditions générales
              </div>
              {quote.cgvRead && (
                <span
                  data-testid="cgv-read-badge"
                  className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded"
                >
                  <CheckCircle2 className="h-3 w-3" /> Consultées
                </span>
              )}
            </div>
            <Button
              type="button"
              data-testid="read-cgv-btn"
              variant="outline"
              onClick={openCGV}
              className="w-full h-11 border-slate-300 gap-2 mb-3"
            >
              <BookOpen className="h-4 w-4" />
              {quote.cgvRead ? 'Relire les CGV' : 'Lire les CGV'}
            </Button>
            <div className="flex items-start gap-3">
              <Checkbox
                id="cgv"
                data-testid="checkbox-cgv"
                checked={quote.cgvAccepted}
                disabled={!quote.cgvRead}
                onCheckedChange={(v) => patch({ cgvAccepted: !!v })}
                className="mt-0.5"
              />
              <Label
                htmlFor="cgv"
                className={`text-sm leading-relaxed ${
                  quote.cgvRead ? 'text-slate-700' : 'text-slate-400'
                }`}
              >
                J'accepte les conditions générales de vente et le présent devis.
              </Label>
            </div>
            {!quote.cgvRead && (
              <p className="mt-2 text-xs text-slate-500 italic">
                Cliquez d'abord sur "Lire les CGV" pour activer la validation.
              </p>
            )}
          </div>
        </Section>
      </main>

      {/* Bottom actions */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200">
        <div className="mx-auto max-w-lg px-4 py-3 grid grid-cols-2 gap-2">
          <Button
            data-testid="save-pdf-btn"
            variant="outline"
            onClick={onDownloadPDF}
            disabled={saving}
            className="h-14 text-base font-semibold border-slate-300"
          >
            PDF
          </Button>
          <Button
            data-testid="save-view-btn"
            onClick={onSaveAndView}
            disabled={saving}
            className="h-14 text-base font-semibold bg-slate-900 hover:bg-slate-800 text-white active:scale-[0.98] transition-transform"
          >
            Enregistrer & envoyer
          </Button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, action, children, testId }) {
  return (
    <section
      data-testid={testId}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-[0.1em]" style={{ fontFamily: 'Outfit, sans-serif' }}>
          {title}
        </h2>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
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

function Row({ label, value, strong }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className={strong ? 'text-slate-900 font-semibold' : 'text-slate-600'}>{label}</span>
      <span className={`tabular-nums ${strong ? 'text-slate-900 font-bold' : 'text-slate-900 font-medium'}`}>
        {value}
      </span>
    </div>
  );
}
