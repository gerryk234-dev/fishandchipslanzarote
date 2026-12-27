<?php
declare(strict_types=1);
require_once $base.'/dist/api/payments.php';
if(!pay_local())fail('Acceso restringido.',403);

function admin_payments($dir): array {
    $cfg=pay_settings();$pins=pay_bindings();
    $methods=[];
    foreach(['stripe','paypal'] as $gateway){
        $m=$cfg[$gateway];
        $present=$gateway==='stripe'?isset($pins['stripe_secret']):isset($pins['paypalexpress_client_id'],$pins['paypalexpress_secret']);
        $methods[$gateway]=['mode'=>$m['mode'],'bound'=>$present&&($m['linked']??true),'available'=>$present,
            'test'=>!empty($m['test']),'checked'=>$m['checked']??null,'webhook'=>!empty($m['hook'])];
    }
    $rows=[];
    if(is_file($dir.'/reservas.sqlite')){
        $db=new PDO('sqlite:'.$dir.'/reservas.sqlite');
        pay_schema($db);pay_clean($db);
        $rows=$db->query("SELECT p.reference,p.gateway,p.mode,p.state,p.amount,p.total,p.started,p.remote_id,p.payment_id,b.status AS booking_status
          FROM td_payments p LEFT JOIN bookings b ON p.reference=b.reference ORDER BY started DESC LIMIT 500")->fetchAll(PDO::FETCH_ASSOC);
    }
    return ['methods'=>$methods,'charge'=>$cfg['charge'],'rows'=>$rows,'date'=>$pins['checked']??null];
}
function admin_save_method(array $req): void {
    $cfg=pay_settings();
    $name=$req['gateway']??'';
    $mode=$req['mode']??'';
    if(!in_array($name,['stripe','paypal'],true)||!in_array($mode,['off','test','demo'],true))fail('Configuración no válida.');
    $m=$cfg[$name];
    $m['mode']=$mode;
    $m['linked']=($req['linked']??false)===true;
    $secret=trim($req['secret']??'');$client=trim($req['client']??'');$webhook=trim($req['webhook']??'');
    if($mode==='test'){
        $previous=empty($m['test'])?[]:json_decode(pay_secretbox($m['test'],false),true);
        $secret=$secret?:($previous['secret']??'');
        $client=$client?:($previous['client']??'');
        $webhook=$webhook?:($previous['webhook']??'');
        $keys=compact('secret','client','webhook');
        if(!$secret||strlen($secret)>300||preg_match('/[\r\n]/',$secret.$client.$webhook))fail('Introduce credenciales de prueba válidas.');
        if($name==='stripe'){
            if(!preg_match('/^(sk|rk)_test_[a-zA-Z0-9_]+$/D',$secret))fail('Esta vista solo admite claves de prueba de Stripe.');
            if($webhook&&!str_starts_with($webhook,'whsec_'))fail('Revisa la firma del webhook de pruebas.');
        }else{
            if(!$client||strlen($client)>300)fail('Introduce el Client ID de Sandbox.');
            $pins=pay_bindings();
            if(hash_equals($pins['paypalexpress_client_id']??'',hash('sha256',$client))||hash_equals($pins['paypalexpress_secret']??'',hash('sha256',$secret)))fail('Esas credenciales corresponden al WordPress real. Usa una aplicación Sandbox.');
        }
        try{
            if($name==='stripe')pay_stripe($keys,'checkout/sessions?limit=1');
            else pay_pp_token($keys,'test');
        }catch(Throwable){fail('No se pudo verificar la conexión. Comprueba las credenciales de prueba, los permisos y la red.');}
        $m['test']=pay_secretbox(json_encode($keys,JSON_THROW_ON_ERROR),true);
        $m['checked']=gmdate('c');$m['hook']=$webhook!=='';
    }elseif($req['forget']??false){
        if(!empty($m['test'])&&is_file(pay_dir().'/reservas.sqlite')){
            $db=new PDO('sqlite:'.pay_dir().'/reservas.sqlite');pay_schema($db);pay_clean($db);
            if(pay_query($db,"SELECT COUNT(*) FROM td_payments WHERE gateway=? AND mode='test' AND state IN ('creating','open','capturing')",[$name])->fetchColumn())fail('Quedan pagos de prueba en curso.');
        }
        unset($m['test'],$m['checked'],$m['hook']);
    }
    $cfg[$name]=$m;pay_save($cfg);reply(['ok'=>true]);
}
if($action==='gateway')admin_save_method($req);
if($action==='charge'){
    if(!in_array($req['charge']??'',['choice','deposit','full'],true))fail('Tipo de pago no válido.');
    $cfg=pay_settings();$cfg['charge']=$req['charge'];pay_save($cfg);reply(['ok'=>true]);
}
if($action==='recheck'){
    $db=new PDO('sqlite:'.$dir.'/reservas.sqlite');
    $p=pay_get($db,$req['reference']);
    if($p['mode']!=='test')fail('Solo se consultan operaciones de prueba conectadas.');
    try{pay_check($db,$p);}catch(Throwable){fail('No se pudo consultar la pasarela. Conservamos el estado anterior.');}
    reply(['ok'=>true]);
}
