<?php
/**
 * SafeCity AI - Admin Officer Management Endpoint
 * GET  /php/admin_officers.php           -> list all officers
 * POST /php/admin_officers.php           -> create officer OR toggle is_active (action=toggle)
 * Protected strictly by requireAdmin().
 */

require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/auth.php';

header('Content-Type: application/json; charset=utf-8');

$admin = requireAdmin();

$VALID_DEPARTMENTS = [
    'Roads & Infrastructure',
    'Electrical & Public Lighting',
    'Solid Waste Management',
    'Stormwater & Drainage',
    'Civic Administration'
];

$isDemo = defined('DEMO_MODE') ? (bool)DEMO_MODE : true;
$allowedDomains = defined('ALLOWED_OFFICER_DOMAINS') ? ALLOWED_OFFICER_DOMAINS : ['pmc.bihar.gov.in'];

try {
    $db = getDB();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $db->query("SELECT id, name, email, role, department, employee_id, is_active, created_at FROM users WHERE role = 'officer' ORDER BY created_at DESC");
        $officers = array_map(function($o) {
            return [
                'id'          => (int)$o['id'],
                'name'        => $o['name'],
                'email'       => $o['email'],
                'role'        => $o['role'],
                'department'  => $o['department'] ?: 'Civic Administration',
                'employee_id' => $o['employee_id'] ?: '',
                'is_active'   => isset($o['is_active']) ? (int)$o['is_active'] === 1 : true,
                'created_at'  => $o['created_at']
            ];
        }, $stmt->fetchAll());

        jsonResponse([
            'officers'                => $officers,
            'departments'             => $VALID_DEPARTMENTS,
            'demo_mode'               => $isDemo,
            'allowed_officer_domains' => $allowedDomains
        ], 200, 'Officers list fetched.');
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed.', 405);
    }

    $rawBody = file_get_contents('php://input');
    $body = json_decode($rawBody, true) ?? $_POST;
    $action = $body['action'] ?? 'create';

    if ($action === 'toggle') {
        $officerId = filter_var($body['officer_id'] ?? null, FILTER_VALIDATE_INT);
        $active = isset($body['is_active']) ? ((int)(bool)$body['is_active']) : 0;
        if (!$officerId) {
            jsonError('Valid officer ID required.', 422);
        }
        $stmt = $db->prepare("UPDATE users SET is_active = ? WHERE id = ? AND role = 'officer'");
        $stmt->execute([$active, $officerId]);
        if ($stmt->rowCount() === 0) {
            jsonError('Officer account not found.', 404);
        }
        logAudit($admin['id'], $active ? 'ACTIVATE_OFFICER' : 'DEACTIVATE_OFFICER', 'users', $officerId, 'Admin updated officer active status');
        jsonResponse(['officer_id' => $officerId, 'is_active' => (bool)$active], 200, $active ? 'Officer account reactivated.' : 'Officer account deactivated.');
    }

    // Create new officer account
    $name       = cleanInput($body['name'] ?? '');
    $email      = filter_var(strtolower(trim($body['email'] ?? '')), FILTER_VALIDATE_EMAIL);
    $employeeId = cleanInput($body['employee_id'] ?? '');
    $department = cleanInput($body['department'] ?? '');
    $password   = $body['password'] ?? '';

    if (strlen($name) < 2) jsonError('Officer full name must be at least 2 characters.', 422);
    if (!$email) jsonError('A valid official email address is required.', 422);
    if (strlen($employeeId) < 2) jsonError('Employee ID is required.', 422);
    if (!in_array($department, $VALID_DEPARTMENTS, true)) jsonError('Please choose a valid municipal department.', 422);
    if (strlen($password) < 8) jsonError('Temporary password must be at least 8 characters.', 422);

    // Official domain enforcement when DEMO_MODE is false
    if (!$isDemo) {
        $domain = substr(strrchr($email, '@') ?: '', 1);
        $ok = false;
        foreach ($allowedDomains as $d) {
            if (strtolower($domain) === strtolower($d)) { $ok = true; break; }
        }
        if (!$ok) {
            jsonError('Officer email must end with an allowed official domain: @' . implode(', @', $allowedDomains), 422);
        }
    }

    $chk = $db->prepare('SELECT id FROM users WHERE LOWER(email) = ?');
    $chk->execute([$email]);
    if ($chk->fetch()) {
        jsonError('An account with this email already exists.', 409);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $now = date('Y-m-d H:i:s');
    $ins = $db->prepare("INSERT INTO users (name, email, password, role, department, employee_id, is_active, created_at) VALUES (?, ?, ?, 'officer', ?, ?, 1, ?)");
    $ins->execute([$name, $email, $hash, $department, $employeeId, $now]);
    $newId = (int)$db->lastInsertId();

    logAudit($admin['id'], 'CREATE_OFFICER', 'users', $newId, "Created officer $name ($employeeId) for $department");

    jsonResponse([
        'officer' => [
            'id'          => $newId,
            'name'        => $name,
            'email'       => $email,
            'role'        => 'officer',
            'department'  => $department,
            'employee_id' => $employeeId,
            'is_active'   => true,
            'created_at'  => $now
        ]
    ], 201, "Officer account created for $name ($department).");

} catch (Exception $e) {
    error_log('Admin officers error: ' . $e->getMessage());
    jsonError('Failed to manage officer accounts.', 500);
}
