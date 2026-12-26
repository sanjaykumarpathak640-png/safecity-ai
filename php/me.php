<?php
/**
 * SafeCity AI - Current Session / User Endpoint
 * GET /php/me.php
 */

require_once __DIR__ . '/helpers.php';

header('Content-Type: application/json; charset=utf-8');

$isDemo = defined('DEMO_MODE') ? (bool)DEMO_MODE : true;
$allowedDomains = defined('ALLOWED_OFFICER_DOMAINS') ? ALLOWED_OFFICER_DOMAINS : ['pmc.bihar.gov.in'];
$user = getCurrentUser();

if (!$user) {
    jsonResponse([
        'authenticated'           => false,
        'user'                    => null,
        'demo_mode'               => $isDemo,
        'allowed_officer_domains' => $allowedDomains,
        'csrf_token'              => getCSRFToken()
    ], 200, 'Guest session');
}

try {
    $db = getDB();
    $stmt = $db->prepare('SELECT id, name, email, role, department, employee_id, is_active, phone, emergency_contact_name, emergency_contact_phone, created_at FROM users WHERE id = ?');
    $stmt->execute([$user['id']]);
    $freshUser = $stmt->fetch();

    if (!$freshUser || (isset($freshUser['is_active']) && (int)$freshUser['is_active'] === 0)) {
        jsonResponse([
            'authenticated' => false,
            'user'          => null,
            'demo_mode'     => $isDemo,
            'csrf_token'    => getCSRFToken()
        ]);
    }

    $_SESSION['user_role'] = $freshUser['role'];
    $_SESSION['user_dept'] = $freshUser['department'] ?? null;

    jsonResponse([
        'authenticated' => true,
        'demo_mode'     => $isDemo,
        'allowed_officer_domains' => $allowedDomains,
        'user'          => [
            'id'          => (int)$freshUser['id'],
            'name'        => $freshUser['name'],
            'email'       => $freshUser['email'],
            'role'        => $freshUser['role'],
            'department'  => $freshUser['department'] ?? null,
            'employee_id' => $freshUser['employee_id'] ?? null,
            'phone'       => $freshUser['phone'],
            'emergency_contact_name'  => $freshUser['emergency_contact_name'],
            'emergency_contact_phone' => $freshUser['emergency_contact_phone'],
            'created_at'              => $freshUser['created_at']
        ],
        'csrf_token' => getCSRFToken()
    ], 200, 'Session verified');

} catch (Exception $e) {
    jsonError('Failed to fetch user state: ' . $e->getMessage(), 500);
}
