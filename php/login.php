<?php
/**
 * SafeCity AI - User Authentication / Login Endpoint
 * Includes DEMO_MODE enforcement, deactivated account check, and 5-attempt / 15-min lockout.
 */

require_once __DIR__ . '/helpers.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonError('Method not allowed. Use POST.', 405);
}

$rawBody = file_get_contents('php://input');
$body = json_decode($rawBody, true) ?? $_POST;

$email = filter_var(strtolower(trim($body['email'] ?? '')), FILTER_VALIDATE_EMAIL);
$password = $body['password'] ?? '';

if (!$email || empty($password)) {
    jsonError('Please provide both a valid email address and password.', 422);
}

$isDemo = defined('DEMO_MODE') ? (bool)DEMO_MODE : true;
if (!$isDemo && in_array($email, ['officer@safecity.org', 'admin@safecity.org'], true)) {
    jsonError('Demo officer and admin logins are disabled in production mode.', 403);
}

try {
    $db = getDB();
    $now = date('Y-m-d H:i:s');

    // Check brute-force lockout (5 fails => 15 min lock)
    $laStmt = $db->prepare('SELECT failed_count, locked_until FROM login_attempts WHERE email = ?');
    $laStmt->execute([$email]);
    $attempt = $laStmt->fetch();
    if ($attempt && !empty($attempt['locked_until'])) {
        $lockEpoch = strtotime($attempt['locked_until']);
        if ($lockEpoch && time() < $lockEpoch) {
            $minsLeft = max(1, (int)ceil(($lockEpoch - time()) / 60));
            jsonError("Too many failed login attempts. Account locked for {$minsLeft} minute(s).", 429);
        }
    }

    $stmt = $db->prepare('SELECT id, name, email, password, role, department, employee_id, is_active, phone, emergency_contact_name, emergency_contact_phone FROM users WHERE LOWER(email) = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        $newCount = ($attempt ? (int)$attempt['failed_count'] : 0) + 1;
        if ($attempt && !empty($attempt['locked_until']) && strtotime($attempt['locked_until']) <= time()) {
            $newCount = 1;
        }
        $lockedUntil = ($newCount >= 5) ? date('Y-m-d H:i:s', time() + 15 * 60) : null;
        if ($attempt) {
            $db->prepare('UPDATE login_attempts SET failed_count = ?, locked_until = ?, last_attempt_at = ? WHERE email = ?')
               ->execute([$newCount, $lockedUntil, $now, $email]);
        } else {
            $db->prepare('INSERT INTO login_attempts (email, failed_count, locked_until, last_attempt_at) VALUES (?, ?, ?, ?)')
               ->execute([$email, $newCount, $lockedUntil, $now]);
        }
        if ($lockedUntil) {
            jsonError('Too many failed login attempts. Account locked for 15 minutes.', 429);
        }
        $left = 5 - $newCount;
        jsonError("Invalid email or password. ({$left} attempt(s) left before 15-minute lock.)", 401);
    }

    if (isset($user['is_active']) && (int)$user['is_active'] === 0) {
        jsonError('This officer account has been deactivated by an administrator.', 403);
    }

    // Clear failed attempts on success
    $db->prepare('DELETE FROM login_attempts WHERE email = ?')->execute([$email]);

    // Secure session regeneration
    startSafeSession();
    session_regenerate_id(true);
    $_SESSION['user_id']     = (int)$user['id'];
    $_SESSION['user_name']   = $user['name'];
    $_SESSION['user_email']  = $user['email'];
    $_SESSION['user_role']   = $user['role'];
    $_SESSION['user_dept']   = $user['department'] ?? null;
    $_SESSION['user_emp_id'] = $user['employee_id'] ?? null;
    $_SESSION['user_phone']  = $user['phone'] ?? '';

    logAudit((int)$user['id'], 'USER_LOGIN', 'users', (int)$user['id'], 'User logged in successfully');

    jsonResponse([
        'user' => [
            'id'          => (int)$user['id'],
            'name'        => $user['name'],
            'email'       => $user['email'],
            'role'        => $user['role'],
            'department'  => $user['department'] ?? null,
            'employee_id' => $user['employee_id'] ?? null,
            'phone'       => $user['phone'],
            'emergency_contact_name'  => $user['emergency_contact_name'],
            'emergency_contact_phone' => $user['emergency_contact_phone']
        ],
        'demo_mode'  => $isDemo,
        'csrf_token' => getCSRFToken()
    ], 200, 'Sign in successful. Welcome back, ' . $user['name'] . '!');

} catch (Exception $e) {
    error_log("Login error: " . $e->getMessage());
    jsonError('A server error occurred during authentication. Please try again.', 500);
}
