<?php
declare(strict_types=1);
// Only this front controller and static assets are placed in the public directory.
ini_set('display_errors','0');
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
$host=$_SERVER['HTTP_HOST']??'';
$live=$host==='excursionsticketsdirect.com'&&getenv('TD_ADMIN_LIVE')==='yes';
if((!$live&&$host!=='realistic-navy-boar.192-250-229-19.cpanel.site')||($_SERVER['HTTPS']??'')!=='on'){
    http_response_code(403);exit;
}
define('TD_ADMIN_ONLINE',true);
define('TD_ADMIN_LIVE',$live);
$root=dirname(__DIR__,2).'/.td-panel';
$dir=$root.'/local/datos';
umask(0077);
if(!is_dir($dir)&&!mkdir($dir,0700,true)){http_response_code(503);exit;}
if(basename($_SERVER['SCRIPT_FILENAME']??'')==='import-report.php')require $root.'/admin/report-receiver.php';
$path=isset($_GET['api'])?'/admin/api':'/admin/';
if(!is_file($root.'/admin/index.php')){http_response_code(503);exit;}
require $root.'/admin/index.php';
