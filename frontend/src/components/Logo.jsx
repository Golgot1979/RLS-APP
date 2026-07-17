import { COMPANY } from '@/lib/defaults';

export function Logo({ size = 40, showText = false }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <img
        src={COMPANY.logoUrl}
        alt={COMPANY.name}
        width={size}
        height={size}
        style={{ width: size, height: size, objectFit: 'contain' }}
        className="shrink-0"
      />
      {showText && (
        <div className="leading-tight">
          <div className="text-sm font-semibold text-slate-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
            {COMPANY.name}
          </div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-amber-500 font-bold italic">
            {COMPANY.tagline}
          </div>
        </div>
      )}
    </div>
  );
}
