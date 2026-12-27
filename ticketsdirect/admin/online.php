<?php
declare(strict_types=1);
// Only this front controller and static assets are placed in the public directory.
ini_set('display_errors','0');
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
if(($_SERVER['HTTP_HOST']??'')!=='realistic-navy-boar.192-250-229-19.cpanel.site'||($_SERVER['HTTPS']??'')!=='on'){
    http_response_code(403);exit;
}
define('TD_ADMIN_ONLINE',true);
$root=dirname(__DIR__,2).'/.td-panel';
$dir=$root.'/local/datos';
umask(0077);
if(!is_dir($dir)&&!mkdir($dir,0700,true)){http_response_code(503);exit;}
$path=isset($_GET['api'])?'/admin/api':'/admin/';
if(isset($_GET['activate'])){
    // Accept only the exact, pre-authorised account record. There is no public signup.
    if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_ORIGIN']??'')!=='https://realistic-navy-boar.192-250-229-19.cpanel.site'||
        ($_SERVER['CONTENT_TYPE']??'')!=='application/json'){http_response_code(403);exit;}
    $bytes=file_get_contents('php://input',false,null,0,500);
    $pin=@file_get_contents($root.'/admin/activation.sha256');
    if(!$pin||!hash_equals(trim($pin),hash('sha256',$bytes))){http_response_code(403);exit;}
    $f=@fopen($dir.'/cuenta.json','xb');
    if(!$f){http_response_code(409);exit;}
    if(fwrite($f,$bytes)!==strlen($bytes)){http_response_code(503);exit;}
    fclose($f);
    header('Content-Type: application/json');
    $node=false;
    foreach(array_merge(['/usr/bin/node','/usr/local/bin/node'],glob('/opt/alt/alt-nodejs*/root/usr/bin/node')?:[],glob('/opt/cpanel/ea-nodejs*/bin/node')?:[]) as $binary)
        if(is_executable($binary))$node=$binary;
    echo json_encode(['activated'=>true,'php'=>PHP_VERSION,'process'=>function_exists('proc_open'),'node'=>$node,'gd'=>function_exists('imagewebp'),'pdo'=>extension_loaded('pdo_sqlite'),'zip'=>extension_loaded('zip'),'mb'=>extension_loaded('mbstring')]);exit;
}
if(!is_file($root.'/admin/index.php')){http_response_code(503);exit;}
require $root.'/admin/index.php';
