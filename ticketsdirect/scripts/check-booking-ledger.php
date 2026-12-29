<?php
declare(strict_types=1);
// Isolated fixture. Does not read the site's accounts, database or credentials.
if(PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../dist/api/payments.php';
require __DIR__.'/../admin/ledger.php';
function ensure(bool $condition):void{if(!$condition)throw new RuntimeException('Reservation test failed');}
function fail($s,$code=422){throw new RuntimeException($s,$code);}
$dir=sys_get_temp_dir().'/tickets-test-'.bin2hex(random_bytes(12));
if(!mkdir($dir,0700))throw new RuntimeException('test storage');
$file=$dir.'/reservas.sqlite';
try{
    $db=new PDO('sqlite:'.$file);
    $db->exec('CREATE TABLE bookings(id INTEGER PRIMARY KEY,reference TEXT UNIQUE,status,lang,customer_name,customer_email,customer_phone,hotel,pickup,notes,total,deposit,currency,items_json,source,created_at DEFAULT CURRENT_TIMESTAMP,confirmed_at)');
    pay_schema($db);
    $payload=json_encode(['customer'=>['name'=>'QA','email'=>'qa@example.invalid','phone'=>'0','hotel'=>'','pickup'=>'','notes'=>''],'items'=>[['name'=>'Prueba','pax'=>[['qty'=>1]]]]]);
    $ref='DEMO-TEST';
    pay_query($db,"INSERT INTO td_payments(reference,client_hash,gateway,mode,state,lang,amount,total,expires,started,payload) VALUES(?,?,'paypal','demo','open','es',1200,4000,?,?,?)",[$ref,'fixture',time()+300,time(),$payload]);
    $date=gmdate('Y-m-d',time()+30*86400);
    $key="42:$date:";
    pay_reserve($db,pay_get($db,$ref),[$key=>['units'=>1,'limit'=>1],$key.'123'=>['units'=>1,'limit'=>1]]);
    $slots=fn()=>ledger_calendar($dir)['slots'];
    ensure($slots()===[$key=>['booked'=>0,'held'=>1]]);
    ensure(ledger_min_capacity($slots(),42,$date)===1);
    $db->exec("UPDATE td_payments SET expires=1");
    ensure(!$slots());
    pay_query($db,'UPDATE td_payments SET expires=?',[time()+300]);
    $get=['action'=>'operations'];
    ensure(!bookings($dir,$get)&&ledger_payments($dir)[0]['state']==='open');
    pay_finish($db,$ref,'demo-one');
    pay_finish($db,$ref,'demo-one');
    ensure($slots()===[$key=>['booked'=>1,'held'=>0]]);
    $list=bookings($dir,$get);
    ensure(count($list)===1&&$list[0]['status']==='confirmed'&&$list[0]['items'][0]['name']==='Prueba'&&$list[0]['deposit']==12);
    ensure(ledger_payments($dir)[0]['booking_status']==='confirmed');
    $trip=['packages'=>[['id'=>43,'stockId'=>42,'dates'=>[['date'=>$date,'seatsLeft'=>1,'prices'=>[],'times'=>[]]]]]];
    $free=fn()=>pay_schedule($trip,$db,false)['packages'][0]['dates'][0]['seatsLeft'];
    ensure($free()===0);
    $edit=['action'=>'booking','ref'=>$ref,'status'=>'cancelled','before'=>'confirmed','revision'=>0,'note'=>'Prueba'];
    bookings($dir,$edit);
    ensure(!$slots());
    ensure($free()===1&&ledger_payments($dir)[0]['booking_status']==='cancelled'&&bookings($dir,$get)[0]['note']==='Prueba');
    try{bookings($dir,$edit);throw new LogicException('stale update');}catch(RuntimeException $e){ensure($e->getCode()===409);}
    ensure(ledger_payments($dir)[0]['state']==='paid');
    $db->exec("UPDATE td_payments SET state='review'");
    pay_query($db,"INSERT INTO td_slots VALUES (?,?,?),(?,?,?)",[$key.'09:30',$ref,3,$key.'09:30:123',$ref,3]);
    $times=$slots();
    ensure(count($times)===2&&ledger_min_capacity($times,42,$date)===3&&$times[$key.'09:30']['held']===3);
    $trip['packages'][0]['dates'][0]['times']=[['start'=>'09:30','seatsLeft'=>5],['start'=>'15:00','seatsLeft'=>5]];
    $schedule=pay_schedule($trip,$db,false);
    ensure(array_column($schedule['packages'][0]['dates'][0]['times'],'seatsLeft')===[2,5]);
    echo "OK: panel and public inventory, translated packages, holds, expiry, confirmation, cancellation, separate times, no duplicate fares.\n";
}finally{
    unset($db,$free);
    unlink($file);rmdir($dir);
}
