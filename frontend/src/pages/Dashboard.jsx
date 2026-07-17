import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listQuotes, deleteQuote, saveQuote } from '@/lib/db';
import { formatCHF, formatDateTime, uid } from '@/lib/format';
import { computeTotals, COMPANY } from '@/lib/defaults';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { InstallButton } from '@/components/InstallButton';
import {
  Plus,
  Search,
  Trash2,
  Copy,
  FileText,
  CheckCircle2,
  Circle,
  Lock,
  Settings as SettingsIcon,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { toast } from 'sonner';

export default function Dashboard() {
  const [quotes, setQuotes] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  const { pinEnabled, pin, lock } = useApp();

  const load = async () => {
    setLoading(true);
    const data = await listQuotes();
    setQuotes(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return quotes;
    return quotes.filter((it) => {
      const hay = [
        it.client?.name,
        it.client?.phone,
        it.client?.email,
        it.quoteNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(s);
    });
  }, [q, quotes]);

  const stats = useMemo(() => {
    const totalTTC = quotes.reduce((s, it) => s + computeTotals(it).totalTTC, 0);
    const signed = quotes.filter((it) => it.status === 'signed').length;
    return { count: quotes.length, totalTTC, signed };
  }, [quotes]);

  const onDelete = async (id) => {
    await deleteQuote(id);
    toast.success('Devis supprimé');
    load();
  };

  const onDuplicate = async (item) => {
    const now = new Date().toISOString();
    const copy = {
      ...item,
      id: uid(),
      quoteNumber: `DEV-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`,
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

  return (
    <div className="min-h-[100dvh] bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-lg px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center bg-slate-900 rounded-lg">
              <div className="h-2.5 w-2.5 bg-[#D52B1E]" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {COMPANY.name}
              </div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-slate-500 font-semibold">
                Devis hors-ligne
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <OfflineIndicator />
            <button
              data-testid="settings-btn"
              onClick={() => nav('/settings')}
              className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 active:scale-95 transition-transform"
              aria-label="Réglages"
            >
              <SettingsIcon className="h-4 w-4" />
            </button>
            {pinEnabled && pin && (
              <button
                data-testid="lock-btn"
                onClick={lock}
                className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 active:scale-95 transition-transform"
                aria-label="Verrouiller"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 py-5 pb-28">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <StatCard label="Devis" value={stats.count} testId="stat-count" />
          <StatCard label="Signés" value={stats.signed} testId="stat-signed" />
          <StatCard label="Total TTC" value={formatCHF(stats.totalTTC)} testId="stat-total" small />
        </div>

        <div className="mb-3 flex justify-end">
          <InstallButton />
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            data-testid="quote-search-input"
            placeholder="Rechercher par nom, téléphone, email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-12 pl-9 bg-white border-slate-300 text-base"
          />
        </div>

        {loading ? (
          <div className="text-center text-sm text-slate-500 py-16">Chargement…</div>
        ) : filtered.length === 0 ? (
          <EmptyState hasSearch={!!q} />
        ) : (
          <ul data-testid="quotes-list" className="space-y-3">
            {filtered.map((item) => {
              const totals = computeTotals(item);
              const signed = item.status === 'signed';
              return (
                <li
                  key={item.id}
                  data-testid={`quote-item-${item.id}`}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <Link
                    to={`/quote/${item.id}`}
                    className="block p-4 active:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-mono font-semibold text-slate-500" style={{ fontFamily: 'IBM Plex Mono, monospace' }}>
                            {item.quoteNumber}
                          </span>
                          {signed ? (
                            <span data-testid="badge-signed" className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                              <CheckCircle2 className="h-3 w-3" /> Signé
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                              <Circle className="h-3 w-3" /> Brouillon
                            </span>
                          )}
                        </div>
                        <div className="text-base font-semibold text-slate-900 truncate" style={{ fontFamily: 'Outfit, sans-serif' }}>
                          {item.client?.name || 'Sans nom'}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {formatDateTime(item.updatedAt)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-lg font-bold text-slate-900 tabular-nums" style={{ fontFamily: 'IBM Plex Mono, monospace' }}>
                          {formatCHF(totals.totalTTC)}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mt-0.5">
                          TVA {totals.tvaRate}%
                        </div>
                      </div>
                    </div>
                  </Link>
                  <div className="flex border-t border-slate-100 divide-x divide-slate-100">
                    <button
                      data-testid={`quote-duplicate-${item.id}`}
                      onClick={() => onDuplicate(item)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5" /> Dupliquer
                    </button>
                    <button
                      data-testid={`quote-view-${item.id}`}
                      onClick={() => nav(`/quote/${item.id}`)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5" /> Ouvrir
                    </button>
                    <button
                      data-testid={`quote-delete-${item.id}`}
                      onClick={() => {
                        if (confirm('Supprimer définitivement ce devis ?')) onDelete(item.id);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-red-600 hover:bg-red-50 active:bg-red-100 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Supprimer
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {/* Fixed bottom CTA */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200">
        <div className="mx-auto max-w-lg px-4 py-3">
          <Button
            data-testid="new-quote-btn"
            onClick={() => nav('/quote/new')}
            className="w-full h-14 text-base font-semibold bg-slate-900 hover:bg-slate-800 text-white active:scale-[0.98] transition-transform"
          >
            <Plus className="h-5 w-5 mr-2" />
            Nouveau devis
          </Button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, testId, small = false }) {
  return (
    <div
      data-testid={testId}
      className="bg-white border border-slate-200 rounded-xl p-3"
    >
      <div className="text-[10px] uppercase tracking-[0.12em] font-semibold text-slate-500">
        {label}
      </div>
      <div
        className={`mt-1 font-bold text-slate-900 tabular-nums ${small ? 'text-sm' : 'text-2xl'}`}
        style={{ fontFamily: small ? 'IBM Plex Mono, monospace' : 'Outfit, sans-serif' }}
      >
        {value}
      </div>
    </div>
  );
}

function EmptyState({ hasSearch }) {
  return (
    <div className="text-center py-16 px-6">
      <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center">
        <FileText className="h-6 w-6 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
        {hasSearch ? 'Aucun résultat' : 'Aucun devis pour le moment'}
      </h3>
      <p className="mt-1 text-sm text-slate-500">
        {hasSearch
          ? 'Ajustez votre recherche pour trouver un devis existant.'
          : 'Créez votre premier devis — même sans connexion.'}
      </p>
    </div>
  );
}
