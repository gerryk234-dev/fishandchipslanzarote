<?php
declare(strict_types=1);
// No credentials, real bookings or payment requests.
if(PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../admin/ledger.php';
require __DIR__.'/../dist/api/payments.php';
function check_ticket(bool $ok):void{if(!$ok)throw new RuntimeException('Ticket test failed at '.debug_backtrace()[0]['line']);}
function rejects_ticket(callable $fn):void{
    try{$fn();}catch(DomainException $ex){return;}
    throw new RuntimeException('Expected ticket action to fail');
}
$db=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
pay_schema($db);
ticket_schema($db);
$db->exec('CREATE TABLE bookings(reference TEXT PRIMARY KEY, status, customer_name,customer_email,customer_phone,hotel,pickup,lang,total,deposit,currency,items_json,source)');
$item=['name'=>'Prueba','pkgName'=>'Ruta','dateLabel'=>'2030-07-07','pax'=>[['label'=>'Adult','qty'=>2,'price'=>15.55]],'payment'=>['type'=>'percent','value'=>25]];
$items=[$item,array_replace($item,['payment'=>['type'=>'per-traveller','value'=>5]])];
check_ticket(ticket_amounts($items,0,6220,6220)['paid']===3110);
rejects_ticket(fn()=>ticket_amounts($items,0,6220,2000));
ticket_query($db,"INSERT INTO bookings VALUES('DEMO-1','confirmed','Prueba','test@example.invalid','0','','','es',62.2,17.78,'EUR',?,'stripe-demo')",[json_encode($items)]);
ticket_query($db,"INSERT INTO td_payments(reference,client_hash,gateway,mode,state,amount,total,expires,started,payload,lang,payment_id)
    VALUES('DEMO-1','fixture','stripe','demo','paid',1778,6220,1,1,'{}','es','test')");
$go=fn($changes=[])=>ticket_action($db,$changes+['ref'=>'DEMO-1','action'=>'issueTicket','line'=>0,'revision'=>0,'manual'=>['locator'=>'ABC']], 'Equipo');
check_ticket(!$go(['action'=>'ticket'])['token']);
rejects_ticket(fn()=>$go(['manual'=>['locator'=>' ']]));
rejects_ticket(fn()=>$go(['manual'=>['locator'=>'ABC','time'=>'25:30']]));
rejects_ticket(fn()=>$go(['line'=>2]));
$one=$go(['total'=>999,'customer'=>'bad']);
$two=$go(['line'=>1]);
check_ticket($one['document']['paid']===778&&$two['document']['paid']===1000);
check_ticket($one['document']['total']===3110&&$one['document']['customer']==='Prueba'&&$one['document']['demo']);
check_ticket($one['document']['number']!==$two['document']['number']);
rejects_ticket(fn()=>$go());
check_ticket($go(['revision'=>1])['token']===$one['token']);
$actor='Equipo';
$origin='http://127.0.0.1:4379';
$send=fn($changes=[])=>delivery_action($db,$changes+['action'=>'deliverTicket','ref'=>'DEMO-1','line'=>0,'revision'=>1,'channel'=>'email','attempt'=>1,'confirmed'=>true,'recipient'=>'qa@example.invalid'],$actor,$origin);
$draft=$send(['action'=>'deliveryDraft']);
check_ticket($draft['demo']&&$draft['recipient']==='test@example.invalid'&&str_contains($draft['subject'],'Tu e-ticket'));
rejects_ticket(fn()=>$send(['confirmed'=>false]));
rejects_ticket(fn()=>$send(['recipient'=>"a@b.com\r\nCc: test@test.com"]));
rejects_ticket(fn()=>$send(['channel'=>'whatsapp','recipient'=>'111']));
rejects_ticket(fn()=>$send(['revision'=>2]));
$sent=$send();
check_ticket($sent['state']==='demo');
$eml=base64_decode($sent['eml']);
check_ticket(str_contains($eml,'Content-Disposition: attachment')&&str_contains($eml,'JVBERi0')&&str_contains($eml,$draft['filename']));
check_ticket(str_contains($eml,chunk_split($sent['pdf']))&&str_starts_with(base64_decode($sent['pdf'],true),'%PDF-'));
rejects_ticket(fn()=>$send());
check_ticket($send(['action'=>'deliveryDraft'])['history'][0]['state']==='demo');
$wa=['channel'=>'whatsapp','recipient'=>'00 34 600 000 000'];
$prepared=$send($wa);
check_ticket(!$prepared['chat']&&!isset($prepared['url'])&&!isset($prepared['message']));
check_ticket(str_starts_with(base64_decode($prepared['pdf'],true),'%PDF-')&&$prepared['filename']===$draft['filename']);
$rows=[['reference'=>'DEMO-1']];ticket_attach($db,$rows);
check_ticket(count($rows[0]['tickets'][0]['deliveries'])===2);
$second=$send($wa+['attempt'=>2]);
check_ticket($second['state']==='demo'&&!isset($second['url']));
// Simulate an existing, unexpired link from before the PDF attachment rollout.
function legacy_whatsapp(PDO $db,string $number,string $channel,string $state,string $pdf):string {
    $secret=bin2hex(random_bytes(32));
    ticket_query($db,'INSERT INTO td_deliveries(number, revision, channel, attempt, actor, destination, state, created, expires, link_hash, attachment)
        VALUES(?,1,?,0,?,?,?,?,?,?,?)',[$number,$channel,'Legacy','fixture',$state,time(),time()+3600,hash('sha256',$secret),$pdf]);
    return $secret;
}
$secret=legacy_whatsapp($db,$one['document']['number'],'whatsapp','demo',$prepared['pdf']);
check_ticket(!delivery_file($db,$one['token'])&&delivery_file($db,$secret)['number']===$one['document']['number']);
$db->exec('UPDATE td_deliveries SET expires=1 WHERE attempt=0');
check_ticket(!delivery_file($db,$secret));
ticket_query($db,'UPDATE td_deliveries SET expires=? WHERE attempt=0',[time()+3600]);
check_ticket((bool)delivery_file($db,$secret));
$edit=$go(['manual'=>['locator'=>'ABC2'],'revision'=>1]);
check_ticket($edit['document']['number']===$one['document']['number']&&$edit['revision']===2);
check_ticket(!ticket_status($db,$one['token'])&&!delivery_file($db,$secret));
rejects_ticket(fn()=>$send(['attempt'=>2]));
$status=ticket_status($db,$edit['token']);
check_ticket($status['active']&&$status['units']==='2 × Adult'&&!isset($status['email'])&&!isset($status['reference']));
$rows=[['reference'=>'DEMO-1']];ticket_attach($db,$rows);
check_ticket(count($rows[0]['tickets'])===2&&!isset($rows[0]['tickets'][0]['token']));
$db->exec("UPDATE td_payments SET state='review'");
rejects_ticket(fn()=>$go(['action'=>'ticket']));
$db->exec("UPDATE td_payments SET state='paid'");
foreach(['pending','cancelled'] as $state){
    $db->exec("UPDATE bookings SET status='$state'");
    rejects_ticket(fn()=>$go(['revision'=>2]));
    check_ticket(!ticket_status($db,$two['token'])['active']&&!ticket_status($db,$edit['token'])['active']);
}
echo "OK: PDF, email, WhatsApp attachment, legacy links, duplicate sends, expiration, two trips, advance, full payment, validation, duplicate, revision, QR, privacy, cancellation.\n";
