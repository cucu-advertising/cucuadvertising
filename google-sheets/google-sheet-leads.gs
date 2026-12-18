/**
 * CUCU Advertising — website leads into this Google Sheet.
 *
 * The website's server (public_html/api/enquiry.php) sends every Contact page
 * enquiry here, and this script adds it as a new row in the "Leads" tab.
 *
 *  1. Paste this whole file into Extensions → Apps Script (replacing Code.gs)
 *     and press Save.
 *  2. Run `setup` once (allow access when Google asks). It makes the Leads tab.
 *  3. Deploy → New deployment → Web app, Execute as: Me, Who has access: Anyone.
 *     The website needs the Web app URL (ending in /exec).
 *
 * Only requests carrying SECRET (below) are accepted, so nobody else can add
 * rows. The same secret is in api/sheet-config.php on the website's server.
 * In the project's copy of this file it is a placeholder: the filled-in copy
 * is made when the upload zip is built.
 */

const SECRET = 'PUT-SECRET-HERE';
const SHEET_NAME = 'Leads';
const HEADERS = ['Received', 'Name', 'Email', 'Company', 'Service', 'Budget', 'Message', 'Emailed to team', 'Source'];

/** Run once from the editor: prepares the Leads tab. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone('Asia/Kolkata');
  const sheet = leadsSheet_();
  sheet.getRange('A:A').setNumberFormat('dd mmm yyyy, hh:mm');
  sheet.setColumnWidth(7, 420);
  Logger.log('Leads tab ready in "' + book.getName() + '". Now deploy it as a web app.');
}

/** Called by the website's server with one lead. */
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (SECRET.length < 24 || typeof body.secret !== 'string' || body.secret !== SECRET) {
      return reply_({ ok: false, error: 'not allowed' });
    }
    const lead = body.lead || {};
    const row = [
      new Date(),
      text_(lead.name),
      text_(lead.email),
      text_(lead.company),
      text_(lead.service),
      text_(lead.budget) || 'Not provided',
      text_(lead.message),
      text_(lead.emailed),
      text_(lead.source),
    ];

    // One write at a time, so two leads arriving together both get their own row.
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      leadsSheet_().appendRow(row);
    } finally {
      lock.releaseLock();
    }
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: 'could not save' });
  }
}

/** Opening the web address in a browser shows nothing useful. */
function doGet() {
  return ContentService.createTextOutput('CUCU leads. This address only accepts the website form.');
}

function leadsSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME, 0);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#e6efda');
  }
  return sheet;
}

// Plain text only: anything a visitor types that starts with = + - or @ would
// otherwise be read by Sheets as a formula, so it gets a leading apostrophe.
function text_(value) {
  const v = String(value == null ? '' : value).slice(0, 5000);
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
