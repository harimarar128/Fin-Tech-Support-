/**
 * Fin Tech Support LLP — V2 Apps Script API
 *
 * Drive layout (private):
 * Fintech/
 *   Live/
 *     settings.json
 *     Invoices/
 *
 * Set Script Property FINTECH_ROOT_FOLDER_ID to the private "Fintech" folder ID.
 * Deploy as a Web App, executing as the owner.
 */

const CONFIG = {
  ROOT_FOLDER_PROPERTY: "FINTECH_ROOT_FOLDER_ID",
  LIVE_FOLDER: "Live",
  SETTINGS_FILE: "settings.json",
  INVOICES_FOLDER: "Invoices",
  INVOICE_LIFETIME_DAYS: 30
};

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || "health";
    if (action === "settings") {
      return jsonOutput({ ok: true, settings: getPublicSettings_() });
    }
    if (action === "invoice") {
      const key = String((e.parameter && e.parameter.key) || "");
      return jsonOutput(getPublicInvoice_(key));
    }
    return jsonOutput({ ok: true, service: "Fintech V2 API" });
  } catch (error) {
    return jsonOutput({ ok: false, error: safeMessage_(error) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    switch (body.action) {
      case "login":
        return jsonOutput({ ok: verifyPassword_(body.password) });
      case "saveSettings":
        requirePassword_(body.password);
        savePublicSettings_(body.settings || {});
        return jsonOutput({ ok: true });
      case "changePassword":
        changePassword_(body.currentPassword, body.newPassword);
        return jsonOutput({ ok: true });
      case "createInvoice":
        requirePassword_(body.password);
        return jsonOutput(createInvoice_(body.invoice || {}));
      default:
        return jsonOutput({ ok: false, error: "Unknown action." });
    }
  } catch (error) {
    return jsonOutput({ ok: false, error: safeMessage_(error) });
  }
}

function jsonOutput(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function getRootFolder_() {
  const id = PropertiesService.getScriptProperties().getProperty(CONFIG.ROOT_FOLDER_PROPERTY);
  if (!id) throw new Error("Drive folder is not configured. Set FINTECH_ROOT_FOLDER_ID.");
  return DriveApp.getFolderById(id);
}

function getLiveFolder_() {
  const root = getRootFolder_();
  const folders = root.getFoldersByName(CONFIG.LIVE_FOLDER);
  if (!folders.hasNext()) throw new Error('Missing Drive folder "Live".');
  return folders.next();
}

function getSettingsFile_() {
  const files = getLiveFolder_().getFilesByName(CONFIG.SETTINGS_FILE);
  if (!files.hasNext()) throw new Error('Missing Live/settings.json.');
  return files.next();
}

function readSettings_() {
  return JSON.parse(getSettingsFile_().getBlob().getDataAsString("UTF-8"));
}

function writeSettings_(settings) {
  getSettingsFile_().setContent(JSON.stringify(settings, null, 2));
}

function getPublicSettings_() {
  const settings = readSettings_();
  const safe = Object.assign({}, settings);
  delete safe.admin;
  return safe;
}

function verifyPassword_(password) {
  const stored = String((readSettings_().admin || {}).password || "");
  return stored.length > 0 && String(password || "") === stored;
}

function requirePassword_(password) {
  if (!verifyPassword_(password)) throw new Error("Incorrect admin password.");
}

function savePublicSettings_(incoming) {
  const current = readSettings_();
  // Only update public application settings; never replace the private admin section.
  ["profile", "payment", "contact", "appearance", "invoiceDefaults"].forEach(function (key) {
    if (Object.prototype.hasOwnProperty.call(incoming, key)) current[key] = incoming[key];
  });
  writeSettings_(current);
}

function changePassword_(currentPassword, newPassword) {
  const settings = readSettings_();
  const current = String((settings.admin || {}).password || "");
  if (!current || String(currentPassword || "") !== current) {
    throw new Error("Existing password is incorrect.");
  }
  const next = String(newPassword || "");
  if (!next || next.length < 4) throw new Error("New password must be at least 4 characters.");
  settings.admin = settings.admin || {};
  settings.admin.password = next;
  writeSettings_(settings);
}

function getInvoicesFolder_() {
  const folders = getLiveFolder_().getFoldersByName(CONFIG.INVOICES_FOLDER);
  if (!folders.hasNext()) throw new Error('Missing Live/Invoices folder.');
  return folders.next();
}

function createInvoice_(invoice) {
  const key = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  const now = new Date();
  const expires = new Date(now.getTime() + CONFIG.INVOICE_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
  const record = {
    key: key,
    status: "published",
    createdAt: now.toISOString(),
    publishedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    invoice: invoice
  };
  getInvoicesFolder_().createFile(key + ".json", JSON.stringify(record, null, 2), MimeType.PLAIN_TEXT);
  return { ok: true, key: key, expiresAt: record.expiresAt };
}

function getPublicInvoice_(key) {
  if (!/^[a-f0-9]{64}$/i.test(key)) return { ok: false, error: "Invoice not found." };
  const files = getInvoicesFolder_().getFilesByName(key + ".json");
  if (!files.hasNext()) return { ok: false, error: "Invoice not found." };
  const record = JSON.parse(files.next().getBlob().getDataAsString("UTF-8"));
  if (record.status !== "published" || new Date(record.expiresAt).getTime() <= Date.now()) {
    return { ok: false, error: "This invoice is no longer available." };
  }
  return { ok: true, invoice: record.invoice };
}

/**
 * Run once manually from the Apps Script editor to install daily cleanup.
 * Expired invoices are moved to Drive Trash, not permanently deleted.
 */
function installDailyInvoiceCleanup() {
  const existing = ScriptApp.getProjectTriggers().some(function (trigger) {
    return trigger.getHandlerFunction() === "cleanupExpiredInvoices";
  });
  if (!existing) {
    ScriptApp.newTrigger("cleanupExpiredInvoices").timeBased().everyDays(1).create();
  }
}

function cleanupExpiredInvoices() {
  const files = getInvoicesFolder_().getFiles();
  const cutoff = Date.now() - CONFIG.INVOICE_LIFETIME_DAYS * 24 * 60 * 60 * 1000;
  while (files.hasNext()) {
    const file = files.next();
    if (!/^[a-f0-9]{64}\.json$/i.test(file.getName())) continue;
    try {
      const record = JSON.parse(file.getBlob().getDataAsString("UTF-8"));
      const publishedAt = new Date(record.publishedAt || record.createdAt).getTime();
      if (publishedAt && publishedAt < cutoff) file.setTrashed(true);
    } catch (ignored) {
      // Leave malformed files untouched for manual inspection.
    }
  }
}

function safeMessage_(error) {
  return error && error.message ? error.message : "Request failed.";
}
