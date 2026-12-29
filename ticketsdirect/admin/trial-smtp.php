<?php
declare(strict_types=1);
// Only the authenticated administrator of the preview fixture can initialise its sender.
const TRIAL_SENDER='info@excursionsticketsdirect.com';
const TRIAL_HOST='mail.excursionsticketsdirect.com';
function trial_smtp_session(?string $password,?array $mime=null):string {
    if(!delivery_preview())return 'smtp_off';
    $state='smtp_connect';
    $smtp=null;
    try{
        if(!class_exists(\PHPMailer\PHPMailer\SMTP::class,false)){
            require_once __DIR__.'/vendor/phpmailer/phpmailer/src/Exception.php';
            require_once __DIR__.'/vendor/phpmailer/phpmailer/src/PHPMailer.php';
            require_once __DIR__.'/vendor/phpmailer/phpmailer/src/SMTP.php';
        }
        $smtp=new \PHPMailer\PHPMailer\SMTP();
        $smtp->Timeout=12;
        $smtp->Timelimit=15;
        if(!$smtp->connect('ssl://'.TRIAL_HOST,465,10,['ssl'=>['verify_peer'=>true,'verify_peer_name'=>true,'peer_name'=>TRIAL_HOST]])
            ||!$smtp->hello($_SERVER['HTTP_HOST']))return $state;
        if($password===null)return 'connected';
        $state='smtp_login';
        if(!$smtp->authenticate(TRIAL_SENDER,$password))return $state;
        if(!$mime)return 'verified';
        $state='smtp_rejected';
        if(!$smtp->mail(TRIAL_SENDER)||!$smtp->recipient($mime['to']))return $state;
        $headers='Date: '.date(DATE_RFC2822)."\r\nMessage-ID: <".bin2hex(random_bytes(16)).'@excursionsticketsdirect.com>'.
            "\r\nTo: ".$mime['to']."\r\nSubject: ".$mime['subject']."\r\n".$mime['headers'];
        // A timeout after DATA is ambiguous. Do not retry automatically.
        $state='smtp_unknown';
        if($smtp->data($headers."\r\n\r\n".$mime['body']))return 'smtp_ok';
        if(preg_match('/^[45]\d\d/',(string)$smtp->getLastReply()))return 'smtp_rejected';
    }catch(Throwable $e){
        // Never expose protocol transcripts or credentials.
    }finally{
        if($smtp){try{$smtp->close();}catch(Throwable $e){}}
    }
    return $state;
}
function trial_smtp_setup(PDO $db,string $dir,string $actor,array $req):array {
    ticket_check(delivery_preview()&&$db->getAttribute(PDO::ATTR_DRIVER_NAME)==='sqlite'
        &&ticket_query($db,'SELECT 1 FROM td_personal_test WHERE id=1 AND actor=?',[$actor])->fetchColumn(),'Prueba personal no disponible.');
    $file=$dir.'/ticket-test-smtp.key';
    $exists=is_file($file);
    $pass=$exists?file_get_contents($file):($req['secret']??null);
    ticket_check($pass===null||(is_string($pass)&&$pass!==''&&strlen($pass)<=1024),'Revisa la configuración SMTP.');
    $state=trial_smtp_session($pass);
    if(!$exists&&$state==='verified'){
        $fp=fopen($file,'xb');
        if(!$fp)throw new RuntimeException('SMTP configuration unavailable');
        $ok=chmod($file,0600)&&fwrite($fp,$pass)===strlen($pass);
        fclose($fp);
        if(!$ok){unlink($file);throw new RuntimeException('SMTP configuration unavailable');}
        $exists=true;
    }
    return ['configured'=>$exists,'state'=>$state];
}
