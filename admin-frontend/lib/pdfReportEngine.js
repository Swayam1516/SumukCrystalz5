/**
 * ============================================================================
 * SUMUK CRYSTALZ 5 — REAL PDF GENERATOR ENGINE (jsPDF + jspdf-autotable)
 * ============================================================================
 * Generates & downloads real multi-page vector `.pdf` files directly on click
 * without relying on browser popups or window.print() dialogs.
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

// Format INR using ASCII-safe "Rs." prefix so standard PDF fonts never garble ₹ glyphs
function formatINRForPdf(amount) {
  const num = Number(amount || 0);
  return 'Rs. ' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function formatISTDate(dateInput) {
  if (!dateInput) return 'N/A';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return d.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch (_) {
    return String(dateInput);
  }
}

function formatISTDateTime(dateInput) {
  if (!dateInput) return 'N/A';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch (_) {
    return String(dateInput);
  }
}

function addPdfBrandingHeader(doc, reportTitle, periodText, rightMetaLines = []) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top gold accent rule
  doc.setFillColor(180, 83, 9);
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Brand title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('SUMUK CRYSTALZ 5', 14, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(180, 83, 9);
  doc.text('SACRED GEMOLOGICAL SANCTUARY & VEDIC CONSECRATION LABS', 14, 21.5);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Admin Audit & Financial Report  |  Contact: sumukcrystalz5@gmail.com', 14, 26.5);

  // Right meta block
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  rightMetaLines.forEach((line, idx) => {
    doc.text(line, pageWidth - 14, 15 + idx * 4.5, { align: 'right' });
  });

  // Divider line
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.5);
  doc.line(14, 30, pageWidth - 14, 30);

  // Report title bar
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 34, pageWidth - 28, 12, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(reportTitle, 18, 41.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(periodText, pageWidth - 18, 41.5, { align: 'right' });

  return 52;
}

function drawSummaryStrip(doc, startY, cards = []) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const usableWidth = pageWidth - 28;
  const gap = 3;
  const cardWidth = (usableWidth - gap * (cards.length - 1)) / cards.length;

  cards.forEach((card, i) => {
    const x = 14 + i * (cardWidth + gap);
    if (card.highlight) {
      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(245, 158, 11);
    } else {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
    }
    doc.roundedRect(x, startY, cardWidth, 16, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(String(card.label || '').toUpperCase(), x + 3, startY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    if (card.color === 'amber') doc.setTextColor(180, 83, 9);
    else if (card.color === 'green') doc.setTextColor(4, 120, 87);
    else if (card.color === 'rose') doc.setTextColor(190, 18, 60);
    else doc.setTextColor(15, 23, 42);

    doc.text(String(card.value ?? ''), x + 3, startY + 12.5);
  });

  return startY + 22;
}

function finalizePdfFooters(doc, footerNote) {
  const pageCount = doc.internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(footerNote, 14, pageHeight - 8);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
  }
}

/**
 * MODULE 4A: INDIVIDUAL CUSTOMER REPORT PDF (Direct Download)
 */
export function generateCustomerReportPDF(customer, customerOrders = []) {
  if (!customer) return;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const customerId = String(customer.id || customer.customer_id || 'CUST-0001');
  const fullName = customer.full_name || customer.fullName || customer.name || 'Valued Customer';
  const email = customer.email || 'N/A';
  const phone = customer.phone || 'N/A';
  const regDate = formatISTDate(customer.created_at || customer.createdAt);

  const totalOrders = customerOrders.length;
  const totalSpent = customerOrders.reduce((sum, o) => {
    const status = (o.status || o.payment_status || '').toLowerCase();
    if (!['cancelled', 'failed'].includes(status)) {
      return sum + Number(o.total || o.total_amount || o.subtotal || 0);
    }
    return sum;
  }, 0);

  const successfulOrders = customerOrders.filter((o) =>
    ['paid', 'delivered', 'confirmed', 'completed'].includes((o.status || o.payment_status || '').toLowerCase())
  ).length;
  const pendingOrders = customerOrders.filter((o) =>
    ['pending', 'created', 'processing'].includes((o.status || o.payment_status || '').toLowerCase())
  ).length;
  const avgOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;

  const addr = customer.shipping_address || customer.address || {};
  const formattedAddress =
    typeof addr === 'string'
      ? addr
      : [
          addr.line1 || addr.address1 || addr.street,
          addr.line2 || addr.address2,
          addr.city,
          addr.state,
          addr.postalCode || addr.pincode,
          addr.country || 'India',
        ]
          .filter(Boolean)
          .join(', ') || 'Not on file';

  let cursorY = addPdfBrandingHeader(
    doc,
    `Customer Dossier: ${fullName}`,
    `Customer ID: ${customerId.slice(0, 18)}`,
    [
      `Generated: ${formatISTDateTime(new Date())}`,
      `Timezone: Asia/Kolkata (IST)`,
      `Standing: ${totalSpent > 5000 ? 'VIP Collector' : 'Active Customer'}`,
    ]
  );

  // Customer info box
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, cursorY, pageWidth - 28, 28, 2, 2, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('FULL NAME:', 18, cursorY + 7);
  doc.text('EMAIL ADDRESS:', 18, cursorY + 13);
  doc.text('PHONE NUMBER:', 18, cursorY + 19);
  doc.text('REGISTERED:', 18, cursorY + 25);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(fullName, 50, cursorY + 7);
  doc.text(email, 50, cursorY + 13);
  doc.text(phone, 50, cursorY + 19);
  doc.text(regDate, 50, cursorY + 25);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('SHIPPING ADDRESS:', 108, cursorY + 7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const addrLines = doc.splitTextToSize(formattedAddress, pageWidth - 126);
  doc.text(addrLines.slice(0, 3), 108, cursorY + 13);

  cursorY += 34;

  cursorY = drawSummaryStrip(doc, cursorY, [
    { label: 'Total Orders', value: totalOrders },
    { label: 'Total Spent', value: formatINRForPdf(totalSpent), color: 'amber', highlight: true },
    { label: 'Avg Order Value', value: formatINRForPdf(avgOrderValue) },
    { label: 'Successful', value: successfulOrders, color: 'green' },
    { label: 'Pending', value: pendingOrders, color: 'amber' },
  ]);

  const rows =
    customerOrders.length === 0
      ? [['—', '—', 'No purchase history recorded for this customer.', '—', '—', 'Rs. 0']]
      : customerOrders.map((ord, idx) => {
          const ordId = ord.order_number || ord.orderId || ord.id?.slice(0, 8) || `ORD-${idx + 1}`;
          const ordDate = formatISTDateTime(ord.created_at || ord.createdAt);
          const pStatus = (ord.payment_status || ord.paymentStatus || 'pending').toUpperCase();
          const oStatus = (ord.order_status || ord.status || 'pending').toUpperCase();
          const pMethod = String(ord.payment_method || ord.paymentMethod || 'Razorpay').toUpperCase();
          const finalAmt = Number(ord.total || ord.total_amount || ord.subtotal || 0);
          const items = Array.isArray(ord.items) ? ord.items : [];
          const itemsSummary =
            items
              .map(
                (it) =>
                  `${it.name || it.product_name || 'Specimen'} (${it.quantity || 1}x${
                    it.variantLabel ? ' - ' + it.variantLabel : ''
                  })`
              )
              .join('\n') || '1 Crystal Specimen';

          return [`#${ordId}`, ordDate, itemsSummary, `${pStatus} (${pMethod})`, oStatus, formatINRForPdf(finalAmt)];
        });

  autoTable(doc, {
    startY: cursorY,
    head: [['Order ID', 'Date & Time (IST)', 'Specimens & Variants', 'Payment', 'Fulfillment', 'Amount']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59], valign: 'middle' },
    headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: 'bold', fontSize: 7.5 },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 32 },
      2: { cellWidth: 56 },
      3: { cellWidth: 28 },
      4: { cellWidth: 22 },
      5: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14, bottom: 18 },
  });

  finalizePdfFooters(doc, 'Sumuk Crystalz 5 • Customer Valuation & Order History Dossier');
  const safeName = fullName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Sumuk_Customer_Report_${safeName}.pdf`);
}

/**
 * MODULE 4B: DATE-WISE ORDERS REPORT PDF (Direct Download)
 */
export function generateDateWiseReportPDF(
  orders = [],
  { startDate, endDate, datePreset = 'Custom Range' } = {}
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const totalOrders = orders.length;

  let totalRevenue = 0;
  let successfulPayments = 0;
  let pendingPayments = 0;
  let cancelledOrders = 0;

  orders.forEach((o) => {
    const pStatus = (o.payment_status || o.paymentStatus || '').toLowerCase();
    const oStatus = (o.status || o.order_status || '').toLowerCase();
    const amt = Number(o.total || o.total_amount || o.subtotal || 0);

    if (pStatus === 'paid' || oStatus === 'delivered' || oStatus === 'confirmed') {
      totalRevenue += amt;
      successfulPayments++;
    } else if (['cancelled', 'failed', 'refunded'].includes(oStatus) || pStatus === 'failed') {
      cancelledOrders++;
    } else {
      pendingPayments++;
    }
  });

  const periodLabel =
    startDate && endDate ? `${formatISTDate(startDate)} to ${formatISTDate(endDate)}` : datePreset;

  let cursorY = addPdfBrandingHeader(
    doc,
    `Orders Audit Report: ${datePreset}`,
    `Period: ${periodLabel}`,
    [`Generated: ${formatISTDateTime(new Date())}`, `Timezone: Asia/Kolkata (IST)`]
  );

  cursorY = drawSummaryStrip(doc, cursorY, [
    { label: 'Total Orders', value: totalOrders },
    { label: 'Settled Revenue', value: formatINRForPdf(totalRevenue), color: 'amber', highlight: true },
    { label: 'Paid / Confirmed', value: successfulPayments, color: 'green' },
    { label: 'Pending', value: pendingPayments, color: 'amber' },
    { label: 'Cancelled / Failed', value: cancelledOrders, color: 'rose' },
  ]);

  const rows =
    orders.length === 0
      ? [['—', '—', `No orders recorded for ${periodLabel}.`, '—', '—', '—', 'Rs. 0']]
      : orders.map((ord, idx) => {
          const ordId = ord.order_number || ord.orderId || ord.id?.slice(0, 8) || `ORD-${idx + 1}`;
          const ordDate = formatISTDateTime(ord.created_at || ord.createdAt);
          const buyer = ord.buyer_name || ord.buyerName || 'Valued Customer';
          const email = ord.buyer_email || ord.buyerEmail || '';
          const pStatus = (ord.payment_status || ord.paymentStatus || 'pending').toUpperCase();
          const oStatus = (ord.order_status || ord.status || 'pending').toUpperCase();
          const pMethod = String(ord.payment_method || ord.paymentMethod || 'Razorpay').toUpperCase();
          const finalAmt = Number(ord.total || ord.total_amount || ord.subtotal || 0);
          const items = Array.isArray(ord.items) ? ord.items : [];
          const itemsSummary =
            items.map((it) => `${it.name || it.product_name || 'Specimen'} (${it.quantity || 1}x)`).join(', ') ||
            '1 Crystal Specimen';

          return [
            `#${ordId}`,
            ordDate,
            email ? `${buyer}\n${email}` : buyer,
            itemsSummary,
            `${pStatus} (${pMethod})`,
            oStatus,
            formatINRForPdf(finalAmt),
          ];
        });

  autoTable(doc, {
    startY: cursorY,
    head: [['Order ID', 'Date & Time (IST)', 'Customer', 'Items Summary', 'Payment', 'Status', 'Amount']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2.2, textColor: [30, 41, 59], valign: 'middle' },
    headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: 'bold', fontSize: 7.5 },
    columnStyles: {
      0: { cellWidth: 23, fontStyle: 'bold' },
      1: { cellWidth: 29 },
      2: { cellWidth: 34 },
      3: { cellWidth: 40 },
      4: { cellWidth: 23 },
      5: { cellWidth: 18 },
      6: { cellWidth: 19, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14, bottom: 18 },
  });

  finalizePdfFooters(doc, `Sumuk Crystalz 5 • Financial & Fulfillment Audit (${periodLabel})`);
  const safePeriod = String(datePreset || 'Orders').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Sumuk_Orders_Report_${safePeriod}.pdf`);
}

/**
 * MODULE 4C: ALL ORDERS MASTER REPORT PDF (Direct Download)
 */
export function generateAllOrdersReportPDF(orders = []) {
  generateDateWiseReportPDF(orders, {
    startDate: null,
    endDate: null,
    datePreset: 'All Orders Historical Ledger',
  });
}
