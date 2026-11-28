(() => {
  "use strict";

  // ===== FIXED SYSTEM CONSTANTS =====
  const ADMIN_PASSCODE = "Udayip@2K26";
  const MERCHANT_NAME = "M/s Fin Tech Support LLP.";
  const MERCHANT_UPI_ID = "BHARATPE2L0U0P9U3U75646@unitype";
  const GST_RATE = 0.18;
  const ITEM1_RATIO = 0.6; // Internal 60/40 split

  // ===== AUTO CURRENT DATE (DD MMM YYYY) =====
  function getTodayFormatted() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${day} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  // ===== DEFAULT INVOICE STATE =====
  const state = {
    orderId: "#ORD_PDF1205",
    date: getTodayFormatted(),
    item1Name: "Website Design & Temporary Hosting",
    item2Name: "PDF Edit with Static QR Code",
    amount: 500.0,
    discountType: "none", // "none" | "flat" | "percent"
    discountValue: 0
  };

  // ===== DOM ELEMENTS =====
  const el = {
    adminTrigger: document.getElementById("adminTrigger"),
    adminSection: document.getElementById("adminSection"),
    checkoutSection: document.getElementById("checkoutSection"),
    adminForm: document.getElementById("adminForm"),
    lockAdminBtn: document.getElementById("lockAdminBtn"),
    applySettingsBtn: document.getElementById("applySettingsBtn"),
    copyShareLinkBtn: document.getElementById("copyShareLinkBtn"),

    // Admin form inputs
    cfgOrderId: document.getElementById("cfgOrderId"),
    cfgDate: document.getElementById("cfgDate"),
    cfgItem1: document.getElementById("cfgItem1"),
    cfgItem2: document.getElementById("cfgItem2"),
    cfgAmount: document.getElementById("cfgAmount"),
    cfgDiscountType: document.getElementById("cfgDiscountType"),
    cfgDiscountValue: document.getElementById("cfgDiscountValue"),
    discountValueWrap: document.getElementById("discountValueWrap"),

    // Checkout display
    displayDate: document.getElementById("displayDate"),
    displayOrderId: document.getElementById("displayOrderId"),
    displayItem1Name: document.getElementById("displayItem1Name"),
    displayItem1Price: document.getElementById("displayItem1Price"),
    displayItem2Name: document.getElementById("displayItem2Name"),
    displayItem2Price: document.getElementById("displayItem2Price"),
    subtotalRow: document.getElementById("subtotalRow"),
    displaySubtotal: document.getElementById("displaySubtotal"),
    discountRow: document.getElementById("discountRow"),
    displayDiscountLabel: document.getElementById("displayDiscountLabel"),
    displayDiscount: document.getElementById("displayDiscount"),
    displayTaxable: document.getElementById("displayTaxable"),
    displayGst: document.getElementById("displayGst"),
    displayTotal: document.getElementById("displayTotal"),
    qrContainer: document.getElementById("qrcode"),
    payUpiBtn: document.getElementById("payUpiBtn"),

    // Passcode modal
    passkeyModal: document.getElementById("passkeyModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    passkeyForm: document.getElementById("passkeyForm"),
    passkeyInputGroup: document.getElementById("passkeyInputGroup"),
    passkeyInput: document.getElementById("passkeyInput"),
    passkeyError: document.getElementById("passkeyError")
  };

  // ===== SECTION SWITCHER (ONLY ONE ACTIVE AT A TIME) =====
  function showCheckoutSection() {
    el.adminSection.classList.add("hidden");
    el.checkoutSection.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showAdminSection() {
    populateAdminForm();
    el.checkoutSection.classList.add("hidden");
    el.adminSection.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===== HELPERS =====
  function formatINR(value) {
    return "₹" + Number(value).toFixed(2);
  }

  function round2(num) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
  }

  // ===== LOAD STATE FROM URL QUERY PARAMS =====
  function loadFromQueryParams() {
    const params = new URLSearchParams(window.location.search);

    if (params.has("id") && params.get("id").trim()) {
      const rawId = params.get("id").trim();
      state.orderId = rawId.startsWith("#") ? rawId : `#${rawId}`;
    }
    if (params.has("date") && params.get("date").trim()) {
      state.date = params.get("date").trim();
    }
    if (params.has("i1") && params.get("i1").trim()) {
      state.item1Name = params.get("i1").trim();
    }
    if (params.has("i2") && params.get("i2").trim()) {
      state.item2Name = params.get("i2").trim();
    }
    if (params.has("amt")) {
      const parsedAmt = parseFloat(params.get("amt"));
      if (!Number.isNaN(parsedAmt) && parsedAmt > 0) {
        state.amount = parsedAmt;
      }
    }
    if (params.has("dtype")) {
      const dt = params.get("dtype").toLowerCase();
      if (dt === "flat" || dt === "percent" || dt === "none") {
        state.discountType = dt;
      }
    }
    if (params.has("dval")) {
      const parsedVal = parseFloat(params.get("dval"));
      if (!Number.isNaN(parsedVal) && parsedVal >= 0) {
        state.discountValue = parsedVal;
      }
    }
  }

  // ===== BUILD SHAREABLE URL =====
  function buildShareableUrl() {
    const url = new URL(window.location.href);
    const params = new URLSearchParams();

    params.set("id", state.orderId.replace(/^#/, ""));
    params.set("date", state.date);
    params.set("amt", state.amount.toFixed(2));
    params.set("i1", state.item1Name);
    params.set("i2", state.item2Name);

    if (state.discountType !== "none" && state.discountValue > 0) {
      params.set("dtype", state.discountType);
      params.set("dval", String(state.discountValue));
    }

    url.search = params.toString();
    return url.toString();
  }

  // ===== RENDER CHECKOUT & QR =====
  function renderInvoice() {
    const baseAmount = Math.max(0, Number(state.amount) || 0);
    let discountAmount = 0;

    if (state.discountType === "flat") {
      discountAmount = Math.min(baseAmount, Math.max(0, Number(state.discountValue) || 0));
    } else if (state.discountType === "percent") {
      const pct = Math.min(100, Math.max(0, Number(state.discountValue) || 0));
      discountAmount = round2((baseAmount * pct) / 100);
    }

    const totalPayable = round2(Math.max(0, baseAmount - discountAmount));
    const taxableValue = round2(totalPayable / (1 + GST_RATE));
    const gstAmount = round2(totalPayable - taxableValue);

    const item1Price = round2(taxableValue * ITEM1_RATIO);
    const item2Price = round2(taxableValue - item1Price);

    // Update UI text
    el.displayDate.textContent = state.date;
    el.displayOrderId.textContent = state.orderId;
    el.displayItem1Name.textContent = state.item1Name;
    el.displayItem2Name.textContent = state.item2Name;
    el.displayItem1Price.textContent = formatINR(item1Price);
    el.displayItem2Price.textContent = formatINR(item2Price);
    el.displayTaxable.textContent = formatINR(taxableValue);
    el.displayGst.textContent = formatINR(gstAmount);
    el.displayTotal.textContent = formatINR(totalPayable);

    if (discountAmount > 0) {
      el.subtotalRow.classList.remove("hidden");
      el.discountRow.classList.remove("hidden");
      el.displaySubtotal.textContent = formatINR(baseAmount);
      el.displayDiscountLabel.textContent =
        state.discountType === "percent"
          ? `Discount (${state.discountValue}%)`
          : "Discount";
      el.displayDiscount.textContent = `-${formatINR(discountAmount)}`;
    } else {
      el.subtotalRow.classList.add("hidden");
      el.discountRow.classList.add("hidden");
    }

    // Build direct UPI link
    const cleanRef = state.orderId.replace(/[^a-zA-Z0-9_-]/g, "");
    const upiParams = new URLSearchParams({
      pa: MERCHANT_UPI_ID,
      pn: MERCHANT_NAME,
      tr: cleanRef,
      tn: `Order ${state.orderId}`,
      am: totalPayable.toFixed(2),
      cu: "INR"
    });
    const upiUrl = `upi://pay?${upiParams.toString()}`;

    el.payUpiBtn.href = upiUrl;
    el.payUpiBtn.innerHTML = `Pay ${formatINR(totalPayable)} via UPI &rarr;`;

    // Render Level-H QR Code
    el.qrContainer.innerHTML = "";
    if (typeof QRCode !== "undefined") {
      new QRCode(el.qrContainer, {
        text: upiUrl,
        width: 220,
        height: 220,
        colorDark: "#06151E",
        colorLight: "#FFFFFF",
        correctLevel: QRCode.CorrectLevel.H
      });
    }
  }

  // ===== ADMIN FORM SYNC =====
  function populateAdminForm() {
    el.cfgOrderId.value = state.orderId;
    el.cfgDate.value = state.date;
    el.cfgItem1.value = state.item1Name;
    el.cfgItem2.value = state.item2Name;
    el.cfgAmount.value = state.amount;
    el.cfgDiscountType.value = state.discountType;
    el.cfgDiscountValue.value = state.discountValue;
    toggleDiscountField();
  }

  function applyFormValuesToState() {
    const rawId = el.cfgOrderId.value.trim();
    if (rawId) {
      state.orderId = rawId.startsWith("#") ? rawId : `#${rawId}`;
    }
    state.date = el.cfgDate.value.trim() || getTodayFormatted();
    state.item1Name = el.cfgItem1.value.trim() || state.item1Name;
    state.item2Name = el.cfgItem2.value.trim() || state.item2Name;

    const newAmt = parseFloat(el.cfgAmount.value);
    if (!Number.isNaN(newAmt) && newAmt > 0) {
      state.amount = newAmt;
    }

    state.discountType = el.cfgDiscountType.value;
    state.discountValue =
      state.discountType === "none" ? 0 : Math.max(0, parseFloat(el.cfgDiscountValue.value) || 0);

    renderInvoice();
    window.history.replaceState({}, "", buildShareableUrl());
  }

  function toggleDiscountField() {
    if (el.cfgDiscountType.value === "none") {
      el.discountValueWrap.classList.add("hidden");
    } else {
      el.discountValueWrap.classList.remove("hidden");
    }
  }

  el.cfgDiscountType.addEventListener("change", toggleDiscountField);

  // ===== TRIPLE-TAP HEADER TO OPEN PASSCODE POP-UP =====
  let tapCount = 0;
  let tapTimer = null;

  el.adminTrigger.addEventListener("click", () => {
    tapCount += 1;
    clearTimeout(tapTimer);

    if (tapCount >= 3) {
      tapCount = 0;
      if (el.adminSection.classList.contains("hidden")) {
        openPasskeyModal();
      }
      return;
    }

    tapTimer = setTimeout(() => {
      tapCount = 0;
    }, 650);
  });

  function openPasskeyModal() {
    el.passkeyInput.value = "";
    el.passkeyError.classList.add("hidden");
    el.passkeyInputGroup.classList.remove("shake");
    el.passkeyModal.classList.remove("hidden");
    setTimeout(() => el.passkeyInput.focus(), 60);
  }

  function closePasskeyModal() {
    el.passkeyModal.classList.add("hidden");
  }

  el.closeModalBtn.addEventListener("click", closePasskeyModal);

  el.passkeyModal.addEventListener("click", (e) => {
    if (e.target === el.passkeyModal) {
      closePasskeyModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.passkeyModal.classList.contains("hidden")) {
      closePasskeyModal();
    }
  });

  // ===== PASSCODE VERIFICATION =====
  el.passkeyForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const entered = el.passkeyInput.value.trim();

    if (entered === ADMIN_PASSCODE) {
      closePasskeyModal();
      showAdminSection();
    } else {
      el.passkeyError.classList.remove("hidden");
      el.passkeyInputGroup.classList.remove("shake");
      void el.passkeyInputGroup.offsetWidth;
      el.passkeyInputGroup.classList.add("shake");
      el.passkeyInput.select();
    }
  });

  // ===== ADMIN FORM SUBMIT & ACTIONS =====
  el.adminForm.addEventListener("submit", (e) => {
    e.preventDefault();
    applyFormValuesToState();
    showCheckoutSection();
  });

  el.lockAdminBtn.addEventListener("click", showCheckoutSection);

  el.copyShareLinkBtn.addEventListener("click", async () => {
    applyFormValuesToState();
    const shareUrl = buildShareableUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      el.copyShareLinkBtn.textContent = "Link Copied ✓";
    } catch {
      window.prompt("Copy this invoice link:", shareUrl);
      el.copyShareLinkBtn.textContent = "Ready";
    }
    setTimeout(() => {
      el.copyShareLinkBtn.textContent = "Copy Shareable Link";
    }, 1800);
  });

  // ===== INITIALIZE =====
  loadFromQueryParams();
  renderInvoice();
})();
    
