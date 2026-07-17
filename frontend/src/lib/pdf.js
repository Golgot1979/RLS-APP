import { jsPDF } from 'jspdf';
import { PDFDocument } from 'pdf-lib';
import { DEFAULT_COMPANY, computeTotals, roomSubtotal } from './defaults';
import { formatCHF, formatDate } from './format';

// Cached asset loads
let _logoDataUrl = null;
let _cgvBytes = null;

async function fetchAsDataUrl(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  const blob = await res.blob();
  return await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

async function fetchAsBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function getLogo(url) {
  if (_logoDataUrl) return _logoDataUrl;
  try {
    _logoDataUrl = await fetchAsDataUrl(url);
  } catch (err) {
    console.warn('[pdf] logo asset failed to load:', err);
    _logoDataUrl = null;
  }
  return _logoDataUrl;
}

async function getCGVBytes(url) {
  if (_cgvBytes) return _cgvBytes;
  try {
    _cgvBytes = await fetchAsBytes(url);
  } catch (err) {
    console.warn('[pdf] CGV asset failed to load:', err);
    _cgvBytes = null;
  }
  return _cgvBytes;
}

// Build the devis PDF as a Blob (jsPDF), then merge CGV pages at the end.
export async function buildQuotePDF(quote, companyOverride) {
  const company = { ...DEFAULT_COMPANY, ...(companyOverride || {}) };
  const [logoDataUrl, cgvBytes] = await Promise.all([
    getLogo(company.logoUrl),
    getCGVBytes(company.cgvUrl),
  ]);

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const M = 40;
  let y = M;

  const totals = computeTotals(quote);

  const drawHeader = () => {
    // Logo
    if (logoDataUrl) {
      try {
        // Preserve aspect ratio: logo image is roughly square-ish with text below
        doc.addImage(logoDataUrl, 'PNG', M, y, 70, 62);
      } catch (err) {
        console.warn('[pdf] logo could not be rendered:', err);
      }
    } else {
      doc.setFillColor(15, 23, 42);
      doc.rect(M, y, 46, 46, 'F');
    }

    // Company name block (right of logo)
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(company.name, M + 82, y + 20);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(245, 158, 11);
    doc.text(company.tagline, M + 82, y + 34);

    // Compact company coordinates
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const addressLine = [company.address, [company.postalCode, company.city].filter(Boolean).join(' ')]
      .filter(Boolean)
      .join(' · ');
    const contactLine = [company.phone && `Tél ${company.phone}`, company.email, company.website]
      .filter(Boolean)
      .join(' · ');
    if (addressLine) doc.text(addressLine, M + 82, y + 48);
    if (contactLine) doc.text(contactLine, M + 82, y + 58);

    // Right: DEVIS block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text('DEVIS', pageW - M, y + 20, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`N° ${quote.quoteNumber}`, pageW - M, y + 38, { align: 'right' });
    doc.text(`Date : ${formatDate(quote.createdAt)}`, pageW - M, y + 52, { align: 'right' });

    y += 76;
    doc.setDrawColor(226, 232, 240);
    doc.line(M, y, pageW - M, y);
    y += 16;
  };

  const drawClient = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('CLIENT', M, y);
    doc.text('PRESTATION', pageW / 2 + 10, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    const c = quote.client || {};
    const lines = [
      c.name || '—',
      c.address || '',
      [c.postalCode, c.city].filter(Boolean).join(' '),
      c.phone ? `Tél : ${c.phone}` : '',
      c.email || '',
    ].filter(Boolean);
    lines.forEach((l, i) => doc.text(l, M, y + i * 13));

    const rlines = [
      quote.moveDate ? `Date d’intervention : ${formatDate(quote.moveDate)}` : '',
      quote.fromAddress ? `Départ : ${quote.fromAddress}` : '',
      quote.toAddress ? `Arrivée : ${quote.toAddress}` : '',
    ].filter(Boolean);
    rlines.forEach((l, i) => doc.text(l, pageW / 2 + 10, y + i * 13));

    y += Math.max(lines.length, rlines.length, 1) * 13 + 16;
  };

  const drawContinuationHeader = () => {
    // Compact header repeated on subsequent pages: small logo, company name,
    // devis number, client name, date.
    const startY = M;
    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, 'PNG', M, startY, 34, 30);
      } catch (err) {
        console.warn('[pdf] logo (continuation) could not be rendered:', err);
      }
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(company.name, M + 42, startY + 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const clientLine = [
      quote.client?.name,
      [quote.client?.postalCode, quote.client?.city].filter(Boolean).join(' '),
    ]
      .filter(Boolean)
      .join(' · ');
    if (clientLine) doc.text(`Client : ${clientLine}`, M + 42, startY + 27);

    // Right side: DEVIS N° + date
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`DEVIS N° ${quote.quoteNumber || ''}`, pageW - M, startY + 14, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(formatDate(quote.createdAt), pageW - M, startY + 27, { align: 'right' });

    y = startY + 38;
    doc.setDrawColor(226, 232, 240);
    doc.line(M, y, pageW - M, y);
    y += 12;
  };

  const ensureSpace = (need) => {
    if (y + need > pageH - 100) {
      doc.addPage();
      y = M;
      drawContinuationHeader();
    }
  };

  const drawTableHead = () => {
    ensureSpace(28);
    doc.setFillColor(15, 23, 42);
    doc.rect(M, y, pageW - 2 * M, 22, 'F');
    doc.setTextColor(248, 250, 252);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('DÉSIGNATION', M + 8, y + 15);
    doc.text('QTÉ', pageW - M - 180, y + 15, { align: 'right' });
    doc.text('PRIX UNIT.', pageW - M - 100, y + 15, { align: 'right' });
    doc.text('TOTAL', pageW - M - 8, y + 15, { align: 'right' });
    y += 22;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
  };

  const drawLine = (label, qty, price) => {
    ensureSpace(20);
    doc.setDrawColor(226, 232, 240);
    doc.line(M, y, pageW - M, y);
    doc.setFontSize(10);
    const total = (Number(qty) || 0) * (Number(price) || 0);
    doc.text(String(label).slice(0, 60), M + 8, y + 14);
    doc.text(String(qty), pageW - M - 180, y + 14, { align: 'right' });
    doc.text(formatCHF(price), pageW - M - 100, y + 14, { align: 'right' });
    doc.text(formatCHF(total), pageW - M - 8, y + 14, { align: 'right' });
    y += 20;
  };

  const drawSectionTitle = (title) => {
    ensureSpace(20);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(title.toUpperCase(), M, y + 10);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    y += 16;
  };

  drawHeader();
  drawClient();

  drawSectionTitle('Prestations');
  drawTableHead();
  (quote.services || []).forEach((s) => drawLine(s.label, s.quantity, s.price));

  const selectedFormulas = (quote.formulas || []).filter((f) => f.selected);
  if (selectedFormulas.length > 0) {
    drawSectionTitle('Formule');
    drawTableHead();
    selectedFormulas.forEach((f) => drawLine(`Formule ${f.label} — ${f.description}`, 1, f.price));
  }

  if ((quote.rooms || []).length > 0) {
    drawSectionTitle('Inventaire par pièce');
    doc.setFontSize(10);
    (quote.rooms || []).forEach((r) => {
      ensureSpace(20);
      doc.setFont('helvetica', 'bold');
      doc.text(`• ${r.name || 'Pièce'}`, M, y + 12);
      doc.text(formatCHF(roomSubtotal(r)), pageW - M - 8, y + 12, { align: 'right' });
      y += 14;
      doc.setFont('helvetica', 'normal');
      (r.furniture || []).forEach((f) => {
        ensureSpace(14);
        const qty = Number(f.quantity) || 1;
        doc.text(`   – ${qty}× ${f.name}`, M + 4, y + 12);
        y += 13;
      });
    });
    y += 4;
  }

  // Totals block
  ensureSpace(120);
  y += 8;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(1);
  doc.line(pageW - M - 240, y, pageW - M, y);
  doc.setLineWidth(0.5);
  y += 8;
  doc.setFontSize(10);

  const rightLabel = (label, value, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(label, pageW - M - 240, y + 12);
    doc.text(formatCHF(value), pageW - M - 8, y + 12, { align: 'right' });
    y += 16;
  };

  rightLabel('Sous-total prestations', totals.servicesHT);
  if (totals.furnitureHT > 0) rightLabel('Sous-total meubles', totals.furnitureHT);
  if (totals.formulaHT > 0) rightLabel('Formule', totals.formulaHT);
  if (totals.discount > 0) rightLabel('Remise', -totals.discount);
  rightLabel('Total HT', totals.totalHT, true);
  rightLabel(`TVA (${totals.tvaRate}%)`, totals.tvaAmount);
  y += 4;
  doc.setFillColor(15, 23, 42);
  doc.rect(pageW - M - 240, y, 240, 26, 'F');
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('TOTAL TTC', pageW - M - 232, y + 17);
  doc.text(formatCHF(totals.totalTTC), pageW - M - 8, y + 17, { align: 'right' });
  y += 32;
  doc.setTextColor(15, 23, 42);
  if (totals.isOverridden) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Total ajusté manuellement.', pageW - M - 8, y, { align: 'right' });
    doc.setTextColor(15, 23, 42);
    y += 12;
  }

  // Notes
  if (quote.notes) {
    ensureSpace(60);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('NOTES', M, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(quote.notes, pageW - 2 * M);
    wrapped.forEach((line) => {
      ensureSpace(14);
      doc.text(line, M, y);
      y += 13;
    });
  }

  // Signature
  ensureSpace(180);
  y += 20;
  doc.setDrawColor(226, 232, 240);
  doc.line(M, y, pageW - M, y);
  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('BON POUR ACCORD', M, y);
  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(
    'Le client reconnaît avoir pris connaissance des conditions générales de vente\nannexées au présent devis et accepte les termes.',
    M,
    y
  );
  y += 26;

  if (quote.signature?.dataUrl) {
    try {
      doc.addImage(quote.signature.dataUrl, 'PNG', M, y, 220, 90);
    } catch (err) {
      console.warn('[pdf] signature image could not be rendered:', err);
    }
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Signé le ${formatDate(quote.signature.signedAt || quote.updatedAt)}`, M, y + 100);
  } else {
    doc.setDrawColor(148, 163, 184);
    doc.setLineDashPattern([2, 2], 0);
    doc.rect(M, y, 220, 90);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Signature du client', M + 6, y + 12);
  }

  // Footer
  const stampCGVMention = 'CGV annexées au présent document.';
  const legalLine = [company.iban && `IBAN ${company.iban}`, company.vatNumber && `N° TVA ${company.vatNumber}`]
    .filter(Boolean)
    .join('  ·  ');
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`${company.name} · ${company.tagline}`, M, pageH - 30);
    if (legalLine) doc.text(legalLine, M, pageH - 20);
    doc.text(stampCGVMention, pageW / 2, pageH - 20, { align: 'center' });
    doc.text(`Page ${i}/${pageCount}`, pageW - M, pageH - 20, { align: 'right' });
  }

  const devisBytes = new Uint8Array(doc.output('arraybuffer'));

  // Merge CGV pages
  try {
    const devisPdf = await PDFDocument.load(devisBytes);
    if (cgvBytes) {
      const cgvPdf = await PDFDocument.load(cgvBytes);
      const copied = await devisPdf.copyPages(cgvPdf, cgvPdf.getPageIndices());
      copied.forEach((p) => devisPdf.addPage(p));
    }
    const finalBytes = await devisPdf.save();
    return new Blob([finalBytes], { type: 'application/pdf' });
  } catch (err) {
    console.warn('[pdf] CGV merge failed, returning devis-only PDF:', err);
    return new Blob([devisBytes], { type: 'application/pdf' });
  }
}

export function pdfFileName(quote) {
  const safe = (quote?.client?.name || 'client').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return `devis-${quote.quoteNumber || 'sans-numero'}-${safe}.pdf`;
}
