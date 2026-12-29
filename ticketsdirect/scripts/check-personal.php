<?php
declare(strict_types=1);
// Run with php -d disable_functions=mail scripts/check-personal.php
if(PHP_SAPI!=='cli'||function_exists('mail'))exit(1);
const TD_ADMIN_LIVE=false;
define('TD_ADMIN_ONLINE',!in_array('local',$argv,true));
$_SERVER['HTTPS']='on';
$_SERVER['HTTP_HOST']='realistic-navy-boar.192-250-229-19.cpanel.site';
$origin=TD_ADMIN_ONLINE?'https://'.$_SERVER['HTTP_HOST']:'http://127.0.0.1:4378';
ini_set('sendmail_from','sender@example.invalid');
require __DIR__.'/../admin/ledger.php';
require __DIR__.'/../dist/api/payments.php';
function panel_node():string{return getenv('TD_NODE')?:'node';}
function expect_trial(bool $ok):void{
    if(!$ok)throw new RuntimeException('Failed at line '.debug_backtrace()[0]['line']);
}
function trial_reject(callable $fn):void{
    try{$fn();}catch(DomainException $ex){return;}
    throw new RuntimeException('Missing rejection at line '.debug_backtrace()[0]['line']);
}
class TrialTransport {
    public $Timeout,$Timelimit;
    function connect($host,$port,$timeout,$options){
        expect_trial($host==='ssl://mail.excursionsticketsdirect.com'&&$port===465&&$options['ssl']['verify_peer']&&$options['ssl']['verify_peer_name']);
        return true;
    }
    function hello($host){return true;}
    function authenticate($from,$pass){return $from===TRIAL_SENDER&&$pass==='fictional';}
    function mail($sender){return $sender===TRIAL_SENDER;}
    function recipient($to){return $to==='trial@example.invalid';}
    function data($body){
        global $calls;
        expect_trial(str_contains($body,'application/pdf')&&str_contains($body,'multipart/mixed')&&str_contains($body,'Message-ID:')&&str_contains($body,'JVBERi0'));
        return ++$calls===1;
    }
    function getLastReply(){return '550 fixture';}
    function close(){}
}
class_alias(TrialTransport::class,'PHPMailer\\PHPMailer\\SMTP');
$dir=sys_get_temp_dir().'/td-smtp-'.bin2hex(random_bytes(10));
mkdir($dir,0700);
register_shutdown_function(function()use($dir){
    if(is_file($dir.'/ticket-test-smtp.key'))unlink($dir.'/ticket-test-smtp.key');
    rmdir($dir);
});
$calls=0;
$disabled=in_array('disabled',$argv,true);
$db=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec('CREATE TABLE bookings(reference TEXT PRIMARY KEY,status TEXT)');
pay_schema($db);
ticket_schema($db);
$ref='OF-'.bin2hex(random_bytes(12));
$setup=['ref'=>$ref,'email'=>'trial@example.invalid','whatsapp'=>'+447700900111'];
$fixture=['action'=>'officeSave','ref'=>$ref,'revision'=>0,'data'=>['customer'=>'QA','reference'=>'PRUEBA-ENVIO',
    'tour'=>'Salida manual','issued'=>'2026-12-28','day'=>'2027-02-01','lang'=>'es',
    'rates'=>[['label'=>'Adulto','qty'=>1,'price'=>'15']]]];
$t=office_action($db,$fixture,'QA');
if(TD_ADMIN_ONLINE){
    expect_trial(delivery_setup($db,$setup,'QA')['ok']);
    if(!$disabled){
        expect_trial(trial_smtp_setup($db,$dir,'QA',[])['state']==='connected');
        expect_trial(trial_smtp_setup($db,$dir,'QA',['secret'=>'bad'])['state']==='smtp_login');
        expect_trial(trial_smtp_setup($db,$dir,'QA',['secret'=>'fictional'])['state']==='verified');
        expect_trial(trial_smtp_setup($db,$dir,'QA',[])['configured']);
        trial_reject(fn()=>trial_smtp_setup($db,$dir,'Other',[]));
    }
    trial_reject(fn()=>delivery_setup($db,['email'=>'other@example.invalid']+$setup,'QA'));
}else trial_reject(fn()=>delivery_setup($db,$setup,'QA'));
$act=fn($changes=[],$actor='QA')=>delivery_action($db,$changes+['action'=>'deliverTicket','ref'=>$ref,'line'=>0,'revision'=>1,
    'channel'=>'email','attempt'=>1,'confirmed'=>true,'personalTest'=>true,'confirmTest'=>true,
    'recipient'=>TD_ADMIN_ONLINE?$setup['email']:'qa@example.invalid'],$actor,$origin,$dir);
$draft=$act(['action'=>'deliveryDraft']);
expect_trial($draft['realTest']===TD_ADMIN_ONLINE&&$draft['demo']!==TD_ADMIN_ONLINE);
expect_trial($act(['personalTest'=>false,'action'=>'deliveryDraft'])['demo']);
trial_reject(fn()=>$act(['recipient'=>'other@example.invalid']));
trial_reject(fn()=>$act(['confirmed'=>false]));
if(TD_ADMIN_ONLINE){
    trial_reject(fn()=>$act(['confirmTest'=>false]));
    trial_reject(fn()=>$act([],'Otro'));
    $_SERVER['HTTPS']='off';
    trial_reject(fn()=>$act());
    $_SERVER['HTTPS']='on';
}
expect_trial($calls===0);
$first=$act();
trial_reject(fn()=>$act());
$phone=TD_ADMIN_ONLINE?$setup['whatsapp']:'+447700900123';
trial_reject(fn()=>$act(['channel'=>'whatsapp','recipient'=>'+447700900555']));
$wa=$act(['channel'=>'whatsapp','recipient'=>$phone]);
expect_trial($wa['state']===(TD_ADMIN_ONLINE?'pdf_ready':'demo')&&$wa['recipient']===$phone);
expect_trial(!isset($wa['url'])&&!isset($wa['message'])&&str_starts_with(base64_decode($wa['pdf'],true),'%PDF-'));
expect_trial($wa['filename']===$t['document']['number'].'-v1.pdf');
expect_trial((int)$db->query("SELECT COUNT(*) FROM td_deliveries WHERE channel='test_wa' AND (link_hash IS NOT NULL OR expires IS NOT NULL OR attachment IS NOT NULL)")->fetchColumn()===0);
trial_reject(fn()=>$act(['channel'=>'whatsapp','recipient'=>$phone]));
// Simulate an existing, unexpired link from before the PDF attachment rollout.
function legacy_whatsapp(PDO $db,string $number,string $channel,string $state,string $pdf):string {
    $secret=bin2hex(random_bytes(32));
    ticket_query($db,'INSERT INTO td_deliveries(number, revision, channel, attempt, actor, destination, state, created, expires, link_hash, attachment)
        VALUES(?,1,?,0,?,?,?,?,?,?,?)',[$number,$channel,'Legacy','fixture',$state,time(),time()+3600,hash('sha256',$secret),$pdf]);
    return $secret;
}
$key=legacy_whatsapp($db,$t['document']['number'],'test_wa',TD_ADMIN_ONLINE?'prepared':'demo',$wa['pdf']);
foreach([$key,$key.'PRUEBA',$key."PRUEBA\n",$key."\r\n",$key."\u{200B}",$key."\u{00A0}"] as $raw){
    expect_trial(delivery_download_key($raw)===$key);
    expect_trial(delivery_file($db,delivery_download_key($raw))['number']===$t['document']['number']);
}
foreach([null,[$key],'',substr($key,1),$key.'0',$key.'PRUEBAX',$key.'extra',$key."\0"] as $raw)
    expect_trial(delivery_download_key($raw)===null);
expect_trial(!delivery_file($db,delivery_download_key(($key[0]==='0'?'1':'0').substr($key,1).'PRUEBA')));
expect_trial(delivery_file($db,$key)['number']===$t['document']['number']);
if(TD_ADMIN_ONLINE){
    expect_trial($first['state']===($disabled?'smtp_off':'smtp_ok'));
    expect_trial($act(['attempt'=>2])['state']===($disabled?'smtp_off':'smtp_rejected')&&$calls===($disabled?0:2));
    expect_trial($wa['chat']==='https://wa.me/447700900111');
    parse_str(parse_url($first['gmail'],PHP_URL_QUERY),$query);
    $link=explode('download=',$query['body'])[1];
    expect_trial($query['to']===$setup['email']&&delivery_file($db,$link)['attachment']===$first['pdf']);
    $db->exec("UPDATE td_deliveries SET expires=0 WHERE channel='test_email'");
    expect_trial(!delivery_file($db,$link));
}else expect_trial(!$wa['chat']&&isset($first['eml'])&&!isset($first['gmail'])&&$calls===0);
office_action($db,['action'=>'officeCancel','ref'=>$ref,'revision'=>1,'reason'=>'QA'],'QA');
expect_trial(!delivery_file($db,delivery_download_key($key.'PRUEBA')));
expect_trial(!delivery_file($db,$key));
trial_reject(fn()=>$act(['attempt'=>3]));
echo 'PASS private trial '.(TD_ADMIN_ONLINE?($disabled?'no mail':'mock'):'local').PHP_EOL;
