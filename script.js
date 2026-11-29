(() => {
  "use strict";

  // ===== FIXED SYSTEM CONSTANTS =====
  const ADMIN_PASSCODE = "Udayip@2K26";
  const MERCHANT_NAME = "M/s Fin Tech Support LLP.";
  const MERCHANT_UPI_ID = "BHARATPE2L0U0P9U3U75646@unitype";
  const GST_RATE = 0.18;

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
    buyerName: "Akhil Mohan",
    buyerBio: "TATA Capital Finserv, Cochin",
    items: [
      { name: "Website Design & Temporary Hosting", desc: "", amount: 300 },
      { name: "PDF Edit with Static QR Code", desc: "", amount: 200 }
    ],
    discountType: "none", // "none" | "flat" | "percent"
    discountValue: 0,
    showNote: true,
    disclaimerText: "This invoice is issued electronically by Fin Tech Support LLP. Please verify the invoice details and payment amount before completing the transaction. Payments once made are subject to the agreed terms and conditions.",
    showDisclaimer: true
  };

  let qrCodeInstance = null;

  // ===== DOM ELEMENTS =====
  const el = {
    adminTrigger: document.getElementById("adminTrigger"),
    logoutAdminBtn: document.getElementById("logoutAdminBtn"),
    adminSection: document.getElementById("adminSection"),
    checkoutSection: document.getElementById("checkoutSection"),
    siteFooter: document.getElementById("siteFooter"),

    // Admin form
    adminForm: document.getElementById("adminForm"),
    cfgOrderId: document.getElementById("cfgOrderId"),
    cfgDate: document.getElementById("cfgDate"),
    cfgBuyerName: document.getElementById("cfgBuyerName"),
    cfgBuyerBio: document.getElementById("cfgBuyerBio"),
    adminItemsList: document.getElementById("adminItemsList"),
    addItemBtn: document.getElementById("addItemBtn"),
    cfgDiscountType: document.getElementById("cfgDiscountType"),
    cfgDiscountValue: document.getElementById("cfgDiscountValue"),
    discountValueWrap: document.getElementById("discountValueWrap"),
    cfgShowNote: document.getElementById("cfgShowNote"),
    cfgShowDisclaimer: document.getElementById("cfgShowDisclaimer"),
    cfgDisclaimerText: document.getElementById("cfgDisclaimerText"),
    copyShareLinkBtn: document.getElementById("copyShareLinkBtn"),
    shareWhatsappBtn: document.getElementById("shareWhatsappBtn"),

    // Checkout display
    displayDate: document.getElementById("displayDate"),
    displayOrderId: document.getElementById("displayOrderId"),
    billedToBlock: document.getElementById("billedToBlock"),
    displayBilledTo: document.getElementById("displayBilledTo"),
    checkoutItemsList: document.getElementById("checkoutItemsList"),
    subtotalRow: document.getElementById("subtotalRow"),
    displaySubtotal: document.getElementById("displaySubtotal"),
    discountRow: document.getElementById("discountRow"),
    displayDiscountLabel: document.getElementById("displayDiscountLabel"),
    displayDiscount: document.getElementById("displayDiscount"),
    displayTaxable: document.getElementById("displayTaxable"),
    displayGst: document.getElementById("displayGst"),
    displayTotal: document.getElementById("displayTotal"),
    qrContainer: document.getElementById("qrcode"),
    saveQrBtn: document.getElementById("saveQrBtn"),
    copyUpiBtn: document.getElementById("copyUpiBtn"),
    copyUpiLabel: document.getElementById("copyUpiLabel"),
    payUpiBtn: document.getElementById("payUpiBtn"),
    supportNoteBlock: document.getElementById("supportNoteBlock"),
    invoiceDisclaimerBlock: document.getElementById("invoiceDisclaimerBlock"),
    displayDisclaimerText: document.getElementById("displayDisclaimerText"),

    // Passcode modal
    passkeyModal: document.getElementById("passkeyModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    passkeyForm: document.getElementById("passkeyForm"),
    passkeyInputGroup: document.getElementById("passkeyInputGroup"),
    passkeyInput: document.getElementById("passkeyInput"),
    passkeyError: document.getElementById("passkeyError")
  };

  // ===== HELPERS =====
  function formatINR(value) {
    return "₹" + Number(value).toFixed(2);
  }

  function round2(num) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function calculateTotals() {
    const baseAmount = round2(
      state.items.reduce((sum, item) => sum + Math.max(0, Number(item.amount) || 0), 0)
    );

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

    return { baseAmount, discountAmount, totalPayable, taxableValue, gstAmount };
  }

  // ===== EXCLUSIVE SECTION SWITCHER =====
  function showCheckoutSection() {
    el.adminSection.classList.add("hidden");
    el.logoutAdminBtn.classList.add("hidden");
    el.checkoutSection.classList.remove("hidden");
    el.siteFooter.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showAdminSection() {
    populateAdminForm();
    el.checkoutSection.classList.add("hidden");
    el.siteFooter.classList.add("hidden");
    el.adminSection.classList.remove("hidden");
    el.logoutAdminBtn.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    if (params.has("bn")) {
      state.buyerName = params.get("bn").trim();
    }
    if (params.has("bb")) {
      state.buyerBio = params.get("bb").trim();
    }
    if (params.has("note")) {
      state.showNote = params.get("note") !== "0";
    }
    if (params.has("disclaimer")) {
      state.disclaimerText = params.get("disclaimer");
    }
    if (params.has("showDisclaimer")) {
      state.showDisclaimer = params.get("showDisclaimer") !== "0";
    }

    // Dynamic items JSON format: ?items=[["Name","Desc",300],...]
    if (params.has("items")) {
      try {
        const parsed = JSON.parse(params.get("items"));
        if (Array.isArray(parsed) && parsed.length > 0) {
          state.items = parsed.map((row) => ({
            name: String(row[0] || "Item"),
            desc: String(row[1] || ""),
            amount: Math.max(0, parseFloat(row[2]) || 0)
          }));
        }
      } catch {
        // Fallback to defaults if malformed
      }
    } else if (params.has("amt") || params.has("i1") || params.has("i2")) {
      // Backward compatibility with legacy ?i1=...&i2=...&amt=... links
      const amt = Math.max(0, parseFloat(params.get("amt")) || 500);
      const a1 = round2(amt * 0.6);
      const a2 = round2(amt - a1);
      state.items = [
        { name: params.get("i1") || "Website Design & Temporary Hosting", desc: "", amount: a1 },
        { name: params.get("i2") || "PDF Edit with Static QR Code", desc: "", amount: a2 }
      ];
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
    params.set("bn", state.buyerName);
    params.set("bb", state.buyerBio);
    params.set(
      "items",
      JSON.stringify(state.items.map((i) => [i.name, i.desc, round2(i.amount)]))
    );
    params.set("note", state.showNote ? "1" : "0");
    params.set("disclaimer", state.disclaimerText);
    params.set("showDisclaimer", state.showDisclaimer ? "1" : "0");

    if (state.discountType !== "none" && state.discountValue > 0) {
      params.set("dtype", state.discountType);
      params.set("dval", String(state.discountValue));
    }

    url.search = params.toString();
    return url.toString();
  }

  // ===== RENDER CHECKOUT & STYLED MONOCHROME QR =====
  function renderInvoice() {
    const { baseAmount, discountAmount, totalPayable, taxableValue, gstAmount } = calculateTotals();

    el.displayDate.textContent = state.date;
    el.displayOrderId.textContent = state.orderId;

    // Billed To
    if (state.buyerName || state.buyerBio) {
      el.billedToBlock.classList.remove("hidden");
      const lines = [];
      if (state.buyerName) lines.push(`<strong>${escapeHtml(state.buyerName)}</strong>`);
      if (state.buyerBio) lines.push(escapeHtml(state.buyerBio));
      el.displayBilledTo.innerHTML = lines.join("<br />");
    } else {
      el.billedToBlock.classList.add("hidden");
    }

    // Dynamic Items
    el.checkoutItemsList.innerHTML = state.items
      .map(
        (item) => `
        <div class="item-row">
          <div class="item-info">
            <span class="item-name">${escapeHtml(item.name)}</span>
            ${item.desc ? `<span class="item-desc">${escapeHtml(item.desc)}</span>` : ""}
          </div>
          <span class="item-price">${formatINR(item.amount)}</span>
        </div>`
      )
      .join("");

    // Summary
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

    // Support Note toggle
    if (state.showNote) {
      el.supportNoteBlock.classList.remove("hidden");
    } else {
      el.supportNoteBlock.classList.add("hidden");
    }

    // Invoice Disclaimer
    el.displayDisclaimerText.textContent = state.disclaimerText;
    if (state.showDisclaimer && state.disclaimerText.trim()) {
      el.invoiceDisclaimerBlock.classList.remove("hidden");
    } else {
      el.invoiceDisclaimerBlock.classList.add("hidden");
    }

    // Direct UPI intent link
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

    // Monochrome Styled QR Code (Circular dots + rounded frames + centre astronaut)
    if (typeof QRCodeStyling !== "undefined") {
      const qrConfig = {
        width: 224,
        height: 224,
        type: "canvas",
        data: upiUrl,
        margin: 4,
        image: "astronaut.png",
        qrOptions: {
          errorCorrectionLevel: "H"
        },
        imageOptions: {
          hideBackgroundDots: true,
          imageSize: 0.25,
          margin: 5,
          crossOrigin: "anonymous"
        },
        dotsOptions: {
          color: "#102E4A",
          type: "rounded"
        },
        cornersSquareOptions: {
          color: "#20A58A",
          type: "extra-rounded"
        },
        cornersDotOptions: {
          color: "#102E4A",
          type: "square"
        },
        backgroundOptions: {
          color: "#FFFFFF"
        }
      };

      if (!qrCodeInstance) {
        el.qrContainer.innerHTML = "";
        qrCodeInstance = new QRCodeStyling(qrConfig);
        qrCodeInstance.append(el.qrContainer);
      } else {
        qrCodeInstance.update(qrConfig);
      }
    }
  }

  // ===== ADMIN DYNAMIC ITEMS UI =====
  function createAdminItemRow(item = { name: "", desc: "", amount: "" }) {
    const row = document.createElement("div");
    row.className = "admin-item-row";
    row.innerHTML = `
      <div class="admin-item-inputs">
        <input type="text" class="admin-item-name-input" placeholder="Item name" value="${escapeHtml(item.name)}" />
        <input type="text" class="admin-item-desc-input" placeholder="Short description (optional)" value="${escapeHtml(item.desc || "")}" />
      </div>
      <input type="number" class="admin-item-amt-input" placeholder="₹0" min="0" step="0.01" value="${item.amount !== "" ? item.amount : ""}" />
      <button type="button" class="btn-remove-item" aria-label="Remove item">&times;</button>
    `;

    row.querySelector(".btn-remove-item").addEventListener("click", () => {
      if (el.adminItemsList.children.length > 1) {
        row.remove();
      } else {
        row.querySelector(".admin-item-name-input").value = "";
        row.querySelector(".admin-item-desc-input").value = "";
        row.querySelector(".admin-item-amt-input").value = "";
      }
    });

    el.adminItemsList.appendChild(row);
  }

  function populateAdminForm() {
    el.cfgOrderId.value = state.orderId;
    el.cfgDate.value = state.date;
    el.cfgBuyerName.value = state.buyerName;
    el.cfgBuyerBio.value = state.buyerBio;
    el.cfgDiscountType.value = state.discountType;
    el.cfgDiscountValue.value = state.discountValue;
    el.cfgShowNote.checked = state.showNote;
    el.cfgShowDisclaimer.checked = state.showDisclaimer;
    el.cfgDisclaimerText.value = state.disclaimerText;

    el.adminItemsList.innerHTML = "";
    state.items.forEach((item) => createAdminItemRow(item));
    toggleDiscountField();
  }

  function readAdminItems() {
    const rows = Array.from(el.adminItemsList.querySelectorAll(".admin-item-row"));
    const parsed = rows
      .map((row) => ({
        name: row.querySelector(".admin-item-name-input").value.trim(),
        desc: row.querySelector(".admin-item-desc-input").value.trim(),
        amount: Math.max(0, parseFloat(row.querySelector(".admin-item-amt-input").value) || 0)
      }))
      .filter((item) => item.name.length > 0 || item.amount > 0);

    return parsed.length > 0 ? parsed : [{ name: "Service Charge", desc: "", amount: 0 }];
  }

  function applyFormValuesToState() {
    const rawId = el.cfgOrderId.value.trim();
    if (rawId) {
      state.orderId = rawId.startsWith("#") ? rawId : `#${rawId}`;
    }
    state.date = el.cfgDate.value.trim() || getTodayFormatted();
    state.buyerName = el.cfgBuyerName.value.trim();
    state.buyerBio = el.cfgBuyerBio.value.trim();
    state.items = readAdminItems();
    state.discountType = el.cfgDiscountType.value;
    state.discountValue =
      state.discountType === "none" ? 0 : Math.max(0, parseFloat(el.cfgDiscountValue.value) || 0);
    state.showNote = el.cfgShowNote.checked;
    state.showDisclaimer = el.cfgShowDisclaimer.checked;
    state.disclaimerText = el.cfgDisclaimerText.value.trim();

    renderInvoice();
    window.history.replaceState({}, "", buildShareableUrl());
  }

  function toggleDiscountField() {
    const isNone = el.cfgDiscountType.value === "none";
    el.discountValueWrap.style.visibility = isNone ? "hidden" : "visible";
    el.cfgDiscountValue.disabled = isNone;
  }

  el.cfgDiscountType.addEventListener("change", toggleDiscountField);
  el.addItemBtn.addEventListener("click", () => createAdminItemRow());

  // ===== SAVE QR & COPY UPI =====
  el.saveQrBtn.addEventListener("click", () => {
    if (qrCodeInstance) {
      const cleanName = state.orderId.replace(/[^a-zA-Z0-9_-]/g, "") || "fintech-qr";
      qrCodeInstance.download({ name: `FinTech_${cleanName}`, extension: "png" });
    }
  });

  el.copyUpiBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(MERCHANT_UPI_ID);
      el.copyUpiLabel.textContent = "Copied";
    } catch {
      window.prompt("Copy UPI ID:", MERCHANT_UPI_ID);
    }
    setTimeout(() => {
      el.copyUpiLabel.textContent = "Copy";
    }, 1600);
  });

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

  // ===== ADMIN FORM SUBMIT & SHARE ACTIONS =====
  el.adminForm.addEventListener("submit", (e) => {
    e.preventDefault();
    applyFormValuesToState();
    showCheckoutSection();
  });

  el.logoutAdminBtn.addEventListener("click", showCheckoutSection);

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

  el.shareWhatsappBtn.addEventListener("click", () => {
    applyFormValuesToState();
    const shareUrl = buildShareableUrl();
    const { totalPayable } = calculateTotals();
    const greeting = state.buyerName ? `Hi ${state.buyerName}, ` : "Hi, ";
    const message = `${greeting}here is your invoice (${state.orderId}) for ${formatINR(totalPayable)}:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  });

  // ===== INITIALIZE =====
  loadFromQueryParams();
  renderInvoice();
})();
    
