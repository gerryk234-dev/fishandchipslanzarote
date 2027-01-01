<?php
declare(strict_types=1);
namespace TD\Archive;

// Private SQLite store, separate from both payment and booking ledgers.
const PACKS = [
    5759 => ['La Graciosa Catamaran Cruise','Crucero en catamarán a La Graciosa'],
    5761 => ['Short Caves','Excursión corta a las cuevas'],
    5668 => ['Grand Tour','Gran tour de Lanzarote'],
    5766 => ['Lobos Island and Dolphins','Isla de Lobos y delfines'],
    5780 => ['Sunset and Dolphins Cruise','Crucero al atardecer y delfines'],
    5793 => ['Sunset and Dolphins Cruise','Crucero al atardecer y delfines'],
    5789 => ['Short Volcanoes Tour','Excursión corta a los volcanes'],
];

function check(bool $ok, string $message='Revisa el registro y sus fechas.'): void {
    if (!$ok) throw new \DomainException($message);
}
function connect(string $dir, bool $live, bool $create=false): ?\PDO {
    $file=($dir===':memory:'&&!$live)?':memory:':$dir.($live?'/previous-live.sqlite':'/previous-demo.sqlite');
    if (!is_file($file) && !$create) return null;
    umask(0077);
    $db=new \PDO('sqlite:'.$file,null,null,[
        \PDO::ATTR_ERRMODE=>\PDO::ERRMODE_EXCEPTION,
        \PDO::ATTR_DEFAULT_FETCH_MODE=>\PDO::FETCH_ASSOC
    ]);
    $db->exec('PRAGMA busy_timeout=5000');
    if ($create) $db->exec('CREATE TABLE IF NOT EXISTS archive (
        id INTEGER PRIMARY KEY, number TEXT NOT NULL, booking TEXT NOT NULL, reference TEXT NOT NULL,
        title TEXT NOT NULL, revision INTEGER NOT NULL, cancelled INTEGER NOT NULL,
        digest TEXT NOT NULL, pdf BLOB, pack INTEGER, first_day TEXT, days TEXT,
        token_hash TEXT UNIQUE, expires INTEGER, selected TEXT, requested_at TEXT
    )');
    if ($create) $db->exec("CREATE UNIQUE INDEX IF NOT EXISTS pack_assignment ON archive(booking,pack)
        WHERE cancelled=0 AND pack IS NOT NULL AND booking<>''");
    return $db;
}
function query(\PDO $db,string $sql,array $args=[]): \PDOStatement {
    $q=$db->prepare($sql);$q->execute($args);return $q;
}
function today(): string {
    return (new \DateTimeImmutable('now',new \DateTimeZone('Atlantic/Canary')))->format('Y-m-d');
}
function validDay(string $day): bool {
    return preg_match('/^\d{4}-\d\d-\d\d$/D',$day)===1 &&
        \DateTimeImmutable::createFromFormat('!Y-m-d',$day)?->format('Y-m-d')===$day;
}
function offer(int $pack,string $first,array $days): array {
    check(isset(PACKS[$pack]) && validDay($first) && count($days)>0 && count($days)<=90);
    $start=new \DateTimeImmutable($first);
    foreach ($days as $day) {
        check(is_string($day) && validDay($day) && $day>$first);
        if ($pack===5793) check(in_array($start->format('N'),['1','4'],true)
            && $day===$start->modify('+2 days')->format('Y-m-d'));
    }
    sort($days);
    return array_values(array_unique($days));
}

// Import a verified, complete history row and the original PDF, never regenerate it.
// An identical revision is idempotent. Cancellation takes precedence over delivery status.
function store(\PDO $db,array $r,?string $pdf): void {
    foreach (['id','revision'] as $k) check(is_int($r[$k]??null)&&$r[$k]>0);
    foreach (['ticket_number','trip_title','booking_id','external_reference'] as $k) {
        $v=$r[$k]??'';
        check((is_string($v)||is_int($v))&&strlen((string)$v)<=320);
        $r[$k]=trim((string)$v);
    }
    // A verified pack may precede the issue of an e-ticket. Keep those IDs separate.
    $bookingOnly=($r['kind']??'ticket')==='pack';
    check(in_array($r['kind']??'ticket',['pack','ticket'],true));
    $states=$bookingOnly?['verified','cancelled']:['generated','updated','sent','mail_failed','cancelled'];
    check(is_bool($r['cancelled']??null) && in_array($r['status']??'', $states,true));
    $cancelled=$r['cancelled']||$r['status']==='cancelled';
    if ($bookingOnly) {
        check($pdf===null && ($cancelled||isset($r['second'])) && !empty($r['booking_id']));
        $r['ticket_number']='PACK-'.$r['id'];
        $r['id']=-$r['id'];
    }
    check($r['ticket_number']!==''&&$r['trip_title']!=='');
    if ($r['booking_id']==='0') $r['booking_id']='';
    $pack=null;$first=null;$days=[];
    if (!$cancelled) {
        if (!$bookingOnly) check(is_string($pdf)&&str_starts_with($pdf,'%PDF-') && str_contains(substr($pdf,-1024),'%%EOF')
            && strlen($pdf)<=12582912 && hash_equals(hash('sha256',$pdf),$r['sha256']??''),'PDF ausente o distinto del original.');
        if (isset($r['second'])) {
            $s=$r['second'];$pack=$s['pack'];$first=$s['first'];
            $days=offer($pack,$first,$s['dates']);
        }
    } else $pdf=null;
    $args=[$r['id'],$r['ticket_number'],$r['booking_id'],$r['external_reference'],$r['trip_title'],
        $r['revision'],(int)$cancelled,$pack,$first,json_encode($days,JSON_THROW_ON_ERROR)];
    $digest=hash('sha256',json_encode($args,JSON_THROW_ON_ERROR).hash('sha256',$pdf??''));
    $old=query($db,'SELECT number,booking,revision,cancelled,digest,selected FROM archive WHERE id=?',[$r['id']])->fetch();
    if ($old) {
        if (hash_equals($old['digest'],$digest)) return;
        check($old['number']===$r['ticket_number']&&$old['booking']===$r['booking_id']
            && ($r['revision']>$old['revision']||($cancelled&&$r['revision']===$old['revision']))
            && ($cancelled||(!$old['cancelled']&&!$old['selected'])),'Conflicto de identidad, revisión o fecha ya solicitada.');
    }
    $q=$db->prepare('INSERT INTO archive(id,number,booking,reference,title,revision,cancelled,pack,first_day,days,digest,pdf)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET reference=excluded.reference,title=excluded.title,
        revision=excluded.revision,cancelled=excluded.cancelled,pack=excluded.pack,first_day=excluded.first_day,
        days=excluded.days,digest=excluded.digest,pdf=excluded.pdf,token_hash=NULL,expires=NULL');
    foreach ($args as $i=>$arg) $q->bindValue($i+1,$arg);
    $q->bindValue(11,$digest);
    $q->bindValue(12,$pdf,$pdf===null?\PDO::PARAM_NULL:\PDO::PARAM_LOB);
    $q->execute();
}
function issue(\PDO $db,int $id,int $revision): string {
    $key=bin2hex(random_bytes(32));
    $row=query($db,'SELECT days FROM archive WHERE id=?',[$id])->fetch();
    check($row&&available($row)!==[],'No quedan opciones de fecha vigentes.');
    $q=query($db,'UPDATE archive SET token_hash=?, expires=? WHERE id=? AND revision=?
        AND cancelled=0 AND pack IS NOT NULL AND selected IS NULL',
        [hash('sha256',$key),time()+72*3600,$id,$revision]);
    check($q->rowCount()===1,'La reserva ya ha cambiado. Vuelve a buscarla.');
    return $key;
}
function available(array $row): array {
    $today=today();
    return array_values(array_filter(json_decode($row['days'],true),fn($d)=>$d>$today));
}
function choose(\PDO $db,string $key,?string $day): array {
    $hash=hash('sha256',$key);
    $find=fn()=>query($db,'SELECT id,pack,first_day,days,selected FROM archive
        WHERE token_hash=? AND cancelled=0 AND expires>?',[$hash,time()])->fetch();
    $row=$find();
    check((bool)$row,'invalid');
    $days=available($row);
    check($days||$row['selected'],'invalid');
    if ($day!==null && $row['selected']!==$day) {
        check(!$row['selected']&&in_array($day,$days,true),'conflict');
        query($db,"UPDATE archive SET selected=?,requested_at=datetime('now')
            WHERE token_hash=? AND expires>? AND cancelled=0 AND selected IS NULL",[$day,$hash,time()]);
        $row=$find();
        check($row&&$row['selected']===$day,'conflict');
    }
    return ['tour'=>PACKS[$row['pack']],'first'=>$row['first_day'],
        'dates'=>$row['selected']?[]:$days,'selected'=>$row['selected']];
}
function customer(string $dir,bool $live,string $origin): never {
    header('Content-Type: application/json');
    header('X-Robots-Tag: noindex, nofollow');
    if ($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_ORIGIN']??'')!==$origin
        ||($_SERVER['CONTENT_TYPE']??'')!=='application/json') {http_response_code(403);exit('{}');}
    try {
        $input=json_decode(file_get_contents('php://input',false,null,0,513),true,4);
        $key=$input['key']??null;
        check(is_string($key)&&preg_match('/^[0-9a-f]{64}$/D',$key)===1,'invalid');
        check(array_key_exists('date',$input)&&($input['date']===null||is_string($input['date'])),'invalid');
        $db=connect($dir,$live);
        check((bool)$db,'invalid');
        echo json_encode(['demo'=>!$live]+choose($db,$key,$input['date']),JSON_THROW_ON_ERROR);
    } catch (\DomainException $e) {
        http_response_code($e->getMessage()==='conflict'?409:404);echo '{}';
    } catch (\Throwable) {http_response_code(503);echo '{}';}
    exit;
}
