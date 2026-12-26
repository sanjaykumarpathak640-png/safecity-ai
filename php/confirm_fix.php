<?php
/**
 * SafeCity AI - Citizen Confirmation of Fix
 * POST /php/confirm_fix.php
 * Only the original reporter (matched by email/user_id) can confirm or reopen a fixed complaint.
 */
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/auth.php';

header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Method not allowed.', 405);

$user = requireAuth();
$raw = file_get_contents('php://input');
$body = json_decode($raw, true) ?? $_POST;

$code = cleanInput($body['complaint_code'] ?? '');
$confirmed = !empty($body['confirmed']) && $body['confirmed'] !== 'false' && $body['confirmed'] !== '0';

if (!$code) jsonError('Complaint code required.', 422);

try {
    $db = getDB();
    $stmt = $db->prepare('SELECT c.*, u.email as owner_email FROM complaints c LEFT JOIN users u ON c.user_id = u.id WHERE UPPER(c.complaint_code) = UPPER(?)');
    $stmt->execute([$code]);
    $c = $stmt->fetch();
    if (!$c) jsonError('Complaint not found.', 404);

    $ownerEmail = strtolower(trim($c['owner_email'] ?? $c['reporter_email'] ?? ''));
    $isOwner = ((int)$c['user_id'] === (int)$user['id']) || ($ownerEmail && $ownerEmail === strtolower(trim($user['email'])));
    if (!$isOwner) jsonError('Only the original reporter can confirm or reopen this fix.', 403);
    if ($c['status'] !== 'fixed') jsonError('Only fixed complaints can be confirmed by the reporter.', 422);

    $now = date('Y-m-d H:i:s');
    if ($confirmed) {
        $db->prepare('UPDATE complaints SET citizen_verified = 1, updated_at = ? WHERE id = ?')->execute([$now, $c['id']]);
        $db->prepare('INSERT INTO complaint_status_history (complaint_id, changed_by_user_id, from_status, to_status, note, is_public, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
           ->execute([$c['id'], $user['id'], 'fixed', 'fixed', 'Fix confirmed by original reporter (Citizen verified).', $now]);
        jsonResponse(['status' => 'fixed', 'citizen_verified' => true], 200, 'Thank you! Marked as Citizen verified.');
    }

    // Reopen to in_progress & reapply route penalty
    $db->prepare("UPDATE complaints SET status = 'in_progress', citizen_verified = 0, updated_at = ? WHERE id = ?")->execute([$now, $c['id']]);
    $db->prepare('INSERT INTO complaint_status_history (complaint_id, changed_by_user_id, from_status, to_status, note, is_public, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)')
       ->execute([$c['id'], $user['id'], 'fixed', 'in_progress', 'Reopened by citizen — issue reported as still not fixed.', $now]);
    recalculateRoadSegmentForComplaint((int)$c['id'], 'pending', 'Reopened by citizen');

    jsonResponse(['status' => 'in_progress', 'citizen_verified' => false], 200, 'Complaint reopened to In Progress and route penalty restored.');
} catch (Exception $e) {
    error_log('confirm_fix error: ' . $e->getMessage());
    jsonError('Failed to update confirmation.', 500);
}
