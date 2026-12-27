<?php
declare(strict_types=1);
header('Cache-Control: no-store, private');
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__.'/lib.php';
require_once __DIR__.'/payments.php';
function pay_json($body){echo json_encode($body,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);exit;}
// The public staging domain uses disposable sessions only. Never open a database or gateway here.
const TD_PREVIEW_HOST='realistic-navy-boar.192-250-229-19.cpanel.site';
function pay_public_preview(): bool {
    return ($_SERVER['HTTP_HOST']??'')===TD_PREVIEW_HOST && ($_SERVER['HTTPS']??'')==='on';
}
function pay_preview_action(array $input,array $cfg,string $client): array {
    if(!pay_public_preview())throw new RuntimeException('preview_disabled');
    session_name('TDPreview');
    session_set_cookie_params(['path'=>'/api/','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
    if(!session_start(['use_strict_mode'=>1,'use_only_cookies'=>1]))throw new RuntimeException('session');
    $action=$input['action'];
    $p=$_SESSION['preview'][$client]??null;
    if($action==='start'){
        $input['customer']=['name'=>'Demo','email'=>'demo@example.invalid','phone'=>'000000000'];
        [$gateway,$mode,$lang,$total,$amount,$payload]=pay_prepare($input,$cfg);
        td_check($mode==='demo');
        $encoded=json_encode(['items'=>$payload['items']],JSON_THROW_ON_ERROR);
        if($p&&($gateway!==$p['gateway']||$amount!==$p['amount']||$encoded!==$p['payload']))throw new InvalidArgumentException('attempt_used');
        if(!$p){
            $p=compact('gateway','mode','total','amount')+['reference'=>'DEMO-'.strtoupper(bin2hex(random_bytes(6))),
                'state'=>'open','expires'=>time()+2100,'payload'=>$encoded,'checkout_url'=>''];
        }
    }
    if(!$p)td_fail(404,'not_found');
    if($p['state']==='open'){
        if($p['expires']<=time())$p['state']='expired';
        elseif($action==='simulate')$p['state']='paid';
        elseif($action==='cancel'&&($input['returnOrder']??$p['reference'])===$p['reference'])$p['state']='cancelled';
    }
    $_SESSION['preview'][$client]=$p;
    $_SESSION['preview']=array_slice($_SESSION['preview'],-5,null,true);
    session_write_close();
    return pay_public($p);
}
try{
    $preview=pay_public_preview();
    $cfg=$preview?['charge'=>'deposit','stripe'=>['mode'=>'demo'],'paypal'=>['mode'=>'demo']]:pay_settings();
    if($preview){
        $optionsFile=dirname(__DIR__,2).'/.td-panel/local/datos/simulacion.json';
        $stored=is_file($optionsFile)?json_decode(file_get_contents($optionsFile),true,8,JSON_THROW_ON_ERROR):[];
        if(in_array($stored['charge']??null,['deposit','choice','full'],true))$cfg['charge']=$stored['charge'];
        foreach(['stripe','paypal'] as $key)if(($stored[$key]??'')==='off')$cfg[$key]['mode']='off';
    }
    $webhook=$_GET['webhook']??null;
    $method=$_SERVER['REQUEST_METHOD']??'';
    if($method==='GET'&&!$webhook){
        if(isset($_GET['trip'])){
            $id=$_GET['trip'];
            if(!is_string($id)||!preg_match('/^[0-9]{1,14}$/D',$id))td_fail(400,'trip');
            $file=__DIR__.'/../data/availability/'.$id.'.json';
            if(!is_file($file))td_fail(404,'trip');
            $trip=json_decode(file_get_contents($file),true,64,JSON_THROW_ON_ERROR);
            $db=null;
            if(!$preview&&(!pay_local()||is_file(pay_dir().'/reservas.sqlite'))){
                $db=td_db();pay_schema($db);
            }
            $trip['charge']=$cfg['charge'];
            pay_json(pay_schedule($trip,$db,!$preview&&!pay_local()));
        }
        $options=['charge'=>$cfg['charge'],'methods'=>[]];
        if($preview)$options['preview']=true;
        foreach(['stripe','paypal'] as $name){
            $mode=$cfg[$name]['mode'];
            if($mode==='off')continue;
            if($mode!=='demo'){
                try{pay_credentials($name,$mode);}catch(Throwable){continue;}
            }
            $options['methods'][$name]=$mode;
        }
        pay_json($options);
    }
    if($method!=='POST')td_fail(405,'method_not_allowed');
    $raw=file_get_contents('php://input',false,null,0,500001);
    if(strlen($raw)>500000)td_fail(413,'too_large');
    if($webhook!==null){
        if(!in_array($webhook,['stripe','paypal'],true))td_fail(404,'webhook');
        if(!in_array($cfg[$webhook]['mode'],['test','live'],true))td_fail(403,'disabled');
        $mode=pay_local()?'test':'live';
        $id=pay_event($webhook,$mode,$raw,$_SERVER);
        if($id){
            $db=td_db();pay_schema($db);
            $p=pay_query($db,'SELECT * FROM td_payments WHERE gateway=? AND remote_id=? AND mode=?',[$webhook,$id,$mode])->fetch(PDO::FETCH_ASSOC);
            if($p)pay_check($db,$p);
        }
        pay_json(['received'=>true]);
    }
    if(!$preview&&!pay_local()){
        $token=td_config()['token']??'';
        if($token!==''&&!hash_equals($token,$_SERVER['HTTP_X_TD_TOKEN']??''))td_fail(403,'forbidden');
    }
    $origin=pay_local()?'http://'.getenv('TD_HOST'):'https://excursionsticketsdirect.com';
    if($preview)$origin='https://'.TD_PREVIEW_HOST;
    if(($_SERVER['HTTP_ORIGIN']??'')!==$origin||!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))td_fail(403,'origin');
    if(strlen($raw)>100000)td_fail(413,'too_large');
    $input=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
    $action=$input['action']??'';
    if(!in_array($action,['start','status','cancel','simulate'],true))td_fail(400,'payment_required');
    if(!preg_match('/^[a-f0-9]{64}$/D',$input['attempt']??''))td_fail(400,'attempt');
    $client=hash('sha256',$input['attempt']);
    if($preview)pay_json(pay_preview_action($input,$cfg,$client));
    $db=td_db();pay_schema($db);
    if($action==='start')pay_json(pay_public(pay_start($db,$input,$cfg,$client)));
    $p=pay_query($db,'SELECT * FROM td_payments WHERE client_hash=?',[$client])->fetch(PDO::FETCH_ASSOC);
    if(!$p)td_fail(404,'not_found');
    if($action==='cancel'&&isset($input['returnOrder'])&&$input['returnOrder']!==$p['reference'])$action='status';
    if($action==='simulate'){
        if(!pay_local()||$p['mode']!=='demo'||$cfg[$p['gateway']]['mode']!=='demo')td_fail(403,'demo_disabled');
        pay_clean($db);$p=pay_get($db,$p['reference']);
        if($p['state']==='open')$p=pay_finish($db,$p['reference'],'demo-'.bin2hex(random_bytes(10)));
    }else{
        if($p['state']==='creating'&&$action==='cancel'){
            pay_query($db,"UPDATE td_payments SET state='cancelled' WHERE reference=? AND state='creating'",[$p['reference']]);
        }
        $p=pay_check($db,$p,$action==='cancel');
        pay_clean($db);
        $p=pay_get($db,$p['reference']);
    }
    pay_json(pay_public($p));
}catch(InvalidArgumentException $e){
    $reason=$e->getMessage();
    if($reason==='signature')td_fail(400,'invalid_signature');
    td_fail(422,in_array($reason,['sold_out','allocation_required','attempt_used'],true)?$reason:'check_price_or_date');
}catch(JsonException|TypeError $e){td_fail(400,'bad_request');}
catch(Throwable $e){error_log('Tickets Direct · payment error '.get_class($e).' at '.basename($e->getFile()).':'.$e->getLine());td_fail(503,'payment_unavailable');}
