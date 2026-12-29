<?php
declare(strict_types=1);
use function TicketsDirect\FareHarbor\{run,catalogue};
if(PHP_SAPI!=='cli')exit;
require_once dirname(__DIR__).'/src/lib/fareharbor/simulator.php';

function verify(bool $ok,string $why): void {
    if(!$ok)throw new RuntimeException($why);
}
function reject(callable $fn): void {
    try{$fn();}catch(DomainException $e){return;}
    throw new RuntimeException('Unexpected acceptance');
}
$dir=sys_get_temp_dir().'/td-fh-'.bin2hex(random_bytes(8));
if(!mkdir($dir,0700))throw new RuntimeException('Temporary directory');
try{
    $now=strtotime('2027-03-26 10:00 UTC');
    $call=static function(string $op,array $params=[])use($dir,&$now){
        return run($dir,['op'=>$op]+$params,$now);
    };
    $s=$call('view');
    $id='4627:4628';
    verify(count($s['links'])===3&&$s['mode']==='simulation'&&$s['orders']===[],'Initial data');
    $slot=array_key_first($s['cache'][$id]);
    $get=static fn($s)=>$s['cache'][$id][$slot]['available'];
    verify($get($s)===2,'Final two seats');
    $now+=299;
    verify($call('view')['sync']===$now-299,'Cache');
    ++$now;
    verify($call('view')['sync']===$now,'Five minutes');
    $call('auto',['value'=>false]);$now+=300;
    verify($call('view')['sync']===$now-300&&$call('sync')['sync']===$now,'Manual');
    $call('auto',['value'=>true]);
    $booking=['op'=>'book','id'=>$id,'slot'=>$slot,'adults'=>1,'children'=>1,'gateway'=>'Stripe',
        'scenario'=>'normal','total'=>12400,'supplier'=>'demo-tierra','item'=>102];
    $buy=static fn(array $overrides=[])=>$call('book',$overrides+['nonce'=>bin2hex(random_bytes(12))]+$booking);
    $call('offline',['value'=>true]);
    reject(fn()=>$buy());
    verify($call('view')['orders']===[],'Unavailable');
    $call('offline',['value'=>false]);
    reject(fn()=>$buy(['item'=>103]));
    reject(fn()=>$call('view',['api_key'=>'fake']));
    reject(fn()=>$call('live'));
    $provider=['code'=>'example','name'=>'Operador'];
    $call('provider',$provider);
    reject(fn()=>$call('provider',$provider));
    $edit=array_diff_key($s['links'][$id],array_flip(['title','active','id']));
    $other=array_key_first(array_diff_key(catalogue(),$s['links']));
    [$trip,$pkg]=array_map('intval',explode(':',$other));
    $extra=compact('trip','pkg')+['rev'=>0]+$edit;
    reject(fn()=>$call('save',$extra));
    $new=$call('save',['supplier'=>'example','markup'=>10]+$extra);
    verify(count($new['links'])===4&&array_values($new['cache'][$other])[0]['adult']===7920,'Mapping and markup');
    reject(fn()=>$call('save',['hours'=>['24:00']]+$edit));
    $call('save',['adult'=>7300]+$edit);
    reject(fn()=>$call('save',$edit));
    verify(!$buy()['result']['ok'],'Price changed');
    $call('save',['rev'=>2]+$edit);
    $call('toggle',['id'=>$id,'rev'=>3,'value'=>false]);
    reject(fn()=>$buy());
    $call('toggle',['id'=>$id,'rev'=>4,'value'=>true]);
    $race=$buy(['scenario'=>'race']);
    verify($get($race)===0&&$race['orders'][0]['payment']==='Autorización anulada'&&!$race['result']['ok'],'Other channel');
    $call('release',compact('id','slot'));
    $failed=$buy(['scenario'=>'decline']);
    verify($get($failed)===2&&$failed['orders'][0]['state']==='reversed','Reversal');
    $nonce=bin2hex(random_bytes(12));
    $ok=$buy(['nonce'=>$nonce]);
    $ref=$ok['result']['ref'];
    verify($ok['result']['ok']&&$get($ok)===0,'Successful reservation');
    verify($buy(['nonce'=>$nonce])['result']['repeated']&&count($call('view')['orders'])===count($ok['orders']),'Replay');
    reject(fn()=>$buy(['nonce'=>$nonce]+['gateway'=>'PayPal']));
    reject(fn()=>$call('save',['rev'=>5,'capacity'=>1]+$edit));
    verify(!$buy()['result']['ok'],'Overselling');
    $refund=$call('cancel',['ref'=>$ref]);
    verify($get($refund)===2&&!$buy(['nonce'=>$nonce])['result']['ok'],'Cancellation');
    reject(fn()=>$call('cancel',['ref'=>$ref]));
    // Two separate processes attempt to take the final seats from the same quote.
    $workers=[];
    foreach(['Stripe','PayPal'] as $gateway){
        $query=compact('gateway')+['nonce'=>bin2hex(random_bytes(12))]+$booking;
        $code='require $argv[1];$r=TicketsDirect\FareHarbor\run($argv[2],json_decode(base64_decode($argv[3]),true),(int)$argv[4]);exit($r["result"]["ok"]?0:10);';
        $workers[]=proc_open([PHP_BINARY,'-r',$code,dirname(__DIR__).'/src/lib/fareharbor/simulator.php',
            $dir,base64_encode(json_encode($query)),(string)$now],[],$pipes);
    }
    $codes=array_map('proc_close',$workers);sort($codes);
    $end=$call('view');
    verify($codes===[0,10]&&$get($end)===0&&count(array_filter($end['orders'],fn($o)=>$o['state']==='confirmed'))===1,'Concurrent purchases');
    verify(array_values(array_diff(scandir($dir),['.','..']))===['fareharbor-demo.sqlite'],'Isolation');
    echo "FareHarbor OK · mappings, sync, validation, decline, external race, replay, refund, concurrent checkouts and isolation\n";
}finally{
    if(is_file($dir.'/fareharbor-demo.sqlite'))unlink($dir.'/fareharbor-demo.sqlite');
    rmdir($dir);
}
