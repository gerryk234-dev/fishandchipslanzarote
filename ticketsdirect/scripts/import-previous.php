<?php
declare(strict_types=1);
// CLI only. Use a private, independently verified export. No database or network access to the former site.
namespace TD\Archive;
if(PHP_SAPI!=='cli')exit;
require_once __DIR__.'/../src/lib/legacy-archive.php';

function loadBundle(\PDO $db,string $bundle): int {
    $base=realpath($bundle);
    check($base!==false && is_dir($base) && is_file($base.'/history.json'));
    $records=json_decode(file_get_contents($base.'/history.json'),true,12,JSON_THROW_ON_ERROR);
    check(is_array($records)&&array_is_list($records)&&count($records)>0,'Falta la lista de registros.');
    $ids=[];
    $db->beginTransaction();
    try {
        foreach ($records as $i=>$row) {
            $id=($row['kind']??'ticket').':'.($row['id']??'');
            check(!isset($ids[$id]),'ID repetido en el lote.');
            $ids[$id]=true;
            $pdf=null;
            if (($row['kind']??'ticket')==='ticket' && empty($row['cancelled']) && ($row['status']??'')!=='cancelled') {
                check(is_int($row['id'])&&is_int($row['revision']));
                $file=$base.DIRECTORY_SEPARATOR.$row['id'].'-r'.$row['revision'].'.pdf';
                check(is_file($file)&&!is_link($file)&&dirname(realpath($file))===$base&&filesize($file)<=12582912,'Falta el PDF de la revisión o excede el límite.');
                $pdf=file_get_contents($file);
            }
            store($db,$row,$pdf);
        }
        $db->commit();
        return count($records);
    } catch (\Throwable $e) {
        $db->rollBack();
        throw new \RuntimeException('Lote revertido. Revisa la fila '.($i+1).'.',0,$e);
    }
}
if(realpath($_SERVER['SCRIPT_FILENAME'])!==__FILE__)return;
try {
    check(count($argv)===3 && in_array($argv[1],['--validate','--import'],true),
        'Uso: php scripts/import-previous.php --validate CARPETA_PRIVADA');
    $dir=dirname(__DIR__).'/local/datos';
    $write=$argv[1]==='--import';
    if($write)check(getenv('TD_ADMIN_LIVE')==='yes' && is_file($dir.'/cuenta.json'),'Archivo definitivo deshabilitado.');
    // Dry run on a disposable empty schema. Never put source PDFs in a public directory.
    $db=connect($write?$dir:':memory:',$write,true);
    $count=loadBundle($db,$argv[2]);
    echo ($write?'Importación':'Validación').' correcta. Registros: '.$count.PHP_EOL;
}catch(\Throwable $error){
    fwrite(STDERR,($error instanceof \DomainException||$error->getPrevious()?$error->getMessage():'No se pudo procesar el archivo.').PHP_EOL);
    exit(1);
}
