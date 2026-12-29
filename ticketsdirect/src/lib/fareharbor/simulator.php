<?php
declare(strict_types=1);

namespace TicketsDirect\FareHarbor;

use DateTimeImmutable;
use DateTimeZone;
use DomainException;
use PDO;
use Throwable;

// Private sandbox only. No transport, credentials, payment services or public booking tables.
function check(bool $ok, string $message='Revisa los datos de la simulación.'): void {
    if (!$ok) throw new DomainException($message);
}
function number($value, int $min, int $max): int {
    check(is_int($value) && $value >= $min && $value <= $max);
    return $value;
}
function token($value): string {
    check(is_string($value) && preg_match('/^[a-zA-Z0-9_-]{1,60}$/D',$value)===1);
    return $value;
}
function canary(int $now): DateTimeImmutable {
    return (new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone('Atlantic/Canary'));
}
function catalogue(): array {
    $dir=dirname(__DIR__,2).'/data/';
    $raw=json_decode(file_get_contents($dir.'catalog.json'),true,128,JSON_THROW_ON_ERROR);
    $out=[];
    foreach($raw['trips'] as $trip){
        foreach($trip['price']['packages']??[] as $p)$out[$trip['id'].':'.$p['id']]=$trip['name']['es'] ?: $trip['name']['en'];
    }
    if(is_file($dir.'management.json')){
        $panel=json_decode(file_get_contents($dir.'management.json'),true,128,JSON_THROW_ON_ERROR);
        foreach($panel['newTrips']??[] as $t)$out[$t['id'].':'.$t['id']]=$t['es'];
    }
    return $out;
}
function initial(): array {
    $links=[];
    $catalogue=catalogue();
    foreach([
        [4370,6854,'demo-tierra',101,5900,4900,12,[1,2,4,5,6],['09:00','14:30']],
        [4472,4473,'demo-mar',201,7400,4500,18,[1,3,5,7],['10:00']],
        [4627,4628,'demo-tierra',102,7200,5200,2,[2,4,6],['09:30','15:00']]
    ] as [$trip,$pkg,$supplier,$item,$adult,$child,$capacity,$days,$hours]){
        $id="$trip:$pkg";
        if(!isset($catalogue[$id]))continue;
        $links[$id]=compact('id','trip','pkg','supplier','item','adult','child','capacity','days','hours')+
            ['title'=>$catalogue[$id],'markup'=>0,'active'=>true,'rev'=>1];
    }
    return ['providers'=>['demo-tierra'=>'Rutas terrestres · Demo','demo-mar'=>'Excursiones marítimas · Demo'],
        'links'=>$links,'auto'=>true,'offline'=>false,'attempt'=>0,'sync'=>0,'cache'=>[],'external'=>[],'events'=>[]];
}
function logEvent(array &$s,int $now,string $message,bool $issue=false): void {
    array_unshift($s['events'],['time'=>$now,'text'=>$message,'issue'=>$issue]);
    $s['events']=array_slice($s['events'],0,100);
}
function editLink(array &$s,array $r,int $now,array $orders): string {
    $trip=number($r['trip']??null,1,PHP_INT_MAX);
    $pkg=number($r['pkg']??null,1,PHP_INT_MAX);
    $id="$trip:$pkg";
    $title=catalogue()[$id]??null;
    check((bool)$title,'Elige una modalidad principal del catálogo.');
    $old=$s['links'][$id]??null;
    check(($old['rev']??0)===($r['rev']??null),'Ya hay una vinculación o ha cambiado. Actualiza el panel.');
    $supplier=token($r['supplier']??null);
    check(isset($s['providers'][$supplier]),'Proveedor desconocido.');
    $item=number($r['item']??null,1,999999999);
    foreach($s['links'] as $link){
        check($link['id']===$id || $link['supplier']!==$supplier || $link['item']!==$item,
            'Ese producto ya está vinculado. Cada inventario debe tener una única conexión.');
    }
    $adult=number($r['adult']??null,1,10000000);
    $child=number($r['child']??null,0,10000000);
    $capacity=number($r['capacity']??null,1,5000);
    $markup=number($r['markup']??null,0,100);
    $days=$r['days']??null;
    $hours=$r['hours']??null;
    check(is_array($days)&&count($days)>0&&count($days)<=7&&is_array($hours)&&count($hours)>0&&count($hours)<=12,'Selecciona días de salida y entre uno y doce horarios.');
    foreach($days as $d)number($d,1,7);
    foreach($hours as $h)check(is_string($h)&&preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D',$h)===1,'Usa horas como 09:00, 14:30.');
    check(count(array_unique($days))===count($days)&&count(array_unique($hours))===count($hours),'Hay días u horas duplicados.');
    sort($days);sort($hours);
    $config=compact('id','trip','pkg','title','supplier','item','adult','child','capacity','markup','days','hours');
    $inUse=false;
    foreach($orders as $o)if($o['link']===$id&&$o['state']==='confirmed')$inUse=true;
    if($inUse)foreach(['supplier','item','capacity','hours','days'] as $k){
        check($config[$k]===$old[$k],'Cancela primero las pruebas confirmadas de esta modalidad para cambiar proveedor, producto, horario o cupo.');
    }
    if($old&&($old['supplier']!==$supplier||$old['item']!==$item))unset($s['external'][$id]);
    $s['links'][$id]=$config+['rev'=>($old['rev']??0)+1,'active'=>$old['active']??true];
    logEvent($s,$now,'Vinculación guardada · '.$title.' · '.$supplier.' #'.$item);
    return $id;
}

// The simulator returns a provider-side view, independently of the last downloaded calendar.
// A future API adapter must also create/cancel bookings remotely and reconcile ambiguous responses.
final class DemoProvider {
    public function inventory(array $link,array $sold,array $external,int $now): array {
        $base=canary($now);
        $slots=[];
        for($n=1;$n<=14;$n++){
            $date=$base->modify("+$n days");
            if(!in_array((int)$date->format('N'),$link['days'],true))continue;
            foreach($link['hours'] as $hour){
                $key=$date->format('Y-m-d').' '.$hour;
                $used=$sold[$key]??0;
                $other=$external[$key]??0;
                $price=static fn(int $amount)=>(int)round($amount*(100+$link['markup'])/100);
                $slots[$key]=['adult'=>$price($link['adult']),'child'=>$price($link['child']),
                    'available'=>max(0,$link['capacity']-$used-$other),'booked'=>$used,'other'=>$other];
            }
        }
        return $slots;
    }
}
function occupied(array $orders): array {
    $sold=[];
    foreach($orders as $o){
        if($o['state']!=='confirmed')continue;
        $key=$o['slot'];$id=$o['link'];
        $sold[$id][$key]=($sold[$id][$key]??0)+$o['adults']+$o['children'];
    }
    return $sold;
}
function syncInventory(array &$s,array $orders,int $now,string $reason): void {
    $s['attempt']=$now;
    if($s['offline']){
        logEvent($s,$now,'Proveedor sin respuesta. Pruebas de reserva bloqueadas.',true);
        return;
    }
    $sold=occupied($orders);
    $provider=new DemoProvider();
    $s['cache']=[];
    $total=0;
    foreach($s['links'] as $id=>$link){
        if(!$link['active'])continue;
        $slots=$provider->inventory($link,$sold[$id]??[],$s['external'][$id]??[],$now);
        $s['cache'][$id]=$slots;
        $total+=count($slots);
    }
    foreach($s['external'] as $id=>$rows){
        foreach($rows as $slot=>$v)if(substr($slot,0,10)<=canary($now)->format('Y-m-d'))unset($s['external'][$id][$slot]);
    }
    $s['sync']=$now;
    logEvent($s,$now,$reason.' · '.$total.' salidas actualizadas');
}
function booking(PDO $db,array &$s,array $r,array $orders,int $now): array {
    $nonce=token($r['nonce']??null);
    check(strlen($nonce)>=16);
    $id=$r['id']??null;$slot=$r['slot']??null;
    check(is_string($id)&&is_string($slot));
    $adults=number($r['adults']??null,1,100);
    $children=number($r['children']??null,0,100);
    $gateway=$r['gateway']??null;
    $scenario=$r['scenario']??null;
    check(in_array($gateway,['Stripe','PayPal'],true)&&in_array($scenario,['normal','race','decline'],true));
    $quote=number($r['total']??null,1,PHP_INT_MAX);
    $supplier=token($r['supplier']??null);
    $item=number($r['item']??null,1,999999999);
    $payload=compact('supplier','item','id','slot','adults','children','quote','gateway','scenario');
    $prior=$db->prepare('SELECT payload,result FROM attempts WHERE nonce=?');
    $prior->execute([$nonce]);
    if($previous=$prior->fetch(PDO::FETCH_ASSOC)){
        check($previous['payload']===json_encode($payload),'Identificador de prueba ya utilizado.');
        $result=json_decode($previous['result'],true);
        $order=$orders[$result['ref']];
        if($order['state']==='cancelled'){
            $result['ok']=false;$result['message']=$order['message'];
        }
        return $result+['repeated'=>true];
    }
    $link=$s['links'][$id]??null;
    check($link&&$link['active'],'La vinculación está en pausa o no existe.');
    check($supplier===$link['supplier']&&$item===$link['item'],'El producto ha cambiado. Sincroniza antes de continuar.');
    check(!$s['offline'],'El proveedor no responde. No se ha autorizado ningún pago.');
    $provider=new DemoProvider();
    $sold=occupied($orders)[$id]??[];
    $rows=$provider->inventory($link,$sold,$s['external'][$id]??[],$now);
    check(isset($rows[$slot]),'La salida ya no está disponible.');
    $current=$rows[$slot];
    $total=$current['adult']*$adults+$current['child']*$children;
    $qty=$adults+$children;
    $ref='FH-SIM-'.strtoupper(bin2hex(random_bytes(5)));
    $state='rejected';$payment='Sin autorización';$locator=null;
    if($total!==$quote){
        $message='El precio ha cambiado. Revisa el nuevo importe antes de repetir la prueba.';
    }elseif($qty>$current['available']){
        $message='Plazas insuficientes al validar. No se ha iniciado el pago.';
    }else{
        // Authorization alone does not reserve a place. Check again at the actual allocation.
        $payment='Autorización anulada';
        if($scenario==='race'){
            $s['external'][$id][$slot]=$current['available']+$current['other'];
        }
        $final=$provider->inventory($link,$sold,$s['external'][$id]??[],$now)[$slot];
        if($qty>$final['available']){
            $message='Otro canal vendió las últimas plazas. Se anuló la autorización sin cobrar.';
        }else{
            $locator='DEMO-'.strtoupper(bin2hex(random_bytes(4)));
            if($scenario==='decline'){
                $state='reversed';
                $message='Cobro rechazado. Reserva del proveedor anulada y plazas liberadas.';
            }else{
                $state='confirmed';$payment='Cobro simulado';
                $message='Reserva de prueba confirmada. Localizador '.$locator;
            }
        }
    }
    $order=compact('ref','slot','adults','children','total','gateway','state','payment','locator','message')+
        ['link'=>$id,'title'=>$link['title'],'supplier'=>$link['supplier'],'item'=>$link['item'],'created'=>$now];
    $db->prepare('INSERT INTO orders(ref,body) VALUES(?,?)')->execute([$ref,json_encode($order,JSON_THROW_ON_ERROR)]);
    $result=['message'=>$message,'ref'=>$ref,'ok'=>$state==='confirmed'];
    $db->prepare('INSERT INTO attempts VALUES(?,?,?)')->execute([$nonce,json_encode($payload),json_encode($result,JSON_THROW_ON_ERROR)]);
    logEvent($s,$now,$ref.' · '.$message,$state!=='confirmed');
    return $result;
}

// BEGIN IMMEDIATE serializes two checkouts competing for the same final seats, including across sessions.
function run(string $dir,array $r,?int $now=null): array {
    $now??=time();
    $op=$r['op']??'view';
    check(in_array($op,['view','sync','provider','save','toggle','auto','offline','release','book','cancel'],true),'Operación de simulación desconocida.');
    check(!array_diff(array_keys($r),['action','op','name','code','trip','pkg','supplier','item','adult','child','capacity','markup','days','hours','rev','id','value','slot','nonce','adults','children','total','gateway','scenario','ref']),'Solo se admiten datos de prueba. No se aceptan credenciales.');
    $db=new PDO('sqlite:'.$dir.'/fareharbor-demo.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout=5000');
    $db->exec('BEGIN IMMEDIATE');
    try{
        $db->exec('CREATE TABLE IF NOT EXISTS simulation(id INTEGER PRIMARY KEY, body TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS orders(ref TEXT PRIMARY KEY, body TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS attempts(nonce TEXT PRIMARY KEY, payload TEXT NOT NULL, result TEXT NOT NULL)');
        $raw=$db->query('SELECT body FROM simulation WHERE id=1')->fetchColumn();
        $s=$raw===false?initial():json_decode($raw,true,128,JSON_THROW_ON_ERROR);
        $getOrders=static function()use($db){
            $rows=[];
            foreach($db->query('SELECT ref,body FROM orders ORDER BY rowid DESC') as $row){
                $rows[$row['ref']]=json_decode($row['body'],true,32,JSON_THROW_ON_ERROR);
            }
            return $rows;
        };
        $orders=$getOrders();
        $result=null;$reason=null;$id=$r['id']??'';
        check(is_string($id));
        switch($op){
            case 'view':
                if(!$s['sync']||($s['auto']&&$now-$s['attempt']>=300))$reason='Sincronización automática';
                break;
            case 'sync': $reason='Sincronización manual';break;
            case 'provider':
                $name=$r['name']??null;$code=strtolower(token($r['code']??null));
                check(is_string($name)&&trim($name)!==''&&mb_strlen($name)<=70&&!preg_match('/[<>\x00-\x1f]/',$name),'Nombre de proveedor no válido.');
                check(!isset($s['providers'][$code])&&preg_match('/^[a-z]/',$code),'Usa otro identificador con letras para el proveedor.');
                $s['providers'][$code]=trim($name);
                logEvent($s,$now,'Proveedor de prueba añadido · '.$code);
                break;
            case 'save':
                check(!$s['offline'],'Restablece la conexión simulada antes de guardar.');
                $id=editLink($s,$r,$now,$orders);
                $reason='Configuración actualizada';
                break;
            case 'toggle':
                check(!$s['offline'],'Restablece la conexión simulada antes de cambiar la vinculación.');
                check(isset($s['links'][$id])&&is_bool($r['value']??null));
                check($s['links'][$id]['rev']===($r['rev']??null),'Vinculación modificada. Actualiza la página.');
                $s['links'][$id]['active']=$r['value'];
                $s['links'][$id]['rev']++;
                unset($s['cache'][$id]);
                $reason=($r['value']?'Reanudada':'Pausada').' · '.$s['links'][$id]['title'];
                break;
            case 'auto':case 'offline':
                check(is_bool($r['value']??null));
                $s[$op]=$r['value'];
                if($op==='offline')$reason='Proveedor recuperado';
                else logEvent($s,$now,'Actualización automática '.($r['value']?'activada':'en pausa'));
                break;
            case 'release':
                check(!$s['offline'],'Restablece la conexión simulada antes de deshacer la venta.');
                check(is_string($r['slot']??null)&&isset($s['external'][$id][$r['slot']]));
                unset($s['external'][$id][$r['slot']]);
                $reason='Venta externa de prueba retirada';
                break;
            case 'book':
                $result=booking($db,$s,$r,$orders,$now);
                if(empty($result['repeated']))$reason='Revisión de cupos';
                break;
            case 'cancel':
                $ref=token($r['ref']??null);
                $order=$orders[$ref]??null;
                check($order&&$order['state']==='confirmed','La prueba ya está cancelada o no está confirmada.');
                check(!$s['offline'],'Recupera primero la conexión simulada. La reserva sigue confirmada.');
                $order['state']='cancelled';$order['payment']='Reembolso simulado';
                $order['message']='Cancelada con devolución íntegra simulada.';
                $db->prepare('UPDATE orders SET body=? WHERE ref=?')->execute([json_encode($order,JSON_THROW_ON_ERROR),$ref]);
                $reason='Cancelación y devolución · '.$ref;
                break;
        }
        if(in_array($op,['cancel','book'],true))$orders=$getOrders();
        if($reason)syncInventory($s,$orders,$now,$reason);
        $body=json_encode($s,JSON_THROW_ON_ERROR);
        if($body!==$raw)$db->prepare('INSERT OR REPLACE INTO simulation VALUES(1,?)')->execute([$body]);
        $db->exec('COMMIT');
        unset($s['external']);
        return $s+['mode'=>'simulation','orders'=>array_values($orders),'now'=>$now,'result'=>$result,'selected'=>$id];
    }catch(Throwable $e){
        $db->exec('ROLLBACK');
        throw $e;
    }
}
