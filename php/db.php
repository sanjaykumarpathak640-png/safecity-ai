<?php
/**
 * SafeCity AI - Database Connection Manager (PDO)
 * Supports MySQL primary with auto-initializing SQLite fallback
 */

require_once __DIR__ . '/config.php';

function getDB(): PDO {
    static $pdoInstance = null;

    if ($pdoInstance !== null) {
        return $pdoInstance;
    }

    $driver = defined('DB_DRIVER') ? DB_DRIVER : 'auto';

    // 1. Try MySQL if configured or in auto mode
    if ($driver === 'mysql' || $driver === 'auto') {
        try {
            $dsn = sprintf(
                'mysql:host=%s;port=%d;dbname=%s;charset=%s',
                DB_HOST,
                DB_PORT,
                DB_NAME,
                DB_CHARSET
            );
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ];
            $pdoInstance = new PDO($dsn, DB_USER, DB_PASS, $options);
            $pdoInstance->exec("SET time_zone = '+05:30'");
            ensureFootfallColumn($pdoInstance, 'mysql');
            ensureOfficerSecuritySchema($pdoInstance, 'mysql');
            ensureFeatureColumns($pdoInstance, 'mysql');
            return $pdoInstance;
        } catch (PDOException $e) {
            if ($driver === 'mysql') {
                error_log("SafeCity MySQL Connection Error: " . $e->getMessage());
                throw new Exception("Database connection failed. Please ensure MySQL is running in XAMPP or update config.php.");
            }
            // In 'auto' mode, fall through to SQLite
        }
    }

    // 2. SQLite Portable / Zero-Config Engine
    try {
        $dbPath = DB_SQLITE_PATH;
        $isNewDb = !file_exists($dbPath) || filesize($dbPath) === 0;

        $dsn = 'sqlite:' . $dbPath;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        $pdoInstance = new PDO($dsn, null, null, $options);
        $pdoInstance->exec('PRAGMA foreign_keys = ON;');

        if ($isNewDb) {
            initSqliteDatabase($pdoInstance);
        }
        ensureFootfallColumn($pdoInstance, 'sqlite');
        ensureOfficerSecuritySchema($pdoInstance, 'sqlite');
        ensureFeatureColumns($pdoInstance, 'sqlite');

        return $pdoInstance;
    } catch (PDOException $e) {
        error_log("SafeCity SQLite Connection Error: " . $e->getMessage());
        throw new Exception("SQLite database initialization failed: " . $e->getMessage());
    }
}

/**
 * Safe idempotent migration: add footfall_rating column to road_ratings if missing
 */
function ensureFootfallColumn(PDO $pdo, string $driver): void {
    try {
        if ($driver === 'sqlite') {
            $cols = $pdo->query("PRAGMA table_info(road_ratings)")->fetchAll();
            foreach ($cols as $c) {
                if (($c['name'] ?? '') === 'footfall_rating') return;
            }
            $pdo->exec('ALTER TABLE road_ratings ADD COLUMN footfall_rating INTEGER DEFAULT NULL');
        } else {
            $chk = $pdo->query("SHOW COLUMNS FROM road_ratings LIKE 'footfall_rating'")->fetch();
            if (!$chk) {
                $pdo->exec('ALTER TABLE road_ratings ADD COLUMN footfall_rating TINYINT DEFAULT NULL AFTER pavement_rating');
            }
        }
    } catch (Exception $e) {
        error_log('Footfall column check notice: ' . $e->getMessage());
    }
}

/**
 * Safe idempotent migration: officer security columns, login_attempts table, and demo admin/officer setup
 */
function ensureOfficerSecuritySchema(PDO $pdo, string $driver): void {
    try {
        $hasCol = function(string $col) use ($pdo, $driver): bool {
            if ($driver === 'sqlite') {
                foreach ($pdo->query("PRAGMA table_info(users)")->fetchAll() as $c) {
                    if (($c['name'] ?? '') === $col) return true;
                }
                return false;
            }
            return (bool)$pdo->query("SHOW COLUMNS FROM users LIKE '$col'")->fetch();
        };

        if (!$hasCol('department')) {
            $pdo->exec($driver === 'sqlite'
                ? 'ALTER TABLE users ADD COLUMN department TEXT DEFAULT NULL'
                : 'ALTER TABLE users ADD COLUMN department VARCHAR(100) DEFAULT NULL AFTER role');
        }
        if (!$hasCol('employee_id')) {
            $pdo->exec($driver === 'sqlite'
                ? 'ALTER TABLE users ADD COLUMN employee_id TEXT DEFAULT NULL'
                : 'ALTER TABLE users ADD COLUMN employee_id VARCHAR(60) DEFAULT NULL AFTER department');
        }
        if (!$hasCol('is_active')) {
            $pdo->exec($driver === 'sqlite'
                ? 'ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1'
                : 'ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER employee_id');
        }

        // Create login_attempts table if missing
        $pdo->exec($driver === 'sqlite'
            ? 'CREATE TABLE IF NOT EXISTS login_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, failed_count INTEGER NOT NULL DEFAULT 0, locked_until DATETIME DEFAULT NULL, last_attempt_at DATETIME DEFAULT NULL)'
            : 'CREATE TABLE IF NOT EXISTS `login_attempts` (`id` INT AUTO_INCREMENT PRIMARY KEY, `email` VARCHAR(150) NOT NULL UNIQUE, `failed_count` INT NOT NULL DEFAULT 0, `locked_until` DATETIME DEFAULT NULL, `last_attempt_at` DATETIME DEFAULT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

        // Ensure demo officer belongs to Electrical & Public Lighting
        $pdo->prepare("UPDATE users SET department = 'Electrical & Public Lighting', employee_id = COALESCE(employee_id, 'PMC-EL-101') WHERE email = 'officer@safecity.org' AND (department IS NULL OR department = '')")->execute();

        // Seed demo admin account ONLY when DEMO_MODE is true
        $isDemo = defined('DEMO_MODE') ? (bool)DEMO_MODE : true;
        if ($isDemo) {
            $chk = $pdo->prepare("SELECT id FROM users WHERE email = 'admin@safecity.org'");
            $chk->execute();
            if (!$chk->fetch()) {
                $hash = password_hash('password123', PASSWORD_BCRYPT);
                $now = date('Y-m-d H:i:s');
                $ins = $pdo->prepare("INSERT INTO users (name, email, password, role, department, employee_id, is_active, phone, created_at) VALUES (?, ?, ?, 'admin', 'All Departments', 'PMC-ADM-001', 1, '+91 98765 43299', ?)");
                $ins->execute(['Municipal Admin (Demo)', 'admin@safecity.org', $hash, $now]);
            }
        }
    } catch (Exception $e) {
        error_log('Officer security migration notice: ' . $e->getMessage());
    }
}

/**
 * Safe idempotent migrations: supporters, citizen verification, and live journey GPS columns
 */
function ensureFeatureColumns(PDO $pdo, string $driver): void {
    $hasCol = function(string $table, string $col) use ($pdo, $driver): bool {
        try {
            if ($driver === 'sqlite') {
                foreach ($pdo->query("PRAGMA table_info($table)")->fetchAll() as $c) {
                    if (($c['name'] ?? '') === $col) return true;
                }
                return false;
            }
            return (bool)$pdo->query("SHOW COLUMNS FROM `$table` LIKE '$col'")->fetch();
        } catch (Exception $e) { return true; }
    };
    $addCol = function(string $table, string $col, string $sqliteDef, string $mysqlDef) use ($pdo, $driver, $hasCol): void {
        if (!$hasCol($table, $col)) {
            $pdo->exec($driver === 'sqlite'
                ? "ALTER TABLE $table ADD COLUMN $col $sqliteDef"
                : "ALTER TABLE `$table` ADD COLUMN `$col` $mysqlDef");
        }
    };
    try {
        $addCol('complaints', 'supporters_count', 'INTEGER NOT NULL DEFAULT 0', 'INT NOT NULL DEFAULT 0');
        $addCol('complaints', 'supporters_json', 'TEXT DEFAULT NULL', 'TEXT DEFAULT NULL');
        $addCol('complaints', 'citizen_verified', 'INTEGER NOT NULL DEFAULT 0', 'TINYINT(1) NOT NULL DEFAULT 0');
        $addCol('complaints', 'reporter_email', 'TEXT DEFAULT NULL', 'VARCHAR(150) DEFAULT NULL');
        $addCol('journeys', 'last_lat', 'REAL DEFAULT NULL', 'DECIMAL(10, 7) DEFAULT NULL');
        $addCol('journeys', 'last_lng', 'REAL DEFAULT NULL', 'DECIMAL(10, 7) DEFAULT NULL');
        $addCol('journeys', 'last_update', 'DATETIME DEFAULT NULL', 'DATETIME DEFAULT NULL');
    } catch (Exception $e) {
        error_log('Feature columns migration notice: ' . $e->getMessage());
    }
}

/**
 * Initializes SQLite database from schema and seed files
 */
function initSqliteDatabase(PDO $pdo): void {
    $schemaFile = __DIR__ . '/../sql/schema_sqlite.sql';
    $seedFile = __DIR__ . '/../sql/seed.sql';

    if (file_exists($schemaFile)) {
        $schemaSql = file_get_contents($schemaFile);
        $pdo->exec($schemaSql);
    }

    if (file_exists($seedFile)) {
        $seedSql = file_get_contents($seedFile);
        // Strip SQL comments and backticks for clean SQLite execution
        $seedSql = preg_replace('/^--.*$/m', '', $seedSql);
        $seedSql = str_replace('`', '', $seedSql);
        $statements = array_filter(array_map('trim', explode(';', $seedSql)));
        foreach ($statements as $stmt) {
            if (!empty($stmt)) {
                try {
                    $pdo->exec($stmt);
                } catch (Exception $e) {
                    error_log("Seed notice: " . $e->getMessage());
                }
            }
        }
    }
}
