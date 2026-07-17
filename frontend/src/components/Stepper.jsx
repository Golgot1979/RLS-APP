import { Minus, Plus } from 'lucide-react';

export function Stepper({ value, onChange, min = 0, max = 999, testId = 'stepper' }) {
  const set = (v) => onChange(Math.max(min, Math.min(max, v)));
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        data-testid={`${testId}-dec`}
        onClick={() => set(Number(value || 0) - 1)}
        className="h-11 w-11 rounded-lg border border-slate-300 bg-white text-slate-900 flex items-center justify-center active:scale-95 active:bg-slate-100 transition-transform"
        aria-label="Diminuer"
      >
        <Minus className="h-4 w-4" />
      </button>
      <input
        data-testid={`${testId}-value`}
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(e) => set(Number(e.target.value || 0))}
        className="h-11 w-16 rounded-lg border border-slate-300 bg-white text-center text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
      />
      <button
        type="button"
        data-testid={`${testId}-inc`}
        onClick={() => set(Number(value || 0) + 1)}
        className="h-11 w-11 rounded-lg border border-slate-300 bg-white text-slate-900 flex items-center justify-center active:scale-95 active:bg-slate-100 transition-transform"
        aria-label="Augmenter"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
