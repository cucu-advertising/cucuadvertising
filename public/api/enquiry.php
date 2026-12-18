<?php
/**
 * CUCU Advertising — website enquiry endpoint.
 *
 * Receives the Contact page form (JSON, POST) and delivers it to the team in
 * two places, both CUCU's own:
 *   - an email to the one address below (and nowhere else), and
 *   - a new row in the CUCU leads Google Sheet, so every lead is in one list.
 *
 * Settings live in enquiry-config.php (next to this file, on the server only):
 * the mailbox to send from, and the Google Sheet's private web address. See
 * README.md in this folder for the one-time setup.
 *
 * Replies:  200 {"ok":true}                      the email was accepted, the lead was saved to the Sheet, or both
 *           422 {"ok":false,"errors":{...}}      something in the form is wrong
 *           429 {"ok":false,"message":"..."}     too many enquiries from one place
 *           5xx {"ok":false,"message":"..."}     not set up, or neither the email nor the Sheet took it
 */

const ENQUIRY_TO      = 'coffee@cucuadvertising.com';
const ENQUIRY_SUBJECT = 'New Website Enquiry | CUCU Advertising';
const RATE_MAX        = 5;     // enquiries per address ...
const RATE_WINDOW     = 3600;  // ... per hour
const RATE_GAP        = 20;    // seconds between two enquiries

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $body): void {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

function clean(string $value, int $max): string {
    $value = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? '');
    return mb_substr($value, 0, $max);
}

// One line only: nothing a visitor types may add a header to the email.
function oneLine(string $value, int $max): string {
    return clean(preg_replace('/[\r\n]+/', ' ', $value) ?? '', $max);
}

/**
 * A mobile number as it is stored, or null: an Indian mobile (10 digits from
 * 6-9, with or without +91 or 0) becomes +91XXXXXXXXXX; another country needs
 * its + code (8-15 digits). The Contact page checks it the same way.
 */
function normalisePhone(string $raw): ?string {
    $t = trim($raw);
    $d = preg_replace('/\D/', '', $t) ?? '';
    if ($t !== '' && $t[0] !== '+' && preg_match('/^(?:91|0)?[6-9]\d{9}$/', $d)) return '+91' . substr($d, -10);
    if (str_starts_with($t, '+91') && preg_match('/^91[6-9]\d{9}$/', $d)) return '+' . $d;
    if (str_starts_with($t, '+') && !str_starts_with($t, '+91') && strlen($d) >= 8 && strlen($d) <= 15) return '+' . $d;
    return null;
}

/** +91XXXXXXXXXX as +91 XXXXX XXXXX, for people to read. */
function prettyPhone(string $p): string {
    return preg_match('/^\+91(\d{5})(\d{5})$/', $p, $m) ? "+91 {$m[1]} {$m[2]}" : $p;
}

/** The number for a spreadsheet cell: no +, with spaces, so it stays text. */
function sheetPhone(string $p): string {
    $v = ltrim(prettyPhone($p), '+');
    return str_contains($v, ' ') ? $v : trim(chunk_split($v, 4, ' '));
}

/**
 * The private copy of every lead: a CSV file that opens in Excel or Google
 * Sheets. It is kept outside the website folder (one level above public_html)
 * so it can never be opened from the web; if the hosting does not allow that,
 * it goes in the locked api/_store/leads folder instead.
 * Returns [file path or '', where it is, in words].
 */
function leadsFile(): array {
    $places = [
        [dirname(__DIR__, 2) . '/cucu-website-enquiries', 'outside the website folder (cucu-website-enquiries)'],
        [__DIR__ . '/_store/leads', 'the locked folder api/_store/leads'],
    ];
    foreach ($places as [$dir, $where]) {
        if (!is_dir($dir)) @mkdir($dir, 0750, true);
        if (is_dir($dir) && is_writable($dir)) {
            if (!is_file($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\n");
            return [$dir . '/enquiries.csv', $where];
        }
    }
    return ['', 'nowhere: neither folder can be written to'];
}

// Spreadsheets read a cell starting with = + - or @ as a formula: such text
// gets a leading apostrophe so it stays plain text.
function csvCell($v): string {
    $v = (string) $v;
    return ($v !== '' && strpbrk($v[0], "=+-@\t\r") !== false) ? "'" . $v : $v;
}

/** Adds one lead as a new row. Returns true only when the row was written. */
function saveLead(array $row): bool {
    [$csv] = leadsFile();
    if ($csv === '') {
        error_log('CUCU enquiry: no folder can be written to for the private leads file.');
        return false;
    }
    $new = !is_file($csv) || filesize($csv) === 0;
    $fh  = @fopen($csv, 'a');
    if (!$fh) {
        error_log('CUCU enquiry: the private leads file could not be opened.');
        return false;
    }
    $ok = false;
    if (flock($fh, LOCK_EX)) {
        if ($new) {
            fwrite($fh, "\xEF\xBB\xBF");   // so Excel reads the file as UTF-8
            fputcsv($fh, array_keys($row));
        }
        $ok = fputcsv($fh, array_map('csvCell', array_values($row))) !== false;
        fflush($fh);
        flock($fh, LOCK_UN);
    }
    fclose($fh);
    if (!$ok) error_log('CUCU enquiry: the lead could not be written to the private leads file.');
    return $ok;
}

/**
 * Reads enquiry-config.php and says what is set up. Used by the form below and
 * by the setup check (?check). Never returns more than yes/no answers to the
 * check: no address, password or secret is ever shown.
 */
function settings(): array {
    $file = __DIR__ . '/enquiry-config.php';
    $s = ['file' => is_file($file), 'readable' => false, 'config' => []];
    if ($s['file']) {
        try {
            $loaded = require $file;
            $s['readable'] = is_array($loaded);
            $s['config']   = is_array($loaded) ? $loaded : [];
        } catch (Throwable $e) {
            $s['error_line'] = $e->getLine();
            error_log('CUCU enquiry: enquiry-config.php has a mistake on line ' . $e->getLine() . '.');
        }
    }
    // The Google Sheet settings come ready-made in sheet-config.php (part of
    // the upload). Values there are used over any in enquiry-config.php.
    $sheetFile = __DIR__ . '/sheet-config.php';
    $s['sheetFile'] = is_file($sheetFile);
    if ($s['sheetFile']) {
        try {
            $sheet = require $sheetFile;
            foreach (['sheet_url', 'sheet_secret'] as $k) {
                if (is_array($sheet) && trim((string) ($sheet[$k] ?? '')) !== '') $s['config'][$k] = $sheet[$k];
            }
        } catch (Throwable $e) {
            error_log('CUCU enquiry: sheet-config.php has a mistake on line ' . $e->getLine() . '.');
        }
    }
    $c = $s['config'];
    $s['fromEmail'] = trim((string) ($c['from_email'] ?? ''));
    $s['fromName']  = (string) ($c['from_name'] ?? 'CUCU Website');
    // Without a valid sender in enquiry-config.php, the email goes out through
    // the web server's own mail (Hostinger), from our own inbox address. No
    // password is needed for that. SMTP is used only when it is fully set up.
    $s['fromDefault'] = !filter_var($s['fromEmail'], FILTER_VALIDATE_EMAIL);
    if ($s['fromDefault']) $s['fromEmail'] = ENQUIRY_TO;
    $pass = (string) ($c['smtp_pass'] ?? '');
    $s['smtpReady'] = !$s['fromDefault'] && !empty($c['smtp_host']) && !empty($c['smtp_user'])
        && $pass !== '' && stripos($pass, 'PUT-THE') === false;
    // The server's own mail always sends from our inbox address, which exists
    // for certain (a from_email mailbox may not have been created).
    if (!$s['smtpReady']) {
        $s['fromEmail']   = ENQUIRY_TO;
        $s['fromDefault'] = true;
    }
    $s['mailReady'] = true;
    // The Google Sheet's web address must be a Google Apps Script web app, so a
    // typo can never send leads anywhere else. Google gives two forms:
    //   https://script.google.com/macros/s/<id>/exec                  (gmail.com account)
    //   https://script.google.com/a/macros/<domain>/s/<id>/exec       (Google Workspace account)
    $s['sheetUrl']    = trim((string) ($c['sheet_url'] ?? ''));
    $s['sheetSecret'] = trim((string) ($c['sheet_secret'] ?? ''));
    $s['urlOk']    = preg_match('~^https://script\.google\.com/(?:a/macros/[A-Za-z0-9.-]+|macros)/s/[A-Za-z0-9_-]+/exec$~', $s['sheetUrl']) === 1;
    $s['secretOk'] = strlen($s['sheetSecret']) >= 24;
    $s['sheetReady'] = $s['urlOk'] && $s['secretOk'];
    return $s;
}

// Setup check: open https://cucuadvertising.com/api/enquiry.php?check in a
// browser to see which parts are set up. Shows yes/no answers only.
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['check'])) {
    $s = settings();
    $why = fn(string $v, bool $ok, string $bad) => $v === '' ? 'empty' : ($ok ? 'ok' : $bad);
    $others = array_values(array_filter(
        array_map('basename', glob(__DIR__ . '/*') ?: []),
        fn($n) => stripos($n, 'config') !== false && $n !== 'enquiry-config.php' && $n !== 'enquiry-config.sample.php'
    ));
    $next = isset($s['error_line']) ? 'enquiry-config.php has a typing mistake on line ' . $s['error_line'] . ': fix the quotes and commas there, or delete the file.'
        : ($s['file'] && !$s['readable'] ? 'enquiry-config.php must start with <?php and return [ ... ]; like enquiry-config.sample.php, or delete it.'
        : 'Email is set up' . ($s['sheetReady'] ? ' and so is the Google Sheet' : ' (Google Sheet not connected yet)') . '. Send a test enquiry from the Contact page.');
    reply(200, [
        'script_version'          => '2026-12-09 (Google Sheet leads)',
        'sheet_settings_file_found' => $s['sheetFile'],
        'settings_file_found'     => $s['file'],
        'settings_file_readable'  => $s['readable'],
        'email_sent_to'           => ENQUIRY_TO,
        'email_sent_from'         => $s['fromDefault'] ? 'our own inbox address (default)' : 'the from_email in enquiry-config.php',
        'email_sent_by'           => $s['smtpReady'] ? 'SMTP login from enquiry-config.php' : 'the web server\'s own mail (no password needed)',
        'sheet_url'               => $why($s['sheetUrl'], $s['urlOk'], 'wrong: must be the Web app URL ending in /exec'),
        'sheet_secret'            => $why($s['sheetSecret'], $s['secretOk'], 'too short: copy the whole code from the setup log'),
        'private_leads_file'      => leadsFile()[1],
        'curl_available'          => function_exists('curl_init'),
        'other_config_files_here' => $others,
        'next_step'               => $next,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    reply(405, ['ok' => false, 'message' => 'This address only accepts the contact form.']);
}

// Only the website's own pages may post here.
$host   = strtolower($_SERVER['HTTP_HOST'] ?? '');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && strtolower((string) parse_url($origin, PHP_URL_HOST)) !== preg_replace('/:\d+$/', '', $host)) {
    reply(403, ['ok' => false, 'message' => 'This form can only be sent from our website.']);
}

$raw = file_get_contents('php://input', false, null, 0, 20000);
$in  = json_decode($raw ?: '', true);
if (!is_array($in)) {
    $in = $_POST;
}

$name    = oneLine((string) ($in['name'] ?? ''), 80);
$email   = oneLine((string) ($in['email'] ?? ''), 120);
$phoneIn = oneLine((string) ($in['phone'] ?? ''), 24);
$consent = ($in['consent'] ?? false) === true || ($in['consent'] ?? '') === 'true' || ($in['consent'] ?? '') === 'on';
$company = oneLine((string) ($in['company'] ?? ''), 100);
$service = oneLine((string) ($in['service'] ?? ''), 60);
$budget  = oneLine((string) ($in['budget'] ?? ''), 60);
$message = clean((string) ($in['message'] ?? ''), 4000);
$trap    = (string) ($in['website'] ?? '');
// Which form it came from, in words: the Contact page, or the pop-up and the
// page it opened on. Only known values and plain site paths are accepted.
$page    = oneLine((string) ($in['page'] ?? ''), 120);
if (!preg_match('~^/[A-Za-z0-9/_-]*$~', $page)) $page = '';
$formName = ($in['source'] ?? '') === 'popup'
    ? 'Pop-up form' . ($page !== '' ? ' (on ' . $page . ')' : '')
    : 'Contact page';
$elapsed = (int) ($in['elapsed'] ?? 0);

// Spam: a hidden field people never see, and forms "filled in" within two seconds.
// Bots are told it worked, so they have nothing to learn from.
if ($trap !== '' || $elapsed < 2000) {
    reply(200, ['ok' => true]);
}

$services = ['Branding', 'Social Media', 'Performance Marketing', 'SEO', 'Content', 'Ad Films', 'Website or App', 'Not sure yet'];
$errors = [];
if (mb_strlen($name) < 2)                              $errors['name']    = 'Please tell us your name.';
if (mb_strlen($company) < 2)                           $errors['company'] = 'Please add your company or brand.';
if (!in_array($service, $services, true))              $errors['service'] = 'Please choose what you’d like to talk about.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL))        $errors['email']   = 'That email address doesn’t look right.';
$phone = normalisePhone($phoneIn);
if ($phoneIn === '')                                   $errors['phone']   = 'Please add your mobile number.';
elseif ($phone === null)                               $errors['phone']   = 'Please enter a valid mobile number.';
if (mb_strlen($message) < 10)                          $errors['message'] = 'Please tell us a little about the project.';
if (preg_match_all('~https?://~i', $message) > 4)      $errors['message'] = 'Please remove some of the links from your message.';
if (!$consent)                                         $errors['consent'] = 'Please tick the box so we can contact you.';
if ($errors) {
    reply(422, ['ok' => false, 'message' => 'Please check the highlighted answers.', 'errors' => $errors]);
}

// ---- Rate limit (per visitor address, kept in a private folder) ------------
$ip    = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$store = __DIR__ . '/_store';
if (!is_dir($store)) {
    @mkdir($store, 0700, true);
    @file_put_contents($store . '/.htaccess', "Require all denied\n");
    @file_put_contents($store . '/index.html', '');
}
$file = $store . '/' . hash('sha256', $ip) . '.json';
$now  = time();
$hits = [];
if (is_file($file)) {
    $hits = array_values(array_filter((array) json_decode((string) @file_get_contents($file), true), fn($t) => is_int($t) && $t > $now - RATE_WINDOW));
}
if (count($hits) >= RATE_MAX || ($hits && $now - max($hits) < RATE_GAP)) {
    header('Retry-After: 60');
    reply(429, ['ok' => false, 'message' => 'You’ve sent a few enquiries already. Please wait a little and try again, or email us directly.']);
}

// ---- Settings ---------------------------------------------------------------
$s = settings();
$config      = $s['config'];
$fromEmail   = $s['fromEmail'];
$fromName    = $s['fromName'];
$mailReady   = $s['mailReady'];
$sheetUrl    = $s['sheetUrl'];
$sheetSecret = $s['sheetSecret'];
$sheetReady  = $s['sheetReady'];
if (($sheetUrl !== '' || $sheetSecret !== '') && !$sheetReady) {
    error_log(!$s['secretOk']
        ? 'CUCU enquiry: sheet_secret in enquiry-config.php is missing or too short; leads are not being saved to the Sheet.'
        : 'CUCU enquiry: sheet_url in enquiry-config.php is not a Google Apps Script web app address ending in /exec; leads are not being saved to the Sheet.');
}

if (!$mailReady && !$sheetReady) {
    error_log($s['file']
        ? 'CUCU enquiry: enquiry-config.php has neither a valid from_email nor a working Google Sheet setup (open api/enquiry.php?check).'
        : 'CUCU enquiry: enquiry-config.php was not found next to enquiry.php (open api/enquiry.php?check).');
    reply(503, ['ok' => false, 'message' => 'Our enquiry form isn’t switched on yet. Please email us directly.']);
}

// ---- The email --------------------------------------------------------------
$e = fn(string $v) => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$rows = [
    'Name'    => $name,
    'Email'   => $email,
    'Mobile'  => prettyPhone($phone),
    'Company' => $company,
    'Service' => $service,
    'Budget'  => $budget !== '' ? $budget : 'Not provided',
    'Form'    => $formName,
];
$when = gmdate('j M Y, H:i') . ' UTC';

$text = "New enquiry from the CUCU Advertising website\n\n";
foreach ($rows as $label => $value) {
    $text .= str_pad($label . ':', 10) . $value . "\n";
}
$text .= "\nProject\n-------\n" . $message . "\n\n--\nReply to this email to answer {$name} directly.\nSent {$when} from cucuadvertising.com ({$formName})\n";

$html  = '<!doctype html><html><body style="margin:0;padding:24px;background:#f3f5f1;font-family:Arial,Helvetica,sans-serif;color:#151715;">';
$html .= '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">';
$html .= '<tr><td style="background:#0b1510;padding:26px 30px;color:#cfe68e;font-size:13px;letter-spacing:.04em;">CUCU ADVERTISING</td></tr>';
$html .= '<tr><td style="padding:30px 30px 8px;"><h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:600;">New website enquiry</h1>';
$html .= '<p style="margin:8px 0 0;font-size:14px;color:#626762;">From ' . $e($name) . ' at ' . $e($company) . '</p></td></tr>';
$html .= '<tr><td style="padding:16px 30px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #dcded9;">';
foreach ($rows as $label => $value) {
    $shown = $label === 'Email' ? '<a href="mailto:' . $e($value) . '" style="color:#096037;">' . $e($value) . '</a>'
        : ($label === 'Mobile' ? '<a href="tel:' . $e(str_replace(' ', '', $value)) . '" style="color:#096037;">' . $e($value) . '</a>' : $e($value));
    $html .= '<tr><td style="padding:12px 0;border-bottom:1px solid #dcded9;width:120px;font-size:13px;color:#626762;vertical-align:top;">' . $label . '</td>';
    $html .= '<td style="padding:12px 0;border-bottom:1px solid #dcded9;font-size:15px;vertical-align:top;">' . $shown . '</td></tr>';
}
$html .= '</table></td></tr>';
$html .= '<tr><td style="padding:24px 30px 6px;font-size:13px;color:#626762;">About the project</td></tr>';
$html .= '<tr><td style="padding:0 30px 28px;font-size:16px;line-height:1.6;">' . nl2br($e($message)) . '</td></tr>';
$html .= '<tr><td style="padding:18px 30px;background:#edf2e9;font-size:13px;color:#44523c;">Reply to this email to answer ' . $e($name) . ' directly. Sent ' . $when . ' from cucuadvertising.com (' . $e($formName) . ')</td></tr>';
$html .= '</table></body></html>';

$boundary = 'cucu-' . bin2hex(random_bytes(12));
$encName  = fn(string $v) => '=?UTF-8?B?' . base64_encode($v) . '?=';
$headers  = [
    'From: ' . $encName($fromName) . ' <' . $fromEmail . '>',   // our own verified sender, never the visitor
    'Reply-To: ' . $encName($name) . ' <' . $email . '>',       // so "Reply" goes to the visitor
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
    'X-Mailer: CUCU-Website',
];
$body  = "--{$boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text)) . "\r\n";
$body .= "--{$boundary}\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html)) . "\r\n";
$body .= "--{$boundary}--\r\n";

/** Sends through an SMTP server. Returns true only when the server accepts the message. */
function smtpSend(array $c, string $from, string $to, string $subject, array $headers, string $body): bool {
    $port   = (int) ($c['smtp_port'] ?? 465);
    $secure = $port === 465 ? 'ssl://' : '';
    $fp = @stream_socket_client($secure . $c['smtp_host'] . ':' . $port, $errno, $errstr, 15);
    if (!$fp) {
        error_log("CUCU enquiry: SMTP connection failed: {$errstr}");
        return false;
    }
    stream_set_timeout($fp, 15);
    $read = function () use ($fp): string {
        $out = '';
        while (($line = fgets($fp, 600)) !== false) {
            $out .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        return $out;
    };
    $say = function (string $cmd, string $expect) use ($fp, $read): bool {
        fwrite($fp, $cmd . "\r\n");
        $answer = $read();
        if (strncmp($answer, $expect, strlen($expect)) !== 0) {
            error_log('CUCU enquiry: SMTP said ' . trim($answer));
            return false;
        }
        return true;
    };
    $me = preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['SERVER_NAME'] ?? 'localhost') ?: 'localhost';
    $ok = strncmp($read(), '220', 3) === 0 && $say('EHLO ' . $me, '250');
    if ($ok && $port !== 465) {
        $ok = $say('STARTTLS', '220')
            && stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)
            && $say('EHLO ' . $me, '250');
    }
    $ok = $ok
        && $say('AUTH LOGIN', '334')
        && $say(base64_encode((string) $c['smtp_user']), '334')
        && $say(base64_encode((string) $c['smtp_pass']), '235')
        && $say('MAIL FROM:<' . $from . '>', '250')
        && $say('RCPT TO:<' . $to . '>', '25')
        && $say('DATA', '354');
    if ($ok) {
        $data  = 'Date: ' . date('r') . "\r\n" . 'To: <' . $to . ">\r\n" . 'Subject: ' . $subject . "\r\n";
        $data .= 'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . substr(strrchr($from, '@'), 1) . ">\r\n";
        $data .= implode("\r\n", $headers) . "\r\n\r\n" . $body;
        $data  = preg_replace('/^\./m', '..', $data);   // dot-stuffing
        $ok    = $say($data . "\r\n.", '250');          // 250 = accepted for delivery
    }
    @fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return $ok;
}

/**
 * Adds the lead as a new row in the CUCU leads Google Sheet, through the
 * Apps Script web app set up in README.md. Returns true only when the Sheet
 * confirms the row was written.
 */
function saveToSheet(string $url, string $secret, array $lead): bool {
    $payload = json_encode(['secret' => $secret, 'lead' => $lead], JSON_UNESCAPED_UNICODE);
    $status  = 0;
    $answer  = '';
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            // Google saves the row, then redirects to a page holding the answer.
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS      => 3,
            CURLOPT_PROTOCOLS      => CURLPROTO_HTTPS,
            CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT        => 15,
        ]);
        $answer = (string) curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        if ($answer === '' && curl_errno($ch)) {
            error_log('CUCU enquiry: Google Sheet could not be reached: ' . curl_error($ch));
        }
        unset($ch);   // closes the connection (curl_close is deprecated in newer PHP)
    } else {
        $context = stream_context_create(['http' => [
            'method'          => 'POST',
            'header'          => "Content-Type: application/json\r\n",
            'content'         => $payload,
            'follow_location' => 1,
            'max_redirects'   => 3,
            'timeout'         => 15,
            'ignore_errors'   => true,
        ]]);
        $answer = (string) @file_get_contents($url, false, $context);
        foreach ($http_response_header ?? [] as $line) {
            if (preg_match('~^HTTP/\S+\s+(\d{3})~', $line, $m)) $status = (int) $m[1];   // the last one is the final answer
        }
    }
    $result = json_decode($answer, true);
    $saved  = $status === 200 && is_array($result) && ($result['ok'] ?? false) === true;
    if (!$saved) {
        $why = is_array($result) && isset($result['error']) ? (string) $result['error'] : 'HTTP ' . $status;
        error_log('CUCU enquiry: Google Sheet did not save the lead (' . mb_substr($why, 0, 120) . ').');
    }
    return $saved;
}

// SMTP when it is fully set up; otherwise (or if SMTP fails) the web server's
// own mail. Either way the message is from our own address, never the visitor's.
$emailed = $s['smtpReady'] && smtpSend($config, $fromEmail, ENQUIRY_TO, ENQUIRY_SUBJECT, $headers, $body);
if (!$emailed) {
    if ($s['smtpReady']) error_log('CUCU enquiry: SMTP did not accept the email; trying the server\'s own mail.');
    $emailed = @mail(ENQUIRY_TO, ENQUIRY_SUBJECT, $body, implode("\r\n", $headers), '-f' . $fromEmail);
    if (!$emailed) error_log('CUCU enquiry: the server\'s own mail did not accept the email.');
}

$saved = $sheetReady && saveToSheet($sheetUrl, $sheetSecret, [
    'name'    => $name,
    'email'   => $email,
    'phone'   => prettyPhone($phone),
    'company' => $company,
    'service' => $service,
    'budget'  => $budget,
    'message' => $message,
    'emailed' => $emailed ? 'Yes' : 'No',
    'source'  => 'cucuadvertising.com: ' . $formName,
]);

// Every lead is also kept in the private file on the server. The mobile number
// is written with spaces and no +, so spreadsheets keep it as text.
$filed = saveLead([
    'Received (IST)'  => (new DateTimeImmutable('now', new DateTimeZone('Asia/Kolkata')))->format('Y-m-d H:i'),
    'Name'            => $name,
    'Mobile'          => sheetPhone($phone),
    'Email'           => $email,
    'Company'         => $company,
    'Service'         => $service,
    'Budget'          => $budget,
    'Message'         => $message,
    'Emailed to team' => $emailed ? 'Yes' : 'No',
    'Consent'         => 'Yes',
    'Form'            => $formName,   // added last, so older files keep their columns
]);

// The visitor is told it worked only when the team really has the lead: in
// their inbox, in the Google Sheet, in the private file, or more than one.
if (!$emailed && !$saved && !$filed) {
    reply(502, ['ok' => false, 'message' => 'We couldn’t receive your enquiry just now.']);
}

// Count it only once it has really been delivered.
$hits[] = $now;
@file_put_contents($file, json_encode($hits), LOCK_EX);

reply(200, ['ok' => true]);
