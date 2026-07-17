import { useEffect, useRef, useState } from 'react';
import SignaturePad from 'signature_pad';
import { Button } from '@/components/ui/button';
import { Eraser } from 'lucide-react';

export function SignatureBox({ initialDataUrl, onChange }) {
  const canvasRef = useRef(null);
  const padRef = useRef(null);
  const containerRef = useRef(null);
  const [isEmpty, setIsEmpty] = useState(!initialDataUrl);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const rect = canvas.getBoundingClientRect();
      const currentData = padRef.current && !padRef.current.isEmpty()
        ? padRef.current.toDataURL('image/png')
        : null;
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      const ctx = canvas.getContext('2d');
      ctx.scale(ratio, ratio);
      if (padRef.current) padRef.current.clear();
      if (currentData) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
        img.src = currentData;
      } else if (initialDataUrl && !padRef.current) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
        img.src = initialDataUrl;
      }
    };

    resize();

    const pad = new SignaturePad(canvas, {
      backgroundColor: 'rgba(0,0,0,0)',
      penColor: '#0F172A',
      minWidth: 0.8,
      maxWidth: 2.2,
    });

    if (initialDataUrl) {
      pad.fromDataURL(initialDataUrl);
      setIsEmpty(false);
    }

    pad.addEventListener('endStroke', () => {
      setIsEmpty(pad.isEmpty());
      if (onChange) {
        onChange(pad.isEmpty() ? null : pad.toDataURL('image/png'));
      }
    });

    padRef.current = pad;

    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      pad.off();
      padRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clear = () => {
    if (padRef.current) {
      padRef.current.clear();
      setIsEmpty(true);
      if (onChange) onChange(null);
    }
  };

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="relative w-full rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 overflow-hidden"
        style={{ height: 200 }}
      >
        <canvas
          ref={canvasRef}
          data-testid="signature-canvas"
          className="absolute inset-0 h-full w-full touch-none"
        />
        {isEmpty && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400">
            Signez ici
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={clear}
          data-testid="signature-clear-btn"
          className="text-slate-600 hover:text-slate-900 gap-2"
        >
          <Eraser className="h-4 w-4" />
          Effacer
        </Button>
      </div>
    </div>
  );
}
