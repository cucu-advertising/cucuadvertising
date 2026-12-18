# Website enquiry form — server setup

The Contact page posts to `enquiry.php` in this folder. Every enquiry is
delivered to the team in two places:

- an email to **coffee@cucuadvertising.com** (fixed in the script) with the
  subject "New Website Enquiry | CUCU Advertising" and the visitor's address as
  Reply-To, and
- a new row in the **CUCU leads Google Sheet**, so all leads are in one list.

The visitor sees the thank-you page only when the team really has the lead: the
email was accepted, the row was saved, or both. The Sheet's "Emailed to team"
column says whether the email went too.

## Email: works without any setup

With no settings file, enquiries go out through the web server's own mail
(Hostinger), from coffee@cucuadvertising.com to coffee@cucuadvertising.com,
with Reply-To set to the visitor. No password is needed.

To check the setup, open https://cucuadvertising.com/api/enquiry.php?check.
It shows yes/no answers only, never an address, password or secret.

## Every lead is also kept in a private file

Each enquiry (name, mobile, email, company, service, budget, message) is added
as a row to `enquiries.csv`, which opens in Excel or Google Sheets. It is kept
in a folder called `cucu-website-enquiries` **one level above** `public_html`,
so it can never be opened from the web. To download it: Hostinger → File
Manager → go up from `public_html` → `cucu-website-enquiries` → `enquiries.csv`.
If the hosting does not allow that folder, it goes in `api/_store/leads/`
instead (locked from the web). Open `/api/enquiry.php?check` to see which one is
used. The visitor sees "thank you" only if the email went out or the row was
saved.

## Optional: send through an SMTP mailbox instead (Hostinger File Manager)

SMTP is a little more reliable. If it is set up and ever fails, the server's own
mail is used instead.

1. Create a mailbox for the website to send from, for example
   `website@cucuadvertising.com` (Hostinger → Emails). An existing mailbox on the
   domain works too.
2. In `public_html/api/`, copy `enquiry-config.sample.php` to `enquiry-config.php`.
3. Open `enquiry-config.php` and enter that mailbox's address, your provider's
   SMTP server and port, and the mailbox password. Save.
4. Open the Contact page on the live site, send a test enquiry, and confirm it
   arrives at coffee@cucuadvertising.com. Press Reply and check that the reply
   is addressed to the email you typed into the form.

## One-time setup: Google Sheet for leads

Use CUCU's own Google account (the business account, not a personal one), as
whoever owns the Sheet owns the leads.

1. Create a new Google Sheet, for example "CUCU Website Leads".
2. In the Sheet: Extensions → Apps Script. Delete what is in `Code.gs`, paste in
   the whole of `google-sheet-leads.gs` (from the project's `google-sheets`
   folder) and press Save.
3. Choose `setup` in the function menu at the top and press Run. Google asks for
   permission the first time: allow it (the script only works inside this
   Sheet). The Sheet now has a "Leads" tab with headings, and the log at the
   bottom shows a line starting `Secret for enquiry-config.php:`. Copy the long
   code after it.
4. Deploy → New deployment → gear icon → Web app.
   - Execute as: **Me**
   - Who has access: **Anyone**
   Press Deploy and copy the Web app URL (it ends in `/exec`).
   "Anyone" is needed so the website's server can reach it; it rejects anything
   that doesn't carry the secret.
5. On the server, open `public_html/api/enquiry-config.php` and add these two
   lines just above the final `];`, with your two values:

       'sheet_url'    => 'the Web app URL',
       'sheet_secret' => 'the secret from step 3',

   Save.
6. Send a test enquiry on the live site. A new row appears in the Leads tab
   within a few seconds.

If you change the script later, use Deploy → Manage deployments → edit (pencil)
→ Version: New version, so the web address stays the same.

## What it does

- Validates every field on the server as well as in the browser.
- Spam protection: a hidden trap field, a minimum time to fill in the form, a
  limit on links, and the form can only be posted from this website. Spam that
  is caught never reaches the email or the Sheet.
- Rate limit: 5 enquiries an hour per visitor, at least 20 seconds apart.
  Counters are kept in `api/_store/`, which is created automatically and is not
  readable from the web.
- Sends from your own mailbox (never pretending to be the visitor) with
  Reply-To set to the visitor.
- The Sheet only accepts rows that carry the secret, and anything a visitor
  types is stored as plain text (never run as a spreadsheet formula).

## Keeping it safe

- `enquiry-config.php` holds the mailbox password and the Sheet's secret. It
  lives only on the server. Do not add it to git or to any zip you share.
- When you upload a new build, do not delete `api/enquiry-config.php`.
- If the secret ever leaks: in Apps Script, Project Settings → Script
  properties, delete `SECRET`, run `setup` again and put the new secret in
  `enquiry-config.php`.
