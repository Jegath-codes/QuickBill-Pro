/* ==================== STATE & STORAGE ==================== */
const STORAGE_KEYS = {
  SHOP: 'qb_pro_shop',
  PRODUCTS: 'qb_pro_products',
  BILLS: 'qb_pro_bills',
  DARK: 'qb_pro_dark',
  SETUP: 'qb_pro_setup_done'
};

let shop = JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOP)) || {
  name: 'QuickBill Pro',
  tagline: 'Quality Products & Services',
  phone: '',
  address: '',
  gstin: '',
  upiId: '',
  prefix: 'QB',
  themeColor: '#2563eb',
  logo: '',
  nextNumber: 1
};

let products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS)) || [];
let bills = JSON.parse(localStorage.getItem(STORAGE_KEYS.BILLS)) || [];

let currentDocType = 'TAX INVOICE';
let currentCrmFilter = 'pending';
let currentHistoryFilter = 'all';
let activePreviewBill = null;
let activeCrmBillId = null;
let hasSignature = false;

let salesChartInstance = null;
let paymentChartInstance = null;
let productChartInstance = null;

/* ==================== INITIALIZATION ==================== */
document.addEventListener('DOMContentLoaded', () => {
  applyThemeColor(shop.themeColor || '#2563eb');
  if (localStorage.getItem(STORAGE_KEYS.DARK) === 'true') {
    document.body.classList.add('dark');
    document.getElementById('btnDarkMode').innerHTML = '<i class="ri-sun-line"></i>';
  }

  initNavigation();
  initBillingForm();
  initSignaturePad();
  initProductsModule();
  initCrmModule();
  initSettingsModule();
  initSetupWizard();

  renderAll();

  if (!localStorage.getItem(STORAGE_KEYS.SETUP) && bills.length === 0) {
    document.getElementById('modalSetup').classList.remove('hidden');
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});

function saveData() {
  localStorage.setItem(STORAGE_KEYS.SHOP, JSON.stringify(shop));
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
}

function renderAll() {
  renderShopHeader();
  populateShopForm();
  renderQuickProductSelect();
  renderProductsList();
  renderAnalyticsDashboard();
  renderCrmList();
  renderHistoryList();
}

/* ==================== UTILITIES ==================== */
function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMoney(num) {
  return '₹' + Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}

window.closeModal = function (id) {
  document.getElementById(id).classList.add('hidden');
};

function numberToIndianWords(num) {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return 'Zero Rupees Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function twoDigits(val) {
    if (val < 20) return ones[val];
    return tens[Math.floor(val / 10)] + (val % 10 ? ' ' + ones[val % 10] : '');
  }
  function threeDigits(val) {
    const h = Math.floor(val / 100);
    const rem = val % 100;
    return (h ? ones[h] + ' Hundred ' : '') + (rem ? twoDigits(rem) : '');
  }

  let res = '';
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  if (crore) res += twoDigits(crore) + ' Crore ';
  if (lakh) res += twoDigits(lakh) + ' Lakh ';
  if (thousand) res += twoDigits(thousand) + ' Thousand ';
  if (rest) res += threeDigits(rest);

  return res.trim() + ' Rupees Only';
}

/* ==================== NAVIGATION & THEME ==================== */
window.switchTab = function (tabId) {
  document.querySelectorAll('.tab-view').forEach((el) => el.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.target === tabId);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (tabId === 'tab-analytics') renderAnalyticsDashboard();
};

function initNavigation() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.target));
  });

  document.getElementById('btnDarkMode').addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    localStorage.setItem(STORAGE_KEYS.DARK, isDark);
    document.getElementById('btnDarkMode').innerHTML = isDark
      ? '<i class="ri-sun-line"></i>'
      : '<i class="ri-moon-line"></i>';
    renderAnalyticsDashboard();
  });

  document.getElementById('btnOpenShopSetup').addEventListener('click', () => {
    switchTab('tab-settings');
    document.querySelector('#settingsSubSwitch [data-sub="shop"]').click();
  });
}

function applyThemeColor(color) {
  document.documentElement.style.setProperty('--primary', color);
  document.getElementById('metaThemeColor').setAttribute('content', color);
  document.querySelectorAll('#themeSwatches .swatch').forEach((sw) => {
    sw.classList.toggle('active', sw.dataset.color === color);
  });
}

function renderShopHeader() {
  document.getElementById('headerShopName').textContent = shop.name || 'QuickBill Pro';
  document.getElementById('headerTagline').textContent = shop.tagline || 'Billing • Data Analytics • CRM';
  const logoImg = document.getElementById('headerLogo');
  const logoIcon = document.getElementById('headerLogoPlaceholder');
  if (shop.logo) {
    logoImg.src = shop.logo;
    logoImg.classList.remove('hidden');
    logoIcon.classList.add('hidden');
  } else {
    logoImg.classList.add('hidden');
    logoIcon.classList.remove('hidden');
  }
}

/* ==================== BILLING & INVOICE ENGINE ==================== */
function generateNextBillNo() {
  const prefix = (shop.prefix || 'QB').toUpperCase();
  const num = String(shop.nextNumber || bills.length + 1).padStart(3, '0');
  return `${prefix}-${num}`;
}

function initBillingForm() {
  document.getElementById('billNumber').value = generateNextBillNo();
  document.getElementById('billDate').value = todayStr();

  document.querySelectorAll('#docTypeSegment .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#docTypeSegment .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentDocType = btn.dataset.type;
    });
  });

  document.getElementById('btnAddItemRow').addEventListener('click', () => addItemRow());
  document.getElementById('quickProductSelect').addEventListener('change', (e) => {
    const idx = e.target.value;
    if (idx !== '' && products[idx]) {
      const p = products[idx];
      addItemRow(p.name, 1, p.price);
      e.target.value = '';
    }
  });

  ['billDiscount', 'billDiscountType', 'billGstRate'].forEach((id) => {
    document.getElementById(id).addEventListener('input', calculateBillTotals);
  });

  document.getElementById('billPaymentStatus').addEventListener('change', (e) => {
    document.getElementById('partialPaidGroup').classList.toggle('hidden', e.target.value !== 'Partial');
  });

  document.getElementById('btnSaveOnly').addEventListener('click', () => saveCurrentBill(false));
  document.getElementById('btnPreviewBill').addEventListener('click', () => saveCurrentBill(true));

  document.getElementById('btnDownloadPdf').addEventListener('click', downloadCurrentPdf);
  document.getElementById('btnShareWhatsapp').addEventListener('click', sharePreviewOnWhatsapp);

  addItemRow();
}

function addItemRow(name = '', qty = 1, rate = '') {
  const container = document.getElementById('billItemsContainer');
  const row = document.createElement('div');
  row.className = 'bill-item-card';
  row.innerHTML = `
    <div class="bill-item-top">
      <input type="text" class="item-name" placeholder="Item / Service name" value="${escapeHtml(name)}" />
      <button type="button" class="btn-del-row" title="Remove"><i class="ri-delete-bin-line"></i></button>
    </div>
    <div class="bill-item-bottom">
      <input type="number" class="item-qty" placeholder="Qty" value="${qty}" min="1" />
      <input type="number" class="item-rate" placeholder="Rate ₹" value="${rate}" min="0" />
      <span class="item-line-total">₹0</span>
    </div>
  `;

  row.querySelector('.btn-del-row').addEventListener('click', () => {
    if (container.children.length > 1) {
      row.remove();
      calculateBillTotals();
    } else {
      showToast('At least 1 item is required');
    }
  });

  row.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', calculateBillTotals));
  container.appendChild(row);
  calculateBillTotals();
}

function getFormItems() {
  const rows = document.querySelectorAll('#billItemsContainer .bill-item-card');
  const items = [];
  rows.forEach((row) => {
    const name = row.querySelector('.item-name').value.trim();
    const qty = Number(row.querySelector('.item-qty').value) || 0;
    const rate = Number(row.querySelector('.item-rate').value) || 0;
    const lineTotal = qty * rate;
    row.querySelector('.item-line-total').textContent = '₹' + lineTotal.toFixed(0);
    if (name && qty > 0) {
      items.push({ name, qty, rate, total: lineTotal });
    }
  });
  return items;
}

function calculateBillTotals() {
  const items = getFormItems();
  const subtotal = items.reduce((sum, it) => sum + it.total, 0);

  const discVal = Number(document.getElementById('billDiscount').value) || 0;
  const discType = document.getElementById('billDiscountType').value;
  let discountAmt = discType === 'percent' ? (subtotal * discVal) / 100 : discVal;
  if (discountAmt > subtotal) discountAmt = subtotal;

  const taxable = subtotal - discountAmt;
  const gstRate = Number(document.getElementById('billGstRate').value) || 0;
  const gstAmt = (taxable * gstRate) / 100;
  const grandTotal = taxable + gstAmt;

  document.getElementById('liveSubtotal').textContent = formatMoney(subtotal);
  document.getElementById('liveDiscount').textContent = '-' + formatMoney(discountAmt);
  document.getElementById('liveGst').textContent = formatMoney(gstAmt);
  document.getElementById('liveGrandTotal').textContent = formatMoney(grandTotal);
  document.getElementById('liveAmountWords').textContent = numberToIndianWords(grandTotal);

  return { items, subtotal, discountAmt, gstRate, gstAmt, grandTotal };
}

function saveCurrentBill(openPreview) {
  const custName = document.getElementById('custName').value.trim();
  if (!custName) {
    showToast('Please enter Customer Name');
    document.getElementById('custName').focus();
    return;
  }

  const calc = calculateBillTotals();
  if (calc.items.length === 0) {
    showToast('Add at least 1 valid item');
    return;
  }

  const payStatus = document.getElementById('billPaymentStatus').value;
  let paidAmount = 0;
  if (payStatus.startsWith('Paid')) paidAmount = calc.grandTotal;
  else if (payStatus === 'Partial') paidAmount = Number(document.getElementById('billPaidAmount').value) || 0;

  if (paidAmount > calc.grandTotal) paidAmount = calc.grandTotal;
  const balance = Math.max(0, calc.grandTotal - paidAmount);

  const canvas = document.getElementById('sigCanvas');
  const signatureData = hasSignature ? canvas.toDataURL('image/png') : '';

  const bill = {
    id: Date.now().toString(),
    docType: currentDocType,
    billNumber: document.getElementById('billNumber').value.trim() || generateNextBillNo(),
    date: document.getElementById('billDate').value || todayStr(),
    customerName: custName,
    customerPhone: document.getElementById('custPhone').value.trim(),
    customerEmail: document.getElementById('custEmail').value.trim(),
    items: calc.items,
    subtotal: calc.subtotal,
    discount: calc.discountAmt,
    gstRate: calc.gstRate,
    gstAmount: calc.gstAmt,
    grandTotal: calc.grandTotal,
    paymentStatus: currentDocType === 'QUOTATION' ? 'Quotation' : payStatus,
    paidAmount,
    balance,
    notes: document.getElementById('billNotes').value.trim(),
    signature: signatureData,
    callOutcome: '',
    followupDate: '',
    callNotes: ''
  };

  bills.unshift(bill);
  shop.nextNumber = (shop.nextNumber || bills.length) + 1;
  saveData();
  renderAll();
  resetBillingForm();
  showToast(`${bill.docType} ${bill.billNumber} Saved!`);

  if (openPreview) {
    openBillPreview(bill);
  }
}

function resetBillingForm() {
  document.getElementById('billNumber').value = generateNextBillNo();
  document.getElementById('billDate').value = todayStr();
  document.getElementById('custName').value = '';
  document.getElementById('custPhone').value = '';
  document.getElementById('custEmail').value = '';
  document.getElementById('billDiscount').value = '0';
  document.getElementById('billGstRate').value = '0';
  document.getElementById('billPaymentStatus').value = 'Paid - UPI';
  document.getElementById('partialPaidGroup').classList.add('hidden');
  document.getElementById('billPaidAmount').value = '0';
  document.getElementById('billItemsContainer').innerHTML = '';
  addItemRow();
  clearSignaturePad();
}

/* ==================== SIGNATURE PAD ==================== */
function initSignaturePad() {
  const canvas = document.getElementById('sigCanvas');
  const ctx = canvas.getContext('2d');
  let drawing = false;

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    return {
      x: (touch.clientX - rect.left) * (canvas.width / (rect.width || canvas.width)),
      y: (touch.clientY - rect.top) * (canvas.height / (rect.height || canvas.height))
    };
  }

  function start(e) {
    drawing = true;
    hasSignature = true;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  }

  function move(e) {
    if (!drawing) return;
    e.preventDefault();
    const p = getPos(e);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function stop() { drawing = false; }

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', stop);

  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', stop);

  document.getElementById('btnClearSig').addEventListener('click', clearSignaturePad);
}

function clearSignaturePad() {
  const canvas = document.getElementById('sigCanvas');
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  hasSignature = false;
}

/* ==================== PDF INVOICE PREVIEW & QR ==================== */
window.openBillPreviewById = function (id) {
  const bill = bills.find((b) => b.id === id);
  if (bill) openBillPreview(bill);
};

function openBillPreview(bill) {
  activePreviewBill = bill;
  const area = document.getElementById('invoicePrintableArea');
  const halfGst = (bill.gstAmount / 2).toFixed(2);
  const halfRate = (bill.gstRate / 2);

  const itemsRows = bill.items.map((it, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${escapeHtml(it.name)}</strong></td>
      <td>${it.qty}</td>
      <td>₹${Number(it.rate).toFixed(2)}</td>
      <td style="text-align:right">₹${Number(it.total).toFixed(2)}</td>
    </tr>
  `).join('');

  area.innerHTML = `
    <div class="inv-header">
      <div class="inv-shop-block">
        ${shop.logo ? `<img src="${shop.logo}" class="inv-shop-logo" />` : ''}
        <div>
          <div class="inv-shop-name">${escapeHtml(shop.name || 'QuickBill Pro')}</div>
          ${shop.address ? `<div>${escapeHtml(shop.address)}</div>` : ''}
          ${shop.phone ? `<div>Ph: ${escapeHtml(shop.phone)}</div>` : ''}
          ${shop.gstin ? `<div>GSTIN: <strong>${escapeHtml(shop.gstin)}</strong></div>` : ''}
        </div>
      </div>
      <div style="text-align:right">
        <span class="inv-title-badge">${escapeHtml(bill.docType)}</span>
        <div><strong>#${escapeHtml(bill.billNumber)}</strong></div>
        <div>Date: ${escapeHtml(bill.date)}</div>
      </div>
    </div>

    <div class="inv-meta">
      <div>
        <div style="color:#64748b;font-size:10px;font-weight:700">BILL TO:</div>
        <strong>${escapeHtml(bill.customerName)}</strong>
        ${bill.customerPhone ? `<div>Ph: ${escapeHtml(bill.customerPhone)}</div>` : ''}
        ${bill.customerEmail ? `<div>${escapeHtml(bill.customerEmail)}</div>` : ''}
      </div>
      <div style="text-align:right">
        <div style="color:#64748b;font-size:10px;font-weight:700">STATUS:</div>
        <strong>${escapeHtml(bill.paymentStatus)}</strong>
        ${bill.balance > 0 ? `<div style="color:#dc2626">Due: ₹${bill.balance.toFixed(2)}</div>` : ''}
      </div>
    </div>

    <table class="inv-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Description</th>
          <th>Qty</th>
          <th>Rate</th>
          <th style="text-align:right">Amount</th>
        </tr>
      </thead>
      <tbody>${itemsRows}</tbody>
    </table>

    <div class="inv-bottom">
      ${shop.upiId && bill.docType !== 'QUOTATION' && bill.grandTotal > 0 ? `
        <div class="inv-qr-box">
          <div id="invoiceQrCode"></div>
          <small>Scan & Pay ₹${bill.grandTotal.toFixed(0)}</small>
          <small>${escapeHtml(shop.upiId)}</small>
        </div>
      ` : '<div></div>'}

      <div class="inv-totals-box">
        <div class="inv-tot-row"><span>Subtotal:</span><span>₹${bill.subtotal.toFixed(2)}</span></div>
        ${bill.discount > 0 ? `<div class="inv-tot-row"><span>Discount:</span><span>-₹${bill.discount.toFixed(2)}</span></div>` : ''}
        ${bill.gstRate > 0 ? `
          <div class="inv-tot-row"><span>CGST (${halfRate}%):</span><span>₹${halfGst}</span></div>
          <div class="inv-tot-row"><span>SGST (${halfRate}%):</span><span>₹${halfGst}</span></div>
        ` : ''}
        <div class="inv-tot-grand"><span>Grand Total:</span><span>₹${bill.grandTotal.toFixed(2)}</span></div>
        <div style="font-size:10px;color:#475569;margin-top:4px;font-style:italic">
          ${numberToIndianWords(bill.grandTotal)}
        </div>
      </div>
    </div>

    ${bill.signature ? `
      <div class="inv-sig-box">
        <img src="${bill.signature}" class="inv-sig-img" />
        <div style="font-size:10px;font-weight:700">Authorized Signatory</div>
      </div>
    ` : ''}

    <div class="inv-footer">
      ${escapeHtml(bill.notes || 'Thank you for your business!')} • Generated with QuickBill Pro
    </div>
  `;

  if (shop.upiId && bill.docType !== 'QUOTATION' && bill.grandTotal > 0 && typeof QRCode !== 'undefined') {
    const qrBox = document.getElementById('invoiceQrCode');
    const payAmt = bill.balance > 0 ? bill.balance : bill.grandTotal;
    const upiUri = `upi://pay?pa=${encodeURIComponent(shop.upiId)}&pn=${encodeURIComponent(shop.name)}&am=${payAmt.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Bill ' + bill.billNumber)}`;
    new QRCode(qrBox, { text: upiUri, width: 88, height: 88 });
  }

  document.getElementById('modalPreview').classList.remove('hidden');
}

function downloadCurrentPdf() {
  if (!activePreviewBill) return;
  const el = document.getElementById('invoicePrintableArea');
  if (typeof html2pdf === 'undefined') {
    showToast('PDF library loading... check internet');
    return;
  }
  showToast('Generating PDF...');
  html2pdf().set({
    margin: 8,
    filename: `${activePreviewBill.billNumber}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  }).from(el).save();
}

function sharePreviewOnWhatsapp() {
  if (!activePreviewBill) return;
  const b = activePreviewBill;
  const msg = `Hello ${b.customerName},\nHere is your *${b.docType}* (#${b.billNumber}) from *${shop.name}*.\nDate: ${b.date}\nTotal Amount: *₹${b.grandTotal.toFixed(2)}*\nStatus: ${b.paymentStatus}${b.balance > 0 ? `\nPending Balance: *₹${b.balance.toFixed(2)}*` : ''}${shop.upiId ? `\nUPI ID: ${shop.upiId}` : ''}\n\nThank you!`;
  const phone = b.customerPhone.replace(/\D/g, '');
  const prefix = phone.length === 10 ? '91' + phone : phone;
  window.open(`https://wa.me/${prefix}?text=${encodeURIComponent(msg)}`, '_blank');
}

/* ==================== DATA ANALYTICS & CSV EXPORT ==================== */
function renderAnalyticsDashboard() {
  const actualBills = bills.filter((b) => b.docType !== 'QUOTATION');
  const today = todayStr();

  const totalRevenue = actualBills.reduce((s, b) => s + b.grandTotal, 0);
  const todaySales = actualBills.filter((b) => b.date === today).reduce((s, b) => s + b.grandTotal, 0);
  const totalGst = actualBills.reduce((s, b) => s + (b.gstAmount || 0), 0);
  const pendingBills = actualBills.filter((b) => b.balance > 0);
  const pendingTotal = pendingBills.reduce((s, b) => s + b.balance, 0);
  const totalCollected = actualBills.reduce((s, b) => s + (b.paidAmount || 0), 0);

  const aov = actualBills.length ? totalRevenue / actualBills.length : 0;
  const collectionRate = totalRevenue > 0 ? Math.round((totalCollected / totalRevenue) * 100) : 0;

  document.getElementById('kpiRevenue').textContent = formatMoney(totalRevenue);
  document.getElementById('kpiBillCount').textContent = `${actualBills.length} Invoices`;
  document.getElementById('kpiToday').textContent = formatMoney(todaySales);
  document.getElementById('kpiGstTotal').textContent = `GST: ₹${totalGst.toFixed(0)}`;
  document.getElementById('kpiPending').textContent = formatMoney(pendingTotal);
  document.getElementById('kpiPendingCount').textContent = `${pendingBills.length} Pending`;
  document.getElementById('kpiAov').textContent = formatMoney(aov);
  document.getElementById('kpiCollectionRate').textContent = `Collection: ${collectionRate}%`;

  document.getElementById('emptyDemoBanner').classList.toggle('hidden', bills.length > 0);

  renderCharts(actualBills);
  renderCustomerInsights(actualBills);
  renderRecentBills();
}

function renderCharts(actualBills) {
  if (typeof Chart === 'undefined') return;
  const isDark = document.body.classList.contains('dark');
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)';
  const primary = shop.themeColor || '#2563eb';

  const labels7 = [];
  const data7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().split('T')[0];
    labels7.push(d.toLocaleDateString('en-IN', { weekday: 'short' }));
    data7.push(actualBills.filter((b) => b.date === iso).reduce((s, b) => s + b.grandTotal, 0));
  }

  if (salesChartInstance) salesChartInstance.destroy();
  salesChartInstance = new Chart(document.getElementById('chartSalesTrend'), {
    type: 'bar',
    data: {
      labels: labels7,
      datasets: [{
        label: 'Sales (₹)',
        data: data7,
        backgroundColor: primary,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: textColor }, grid: { display: false } },
        y: { ticks: { color: textColor }, grid: { color: gridColor } }
      }
    }
  });

  let upiTot = 0, cashTot = 0, pendTot = 0;
  actualBills.forEach((b) => {
    if (b.paymentStatus === 'Paid - UPI') upiTot += b.grandTotal;
    else if (b.paymentStatus === 'Paid - Cash') cashTot += b.grandTotal;
    else {
      upiTot += b.paidAmount || 0;
      pendTot += b.balance || 0;
    }
  });

  if (paymentChartInstance) paymentChartInstance.destroy();
  paymentChartInstance = new Chart(document.getElementById('chartPaymentSplit'), {
    type: 'doughnut',
    data: {
      labels: ['UPI', 'Cash', 'Pending'],
      datasets: [{
        data: [upiTot, cashTot, pendTot],
        backgroundColor: ['#2563eb', '#059669', '#f59e0b'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { color: textColor, boxWidth: 10, font: { size: 11 } } } }
    }
  });

  const prodMap = {};
  actualBills.forEach((b) => {
    b.items.forEach((it) => {
      prodMap[it.name] = (prodMap[it.name] || 0) + it.total;
    });
  });
  const topEntries = Object.entries(prodMap).sort((a, b) => b[1] - a[1]).slice(0, 4);

  if (productChartInstance) productChartInstance.destroy();
  productChartInstance = new Chart(document.getElementById('chartTopProducts'), {
    type: 'bar',
    data: {
      labels: topEntries.length ? topEntries.map((e) => e[0].slice(0, 12)) : ['No Data'],
      datasets: [{
        data: topEntries.length ? topEntries.map((e) => e[1]) : [0],
        backgroundColor: '#7c3aed',
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: textColor }, grid: { color: gridColor } },
        y: { ticks: { color: textColor }, grid: { display: false } }
      }
    }
  });
}

function renderCustomerInsights(actualBills) {
  const box = document.getElementById('insightBox');
  if (actualBills.length === 0) {
    box.innerHTML = '<p class="muted">Create bills or load demo data to view customer analytics.</p>';
    return;
  }

  const custSpend = {};
  const custCount = {};
  actualBills.forEach((b) => {
    const key = b.customerName.trim();
    custSpend[key] = (custSpend[key] || 0) + b.grandTotal;
    custCount[key] = (custCount[key] || 0) + 1;
  });

  const topBuyer = Object.entries(custSpend).sort((a, b) => b[1] - a[1])[0];
  const uniqueCustomers = Object.keys(custCount).length;
  const repeatCustomers = Object.values(custCount).filter((c) => c > 1).length;

  box.innerHTML = `
    <div class="insight-row"><span>Total Unique Customers</span><strong>${uniqueCustomers}</strong></div>
    <div class="insight-row"><span>Repeat Customers</span><strong>${repeatCustomers}</strong></div>
    <div class="insight-row"><span>Top Buyer</span><strong>${escapeHtml(topBuyer[0])} (${formatMoney(topBuyer[1])})</strong></div>
  `;
}

function renderRecentBills() {
  const container = document.getElementById('recentBillsList');
  if (bills.length === 0) {
    container.innerHTML = '<p class="muted">No recent transactions.</p>';
    return;
  }
  container.innerHTML = bills.slice(0, 4).map((b) => createBillCardHtml(b, true)).join('');
}

function exportBillsToCsv() {
  if (bills.length === 0) {
    showToast('No data to export');
    return;
  }
  const headers = ['Bill No', 'Date', 'Type', 'Customer', 'Phone', 'Email', 'Items', 'Subtotal', 'Discount', 'GST', 'Grand Total', 'Paid', 'Balance', 'Status', 'Call Outcome'];
  const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const rows = bills.map((b) => [
    b.billNumber,
    b.date,
    b.docType,
    b.customerName,
    b.customerPhone,
    b.customerEmail,
    b.items.map((i) => `${i.name}(x${i.qty})`).join('; '),
    b.subtotal.toFixed(2),
    b.discount.toFixed(2),
    (b.gstAmount || 0).toFixed(2),
    b.grandTotal.toFixed(2),
    (b.paidAmount || 0).toFixed(2),
    (b.balance || 0).toFixed(2),
    b.paymentStatus,
    b.callOutcome || ''
  ].map(csvEsc).join(','));

  const csvContent = [headers.map(csvEsc).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `QuickBill_Analytics_${todayStr()}.csv`;
  link.click();
  showToast('CSV Dataset Downloaded!');
}

/* ==================== VOICE & NON-VOICE CRM MODULE ==================== */
const CRM_TEMPLATES = {
  reminder: (b) => `Hello ${b.customerName},\nThis is a polite payment reminder from ${shop.name}.\nInvoice #${b.billNumber} dated ${b.date} has a pending balance of ₹${b.balance.toFixed(2)}.${shop.upiId ? `\nYou can pay via UPI: ${shop.upiId}` : ''}\nPlease let us know once done. Thank you!`,
  quotation: (b) => `Hello ${b.customerName},\nFollowing up on the Quotation #${b.billNumber} (₹${b.grandTotal.toFixed(2)}) shared on ${b.date} from ${shop.name}.\nPlease let us know if you have any questions or would like to confirm the order!`,
  thankyou: (b) => `Hello ${b.customerName},\nThank you for choosing ${shop.name}! Your invoice #${b.billNumber} (₹${b.grandTotal.toFixed(2)}) is completed.\nWe value your feedback—let us know how your experience was!`
};

function initCrmModule() {
  document.querySelectorAll('#crmFilterPills .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#crmFilterPills .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      currentCrmFilter = pill.dataset.filter;
      renderCrmList();
    });
  });

  const previewSel = document.getElementById('quickTemplatePreviewSelect');
  const updatePreviewText = () => {
    const sample = { customerName: 'Customer', billNumber: 'QB-001', date: todayStr(), balance: 1500, grandTotal: 1500 };
    document.getElementById('quickTemplateText').value = CRM_TEMPLATES[previewSel.value](sample);
  };
  previewSel.addEventListener('change', updatePreviewText);
  updatePreviewText();

  document.getElementById('btnCopyQuickTemplate').addEventListener('click', () => {
    navigator.clipboard?.writeText(document.getElementById('quickTemplateText').value);
    showToast('Template Copied!');
  });

  document.getElementById('btnSaveCallLog').addEventListener('click', () => {
    const bill = bills.find((b) => b.id === activeCrmBillId);
    if (!bill) return;
    bill.callOutcome = document.getElementById('callOutcomeSelect').value;
    bill.followupDate = document.getElementById('callFollowupDate').value;
    bill.callNotes = document.getElementById('callNotesInput').value.trim();
    saveData();
    renderAll();
    closeModal('modalCallLog');
    showToast('Voice Call Outcome Saved!');
  });

  document.getElementById('modalTemplateType').addEventListener('change', (e) => {
    const bill = bills.find((b) => b.id === activeCrmBillId);
    if (bill) document.getElementById('modalTemplateMessage').value = CRM_TEMPLATES[e.target.value](bill);
  });

  document.getElementById('btnCopyModalMsg').addEventListener('click', () => {
    navigator.clipboard?.writeText(document.getElementById('modalTemplateMessage').value);
    showToast('Message Copied!');
  });

  document.getElementById('btnSendWaMsg').addEventListener('click', () => {
    const bill = bills.find((b) => b.id === activeCrmBillId);
    const msg = document.getElementById('modalTemplateMessage').value;
    const phone = (bill?.customerPhone || '').replace(/\D/g, '');
    const prefix = phone.length === 10 ? '91' + phone : phone;
    window.open(`https://wa.me/${prefix}?text=${encodeURIComponent(msg)}`, '_blank');
  });

  document.getElementById('btnSendEmailMsg').addEventListener('click', () => {
    const bill = bills.find((b) => b.id === activeCrmBillId);
    const msg = document.getElementById('modalTemplateMessage').value;
    const subj = `${shop.name} — Regarding ${bill?.docType} #${bill?.billNumber}`;
    window.open(`mailto:${encodeURIComponent(bill?.customerEmail || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(msg)}`);
  });
}

function renderCrmList() {
  const pendingFollowups = bills.filter((b) => b.balance > 0 || b.docType === 'QUOTATION');
  const callsLogged = bills.filter((b) => b.callOutcome).length;

  document.getElementById('crmPendingCount').textContent = pendingFollowups.length;
  document.getElementById('crmCallsCount').textContent = callsLogged;

  let filtered = bills;
  if (currentCrmFilter === 'pending') filtered = bills.filter((b) => b.balance > 0 && b.docType !== 'QUOTATION');
  else if (currentCrmFilter === 'quotes') filtered = bills.filter((b) => b.docType === 'QUOTATION');

  const container = document.getElementById('crmList');
  if (filtered.length === 0) {
    container.innerHTML = '<div class="card"><p class="muted">No customers in this queue.</p></div>';
    return;
  }

  container.innerHTML = filtered.map((b) => `
    <div class="list-item">
      <div class="list-item-row">
        <div>
          <strong>${escapeHtml(b.customerName)}</strong>
          <div class="muted">${escapeHtml(b.billNumber)} • ${escapeHtml(b.date)} ${b.customerPhone ? `• ${escapeHtml(b.customerPhone)}` : ''}</div>
        </div>
        <div style="text-align:right">
          <strong>${b.balance > 0 ? formatMoney(b.balance) + ' Due' : formatMoney(b.grandTotal)}</strong>
          <div><span class="badge ${b.balance > 0 ? 'badge-warn' : 'badge-blue'}">${escapeHtml(b.paymentStatus)}</span></div>
        </div>
      </div>

      ${b.callOutcome ? `
        <div class="muted" style="background:var(--bg);padding:6px 8px;border-radius:8px">
          <i class="ri-phone-line"></i> <strong>${escapeHtml(b.callOutcome)}</strong>
          ${b.followupDate ? ` (Next: ${escapeHtml(b.followupDate)})` : ''}
          ${b.callNotes ? ` — ${escapeHtml(b.callNotes)}` : ''}
        </div>
      ` : ''}

      <div class="list-item-actions">
        ${b.customerPhone ? `<a href="tel:${escapeHtml(b.customerPhone)}" class="btn btn-sm btn-outline"><i class="ri-phone-line"></i> Call</a>` : ''}
        <button class="btn btn-sm btn-outline" onclick="openCallLogger('${b.id}')"><i class="ri-file-edit-line"></i> Log Call</button>
        <button class="btn btn-sm btn-outline" onclick="openMsgTemplate('${b.id}')"><i class="ri-chat-3-line"></i> Chat/Email</button>
        ${b.balance > 0 ? `<button class="btn btn-sm btn-primary" onclick="markBillPaid('${b.id}')"><i class="ri-check-line"></i> Mark Paid</button>` : ''}
      </div>
    </div>
  `).join('');
}

window.openCallLogger = function (id) {
  const bill = bills.find((b) => b.id === id);
  if (!bill) return;
  activeCrmBillId = id;
  document.getElementById('callLogCustomerTitle').textContent = `${bill.customerName} (${bill.billNumber})`;
  document.getElementById('callOutcomeSelect').value = bill.callOutcome || 'Promised to Pay';
  document.getElementById('callFollowupDate').value = bill.followupDate || todayStr();
  document.getElementById('callNotesInput').value = bill.callNotes || '';
  document.getElementById('modalCallLog').classList.remove('hidden');
};

window.openMsgTemplate = function (id) {
  const bill = bills.find((b) => b.id === id);
  if (!bill) return;
  activeCrmBillId = id;
  const type = bill.docType === 'QUOTATION' ? 'quotation' : (bill.balance > 0 ? 'reminder' : 'thankyou');
  document.getElementById('modalTemplateType').value = type;
  document.getElementById('modalTemplateMessage').value = CRM_TEMPLATES[type](bill);
  document.getElementById('modalTemplate').classList.remove('hidden');
};

window.markBillPaid = function (id) {
  const bill = bills.find((b) => b.id === id);
  if (!bill) return;
  bill.paymentStatus = 'Paid - UPI';
  bill.paidAmount = bill.grandTotal;
  bill.balance = 0;
  saveData();
  renderAll();
  showToast(`Bill ${bill.billNumber} marked as Paid!`);
};

/* ==================== PRODUCTS CATALOG ==================== */
function initProductsModule() {
  document.getElementById('btnSaveProduct').addEventListener('click', () => {
    const name = document.getElementById('prodName').value.trim();
    const price = Number(document.getElementById('prodPrice').value);
    const unit = document.getElementById('prodUnit').value;
    if (!name || isNaN(price) || price < 0) {
      showToast('Enter valid item name and price');
      return;
    }
    products.unshift({ id: Date.now().toString(), name, price, unit });
    saveData();
    renderQuickProductSelect();
    renderProductsList();
    document.getElementById('prodName').value = '';
    document.getElementById('prodPrice').value = '';
    showToast('Item Saved to Catalog!');
  });

  document.getElementById('searchProductInput').addEventListener('input', renderProductsList);
}

function renderQuickProductSelect() {
  const sel = document.getElementById('quickProductSelect');
  sel.innerHTML = '<option value="">-- Tap to pick saved product --</option>' +
    products.map((p, idx) => `<option value="${idx}">${escapeHtml(p.name)} — ₹${p.price}/${escapeHtml(p.unit)}</option>`).join('');
}

function renderProductsList() {
  const q = document.getElementById('searchProductInput').value.trim().toLowerCase();
  const list = products.filter((p) => p.name.toLowerCase().includes(q));
  const container = document.getElementById('productsList');
  if (list.length === 0) {
    container.innerHTML = '<p class="muted">No products saved yet.</p>';
    return;
  }
  container.innerHTML = list.map((p) => `
    <div class="list-item">
      <div class="list-item-row">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div class="muted">₹${p.price} per ${escapeHtml(p.unit)}</div>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm btn-outline" onclick="useProductInBill('${p.id}')"><i class="ri-add-line"></i> Bill</button>
          <button class="btn btn-sm btn-danger" onclick="deleteProduct('${p.id}')"><i class="ri-delete-bin-line"></i></button>
        </div>
      </div>
    </div>
  `).join('');
}

window.useProductInBill = function (id) {
  const p = products.find((item) => item.id === id);
  if (!p) return;
  switchTab('tab-billing');
  addItemRow(p.name, 1, p.price);
  showToast(`Added ${p.name}`);
};

window.deleteProduct = function (id) {
  products = products.filter((p) => p.id !== id);
  saveData();
  renderQuickProductSelect();
  renderProductsList();
};

/* ==================== HISTORY, SHOP SETTINGS & BACKUP ==================== */
function initSettingsModule() {
  document.querySelectorAll('#settingsSubSwitch .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#settingsSubSwitch .seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const isHist = btn.dataset.sub === 'history';
      document.getElementById('subtab-history').classList.toggle('hidden', !isHist);
      document.getElementById('subtab-shop').classList.toggle('hidden', isHist);
    });
  });

  document.getElementById('searchHistoryInput').addEventListener('input', renderHistoryList);
  document.querySelectorAll('#historyFilterPills .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#historyFilterPills .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      currentHistoryFilter = pill.dataset.filter;
      renderHistoryList();
    });
  });

  document.querySelectorAll('#themeSwatches .swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      shop.themeColor = sw.dataset.color;
      applyThemeColor(shop.themeColor);
      saveData();
      renderAnalyticsDashboard();
    });
  });

  document.getElementById('shopLogoInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      shop.logo = reader.result;
      saveData();
      renderShopHeader();
      populateShopForm();
      showToast('Shop Logo Updated!');
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('btnSaveShop').addEventListener('click', () => {
    shop.name = document.getElementById('shopName').value.trim() || 'QuickBill Pro';
    shop.tagline = document.getElementById('shopTagline').value.trim();
    shop.phone = document.getElementById('shopPhone').value.trim();
    shop.prefix = document.getElementById('shopPrefix').value.trim() || 'QB';
    shop.address = document.getElementById('shopAddress').value.trim();
    shop.gstin = document.getElementById('shopGstin').value.trim();
    shop.upiId = document.getElementById('shopUpiId').value.trim();
    localStorage.setItem(STORAGE_KEYS.SETUP, 'true');
    saveData();
    renderAll();
    showToast('Shop Profile Saved!');
  });

  document.getElementById('btnExportCsv').addEventListener('click', exportBillsToCsv);
  document.getElementById('btnExportJson').addEventListener('click', exportBackupJson);
  document.getElementById('importJsonInput').addEventListener('change', importBackupJson);
  document.getElementById('btnLoadDemo').addEventListener('click', loadDemoData);
  document.getElementById('btnQuickLoadDemo').addEventListener('click', loadDemoData);

  document.getElementById('btnResetData').addEventListener('click', () => {
    if (confirm('Delete all bills, products, and reset app data?')) {
      localStorage.clear();
      location.reload();
    }
  });
}

function populateShopForm() {
  document.getElementById('shopName').value = shop.name || '';
  document.getElementById('shopTagline').value = shop.tagline || '';
  document.getElementById('shopPhone').value = shop.phone || '';
  document.getElementById('shopPrefix').value = shop.prefix || 'QB';
  document.getElementById('shopAddress').value = shop.address || '';
  document.getElementById('shopGstin').value = shop.gstin || '';
  document.getElementById('shopUpiId').value = shop.upiId || '';
  const prev = document.getElementById('shopLogoPreview');
  if (shop.logo) {
    prev.src = shop.logo;
    prev.classList.remove('hidden');
  } else {
    prev.classList.add('hidden');
  }
}

function createBillCardHtml(b, compact = false) {
  const badgeClass = b.docType === 'QUOTATION' ? 'badge-blue' : (b.balance > 0 ? 'badge-warn' : 'badge-green');
  return `
    <div class="list-item">
      <div class="list-item-row">
        <div>
          <strong>${escapeHtml(b.customerName)}</strong>
          <div class="muted">${escapeHtml(b.billNumber)} • ${escapeHtml(b.docType)} • ${escapeHtml(b.date)}</div>
        </div>
        <div style="text-align:right">
          <strong>${formatMoney(b.grandTotal)}</strong>
          <div><span class="badge ${badgeClass}">${escapeHtml(b.paymentStatus)}</span></div>
        </div>
      </div>
      <div class="list-item-actions">
        <button class="btn btn-sm btn-outline" onclick="openBillPreviewById('${b.id}')"><i class="ri-file-pdf-2-line"></i> View PDF</button>
        ${!compact && b.balance > 0 && b.docType !== 'QUOTATION' ? `<button class="btn btn-sm btn-primary" onclick="markBillPaid('${b.id}')"><i class="ri-check-line"></i> Mark Paid</button>` : ''}
        ${!compact ? `<button class="btn btn-sm btn-danger" onclick="deleteBill('${b.id}')"><i class="ri-delete-bin-line"></i></button>` : ''}
      </div>
    </div>
  `;
}

function renderHistoryList() {
  const q = document.getElementById('searchHistoryInput').value.trim().toLowerCase();
  const list = bills.filter((b) => {
    const matchText = b.customerName.toLowerCase().includes(q) || b.billNumber.toLowerCase().includes(q);
    if (!matchText) return false;
    if (currentHistoryFilter === 'paid') return b.balance === 0 && b.docType !== 'QUOTATION';
    if (currentHistoryFilter === 'pending') return b.balance > 0 && b.docType !== 'QUOTATION';
    if (currentHistoryFilter === 'quote') return b.docType === 'QUOTATION';
    return true;
  });

  const container = document.getElementById('historyList');
  container.innerHTML = list.length
    ? list.map((b) => createBillCardHtml(b, false)).join('')
    : '<div class="card"><p class="muted">No matching bills found.</p></div>';
}

window.deleteBill = function (id) {
  if (!confirm('Delete this bill?')) return;
  bills = bills.filter((b) => b.id !== id);
  saveData();
  renderAll();
  showToast('Bill Deleted');
};

function exportBackupJson() {
  const data = { shop, products, bills, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `QuickBill_Backup_${todayStr()}.json`;
  a.click();
  showToast('Backup JSON Exported!');
}

function importBackupJson(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.shop) shop = data.shop;
      if (Array.isArray(data.products)) products = data.products;
      if (Array.isArray(data.bills)) bills = data.bills;
      saveData();
      renderAll();
      showToast('Backup Restored Successfully!');
    } catch {
      showToast('Invalid Backup File');
    }
  };
  reader.readAsText(file);
}

/* ==================== FIRST-TIME SETUP & DEMO DATA ==================== */
function initSetupWizard() {
  document.getElementById('btnFinishSetup').addEventListener('click', () => {
    const name = document.getElementById('setupShopName').value.trim();
    if (!name) {
      showToast('Enter your Shop Name');
      return;
    }
    shop.name = name;
    shop.phone = document.getElementById('setupShopPhone').value.trim();
    shop.upiId = document.getElementById('setupShopUpi').value.trim();
    localStorage.setItem(STORAGE_KEYS.SETUP, 'true');
    saveData();
    renderAll();
    closeModal('modalSetup');
    showToast(`Welcome, ${shop.name}!`);
  });

  document.getElementById('btnSkipSetupDemo').addEventListener('click', () => {
    localStorage.setItem(STORAGE_KEYS.SETUP, 'true');
    closeModal('modalSetup');
    loadDemoData();
  });
}

function loadDemoData() {
  const d = (offset) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - offset);
    return dt.toISOString().split('T')[0];
  };

  shop = {
    ...shop,
    name: 'Apex Tech & Prints',
    tagline: 'Digital Design • Printing • Accessories',
    phone: '9876543210',
    address: 'No. 45, Anna Salai, Chennai',
    gstin: '33ABCDE1234F1Z5',
    upiId: 'apextech@okaxis',
    prefix: 'AT',
    nextNumber: 106
  };

  products = [
    { id: 'p1', name: 'Logo & Branding Pack', price: 1500, unit: 'service' },
    { id: 'p2', name: 'Visiting Cards (500 pcs)', price: 650, unit: 'box' },
    { id: 'p3', name: 'USB-C Fast Cable', price: 350, unit: 'pcs' },
    { id: 'p4', name: 'Social Media Poster', price: 450, unit: 'service' }
  ];

  bills = [
    {
      id: 'b1', docType: 'TAX INVOICE', billNumber: 'AT-105', date: d(0),
      customerName: 'Karthik Enterprises', customerPhone: '9840011223', customerEmail: 'karthik@example.com',
      items: [{ name: 'Logo & Branding Pack', qty: 1, rate: 1500, total: 1500 }],
      subtotal: 1500, discount: 0, gstRate: 18, gstAmount: 270, grandTotal: 1770,
      paymentStatus: 'Paid - UPI', paidAmount: 1770, balance: 0, notes: 'Thank you!', signature: '',
      callOutcome: '', followupDate: '', callNotes: ''
    },
    {
      id: 'b2', docType: 'TAX INVOICE', billNumber: 'AT-104', date: d(1),
      customerName: 'Priya Boutique', customerPhone: '9840044556', customerEmail: 'priya@example.com',
      items: [{ name: 'Visiting Cards (500 pcs)', qty: 2, rate: 650, total: 1300 }],
      subtotal: 1300, discount: 100, gstRate: 12, gstAmount: 144, grandTotal: 1344,
      paymentStatus: 'Pending', paidAmount: 0, balance: 1344, notes: 'Pay within 7 days', signature: '',
      callOutcome: 'Promised to Pay', followupDate: d(0), callNotes: 'Will send via GPay tonight'
    },
    {
      id: 'b3', docType: 'TAX INVOICE', billNumber: 'AT-103', date: d(2),
      customerName: 'Karthik Enterprises', customerPhone: '9840011223', customerEmail: '',
      items: [{ name: 'Social Media Poster', qty: 3, rate: 450, total: 1350 }],
      subtotal: 1350, discount: 0, gstRate: 0, gstAmount: 0, grandTotal: 1350,
      paymentStatus: 'Paid - Cash', paidAmount: 1350, balance: 0, notes: 'Delivered', signature: '',
      callOutcome: '', followupDate: '', callNotes: ''
    },
    {
      id: 'b4', docType: 'QUOTATION', billNumber: 'AT-102', date: d(3),
      customerName: 'Green Leaf Cafe', customerPhone: '9840077889', customerEmail: 'cafe@example.com',
      items: [{ name: 'Logo & Branding Pack', qty: 2, rate: 1500, total: 3000 }],
      subtotal: 3000, discount: 0, gstRate: 18, gstAmount: 540, grandTotal: 3540,
      paymentStatus: 'Quotation', paidAmount: 0, balance: 0, notes: 'Valid for 15 days', signature: '',
      callOutcome: 'Callback Requested', followupDate: d(-1), callNotes: 'Owner asked to call tomorrow 11 AM'
    },
    {
      id: 'b5', docType: 'TAX INVOICE', billNumber: 'AT-101', date: d(5),
      customerName: 'Surya Mobiles', customerPhone: '9840099001', customerEmail: '',
      items: [{ name: 'USB-C Fast Cable', qty: 5, rate: 350, total: 1750 }],
      subtotal: 1750, discount: 0, gstRate: 18, gstAmount: 315, grandTotal: 2065,
      paymentStatus: 'Paid - UPI', paidAmount: 2065, balance: 0, notes: 'Thank you!', signature: '',
      callOutcome: '', followupDate: '', callNotes: ''
    }
  ];

  saveData();
  renderAll();
  document.getElementById('billNumber').value = generateNextBillNo();
  showToast('Sample Data Loaded! Explore all 5 tabs.');
}
