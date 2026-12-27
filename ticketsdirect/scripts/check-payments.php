<?php
declare(strict_types=1);
// Offline only. In-memory inventory and fixtures from both payment APIs.
require __DIR__.'/../dist/api/payments.php';
function expect_payment(bool $ok): void {
    if(!$ok)throw new RuntimeException('Unexpected payment result');
}
function must_reject(callable $fn,string $message): void {
    try{$fn();}catch(Throwable $e){if($e->getMessage()===$message)return;throw $e;}
    throw new RuntimeException("Expected $message");
}
$db=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec('CREATE TABLE bookings(reference TEXT UNIQUE,status,lang,customer_name,customer_email,customer_phone,hotel,pickup,notes,total NUMERIC,deposit NUMERIC,currency,items_json,source,confirmed_at)');
pay_schema($db);
$payload=json_encode(['customer'=>['name'=>'QA','email'=>'qa@example.invalid','phone'=>'0','hotel'=>'','pickup'=>'','notes'=>''],'items'=>[]]);
$slot=['1:2027-01-03:'=>['units'=>1,'limit'=>1]];
$hold=function(string $id)use($db,$payload,$slot){
    return pay_lock($db,function()use($db,$payload,$slot,$id){
        pay_clean($db);
        pay_query($db,"INSERT INTO td_payments(reference,client_hash,gateway,mode,state,lang,amount,total,expires,started,remote_id,payload)
         VALUES(?,?,'stripe','test','open','es',2100,7000,?,?,?,?)",[$id,$id,time()+300,time(),'ord-'.$id,$payload]);
        $p=pay_get($db,$id);
        pay_reserve($db,$p,$slot);
        return $p;
    });
};
$p=$hold('A');
$trip=['packages'=>[['id'=>1,'dates'=>[['date'=>'2027-01-03','seatsLeft'=>1,'prices'=>[],'times'=>[]]]]]];
expect_payment(pay_schedule($trip,$db,false)['packages'][0]['dates'][0]['seatsLeft']===0);
expect_payment(pay_schedule($trip,$db,true)['packages'][0]['dates']===[]);
must_reject(fn()=>$hold('B'),'sold_out');
expect_payment((int)$db->query('SELECT COUNT(*) FROM bookings')->fetchColumn()===0);
$s=['id'=>'ord-A','payment_status'=>'paid','status'=>'complete','mode'=>'payment','livemode'=>false,'currency'=>'eur','client_reference_id'=>'A','amount_total'=>2100,'payment_intent'=>'pi-A'];
expect_payment(pay_verified($p,['payment_status'=>'unpaid']+$s)===null);
foreach(['amount_total'=>2101,'currency'=>'usd','livemode'=>true,'client_reference_id'=>'other'] as $k=>$v)
    must_reject(fn()=>pay_verified($p,[$k=>$v]+$s),'amount_or_reference');
must_reject(fn()=>pay_verified($p,['id'=>'other']+$s),'wrong_order');
$id=pay_verified($p,$s);
expect_payment($id==='pi-A');
foreach([1,2] as $n)expect_payment(pay_finish($db,'A',$id)['state']==='paid');
expect_payment((int)$db->query("SELECT COUNT(*) FROM bookings WHERE status='confirmed' AND deposit=21 AND total=70")->fetchColumn()===1);
must_reject(fn()=>$hold('B'),'sold_out');
$db->exec("UPDATE bookings SET status='cancelled' WHERE reference='A'");
$hold('B');
$db->exec("UPDATE td_payments SET expires=0 WHERE reference='B'");
$p=$hold('C');
expect_payment(pay_get($db,'B')['state']==='expired');
expect_payment(pay_finish($db,'B','late')['state']==='review');
expect_payment((int)$db->query('SELECT COUNT(*) FROM bookings')->fetchColumn()===1);
$p['gateway']='paypal';
$c=['id'=>'capture-C','status'=>'COMPLETED','amount'=>['value'=>'21.00','currency_code'=>'EUR']];
$pp=['status'=>'COMPLETED','id'=>'ord-C','purchase_units'=>[['reference_id'=>'C','custom_id'=>'C','payments'=>['captures'=>[$c]]]]];
expect_payment(pay_verified($p,['status'=>'APPROVED']+$pp)===null);
expect_payment(pay_verified($p,$pp)==='capture-C');
$pp['purchase_units'][0]['payments']['captures'][0]['amount']['value']='0.01';
must_reject(fn()=>pay_verified($p,$pp),'amount_or_reference');
putenv('TD_PAY_LIVE=no');
must_reject(fn()=>pay_credentials('stripe','live'),'disabled');
echo "OK: Stripe, PayPal, unpaid, wrong totals, duplicate callbacks, seat hold, release, late payment, no live payments.\n";
