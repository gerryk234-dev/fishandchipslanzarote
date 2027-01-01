<?php
declare(strict_types=1);
$online=defined('TD_ADMIN_ONLINE')&&TD_ADMIN_ONLINE;
if (!$online&&(PHP_SAPI!=='cli-server'||!getenv('TD_LOCAL')||($_SERVER['HTTP_HOST']??'')!==getenv('TD_HOST'))) {http_response_code(403);exit;}
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'none'");
if($path==='/admin'){header('Location: /admin/');exit;}
if(!$online&&in_array($path,['/admin/pdfmake.min.js','/admin/vfs_fonts.js'],true)){
    header('Content-Type: text/javascript; charset=utf-8');
    readfile(dirname(__DIR__).'/node_modules/pdfmake/build/'.basename($path));exit;
}
if($path==='/admin/ticket-pdf.js'){
    header('Content-Type: text/javascript; charset=utf-8');readfile(__DIR__.'/ticket-pdf.js');exit;
}
foreach(['seo.js'=>'text/javascript','admin.js'=>'text/javascript','admin.css'=>'text/css','icons.js'=>'text/javascript','reports.js'=>'text/javascript','reports.css'=>'text/css','world.json'=>'application/json'] as $name=>$mime){
    if($path==='/admin/'.$name){header("Content-Type: $mime; charset=utf-8");readfile(__DIR__.'/'.$name);exit;}
}
if(!in_array($path,['/admin/','/admin/api'],true)){http_response_code(404);exit;}
$base=dirname(__DIR__);
$dir=$base.'/local/datos';
if($path==='/admin/'&&isset($_GET['download'])){
    require_once __DIR__.'/ledger.php';
    delivery_download($dir,$_GET['download']);
}
if($path==='/admin/'&&isset($_GET['ticket'])){
    require_once __DIR__.'/ledger.php';
    ticket_verify($dir,$_GET['ticket']);
}
$account=$dir.'/cuenta.json';
$live=$online&&defined('TD_ADMIN_LIVE')&&TD_ADMIN_LIVE;
$local=is_file($base.'/LEEME-LOCAL.md');
$origin=$online?'https://'.$_SERVER['HTTP_HOST']:'http://'.getenv('TD_HOST');
if($path==='/admin/' && isset($_GET['secondTrip'])){
    require_once $base.'/src/lib/legacy-archive.php';
    \TD\Archive\customer($dir,$live,$origin);
}
$identity=is_file($account)?json_decode(file_get_contents($account),true):null;
if(!is_array($identity)||($identity['role']??'')!=='superadmin'||empty($identity['username'])||empty($identity['hash'])){
    http_response_code(503);exit('El acceso de administración aún no está configurado.');
}
$identityKey=hash('sha256',json_encode($identity));
session_save_path($dir);
session_name('TDPanel'.$_SERVER['SERVER_PORT']);
session_start(['cookie_secure'=>$online,'use_strict_mode'=>1,'cookie_httponly'=>1,'cookie_samesite'=>'Strict','cookie_path'=>'/admin/','gc_maxlifetime'=>28800]);
$_SESSION['csrf']??=bin2hex(random_bytes(24));
$active=isset($_SESSION['access']) && $_SESSION['access']>time()-28800 && hash_equals($identityKey,$_SESSION['identity']??'');
if($path==='/admin/' && $active && isset($_GET['legacy'])){
    $csrf=$_SESSION['csrf'];
    session_write_close();
    require_once $base.'/src/lib/legacy-office.php';
    \TD\Archive\office($dir,$live,$origin,$csrf);
}
// Empty, script-free document for the isolated public hero inside the editor.
if($path==='/admin/'&&isset($_GET['heroPreview'])){
    if(!$active)fail('Accede de nuevo al panel.',401);
    session_write_close();
    header("Content-Security-Policy: default-src 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'self'; form-action 'none'; base-uri 'none'");
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="es"><head><meta charset="utf-8"><style>html{overflow:hidden}*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}</style></head><body data-preview></body></html>';
    exit;
}
function reply($data,$status=200){
    http_response_code($status);header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit;
}
function fail($msg,$status=422){reply(['error'=>$msg],$status);}
if($path==='/admin/'&&isset($_GET['fh'])){
    if(!$active)fail('Accede de nuevo al panel.',401);
    session_write_close();
    $asset=$_GET['fh'];
    if(!in_array($asset,['panel.css','panel.js'],true)){http_response_code(404);exit;}
    header('Content-Type: '.($asset==='panel.js'?'text/javascript':'text/css').'; charset=utf-8');
    readfile($base.'/src/lib/fareharbor/'.$asset);exit;
}
if($path==='/admin/api'){
    if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_ORIGIN']??'')!==$origin||
       !hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_TD_PANEL']??'')||(!isset($_FILES['photo'])&&!isset($_POST['tripEdit'])&&!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json')))fail('Recarga el panel para continuar.',403);
    if($online&&$active){
        require __DIR__.'/host.php';
        $guard=fopen($dir.'/operations.lock','c');
        if(!$guard||!flock($guard,LOCK_EX))fail('El panel está ocupado. Vuelve a intentarlo.',503);
    }
    if(isset($_POST['tripEdit'])){
        if(!$active)fail('Accede de nuevo al panel.',401);
        require_once $base.'/src/lib/trip-video-upload.php';
        $createdVideos=[];
        register_shutdown_function(static function()use(&$createdVideos){
            foreach($createdVideos as $path)if(is_file($path))unlink($path);
        });
        $req=trip_video_edit($base,$online,$createdVideos);
        $action='update';
        $raw=json_encode($req,JSON_THROW_ON_ERROR);
    }elseif(isset($_FILES['photo'])){
        if(!$active)fail('Accede de nuevo al panel.',401);
        require __DIR__.'/photo.php';
    }else{
    $raw=file_get_contents('php://input',false,null,0,500001);
    if(strlen($raw)>500000)fail('El contenido es demasiado largo.');
    $req=json_decode($raw,true);
    $action=$req['action']??'';
    if($action==='media')fail('Sube una imagen válida.');
    }
    if($action==='login'){
        $pass=$req['password']??null;
        $name=$req['username']??null;
        if(!is_string($pass)||!is_string($name)||strlen($pass)>72||strlen($name)>64||str_contains($pass,"\0"))fail('Usuario o contraseña incorrectos.',403);
        $lock=fopen($dir.'/intentos.json','c+');
        if(!$lock||!flock($lock,LOCK_EX))fail('Vuelve a intentarlo.',503);
        $attempts=json_decode(stream_get_contents($lock),true)?:[];
        $times=array_values(array_filter($attempts,fn($t)=>is_array($t)&&($t[0]??0)>time()-300));
        $ip=hash('sha256',$_SERVER['REMOTE_ADDR']??'local');
        $own=array_filter($times,fn($t)=>$t[1]===$ip);
        if(count($own)>=8||count($times)>=100)fail('Espera cinco minutos antes de volver a intentarlo.',429);
        $ok=password_verify($pass,$identity['hash'])&&hash_equals($identity['username'],trim($name));
        if($ok)$times=array_values(array_filter($times,fn($t)=>$t[1]!==$ip));
        else $times[]=[time(),$ip];
        rewind($lock);ftruncate($lock,0);fwrite($lock,json_encode($times));fflush($lock);flock($lock,LOCK_UN);fclose($lock);
        if(!$ok)fail('Usuario o contraseña incorrectos.',403);
        session_regenerate_id(true);
        $_SESSION=['csrf'=>bin2hex(random_bytes(24)),'access'=>time(),'identity'=>$identityKey];reply(['ok'=>true]);
    }
    if(!$active)fail('Accede de nuevo al panel.',401);
    if($action==='password'){
        $current=$req['current']??'';
        $next=$req['next']??'';
        if(!is_string($current)||!is_string($next)||strlen($current)>72||str_contains($current,"\0")||str_contains($next,"\0")||
           !password_verify($current,$identity['hash']))fail('Comprueba tu contraseña actual.');
        if(mb_strlen(trim($next))<12||strlen($next)>72||$next===$current)fail('Utiliza otra contraseña de al menos 12 caracteres y hasta 72 bytes.');
        $identity['hash']=password_hash($next,PASSWORD_BCRYPT,['cost'=>12]);
        $temp=$dir.'/cuenta-'.bin2hex(random_bytes(12)).'.tmp';
        if(!file_put_contents($temp,json_encode($identity,JSON_THROW_ON_ERROR),LOCK_EX)||!rename($temp,$account))fail('No se pudo actualizar la contraseña.',500);
        session_destroy();reply(['ok'=>true]);
    }
    if($action==='logout'){session_destroy();reply(['ok'=>true]);}
    if($action!=='operations'&& !($action==='fareharbor'&&($req['op']??'view')==='view'))$_SESSION['access']=time();
    session_write_close();
    try{
        if($action==='fareharbor'){
            require_once $base.'/src/lib/fareharbor/simulator.php';
            try{reply(\TicketsDirect\FareHarbor\run($dir,$req));}
            catch(DomainException $e){fail($e->getMessage(),409);}
        }
        require_once __DIR__.'/ledger.php';
        if($action==='verifyTrialSmtp'&&delivery_preview()){
            try{reply(trial_smtp_setup(ledger_db($dir),$dir,$identity['username'],$req));}
            catch(DomainException $e){fail($e->getMessage(),409);}
        }
        if($action==='initTestDestinations'&&delivery_preview()){
            try{reply(delivery_setup(ledger_db($dir),$req,$identity['username']));}
            catch(DomainException $e){fail($e->getMessage(),409);}
        }
        if($action==='operations'){
            $data=['bookings'=>bookings($dir,$req),'rows'=>ledger_payments($dir),'office'=>office_list($dir),'calendar'=>ledger_calendar($dir)];
            $catalogue=$base.'/src/data/management.json';
            $data['catalogueVersion']=is_file($catalogue)?hash_file('sha256',$catalogue):hash('sha256','{}');
            $version=hash('sha256',json_encode($data,JSON_THROW_ON_ERROR));
            reply(($req['version']??'')===$version?['unchanged'=>true]:$data+['version'=>$version]);
        }
        if($action==='snapshot'){
            $snapshot=$dir.'/estadisticas.json';
            $stats=is_file($snapshot)?json_decode(file_get_contents($snapshot),true,16):null;
            if(($stats['schema']??0)!==1||($stats['site']??'')!=='excursionsticketsdirect.com')$stats=null;
        }
        if($online&&in_array($action,['gateway','charge','recheck'],true))online_config($dir,$req);
        if(!$online&&in_array($action,['snapshot','gateway','charge','recheck'],true))require __DIR__.'/pagos.php';
        if($action==='booking')reply(bookings($dir,$req,$identity['username']));
        if(in_array($action,['officeSave','officeCancel'],true)){
            $db=ledger_db($dir);
            if(!$db&&!$live&&$action==='officeSave'){
                // First sale on an empty test site. Initialise the same SQLite store as checkout.
                $api=$online?$_SERVER['DOCUMENT_ROOT'].'/api':$base.'/dist/api';
                require_once $api.'/lib.php';
                require_once $api.'/payments.php';
                if($online){function pay_public_preview():bool{return true;}}
                pay_schema(td_db());
                $db=ledger_db($dir);
            }
            if(!$db)fail('No se encuentra el registro de ventas.');
            try{reply(office_action($db,$req,$identity['username']));}
            catch(DomainException $e){fail($e->getMessage(),409);}
        }
        if(in_array($action,['deliveryDraft','deliverTicket'],true)){
            $db=ledger_db($dir);
            if(!$db)fail('No hay reservas registradas.');
            try{reply(delivery_action($db,$req,$identity['username'],$origin,$dir));}
            catch(DomainException $e){fail($e->getMessage(),409);}
        }
        if(in_array($action,['ticket','issueTicket'],true)){
            $db=ledger_db($dir);
            if(!$db)fail('No hay reservas registradas.');
            try{reply(ticket_action($db,$req,$identity['username']));}
            catch(DomainException $e){fail($e->getMessage(),409);}
        }
        if(in_array($action,['refund','refundStatus'],true)){
            $db=ledger_db($dir);
            if(!$db)fail('No hay reservas registradas.');
            if(!$online)require_once $base.'/dist/api/payments.php';
            try{reply(refund_action($db,$req,$identity['username']));}
            catch(DomainException $e){fail($e->getMessage(),409);}
        }
        if(!in_array($action,['seo','snapshot','editor','update','undo','day','media'],true))fail('Operación no válida.');
        if($action==='day'&&($req['mode']??'')==='set'){
            if(!is_int($req['pkg']??null)||!is_string($req['date']??null)||!is_int($req['seats']??null))fail('Revisa la salida y el cupo.');
            $minimum=ledger_min_capacity(ledger_calendar($dir)['slots'],$req['pkg'],$req['date']);
            if($req['seats']<$minimum)fail("Hay un horario con $minimum plazas reservadas o retenidas. Actualiza el calendario antes de reducir el cupo.",409);
        }
        $node=$online?panel_node():getenv('TD_NODE');
        $environment=$online?['TD_ONLINE_ROOT'=>$_SERVER['DOCUMENT_ROOT'],'LANG'=>'en_US.UTF-8','PATH'=>'/usr/bin:/bin']:null;
        $proc=proc_open([$node,$base.'/admin/catalogue.mjs'],[
            0=>['pipe','r'],1=>['pipe','w'],2=>['file',$dir.'/panel.log','a']
        ],$pipes,$base,$environment);
        if(!is_resource($proc))throw new RuntimeException();
        fwrite($pipes[0],$raw);fclose($pipes[0]);
        $out=stream_get_contents($pipes[1]);fclose($pipes[1]);
        if(proc_close($proc)!==0||!$out){
            if($online&&$action==='snapshot'&&is_file($base.'/admin/snapshot.json')){
                $fallback=json_decode(file_get_contents($base.'/admin/snapshot.json'),true);
                $fallback['payments']=admin_payments($dir);$fallback['bookings']=bookings($dir,$req);
                $fallback['office']=office_list($dir);
                $fallback['readonly']=true;$fallback['reports']=$stats;$fallback['calendar']=ledger_calendar($dir);reply($fallback);
            }
            throw new RuntimeException();
        }
        $result=json_decode($out,true,512,JSON_THROW_ON_ERROR);
        if(isset($result['error']))fail($result['error']);
        if(isset($createdVideos)&&!empty($result['saved']))$createdVideos=[];
        if($action==='editor'&&($req['kind']??'')==='trip'){
            require_once $base.'/src/lib/trip-video-upload.php';
            $result['videoLimits']=trip_video_limits();
        }
        if($action==='snapshot'){
            $result['reports']=$stats;
            $result['payments']=admin_payments($dir);
            $result['bookings']=bookings($dir,$req);
            $result['office']=office_list($dir);
            $result['calendar']=ledger_calendar($dir);
        }
        reply($result);
    }catch(Throwable $e){error_log($e->getMessage());fail('No se pudo completar la operación. Revisa el registro del panel.',500);}
}
$mode=$online?'Web Online':($local?'Web Local':'Web Nueva');
?>
<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="csrf" content="<?= $_SESSION['csrf'] ?>">
<title>Tickets Direct · <?= $mode ?></title>
<link rel="icon" href="/assets/brand/favicon-64.png"><link rel="stylesheet" href="/admin/admin.css?v=composition1">
<link rel="stylesheet" href="/admin/reports.css?v=1">
<script type="module" src="/admin/admin.js?v=archive1"></script></head>
<body data-env="<?= $mode ?>" data-online="<?= (int)$online ?>" data-live="<?= (int)$live ?>" data-user="<?= $active?htmlspecialchars($identity['username'],ENT_QUOTES,'UTF-8'):'' ?>">
<?php if(!$active): ?>
<main class="login">
 <section class="scenic"><div class="brand"><img src="/assets/brand/logo-round-96.webp" alt="">Tickets Direct</div>
 <div><small>LANZAROTE &nbsp; / &nbsp; <?= mb_strtoupper($mode) ?></small><h1>Gestión de <br>excursiones</h1></div></section>
 <div class="credentials"><form id="login" method="post" action="/admin/">
 <span class="tag"><?= $mode ?> · Privada</span><h2>Inicia sesión</h2>
 <p>Accede al panel de Tickets Direct.</p>
 <label>Usuario<input name="username" required maxlength="64" autocomplete="username" autocapitalize="off" spellcheck="false"></label>
 <label>Contraseña<input type="password" name="password" maxlength="72" required autocomplete="current-password"></label>
 <button class="primary" type="submit" disabled>Entrar al panel</button><p role="alert"></p>
 <a href="/es/">← Volver a la web</a></form></div>
</main>
<?php else: ?>
<aside id="side"></aside><div id="shade"></div>
<div class="workspace"><header id="top"></header><main id="view"><p>Cargando el catálogo…</p></main></div>
<dialog id="modal"></dialog><div role="status" id="toast" hidden></div>
<?php endif ?>
</body></html>
