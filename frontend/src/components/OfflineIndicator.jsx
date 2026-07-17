import { useApp } from '@/context/AppContext';
import { Wifi, WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const { online } = useApp();
  return (
    <div
      data-testid="offline-indicator"
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        online
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : 'bg-slate-100 text-slate-600 border border-slate-200'
      }`}
    >
      {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
      <span>{online ? 'En ligne' : 'Hors ligne'}</span>
    </div>
  );
}
