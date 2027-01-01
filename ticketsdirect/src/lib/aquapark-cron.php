<?php
declare(strict_types=1);
// cPanel CLI only. No HTTP entry point, credentials or user-provided destinations.
$base = '/home/fishandchipslanz/.td-panel';
$root = '/home/fishandchipslanz/realistic-navy-boar.192-250-229-19.cpanel.site';
if (PHP_SAPI !== 'cli' || realpath(dirname(__DIR__,2)) !== $base || realpath($root) !== $root) exit(1);
chdir($base);
define('TD_ADMIN_ONLINE', true);
require $base.'/admin/host.php';
$dir = $base.'/local/datos';
$lock = fopen($dir.'/aquapark-2027.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX|LOCK_NB)) exit;
$now = new DateTimeImmutable('now', new DateTimeZone('Europe/Madrid'));
$file = $dir.'/aquapark-2027-status.json';
$last = is_file($file) ? json_decode(file_get_contents($file), true) : [];
// First run immediately. After that, catch up at the first tick from 09:15 Madrid.
// Allow a single retry after a transient failure. A successful publication is final.
if ($now->format('Y') > '2027' || in_array($last['status']??'', ['published','verified'],true)) exit;
$same = ($last['date']??'') === $now->format('Y-m-d');
if ($last && $now->format('H:i') < '09:15') exit;
if ($same && (($last['status']??'')!=='error' || ($last['attempt']??0)>=2 || time()-($last['time']??0)<1800)) exit;
$record = ['date'=>$now->format('Y-m-d'),'checked'=>$now->format(DATE_ATOM),'time'=>time(),
    'attempt'=>$same?2:1, 'status'=>'error','step'=>'start','http'=>[]];
try {
    $request = ['action'=>'aquaparkSeason'];
    foreach (['es'=>'/','en'=>'/en/'] as $lang=>$path) {
        $record['step']='fetch-'.$lang;
        $curl=curl_init('https://aquaparklanzarote.es'.$path);
        curl_setopt_array($curl,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>8,
            CURLOPT_TIMEOUT=>25,CURLOPT_MAXFILESIZE=>2000000,CURLOPT_ENCODING=>'',
            CURLOPT_USERAGENT=>'TicketsDirect/1.0 (Aquapark opening calendar)',CURLOPT_SSL_VERIFYPEER=>true,
            CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_FOLLOWLOCATION=>false]);
        $html=curl_exec($curl);
        $record['http'][$lang]=curl_getinfo($curl,CURLINFO_HTTP_CODE);
        if (!is_string($html) || strlen($html)>2000000 || $record['http'][$lang]!==200) throw new RuntimeException();
        $request[$lang]=$html;
    }
    $record['step']='lock';
    $guard=fopen($dir.'/operations.lock','c');
    if (!$guard || !flock($guard,LOCK_EX|LOCK_NB)) throw new RuntimeException();
    $record['step']='catalogue';
    $data=$base.'/src/data/management.json';
    $request['version']=is_file($data)?hash_file('sha256',$data):hash('sha256','{}');
    $env=['TD_AQUAPARK_CRON'=>'1','TD_ONLINE_ROOT'=>$root,'LANG'=>'en_US.UTF-8','PATH'=>'/usr/bin:/bin'];
    $process=proc_open([panel_node(),$base.'/admin/catalogue.mjs'],
        [0=>['pipe','r'],1=>['pipe','w'],2=>['file',$dir.'/aquapark-2027-errors.log','a']],$pipes,$base,$env);
    if (!is_resource($process)) throw new RuntimeException();
    $json=json_encode($request,JSON_THROW_ON_ERROR);
    $written=fwrite($pipes[0],$json);
    fclose($pipes[0]);
    $out=stream_get_contents($pipes[1]);
    fclose($pipes[1]);
    if (proc_close($process)!==0 || $written!==strlen($json)) throw new RuntimeException();
    $result=json_decode($out,true,8,JSON_THROW_ON_ERROR);
    if (!in_array($result['status']??'', ['waiting','published','verified'], true)) {
        $record['step']=in_array($result['error']??'',['review','paused'],true)?$result['error']:'validation';
        throw new RuntimeException();
    }
    $record['days']=(int)$result['days'];
    $record['status']=$result['status'];
    $record['step']='complete';
} catch (Throwable $e) {
    $record['status']='error';
}
$log=json_encode($record,JSON_THROW_ON_ERROR).PHP_EOL;
if (file_put_contents($file.'.tmp',$log,LOCK_EX)===strlen($log)) rename($file.'.tmp',$file);
file_put_contents($dir.'/aquapark-2027.log',$log,FILE_APPEND|LOCK_EX);
exit($record['status']==='error'?1:0);
