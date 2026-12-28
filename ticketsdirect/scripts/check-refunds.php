<?php
declare(strict_types=1);
// Offline only. No account or payment credentials are loaded.
if(PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../admin/refunds.php';
function check_refund(bool $ok):void{if(!$ok)throw new RuntimeException('Unexpected refund result');}
function blocked(callable $fn):void{try{$fn();}catch(DomainException){return;}throw new RuntimeException('Expected rejection');}
function pay_stripe($key,$path,$data=null,$idem=null){
    if($data)check_refund($path==='refunds'&&$data['amount']===225&&$data['payment_intent']==='pi_1'&&$idem==='RF-test'&&$data['metadata']['td_refund']===$idem);
    else check_refund($path==='refunds/re_test'&&!$idem);
    return ['id'=>'re_test','currency'=>'eur','payment_intent'=>'pi_1','metadata'=>['td_refund'=>'RF-test'],'status'=>$data?'pending':'succeeded','amount'=>225];
}
function pay_pp_token($key,$mode){check_refund($mode==='test');return 'offline';}
function pay_pp($token,$mode,$path,$data=null,$idem=null){
    check_refund($mode==='test'&&$token==='offline');
    if($data){
        $body=json_decode($data,true);check_refund($path==='/v2/payments/captures/cp1/refund'&&$idem==='RF-test'&&$body['amount']===['currency_code'=>'EUR','value'=>'2.25']&&$body['custom_id']===$idem);
    }else check_refund($path==='/v2/payments/refunds/pp1'&&!$idem);
    return ['id'=>'pp1','status'=>$data?'PENDING':'COMPLETED','amount'=>['value'=>'2.25','currency_code'=>'EUR'],'custom_id'=>'RF-test',
        'links'=>[['rel'=>'up','href'=>'https://api.paypal.com/v2/payments/captures/cp1']]];
}
$db=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec("CREATE TABLE td_lock(id INTEGER PRIMARY KEY,seq INTEGER);INSERT INTO td_lock VALUES(1,0);
CREATE TABLE bookings(reference,status,deposit,source,currency); INSERT INTO bookings VALUES('demo','confirmed',12,'stripe-demo','EUR');
CREATE TABLE td_payments(reference,gateway,mode,payment_id,amount,state); INSERT INTO td_payments VALUES('demo','stripe','demo','demo1',1200,'paid')");
refund_schema($db);
$req=['action'=>'refund','ref'=>'demo','amount'=>225,'confirmed'=>true,'reason'=>'Prueba sin cargo','version'=>0];
$call=fn($changes=[])=>refund_action($db,$changes+$req,'admin');
blocked(fn()=>$call());
$db->exec("UPDATE bookings SET status='cancelled'");
foreach([['amount'=>0],['amount'=>-1],['amount'=>1201],['amount'=>1.5],['amount'=>'5'],['confirmed'=>false],['reason'=>' '],['ref'=>'invalid']] as $bad)blocked(fn()=>$call($bad));
check_refund($call()['state']==='succeeded');
blocked(fn()=>$call());
blocked(fn()=>$call(['version'=>1,'amount'=>976]));
$bookings=[['reference'=>'demo','status'=>'cancelled','source'=>'stripe-demo','deposit'=>12]];
refund_attach($db,$bookings);
check_refund($bookings[0]['refund']['available']===975);
$held=refund_begin($db,refund_payment($db,'demo'),['version'=>1,'amount'=>975]+$req,'admin');
blocked(fn()=>$call(['version'=>2,'amount'=>1]));
check_refund($call(['action'=>'refundStatus','id'=>$held['id']])['state']==='succeeded');
check_refund($call(['action'=>'refundStatus','id'=>$held['id']])['state']==='succeeded');
blocked(fn()=>$call(['version'=>2,'amount'=>1]));
refund_attach($db,$bookings);
check_refund($bookings[0]['refund']['returned']===1200&&$bookings[0]['refund']['available']===0&&count($bookings[0]['refund']['history'])===2);
foreach(['stripe'=>['pi_1','re_test'],'paypal'=>['cp1','pp1']] as $gateway=>[$pid,$rid]){
    $r=['mode'=>'test','id'=>'RF-test','amount'=>225,'gateway'=>$gateway,'payment_id'=>$pid,'provider_id'=>null];
    check_refund(refund_provider($r,[],true)===['pending',$rid]);
    $r['provider_id']=$rid;
    check_refund(refund_provider($r,[],false)===['succeeded',$rid]);
    foreach(['payment_id'=>'wrong','amount'=>226,'id'=>'another'] as $k=>$bad){
        try{refund_provider([$k=>$bad]+$r,[],false);throw new LogicException('Expected mismatch');}
        catch(RuntimeException $e){check_refund($e->getMessage()===$gateway.'_mismatch');}
    }
    check_refund(!refund_method(['mode'=>'live','gateway'=>$gateway]));
}
echo "OK: cancelled only, no duplicate, balance, pending, partial then total, Stripe/PayPal fixtures, mismatches, live blocked.\n";
