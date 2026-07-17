import { useApp } from '@/context/AppContext';
import { DEFAULT_COMPANY } from '@/lib/defaults';

export function Logo({ size = 40 }) {
  // Use the URL from defaults (static asset); name/tagline come from context
  const src = DEFAULT_COMPANY.logoUrl;
  const { company } = useApp();
  return (
    <img
      src={src}
      alt={company?.name || DEFAULT_COMPANY.name}
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'contain' }}
      className="shrink-0"
    />
  );
}
