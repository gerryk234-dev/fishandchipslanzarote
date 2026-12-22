<?php
// No HTTP, storage or email. Run from ticketsdirect against the generated API.
require 'dist/api/quote.php';
$tested = $rejected = 0;
foreach (glob('dist/data/availability/*.json') as $path) {
  $trip = json_decode(file_get_contents($path), true);
  foreach ($trip['packages'] as $pkg) {
    if (!$pkg['dates']) continue;
    $day = $pkg['dates'][0];
    $slot = $day['times'][0] ?? null;
    $now = new DateTimeImmutable($day['date'] . ' -7 days', new DateTimeZone('Atlantic/Canary'));
    $pax = [];
    $total = $qty = 0;
    foreach ($pkg['categories'] as $row) {
      $n = $row['required'] ? $row['min'] : 0;
      if (!$qty) $n = max(1, $row['min'], $pkg['minTravellers']);
      if (!$n) continue;
      $fare = array_column($day['prices'], null, 'id')[$row['id']] ?? [];
      $price = $fare['price'] ?? $row['price'];
      foreach (($fare['groups'] ?? $row['groups']) as $band) {
        if ($n >= $band['from'] && (!$band['to'] || $n <= $band['to'])) { $price = $band['price']; break; }
      }
      $pax[] = ['category'=>$row['id'], 'qty'=>$n, 'price'=>$price];
      $total += $n * $price;
      $qty += $n;
    }
    $rule = $trip['payment'];
    $deposit = round(min($total, ($rule['value'] ?? 0) * (['percent'=>$total/100, 'per-traveller'=>$qty, 'per-booking'=>1][$rule['type'] ?? ''] ?? 0)), 2);
    $item = ['id'=>$trip['id'], 'pkgId'=>$pkg['id'], 'time'=>$slot['start'] ?? null, 'date'=>$day['date'], 'pax'=>$pax];
    $in = ['items'=>[$item], 'deposit'=>$deposit, 'total'=>$total];
    try { [$items,$actual,$due] = td_quote($in, 'es', $now); }
    catch (InvalidArgumentException $e) { throw new Exception("Unexpected rejection for $path package ".$pkg['id']); }
    if ($actual != $total || $due != $deposit) throw new Exception($path);
    ++$tested;
    foreach (['price','date','time','deposit','qty','past'] as $key) {
      $bad = $in;
      if ($key==='price') $bad['items'][0]['pax'][0]['price']++;
      if ($key==='qty') $bad['items'][0]['pax'][0]['qty'] = -1;
      if ($key==='date') $bad['items'][0]['date'] = '1999-12-31';
      if ($key==='time') $bad['items'][0]['time'] = '99:99';
      if ($key==='deposit') $bad['deposit']++;
      try { td_quote($bad, 'es', $key==='past' ? $now->modify('+10 days') : $now); }
      catch (InvalidArgumentException $e) { ++$rejected; continue; }
      throw new Exception("Failed to reject $key for $path");
    }
  }
}
if (!$tested) throw new Exception('Missing test data');
echo "$tested valid quotes, $rejected invalid quotes rejected.\n";
