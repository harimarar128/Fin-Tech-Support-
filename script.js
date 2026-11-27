const ADMIN_PASS = ["Udayip", "@2K26"].join("");
const DEFAULT_UPI = ["BHARATPE", "2L0U0P9U", "3U75646", "@unitype"].join("");
const WA_NUMBER = "919143374502";

// Playful Astronaut SVG (crisp at any size)
function getAstroSvg(size = 28) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Helmet Ears -->
      <rect x="7" y="25" width="7" height="14" rx="3.5" fill="#D9E1D9" stroke="#232924" stroke-width="2.2"/>
      <rect x="50" y="25" width="7" height="14" rx="3.5" fill="#D9E1D9" stroke="#232924" stroke-width="2.2"/>
      <!-- Helmet Shell -->
      <circle cx="32" cy="31" r="21" fill="#FDFBF7" stroke="#232924" stroke-width="2.4"/>
      <!-- Glossy Visor -->
      <rect x="17" y="19" width="30" height="21" rx="10.5" fill="#232924"/>
      <!-- Visor Reflection -->
      <path d="M23 24.5C25.5 22.5 29.5 22 33 22.8" stroke="#F4EFE8" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="39" cy="24.5" r="1.6" fill="#A7B8A7"/>
      <!-- Cute Eyes / Smile Glint -->
      <circle cx="26.5" cy="31.5" r="1.8" fill="#A7B8A7"/>
      <circle cx="37.5" cy="31.5" r="1.8" fill="#A7B8A7"/>
      <!-- Collar / Suit Rim -->
      <path d="M18 49C22 52.5 26.8 54 32 54C37.2 54 42 52.5 46 49" stroke="#6B7F6E" stroke-width="3.2" stroke-linecap="round"/>
    </svg>`;
}

const state = {
  amount: 500,
  discount: 0,
  discountType: "flat", // "flat" | "percent"
  name: "M/s Fin Tech Support LLP.",
  upi: DEFAULT_UPI,
  ref: "#ORD_PDF1205",
  logoDataUrl: null
};

// Sections & Modal
const settingsSection = document.getElementById("settingsSection");
const checkoutSection = document.getElementById("checkoutSection");
const authModal = document.getElementById("authModal");
const passwordInput = document.getElementById("passwordInput");
const authError = document.getElementById("authError");

// Settings Inputs
const setAmount = document.getElementById("setAmount");
const setDiscount = document.getElementById("setDiscount");
const toggleFlat = document.getElementById("toggleFlat");
const togglePercent = document.getElementById("togglePercent");
const setName = document.getElementById("setName");
const setUpi = document.getElementById("setUpi");
const setRef = document.getElementById("setRef");
const setLogo = document.getElementById("setLogo");

let draftDiscountType = "flat";

function formatINR(num) {
  return "₹" + Number(num).toFixed(2);
}

function maskUpi(upi) {
  const parts = upi.split("@");
  if (parts.length !== 2) return upi;
  const handle = parts[0];
  if (handle.length <= 8) return upi;
  return `${handle.slice(0, 8)}••••••••${handle.slice(-4)}@${parts[1]}`;
}

function calculateTotals(baseAmt, discVal, discType) {
  const base = Math.max(1, parseFloat(baseAmt) || 500);
  const item1 = +(base * 0.6).toFixed(2);
  const item2 = +(base - item1).toFixed(2);

  let rawDisc = Math.max(0, parseFloat(discVal) || 0);
  let discountAmt = 0;

  if (discType === "percent") {
    rawDisc = Math.min(99, rawDisc);
    discountAmt = +(base * (rawDisc / 100)).toFixed(2);
  } else {
    discountAmt = Math.min(base - 1, rawDisc);
  }

  const finalTotal = +(Math.max(1, base - discountAmt)).toFixed(2);
  const taxable = +(finalTotal / 1.18).toFixed(2);
  const gst = +(finalTotal - taxable).toFixed(2);

  return { base, item1, item2, discountAmt, rawDisc, finalTotal, taxable, gst };
}

function updateSettingsPreview() {
  const t = calculateTotals(setAmount.value, setDiscount.value, draftDiscountType);
  document.getElementById("prevItem1").textContent = formatINR(t.item1);
  document.getElementById("prevItem2").textContent = formatINR(t.item2);
  document.getElementById("prevGst").textContent = `${formatINR(t.taxable)} + ${formatINR(t.gst)}`;
  document.getElementById("prevFinal").textContent = formatINR(t.finalTotal);

  const prevDiscRow = document.getElementById("prevDiscountRow");
  if (t.discountAmt > 0) {
    prevDiscRow.classList.remove("hidden");
    document.getElementById("prevDiscount").textContent = `- ${formatINR(t.discountAmt)}`;
  } else {
    prevDiscRow.classList.add("hidden");
  }
}

function renderCheckout() {
  const t = calculateTotals(state.amount, state.discount, state.discountType);

  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
  document.getElementById("currentDateDisplay").textContent = today;
  document.title = `Pay ${formatINR(t.finalTotal)} — Fin Tech Support`;

  document.getElementById("merchantNameDisplay").textContent = state.name;
  document.getElementById("orderRefDisplay").textContent = state.ref;
  document.getElementById("item1PriceDisplay").textContent = formatINR(t.item1);
  document.getElementById("item2PriceDisplay").textContent = formatINR(t.item2);
  document.getElementById("taxableAmountDisplay").textContent = formatINR(t.taxable);
  document.getElementById("gstAmountDisplay").textContent = formatINR(t.gst);
  document.getElementById("totalAmountDisplay").textContent = formatINR(t.finalTotal);
  document.getElementById("maskedUpiDisplay").textContent = maskUpi(state.upi);

  // Discount display
  const discRow = document.getElementById("summaryDiscountRow");
  const strikeEl = document.getElementById("strikeAmountDisplay");
  if (t.discountAmt > 0) {
    discRow.classList.remove("hidden");
    strikeEl.classList.remove("hidden");
    const label = state.discountType === "percent" ? `Discount (${t.rawDisc}%)` : "Discount";
    document.getElementById("summaryDiscountLabel").textContent = label;
    document.getElementById("summaryDiscountValue").textContent = `- ${formatINR(t.discountAmt)}`;
    strikeEl.textContent = formatINR(t.base);
  } else {
    discRow.classList.add("hidden");
    strikeEl.classList.add("hidden");
  }

  // Astronauts
  const logoEl = document.getElementById("logoDisplay");
  logoEl.innerHTML = state.logoDataUrl
    ? `<img src="${state.logoDataUrl}" alt="Logo" />`
    : getAstroSvg(30);

  document.getElementById("qrCenterAstro").innerHTML = getAstroSvg(24);
  document.getElementById("modalAstroAvatar").innerHTML = getAstroSvg(46);

  // WhatsApp prefill
  const waText = `Hi Fin Tech Support, I have a query regarding Order ${state.ref} (${formatINR(t.finalTotal)}).`;
  document.getElementById("waSupportLink").href =
    `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waText)}`;

  // UPI Link & QR (Level H for center logo scannability)
  const cleanNote = state.ref.replace(/[^a-zA-Z0-9_-]/g, "") || "ORD_PDF1205";
  const upiUri =
    `upi://pay?pa=${encodeURIComponent(state.upi)}` +
    `&pn=${encodeURIComponent(state.name)}` +
    `&am=${t.finalTotal.toFixed(2)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(cleanNote)}`;

  const payBtn = document.getElementById("upiPayBtn");
  payBtn.setAttribute("href", upiUri);
  payBtn.textContent = `Pay ${formatINR(t.finalTotal)} via UPI →`;

  const qrContainer = document.getElementById("qrcode");
  qrContainer.innerHTML = "";
  new QRCode(qrContainer, {
    text: upiUri,
    width: 184,
    height: 184,
    colorDark: "#232924",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });
}

function loadFromUrl() {
  const p = new URLSearchParams(window.location.search);
  if (p.get("amt") && !isNaN(parseFloat(p.get("amt")))) state.amount = parseFloat(p.get("amt"));
  if (p.get("disc") && !isNaN(parseFloat(p.get("disc")))) state.discount = parseFloat(p.get("disc"));
  if (p.get("dtype") === "percent" || p.get("dtype") === "flat") state.discountType = p.get("dtype");
  if (p.get("ref")) state.ref = p.get("ref");
  if (p.get("name")) state.name = p.get("name");
}

function setToggleUI(type) {
  draftDiscountType = type;
  toggleFlat.classList.toggle("active", type === "flat");
  togglePercent.classList.toggle("active", type === "percent");
  updateSettingsPreview();
}

function showSettings() {
  setAmount.value = state.amount;
  setDiscount.value = state.discount || "";
  setName.value = state.name;
  setUpi.value = state.upi;
  setRef.value = state.ref;
  setToggleUI(state.discountType);

  checkoutSection.classList.add("hidden");
  settingsSection.classList.remove("hidden");
  window.scrollTo(0, 0);
}

function showCheckout() {
  settingsSection.classList.add("hidden");
  checkoutSection.classList.remove("hidden");
  window.scrollTo(0, 0);
}

// Secret Trigger: Triple-Tap OR 1-second Long-Press on Header Astronaut
const astroTrigger = document.getElementById("astroTrigger");
let tapCount = 0;
let tapTimer = null;
let holdTimer = null;

astroTrigger.addEventListener("click", () => {
  tapCount++;
  clearTimeout(tapTimer);
  if (tapCount >= 3) {
    tapCount = 0;
    openAuthModal();
  } else {
    tapTimer = setTimeout(() => { tapCount = 0; }, 1200);
  }
});

astroTrigger.addEventListener("pointerdown", () => {
  holdTimer = setTimeout(() => {
    tapCount = 0;
    openAuthModal();
  }, 900);
});

["pointerup", "pointerleave", "pointercancel"].forEach(evt => {
  astroTrigger.addEventListener(evt, () => clearTimeout(holdTimer));
});

if (window.location.hash === "#setup") {
  setTimeout(openAuthModal, 200);
}

function openAuthModal() {
  passwordInput.value = "";
  authError.textContent = "";
  authModal.classList.remove("hidden");
  setTimeout(() => passwordInput.focus(), 120);
}

function closeAuthModal() {
  authModal.classList.add("hidden");
}

function attemptUnlock() {
  if (passwordInput.value === ADMIN_PASS) {
    closeAuthModal();
    showSettings();
  } else {
    authError.textContent = "Incorrect passcode. Try again.";
    passwordInput.select();
  }
}

document.getElementById("cancelAuthBtn").addEventListener("click", closeAuthModal);
document.getElementById("unlockAuthBtn").addEventListener("click", attemptUnlock);
passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") attemptUnlock();
});

// Settings Events
setAmount.addEventListener("input", updateSettingsPreview);
setDiscount.addEventListener("input", updateSettingsPreview);
toggleFlat.addEventListener("click", () => setToggleUI("flat"));
togglePercent.addEventListener("click", () => setToggleUI("percent"));

document.querySelectorAll(".chip").forEach(chip => {
  chip.addEventListener("click", () => {
    setAmount.value = chip.dataset.amt;
    updateSettingsPreview();
  });
});

setLogo.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => { state.logoDataUrl = ev.target.result; };
  reader.readAsDataURL(file);
});

document.getElementById("closeSettingsBtn").addEventListener("click", showCheckout);

document.getElementById("updateCartBtn").addEventListener("click", () => {
  const newAmt = parseFloat(setAmount.value);
  if (!newAmt || newAmt <= 0) {
    alert("Please enter a valid base amount.");
    return;
  }
  state.amount = newAmt;
  state.discount = parseFloat(setDiscount.value) || 0;
  state.discountType = draftDiscountType;
  state.name = setName.value.trim() || "M/s Fin Tech Support LLP.";
  state.upi = setUpi.value.trim() || DEFAULT_UPI;
  state.ref = setRef.value.trim() || "#ORD_PDF1205";

  renderCheckout();
  showCheckout();
});

document.getElementById("copyLinkBtn").addEventListener("click", async () => {
  const amt = parseFloat(setAmount.value) || state.amount;
  const disc = parseFloat(setDiscount.value) || 0;
  const ref = setRef.value.trim() || state.ref;
  const baseUrl = window.location.origin + window.location.pathname;

  const params = new URLSearchParams({ amt, ref });
  if (disc > 0) {
    params.set("disc", disc);
    params.set("dtype", draftDiscountType);
  }

  const shareUrl = `${baseUrl}?${params.toString()}`;
  try {
    await navigator.clipboard.writeText(shareUrl);
    alert("Client checkout link copied!");
  } catch {
    prompt("Copy this client checkout link:", shareUrl);
  }
});

document.getElementById("downloadQrBtn").addEventListener("click", () => {
  const qrCanvas = document.querySelector("#qrcode canvas");
  if (!qrCanvas) return;

  const pad = 24;
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = qrCanvas.width + pad * 2;
  exportCanvas.height = qrCanvas.height + pad * 2;

  const ctx = exportCanvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  ctx.drawImage(qrCanvas, pad, pad);

  const t = calculateTotals(state.amount, state.discount, state.discountType);
  const link = document.createElement("a");
  link.download = `FinTechSupport_QR_${t.finalTotal}.png`;
  link.href = exportCanvas.toDataURL("image/png");
  link.click();
});

loadFromUrl();
renderCheckout();
