import { DEFAULT_COMPANY } from './defaults';
import { formatCHF } from './format';
import { computeTotals } from './defaults';

export function defaultEmailSubject(quote, company = DEFAULT_COMPANY) {
  const nb = quote.quoteNumber ? ` ${quote.quoteNumber}` : '';
  return `Votre devis${nb} - ${company.name}`;
}

export function defaultEmailBody(quote, company = DEFAULT_COMPANY) {
  const totals = computeTotals(quote);
  const name = quote?.client?.name?.split(' ')[0] || 'Madame, Monsieur';
  return `Bonjour ${name},

Veuillez trouver ci-joint votre devis (N° ${quote.quoteNumber}) d'un montant de ${formatCHF(totals.totalTTC)} TTC.

Nous restons à votre disposition pour toute question ou modification.

Cordialement,
${company.name}
${company.tagline}`;
}

// Try native share (mobile). Falls back to mailto + download.
export async function sharePDF({ quote, blob, filename, company }) {
  const co = { ...DEFAULT_COMPANY, ...(company || {}) };
  const subject = defaultEmailSubject(quote, co);
  const body = defaultEmailBody(quote, co);
  const to = quote?.client?.email || '';

  const file = new File([blob], filename, { type: 'application/pdf' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: subject,
        text: body,
        files: [file],
      });
      return { method: 'web-share' };
    } catch (e) {
      if (e && e.name === 'AbortError') return { method: 'cancelled' };
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);

  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body + '\n\n(PDF téléchargé — glissez-le dans votre message.)')}`;
  window.location.href = mailto;
  return { method: 'mailto' };
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
