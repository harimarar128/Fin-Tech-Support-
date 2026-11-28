(() => {
  const UPI_ID = 'BHARATPE2L0U0P9U3U75646@unitype';
  const PAYEE_NAME = 'M/s Fin Tech Support LLP.';
  const SUPPORT_PHONE = '919143374502';
  const ADMIN_PASSKEY = 'Udayip@2K26';
  const GST_RATE = 0.18;

  const state = {
    orderId: 'ORD_PDF1205',
    targetTotal: 500,
    discountMode: 'flat', // 'flat' | 'percent'
    discountValue: 0,
    unlocked: false
  };

  let qrInstance = null;
  let tapTimestamps = [];

  const el = {
    orderDate: document.getElementById('orderDate'),
    orderIdDisplay: document.getElementById('orderIdDisplay'),
    item1Price: document.getElementById('item1Price'),
    item2Price: document.getElementById('item2Price'),
    taxableDisplay: document.getElementById('taxableDisplay'),
    discountRow: document.getElementById('discountRow'),
    discountLabel: document.getElementById('discountLabel'),
    discountDisplay: document.getElementById('discountDisplay'),
    gstDisplay: document.getElementById('gstDisplay'),
    totalDisplay: document.getElementById('totalDisplay'),
    maskedUpiDisplay: document.getElementById('maskedUpiDisplay'),
    qrCodeBox: document.getElementById('qrCodeBox'),
    payUpiBtn: document.getElementById('payUpiBtn'),
    payBtnText: document.getElementById('payBtnText'),
    whatsappSupportLink: document.getElementById('whatsappSupportLink'),
    adminTrigger: document.getElementById('adminTrigger'),
    adminModal: document.getElementById('adminModal'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    passcodeView: document.getElementById('passcodeView'),
    adminControlsView: document.getElementById('adminControlsView'),
    passcodeForm: document.getElementById('passcodeForm'),
    passcodeInput: document.getElementById('passcodeInput'),
    passcodeError: document.getElementById('passcodeError'),
    settingsForm: document.getElementById('settingsForm'),
    inputOrderId: document.getElementById('inputOrderId'),
    inputTotalAmount: document.getElementById('inputTotalAmount'),
    inputDiscountValue: document.getElementById('inputDiscountValue'),
    modeButtons: Array.from(document.querySelectorAll('.mode-btn')),
    previewTaxable: document.getElementById('previewTaxable'),
    previewGst: document.getElementById('previewGst'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    copyFeedback: document.getElementById('copyFeedback')
  };

  function formatINR(num) {
    const safe = Number.isFinite(num) ? num : 0;
    return `₹${safe.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function formatTodayDate() {
    const now = new Date();
    return now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function maskUpiId(vpa) {
    const atIndex = vpa.indexOf('@');
    if (atIndex === -1) return vpa;
    const handle = vpa.slice(0, atIndex);
    const domain = vpa.slice(atIndex);
    const prefix = handle.slice(0, 8);
    const suffix = handle.slice(-4);
    return `${prefix}••••••••${suffix}${domain}`;
  }

  function computeBreakdown() {
    const grossTarget = Math.max(1, Number(state.targetTotal) || 500);
    const rawDiscount = Math.max(0, Number(state.discountValue) || 0);

    let discountAmount = 0;
    if (state.discountMode === 'percent') {
      const cappedPct = Math.min(95, rawDiscount);
      discountAmount = grossTarget * (cappedPct / 100);
    } else {
      discountAmount = Math.min(grossTarget * 0.95, rawDiscount);
    }

    const netPayable = Math.max(1, Number((grossTarget - discountAmount).toFixed(2)));
    const taxableValue = Number((netPayable / (1 + GST_RATE)).toFixed(2));
    const gstAmount = Number((netPayable - taxableValue).toFixed(2));
    const item1 = Number((taxableValue * 0.6).toFixed(2));
    const item2 = Number((taxableValue - item1).toFixed(2));

    return {
      discountAmount: Number(discountAmount.toFixed(2)),
      taxableValue,
      gstAmount,
      netPayable,
      item1,
      item2
    };
  }

  function buildUpiIntentUrl(amount, orderRef) {
    const params = new URLSearchParams({
      pa: UPI_ID,
      pn: PAYEE_NAME,
      tr: orderRef.replace(/[^A-Za-z0-9_-]/g, ''),
      tn: `Order ${orderRef}`,
      am: amount.toFixed(2),
      cu: 'INR'
    });
    return `upi://pay?${params.toString()}`;
  }

  function renderQr(upiUrl) {
    if (!el.qrCodeBox || typeof QRCode === 'undefined') return;
    el.qrCodeBox.innerHTML = '';
    qrInstance = new QRCode(el.qrCodeBox, {
      text: upiUrl,
      width: 162,
      height: 162,
      colorDark: '#2F3E46',
      colorLight: '#FFFFFF',
      correctLevel: QRCode.CorrectLevel.H
    });
  }

  function updateWhatsAppLink(netPayable, formattedOrderId) {
    const msg = `Hi, I need assistance with Order ${formattedOrderId} (Total: ${formatINR(netPayable)}).`;
    el.whatsappSupportLink.href = `https://wa.me/${SUPPORT_PHONE}?text=${encodeURIComponent(msg)}`;
  }

  function renderCheckout() {
    const { discountAmount, taxableValue, gstAmount, netPayable, item1, item2 } = computeBreakdown();
    const cleanId = (state.orderId || 'ORD_PDF1205').trim().replace(/^#/, '');
    const formattedId = `#${cleanId}`;

    el.orderDate.textContent = formatTodayDate();
    el.orderIdDisplay.textContent = formattedId;
    el.maskedUpiDisplay.textContent = maskUpiId(UPI_ID);

    el.item1Price.textContent = formatINR(item1);
    el.item2Price.textContent = formatINR(item2);

    el.taxableDisplay.textContent = formatINR(taxableValue);
    el.gstDisplay.textContent = formatINR(gstAmount);
    el.totalDisplay.textContent = formatINR(netPayable);
    el.payBtnText.textContent = `Pay ${formatINR(netPayable)} via UPI`;

    if (discountAmount > 0) {
      el.discountRow.classList.remove('is-hidden');
      el.discountLabel.textContent =
        state.discountMode === 'percent' ? `Discount (${state.discountValue}%)` : 'Discount';
      el.discountDisplay.textContent = `-${formatINR(discountAmount)}`;
    } else {
      el.discountRow.classList.add('is-hidden');
    }

    el.previewTaxable.textContent = formatINR(taxableValue);
    el.previewGst.textContent = formatINR(gstAmount);

    const upiUrl = buildUpiIntentUrl(netPayable, cleanId);
    el.payUpiBtn.href = upiUrl;
    renderQr(upiUrl);
    updateWhatsAppLink(netPayable, formattedId);
  }

  function loadQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const oid = params.get('oid');
    const amt = Number(params.get('amt'));
    const disc = Number(params.get('disc'));
    const mode = params.get('mode');

    if (oid) state.orderId = oid;
    if (Number.isFinite(amt) && amt > 0) state.targetTotal = amt;
    if (mode === 'percent' || mode === 'flat') state.discountMode = mode;
    if (Number.isFinite(disc) && disc >= 0) state.discountValue = disc;
  }

  function buildShareableUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('oid', state.orderId.trim().replace(/^#/, ''));
    url.searchParams.set('amt', String(state.targetTotal));
    url.searchParams.set('mode', state.discountMode);
    url.searchParams.set('disc', String(state.discountValue));
    return url.toString();
  }

  function openModal() {
    el.adminModal.hidden = false;
    el.passcodeError.hidden = true;
    el.copyFeedback.textContent = '';

    if (state.unlocked) {
      el.passcodeView.hidden = true;
      el.adminControlsView.hidden = false;
      el.inputOrderId.value = state.orderId.replace(/^#/, '');
      el.inputTotalAmount.value = state.targetTotal;
      el.inputDiscountValue.value = state.discountValue;
    } else {
      el.passcodeView.hidden = false;
      el.adminControlsView.hidden = true;
      el.passcodeInput.value = '';
      setTimeout(() => el.passcodeInput.focus(), 60);
    }
  }

  function closeModal() {
    el.adminModal.hidden = true;
  }

  // Discreet triple-tap trigger on the copyright micro-line
  el.adminTrigger.addEventListener('click', () => {
    const now = Date.now();
    tapTimestamps = tapTimestamps.filter((t) => now - t < 900);
    tapTimestamps.push(now);
    if (tapTimestamps.length >= 3) {
      tapTimestamps = [];
      openModal();
    }
  });

  el.closeModalBtn.addEventListener('click', closeModal);
  el.adminModal.addEventListener('click', (e) => {
    if (e.target === el.adminModal) closeModal();
  });

  el.passcodeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (el.passcodeInput.value === ADMIN_PASSKEY) {
      state.unlocked = true;
      el.passcodeError.hidden = true;
      el.passcodeView.hidden = true;
      el.adminControlsView.hidden = false;
      el.inputOrderId.value = state.orderId.replace(/^#/, '');
      el.inputTotalAmount.value = state.targetTotal;
      el.inputDiscountValue.value = state.discountValue;
      renderCheckout();
    } else {
      el.passcodeError.hidden = false;
    }
  });

  el.modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.discountMode = btn.dataset.mode;
      el.modeButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      state.discountValue = Math.max(0, Number(el.inputDiscountValue.value) || 0);
      renderCheckout();
    });
  });

  el.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.orderId = (el.inputOrderId.value || 'ORD_PDF1205').trim();
    state.targetTotal = Math.max(1, Number(el.inputTotalAmount.value) || 500);
    state.discountValue = Math.max(0, Number(el.inputDiscountValue.value) || 0);
    renderCheckout();
    el.copyFeedback.textContent = 'Checkout updated.';
  });

  el.copyLinkBtn.addEventListener('click', async () => {
    state.orderId = (el.inputOrderId.value || state.orderId).trim();
    state.targetTotal = Math.max(1, Number(el.inputTotalAmount.value) || state.targetTotal);
    state.discountValue = Math.max(0, Number(el.inputDiscountValue.value) || 0);
    renderCheckout();

    const shareUrl = buildShareableUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      el.copyFeedback.textContent = 'Client link copied.';
    } catch {
      el.copyFeedback.textContent = shareUrl;
    }
  });

  window.addEventListener('DOMContentLoaded', () => {
    loadQueryParams();
    renderCheckout();
  });
})();
      
