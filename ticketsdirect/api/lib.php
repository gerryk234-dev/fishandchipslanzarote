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
  $preview=function_exists('pay_public_preview')&&pay_public_preview();
  if($preview||(function_exists('pay_local')&&pay_local())){
    $directory=$preview?dirname(__DIR__,2).'/.td-panel/local/datos':pay_dir();
    if($preview){
      umask(0077);
      if(!is_file($directory.'/cuenta.json')||realpath($directory)!==$directory)throw new RuntimeException('preview_storage');
    }
    $pdo=new PDO('sqlite:'.$directory.'/reservas.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $pdo->exec("PRAGMA busy_timeout=5000");
    $pdo->exec("CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY,reference TEXT NOT NULL UNIQUE,status TEXT,lang TEXT,customer_name TEXT,customer_email TEXT,
      customer_phone TEXT,hotel TEXT,pickup TEXT,notes TEXT,total NUMERIC,deposit NUMERIC,currency TEXT,items_json TEXT,
      source TEXT,supplier TEXT,ip TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,confirmed_at TEXT)");
    return $pdo;
  }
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

// ---- customer confirmation email (paid), in the booking language ----
function td_confirmation_email($booking, $lang, $ref, $total, $deposit) {
  $name = htmlspecialchars($booking['customer']['name'] ?? '', ENT_QUOTES, 'UTF-8');
  $L = td_email_strings($lang);
  $lines = '';
  foreach (($booking['items'] ?? []) as $it) {
    $t = htmlspecialchars($it['name'] ?? '', ENT_QUOTES, 'UTF-8');
    $when = htmlspecialchars($it['dateLabel'] ?? '', ENT_QUOTES, 'UTF-8');
    $pax = [];
    foreach (array_merge($it['pax']??[], $it['extras']??[]) as $p) $pax[] = (int)$p['qty'] . ' × ' . htmlspecialchars($p['label'], ENT_QUOTES, 'UTF-8');
    $lines .= "<tr><td style='padding:6px 0;border-bottom:1px solid #eee'><strong>$t</strong><br><span style='color:#555'>{$L['when']}: $when · " . implode(', ', $pax) . "</span></td></tr>";
  }
  $balance=['es'=>'Pendiente de pago al guía','de'=>'Beim Guide zu zahlen','en'=>'Due to the guide'][$lang]??'Due to the guide';
  $subject = $L['subject'] . ' ' . $ref;
  $html = "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2430'>"
    . "<h2 style='color:#0f4c5c'>{$L['title']}</h2>"
    . "<p>{$L['hi']} $name,</p>"
    . "<p>{$L['received']}</p>"
    . "<p><strong>{$L['ref']}:</strong> $ref</p>"
    . "<table style='width:100%;border-collapse:collapse'>$lines</table>"
    . "<p style='margin-top:12px'><strong>{$L['total']}:</strong> " . td_money($total)
    . ($deposit > 0 ? " · <strong>{$L['deposit']}:</strong> " . td_money($deposit) : '') . "</p>"
    . "<p><strong>$balance</strong> " . td_money($total-$deposit) . "</p>"
    . "<p>{$L['next']}</p>"
    . "<p style='color:#555;font-size:13px'>{$L['sign']}</p>"
    . "</div>";
  return ['subject' => $subject, 'html' => $html];
}

function td_staff_body($booking, $ref, $total, $deposit) {
  $c = $booking['customer'] ?? [];
  $out = "Reserva confirmada: $ref\n\n";
  foreach (($booking['items'] ?? []) as $it) {
    $pax = [];
    foreach (array_merge($it['pax']??[], $it['extras']??[]) as $p) $pax[] = (int)$p['qty'] . 'x' . $p['label'] . ' (' . td_money($p['price']) . ')';
    $out .= "• " . ($it['name'] ?? '') . "\n  Cuándo: " . ($it['dateLabel'] ?? '—') . "\n  Viajeros: " . implode(', ', $pax) . "\n";
  }
  $out .= "\nTotal: " . td_money($total) . " · Cobrado: " . td_money($deposit) . "\n\n";
  $out .= "Cliente: " . ($c['name'] ?? '') . "\nTel: " . ($c['phone'] ?? '') . "\nEmail: " . ($c['email'] ?? '') . "\n";
  if (!empty($c['hotel']))  $out .= "Hotel/hab.: " . $c['hotel'] . "\n";
  if (!empty($c['pickup'])) $out .= "Recogida: " . $c['pickup'] . "\n";
  if (!empty($c['notes']))  $out .= "Notas: " . $c['notes'] . "\n";
  $out .= "Idioma: " . ($booking['lang'] ?? 'en') . "\n";
  return $out;
}

function td_email_strings($lang) {
  $m = [
    'en'=>['subject'=>'Booking confirmed','title'=>'Booking confirmed','hi'=>'Hello','received'=>'We have received your payment. Your booking is confirmed.','ref'=>'Booking reference','total'=>'Total','deposit'=>'Paid online','when'=>'When','next'=>'Please pay any remaining balance on the day of the excursion.','sign'=>'Tickets Direct · Lanzarote'],
    'es'=>['subject'=>'Reserva confirmada','title'=>'Reserva confirmada','hi'=>'Hola','received'=>'Hemos recibido el pago. Tu reserva está confirmada.','ref'=>'Referencia','total'=>'Total','deposit'=>'Pagado online','when'=>'Cuándo','next'=>'Si queda algún importe pendiente, abónalo el día de la excursión.','sign'=>'Tickets Direct · Lanzarote'],
    'de'=>['subject'=>'Buchung bestätigt','title'=>'Buchung bestätigt','hi'=>'Hallo','received'=>'Deine Zahlung ist eingegangen. Deine Buchung ist bestätigt.','ref'=>'Buchungsnummer','total'=>'Gesamt','deposit'=>'Online bezahlt','when'=>'Wann','next'=>'Einen eventuellen Restbetrag zahlst du am Ausflugstag.','sign'=>'Tickets Direct · Lanzarote'],
  ];
  return $m[$lang] ?? $m['en'];
}
