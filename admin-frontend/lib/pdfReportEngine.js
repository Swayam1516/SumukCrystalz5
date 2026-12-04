/**
 * ============================================================================
 * SUMUK CRYSTALZ 5 — LUXURY PDF & PRINTABLE REPORT ENGINE
 * ============================================================================
 * Generates high-fidelity business reports, customer profiles, order histories,
 * and date-wise financial dossiers with official Sumuk Crystalz5 branding.
 * Uses native vector HTML/CSS print engine with ₹ Indian currency support,
 * automatic pagination, header/footer, and auto-print/download dialog.
 */

// Helper to format currency in Indian numbering system
function formatINR(amount) {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

// Helper to format date in Indian Standard Time (IST)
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

// Common CSS Styles for Luxury PDF Documents
const REPORT_BASE_STYLES = `
  @page {
    size: A4 portrait;
    margin: 14mm 12mm 16mm 12mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    background-color: #ffffff;
    margin: 0;
    padding: 0;
    font-size: 11px;
    line-height: 1.45;
  }
  .report-header {
    border-bottom: 2px solid #b45309;
    padding-bottom: 12px;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }
  .brand-title {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 1px;
    color: #0f172a;
    font-family: Georgia, serif;
    margin: 0;
    text-transform: uppercase;
  }
  .brand-subtitle {
    font-size: 10px;
    color: #b45309;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    margin-top: 2px;
  }
  .brand-address {
    font-size: 9px;
    color: #64748b;
    margin-top: 4px;
    line-height: 1.3;
  }
  .report-meta {
    text-align: right;
    font-size: 10px;
    color: #475569;
  }
  .report-meta-badge {
    display: inline-block;
    padding: 3px 8px;
    background-color: #fef3c7;
    border: 1px solid #fde68a;
    color: #92400e;
    font-weight: 700;
    font-size: 10px;
    border-radius: 4px;
    margin-bottom: 4px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .report-title-bar {
    background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
    color: #ffffff;
    padding: 10px 14px;
    border-radius: 6px;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .report-title {
    font-size: 13px;
    font-weight: 700;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.75px;
    color: #f8fafc;
  }
  .report-period {
    font-size: 11px;
    color: #cbd5e1;
    font-family: monospace;
  }
  .summary-grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
    margin-bottom: 18px;
  }
  .summary-card {
    background-color: #f8fafc;
    border: 1px solid #e2e8f0;
    padding: 8px 10px;
    border-radius: 6px;
    text-align: center;
  }
  .summary-card.highlight {
    background-color: #fffbeb;
    border-color: #fde68a;
  }
  .summary-label {
    font-size: 9px;
    color: #64748b;
    text-transform: uppercase;
    font-weight: 600;
    letter-spacing: 0.4px;
    margin-bottom: 3px;
  }
  .summary-value {
    font-size: 14px;
    font-weight: 800;
    color: #0f172a;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
  }
  .summary-value.gold {
    color: #b45309;
  }
  .summary-value.green {
    color: #059669;
  }
  .summary-value.amber {
    color: #d97706;
  }
  .summary-value.rose {
    color: #e11d48;
  }
  .customer-details-card {
    background-color: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 12px 14px;
    margin-bottom: 16px;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  .detail-group {
    margin-bottom: 4px;
  }
  .detail-label {
    font-size: 9px;
    color: #64748b;
    text-transform: uppercase;
    font-weight: 700;
    letter-spacing: 0.4px;
  }
  .detail-value {
    font-size: 11px;
    color: #0f172a;
    font-weight: 600;
    margin-top: 1px;
  }
  .detail-value.mono {
    font-family: monospace;
    font-size: 10px;
  }
  table.data-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 18px;
    font-size: 10px;
  }
  table.data-table th {
    background-color: #f1f5f9;
    color: #334155;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 9px;
    letter-spacing: 0.5px;
    padding: 8px 6px;
    border-top: 1px solid #cbd5e1;
    border-bottom: 2px solid #94a3b8;
    text-align: left;
  }
  table.data-table td {
    padding: 7px 6px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
  }
  table.data-table tr:nth-child(even) td {
    background-color: #f8fafc;
  }
  table.data-table tr:hover td {
    background-color: #f1f5f9;
  }
  .badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 8.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .badge-paid, .badge-delivered, .badge-active {
    background-color: #ecfdf5;
    color: #065f46;
    border: 1px solid #a7f3d0;
  }
  .badge-pending, .badge-processing, .badge-created {
    background-color: #fffbeb;
    color: #92400e;
    border: 1px solid #fde68a;
  }
  .badge-cancelled, .badge-failed, .badge-inactive {
    background-color: #fff1f2;
    color: #9f1239;
    border: 1px solid #fecdd3;
  }
  .badge-vip {
    background-color: #f5f3ff;
    color: #5b21b6;
    border: 1px solid #ddd6fe;
  }
  .report-footer {
    border-top: 1px solid #e2e8f0;
    padding-top: 8px;
    margin-top: 18px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 9px;
    color: #94a3b8;
  }
  .footer-stamp {
    font-weight: 600;
    color: #b45309;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .print-actions {
    position: fixed;
    top: 16px;
    right: 16px;
    background: #ffffff;
    padding: 8px 12px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    border: 1px solid #cbd5e1;
    z-index: 9999;
    display: flex;
    gap: 8px;
  }
  .print-btn {
    background-color: #b45309;
    color: #ffffff;
    border: none;
    padding: 6px 14px;
    border-radius: 6px;
    font-weight: 700;
    font-size: 12px;
    cursor: pointer;
  }
  .print-btn:hover {
    background-color: #92400e;
  }
  .close-btn {
    background-color: #f1f5f9;
    color: #334155;
    border: 1px solid #cbd5e1;
    padding: 6px 12px;
    border-radius: 6px;
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
  }
  @media print {
    .print-actions { display: none !important; }
    body { padding: 0; }
  }
`;

/**
 * Open printable window and trigger print / PDF save dialog
 */
function openPrintWindow(htmlContent, windowTitle = 'Sumuk Crystalz5 Report') {
  const printWindow = window.open('', '_blank', 'width=950,height=800,menubar=no,toolbar=no,location=no,status=no');
  if (!printWindow) {
    alert('Please allow popups in your browser to view and download the PDF report.');
    return;
  }

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${windowTitle}</title>
      <style>${REPORT_BASE_STYLES}</style>
    </head>
    <body>
      <div class="print-actions">
        <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
        <button class="close-btn" onclick="window.close()">Close</button>
      </div>
      ${htmlContent}
      <script>
        // Auto open print dialog after assets load
        window.onload = function() {
          setTimeout(function() {
            window.focus();
            window.print();
          }, 450);
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

/**
 * MODULE 4A: INDIVIDUAL CUSTOMER REPORT PDF
 */
export function generateCustomerReportPDF(customer, customerOrders = []) {
  if (!customer) return;

  const totalOrders = customerOrders.length;
  const totalSpent = customerOrders.reduce((sum, o) => {
    const status = (o.status || o.payment_status || '').toLowerCase();
    if (!['cancelled', 'failed'].includes(status)) {
      return sum + Number(o.total || o.total_amount || o.subtotal || 0);
    }
    return sum;
  }, 0);

  const successfulOrders = customerOrders.filter((o) => {
    const s = (o.status || o.payment_status || '').toLowerCase();
    return ['paid', 'delivered', 'confirmed', 'completed'].includes(s);
  }).length;

  const pendingOrders = customerOrders.filter((o) => {
    const s = (o.status || o.payment_status || '').toLowerCase();
    return ['pending', 'created', 'processing'].includes(s);
  }).length;

  const avgOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;

  // Extract address
  const addr = customer.shipping_address || customer.address || {};
  const formattedAddress = typeof addr === 'string'
    ? addr
    : [
        addr.line1 || addr.address1 || addr.street,
        addr.line2 || addr.address2,
        addr.city,
        addr.state,
        addr.postalCode || addr.pincode,
        addr.country || 'India',
      ].filter(Boolean).join(', ') || 'Not on file';

  const customerId = customer.id || customer.customer_id || 'CUST-' + Math.floor(1000 + Math.random() * 9000);
  const fullName = customer.full_name || customer.fullName || customer.name || 'Valued Customer';
  const email = customer.email || 'N/A';
  const phone = customer.phone || 'N/A';
  const regDate = formatISTDate(customer.created_at || customer.createdAt);
  const statusBadgeClass = totalSpent > 5000 ? 'badge-vip' : 'badge-active';
  const statusLabel = totalSpent > 5000 ? 'VIP Collector' : 'Active Customer';

  // Order rows
  const orderRowsHtml = customerOrders.length === 0
    ? `<tr><td colspan="7" style="text-align: center; padding: 24px; color: #94a3b8;">No purchase history found for this customer.</td></tr>`
    : customerOrders.map((ord, idx) => {
        const ordId = ord.order_number || ord.orderId || ord.id?.slice(0, 8) || `ORD-${idx + 1}`;
        const ordDate = formatISTDateTime(ord.created_at || ord.createdAt);
        const pStatus = (ord.payment_status || ord.paymentStatus || 'pending').toLowerCase();
        const oStatus = (ord.order_status || ord.status || 'pending').toLowerCase();
        const pMethod = ord.payment_method || ord.paymentMethod || 'Razorpay';
        const finalAmt = Number(ord.total || ord.total_amount || ord.subtotal || 0);

        const items = Array.isArray(ord.items) ? ord.items : [];
        const itemsSummary = items.map((it) => `${it.name || it.product_name || 'Specimen'} (${it.quantity || 1}x ${it.variantLabel ? '• ' + it.variantLabel : ''})`).join('<br/>') || '1 Crystal Specimen';

        const pBadgeClass = pStatus === 'paid' ? 'badge-paid' : pStatus === 'failed' ? 'badge-failed' : 'badge-pending';
        const oBadgeClass = oStatus === 'delivered' ? 'badge-delivered' : oStatus === 'cancelled' ? 'badge-cancelled' : 'badge-processing';

        return `
          <tr>
            <td style="font-family: monospace; font-weight: 700;">#${ordId}</td>
            <td style="white-space: nowrap;">${ordDate}</td>
            <td style="line-height: 1.35;">${itemsSummary}</td>
            <td><span class="badge ${pBadgeClass}">${pStatus}</span><br/><span style="font-size: 8.5px; color: #64748b;">${pMethod}</span></td>
            <td><span class="badge ${oBadgeClass}">${oStatus}</span></td>
            <td style="text-align: right; font-weight: 700; font-family: monospace; color: #b45309;">${formatINR(finalAmt)}</td>
          </tr>
        `;
      }).join('');

  const html = `
    <div class="report-header">
      <div>
        <h1 class="brand-title">Sumuk Crystalz 5</h1>
        <div class="brand-subtitle">Founder Administration &amp; Customer Valuation Dossier</div>
        <div class="brand-address">
          Sacred Gemological Sanctuary • Vedic Consecration Labs • ISO 9001:2015 Registered<br/>
          Bengaluru Sanctuary Hub • Contact: Sumukcrystalz5@gmail.com
        </div>
      </div>
      <div class="report-meta">
        <div class="report-meta-badge">Confidential Customer Profile</div>
        <div><strong>Generated:</strong> ${formatISTDateTime(new Date())}</div>
        <div><strong>Report Ref:</strong> DOSSIER-${customerId.slice(0, 8).toUpperCase()}</div>
      </div>
    </div>

    <div class="report-title-bar">
      <div class="report-title">Customer Dossier: ${fullName}</div>
      <div class="report-period">Customer ID: ${customerId}</div>
    </div>

    <!-- Customer Overview Card -->
    <div class="customer-details-card">
      <div>
        <div class="detail-group">
          <div class="detail-label">Full Name</div>
          <div class="detail-value">${fullName}</div>
        </div>
        <div class="detail-group">
          <div class="detail-label">Email Address</div>
          <div class="detail-value">${email}</div>
        </div>
        <div class="detail-group">
          <div class="detail-label">Phone Number</div>
          <div class="detail-value">${phone}</div>
        </div>
        <div class="detail-group">
          <div class="detail-label">Registration Date</div>
          <div class="detail-value">${regDate}</div>
        </div>
      </div>
      <div>
        <div class="detail-group">
          <div class="detail-label">Customer Standing</div>
          <div class="detail-value"><span class="badge ${statusBadgeClass}">${statusLabel}</span></div>
        </div>
        <div class="detail-group">
          <div class="detail-label">Shipping Address</div>
          <div class="detail-value" style="line-height: 1.35;">${formattedAddress}</div>
        </div>
        <div class="detail-group">
          <div class="detail-label">Billing Address</div>
          <div class="detail-value" style="color: #64748b;">Same as Shipping Address</div>
        </div>
      </div>
    </div>

    <!-- Executive Financial Metrics -->
    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-label">Total Orders</div>
        <div class="summary-value">${totalOrders}</div>
      </div>
      <div class="summary-card highlight">
        <div class="summary-label">Total Spent</div>
        <div class="summary-value gold">${formatINR(totalSpent)}</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Avg Order Value</div>
        <div class="summary-value">${formatINR(avgOrderValue)}</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Successful Orders</div>
        <div class="summary-value green">${successfulOrders}</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Pending / Processing</div>
        <div class="summary-value amber">${pendingOrders}</div>
      </div>
    </div>

    <!-- Order History Table -->
    <div style="margin-top: 10px; margin-bottom: 6px; font-weight: 700; font-size: 11px; text-transform: uppercase; color: #334155;">
      Customer Order History (${customerOrders.length} Records)
    </div>
    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 14%;">Order ID</th>
          <th style="width: 16%;">Date &amp; Time (IST)</th>
          <th style="width: 38%;">Specimens &amp; Variants</th>
          <th style="width: 12%;">Payment</th>
          <th style="width: 10%;">Fulfillment</th>
          <th style="width: 10%; text-align: right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${orderRowsHtml}
      </tbody>
    </table>

    <div class="report-footer">
      <div>This is a system-generated customer dossier issued from the Sumuk Crystalz 5 Founder Administration Portal.</div>
      <div class="footer-stamp">Sumuk Crystalz 5 • Consecrated Crystal Sanctuary</div>
    </div>
  `;

  openPrintWindow(html, `Customer_Report_${fullName.replace(/[^a-zA-Z0-9]/g, '_')}`);
}

/**
 * MODULE 4B: DATE-WISE ORDERS REPORT PDF
 */
export function generateDateWiseReportPDF(orders = [], { startDate, endDate, datePreset = 'Custom Range' } = {}) {
  const filteredOrders = orders;
  const totalOrders = filteredOrders.length;

  let totalRevenue = 0;
  let successfulPayments = 0;
  let pendingPayments = 0;
  let cancelledOrders = 0;

  filteredOrders.forEach((o) => {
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

  const periodLabel = startDate && endDate
    ? `${formatISTDate(startDate)} — ${formatISTDate(endDate)}`
    : datePreset;

  const orderRowsHtml = filteredOrders.length === 0
    ? `<tr><td colspan="7" style="text-align: center; padding: 28px; color: #94a3b8;">No orders recorded for the selected date range (${periodLabel}).</td></tr>`
    : filteredOrders.map((ord, idx) => {
        const ordId = ord.order_number || ord.orderId || ord.id?.slice(0, 8) || `ORD-${idx + 1}`;
        const ordDate = formatISTDateTime(ord.created_at || ord.createdAt);
        const buyer = ord.buyer_name || ord.buyerName || 'Valued Customer';
        const email = ord.buyer_email || ord.buyerEmail || 'N/A';
        const pStatus = (ord.payment_status || ord.paymentStatus || 'pending').toLowerCase();
        const oStatus = (ord.order_status || ord.status || 'pending').toLowerCase();
        const pMethod = ord.payment_method || ord.paymentMethod || 'Razorpay';
        const finalAmt = Number(ord.total || ord.total_amount || ord.subtotal || 0);

        const items = Array.isArray(ord.items) ? ord.items : [];
        const itemsSummary = items.map((it) => `${it.name || it.product_name || 'Specimen'} (${it.quantity || 1}x)`).join(', ') || '1 Crystal Specimen';

        const pBadgeClass = pStatus === 'paid' ? 'badge-paid' : pStatus === 'failed' ? 'badge-failed' : 'badge-pending';
        const oBadgeClass = oStatus === 'delivered' ? 'badge-delivered' : oStatus === 'cancelled' ? 'badge-cancelled' : 'badge-processing';

        return `
          <tr>
            <td style="font-family: monospace; font-weight: 700;">#${ordId}</td>
            <td style="white-space: nowrap;">${ordDate}</td>
            <td><strong>${buyer}</strong><br/><span style="color: #64748b; font-size: 8.5px;">${email}</span></td>
            <td style="font-size: 9px; line-height: 1.3;">${itemsSummary}</td>
            <td><span class="badge ${pBadgeClass}">${pStatus}</span><br/><span style="font-size: 8.5px; color: #64748b;">${pMethod}</span></td>
            <td><span class="badge ${oBadgeClass}">${oStatus}</span></td>
            <td style="text-align: right; font-weight: 700; font-family: monospace; color: #b45309;">${formatINR(finalAmt)}</td>
          </tr>
        `;
      }).join('');

  const html = `
    <div class="report-header">
      <div>
        <h1 class="brand-title">Sumuk Crystalz 5</h1>
        <div class="brand-subtitle">Periodic Financial Ledger &amp; Order Audit Report</div>
        <div class="brand-address">
          Sacred Gemological Sanctuary • Vedic Consecration Labs • ISO 9001:2015 Registered<br/>
          Bengaluru Sanctuary Hub • Contact: Sumukcrystalz5@gmail.com
        </div>
      </div>
      <div class="report-meta">
        <div class="report-meta-badge">Financial Audit Document</div>
        <div><strong>Generated:</strong> ${formatISTDateTime(new Date())}</div>
        <div><strong>Timezone:</strong> Asia/Kolkata (IST)</div>
      </div>
    </div>

    <div class="report-title-bar">
      <div class="report-title">Date-Wise Order Report: ${datePreset}</div>
      <div class="report-period">Period: ${periodLabel}</div>
    </div>

    <!-- Executive Metrics Strip -->
    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-label">Total Orders</div>
        <div class="summary-value">${totalOrders}</div>
      </div>
      <div class="summary-card highlight">
        <div class="summary-label">Total Revenue</div>
        <div class="summary-value gold">${formatINR(totalRevenue)}</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Paid Orders</div>
        <div class="summary-value green">${successfulPayments}</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Pending Orders</div>
        <div class="summary-value amber">${pendingPayments}</div>
      </div>
      <div class="summary-card">
        <div class="summary-label">Cancelled / Failed</div>
        <div class="summary-value rose">${cancelledOrders}</div>
      </div>
    </div>

    <!-- Order Ledger Table -->
    <table class="data-table">
      <thead>
        <tr>
          <th style="width: 14%;">Order ID</th>
          <th style="width: 14%;">Date &amp; Time (IST)</th>
          <th style="width: 20%;">Customer Info</th>
          <th style="width: 26%;">Items Summary</th>
          <th style="width: 9%;">Payment</th>
          <th style="width: 8%;">Status</th>
          <th style="width: 9%; text-align: right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${orderRowsHtml}
      </tbody>
    </table>

    <!-- Final Reconciliation Block -->
    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 14px; margin-top: 14px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <div style="font-weight: 700; font-size: 11px; text-transform: uppercase; color: #0f172a;">Periodic Reconciliation Summary</div>
        <div style="font-size: 9px; color: #64748b;">Includes all confirmed, pending, and fulfilled orders during ${periodLabel}.</div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 10px; color: #64748b; text-transform: uppercase;">Net Settled Revenue</div>
        <div style="font-size: 16px; font-weight: 800; color: #b45309; font-family: monospace;">${formatINR(totalRevenue)}</div>
      </div>
    </div>

    <div class="report-footer">
      <div>Official financial and fulfillment audit statement from the Sumuk Crystalz 5 Admin Portal.</div>
      <div class="footer-stamp">Sumuk Crystalz 5 • Consecrated Crystal Sanctuary</div>
    </div>
  `;

  openPrintWindow(html, `Orders_Report_${(periodLabel || 'all').replace(/[^a-zA-Z0-9]/g, '_')}`);
}

/**
 * MODULE 4C: ALL ORDERS MASTER REPORT PDF
 */
export function generateAllOrdersReportPDF(orders = []) {
  generateDateWiseReportPDF(orders, {
    startDate: null,
    endDate: null,
    datePreset: 'All Orders Historical Ledger',
  });
}

