<?php
declare(strict_types=1);

// Files are accepted only in the authenticated, CSRF-checked trip editor.
function trip_video_limits(): array {
    $bytes=static function(string $setting){
        $value=trim((string)ini_get($setting));
        if((int)$value<=0)return PHP_INT_MAX;
        return (int)$value * match(strtolower(substr($value,-1))){'g'=>1073741824,'m'=>1048576,'k'=>1024,default=>1};
    };
    $total=max(0,min(128*1048576,$bytes('post_max_size')-524288));
    return ['each'=>min(64*1048576,$bytes('upload_max_filesize'),$total),'total'=>$total];
}
function trip_video_edit(string $base,bool $online,array &$created): array {
    $raw=$_POST['tripEdit']??null;
    if(!is_string($raw)||strlen($raw)>500000)fail('Revisa los datos de la ficha.');
    $req=json_decode($raw,true);
    $items=$req['changes']['videos']??null;
    if(($req['action']??null)!=='update'||($req['kind']??null)!=='trip'||!is_array($items)||
        !array_is_list($items)||count($items)>12||!$_FILES)fail('No se pudo leer la lista de vídeos.');
    $limits=trip_video_limits();
    $size=0;
    $dir=($online?$_SERVER['DOCUMENT_ROOT']:$base.'/src').'/assets/img/panel';
    foreach($_FILES as $key=>$file){
        if(!preg_match('/^clip([0-9]|1[01])$/D',$key,$m)||($items[$m[1]]['url']??null)!=='')fail('El archivo no corresponde a la ficha.');
        $i=(int)$m[1];
        if($file['error']!==UPLOAD_ERR_OK||$file['size']<32||$file['size']>$limits['each']||
            ($size+=$file['size'])>$limits['total']||!is_uploaded_file($file['tmp_name']))fail('Comprueba el tamaño y el formato de los vídeos.');
        $tmp=$file['tmp_name'];
        $head=file_get_contents($tmp,false,null,0,4096);
        $mime=(new finfo(FILEINFO_MIME_TYPE))->file($tmp);
        $ext=strtolower(pathinfo($file['name'],PATHINFO_EXTENSION));
        $mp4=$ext==='mp4'&&substr($head,4,4)==='ftyp'&&$mime==='video/mp4';
        $webm=$ext==='webm'&&str_starts_with($head,"\x1a\x45\xdf\xa3")&&str_contains($head,'webm')&&$mime==='video/webm';
        if(!$mp4&&!$webm)fail('Solo se admiten vídeos MP4 y WebM.');
        if(!is_dir($dir)&&!mkdir($dir,0755,true))fail('No se pudo abrir la carpeta multimedia.');
        if($online)chmod($dir,0755);
        $name=bin2hex(random_bytes(18)).'.'.$ext;
        $path=$dir.'/'.$name;
        if(!move_uploaded_file($tmp,$path))fail('No se pudo guardar el vídeo.');
        $created[]=$path;
        if($online&&!chmod($path,0644))fail('No se pudo publicar el vídeo.');
        $req['changes']['videos'][$i]['url']='/assets/img/panel/'.$name;
    }
    return $req;
}
