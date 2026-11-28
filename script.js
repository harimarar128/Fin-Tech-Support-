// ===== CONFIGURATION =====
const ADMIN_PASSKEY = "keshu123"; // Change your passkey here

const invoiceState = {
  date: "28 Nov 2026",
  orderId: "#ORD_PDF1205",
  item1Name: "Website Design & Temporary Hosting",
  item2Name: "PDF Edit with Static QR Code",
  grossTotal: 500.0,
  discountType: "none", // "none" | "flat" | "percent"
  discountValue: 0,
  merchantName: "M/s Fin Tech Support LLP.",
  upiId: "BHARATPE.9000005646@unitype", // Replace with your exact BharatPe UPI ID
  maskedUpiId: "BHARATPE••••••••5646@unitype"
};

// ===== DOM REFERENCES =====
const el = {
  displayDate: document.getElementById("displayDate"),
  displayOrderId: document.getElementById("displayOrderId"),
  displayItem1Name: document.getElementById("displayItem1Name"),
  displayItem1Price: document.getElementById("displayItem1Price"),
  displayItem2Name: document.getElementById("displayItem2Name"),
  displayItem2Price: document.getElementById("displayItem2Price"),
  displayTaxable: document.getElementById("displayTaxable"),
  displayGst: document.getElementById("displayGst"),
  discountRow: document.getElementById("discountRow"),
  displayDiscountLabel: document.getElementById("displayDiscountLabel"),
  displayDiscount: document.getElementById("displayDiscount"),
  displayTotal: document.getElementById("displayTotal"),
  displayMerchantName: document.getElementById("displayMerchantName"),
  displayUpiId: document.getElementById("displayUpiId"),
  payUpiBtn: document.getElementById("payUpiBtn"),
  qrContainer: document.getElementById("qrcode"),

  // Admin & Modals
  adminTrigger: document.getElementById("adminTrigger"),
  adminPanel: document.getElementById("adminPanel"),
  lockAdminBtn: document.getElementById("lockAdminBtn"),
  applySettingsBtn: document.getElementById("applySettingsBtn"),
  passkeyModal: document.getElementById("passkeyModal"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  passkeyForm: document.getElementById("passkeyForm"),
  passkeyInput: document.getElementById("passkeyInput"),
  passkeyError: document.getElementById("passkeyError"),

  // Settings Inputs
  cfgOrderId: document.getElementById("cfgOrderId"),
  cfgDate: document.getElementById("cfgDate"),
  cfgItem1: document.getElementById("cfgItem1"),
  cfgItem2: document.getElementById("cfgItem2"),
  cfgAmount: document.getElementById("cfgAmount"),
  cfgDiscountType: document.getElementById("cfgDiscountType"),
  cfgDiscountValue: document.getElementById("cfgDiscountValue"),
  discountValueWrap: document.getElementById("discountValueWrap"),
  cfgUpiId: document.getElementById("cfgUpiId"),
  cfgMaskedUpi: document.getElementById("cfgMaskedUpi"),

  // Trouble Modal
  troubleLink: document.getElementById("troubleLink"),
  troubleModal: document.getElementById("troubleModal"),
  closeTroubleBtn: document.getElementById("closeTroubleBtn"),
  copyUpiText: document.getElementById("copyUpiText"),
  copyUpiBtn: document.getElementById("copyUpiBtn")
};

// ===== FORMATTER =====
function formatINR(num) {
  return "₹" + Number(num).toFixed(2);
}

// ===== CORE RENDER =====
function renderInvoice() {
  const gross = Math.max(0, Number(invoiceState.grossTotal) || 0);
  let discountAmt = 0;

  if (invoiceState.discountType === "flat") {
    discountAmt = Math.min(gross, Math.max(0, Number(invoiceState.discountValue) || 0));
  } else if (invoiceState.discountType === "percent") {
    const pct = Math.min(100, Math.max(0, Number(invoiceState.discountValue) || 0));
    discountAmt = (gross * pct) / 100;
  }

  const finalPayable = Math.max(0, +(gross - discountAmt).toFixed(2));

  // Reverse-calculate 18% GST from final payable and split taxable 60:40
  const taxable = +(finalPayable / 1.18).toFixed(2);
  const gst = +(finalPayable - taxable).toFixed(2);
  const item1Price = +(taxable * 0.6).toFixed(2);
  const item2Price = +(taxable - item1Price).toFixed(2);

  // Update DOM
  el.displayDate.textContent = invoiceState.date;
  el.displayOrderId.textContent = invoiceState.orderId;
  el.displayItem1Name.textContent = invoiceState.item1Name;
  el.displayItem2Name.textContent = invoiceState.item2Name;
  el.displayItem1Price.textContent = formatINR(item1Price);
  el.displayItem2Price.textContent = formatINR(item2Price);
  el.displayTaxable.textContent = formatINR(taxable);
  el.displayGst.textContent = formatINR(gst);
  el.displayTotal.textContent = formatINR(finalPayable);

  if (discountAmt > 0) {
    el.discountRow.classList.remove("hidden");
    el.displayDiscountLabel.textContent =
      invoiceState.discountType === "percent"
        ? `Discount (${invoiceState.discountValue}%)`
        : "Discount";
    el.displayDiscount.textContent = "-" + formatINR(discountAmt);
  } else {
    el.discountRow.classList.add("hidden");
  }

  el.displayMerchantName.textContent = invoiceState.merchantName;
  el.displayUpiId.textContent = invoiceState.maskedUpiId;
  el.copyUpiText.textContent = invoiceState.upiId;

  // Build UPI deep link
  const upiParams = new URLSearchParams({
    pa: invoiceState.upiId,
    pn: invoiceState.merchantName,
    tr: invoiceState.orderId.replace("#", ""),
    tn: `Order ${invoiceState.orderId}`,
    am: finalPayable.toFixed(2),
    cu: "INR"
  });
  const upiUrl = `upi://pay?${upiParams.toString()}`;

  el.payUpiBtn.href = upiUrl;
  el.payUpiBtn.innerHTML = `Pay ${formatINR(finalPayable)} via UPI &rarr;`;

  // Regenerate QR Code
  el.qrContainer.innerHTML = "";
  new QRCode(el.qrContainer, {
    text: upiUrl,
    width: 220,
    height: 220,
    colorDark: "#0a141f",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
}

// ===== SYNC SETTINGS FORM =====
function populateSettingsForm() {
  el.cfgOrderId.value = invoiceState.orderId;
  el.cfgDate.value = invoiceState.date;
  el.cfgItem1.value = invoiceState.item1Name;
  el.cfgItem2.value = invoiceState.item2Name;
  el.cfgAmount.value = invoiceState.grossTotal;
  el.cfgDiscountType.value = invoiceState.discountType;
  el.cfgDiscountValue.value = invoiceState.discountValue;
  el.cfgUpiId.value = invoiceState.upiId;
  el.cfgMaskedUpi.value = invoiceState.maskedUpiId;
  toggleDiscountInput();
}

function toggleDiscountInput() {
  if (el.cfgDiscountType.value === "none") {
    el.discountValueWrap.classList.add("hidden");
  } else {
    el.discountValueWrap.classList.remove("hidden");
  }
}

el.cfgDiscountType.addEventListener("change", toggleDiscountInput);

// ===== ADMIN TRIGGER (3 quick taps on fintech logo) =====
let tapCount = 0;
let tapTimer = null;

el.adminTrigger.addEventListener("click", () => {
  tapCount++;
  clearTimeout(tapTimer);
  if (tapCount >= 3) {
    tapCount = 0;
    if (el.adminPanel.classList.contains("hidden")) {
      el.passkeyInput.value = "";
      el.passkeyError.classList.add("hidden");
      el.passkeyModal.classList.remove("hidden");
      setTimeout(() => el.passkeyInput.focus(), 50);
    }
  } else {
    tapTimer = setTimeout(() => {
      tapCount = 0;
    }, 600);
  }
});

// ===== PASSKEY MODAL =====
el.closeModalBtn.addEventListener("click", () => {
  el.passkeyModal.classList.add("hidden");
});

el.passkeyForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (el.passkeyInput.value.trim() === ADMIN_PASSKEY) {
    el.passkeyModal.classList.add("hidden");
    populateSettingsForm();
    el.adminPanel.classList.remove("hidden");
  } else {
    el.passkeyError.classList.remove("hidden");
    el.passkeyInput.select();
  }
});

el.lockAdminBtn.addEventListener("click", () => {
  el.adminPanel.classList.add("hidden");
});

el.applySettingsBtn.addEventListener("click", () => {
  invoiceState.orderId = el.cfgOrderId.value.trim() || invoiceState.orderId;
  invoiceState.date = el.cfgDate.value.trim() || invoiceState.date;
  invoiceState.item1Name = el.cfgItem1.value.trim() || invoiceState.item1Name;
  invoiceState.item2Name = el.cfgItem2.value.trim() || invoiceState.item2Name;
  invoiceState.grossTotal = parseFloat(el.cfgAmount.value) || 0;
  invoiceState.discountType = el.cfgDiscountType.value;
  invoiceState.discountValue = parseFloat(el.cfgDiscountValue.value) || 0;
  invoiceState.upiId = el.cfgUpiId.value.trim() || invoiceState.upiId;
  invoiceState.maskedUpiId = el.cfgMaskedUpi.value.trim() || invoiceState.maskedUpiId;

  renderInvoice();
});

// ===== HAVING TROUBLE MODAL =====
el.troubleLink.addEventListener("click", (e) => {
  e.preventDefault();
  el.troubleModal.classList.remove("hidden");
});

el.closeTroubleBtn.addEventListener("click", () => {
  el.troubleModal.classList.add("hidden");
});

el.copyUpiBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(invoiceState.upiId);
    el.copyUpiBtn.textContent = "Copied!";
    setTimeout(() => (el.copyUpiBtn.textContent = "Copy"), 1800);
  } catch {
    el.copyUpiBtn.textContent = "Failed";
  }
});

// Close modals on backdrop click
[el.passkeyModal, el.troubleModal].forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });
});

// ===== INIT =====
renderInvoice();
    
