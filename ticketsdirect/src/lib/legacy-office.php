<?php
declare(strict_types=1);
namespace TD\Archive;
require_once __DIR__.'/legacy-archive.php';

// Offline example. No guest data and no reference to a real booking or payment.
function samplePdf(int $id=38): string {
    $stream="BT /F1 17 Tf 40 700 Td (DEMO - NO VALIDO - NOT VALID) Tj 0 -32 Td (Tickets Direct / DEMO-$id) Tj ET\n";
    $objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '.strlen($stream)." >>\nstream\n".$stream.'endstream'];
    $pdf="%PDF-1.4\n";$offsets='';
    foreach ($objects as $i=>$obj) {
        $offsets.=sprintf("%010d 00000 n \n",strlen($pdf));
        $pdf.=($i+1)." 0 obj\n".$obj."\nendobj\n";
    }
    $start=strlen($pdf);
    return $pdf."xref\n0 6\n0000000000 65535 f \n".$offsets."trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n".$start."\n%%EOF\n";
}
function sample(\PDO $db): string {
    $id=random_int(10000000,99999999);
    $pdf=samplePdf($id);
    $day=fn($n)=>(new \DateTimeImmutable(today()))->modify("+$n days")->format('Y-m-d');
    store($db,['id'=>$id,'ticket_number'=>'DEMO-'.$id,'booking_id'=>$id,'external_reference'=>'',
        'trip_title'=>'Ejemplo · Volcanes y cuevas','status'=>'generated','revision'=>1,'cancelled'=>false,
        'sha256'=>hash('sha256',$pdf),'second'=>['pack'=>5761,'first'=>$day(2),'dates'=>[$day(4),$day(6)]]],$pdf);
    return 'DEMO-'.$id;
}
function h($value): string {return htmlspecialchars((string)$value,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function office(string $dir,bool $live,string $origin,string $csrf): never {
    // Keep Origin on native same-site form POSTs. Never send a referrer off-site.
    header('Referrer-Policy: same-origin');
    header('X-Robots-Tag: noindex, nofollow');
    $search='';$code='';$error='';$rows=[];$pending=[];
    $post=$_SERVER['REQUEST_METHOD']==='POST';
    if ($post && (($_SERVER['HTTP_ORIGIN']??'')!==$origin || !is_string($_POST['csrf']??null)
        || !hash_equals($csrf,$_POST['csrf']))) {http_response_code(403);exit;}
    $hidden='<input type="hidden" name="csrf" value="'.h($csrf).'">';
    try {
        $action=$post?($_POST['op']??'search'):'list';
        $db=connect($dir,$live,!$live&&$action==='sample');
        if ($db) {
            $search=trim((string)($_POST['q']??''));
            if ($action==='sample'&&!$live) $search=sample($db);
            if ($action==='download'||$action==='invite'||$action==='revoke') {
                $id=(int)($_POST['id']??0);$rev=(int)($_POST['rev']??0);
                if ($action==='download') {
                    $pdf=query($db,'SELECT pdf FROM archive WHERE id=? AND revision=? AND cancelled=0',[$id,$rev])->fetchColumn();
                    check(is_string($pdf)&&str_starts_with($pdf,'%PDF-'),'No hay un PDF vigente para esa revisión.');
                    header('Content-Type: application/pdf');
                    header('Content-Disposition: attachment; filename="ticket-'.$id.'-r'.$rev.'.pdf"');
                    echo $pdf;exit;
                }
                if ($action==='invite') $code=issue($db,$id,$rev);
                if ($action==='revoke') query($db,'UPDATE archive SET token_hash=NULL,expires=NULL WHERE id=? AND revision=?',[$id,$rev]);
            }
            $fields='SELECT id,number,booking,reference,title,revision,cancelled,pack,first_day,days,selected,requested_at,expires,pdf IS NOT NULL has_pdf FROM archive ';
            if ($search!==''&&strlen($search)<=160) {
                $rows=query($db,$fields.'WHERE number=? COLLATE NOCASE OR booking=? OR reference=? COLLATE NOCASE ORDER BY id DESC LIMIT 50',[$search,$search,$search])->fetchAll();
            }
            $pending=query($db,$fields.'WHERE selected IS NOT NULL AND cancelled=0 ORDER BY requested_at DESC LIMIT 50')->fetchAll();
        }
    } catch (\DomainException $e) {$error=$e->getMessage();}
      catch (\Throwable) {$error='No se ha podido abrir el archivo. Vuelve a intentarlo.';}
    header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Archivo de e-tickets · Tickets Direct</title>
<link rel="stylesheet" href="/assets/previous-bookings.css">
<main><a class="brand" href="/admin/#tickets">← E-tickets</a>
<section><h1>Archivo de e-tickets</h1>
<p>Busca por el número completo de billete, reserva o localizador. Comprueba la identidad del titular antes de facilitarle una copia o un enlace privado.</p>
<?php if (!$live): ?>
<p role="status">Simulación con registros ficticios. No se envían correos ni se hacen reservas.</p>
<form method="post"><?= $hidden ?><button name="op" value="sample">Crear ejemplo de dos excursiones</button></form>
<?php endif ?>
<form method="post"><?= $hidden ?><label for="q">Número o localizador</label><input id="q" name="q" maxlength="160" required value="<?= h($search) ?>">
<button>Buscar</button></form>
<?php if ($error): ?><p role="alert"><?= h($error) ?></p>
<?php elseif (!$db): ?><p>No hay un archivo importado en este entorno.</p>
<?php elseif ($search!==''&&!$rows): ?><p>No se han encontrado coincidencias.</p><?php endif ?>
</section>
<?php if ($code): ?><section><h2>Enlace privado para el titular</h2>
<p>Caduca en 72 horas. Solo admite una fecha. Copia el enlace del idioma del cliente. El enlace anterior queda invalidado.</p>
<?php foreach (['Español'=>'/es/seleccion-de-la-fecha-de-salida-del-segundo-viaje/','English'=>'/selection-of-the-departure-date-of-the-second-tour/'] as $label=>$path): ?>
<label><?= $label ?><textarea readonly rows="4"><?= h($origin.$path.'#'.$code) ?></textarea></label>
<?php endforeach ?></section><?php endif ?>
<?php foreach ($rows as $row): ?>
<section><h2><?= h($row['number']) ?> · <?= h($row['title']) ?></h2>
<p>Reserva <?= h($row['booking']?:'—') ?> · Localizador <?= h($row['reference']?:'—') ?> · Revisión <?= (int)$row['revision'] ?></p>
<?php if ($row['cancelled']): ?><p>Cancelado. Descarga y selección de fecha bloqueadas.</p>
<?php else: ?>
<form method="post"><?= $hidden ?>
<input type="hidden" name="q" value="<?= h($search) ?>"><input type="hidden" name="id" value="<?= (int)$row['id'] ?>">
<input type="hidden" name="rev" value="<?= (int)$row['revision'] ?>">
<?php if ($row['has_pdf']): ?><button name="op" value="download">Descargar PDF original</button><?php endif ?>
<?php if ($row['pack']): ?>
<hr><h2><?= h(PACKS[$row['pack']][1]) ?></h2>
<p>Primera salida · <?= h($row['first_day']) ?></p>
<?php if ($row['selected']): ?><p role="status">Fecha solicitada · <?= h($row['selected']) ?>. Pendiente de confirmación.</p>
<?php elseif (available($row)): ?><p>Opciones autorizadas · <?= h(implode(' · ',available($row))) ?></p>
<button name="op" value="invite"><?= $row['expires']>time()?'Sustituir enlace privado':'Generar enlace privado' ?></button>
<?php else: ?><p>Sin fechas futuras disponibles.</p><?php endif ?>
<?php if ($row['expires']>time()): ?><button name="op" value="revoke">Revocar enlace</button><?php endif ?>
<?php endif ?></form><?php endif ?></section>
<?php endforeach ?>
<section><h2>Últimas solicitudes de segunda fecha</h2>
<p>Comprueba las plazas con el proveedor antes de confirmar el día al cliente. Esta pantalla no cambia la disponibilidad.</p>
<?php foreach ($pending as $item): ?><hr><b><?= h($item['number']) ?> · <?= h($item['selected']) ?></b><br><?= h(PACKS[$item['pack']][1]) ?> · Reserva <?= h($item['booking']) ?>
<?php endforeach ?>
<?php if (!$pending): ?><p>No hay solicitudes.</p><?php endif ?></section></main></html>
<?php exit;
}
