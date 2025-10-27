<?php
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require __DIR__ . '/PHPMailer-6.9.1/src/Exception.php';
require __DIR__ . '/PHPMailer-6.9.1/src/PHPMailer.php';
require __DIR__ . '/PHPMailer-6.9.1/src/SMTP.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");

if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $recipients = json_decode($_POST['to'] ?? '[]', true);
    $subject = $_POST['subject'] ?? '';
    $body = $_POST['body'] ?? '';
    $file = $_FILES['attachment'] ?? null;

    $response = [];

    try {
        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = 'mail.homelandsatraining.co.za';
        $mail->SMTPAuth = true;
        $mail->Username = 'info@homelandsatraining.co.za';
        $mail->Password = 'Inspiration19945';
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
        $mail->Port = 465;

        $mail->setFrom('info@homelandsatraining.co.za', 'Shermitex Global Academy Mailer');
        foreach ($recipients as $email) {
            $mail->addAddress($email);
        }

        if ($file && $file['tmp_name']) {
            $mail->addAttachment($file['tmp_name'], $file['name']);
        }

        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body = nl2br(htmlspecialchars($body));

        $mail->send();
        $response['success'] = true;
    } catch (Exception $e) {
        $response['success'] = false;
        $response['error'] = $mail->ErrorInfo;
    }

    echo json_encode($response);
}
