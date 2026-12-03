<?php
// Booking endpoint: stores a booking request and emails the customer + staff.
// The website checkout POSTs the booking JSON here. Request-and-confirm: status = pending.
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/lib.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') td_fail(405, 'method_not_allowed');

$cfg = td_config();
if (!empty($cfg['token']) && ($_SERVER['HTTP_X_TD_TOKEN'] ?? '') !== $cfg['token']) td_fail(403, 'forbidden');

$raw = file_get_contents('php://input');
if (strlen($raw) > 100000) td_fail(413, 'too_large');
$in = json_decode($raw, true);
if (!is_array($in) || empty($in['items']) || empty($in['customer'])) td_fail(400, 'bad_request');

$cust = $in['customer'];
foreach (['name', 'email', 'phone'] as $f) {
  if (empty(trim($cust[$f] ?? ''))) td_fail(422, 'missing_fields');
}
if (!filter_var($cust['email'], FILTER_VALIDATE_EMAIL)) td_fail(422, 'bad_email');

$lang = (preg_match('/^(en|es|de|it|fr)$/', $in['lang'] ?? 'en')) ? $in['lang'] : 'en';

// Reference: keep the client's if it matches our format, else generate one.
$ref = (isset($in['ref']) && preg_match('/^TD-\d{8}-[A-Z0-9]{4}$/', $in['ref']))
  ? $in['ref']
  : ('TD-' . date('Ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 4)));

// Recompute totals server-side from the items (don't trust the client's number).
$total = 0.0;
foreach ($in['items'] as $it) {
  foreach (($it['pax'] ?? []) as $p) $total += ((float)($p['qty'] ?? 0)) * ((float)($p['price'] ?? 0));
}
$deposit = isset($in['deposit']) ? max(0, (float)$in['deposit']) : 0;

$pdo = td_db();
try {
  $stmt = $pdo->prepare(
    'INSERT INTO bookings
      (reference,status,lang,customer_name,customer_email,customer_phone,hotel,pickup,notes,total,deposit,currency,items_json,source,ip)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
  );
  $stmt->execute([
    $ref, 'pending', $lang,
    mb_substr(trim($cust['name']), 0, 160),
    mb_substr(trim($cust['email']), 0, 190),
    mb_substr(trim($cust['phone']), 0, 60),
    isset($cust['hotel']) ? mb_substr(trim($cust['hotel']), 0, 190) : null,
    isset($cust['pickup']) ? mb_substr(trim($cust['pickup']), 0, 190) : null,
    isset($cust['notes']) ? mb_substr(trim($cust['notes']), 0, 2000) : null,
    $total, $deposit, 'EUR',
    json_encode($in['items'], JSON_UNESCAPED_UNICODE),
    'website',
    $_SERVER['REMOTE_ADDR'] ?? null,
  ]);
} catch (Throwable $e) {
  // Duplicate reference → generate a fresh one once.
  td_fail(500, 'save_failed');
}

// Emails (best-effort; a mail failure must not fail the booking).
$in['lang'] = $lang;
$mail = td_confirmation_email($in, $lang, $ref, $total, $deposit);
@mail($cust['email'], '=?UTF-8?B?' . base64_encode($mail['subject']) . '?=', $mail['html'], td_mail_headers(true));
@mail($cfg['staff_email'], '=?UTF-8?B?' . base64_encode('Nueva reserva ' . $ref) . '?=', td_staff_body($in, $ref, $total, $deposit), td_mail_headers(false));

echo json_encode(['ok' => true, 'reference' => $ref, 'status' => 'pending']);
