<?php
declare(strict_types=1);
require_once __DIR__.'/refunds.php';
require_once __DIR__.'/tickets.php';
// QR lookups must not initialise or modify storage.
function ledger_db(string $dir,bool $init=true): ?PDO {
    if(defined('TD_ADMIN_LIVE')&&TD_ADMIN_LIVE){
        $root=rtrim($_SERVER['DOCUMENT_ROOT'],'/');
        $api=is_file($root.'/_td-release/api/book.php')?$root.'/_td-release/api':$root.'/api';
        require_once $api.'/lib.php';
        require_once $api.'/payments.php';
        $db=td_db();
        if($db->getAttribute(PDO::ATTR_DRIVER_NAME)!=='mysql')throw new RuntimeException('Unexpected live store');
        if(!$init)return $db;
        pay_schema($db);
        ticket_schema($db);
        refund_schema($db);
        return $db;
    }
    $file=$dir.'/reservas.sqlite';
    if(!is_file($file))return null;
    $db=new PDO('sqlite:'.$file,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA busy_timeout=5000');
    if(!$init)return $db;
    ticket_schema($db);
    $db->exec("CREATE TABLE IF NOT EXISTS admin_notes (reference TEXT PRIMARY KEY, note TEXT, revision INTEGER NOT NULL)");
    refund_schema($db);
    return $db;
}
function ledger_calendar(string $dir):array {
    $clock=new DateTimeImmutable('now',new DateTimeZone('Atlantic/Canary'));
    $calendar=['today'=>$clock->format('Y-m-d'),'clock'=>$clock->format('H:i'),'slots'=>[]];
    $db=ledger_db($dir,false);
    if(!$db)return $calendar;
    if($db->getAttribute(PDO::ATTR_DRIVER_NAME)==='sqlite'&&!$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='td_slots'")->fetchColumn())return $calendar;
    if(!function_exists('pay_occupancy')){
        $api=defined('TD_ADMIN_ONLINE')&&TD_ADMIN_ONLINE?$_SERVER['DOCUMENT_ROOT'].'/api':dirname(__DIR__).'/dist/api';
        require_once $api.'/payments.php';
    }
    foreach(pay_occupancy($db) as $key=>$counts){
        // A reservation also has per-fare rows. Only the departure row counts towards capacity.
        if(preg_match('/^\d+:(\d{4}-\d{2}-\d{2}):(?:\d{2}:\d{2})?$/D',$key,$m)&&$m[1]>=$calendar['today'])
            $calendar['slots'][$key]=$counts;
    }
    return $calendar;
}
function ledger_min_capacity(array $slots,int $package,string $day):int {
    $min=0;
    foreach($slots as $key=>$counts)if(str_starts_with($key,$package.':'.$day.':'))
        $min=max($min,$counts['booked']+$counts['held']);
    return $min;
}
function ledger_payments(string $dir): array {
    $db=ledger_db($dir);
    if(!$db)return [];
    if($db->getAttribute(PDO::ATTR_DRIVER_NAME)==='sqlite'&&!$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='td_payments'")->fetchColumn())return [];
    $query=$db->prepare("SELECT p.reference,p.gateway,p.mode,
        CASE WHEN p.state IN ('creating','open') AND p.expires<=? THEN 'expired' ELSE p.state END AS state,
        p.amount,p.total,p.started,p.remote_id,p.payment_id,b.status AS booking_status
        FROM td_payments p LEFT JOIN bookings b ON p.reference=b.reference ORDER BY p.started DESC,p.reference DESC LIMIT 500");
    $query->execute([time()]);
    return $query->fetchAll(PDO::FETCH_ASSOC);
}
function bookings($dir,$req,string $actor='Sistema'){
    $db=ledger_db($dir);
    if($req['action']==='booking'){
        if(!$db)fail('No se encuentra la reserva.',404);
        $status=$req['status']??'';
        $ref=$req['ref']??'';
        $note=$req['note']??'';
        if(!in_array($status,['pending','confirmed','cancelled'],true)||!is_string($note)||mb_strlen($note)>3000||!is_string($ref))fail('Revisa el estado o la nota.');
        $reason=$req['reason']??'';
        if(!is_string($reason)||mb_strlen($reason)>500)fail('Revisa el motivo de la cancelación.');
        $mysql=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql';
        $db->beginTransaction();
        if($mysql)$db->exec('UPDATE td_lock SET seq=1-seq WHERE id=1');
        $check=$db->prepare('SELECT b.status,b.source,COALESCE(n.revision,0) rev FROM bookings b LEFT JOIN admin_notes n USING(reference) WHERE b.reference=?');
        $check->execute([$ref]);$row=$check->fetch();
        if(!$row||(int)$row['rev']!==($req['revision']??null)||$row['status']!==($req['before']??null)){
            $db->rollBack();fail('La reserva ha cambiado. Recarga el panel.',409);
        }
        if(str_contains($row['source']??'','-')&&$status!==$row['status']&&$status!=='cancelled'){
            $db->rollBack();fail('Las reservas de pasarela solo se confirman al verificar el cobro.');
        }
        if($status==='cancelled'&&$row['status']!=='cancelled'){
            $db->prepare('INSERT INTO td_cancellations(reference,actor,reason,cancelled_at) VALUES(?,?,?,?)')
                ->execute([$ref,$actor,trim($reason),time()]);
        }
        if($row['status']==='cancelled'&&$status!=='cancelled'){
            $db->rollBack();fail('Una reserva cancelada no se puede reactivar. Crea una reserva nueva.');
        }
        $db->prepare("UPDATE bookings SET status=?,confirmed_at=CASE WHEN ?='confirmed' THEN COALESCE(confirmed_at,CURRENT_TIMESTAMP) ELSE confirmed_at END WHERE reference=?")->execute([$status,$status,$ref]);
        $upsert='INSERT INTO admin_notes(reference,note,revision) VALUES(?,?,1) '.($mysql
            ?'ON DUPLICATE KEY UPDATE note=?,revision=revision+1'
            :'ON CONFLICT(reference) DO UPDATE SET note=excluded.note,revision=revision+1');
        $db->prepare($upsert)->execute($mysql?[$ref,$note,$note]:[$ref,$note]);
        $db->commit();return ['saved'=>true];
    }
    if(!$db)return [];
    $rows=$db->query("SELECT b.reference,b.status,b.source,b.customer_name,b.customer_email,b.customer_phone,b.lang,b.hotel,b.pickup,b.notes,b.total,b.deposit,b.items_json,b.created_at,n.note,COALESCE(n.revision,0) revision FROM bookings b LEFT JOIN admin_notes n USING(reference) ORDER BY b.id DESC")->fetchAll();
    foreach($rows as &$r){$r['items']=json_decode($r['items_json'],true);unset($r['items_json']);}
    unset($r);
    refund_attach($db,$rows);
    ticket_attach($db,$rows);
    return $rows;
}
