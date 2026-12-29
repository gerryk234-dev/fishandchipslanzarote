<?php
declare(strict_types=1);
// Only the reporting account on the main domain can sign an aggregate snapshot.
if(!defined('TD_ADMIN_ONLINE')||!TD_ADMIN_ONLINE){http_response_code(404);exit;}
if(($_SERVER['REQUEST_METHOD']??'')!=='POST'||($_SERVER['CONTENT_TYPE']??'')!=='application/json'){http_response_code(405);exit;}
$body=file_get_contents('php://input',false,null,0,350001);
$sig=base64_decode($_SERVER['HTTP_X_TD_SIGNATURE']??'',true);
$public=<<<'KEY'
-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA3xL1C4ulLWQ8DD1pUoTF
Xw1YsOKj9PME+92mulwzZ4EBNtBiDtbIIb4v9syGfG7L0h/CYZEClKWIJQj2owFt
Ne7CSUje790ODKw7eyfRouffL76ECbuBiGQGck08MRuYl3szMRa5yOE4gMYvaJPo
jEf8KdqCJgqtFUqFKlyq3IFL8C2i3FPaJCRaoF1nF1eot2/p2VIuCqCOqy+FE+Go
FeSF3y2UXBPfMM5DNwZH2JEnLINxv/Zu4Df7zuCxYuLSl5KhfgxPrW1P3Mlb9z8e
DYTsVlUOmx/o8GoekPqTr07IKJ+eAM5qHjiMIWh8nDg85jTjGJMPAGAsM/F7V1NO
AAW+EhLri/knUkuGxw6S3adQrznQE5CDs+WU+oRbetvpN9cRrE8ICaEZhCL4krj6
Gog1yFxKEw2lu1LKdHs+Euz9ZW5wj6az0gn4qvgaJ+KrtjxCvt16cR54pFNPG9JP
BZaYL4P0D/i8aRtuXke3wJcGQAHJIzZanrNCIN1TU1WvAgMBAAE=
-----END PUBLIC KEY-----
KEY;
if(!$sig||strlen($body)>350000||openssl_verify($body,$sig,$public,OPENSSL_ALGO_SHA256)!==1){http_response_code(403);exit;}
$data=json_decode($body,true,16);
if(($data['schema']??0)!==1||($data['site']??'')!=='excursionsticketsdirect.com'||!is_int($data['created']??null)||abs(time()-$data['created'])>172800){http_response_code(422);exit;}
foreach([7,28,90] as $n){
 $p=$data['periods'][$n]??[];
 if(empty($p['ga']['days'])||empty($p['g']['days'])||!isset($p['store']['confirmed'])){http_response_code(422);exit;}
}
$file=$dir.'/estadisticas.json';
$guard=fopen($dir.'/reports.lock','c');
if(!$guard||!flock($guard,LOCK_EX)){http_response_code(503);exit;}
$last=is_file($file)?json_decode(file_get_contents($file),true):[];
if(($last['created']??0)>$data['created']){http_response_code(409);exit;}
if(file_put_contents($file.'.tmp',$body,LOCK_EX)!==strlen($body)||!rename($file.'.tmp',$file)){http_response_code(503);exit;}
header('Content-Type: text/plain');
exit('stored');
