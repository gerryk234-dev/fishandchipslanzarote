<?php
declare(strict_types=1);
require_once __DIR__.'/trial-smtp.php';
// Only a reviewed, issued revision can be sent. Never use an uploaded PDF or arbitrary message.
function delivery_schema(PDO $db,string $suffix):void {
    $db->exec("CREATE TABLE IF NOT EXISTS td_deliveries (
        number VARCHAR(32) NOT NULL, revision INTEGER NOT NULL, channel VARCHAR(12) NOT NULL,
        attempt INTEGER NOT NULL, actor VARCHAR(100) NOT NULL, destination VARCHAR(254) NOT NULL,
        state VARCHAR(16) NOT NULL, created BIGINT NOT NULL, expires BIGINT, link_hash CHAR(64) UNIQUE,
        attachment MEDIUMTEXT, PRIMARY KEY(number,revision,channel,attempt)
    )".$suffix);
}
function delivery_attach(PDO $db,array &$byRef):void {
    if(!$byRef)return;
    $sql='SELECT t.reference,t.line_no,d.channel,d.state,d.attempt,d.actor,d.created,d.destination
        FROM td_deliveries d JOIN td_tickets t ON t.number=d.number AND t.revision=d.revision
        ORDER BY d.attempt DESC';
    foreach($db->query($sql) as $row){
        $ticket=&$byRef[$row['reference']][$row['line_no']];
        if($ticket)$ticket['deliveries'][$row['channel']]??=$row;
        unset($ticket);
    }
}
function delivery_render(array $ticket,string $origin):string {
    $online=defined('TD_ADMIN_ONLINE')&&TD_ADMIN_ONLINE;
    $node=$online?panel_node():(getenv('TD_NODE')?:'node');
    $env=$online&&PHP_OS_FAMILY!=='Windows'?['LANG'=>'en_US.UTF-8','PATH'=>'/usr/bin:/bin']:null;
    $process=proc_open([$node,__DIR__.'/delivery.mjs'],[
        0=>['pipe','r'],1=>['pipe','w'],2=>['file',PHP_OS_FAMILY==='Windows'?'NUL':'/dev/null','a']
    ],$pipes,dirname(__DIR__),$env);
    if(!is_resource($process))throw new RuntimeException('PDF renderer unavailable');
    $input=json_encode(compact('ticket','origin'),JSON_THROW_ON_ERROR);
    fwrite($pipes[0],$input);fclose($pipes[0]);
    $pdf=stream_get_contents($pipes[1]);fclose($pipes[1]);
    $exit=proc_close($process);
    ticket_check($exit===0&&is_string($pdf)&&strlen($pdf)<2000000&&str_starts_with($pdf,'JVBERi0')
        &&base64_decode($pdf,true)!==false,'No se pudo generar el PDF. No se ha enviado nada.');
    return $pdf;
}
function delivery_text(array $d,string $lang,string $channel):array {
    $labels=[
        'en'=>['Your e-ticket','Hello','Your e-ticket is attached. Please show it on the day of the excursion.','Pickup','Download your e-ticket within 7 days'],
        'es'=>['Tu e-ticket','Hola','Adjuntamos tu e-ticket. Preséntalo el día de la excursión.','Recogida','Descarga tu e-ticket en los próximos 7 días'],
        'de'=>['Dein E-Ticket','Hallo','Dein E-Ticket ist beigefügt. Bitte zeige es am Ausflugstag vor.','Abholung','Lade dein E-Ticket innerhalb von 7 Tagen herunter'],
        'fr'=>['Votre billet','Bonjour','Votre billet est en pièce jointe. Présentez-le le jour de l’excursion.','Prise en charge','Téléchargez votre billet sous 7 jours'],
        'it'=>['Il tuo e-ticket','Ciao','Trovi il biglietto in allegato. Mostralo il giorno dell’escursione.','Ritiro','Scarica il biglietto entro 7 giorni']
    ];
    [$title,$hello,$file,$pickup,$download]=$labels[$lang]??$labels['en'];
    $tour=$d['tour'].' · '.preg_replace('/^(\d{4})-(\d\d)-(\d\d)/','$3/$2/$1',$d['departure']);
    $subject=$title.' · '.$d['tour'].' · '.$d['reference'];
    $parts=[$hello.',',$tour];
    if($channel==='email'){
        $parts[0]=$hello.' '.$d['customer'].',';
        if($d['manual']['point']!=='')$parts[]=$pickup.' · '.trim($d['manual']['point'].' '.$d['manual']['time']);
        $parts[]=$file;
        $parts[]='Tickets Direct · Lanzarote';
    }else{
        $parts[]=$download;
    }
    return ['subject'=>$subject,'text'=>implode("\n\n",$parts)];
}
function delivery_mime(array $draft,string $pdf,string $to,array $config):array {
    $from=$config['from_email']??'';
    $reply=$config['staff_email']??'';
    ticket_check(filter_var($from,FILTER_VALIDATE_EMAIL)&&filter_var($reply,FILTER_VALIDATE_EMAIL),'Revisa el remitente y la dirección de respuesta.');
    $boundary='td-'.bin2hex(random_bytes(18));
    $subject=mb_encode_mimeheader(preg_replace('/[\x00-\x1f\x7f]+/',' ',$draft['subject']),'UTF-8','B',"\r\n",9);
    $filename=$draft['filename'];
    $headers="From: Tickets Direct <$from>\r\nReply-To: $reply\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"$boundary\"";
    $body="--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n".
        chunk_split(base64_encode($draft['text']))."\r\n--$boundary\r\nContent-Type: application/pdf; name=\"$filename\"\r\n".
        "Content-Disposition: attachment; filename=\"$filename\"\r\nContent-Transfer-Encoding: base64\r\n\r\n".
        chunk_split($pdf)."--$boundary--\r\n";
    return compact('to','subject','headers','body');
}
function delivery_recipient(string $channel,$raw):string {
    ticket_check(is_string($raw)&&!preg_match('/[\x00-\x1f\x7f]/',$raw),'Revisa el destinatario.');
    $to=trim($raw);
    if($channel==='email'){
        ticket_check(strlen($to)<=254&&filter_var($to,FILTER_VALIDATE_EMAIL)&&!preg_match('/[<>,;"]/', $to),'Introduce un único correo válido.');
    }else{
        $to=preg_replace('/^00/','+',preg_replace('/[ ().-]/','',$to));
        ticket_check((bool)preg_match('/^\+[1-9]\d{6,14}$/D',$to),'Incluye el prefijo internacional, por ejemplo +34, y comprueba el teléfono.');
    }
    return $to;
}
function delivery_preview():bool {
    return defined('TD_ADMIN_ONLINE')&&TD_ADMIN_ONLINE&&defined('TD_ADMIN_LIVE')&&!TD_ADMIN_LIVE
        &&($_SERVER['HTTPS']??'')==='on'&&($_SERVER['HTTP_HOST']??'')==='realistic-navy-boar.192-250-229-19.cpanel.site';
}
// One private fixture in the preview database. Bind both destinations to the original issued version.
function delivery_setup(PDO $db,array $req,string $actor):array {
    ticket_check(delivery_preview()&&$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='sqlite','Solo disponible en la web de pruebas.');
    $t=office_action($db,['action'=>'ticket','ref'=>$req['ref']??null],$actor);
    $d=$t['document'];
    ticket_check($d['demo']&&$d['reference']==='PRUEBA-ENVIO'&&$t['revision']===1,'Selecciona el billete de prueba original.');
    $values=[$actor,$d['number'],delivery_recipient('email',$req['email']??null),delivery_recipient('whatsapp',$req['whatsapp']??null)];
    $db->exec('CREATE TABLE IF NOT EXISTS td_personal_test (id INTEGER PRIMARY KEY CHECK(id=1), actor TEXT, number TEXT, email TEXT, whatsapp TEXT)');
    ticket_query($db,'INSERT OR IGNORE INTO td_personal_test VALUES(1,?,?,?,?)',$values);
    ticket_check($db->query('SELECT actor,number,email,whatsapp FROM td_personal_test')->fetch(PDO::FETCH_NUM)===$values,'La prueba ya está vinculada.');
    return ['ok'=>true];
}
function delivery_action(PDO $db,array $req,string $actor,string $origin,string $dir=''):array {
    $channel=$req['channel']??null;
    ticket_check(in_array($channel,['email','whatsapp'],true),'Canal no válido.');
    $ticket=ticket_action($db,['action'=>'ticket']+$req,$actor);
    $d=$ticket['document'];$rev=$ticket['revision'];
    ticket_check($rev>0&&$rev===($req['revision']??null),'Vuelve a abrir la versión vigente del e-ticket.');
    $live=defined('TD_ADMIN_LIVE')&&TD_ADMIN_LIVE;
    ticket_check($live===!$d['demo']&&(!$live||($origin==='https://excursionsticketsdirect.com'&&defined('TD_ADMIN_ONLINE')&&TD_ADMIN_ONLINE)),'El billete no pertenece a este entorno.');
    $personal=($req['personalTest']??false)===true;
    $realTest=false;
    if($personal){
        ticket_check(!$live&&($d['office']??false)&&$d['reference']==='PRUEBA-ENVIO'&&$rev===1,'Usa el e-ticket original de prueba.');
        $dest=['email'=>'qa@example.invalid','whatsapp'=>'+447700900123'];
        if(defined('TD_ADMIN_ONLINE')&&TD_ADMIN_ONLINE){
            ticket_check(delivery_preview()&&$origin==='https://'.$_SERVER['HTTP_HOST'],'Entorno de prueba no válido.');
            $dest=ticket_query($db,'SELECT email,whatsapp FROM td_personal_test WHERE id=1 AND actor=? AND number=?',[$actor,$d['number']])->fetch(PDO::FETCH_ASSOC);
            ticket_check((bool)$dest,'Este billete no está vinculado a la prueba personal.');
            $realTest=true;
        }
    }
    $key=[$d['number'],$rev,$personal?($channel==='email'?'test_email':'test_wa'):$channel];
    $lang=$d['lang']??ticket_query($db,'SELECT lang FROM bookings WHERE reference=?',[$d['reference']])->fetchColumn();
    $history=ticket_query($db,'SELECT attempt,actor,created,state,destination FROM td_deliveries WHERE number=? AND revision=? AND channel=? ORDER BY attempt DESC',$key)->fetchAll(PDO::FETCH_ASSOC);
    $draft=delivery_text($d,(string)$lang,$channel)+[
        'filename'=>$d['number'].'-v'.$rev.'.pdf','recipient'=>$channel==='email'?$d['email']:$d['phone'],
        'demo'=>!$live,'history'=>$history,'attempt'=>count($history)+1
    ];
    if($personal){
        $draft['recipient']=$dest[$channel];
        $draft['realTest']=$realTest;
        if($realTest&&$channel==='email'){
            $file=$dir.'/ticket-test-smtp.key';
            $draft['sender']=TRIAL_SENDER;
            $draft['smtpReady']=$dir!==''&&is_file($file);
        }
        $draft['demo']=!$realTest;
        $draft['subject']='[PRUEBA] '.$draft['subject'];
        $draft['text']="PRUEBA · Sin validez para viajar.\n\n".$draft['text'];
    }
    if($req['action']==='deliveryDraft')return $draft;
    ticket_check($req['action']==='deliverTicket'&&($req['confirmed']??false)===true,'Revisa el destinatario y confirma la operación.');
    ticket_check($draft['attempt']===($req['attempt']??null),'Esta solicitud ya se procesó. Comprueba el historial.');
    ticket_check(($history[0]['state']??'')!=='sending','Hay un correo pendiente de comprobación. Revisa el servidor antes de reenviar.');
    $to=delivery_recipient($channel,$req['recipient']??null);
    ticket_check(!$personal||($to===$draft['recipient']&&(!$realTest||($req['confirmTest']??false)===true)),'Confirma el destino fijo de la prueba.');
    $mail=$channel==='email';
    $pdf=delivery_render($ticket,$origin);
    $send=$live||$realTest;
    $canMail=function_exists('mail');
    if($mail){
        $config=$live?td_config():['from_email'=>'tickets@example.invalid','staff_email'=>'staff@example.invalid'];
        if($realTest)$config=['from_email'=>TRIAL_SENDER,'staff_email'=>TRIAL_SENDER];
        $mime=delivery_mime($draft,$pdf,$to,$config);
        ticket_check(!$live||$canMail,'El correo no está habilitado en el servidor.');
    }
    $link=!$mail||$realTest;
    $now=time();$expires=$link?$now+7*86400:null;
    $secret=$link?bin2hex(random_bytes(32)):null;
    $state=$send?($mail?'sending':'prepared'):'demo';
    $key[]=$draft['attempt'];
    $db->beginTransaction();
    try{
        $db->exec('UPDATE td_lock SET seq=1-seq WHERE id=1');
        $current=ticket_action($db,['action'=>'ticket']+$req,$actor);
        ticket_check($current['token']===$ticket['token'],'Se ha modificado el e-ticket. Vuelve a abrirlo.');
        ticket_check(!ticket_query($db,'SELECT 1 FROM td_deliveries WHERE number=? AND revision=? AND channel=? AND attempt=?',$key)->fetchColumn(),'Ya se procesó esta petición.');
        ticket_query($db,'UPDATE td_deliveries SET attachment=NULL,link_hash=NULL WHERE expires<=? AND link_hash IS NOT NULL',[$now]);
        ticket_query($db,'INSERT INTO td_deliveries(number,revision,channel,attempt,actor,destination,state,created,expires,link_hash,attachment)
            VALUES(?,?,?,?,?,?,?,?,?,?,?)',array_merge($key,[$actor,$to,$state,$now,$expires,$link?hash('sha256',$secret):null,$link?$pdf:null]));
        $db->commit();
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    if($link)$url=$origin.'/admin/?download='.$secret;
    if(!$mail){
        // Keep the link on its own line. A fragment also isolates the key if a chat joins two messages.
        $message=$draft['text']."\n\n".$url."#pdf\n\nTickets Direct · Lanzarote";
        return ['state'=>$state,'created'=>$now,'actor'=>$actor,'url'=>$url,'message'=>$message,'chat'=>$send?'https://wa.me/'.substr($to,1).'?text='.rawurlencode($message):null];
    }
    if(!$send)return ['state'=>'demo','created'=>$now,'actor'=>$actor,'pdf'=>$pdf,'eml'=>base64_encode("To: $to\r\nSubject: ".$mime['subject']."\r\n".$mime['headers']."\r\n\r\n".$mime['body'])];
    // A mail handoff is not a delivery receipt. An interrupted handoff stays blocked for review.
    if($realTest){
        $pass=$draft['smtpReady']?file_get_contents($file):false;
        $state=$pass!==false&&$pass!==''?trial_smtp_session($pass,$mime):'smtp_off';
    }else{
        $state=@mail($to,$mime['subject'],$mime['body'],$mime['headers'])?'accepted':'failed';
    }
    ticket_query($db,'UPDATE td_deliveries SET state=? WHERE number=? AND revision=? AND channel=? AND attempt=?',array_merge([$state],$key));
    $result=['state'=>$state,'created'=>$now,'actor'=>$actor,'pdf'=>$pdf];
    if($realTest)$result['gmail']='https://mail.google.com/mail/?'.http_build_query([
        'view'=>'cm','fs'=>'1','to'=>$to,'su'=>$draft['subject'],
        'body'=>"PRUEBA · Sin validez para viajar.\n\nDescarga tu e-ticket en los próximos 7 días.\n".$url
    ],'','&',PHP_QUERY_RFC3986);
    return $result;
}
function delivery_file(PDO $db,string $secret):?array {
    $row=ticket_query($db,"SELECT d.attachment,d.number,d.revision FROM td_deliveries d
        JOIN td_tickets t ON t.number=d.number AND t.revision=d.revision
        LEFT JOIN bookings b ON t.reference=b.reference LEFT JOIN td_payments p ON p.reference=t.reference
        LEFT JOIN td_office o ON t.reference=o.reference
        WHERE d.link_hash=? AND d.expires>?
        AND ((o.reference IS NOT NULL AND o.cancelled_at IS NULL) OR (o.reference IS NULL AND b.status='confirmed' AND p.state='paid'))
        AND ((d.channel='whatsapp' AND d.state=?)
            OR (d.channel='test_wa' AND d.state=?)
            OR (d.channel='test_email' AND d.state IN ('accepted','failed','smtp_ok','smtp_off','smtp_connect','smtp_login','smtp_rejected','smtp_unknown') AND ?='preview'))",
        [hash('sha256',$secret),time(),defined('TD_ADMIN_LIVE')&&TD_ADMIN_LIVE?'prepared':'demo',
        delivery_preview()?'prepared':((defined('TD_ADMIN_ONLINE')&&TD_ADMIN_ONLINE)?'disabled':'demo'),
        delivery_preview()?'preview':'disabled'])->fetch(PDO::FETCH_ASSOC);
    return $row?:null;
}
function delivery_download_key($raw):?string {
    // Older WhatsApp messages could run directly into the next PRUEBA heading.
    // Match all 64 digits and only recognised copy artefacts, never truncate arbitrary input.
    if(!is_string($raw)||strlen($raw)>128)return null;
    return preg_match('/\A([a-f0-9]{64})(?:PRUEBA)?[\s\p{Z}\x{200B}\x{200E}\x{200F}\x{FEFF}]*\z/u',$raw,$m)?$m[1]:null;
}
function delivery_download(string $dir,$secret):void {
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    $secret=delivery_download_key($secret);
    if($secret!==null&&in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)){
        try{
            $db=ledger_db($dir,false);
            $file=$db?delivery_file($db,$secret):null;
            if($file){
                $bytes=base64_decode($file['attachment'],true);
                header('Content-Type: application/pdf');
                header('Content-Disposition: attachment; filename="'.$file['number'].'-v'.$file['revision'].'.pdf"');
                header('Content-Length: '.strlen($bytes));
                if($_SERVER['REQUEST_METHOD']==='GET')echo $bytes;
                exit;
            }
        }catch(Throwable $e){http_response_code(503);exit('Please try again / Inténtalo de nuevo');}
    }
    http_response_code(404);exit('Link expired or unavailable / Enlace caducado o no disponible');
}
