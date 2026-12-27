<?php
// Recalculate the cart from published fares before the transactional seat hold.
function td_check($condition) {
  if (!$condition) throw new InvalidArgumentException('invalid_quote');
}
function td_find($rows, $field, $key) {
  td_check(is_scalar($key));
  foreach ($rows as $row) if ((string)$row[$field] === (string)$key) return $row;
  throw new InvalidArgumentException('unavailable');
}
function td_quote($input, $lang, $now = null) {
  $now = $now ?? new DateTimeImmutable('now', new DateTimeZone('Atlantic/Canary'));
  $items = $input['items'] ?? null;
  td_check(is_array($items) && count($items) > 0 && count($items) <= 50);
  $total = $deposit = 0;
  $verified = [];
  $used = [];
  foreach ($items as $item) {
    td_check(is_array($item));
    $id = $item['id'] ?? '';
    td_check(is_scalar($id) && preg_match('/^[0-9]+$/D', (string)$id));
    $file = __DIR__ . '/../data/availability/' . $id . '.json';
    td_check(is_file($file));
    $trip = json_decode(file_get_contents($file), true);
    td_check(is_array($trip) && (string)$trip['id'] === (string)$id);
    $pkg = td_find($trip['packages'], 'id', $item['pkgId'] ?? '');
    $day = td_find($pkg['dates'], 'date', $item['date'] ?? '');
    $days = (int)($trip['cutoff']['period'] ?? 0);
    td_check($day['date'] >= $now->modify("+$days days")->format('Y-m-d'));
    td_check(!preg_match('/closed|unavailable|sold.out|cancelled/i', $day['status'] ?? ''));
    $time = $item['time'] ?? null;
    if ($day['times']) {
      $slot = td_find($day['times'], 'start', $time);
      td_check($day['date'] > $now->format('Y-m-d') || $time > $now->format('H:i'));
    } else {
      td_check($time === null);
      $slot = [];
    }
    td_check($time===null||is_string($time));
    $key = $pkg['id'] . ':' . $day['date'] . ':' . $time;
    $units = $sum = 0;
    $pax = [];
    td_check(is_array($item['pax'] ?? null));
    foreach ($item['pax'] as $row) {
      td_check(is_array($row));
      $category = td_find($pkg['categories'], 'id', $row['category'] ?? '');
      $cid = $category['id'];
      $qty = $row['qty'] ?? null;
      td_check(!isset($pax[$cid]) && is_int($qty) && $qty >= max(1, $category['min']) && $qty <= ($category['max'] ?? 30));
      $fare = array_column($day['prices'], null, 'id')[$cid] ?? [];
      $price = $fare['price'] ?? $category['price'];
      foreach (($fare['groups'] ?? $category['groups']) as $band) {
        if ($qty >= ($band['from'] ?: 1) && (empty($band['to']) || $qty <= $band['to'])) {
          $price = $band['price'];
          break;
        }
      }
      td_check(is_numeric($price) && $price >= 0 && is_numeric($row['price'] ?? null) && (float)$row['price'] === (float)$price);
      $used[$key][$cid] = ($used[$key][$cid] ?? 0) + $qty;
      td_check($used[$key][$cid] <= ($fare['seatsLeft'] ?? PHP_INT_MAX));
      $units += $qty;
      $sum += (int)round($qty * $price * 100);
      $pax[$cid] = ['category'=>$cid, 'label'=>$category['label'], 'qty'=>$qty, 'price'=>$price];
    }
    foreach ($pkg['categories'] as $c) if ($c['required'] && $c['min'] > 0) td_check(isset($pax[$c['id']]));
    $used[$key]['units'] = ($used[$key]['units'] ?? 0) + $units;
    td_check($units >= max(1, $pkg['minTravellers']) && $used[$key]['units'] <= ($slot['seatsLeft'] ?? $day['seatsLeft'] ?? PHP_INT_MAX));
    $payment = $trip['payment'];
    $value = $payment['value'] ?? 0;
    $charge = ($payment['type'] ?? '') === 'percent' ? $sum * $value / 100
      : 100 * $value * (($payment['type'] ?? '') === 'per-traveller' ? $units : 1);
    $deposit += min($sum, (int)round($charge));
    $total += $sum;
    $verified[] = ['id'=>$id, 'slug'=>$trip['slug'], 'name'=>$trip['name'][$lang] ?? $trip['name']['en'],
      'pkgId'=>$pkg['id'], 'pkgName'=>$pkg['name'], 'payment'=>$payment, 'date'=>$day['date'], 'time'=>$time,
      'dateLabel'=>trim($day['date'] . ' ' . $time), 'pax'=>array_values($pax)];
  }
  foreach (['total'=>$total, 'deposit'=>$deposit] as $field=>$amount) {
    td_check(is_numeric($input[$field] ?? null) && round($input[$field]*100) == $amount);
  }
  return [$verified, $total/100, $deposit/100];
}
