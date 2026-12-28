<?php
declare(strict_types=1);
// Fixed-purpose admin processes. The hosting account has an independent, private workspace.
if(!defined('TD_ADMIN_ONLINE')||!TD_ADMIN_ONLINE){http_response_code(403);exit;}
function panel_node(): string {
    foreach([24,22,20,18] as $v)foreach(["/opt/alt/alt-nodejs$v/root/usr/bin/node","/opt/cpanel/ea-nodejs$v/bin/node"] as $path)
        if(is_executable($path))return $path;
    return '/usr/bin/node';
}
function preview_methods($dir){
    $file=$dir.'/simulacion.json';
    $cfg=is_file($file)?json_decode(file_get_contents($file),true,8,JSON_THROW_ON_ERROR):[];
    return $cfg+['charge'=>'deposit','stripe'=>'demo','paypal'=>'demo'];
}
function admin_payments($dir): array {
    if(TD_ADMIN_LIVE){
        ledger_db($dir);
        $profile=pay_settings();
        $cfg=['charge'=>$profile['charge'],'stripe'=>$profile['stripe']['mode'],'paypal'=>$profile['paypal']['mode']];
    }else $cfg=preview_methods($dir);
    $methods=[];
    foreach(['stripe','paypal'] as $gateway)$methods[$gateway]=['mode'=>$cfg[$gateway],'available'=>false,'bound'=>false,'test'=>false];
    return ['methods'=>$methods,'charge'=>$cfg['charge'],'rows'=>ledger_payments($dir),'date'=>null];
}
function online_config(string $dir,array $req): void {
    if(TD_ADMIN_LIVE)fail('La configuración de producción se gestiona en el alojamiento.',403);
    $cfg=preview_methods($dir);
    $name=$req['gateway']??'';
    $mode=$req['mode']??'';
    $charge=$req['charge']??'';
    if($req['action']==='charge'&&in_array($charge,['choice','deposit','full'],true))$cfg['charge']=$charge;
    elseif($req['action']==='gateway'&&in_array($name,['stripe','paypal'],true)&&in_array($mode,['demo','off'],true))$cfg[$name]=$mode;
    else fail('En esta web solo se permiten simulaciones.');
    $tmp=$dir.'/simulacion.tmp';
    if(!file_put_contents($tmp,json_encode($cfg,JSON_THROW_ON_ERROR),LOCK_EX)||!rename($tmp,$dir.'/simulacion.json'))fail('No se pudo guardar la configuración.');
    reply(['ok'=>true]);
}
function online_photo($photo,$dir,$alt,$info){
    if(!extension_loaded('gd')||$info[0]*$info[1]>16000000)fail('Utiliza una imagen de hasta 16 megapíxeles.');
    $image=@imagecreatefromstring(file_get_contents($photo['tmp_name']));
    if(!$image)fail('No se pudo procesar la imagen.');
    $id=bin2hex(random_bytes(18));
    $where=$_SERVER['DOCUMENT_ROOT'].'/assets/img/panel';
    if(!is_dir($where)&&!mkdir($where,0755,true))fail('No se ha podido abrir la galería.');
    chmod($where,0755);
    $meta=['alt'=>$alt];
    foreach([[1800,1500,''],[560,460,'-s']] as [$w,$h,$suffix]){
        $scale=min(1,$w/imagesx($image),$h/imagesy($image));
        $width=max(1,(int)round(imagesx($image)*$scale));$height=max(1,(int)round(imagesy($image)*$scale));
        $pic=imagescale($image,$width,$height);
        $dest=$where.'/'.$id.$suffix.'.webp';
        if(!$pic||!imagewebp($pic,$dest,84)||!filesize($dest))fail('Error al crear el archivo WebP.');
        chmod($dest,0644);
        if(!$suffix)$meta+=compact('width','height');
    }
    file_put_contents($dir.'/'.$id.'.json',json_encode($meta,JSON_THROW_ON_ERROR));
    return $id;
}
