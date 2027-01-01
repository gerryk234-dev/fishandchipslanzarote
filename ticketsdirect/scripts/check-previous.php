<?php
declare(strict_types=1);
namespace TD\Archive;
if(PHP_SAPI!=='cli')exit;
require_once __DIR__.'/import-previous.php';
require_once __DIR__.'/../src/lib/legacy-office.php';
function rejected(callable $fn): void {
    try{$fn();}catch(\DomainException $e){return;}
    throw new \RuntimeException('Expected rejection');
}
$dir=sys_get_temp_dir().DIRECTORY_SEPARATOR.'td-archive-'.bin2hex(random_bytes(12));
check(mkdir($dir,0700));
try{
    $db=connect(':memory:',false,true);
    $first=(new \DateTimeImmutable(today()))->modify('next Monday');
    $day=fn(int $n)=>$first->modify("+$n days")->format('Y-m-d');
    $pdf=samplePdf();
    $r=['id'=>1,'revision'=>1,'booking_id'=>111,'trip_title'=>'Sample pack','ticket_number'=>'X-111',
        'external_reference'=>'OFF-111','status'=>'sent','cancelled'=>false,'sha256'=>hash('sha256',$pdf),
        'second'=>['pack'=>5793,'first'=>$day(0),'dates'=>[$day(2)]]];
    $pack=['id'=>2,'kind'=>'pack','booking_id'=>222,'status'=>'verified']+$r;
    $write=fn($rows)=>file_put_contents($dir.'/history.json',json_encode($rows,JSON_THROW_ON_ERROR));
    $write([$pack,$r]);
    try{loadBundle($db,$dir);throw new \LogicException('Missing PDF accepted');}
    catch(\RuntimeException $e){check((bool)$e->getPrevious());}
    check((int)$db->query('SELECT count(*) FROM archive')->fetchColumn()===0);
    file_put_contents($dir.'/1-r1.pdf',$pdf);
    check(loadBundle($db,$dir)===2);
    check(loadBundle($db,$dir)===2);
    check($db->query('SELECT pdf FROM archive WHERE id=1')->fetchColumn()===$pdf);
    check($db->query('SELECT pdf FROM archive WHERE id=-2')->fetchColumn()===null);
    rejected(fn()=>store($db,$r,$pdf.'changed'));
    rejected(fn()=>store($db,['status'=>'unknown']+$r,$pdf));
    rejected(fn()=>offer(5793,$day(0),[$day(1)]));
    rejected(fn()=>offer(5793,$day(1),[$day(3)]));
    rejected(fn()=>offer(5789,$day(1),[$day(1)]));
    rejected(fn()=>offer(5789,$day(0),['2030-02-31']));
    rejected(fn()=>offer(9999,$day(0),[$day(1)]));
    check(offer(5793,$day(3),[$day(5)])===[$day(5)]);
    foreach(array_keys(PACKS) as $p)check(offer($p,$day(0),[$day(2),$day(2)])===[$day(2)]);
    $stale=issue($db,1,1);
    $key=issue($db,1,1);
    rejected(fn()=>choose($db,$stale,null));
    rejected(fn()=>choose($db,$key,$day(3)));
    $view=choose($db,$key,null);
    check($view['dates']===[$day(2)]&&array_keys($view)===['tour','first','dates','selected']);
    check(choose($db,$key,$day(2))['selected']===$day(2));
    check(choose($db,$key,$day(2))['selected']===$day(2));
    rejected(fn()=>choose($db,$key,$day(4)));
    rejected(fn()=>issue($db,1,1));
    $timed=issue($db,-2,1);
    $db->exec('UPDATE archive SET expires=0 WHERE id=-2');
    rejected(fn()=>choose($db,$timed,$day(2)));
    store($db,['cancelled'=>true]+$r,null);
    rejected(fn()=>choose($db,$key,null));
    rejected(fn()=>issue($db,1,1));
    check($db->query('SELECT pdf FROM archive WHERE id=1')->fetchColumn()===null);
    rejected(fn()=>store($db,$r,$pdf));
    check(connect($dir,true)===null);
    echo "OK · private PDF, atomic import, 7 packs, invalid dates, old links, expiry, retry, cancellation and isolation\n";
}finally{
    unset($db);
    foreach(['1-r1.pdf','history.json','previous-demo.sqlite'] as $name)if(is_file($dir.'/'.$name))unlink($dir.'/'.$name);
    rmdir($dir);
}
