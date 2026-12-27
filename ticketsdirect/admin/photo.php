<?php
$photo=$_FILES['photo'];
$alt=trim((string)($_POST['alt']??''));
if($photo['error']!==UPLOAD_ERR_OK||$photo['size']>12000000||!is_uploaded_file($photo['tmp_name']))fail('Elige un archivo de hasta 12 MB.');
if(!$alt||mb_strlen($alt)>180||strpbrk($alt,'<>')!==false)fail('Escribe una descripción de hasta 180 caracteres.');
$info=@getimagesize($photo['tmp_name']);
if(!$info||!in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_WEBP,IMAGETYPE_PNG],true)||$info[0]*$info[1]>40000000)fail('Formato no admitido o imagen de más de 40 megapíxeles.');
if($online)$asset=online_photo($photo,$dir,$alt,$info);
else {
$job=proc_open([getenv('TD_NODE'),__DIR__.'/photo.mjs',$photo['tmp_name']],[0=>['pipe','r'],1=>['pipe','w'],2=>['file',$dir.'/panel.log','a']],$pipes,$base);
fwrite($pipes[0],$alt);fclose($pipes[0]);$asset=stream_get_contents($pipes[1]);fclose($pipes[1]);
if(proc_close($job)!==0||!preg_match('/^[a-f0-9-]{36}$/D',$asset))fail('No se pudo procesar la foto.');
}
$action='media';$req=['action'=>$action,'asset'=>$asset,'version'=>$_POST['version']??''];
$raw=json_encode($req);
