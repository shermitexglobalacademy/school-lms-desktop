<?php
require __DIR__ . '/vendor/autoload.php'; // adjust path if necessary
use Kreait\Firebase\Factory;

header('Content-Type: application/json');

// Get group (teachers, employees, parents)
$group = isset($_GET['group']) ? strtolower($_GET['group']) : '';
$emails = [];

try {
    // Initialize Firebase
    $factory = (new Factory)->withServiceAccount(__DIR__ . '/firebase_credentials.json');
    $firestore = $factory->createFirestore();
    $db = $firestore->database();

    if ($group === 'teachers' || $group === 'employees') {
        $snapshot = $db->collection($group)->documents();

        foreach ($snapshot as $doc) {
            $data = $doc->data();
            $email = $data['personalDetails']['email'] ?? null;
            if ($email) {
                $emails[] = $email;
            }
        }

    } elseif ($group === 'parents') {
        $snapshot = $db->collection('students')->documents();

        foreach ($snapshot as $doc) {
            $data = $doc->data();
            $p1 = $data['parent1']['email'] ?? null;
            $p2 = $data['parent2']['email'] ?? null;
            if ($p1) $emails[] = $p1;
            if ($p2) $emails[] = $p2;
        }
    }

    echo json_encode(['emails' => $emails]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to fetch emails: ' . $e->getMessage()]);
}
