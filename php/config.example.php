<?php
/**
 * SafeCity AI - Configuration File Template
 * Copy this file to php/config.php and update with your local environment settings.
 */

// Application Settings
define('APP_NAME', 'SafeCity AI — Smart Civic Intelligence & Safer Routes');
define('APP_ENV', 'development'); // 'development' or 'production'
define('APP_TIMEZONE', 'Asia/Kolkata');

// Officer Access Security Settings
// Set DEMO_MODE to false for real municipal deployment (hides demo buttons, disables demo passwords, enforces official email domain)
define('DEMO_MODE', true);
define('ALLOWED_OFFICER_DOMAINS', ['pmc.bihar.gov.in', 'bihar.gov.in']);

// Database Configuration
// SafeCity supports MySQL (recommended for production/XAMPP)
// and SQLite (zero-config local portable fallback).
define('DB_DRIVER', 'auto'); // 'auto', 'mysql', or 'sqlite'
define('DB_HOST', '127.0.0.1');
define('DB_PORT', 3306);
define('DB_NAME', 'safecity');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');
define('DB_SQLITE_PATH', __DIR__ . '/../safecity.sqlite');

// Upload Security Configuration
define('UPLOAD_DIR', __DIR__ . '/../uploads/');
define('MAX_UPLOAD_SIZE', 5 * 1024 * 1024); // 5 MB max
define('ALLOWED_MIME_TYPES', [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp'
]);

// Optional AI Assist API Configuration (Leave empty to use intelligent rule-based engine)
define('GEMINI_API_KEY', getenv('GEMINI_API_KEY') ?: '');

// Session & Security Settings
define('SESSION_NAME', 'SAFECITY_SESSID');
define('SESSION_LIFETIME', 86400); // 24 hours

// Load CSRF secret from environment or generate a random local secret on first run
$__csrfSecret = getenv('CSRF_SECRET') ?: '';
if ($__csrfSecret === '') {
    $__secretFile = __DIR__ . '/.csrf_secret';
    if (is_readable($__secretFile)) {
        $__csrfSecret = trim((string)file_get_contents($__secretFile));
    }
    if ($__csrfSecret === '') {
        $__csrfSecret = bin2hex(random_bytes(32));
        @file_put_contents($__secretFile, $__csrfSecret, LOCK_EX);
    }
}
define('CSRF_SECRET', $__csrfSecret);
unset($__csrfSecret, $__secretFile);

// Set default timezone
date_default_timezone_set(APP_TIMEZONE);
