<?php
declare(strict_types=1);
require_once __DIR__.'/delivery.php';
require_once __DIR__.'/office.php';
// Issuance is explicit. A ticket identifies a single line of a confirmed purchase.
function ticket_schema(PDO $db): void {
    $suffix=$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'?' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci':'';
    $db->exec("CREATE TABLE IF NOT EXISTS td_tickets (
        reference VARCHAR(32) NOT NULL, line_no INTEGER NOT NULL, number VARCHAR(32) UNIQUE NOT NULL,
        token CHAR(48) UNIQUE NOT NULL, revision INTEGER NOT NULL, actor VARCHAR(100) NOT NULL,
        issued_at BIGINT NOT NULL, document TEXT NOT NULL, PRIMARY KEY(reference,line_no)
    )".$suffix);
    delivery_schema($db,$suffix);
    office_schema($db,$suffix);
}
function ticket_query(PDO $db,string $sql,array $args=[]): PDOStatement {
    $stmt=$db->prepare($sql);
    $stmt->execute($args);
    return $stmt;
}
function ticket_attach(PDO $db,array &$rows): void {
    if(!$rows)return;
    $byRef=[];
    foreach($db->query('SELECT reference,line_no,number,revision,actor,issued_at FROM td_tickets') as $ticket){
        $byRef[$ticket['reference']][$ticket['line_no']]=$ticket;
    }
    delivery_attach($db,$byRef);
    foreach($rows as &$row)$row['tickets']=$byRef[$row['reference']]??[];
}
function ticket_check(bool $ok,string $message): void {
    if(!$ok)throw new DomainException($message);
}
// Use the original fare and deposit rules saved by td_quote, never today's catalogue.
function ticket_amounts(array $items,int $line,int $total,int $paid): array {
    $sum=$deposit=0;
    foreach($items as $i=>$item){
        $value=$people=0;
        foreach($item['pax'] as $p){
            $people+=$p['qty'];
            $value+=(int)round($p['qty']*$p['price']*100);
        }
        $pay=$item['payment']??[];
        $rate=$pay['value']??0;
        $amount=match($pay['type']??''){
            'percent'=>$value*$rate/100,
            'per-traveller'=>100*$rate*$people,
            default=>100*$rate
        };
        $advance=min($value,(int)round($amount));
        foreach($item['extras']??[] as $extra)$value+=(int)round($extra['price']*100);
        if($i===$line)$result=['total'=>$value,'paid'=>$paid===$total?$value:$advance];
        $sum+=$value;$deposit+=$advance;
    }
    ticket_check(isset($result)&&$sum===$total&&$paid>0&&($paid===$sum||$paid===$deposit),'Los importes no coinciden con el cobro de la reserva.');
    return $result;
}
function ticket_action(PDO $db,array $req,string $actor): array {
    $ref=$req['ref']??null;$line=$req['line']??null;
    if(is_string($ref)&&str_starts_with($ref,'OF-'))return office_action($db,$req,$actor);
    ticket_check(is_string($ref)&&is_int($line)&&$line>=0,'Selecciona una excursión válida.');
    $save=$req['action']==='issueTicket';
    if($save)$db->beginTransaction();
    try{
        if($save)$db->exec('UPDATE td_lock SET seq=1-seq WHERE id=1');
        $b=ticket_query($db,"SELECT b.*,p.amount,p.total AS charged_total,p.mode,p.gateway,p.payment_id
            FROM bookings b JOIN td_payments p ON b.reference=p.reference
            WHERE b.reference=? AND b.status='confirmed' AND p.state='paid'",[$ref])->fetch(PDO::FETCH_ASSOC);
        $live=defined('TD_ADMIN_LIVE')&&TD_ADMIN_LIVE;
        ticket_check($b&&$b['reference']===$ref&&!empty($b['payment_id'])&&$b['source']===$b['gateway'].'-'.$b['mode']
            &&$b['currency']==='EUR'&&($live?$b['mode']==='live':in_array($b['mode'],['demo','test'],true))
            &&(int)round($b['deposit']*100)===(int)$b['amount']&&(int)round($b['total']*100)===(int)$b['charged_total'],
            'Solo puedes emitir un e-ticket para una reserva confirmada con pago comprobado.');
        $items=json_decode($b['items_json'],true,64,JSON_THROW_ON_ERROR);
        ticket_check(isset($items[$line]),'No se encuentra la excursión.');
        $item=$items[$line];
        $old=ticket_query($db,'SELECT * FROM td_tickets WHERE reference=? AND line_no=?',[$ref,$line])->fetch(PDO::FETCH_ASSOC);
        $doc=$old?json_decode($old['document'],true,32,JSON_THROW_ON_ERROR):
            ticket_amounts($items,$line,(int)$b['charged_total'],(int)$b['amount'])+[
                'reference'=>$ref,'demo'=>!$live,'customer'=>$b['customer_name'],'email'=>$b['customer_email'],'phone'=>$b['customer_phone'],
                'tour'=>$item['name'],'package'=>$item['pkgName'],'departure'=>$item['dateLabel'],'rates'=>array_merge($item['pax'],$item['extras']??[]),
                'manual'=>['locator'=>'','hotel'=>$b['hotel']??'','point'=>$b['pickup']??'','time'=>'','notes'=>'','language'=>strtoupper($b['lang']),'country'=>'']
            ];
        $rev=(int)($old['revision']??0);
        if(!$save)return ['document'=>$doc,'revision'=>$rev,'token'=>$old['token']??null];
        ticket_check(($req['revision']??null)===$rev,'El e-ticket ya ha cambiado. Vuelve a abrir la reserva.');
        $fields=[];
        foreach(['locator'=>70,'hotel'=>200,'point'=>240,'time'=>5,'notes'=>700,'language'=>45,'country'=>80] as $key=>$limit){
            $value=$req['manual'][$key]??'';
            ticket_check(is_string($value)&&mb_strlen($value)<=$limit&&!str_contains($value,"\0"),'Revisa los datos del e-ticket.');
            $fields[$key]=trim($value);
        }
        ticket_check($fields['locator']!=='','Indica el localizador del proveedor.');
        ticket_check($fields['time']===''||($fields['point']!==''&&preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D',$fields['time'])),'Revisa el punto y la hora de recogida.');
        if($old&&$fields===$doc['manual']){
            $db->commit();
            return ['document'=>$doc,'revision'=>$rev,'token'=>$old['token']];
        }
        $now=time();$token=bin2hex(random_bytes(24));
        $number=$old['number']??'ETD-'.gmdate('Ymd',$now).'-'.strtoupper(bin2hex(random_bytes(6)));
        $doc['manual']=$fields;$doc['number']=$number;
        $doc['date']=(new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone('Atlantic/Canary'))->format('d/m/Y');
        $params=[$number,$token,++$rev,$actor,$now,json_encode($doc,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE),$ref,$line];
        ticket_query($db,$old?'UPDATE td_tickets SET number=?,token=?,revision=?,actor=?,issued_at=?,document=? WHERE reference=? AND line_no=?'
            :'INSERT INTO td_tickets(number,token,revision,actor,issued_at,document,reference,line_no) VALUES(?,?,?,?,?,?,?,?)',$params);
        $db->commit();
        return ['document'=>$doc,'revision'=>$rev,'token'=>$token];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
// Only show the details required to compare a scanned PDF. No identity, booking reference or contact data.
function ticket_status(PDO $db,string $token): ?array {
    $row=ticket_query($db,"SELECT t.document,t.revision,b.status,p.state,o.reference AS office,o.cancelled_at
        FROM td_tickets t LEFT JOIN bookings b ON t.reference=b.reference LEFT JOIN td_payments p ON t.reference=p.reference
        LEFT JOIN td_office o ON t.reference=o.reference WHERE t.token=?",[$token])->fetch(PDO::FETCH_ASSOC);
    if(!$row)return null;
    $doc=json_decode($row['document'],true,32,JSON_THROW_ON_ERROR);
    $units=implode(' · ',array_map(fn($p)=>$p['qty'].' × '.$p['label'],$doc['rates']));
    $active=$row['office']?!$row['cancelled_at']:($row['status']==='confirmed'&&$row['state']==='paid');
    return ['active'=>$active,'revision'=>$row['revision'],'units'=>$units]
        +array_intersect_key($doc,array_flip(['number','tour','departure','demo']));
}
function ticket_verify(string $dir,$token): void {
    header('X-Robots-Tag: noindex, nofollow, noarchive');
    header('Content-Type: text/html; charset=utf-8');
    $info=null;
    if(is_string($token)&&preg_match('/^[a-f0-9]{48}$/D',$token)){
        try{
            $db=ledger_db($dir,false);
            if($db)$info=ticket_status($db,$token);
        }catch(Throwable $e){http_response_code(503);exit('Verification unavailable / Verificación no disponible');}
    }
    if(!$info)http_response_code(404);
    $ok=$info&&$info['active']&&!$info['demo'];
    $label=!$info?'Invalid or replaced / No válido o sustituido':(!$info['active']?'Cancelled / Cancelado':($info['demo']?'Demo · Not valid / Prueba sin validez':'Valid / Válido'));
    $e=fn($s)=>htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');
    echo '<!doctype html><html lang="es"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tickets Direct · E-ticket</title>
    <body style="background:#f4f6fb;font:16px/1.5 system-ui;color:#292361"><main style="max-width:460px;margin:9vh auto;padding:24px;border-radius:20px;text-align:center;background:white;overflow-wrap:anywhere">
    <img width="72" alt="Tickets Direct" src="/assets/brand/logo-round-96.webp"><h1 style="font-size:23px;color:'.($ok?'#137049':'#ab341d').'">'.$label.'</h1>';
    if($info)echo '<strong>'.$e($info['tour']).'</strong><p>'.$e($info['departure']).' · '.$e($info['units']).'</p><small>'.$e($info['number']).' · v'.$e($info['revision']).'</small>';
    echo '</main></body></html>';
    exit;
}
