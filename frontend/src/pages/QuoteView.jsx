import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getQuote, deleteQuote, saveQuote } from '@/lib/db';
import { computeTotals, roomSubtotal } from '@/lib/defaults';
import { formatCHF, formatDate, uid } from '@/lib/format';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { buildQuotePDF, pdfFileName } from '@/lib/pdf';
import { sharePDF, downloadBlob } from '@/lib/share';
import {
  ArrowLeft,
  Copy,
  Download,
  Mail,
  Pencil,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';

export default function QuoteView() {
  const { id } = useParams();
  const nav = useNavigate();
  const [quote, setQuote] = useState(null);
  const { company, getNextQuoteNumber } = useApp();

  useEffect(() => {
    (async () => {
      const q = await getQuote(id);
      if (!q) {
        toast.error('Devis introuvable');
        nav('/');
        return;
      }
      setQuote(q);
    })();
  }, [id, nav]);

  if (!quote) return <div className="min-h-[100dvh] bg-slate-50" />;

  const totals = computeTotals(quote);

  const onDownload = async () => {
    const blob = await buildQuotePDF(quote, company);
    downloadBlob(blob, pdfFileName(quote));
    toast.success('PDF téléchargé');
  };

  const onSend = async () => {
    const blob = await buildQuotePDF(quote, company);
    const res = await sharePDF({ quote, blob, filename: pdfFileName(quote), company });
    if (res.method === 'web-share') toast.success('Devis envoyé via l’app mail');
    else if (res.method === 'mailto') toast.success('PDF téléchargé — mail ouvert');
  };

  const onDuplicate = async () => {
    const now = new Date().toISOString();
    const newNumber = await getNextQuoteNumber();
    const copy = {
      ...quote,
      id: uid(),
      quoteNumber: newNumber,
      createdAt: now,
      updatedAt: now,
      status: 'draft',
      signature: null,
      cgvAccepted: false,
    };
    await saveQuote(copy);
    toast.success('Devis dupliqué');
    nav(`/quote/${copy.id}/edit`);
  };

  const onDelete = async () => {
    if (!confirm('Supprimer définitivement ce devis ?')) return;
    await deleteQuote(quote.id);
    toast.success('Devis supprimé');
    nav('/');
  };

  const signed = quote.status === 'signed';

  return (
    <div className="min-h-[100dvh] bg-slate-50 pb-32">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-lg px-4 py-3 flex items-center gap-2">
          <button
            data-testid="view-back-btn"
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
              {quote.client?.name || 'Devis'}
            </div>
          </div>
          <Button
            data-testid="view-edit-btn"
            variant="outline"
            size="sm"
            onClick={() => nav(`/quote/${quote.id}/edit`)}
            className="h-10 gap-2 border-slate-300"
          >
            <Pencil className="h-4 w-4" /> Éditer
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-5 space-y-4">
        {/* Summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.12em] font-semibold text-slate-500">
                Client
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {quote.client?.name || 'Sans nom'}
              </div>
              <div className="mt-1 text-sm text-slate-600 space-y-0.5">
                {quote.client?.address && <div>{quote.client.address}</div>}
                {(quote.client?.postalCode || quote.client?.city) && (
                  <div>{[quote.client.postalCode, quote.client.city].filter(Boolean).join(' ')}</div>
                )}
                {quote.client?.phone && <div>{quote.client.phone}</div>}
                {quote.client?.email && <div>{quote.client.email}</div>}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] uppercase tracking-[0.12em] font-semibold text-slate-500">
                Total TTC
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900" style={{ fontFamily: 'IBM Plex Mono, monospace' }} data-testid="view-total">
                {formatCHF(totals.totalTTC)}
              </div>
              <div className="mt-2">
                {signed ? (
                  <span data-testid="view-status-signed" className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                    <CheckCircle2 className="h-3 w-3" /> Signé
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                    Brouillon
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-slate-500 uppercase tracking-wider font-semibold text-[10px]">Émis le</div>
              <div className="text-slate-900 font-medium mt-0.5">{formatDate(quote.createdAt)}</div>
            </div>
            {quote.moveDate && (
              <div>
                <div className="text-slate-500 uppercase tracking-wider font-semibold text-[10px]">Intervention</div>
                <div className="text-slate-900 font-medium mt-0.5">{formatDate(quote.moveDate)}</div>
              </div>
            )}
          </div>
        </div>

        {/* Services */}
        {quote.services?.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-3">
              Prestations
            </h3>
            <ul className="divide-y divide-slate-100">
              {quote.services.map((s) => (
                <li key={s.id} className="py-2 flex items-center justify-between text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="text-slate-900 truncate">{s.label}</div>
                    <div className="text-xs text-slate-500">
                      {s.quantity} × {formatCHF(s.price)}
                    </div>
                  </div>
                  <div className="tabular-nums text-slate-900 font-medium ml-3">
                    {formatCHF((Number(s.price) || 0) * (Number(s.quantity) || 0))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Formulas */}
        {quote.formulas?.some((f) => f.selected) && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-3">
              Formule
            </h3>
            <ul className="divide-y divide-slate-100">
              {quote.formulas
                .filter((f) => f.selected)
                .map((f) => (
                  <li key={f.id} className="py-2 flex items-center justify-between text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="text-slate-900 font-medium">Formule {f.label}</div>
                      <div className="text-xs text-slate-500">{f.description}</div>
                    </div>
                    <div className="tabular-nums text-slate-900 font-medium ml-3">
                      {formatCHF(f.price)}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {/* Rooms */}
        {quote.rooms?.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-3">
              Inventaire
            </h3>
            <ul className="space-y-3">
              {quote.rooms.map((r) => (
                <li key={r.id}>
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                    <span>{r.name}</span>
                    <span className="tabular-nums">{formatCHF(roomSubtotal(r))}</span>
                  </div>
                  {r.furniture.length > 0 ? (
                    <ul className="mt-1 pl-3 text-sm text-slate-600 space-y-0.5">
                      {r.furniture.map((f) => (
                        <li key={f.id} className="flex items-center justify-between gap-3">
                          <span className="truncate">
                            {f.quantity}× {f.name}
                          </span>
                          <span className="tabular-nums text-slate-500 shrink-0">
                            {formatCHF((Number(f.price) || 0) * (Number(f.quantity) || 0))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-xs text-slate-400 mt-0.5">— vide</div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Totals summary */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-1.5 text-sm">
          <RowLine label="Sous-total HT" value={formatCHF(totals.totalHT)} />
          <RowLine label={`TVA ${totals.tvaRate}%`} value={formatCHF(totals.tvaAmount)} />
          <div className="border-t border-slate-100 pt-2 mt-2">
            <RowLine label="Total TTC" value={formatCHF(totals.totalTTC)} strong />
          </div>
        </div>

        {quote.signature?.dataUrl && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 mb-2">
              Signature
            </h3>
            <img
              alt="Signature"
              src={quote.signature.dataUrl}
              className="max-h-40 border border-slate-200 rounded bg-slate-50"
              data-testid="view-signature-img"
            />
            <div className="text-xs text-slate-500 mt-1">
              Signé le {formatDate(quote.signature.signedAt || quote.updatedAt)}
            </div>
          </div>
        )}

        <div className="text-center text-xs text-slate-400 pt-2">
          {company.name} · {company.tagline}
        </div>

        <div className="flex gap-2">
          <Button
            data-testid="view-duplicate-btn"
            variant="outline"
            onClick={onDuplicate}
            className="flex-1 h-11 gap-2 border-slate-300"
          >
            <Copy className="h-4 w-4" /> Dupliquer
          </Button>
          <Button
            data-testid="view-delete-btn"
            variant="outline"
            onClick={onDelete}
            className="flex-1 h-11 gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" /> Supprimer
          </Button>
        </div>
      </main>

      {/* Bottom */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200">
        <div className="mx-auto max-w-lg px-4 py-3 grid grid-cols-2 gap-2">
          <Button
            data-testid="pdf-download-btn"
            variant="outline"
            onClick={onDownload}
            className="h-14 gap-2 border-slate-300 text-base font-semibold"
          >
            <Download className="h-4 w-4" />
            PDF
          </Button>
          <Button
            data-testid="send-email-btn"
            onClick={onSend}
            className="h-14 gap-2 bg-[#D52B1E] hover:bg-[#B62518] text-white text-base font-semibold active:scale-[0.98] transition-transform"
          >
            <Mail className="h-4 w-4" />
            Envoyer par email
          </Button>
        </div>
      </div>
    </div>
  );
}

function RowLine({ label, value, strong }) {
  return (
    <div className="flex items-center justify-between">
      <span className={strong ? 'text-slate-900 font-semibold' : 'text-slate-600'}>{label}</span>
      <span className={`tabular-nums ${strong ? 'text-slate-900 font-bold text-lg' : 'text-slate-900 font-medium'}`}>
        {value}
      </span>
    </div>
  );
}
