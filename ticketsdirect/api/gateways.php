<?php
declare(strict_types=1);
// Only the PHP backend communicates with the providers. No card data touches this site.
function pay_local(): bool {
    return PHP_SAPI==='cli-server' && getenv('TD_LOCAL') && in_array($_SERVER['SERVER_ADDR']??'127.0.0.1',['127.0.0.1','::1'],true);
}
function pay_dir(): string {
    if(pay_local())return dirname(__DIR__,2).'/local/datos';
    $path=realpath((string)getenv('TD_PAY_PRIVATE'));
    $doc=realpath($_SERVER['DOCUMENT_ROOT']??'');
    if(!getenv('TD_PAY_PRIVATE')||!$path||!$doc||str_starts_with($path.'/',rtrim($doc,'/').'/'))throw new RuntimeException('private_config');
    return $path;
}
function pay_settings(): array {
    $file=pay_dir().'/pagos.json';
    $cfg=is_file($file)?json_decode(file_get_contents($file),true,32,JSON_THROW_ON_ERROR):[];
    $local=pay_local();
    $cfg+=['charge'=>'deposit','stripe'=>['mode'=>$local?'demo':'off'],'paypal'=>['mode'=>$local?'demo':'off']];
    foreach(['stripe','paypal'] as $name){
        $mode=$cfg[$name]['mode']??'off';
        if(!in_array($mode,$local?['demo','test','off']:['live','off'],true))$mode='off';
        if($mode==='live'&&(!( $cfg[$name]['linked']??false)||getenv('TD_PAY_LIVE')!=='yes'||($_SERVER['HTTPS']??'')!=='on'||($_SERVER['HTTP_HOST']??'')!=='excursionsticketsdirect.com'))$mode='off';
        $cfg[$name]['mode']=$mode;
    }
    return $cfg;
}
function pay_save(array $settings): void {
    if(!pay_local())throw new RuntimeException('local_only');
    $file=pay_dir().'/pagos.json';
    $tmp=$file.'.'.bin2hex(random_bytes(6));
    if(file_put_contents($tmp,json_encode($settings,JSON_THROW_ON_ERROR),LOCK_EX)===false||!rename($tmp,$file))throw new RuntimeException('settings');
}
function pay_bindings(): array {
    $file=pay_dir().'/wordpress-pagos.json';
    return is_file($file)?json_decode(file_get_contents($file),true,16,JSON_THROW_ON_ERROR):[];
}
function pay_secretbox(string $input,bool $encrypt): string {
    if(!pay_local())throw new RuntimeException('local_only');
    $file=pay_dir().'/.test-vault';
    if($encrypt&&!is_file($file)){
        $fh=fopen($file,'xb');if(!$fh)throw new RuntimeException('vault');
        fwrite($fh,random_bytes(32));fclose($fh);
    }
    $key=is_file($file)?file_get_contents($file):'';
    if(strlen($key)!==32)throw new RuntimeException('vault');
    if($encrypt){
        $iv=random_bytes(12);
        $data=openssl_encrypt($input,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag);
        if($data===false)throw new RuntimeException('vault');
        return base64_encode($iv.$tag.$data);
    }
    $data=base64_decode($input,true);
    $plain=openssl_decrypt(substr($data,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($data,0,12),substr($data,12,16));
    if($plain===false)throw new RuntimeException('vault');
    return $plain;
}
function pay_credentials(string $name,string $mode): array {
    if($mode==='test'&&pay_local()){
        $cfg=pay_settings();
        return json_decode(pay_secretbox($cfg[$name]['test']??'',false),true,16,JSON_THROW_ON_ERROR);
    }
    if($mode!=='live'||pay_local()||getenv('TD_PAY_LIVE')!=='yes'||pay_settings()[$name]['mode']!=='live')throw new RuntimeException('disabled');
    // Server-only WP Travel Engine binding. A separate webhook belongs to this new endpoint.
    $pins=pay_bindings();
    $keys=$name==='stripe'?['secret'=>'stripe_secret']:['client'=>'paypalexpress_client_id','secret'=>'paypalexpress_secret'];
    $credentials=['webhook'=>getenv($name==='stripe'?'TD_STRIPE_WEBHOOK':'TD_PAYPAL_WEBHOOK_ID')];
    $source=getenv('TD_WP_LOAD');
    if($source){
        if(!is_file($source)||basename($source)!=='wp-load.php')throw new RuntimeException('wp_path');
        if(!defined('SHORTINIT'))define('SHORTINIT',true);
        global $wpdb,$table_prefix;
        require_once $source;
        $wp=unserialize($wpdb->get_var("SELECT option_value FROM {$wpdb->options} WHERE option_name='wp_travel_engine_settings'"),['allowed_classes'=>false]);
    }else{
        $wp=['stripe_secret'=>getenv('TD_STRIPE_SECRET'),'paypalexpress_client_id'=>getenv('TD_PAYPAL_CLIENT_ID'),'paypalexpress_secret'=>getenv('TD_PAYPAL_SECRET')];
    }
    foreach($keys as $field=>$wpKey){
        $value=trim((string)($wp[$wpKey]??''));
        if(!$value||!hash_equals($pins[$wpKey]??'',hash('sha256',$value)))throw new RuntimeException('binding');
        $credentials[$field]=$value;
    }
    if(!$credentials['webhook'])throw new RuntimeException('webhook');
    return $credentials;
}
function pay_http(string $url,array $headers,?string $body=null): array {
    $curl=curl_init($url);
    curl_setopt_array($curl,[CURLOPT_HTTPHEADER=>$headers,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>18,
        CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_RETURNTRANSFER=>true]);
    if($body!==null)curl_setopt($curl,CURLOPT_POSTFIELDS,$body);
    $raw=curl_exec($curl);$status=curl_getinfo($curl,CURLINFO_RESPONSE_CODE);curl_close($curl);
    if($raw===false||$status<200||$status>=300)throw new RuntimeException('provider_'.$status);
    return json_decode($raw,true,64,JSON_THROW_ON_ERROR);
}
function pay_stripe(array $key,string $path,?array $input=null,?string $unique=null): array {
    $h=['Authorization: Bearer '.$key['secret'],'Content-Type: application/x-www-form-urlencoded'];
    if($unique)$h[]='Idempotency-Key: '.$unique;
    return pay_http('https://api.stripe.com/v1/'.$path,$h,$input===null?null:http_build_query($input));
}
function pay_pp_base(string $mode): string {
    return $mode==='live'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com';
}
function pay_pp_token(array $key,string $mode): string {
    $token=pay_http(pay_pp_base($mode).'/v1/oauth2/token',['Authorization: Basic '.base64_encode($key['client'].':'.$key['secret']),
        'Content-Type: application/x-www-form-urlencoded'],'grant_type=client_credentials');
    if(empty($token['access_token']))throw new RuntimeException('oauth');
    return $token['access_token'];
}
function pay_pp(string $token,string $mode,string $path,?string $json=null,?string $unique=null): array {
    $h=['Authorization: Bearer '.$token,'Content-Type: application/json','Prefer: return=representation'];
    if($unique)$h[]='PayPal-Request-Id: '.$unique;
    return pay_http(pay_pp_base($mode).$path,$h,$json);
}
function pay_open(array $p): array {
    $ref=$p['reference'];$mode=$p['mode'];$name=$p['gateway'];
    if($mode==='demo'&&pay_local())return ['demo_'.$ref,''];
    $key=pay_credentials($name,$mode);
    $origin=pay_local()?'http://'.getenv('TD_HOST'):'https://excursionsticketsdirect.com';
    $path=['es'=>'/es/reservar/','de'=>'/de/buchen/','en'=>'/book/'][$p['lang']];
    $back=$origin.$path.'?order='.$ref;
    $nameText='Tickets Direct · '.$ref;
    if($name==='stripe'){
        $s=pay_stripe($key,'checkout/sessions',[
            'mode'=>'payment','payment_method_types'=>['card'],'locale'=>$p['lang'],'client_reference_id'=>$ref,
            'metadata'=>['td_reference'=>$ref],'payment_intent_data'=>['metadata'=>['td_reference'=>$ref]],
            'success_url'=>$back.'&result=return','cancel_url'=>$back.'&result=cancel',
            'expires_at'=>(int)$p['expires']-60,
            'line_items'=>[['quantity'=>1,'price_data'=>['currency'=>'eur','unit_amount'=>(int)$p['amount'],'product_data'=>['name'=>$nameText]]]]
        ],'td-new-'.$ref);
        if(!str_starts_with($s['url']??'','https://checkout.stripe.com/')||empty($s['id']))throw new RuntimeException('checkout_url');
        return [$s['id'],$s['url']];
    }
    $token=pay_pp_token($key,$mode);
    $s=pay_pp($token,$mode,'/v2/checkout/orders',json_encode([
        'intent'=>'CAPTURE','purchase_units'=>[['reference_id'=>$ref,'custom_id'=>$ref,'invoice_id'=>$ref,
        'description'=>$nameText,'amount'=>['currency_code'=>'EUR','value'=>number_format($p['amount']/100,2,'.','')]]],
        'payment_source'=>['paypal'=>['experience_context'=>['shipping_preference'=>'NO_SHIPPING','user_action'=>'PAY_NOW',
        'return_url'=>$back.'&result=return','cancel_url'=>$back.'&result=cancel']]]
    ],JSON_THROW_ON_ERROR),'new-'.$ref);
    foreach($s['links']??[] as $l)if(in_array($l['rel'],['payer-action','approve'],true)&&
      preg_match('~^https://(?:www\.)?(?:sandbox\.)?paypal\.com/~',$l['href'])&&!empty($s['id']))return [$s['id'],$l['href']];
    throw new RuntimeException('approval_url');
}
function pay_verified(array $p,array $s): ?string {
    if(!isset($s['id'])||!hash_equals((string)$p['remote_id'],$s['id']))throw new RuntimeException('wrong_order');
    $ref=$p['reference'];
    if($p['gateway']==='stripe'){
        if(($s['status']??'')!=='complete'||($s['payment_status']??'')!=='paid')return null;
        if(($s['livemode']??null)!==($p['mode']==='live')||($s['mode']??'')!=='payment'||($s['currency']??'')!=='eur'
         ||($s['amount_total']??-1)!==(int)$p['amount']||($s['client_reference_id']??'')!==$ref||empty($s['payment_intent']))throw new RuntimeException('amount_or_reference');
        return $s['payment_intent'];
    }
    if(($s['status']??'')!=='COMPLETED')return null;
    $u=$s['purchase_units'][0]??[];$captures=$u['payments']['captures']??[];$c=$captures[0]??[];
    if(($c['status']??'')!=='COMPLETED')return null;
    if(count($s['purchase_units'])!==1||count($captures)!==1||($u['reference_id']??'')!==$ref||($u['custom_id']??'')!==$ref||
       ($c['amount']['currency_code']??'')!=='EUR'||($c['amount']['value']??'')!==number_format($p['amount']/100,2,'.','')||empty($c['id']))throw new RuntimeException('amount_or_reference');
    return $c['id'];
}
function pay_event(string $provider,string $mode,string $raw,array $headers): ?string {
    $key=pay_credentials($provider,$mode);
    if(empty($key['webhook']))throw new InvalidArgumentException('signature');
    $e=json_decode($raw,true,64,JSON_THROW_ON_ERROR);
    if($provider==='stripe'){
        $parts=[];
        foreach(explode(',',$headers['HTTP_STRIPE_SIGNATURE']??'') as $pair){
            [$k,$v]=array_pad(explode('=',trim($pair),2),2,'');$parts[$k][]=$v;
        }
        $stamp=$parts['t'][0]??'';
        if(!ctype_digit($stamp)||abs(time()-(int)$stamp)>300)throw new InvalidArgumentException('signature');
        $known=hash_hmac('sha256',$stamp.'.'.$raw,$key['webhook']);
        if(!array_filter($parts['v1']??[],fn($v)=>hash_equals($known,$v)))throw new InvalidArgumentException('signature');
        return in_array($e['type']??'',['checkout.session.completed','checkout.session.expired','checkout.session.async_payment_succeeded'],true)?$e['data']['object']['id']:null;
    }
    $meta=['webhook_id'=>$key['webhook']];
    foreach(['auth_algo','cert_url','transmission_id','transmission_sig','transmission_time'] as $k){
        $meta[$k]=$headers['HTTP_PAYPAL_'.strtoupper($k)]??'';
        if(!$meta[$k])throw new InvalidArgumentException('signature');
    }
    $payload=substr(json_encode($meta,JSON_THROW_ON_ERROR),0,-1).',"webhook_event":'.$raw.'}';
    $check=pay_pp(pay_pp_token($key,$mode),$mode,'/v1/notifications/verify-webhook-signature',$payload);
    if(($check['verification_status']??'')!=='SUCCESS')throw new InvalidArgumentException('signature');
    return match($e['event_type']??''){
       'CHECKOUT.ORDER.APPROVED'=>$e['resource']['id']??null,
       'PAYMENT.CAPTURE.COMPLETED'=>$e['resource']['supplementary_data']['related_ids']['order_id']??null,
       default=>null
    };
}
