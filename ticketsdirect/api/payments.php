<?php
declare(strict_types=1);
require_once __DIR__.'/gateways.php';
require_once __DIR__.'/quote.php';
function pay_demo_allowed(): bool {
    return pay_local()||(function_exists('pay_public_preview')&&pay_public_preview());
}
function pay_query(PDO $db,string $sql,array $args=[]): PDOStatement {
    $s=$db->prepare($sql);$s->execute($args);return $s;
}
function pay_schema(PDO $db): void {
    $mysql=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql';
    $suffix=$mysql?' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin':'';
    $db->exec("CREATE TABLE IF NOT EXISTS td_payments (
        reference VARCHAR(32)".($mysql?" COLLATE utf8mb4_unicode_ci":"")." PRIMARY KEY, client_hash CHAR(64) NOT NULL UNIQUE, gateway VARCHAR(12) NOT NULL,
        mode VARCHAR(10) NOT NULL, state VARCHAR(20) NOT NULL, lang VARCHAR(3) NOT NULL,
        amount INTEGER NOT NULL, total INTEGER NOT NULL, expires BIGINT NOT NULL, started BIGINT NOT NULL,
        remote_id VARCHAR(160) UNIQUE, payment_id VARCHAR(160) UNIQUE, checkout_url TEXT, payload MEDIUMTEXT NOT NULL
    )".$suffix);
    $db->exec("CREATE TABLE IF NOT EXISTS td_slots (
        slot_id VARCHAR(100) NOT NULL, reference VARCHAR(32)".($mysql?" COLLATE utf8mb4_unicode_ci":"")." NOT NULL, units INTEGER NOT NULL,
        PRIMARY KEY(slot_id,reference)
    )".$suffix);
    $db->exec("CREATE TABLE IF NOT EXISTS td_lock (id INTEGER PRIMARY KEY, seq INTEGER NOT NULL)".$suffix);
    $db->exec(($mysql?'INSERT IGNORE':'INSERT OR IGNORE').' INTO td_lock VALUES(1,0)');
}
function pay_lock(PDO $db,callable $job){
    $db->beginTransaction();
    try{
        $db->exec('UPDATE td_lock SET seq=1-seq WHERE id=1');
        $result=$job();
        $db->commit();return $result;
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
function pay_get(PDO $db,string $ref): array {
    $row=pay_query($db,'SELECT * FROM td_payments WHERE reference=?',[$ref])->fetch(PDO::FETCH_ASSOC);
    if(!$row)throw new InvalidArgumentException('not_found');
    return $row;
}
function pay_clean(PDO $db): void {
    pay_query($db,"UPDATE td_payments SET state='expired',checkout_url=NULL WHERE expires<=? AND state IN ('creating','open')",[time()]);
    pay_query($db,"UPDATE td_payments SET payload='{}',checkout_url=NULL WHERE state IN ('cancelled','failed','expired') AND started<?",[time()-86400]);
}
function pay_quote(array $in,string $lang): array {
    $c=$in['customer']??[];
    td_check(is_array($c)&&($in['currency']??null)==='EUR');
    $customer=[];
    foreach(['name'=>160,'phone'=>60,'email'=>190,'hotel'=>190,'pickup'=>190,'notes'=>2000] as $k=>$max){
        $v=$c[$k]??'';td_check(is_string($v)&&mb_strlen($v)<=$max);$customer[$k]=trim($v);
    }
    td_check($customer['name']!==''&&$customer['phone']!==''&&filter_var($customer['email'],FILTER_VALIDATE_EMAIL));
    [$items,$total,$deposit]=td_quote($in,$lang);
    td_check($total>0&&$total<=999999.99);
    return compact('items','total','deposit','lang','customer');
}
// Use master package and traveller IDs for all translations. Aggregate a repeated slot in the cart.
function pay_slots(array $items,bool $live): array {
    $slots=[];
    foreach($items as $item){
        $trip=json_decode(file_get_contents(__DIR__.'/../data/availability/'.$item['id'].'.json'),true,512,JSON_THROW_ON_ERROR);
        $pkg=td_find($trip['packages'],'id',$item['pkgId']);
        $day=td_find($pkg['dates'],'date',$item['date']);
        $slot=$day['times']?td_find($day['times'],'start',$item['time']):[];
        $key=($pkg['stockId']??$pkg['id']).':'.$day['date'].':'.$item['time'];
        $limit=$slot['seatsLeft']??$day['seatsLeft']??null;
        if($live&&($limit===null||empty($day['localAllocation'])))throw new InvalidArgumentException('allocation_required');
        $prices=array_column($day['prices'],null,'id');
        foreach($item['pax'] as $person){
            $cid=$person['category'];
            $sub=$key.':'.($pkg['stockCategories'][$cid]??$cid);
            foreach([$key=>$limit,$sub=>$prices[$cid]['seatsLeft']??null] as $id=>$capacity){
                $slots[$id]??=['units'=>0,'limit'=>PHP_INT_MAX];
                $slots[$id]['units']+=$person['qty'];
                $slots[$id]['limit']=min($slots[$id]['limit'],$capacity??PHP_INT_MAX);
            }
        }
    }
    return $slots;
}
function pay_reserve(PDO $db,array $p,array $slots): void {
    foreach($slots as $slot=>$v){
        $used=pay_query($db,"SELECT COALESCE(SUM(s.units),0) FROM td_slots s JOIN td_payments p ON p.reference=s.reference
            LEFT JOIN bookings b ON b.reference=p.reference WHERE s.slot_id=? AND p.reference<>?
            AND (p.state IN ('creating','open','capturing','review') OR (p.state='paid' AND b.status<>'cancelled'))",[$slot,$p['reference']])->fetchColumn();
        if((int)$used+$v['units']>$v['limit'])throw new InvalidArgumentException('sold_out');
        pay_query($db,'INSERT INTO td_slots (slot_id,reference,units) VALUES (?,?,?)',[$slot,$p['reference'],$v['units']]);
    }
}
// Slot keys are shared across translations. A captured payment replaces the hold, never adds to it.
function pay_occupancy(PDO $db,?string $package=null):array {
    if($package!==null)td_check(ctype_digit($package));
    $filter=$package===null?'':'s.slot_id LIKE ? AND ';
    $args=$package===null?[]:[$package.':%'];
    $args[]=time();
    $q=pay_query($db,"SELECT s.slot_id,
        SUM(CASE WHEN p.state='paid' THEN s.units ELSE 0 END) AS booked,
        SUM(CASE WHEN p.state='paid' THEN 0 ELSE s.units END) AS held
        FROM td_slots s JOIN td_payments p ON p.reference=s.reference
        LEFT JOIN bookings b ON b.reference=p.reference WHERE ".$filter."
        ((p.state IN ('creating','open') AND p.expires>?) OR p.state IN ('capturing','review')
        OR (p.state='paid' AND b.status<>'cancelled')) GROUP BY s.slot_id ORDER BY s.slot_id",$args);
    $counts=[];
    foreach($q as $r)$counts[$r['slot_id']]=['booked'=>(int)$r['booked'],'held'=>(int)$r['held']];
    return $counts;
}
// Public schedule exposes only remaining quantities for the requested trip.
function pay_schedule(array $trip,?PDO $db,bool $live): array {
    $occupied=[];
    if($db){
        foreach($trip['packages'] as $pkg){
            $id=$pkg['stockId']??$pkg['id'];
            foreach(pay_occupancy($db,(string)$id) as $key=>$used)$occupied[$key]=$used['booked']+$used['held'];
        }
    }
    foreach($trip['packages'] as &$pkg){
        if($live)$pkg['dates']=array_values(array_filter($pkg['dates'],fn($d)=>!empty($d['localAllocation'])&&isset($d['seatsLeft'])));
        foreach($pkg['dates'] as &$day){
            $key=($pkg['stockId']??$pkg['id']).':'.$day['date'].':';
            $apply=function(array &$row,string $time)use($pkg,$day,$key,$occupied){
                $slot=$key.$time;
                $limit=$row['seatsLeft']??$day['seatsLeft']??null;
                if($limit!==null)$row['seatsLeft']=max(0,$limit-($occupied[$slot]??0));
                if(($row['seatsLeft']??1)>0){
                    foreach($day['prices'] as $fare){
                        if(!isset($fare['seatsLeft']))continue;
                        $cid=$pkg['stockCategories'][$fare['id']]??$fare['id'];
                        $row['remaining'][$fare['id']]=max(0,$fare['seatsLeft']-($occupied[$slot.':'.$cid]??0));
                    }
                }
            };
            if(!$day['times'])$apply($day,'');
            else foreach($day['times'] as &$time)$apply($time,$time['start']);
            unset($time);
        }
        unset($day);
    }
    return $trip;
}
function pay_prepare(array $in,array $cfg): array {
    $gateway=$in['gateway']??'';
    td_check(in_array($gateway,['stripe','paypal'],true));
    $mode=$cfg[$gateway]['mode'];
    td_check(in_array($mode,['demo','test','live'],true)&&($in['mode']??'')===$mode);
    $lang=$in['lang']??'en';td_check(in_array($lang,['en','es','de'],true));
    $payload=pay_quote($in,$lang);
    $total=(int)round($payload['total']*100);
    $advance=(int)round($payload['deposit']*100);
    $choice=$in['charge']??'deposit';
    td_check(in_array($choice,['full','deposit'],true)&&($cfg['charge']==='choice'||$choice===$cfg['charge']));
    $amount=$choice==='full'||!$advance?$total:$advance;
    td_check($amount>=50&&$amount<=99999999&&($in['amount']??null)===$amount);
    return [$gateway,$mode,$lang,$total,$amount,$payload];
}
function pay_start(PDO $db,array $in,array $cfg,string $client): array {
    [$gateway,$mode,$lang,$total,$amount,$payload]=pay_prepare($in,$cfg);
    $slots=pay_slots($payload['items'],$mode==='live');
    $encoded=json_encode($payload,JSON_THROW_ON_ERROR);
    $p=pay_lock($db,function()use($db,$client,$gateway,$mode,$lang,$total,$amount,$encoded,$slots){
        pay_clean($db);
        $old=pay_query($db,'SELECT * FROM td_payments WHERE client_hash=?',[$client])->fetch(PDO::FETCH_ASSOC);
        if($old){
            if($old['mode']!==$mode||$old['gateway']!==$gateway||(int)$old['amount']!==$amount||$old['payload']!==$encoded)throw new InvalidArgumentException('attempt_used');
            return $old;
        }
        if($mode==='demo'&&!pay_demo_allowed())throw new RuntimeException('disabled');
        $ref=($mode==='demo'?'DEMO-':'TD-').gmdate('Ymd').'-'.strtoupper(bin2hex(random_bytes(6)));
        pay_query($db,"INSERT INTO td_payments (reference,client_hash,gateway,mode,state,lang,amount,total,expires,started,payload) VALUES(?,?,?,?,'creating',?,?,?,?,?,?)",
            [$ref,$client,$gateway,$mode,$lang,$amount,$total,time()+2100,time(),$encoded]);
        $p=pay_get($db,$ref);pay_reserve($db,$p,$slots);return $p;
    });
    if($p['state']!=='creating')return $p;
    try{
        [$remote,$url]=$mode==='demo'&&pay_demo_allowed()?['demo_'.$p['reference'],'']:pay_open($p);
    }catch(Throwable $e){
        // No approval URL has reached the buyer. Release the hold if this attempt never opened.
        pay_query($db,"UPDATE td_payments SET state='failed' WHERE reference=? AND state='creating'",[$p['reference']]);
        throw $e;
    }
    pay_query($db,"UPDATE td_payments SET state='open',remote_id=?,checkout_url=? WHERE reference=? AND state='creating'",[$remote,$url,$p['reference']]);
    return pay_get($db,$p['reference']);
}
function pay_finish(PDO $db,string $ref,string $paymentId): array {
    $new=false;
    $p=pay_lock($db,function()use($db,$ref,$paymentId,&$new){
        $p=pay_get($db,$ref);
        if(in_array($p['state'],['paid','review'],true))return $p;
        if(!in_array($p['state'],['open','capturing'],true)||($p['state']==='open'&&(int)$p['expires']<=time())){
            pay_query($db,"UPDATE td_payments SET state='review',payment_id=?,checkout_url=NULL WHERE reference=?",[$paymentId,$ref]);
            return pay_get($db,$ref);
        }
        $in=json_decode($p['payload'],true,64,JSON_THROW_ON_ERROR);
        $c=$in['customer'];
        pay_query($db,"INSERT INTO bookings (reference,status,lang,customer_name,customer_email,customer_phone,hotel,pickup,notes,total,deposit,currency,items_json,source,confirmed_at)
            VALUES (?,'confirmed',?,?,?,?,?,?,?,?,?,'EUR',?,?,CURRENT_TIMESTAMP)",
            [$ref,$p['lang'],$c['name'],$c['email'],$c['phone'],$c['hotel'],$c['pickup'],$c['notes'],$p['total']/100,$p['amount']/100,
             json_encode($in['items'],JSON_THROW_ON_ERROR),$p['gateway'].'-'.$p['mode']]);
        pay_query($db,"UPDATE td_payments SET state='paid',payment_id=?,checkout_url=NULL WHERE reference=?",[$paymentId,$ref]);
        $new=true;return pay_get($db,$ref);
    });
    if($new&&$p['mode']==='live'&&!pay_local()){
        $cfg=td_config();$in=json_decode($p['payload'],true);$total=$p['total']/100;$paid=$p['amount']/100;
        $mail=td_confirmation_email($in,$p['lang'],$ref,$total,$paid);
        @mail($in['customer']['email'],'=?UTF-8?B?'.base64_encode($mail['subject']).'?=',$mail['html'],td_mail_headers(true));
        @mail($cfg['staff_email'],'Reserva confirmada '.$ref,td_staff_body($in,$ref,$total,$paid),td_mail_headers(false));
    }
    return $p;
}
function pay_check(PDO $db,array $p,bool $cancel=false): array {
    $ref=$p['reference'];$mode=$p['mode'];
    if(!in_array($p['state'],['open','capturing','expired'],true)||!$p['remote_id'])return $p;
    if($mode==='demo'){
        if(!pay_demo_allowed())throw new RuntimeException('disabled');
        if(!$cancel)return $p;
    }else{
        $key=pay_credentials($p['gateway'],$mode);
        if($p['gateway']==='stripe'){
            $route='checkout/sessions/'.rawurlencode($p['remote_id']);
            $s=pay_stripe($key,$route);
            if($cancel&&($s['status']??'')==='open')$s=pay_stripe($key,$route.'/expire',[],'expire-'.$ref);
            $cancel=($s['status']??'')==='expired';
        }else{
            $token=pay_pp_token($key,$mode);
            $route='/v2/checkout/orders/'.rawurlencode($p['remote_id']);
            $s=pay_pp($token,$mode,$route);
            if(($s['status']??'')==='APPROVED'&&!$cancel){
                $u=$s['purchase_units'][0]??[];
                if(count($s['purchase_units'])!==1||$u['reference_id']!==$ref||$u['custom_id']!==$ref||
                   ($u['amount']['currency_code']??'')!=='EUR'||($u['amount']['value']??'')!==number_format($p['amount']/100,2,'.',''))throw new RuntimeException('order_mismatch');
                $ready=pay_lock($db,function()use($db,$ref){
                    pay_clean($db);
                    pay_query($db,"UPDATE td_payments SET state='capturing' WHERE reference=? AND state='open'",[$ref]);
                    return pay_get($db,$ref);
                });
                if($ready['state']!=='capturing')return $ready;
                pay_pp($token,$mode,$route.'/capture','{}','capture-'.$ref);
                $s=pay_pp($token,$mode,$route);
            }
            if(($s['status']??'')==='COMPLETED')$cancel=false;
        }
        $transaction=pay_verified($p,$s);
        if($transaction)return pay_finish($db,$ref,$transaction);
    }
    if($cancel)pay_query($db,"UPDATE td_payments SET state='cancelled',checkout_url=NULL WHERE reference=? AND state='open'",[$ref]);
    return pay_get($db,$ref);
}
function pay_public(array $p): array {
    $data=['reference'=>$p['reference'],'gateway'=>$p['gateway'],'mode'=>$p['mode'],'state'=>$p['state'],
        'total'=>(int)$p['total'],'amount'=>(int)$p['amount'],'expires'=>(int)$p['expires']];
    if($p['state']==='open')$data['url']=$p['checkout_url'];
    if($p['state']==='paid')$data['items']=json_decode($p['payload'],true)['items'];
    return $data;
}
