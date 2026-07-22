# Send sign-ups to a Google Sheet

This gives you a live, organized spreadsheet with every sign-up — name, phone,
email, and both emergency contacts — automatically. It runs **alongside** the
email; the email keeps working exactly as before.

It's free and takes about 5 minutes. You do this once.

---

## Step 1 — Make the spreadsheet

1. Go to <https://sheets.google.com> and create a **Blank** spreadsheet.
2. Name it something like **Be A Buddy Sign-ups**.
3. Leave it empty — the script fills in the header row for you the first time.

## Step 2 — Add the script

1. In that spreadsheet, click **Extensions → Apps Script**.
2. Delete anything already in the editor, then paste in **all** of the code
   from the "Apps Script code" section at the bottom of this file.
3. Click the **Save** icon (💾).

## Step 3 — Deploy it as a Web App

1. Click **Deploy → New deployment**.
2. Click the gear ⚙️ next to "Select type" and choose **Web app**.
3. Set:
   - **Description:** Be A Buddy sign-ups
   - **Execute as:** **Me**
   - **Who has access:** **Anyone**
4. Click **Deploy**.
5. Click **Authorize access**, pick your Google account, and allow it.
   (You may see a "Google hasn't verified this app" screen — click
   **Advanced → Go to … (unsafe)**. This is your own script, so it's safe.)
6. Copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfy..../exec`.

## Step 4 — Connect it to the website

1. Open `script.js`.
2. Near the top, find the line:
   ```js
   const SHEETS_ENDPOINT = "";
   ```
3. Paste your Web app URL between the quotes:
   ```js
   const SHEETS_ENDPOINT = "https://script.google.com/macros/s/AKfy..../exec";
   ```
4. Save, commit, and push (or just re-upload to Netlify).

That's it. Test by signing up on the site — a new row should appear in the
spreadsheet within a few seconds, and the email will still arrive too.

> **If you ever change the script,** you must **Deploy → Manage deployments →
> Edit (✏️) → Version: New version → Deploy** for the change to take effect.
> The Web app URL stays the same.

---

## Apps Script code

Paste this whole block into the Apps Script editor in Step 2.

```javascript
// Be A Buddy — appends each website sign-up as a row in this spreadsheet.

// The columns, in order. Left side = spreadsheet header, right side = the
// field name coming from the website.
var COLUMNS = [
  ["Received",                  "time"],
  ["Role",                      "role"],
  ["Name",                      "name"],
  ["Phone",                     "phone"],
  ["Email",                     "email"],
  ["Emergency Contact 1 Name",  "Emergency contact 1 name"],
  ["Emergency Contact 1 Phone", "Emergency contact 1 phone"],
  ["Emergency Contact 2 Name",  "Emergency contact 2 name"],
  ["Emergency Contact 2 Phone", "Emergency contact 2 phone"],
];

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];

    // Write the header row once, the first time.
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(COLUMNS.map(function (c) { return c[0]; }));
      sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }

    var row = COLUMNS.map(function (c) { return data[c[1]] || ""; });
    sheet.appendRow(row);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```
