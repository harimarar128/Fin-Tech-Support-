# Fin Tech Support LLP — V2 Backend Setup

This folder contains the Apps Script backend for V2. V1 on `main` is not changed.

## Private Google Drive structure

Create this structure in your personal Google Drive:

```text
Fintech/
└── Live/
    ├── settings.json
    └── Invoices/
```

Create `Live/settings.json` with your own values. Keep it private; do not publish it or place the private copy in the GitHub Pages site.

Example:

```json
{
  "admin": {
    "password": "SET-YOUR-OWN-PASSWORD"
  },
  "profile": {
    "displayName": "Keshu",
    "businessName": "Fin Tech Support LLP"
  },
  "payment": {
    "upiId": "YOUR-UPI-ID",
    "qrLogo": "astronaut.png"
  },
  "contact": {
    "selectedMethod": "whatsapp",
    "methods": {
      "whatsapp": {
        "countryCode": "+91",
        "number": "",
        "enabled": true
      },
      "email": {
        "address": "",
        "enabled": false
      },
      "website": {
        "domain": "",
        "enabled": false
      }
    }
  },
  "appearance": {
    "theme": "light"
  },
  "invoiceDefaults": {
    "showDisclaimer": true,
    "disclaimerText": ""
  }
}
```

The `admin` object is private. The API's public settings response removes it before returning settings to the website.

## Apps Script setup

1. Create a standalone Google Apps Script project.
2. Copy `Code.gs` into its editor and save.
3. Open **Project Settings → Script Properties**.
4. Add `FINTECH_ROOT_FOLDER_ID` with the ID of the private `Fintech` Drive folder.
5. Run `installDailyInvoiceCleanup` once and approve the requested Drive/trigger permissions.
6. Deploy as a **Web app**, executing as your account. Restrict access according to your intended deployment; public invoice viewing requires the web app endpoint to be reachable by anonymous visitors.
7. Copy the deployed Web App URL for the V2 frontend configuration.

## API actions

### Public GET
- `?action=settings` — returns public settings only.
- `?action=invoice&key=<64-character-key>` — returns a published, unexpired invoice.
- `?action=health` — basic service response.

### POST JSON
Send JSON as the request body (the frontend should use `Content-Type: text/plain;charset=utf-8` to avoid a browser preflight request).

- `{"action":"login","password":"..." }`
- `{"action":"saveSettings","password":"...","settings":{...} }`
- `{"action":"changePassword","currentPassword":"...","newPassword":"..." }`
- `{"action":"createInvoice","password":"...","invoice":{...} }`

Invoice keys are random 64-character hexadecimal values. Invoices are published for 30 days. The daily cleanup trigger moves older invoice JSON files to Drive Trash.

## Current implementation boundary

The backend has been added to the `v2` Git branch, but it has not been deployed or tested against your Drive yet. The V2 frontend is not connected to this API yet. Do not treat the service as live until setup and end-to-end tests are complete.
