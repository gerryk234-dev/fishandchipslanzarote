<?php
declare(strict_types=1);
// An office sale is a ticket, never a web booking, seat hold or gateway payment.
function office_schema(PDO $db,string $suffix):void {
    $db->exec("CREATE TABLE IF NOT EXISTS td_office (
        reference VARCHAR(32) PRIMARY KEY, created BIGINT NOT NULL, created_by VARCHAR(100) NOT NULL,
        cancelled_at BIGINT, cancelled_by VARCHAR(100), reason VARCHAR(500)
    )".$suffix);
}
function office_list(string $dir):array {
    $db=ledger_db($dir);
    if(!$db)return [];
    $rows=[];
    $sql='SELECT o.*,t.document FROM td_office o JOIN td_tickets t ON t.reference=o.reference AND t.line_no=0 ORDER BY o.created DESC,o.reference DESC';
    foreach($db->query($sql) as $row){
        $d=json_decode($row['document'],true,32,JSON_THROW_ON_ERROR);
        unset($row['document']);
        $rows[]=$row+['office'=>true,'status'=>$row['cancelled_at']?'cancelled':'confirmed',
            'receipt'=>$d['reference'],'seller'=>$d['seller'],'locator'=>$d['manual']['locator'],
            'customer_name'=>$d['customer'],'customer_email'=>$d['email'],'customer_phone'=>$d['phone'],
            'items'=>[['name'=>$d['tour'],'dateLabel'=>$d['departure']]],'total'=>$d['total']/100,'deposit'=>$d['paid']/100];
    }
    ticket_attach($db,$rows);
    return $rows;
}
function office_text(array $data,string $key,int $limit,bool $required=false):string {
    $v=$data[$key]??'';
    ticket_check(is_string($v)&&mb_strlen($v)<=$limit&&!str_contains($v,"\0"),'Revisa los campos del e-ticket.');
    $v=trim($v);
    ticket_check(!$required||$v!=='','Completa los campos obligatorios.');
    return $key==='notes'?$v:preg_replace('/[\x00-\x1f\x7f]+/',' ',$v);
}
function office_cents($value):int {
    ticket_check(is_string($value)&&preg_match('/^\d{1,6}(?:[.,]\d{1,2})?$/D',$value),'Introduce importes positivos con un máximo de dos decimales.');
    $parts=explode('.',str_replace(',','.',$value));
    return (int)$parts[0]*100+(int)str_pad($parts[1]??'',2,'0');
}
function office_document(array $in,string $ref):array {
    $manual=[];
    foreach(['locator'=>70,'hotel'=>200,'point'=>240,'time'=>5,'notes'=>700,'language'=>45,'country'=>80] as $key=>$limit)
        $manual[$key]=office_text($in,$key,$limit);
    $d=['office'=>true,'demo'=>!(defined('TD_ADMIN_LIVE')&&TD_ADMIN_LIVE),'manual'=>$manual];
    foreach(['customer'=>160,'tour'=>200,'email'=>190,'phone'=>60,'package'=>180,'seller'=>110,'reference'=>60,'lang'=>2,
        'issued'=>10,'day'=>10,'start'=>5] as $key=>$limit)
        $d[$key]=office_text($in,$key,$limit,in_array($key,['customer','tour','issued','day','lang'],true));
    if($d['reference']==='')$d['reference']='OF-'.strtoupper(substr($ref,3,10));
    ticket_check($d['email']===''||filter_var($d['email'],FILTER_VALIDATE_EMAIL),'Revisa el correo electrónico.');
    ticket_check(in_array($d['lang'],['en','es','de','it','fr'],true),'Revisa el idioma de envío.');
    foreach([$d['issued'],$d['day']] as $v){
        $date=DateTimeImmutable::createFromFormat('!Y-m-d',$v);
        ticket_check($date&&$date->format('Y-m-d')===$v&&$v>='1900-01-01','Revisa las fechas del e-ticket.');
    }
    foreach([$d['start'],$manual['time']] as $v)ticket_check($v===''||preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D',$v),'Revisa las horas.');
    $d['date']=implode('/',array_reverse(explode('-',$d['issued'])));
    $d['departure']=trim($d['day'].' '.$d['start']);
    $rates=$in['rates']??null;
    ticket_check(is_array($rates)&&count($rates)>=1&&count($rates)<=30,'Añade entre 1 y 30 tarifas o servicios.');
    $sum=0;
    foreach($rates as $r){
        ticket_check(is_array($r)&&is_int($r['qty']??null)&&$r['qty']>0&&$r['qty']<=999,'Revisa el número de unidades.');
        $price=office_cents($r['price']??null);
        $sum+=$price*$r['qty'];
        $d['rates'][]=['label'=>office_text($r,'label',90,true),'qty'=>$r['qty'],'price'=>$price/100];
    }
    $d['discount']=office_cents($in['discount']??'0');
    $d['paid']=office_cents($in['paid']??'0');
    $d['total']=$sum-$d['discount'];
    ticket_check($d['total']>=0&&$d['total']<=99999999&&$d['paid']<=$d['total'],'El descuento o el importe cobrado no cuadra con el total.');
    return $d;
}
function office_action(PDO $db,array $req,string $actor):array {
    $ref=$req['ref']??null;
    $action=$req['action']??'';
    ticket_check(is_string($ref)&&preg_match('/^OF-[a-f0-9]{24}$/D',$ref)&&($req['line']??0)===0,'Referencia de oficina no válida.');
    $read=$action==='ticket';
    ticket_check($read||in_array($action,['officeSave','officeCancel'],true),'Esta operación solo está disponible para ventas de oficina.');
    if(!$read)$db->beginTransaction();
    try{
        if(!$read)$db->exec('UPDATE td_lock SET seq=1-seq WHERE id=1');
        $old=ticket_query($db,'SELECT t.*,o.cancelled_at FROM td_office o JOIN td_tickets t ON t.reference=o.reference AND t.line_no=0 WHERE o.reference=?',[$ref])->fetch(PDO::FETCH_ASSOC);
        ticket_check(!$old||!$old['cancelled_at'],'El e-ticket de oficina está anulado.');
        $rev=(int)($old['revision']??0);
        if($read){
            ticket_check((bool)$old,'No se encuentra el e-ticket de oficina.');
            return ['document'=>json_decode($old['document'],true,32,JSON_THROW_ON_ERROR),'revision'=>$rev,'token'=>$old['token']];
        }
        ticket_check(($req['revision']??null)===$rev,'El billete ha cambiado o ya se ha creado. Actualiza el historial.');
        $now=time();
        if($action==='officeCancel'){
            ticket_check((bool)$old,'No se encuentra el e-ticket de oficina.');
            $reason=office_text($req,'reason',500,true);
            ticket_query($db,'UPDATE td_office SET cancelled_at=?,cancelled_by=?,reason=? WHERE reference=?',[$now,$actor,$reason,$ref]);
            $db->commit();
            return ['cancelled'=>true];
        }
        ticket_check(is_array($req['data']??null),'Faltan datos de la venta.');
        $d=office_document($req['data'],$ref);
        $d['number']=$old['number']??'ETD-'.gmdate('Ymd',$now).'-'.strtoupper(bin2hex(random_bytes(6)));
        $json=json_encode($d,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
        if($old&&$old['document']===$json){
            $db->commit();
            return ['document'=>$d,'revision'=>$rev,'token'=>$old['token']];
        }
        if(!$old)ticket_query($db,'INSERT INTO td_office(reference,created,created_by) VALUES(?,?,?)',[$ref,$now,$actor]);
        $token=bin2hex(random_bytes(24));
        $params=[$d['number'],$token,++$rev,$actor,$now,$json,$ref,0];
        ticket_query($db,$old?'UPDATE td_tickets SET number=?,token=?,revision=?,actor=?,issued_at=?,document=? WHERE reference=? AND line_no=?'
            :'INSERT INTO td_tickets(number,token,revision,actor,issued_at,document,reference,line_no) VALUES(?,?,?,?,?,?,?,?)',$params);
        $db->commit();
        return ['document'=>$d,'revision'=>$rev,'token'=>$token];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
