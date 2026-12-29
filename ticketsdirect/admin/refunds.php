<?php
declare(strict_types=1);
// Private panel only. Store cents and preserve the original charge for reconciliation.
function refund_schema(PDO $db): void {
    $mysql=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql';
    $suffix=$mysql?' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci':'';
    $db->exec("CREATE TABLE IF NOT EXISTS td_cancellations (
        reference VARCHAR(32) PRIMARY KEY, actor VARCHAR(100) NOT NULL, reason VARCHAR(500) NOT NULL,
        cancelled_at BIGINT NOT NULL
    )".$suffix);
    $db->exec("CREATE TABLE IF NOT EXISTS td_refunds (
        id VARCHAR(36) PRIMARY KEY, reference VARCHAR(32) NOT NULL, attempt INTEGER NOT NULL,
        gateway VARCHAR(12) NOT NULL, mode VARCHAR(10) NOT NULL, payment_id VARCHAR(160) NOT NULL,
        amount INTEGER NOT NULL, state VARCHAR(16) NOT NULL, provider_id VARCHAR(160) UNIQUE,
        actor VARCHAR(100) NOT NULL, reason VARCHAR(500) NOT NULL, created BIGINT NOT NULL, updated BIGINT NOT NULL,
        UNIQUE(reference,attempt)
    )".$suffix);
}
function refund_query(PDO $db,string $sql,array $args=[]): PDOStatement {
    $st=$db->prepare($sql);
    $st->execute($args);
    return $st;
}
function refund_method(array $p): bool {
    if(!in_array($p['gateway'],['stripe','paypal'],true))return false;
    $live=defined('TD_ADMIN_LIVE')&&TD_ADMIN_LIVE;
    if($p['mode']==='demo')return !$live;
    if($p['mode']==='test')return !defined('TD_ADMIN_ONLINE')&&PHP_SAPI==='cli-server'&&getenv('TD_LOCAL');
    return $p['mode']==='live'&&$live&&getenv('TD_PAY_LIVE')==='yes'
        &&($_SERVER['HTTPS']??'')==='on'&&($_SERVER['HTTP_HOST']??'')==='excursionsticketsdirect.com';
}
function refund_summary(array $p,array $history): array {
    $done=0;$pending=0;
    foreach($history as $r){
        if($r['state']==='succeeded')$done+=(int)$r['amount'];
        elseif($r['state']!=='failed')$pending+=(int)$r['amount'];
    }
    $paid=(int)$p['amount'];
    return ['paid'=>$paid,'gateway'=>$p['gateway'],'mode'=>$p['mode'],'enabled'=>refund_method($p),
        'returned'=>$done,'pending'=>$pending,'available'=>max(0,$paid-$done-$pending),'history'=>$history];
}
function refund_attach(PDO $db,array &$bookings): void {
    if(!$bookings)return;
    $cancels=$db->query('SELECT * FROM td_cancellations')->fetchAll(PDO::FETCH_ASSOC);
    $cancels=array_column($cancels,null,'reference');
    $history=[];$charges=[];
    if($db->getAttribute(PDO::ATTR_DRIVER_NAME)!=='sqlite'||$db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='td_payments'")->fetchColumn()){
        $charges=array_column($db->query("SELECT p.reference,p.gateway,p.mode,p.amount FROM td_payments p
             JOIN bookings b ON p.reference=b.reference WHERE p.state='paid' AND p.payment_id IS NOT NULL AND b.status='cancelled'")->fetchAll(PDO::FETCH_ASSOC),null,'reference');
        foreach($db->query('SELECT id,reference,amount,state,provider_id,actor,reason,created,updated FROM td_refunds ORDER BY reference,attempt DESC') as $row){
            $row['amount']=(int)$row['amount'];
            $history[$row['reference']][]=$row;
        }
    }
    foreach($bookings as &$b){
        $ref=$b['reference'];
        if(isset($cancels[$ref]))$b['cancellation']=$cancels[$ref];
        $p=$charges[$ref]??null;
        if($p&&$b['status']==='cancelled'&&$b['source']===$p['gateway'].'-'.$p['mode']
            &&(int)round($b['deposit']*100)===(int)$p['amount']){
            $b['refund']=refund_summary($p,$history[$ref]??[]);
        }
    }
}
function refund_require(bool $condition,string $message): void {
    if(!$condition)throw new DomainException($message);
}
function refund_payment(PDO $db,string $ref): array {
    $p=refund_query($db,"SELECT p.reference,p.gateway,p.mode,p.payment_id,p.amount,b.deposit,b.source,b.currency
        FROM td_payments p JOIN bookings b ON b.reference=p.reference
        WHERE p.reference=? AND b.status='cancelled' AND p.state='paid'",[$ref])->fetch(PDO::FETCH_ASSOC);
    refund_require($p&&$ref===$p['reference']&&$p['currency']==='EUR'&&!empty($p['payment_id'])
        &&$p['source']===$p['gateway'].'-'.$p['mode']&&(int)round($p['deposit']*100)===(int)$p['amount'],
        'Se necesita una reserva cancelada con un pago verificado en euros.');
    refund_require(refund_method($p),'La pasarela de esta reserva no está habilitada en este entorno.');
    return $p;
}
// One open operation per payment. An old form cannot create another partial refund.
function refund_begin(PDO $db,array $p,array $req,string $actor): array {
    $amount=$req['amount']??null;
    $reason=is_string($req['reason']??null)?trim($req['reason']):'';
    refund_require(($req['confirmed']??false)===true&&is_int($amount)&&$amount>0,'Confirma el importe de la devolución.');
    refund_require($reason!==''&&mb_strlen($reason)<=500,'Indica un motivo de hasta 500 caracteres.');
    $db->beginTransaction();
    try{
        $db->exec('UPDATE td_lock SET seq=1-seq WHERE id=1');
        $ref=$p['reference'];
        $fresh=refund_payment($db,$ref);
        refund_require($fresh===$p,'El pago ha cambiado. Vuelve a abrir la reserva.');
        $history=refund_query($db,'SELECT amount,state FROM td_refunds WHERE reference=?',[$ref])->fetchAll(PDO::FETCH_ASSOC);
        $balance=refund_summary($p,$history);
        refund_require(($req['version']??null)===count($history)&&!$balance['pending'],'Hay otra operación. Actualiza la ficha y comprueba su estado.');
        refund_require($amount<=$balance['available'],'El importe supera el saldo reembolsable.');
        $id='RF-'.bin2hex(random_bytes(15));
        $stamp=time();
        refund_query($db,"INSERT INTO td_refunds (id,reference,attempt,gateway,mode,payment_id,amount,state,reason,actor,created,updated)
            VALUES(?,?,?,?,?,?,?,'processing',?,?,?,?)",[$id,$ref,count($history)+1,$p['gateway'],$p['mode'],$p['payment_id'],$amount,$reason,$actor,$stamp,$stamp]);
        $db->commit();
        return ['id'=>$id,'amount'=>$amount,'provider_id'=>null]+$p;
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
function refund_validate(array $r,array $response): array {
    $id=$response['id']??'';
    if(!is_string($id)||!preg_match('/^[A-Za-z0-9_-]{1,160}$/D',$id)||($r['provider_id']&&$id!==$r['provider_id']))throw new RuntimeException('refund_id');
    if($r['gateway']==='stripe'){
        if(($response['payment_intent']??'')!==$r['payment_id']||($response['metadata']['td_refund']??'')!==$r['id']
            ||($response['currency']??'')!=='eur'||($response['amount']??null)!==(int)$r['amount'])throw new RuntimeException('stripe_mismatch');
        $states=['succeeded'=>'succeeded','pending'=>'pending','failed'=>'failed','canceled'=>'failed','requires_action'=>'review'];
    }else{
        $link=false;
        foreach($response['links']??[] as $l)if(($l['rel']??'')==='up'&&parse_url($l['href']??'',PHP_URL_PATH)==='/v2/payments/captures/'.$r['payment_id'])$link=true;
        if(!$link||($response['custom_id']??'')!==$r['id']||($response['amount']['currency_code']??'')!=='EUR'
            ||($response['amount']['value']??'')!==number_format($r['amount']/100,2,'.',''))throw new RuntimeException('paypal_mismatch');
        $states=['COMPLETED'=>'succeeded','PENDING'=>'pending','CANCELLED'=>'failed','FAILED'=>'failed'];
    }
    return [$states[$response['status']??'']??'review',$id];
}
function refund_provider(array $r,array $key,bool $create): array {
    if($r['mode']==='demo')return ['succeeded','demo_'.$r['id']];
    $payment=rawurlencode($r['payment_id']);
    $code=$r['id'];
    $remote=rawurlencode($r['provider_id']??'');
    if(!$create&&!$remote)throw new RuntimeException('missing_refund');
    if($r['gateway']==='stripe'){
        $reply=$create?pay_stripe($key,'refunds',['payment_intent'=>$r['payment_id'],'amount'=>(int)$r['amount'],
            'metadata'=>['td_refund'=>$code]],$code):pay_stripe($key,'refunds/'.$remote);
    }else{
        $token=pay_pp_token($key,$r['mode']);
        $reply=$create?pay_pp($token,$r['mode'],'/v2/payments/captures/'.$payment.'/refund',json_encode([
            'amount'=>['currency_code'=>'EUR','value'=>number_format($r['amount']/100,2,'.','')],'custom_id'=>$code
        ],JSON_THROW_ON_ERROR),$code):pay_pp($token,$r['mode'],'/v2/payments/refunds/'.$remote);
    }
    return refund_validate($r,$reply);
}
function refund_action(PDO $db,array $req,string $actor): array {
    $ref=$req['ref']??null;
    refund_require(is_string($ref)&&$ref!=='','Falta la referencia.');
    $p=refund_payment($db,$ref);
    $create=$req['action']==='refund';
    $key=[];
    if($p['mode']!=='demo'){
        try{$key=pay_credentials($p['gateway'],$p['mode']);}
        catch(Throwable){throw new DomainException('Comprueba la conexión de la pasarela antes de continuar.');}
    }
    if($create)$r=refund_begin($db,$p,$req,$actor);
    else{
        $r=refund_query($db,'SELECT * FROM td_refunds WHERE reference=? AND id=?',[$ref,$req['id']??''])->fetch(PDO::FETCH_ASSOC);
        refund_require($r&&$r['payment_id']===$p['payment_id']&&$r['gateway']===$p['gateway']&&$r['mode']===$p['mode'],'No se encuentra la devolución de este pago.');
        if(in_array($r['state'],['succeeded','failed'],true))return ['state'=>$r['state']];
        if(!$r['provider_id']&&$r['mode']!=='demo'){
            $remote=$req['provider']??'';
            refund_require(is_string($remote)&&preg_match('/^[A-Za-z0-9_-]{1,160}$/D',$remote)===1,'Indica el identificador de devolución de la pasarela.');
            $r['provider_id']=$remote;
        }
    }
    // A timeout may follow a successful refund. Never replay a POST when checking status.
    try{[$state,$remote]=refund_provider($r,$key,$create);}
    catch(Throwable $e){
        if(!$create)throw new DomainException('No se pudo verificar esta devolución con la pasarela. Se conserva el estado anterior.');
        $state=in_array($e->getMessage(),['provider_400','provider_401','provider_403','provider_404','provider_422'],true)?'failed':'review';
        $remote=null;
    }
    refund_query($db,"UPDATE td_refunds SET state=?,provider_id=?,updated=? WHERE id=? AND state NOT IN ('succeeded','failed')",
        [$state,$remote,time(),$r['id']]);
    return ['state'=>refund_query($db,'SELECT state FROM td_refunds WHERE id=?',[$r['id']])->fetchColumn()];
}
