<?php
/**
 * SafeCity AI - Support Existing Duplicate Complaint
 * POST /php/support_complaint.php
 */
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/auth.php';

header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Method not allowed.', 405);

$user = requireAuth();
$raw = file_get_contents('php://input');
$body = json_decode($raw, true) ?? $_POST;
$code = cleanInput($body['complaint_code'] ?? '');
if (!$code) jsonError('Complaint code required.', 422);

try {
    $db = getDB();
    $stmt = $db->prepare('SELECT * FROM complaints WHERE UPPER(complaint_code) = UPPER(?)');
    $stmt->execute([$code]);
    $c = $stmt->fetch();
    if (!$c) jsonError('Complaint not found.', 404);

    $supporters = json_decode($c['supporters_json'] ?? '[]', true);
    if (!is_array($supporters)) $supporters = [];
    $key = strtolower(trim($user['email']));
    if (in_array($key, $supporters, true)) {
        jsonError('You have already supported this complaint.', 409);
    }
    $supporters[] = $key;
    $newCount = (int)($c['supporters_count'] ?? 0) + 1;
    $newPriority = min(100, (int)($c['priority_score'] ?? 50) + 1);
    $now = date('Y-m-d H:i:s');

    $db->prepare('UPDATE complaints SET supporters_count = ?, supporters_json = ?, priority_score = ?, updated_at = ? WHERE id = ?')
       ->execute([$newCount, json_encode($supporters), $newPriority, $now, $c['id']]);

    jsonResponse([
        'complaint_code'   => $c['complaint_code'],
        'supporters_count' => $newCount,
        'priority_score'   => $newPriority
    ], 200, "Thank you! Added your support to {$c['complaint_code']} ({$newCount} supporters).");
} catch (Exception $e) {
    error_log('support_complaint error: ' . $e->getMessage());
    jsonError('Failed to record support.', 500);
}
