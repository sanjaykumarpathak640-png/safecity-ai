<?php
/**
 * SafeCity AI - Update Journey Status (Complete or Cancel)
 * POST /php/update_journey.php
 */

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/auth.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('Method not allowed. Use POST.', 405);
}

$currentUser = requireAuth();

$journeyId = filter_var($_POST['journey_id'] ?? null, FILTER_VALIDATE_INT);
$status    = cleanInput($_POST['status'] ?? '');
$lastLat   = filter_var($_POST['last_lat'] ?? null, FILTER_VALIDATE_FLOAT);
$lastLng   = filter_var($_POST['last_lng'] ?? null, FILTER_VALIDATE_FLOAT);

if (!$journeyId) {
    jsonError('Valid journey ID is required.', 422);
}
if ($status !== '' && !in_array($status, ['completed', 'cancelled', 'active'], true)) {
    jsonError('Invalid status value.', 422);
}

try {
    $db = getDB();

    // Verify ownership
    $checkStmt = $db->prepare('SELECT id, status, user_id FROM journeys WHERE id = ?');
    $checkStmt->execute([$journeyId]);
    $journey = $checkStmt->fetch();

    if (!$journey || (int)$journey['user_id'] !== $currentUser['id']) {
        jsonError('Journey record not found or access denied.', 404);
    }

    $now = date('Y-m-d H:i:s');
    // GPS ping only (keeps journey active)
    if ($lastLat !== false && $lastLat !== null && $lastLng !== false && $lastLng !== null && ($status === '' || $status === 'active')) {
        $db->prepare('UPDATE journeys SET last_lat = ?, last_lng = ?, last_update = ? WHERE id = ?')
           ->execute([$lastLat, $lastLng, $now, $journeyId]);
        jsonResponse(['journey_id' => $journeyId, 'last_lat' => $lastLat, 'last_lng' => $lastLng, 'last_update' => $now], 200, 'Location updated.');
    }

    $finalStatus = $status ?: 'completed';
    $endedAt = ($finalStatus === 'completed' || $finalStatus === 'cancelled') ? $now : null;

    $stmt = $db->prepare('UPDATE journeys SET status = ?, ended_at = ? WHERE id = ?');
    $stmt->execute([$finalStatus, $endedAt, $journeyId]);

    logAudit($currentUser['id'], 'UPDATE_JOURNEY', 'journeys', $journeyId, "Journey status changed to $finalStatus");

    jsonResponse([
        'journey_id' => $journeyId,
        'status'     => $finalStatus,
        'ended_at'   => $endedAt
    ], 200, "Journey marked as $finalStatus. Travel safe!");

} catch (Exception $e) {
    error_log("Update journey error: " . $e->getMessage());
    jsonError('Failed to update journey status.', 500);
}

