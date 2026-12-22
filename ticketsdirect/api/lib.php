<?php
// Shared helpers: config, DB connection, email building.

function td_config() {
  static $c = null;
  if ($c !== null) return $c;
  $f = __DIR__ . '/config.php';
  if (!file_exists($f)) td_fail(500, 'not_configured');
  $c = require $f;
  return $c;
}

function td_db() {
  static $pdo = null;
  if ($pdo) return $pdo;
  $c = td_config();
  try {
    $pdo = new PDO(
      "mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4",
      $c['db_user'], $c['db_pass'],
      [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
  } catch (Throwable $e) {
    td_fail(500, 'db_unavailable');
  }
  return $pdo;
}

function td_fail($code, $error) {
  http_response_code($code);
  echo json_encode(['ok' => false, 'error' => $error]);
  exit;
}

function td_mail_headers($html = true) {
  $c = td_config();
  $from = sprintf('%s <%s>', $c['from_name'], $c['from_email']);
  $h = "From: $from\r\nReply-To: {$c['staff_email']}\r\nMIME-Version: 1.0\r\n";
  $h .= $html ? "Content-Type: text/html; charset=UTF-8\r\n" : "Content-Type: text/plain; charset=UTF-8\r\n";
  return $h;
}

function td_money($n) { return '€' . number_format((float)$n, ((float)$n == floor((float)$n)) ? 0 : 2, '.', ''); }

// ---- customer confirmation email (request-and-confirm), in the booking language ----
function td_confirmation_email($booking, $lang, $ref, $total, $deposit) {
  $name = htmlspecialchars($booking['customer']['name'] ?? '', ENT_QUOTES, 'UTF-8');
  $L = td_email_strings($lang);
  $lines = '';
  foreach (($booking['items'] ?? []) as $it) {
    $t = htmlspecialchars($it['name'] ?? '', ENT_QUOTES, 'UTF-8');
    $when = htmlspecialchars($it['dateLabel'] ?? '', ENT_QUOTES, 'UTF-8');
    $pax = [];
    foreach (($it['pax'] ?? []) as $p) $pax[] = (int)$p['qty'] . ' × ' . htmlspecialchars($p['label'], ENT_QUOTES, 'UTF-8');
    $lines .= "<tr><td style='padding:6px 0;border-bottom:1px solid #eee'><strong>$t</strong><br><span style='color:#555'>{$L['when']}: $when · " . implode(', ', $pax) . "</span></td></tr>";
  }
  $subject = $L['subject'] . ' ' . $ref;
  $html = "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2430'>"
    . "<h2 style='color:#2f2483'>{$L['title']}</h2>"
    . "<p>{$L['hi']} $name,</p>"
    . "<p>{$L['received']}</p>"
    . "<p><strong>{$L['ref']}:</strong> $ref</p>"
    . "<table style='width:100%;border-collapse:collapse'>$lines</table>"
    . "<p style='margin-top:12px'><strong>{$L['total']}:</strong> " . td_money($total)
    . ($deposit > 0 ? " · <strong>{$L['deposit']}:</strong> " . td_money($deposit) : '') . "</p>"
    . "<p>{$L['next']}</p>"
    . "<p style='color:#555;font-size:13px'>{$L['sign']}</p>"
    . "</div>";
  return ['subject' => $subject, 'html' => $html];
}

function td_staff_body($booking, $ref, $total, $deposit) {
  $c = $booking['customer'] ?? [];
  $out = "Nueva solicitud de reserva: $ref\n\n";
  foreach (($booking['items'] ?? []) as $it) {
    $pax = [];
    foreach (($it['pax'] ?? []) as $p) $pax[] = (int)$p['qty'] . 'x' . $p['label'] . ' (' . td_money($p['price']) . ')';
    $out .= "• " . ($it['name'] ?? '') . "\n  Cuándo: " . ($it['dateLabel'] ?? '—') . "\n  Viajeros: " . implode(', ', $pax) . "\n";
  }
  $out .= "\nTotal: " . td_money($total) . " · Depósito: " . td_money($deposit) . "\n\n";
  $out .= "Cliente: " . ($c['name'] ?? '') . "\nTel: " . ($c['phone'] ?? '') . "\nEmail: " . ($c['email'] ?? '') . "\n";
  if (!empty($c['hotel']))  $out .= "Hotel/hab.: " . $c['hotel'] . "\n";
  if (!empty($c['pickup'])) $out .= "Recogida: " . $c['pickup'] . "\n";
  if (!empty($c['notes']))  $out .= "Notas: " . $c['notes'] . "\n";
  $out .= "Idioma: " . ($booking['lang'] ?? 'en') . "\n";
  return $out;
}

function td_email_strings($lang) {
  $m = [
    'en' => ['subject'=>'Your booking request','title'=>'Booking request received','hi'=>'Hi','received'=>"We've received your request and will confirm availability shortly. Your e-ticket — with pickup point and time — will arrive by email and WhatsApp.",'ref'=>'Your reference','total'=>'Total','deposit'=>'Deposit to pay now','when'=>'When','next'=>'No payment has been taken yet. We will send a secure link to pay the deposit together with your e-ticket.','sign'=>'Tickets Direct · Lanzarote · booked direct with the locals'],
    'es' => ['subject'=>'Tu solicitud de reserva','title'=>'Solicitud de reserva recibida','hi'=>'Hola','received'=>'Hemos recibido tu solicitud y confirmaremos la disponibilidad en breve. Tu e-ticket —con punto y hora de recogida— llegará por correo y WhatsApp.','ref'=>'Tu referencia','total'=>'Total','deposit'=>'Depósito a pagar ahora','when'=>'Cuándo','next'=>'Todavía no se ha cobrado nada. Te enviaremos un enlace seguro para pagar el depósito junto con tu e-ticket.','sign'=>'Tickets Direct · Lanzarote · reserva directa con los locales'],
    'de' => ['subject'=>'Deine Buchungsanfrage','title'=>'Buchungsanfrage erhalten','hi'=>'Hallo','received'=>'Wir haben deine Anfrage erhalten und bestätigen die Verfügbarkeit in Kürze. Dein E-Ticket — mit Abholpunkt und -zeit — kommt per E-Mail und WhatsApp.','ref'=>'Deine Referenz','total'=>'Gesamt','deposit'=>'Jetzt fällige Anzahlung','when'=>'Wann','next'=>'Es wurde noch nichts abgebucht. Wir senden dir einen sicheren Link für die Anzahlung zusammen mit deinem E-Ticket.','sign'=>'Tickets Direct · Lanzarote'],
  ];
  return $m[$lang] ?? $m['en'];
}
