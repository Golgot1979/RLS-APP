import { jsPDF } from 'jspdf';
import { COMPANY, computeTotals } from './defaults';
import { formatCHF, formatDate } from './format';

// Draw the PDF for the given quote. Returns a Blob.
export async function buildQuotePDF(quote) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const M = 40; // margin
  let y = M;

  const totals = computeTotals(quote);

  const drawHeader = () => {
    // Left: company block
    doc.setFillColor(15, 23, 42);
    doc.rect(M, y, 46, 46, 'F');
    doc.setFillColor(213, 43, 30);
    doc.rect(M + 8, y + 8, 14, 14, 'F');
    doc.setTextColor(248, 250, 252);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('RLS', M + 34, y + 30, { align: 'right' });

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(COMPANY.name, M + 60, y + 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(COMPANY.tagline, M + 60, y + 32);

    // Right: DEVIS block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text('DEVIS', pageW - M, y + 20, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`N° ${quote.quoteNumber}`, pageW - M, y + 36, { align: 'right' });
    doc.text(`Date : ${formatDate(quote.createdAt)}`, pageW - M, y + 50, { align: 'right' });

    y += 74;
    doc.setDrawColor(226, 232, 240);
    doc.line(M, y, pageW - M, y);
    y += 16;
  };

  const drawClient = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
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

  const ensureSpace = (need) => {
    if (y + need > pageH - 100) {
      doc.addPage();
      y = M;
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
    drawSectionTitle('Inventaire des pièces (à titre indicatif)');
    doc.setFontSize(10);
    (quote.rooms || []).forEach((r) => {
      ensureSpace(16);
      doc.setFont('helvetica', 'bold');
      doc.text(`• ${r.name || 'Pièce'}`, M, y + 12);
      y += 14;
      doc.setFont('helvetica', 'normal');
      (r.furniture || []).forEach((f) => {
        ensureSpace(14);
        const cat = f.category ? ` (${f.category})` : '';
        doc.text(`   – ${f.quantity || 1}× ${f.name}${cat}`, M + 4, y + 12);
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
  ensureSpace(160);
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
  doc.text('Le client reconnaît avoir pris connaissance des CGV et accepte le présent devis.', M, y);
  y += 14;

  if (quote.signature?.dataUrl) {
    try {
      doc.addImage(quote.signature.dataUrl, 'PNG', M, y, 220, 90);
    } catch {
      /* ignore invalid image */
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
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${COMPANY.name} · ${COMPANY.tagline}`,
      M,
      pageH - 24
    );
    doc.text(`Page ${i}/${pageCount}`, pageW - M, pageH - 24, { align: 'right' });
  }

  return doc.output('blob');
}

export function pdfFileName(quote) {
  const safe = (quote?.client?.name || 'client').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  return `devis-${quote.quoteNumber || 'sans-numero'}-${safe}.pdf`;
}
