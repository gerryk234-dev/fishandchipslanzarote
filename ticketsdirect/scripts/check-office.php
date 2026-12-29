<?php
declare(strict_types=1);
// Isolated fixture. Office sales never change booking, payment or inventory rows.
if(PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../admin/ledger.php';
require __DIR__.'/../dist/api/payments.php';
function office_ok(bool $ok):void{if(!$ok)throw new RuntimeException('Office test failed on line '.debug_backtrace()[0]['line']);}
function office_reject(callable $fn):void{
    try{$fn();}catch(DomainException $ex){return;}
    throw new RuntimeException('Expected invalid request to fail');
}
$dir=sys_get_temp_dir().'/td-office-'.bin2hex(random_bytes(12));
if(!mkdir($dir,0700))throw new RuntimeException('Fixture unavailable');
$file=$dir.'/reservas.sqlite';
try{
    $db=new PDO('sqlite:'.$file);
    $db->exec('CREATE TABLE bookings(reference TEXT PRIMARY KEY,status TEXT)');
    pay_schema($db);
    $db=ledger_db($dir);
    $ref='OF-'.bin2hex(random_bytes(12));
    $req=['action'=>'officeSave','ref'=>$ref,'revision'=>0];
    $fields=['customer'=>'Viajera de prueba','email'=>'qa@example.invalid','phone'=>'+447700900123','seller'=>'Oficina 1',
        'tour'=>'Salida manual','issued'=>'2026-12-28','day'=>'2027-02-01','start'=>'10:30','point'=>'Hotel','time'=>'09:00',
        'lang'=>'es','rates'=>[['label'=>'Adulto','qty'=>2,'price'=>'31,15'],['label'=>'Extra','qty'=>1,'price'=>'5']],
        'paid'=>'20','discount'=>'2.30','total'=>1,'demo'=>false];
    $save=fn($changes=[],$override=[])=>office_action($db,$override+$req+['data'=>$changes+$fields],'QA');
    foreach([['paid'=>'65.01'],['discount'=>'99'],['rates'=>[]],['rates'=>[['label'=>'Tarifa','qty'=>0,'price'=>'3']]],
        ['issued'=>'2027-02-30'],['day'=>''],['email'=>'ab'],['time'=>'25:15'],['customer'=>' '],['paid'=>'-1']] as $bad)
        office_reject(fn()=>$save($bad));
    $t=$save();$doc=$t['document'];
    office_ok($doc['demo']&&$doc['total']===6500&&$doc['paid']===2000&&$doc['office']&&$doc['reference']!=='');
    office_reject(fn()=>$save());
    office_ok(office_list($dir)[0]['receipt']===$doc['reference']);
    office_ok(ticket_status($db,$t['token'])['active']);
    $send=fn($channel,$dest)=>delivery_action($db,['ref'=>$ref,'line'=>0,'revision'=>1,'action'=>'deliverTicket',
        'channel'=>$channel,'recipient'=>$dest,'attempt'=>1,'confirmed'=>true],'QA','http://127.0.0.1:4379');
    office_ok($send('email',$fields['email'])['state']==='demo');
    $attachment=$send('whatsapp',$fields['phone']);
    office_ok(!isset($attachment['url'])&&!$attachment['chat']&&str_starts_with(base64_decode($attachment['pdf'],true),'%PDF-'));
    office_ok($attachment['filename']===$doc['number'].'-v1.pdf');
    $edit=$save(['reference'=>'OFICINA 123','seller'=>'Oficina 2'],['revision'=>1]);
    office_ok($edit['revision']===2&&$edit['document']['number']===$doc['number']&&!ticket_status($db,$t['token']));
    office_reject(fn()=>$send('email',$fields['email']));
    $cancel=['action'=>'officeCancel','revision'=>2,'ref'=>$ref,'reason'=>'Fin de prueba'];
    office_action($db,$cancel,'QA');
    office_reject(fn()=>$save([],['revision'=>2]));
    office_ok(office_list($dir)[0]['status']==='cancelled'&&!ticket_status($db,$edit['token'])['active']);
    foreach(['bookings','td_payments','td_slots','td_refunds'] as $table)office_ok((int)$db->query("SELECT COUNT(*) FROM $table")->fetchColumn()===0);
    echo "OK: office sale, validation, totals, PDF, email, WhatsApp, QR, version, cancellation, no impact on inventory or web sales.\n";
}finally{
    unset($send,$save,$db);gc_collect_cycles();
    if(is_file($file))unlink($file);
    rmdir($dir);
}
