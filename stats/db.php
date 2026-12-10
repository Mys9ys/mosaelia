<?php

function mosaelia_config(): array {
    static $config = null;
    if ($config !== null) {
        return $config;
    }
    $file = __DIR__ . "/config.php";
    $loaded = is_file($file) ? require $file : [];
    $config = is_array($loaded) ? $loaded : [];
    return $config;
}

function mosaelia_db_required(): bool {
    $db = mosaelia_config()["db"] ?? null;
    if (!is_array($db)) {
        return false;
    }
    $dsn = trim((string) ($db["dsn"] ?? ""));
    $user = trim((string) ($db["user"] ?? ""));
    return $dsn !== "" && $user !== "";
}

function mosaelia_db_error(): string {
    return (string) ($GLOBALS["mosaelia_db_error"] ?? "");
}

function mosaelia_db(): ?PDO {
    static $pdo = false;
    if ($pdo !== false) {
        return $pdo instanceof PDO ? $pdo : null;
    }
    if (!mosaelia_db_required()) {
        $pdo = null;
        return null;
    }
    $db = mosaelia_config()["db"];
    try {
        $pdo = new PDO(
            (string) $db["dsn"],
            (string) $db["user"],
            (string) ($db["pass"] ?? ""),
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]
        );
        mosaelia_db_ensure($pdo);
        return $pdo;
    } catch (Throwable $e) {
        $GLOBALS["mosaelia_db_error"] = $e->getMessage();
        $pdo = null;
        return null;
    }
}

function mosaelia_db_ensure(PDO $pdo): void {
    static $done = false;
    if ($done) {
        return;
    }
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS players (
            id VARCHAR(80) NOT NULL,
            name VARCHAR(24) NOT NULL DEFAULT '',
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS events (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            t BIGINT NOT NULL,
            player_id VARCHAR(80) NOT NULL,
            ev VARCHAR(16) NOT NULL,
            platform VARCHAR(16) NOT NULL DEFAULT '',
            item VARCHAR(24) NOT NULL DEFAULT '',
            level VARCHAR(32) NOT NULL DEFAULT '',
            first_clear TINYINT NOT NULL DEFAULT 0,
            replay TINYINT NOT NULL DEFAULT 0,
            daily TINYINT NOT NULL DEFAULT 0,
            total_clears INT NULL,
            moves INT NULL,
            clean TINYINT NOT NULL DEFAULT 0,
            payout INT NULL,
            spent INT NULL,
            name VARCHAR(24) NOT NULL DEFAULT '',
            dedupe CHAR(40) NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uniq_dedupe (dedupe),
            KEY idx_ev_t (ev, t),
            KEY idx_player (player_id),
            KEY idx_level_ev (level, ev)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS level_best (
            level VARCHAR(32) NOT NULL,
            player_id VARCHAR(80) NOT NULL,
            name VARCHAR(24) NOT NULL DEFAULT '',
            moves INT NOT NULL,
            clean TINYINT NOT NULL DEFAULT 0,
            t BIGINT NOT NULL,
            PRIMARY KEY (level, player_id),
            KEY idx_level_moves (level, moves, t)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    mosaelia_db_add_column($pdo, "players", "vk_user_id", "vk_user_id VARCHAR(32) NULL");
    mosaelia_db_add_column($pdo, "players", "yandex_user_id", "yandex_user_id VARCHAR(32) NULL");
    mosaelia_db_add_column($pdo, "players", "save_json", "save_json MEDIUMTEXT NULL");
    mosaelia_db_add_column($pdo, "players", "vk_group_at", "vk_group_at BIGINT NULL");
    mosaelia_db_add_index($pdo, "players", "uniq_vk", "CREATE UNIQUE INDEX uniq_vk ON players (vk_user_id)");
    mosaelia_db_add_index($pdo, "players", "uniq_yandex", "CREATE UNIQUE INDEX uniq_yandex ON players (yandex_user_id)");
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS sessions (
            token CHAR(64) NOT NULL,
            player_id VARCHAR(80) NOT NULL,
            created_at BIGINT NOT NULL,
            expires_at BIGINT NOT NULL,
            PRIMARY KEY (token),
            KEY idx_session_player (player_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS oauth_states (
            state CHAR(64) NOT NULL,
            provider VARCHAR(16) NOT NULL,
            guest_id VARCHAR(80) NOT NULL,
            verifier VARCHAR(128) NOT NULL,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (state)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    $done = true;
}

function mosaelia_db_add_column(PDO $pdo, string $table, string $column, string $definition): void {
    $stmt = $pdo->prepare("SHOW COLUMNS FROM `$table` LIKE ?");
    $stmt->execute([$column]);
    if ($stmt->fetch()) {
        return;
    }
    $pdo->exec("ALTER TABLE `$table` ADD COLUMN $definition");
}

function mosaelia_db_add_index(PDO $pdo, string $table, string $name, string $sql): void {
    $rows = $pdo->query("SHOW INDEX FROM `$table`")->fetchAll();
    foreach ($rows as $row) {
        if (($row["Key_name"] ?? "") === $name) {
            return;
        }
    }
    $pdo->exec($sql);
}

function mosaelia_db_touch_player(PDO $pdo, string $id, string $name, int $t): void {
    if ($id === "") {
        return;
    }
    $stmt = $pdo->prepare(
        "INSERT INTO players (id, name, created_at) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = IF(VALUES(name) <> '', VALUES(name), name)"
    );
    $stmt->execute([$id, $name, $t > 0 ? $t : (int) round(microtime(true) * 1000)]);
}

function mosaelia_db_insert_event(PDO $pdo, array $row, ?string $dedupe = null): int {
    $id = preg_replace("/[^a-zA-Z0-9_-]/", "", (string) ($row["id"] ?? ""));
    if ($id === "" || strlen($id) > 80) {
        return 0;
    }
    $name = function_exists("mosaelia_sanitize_name")
        ? mosaelia_sanitize_name($row["name"] ?? "")
        : trim((string) ($row["name"] ?? ""));
    $t = (int) ($row["t"] ?? 0);
    mosaelia_db_touch_player($pdo, $id, $name, $t);
    $sql = ($dedupe !== null ? "INSERT IGNORE" : "INSERT") . " INTO events
        (t, player_id, ev, platform, item, level, first_clear, replay, daily, total_clears, moves, clean, payout, spent, name, dedupe)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
    $stmt = $pdo->prepare($sql);
    $total = $row["total"] ?? null;
    $moves = $row["moves"] ?? null;
    $payout = $row["payout"] ?? null;
    $spent = $row["spent"] ?? null;
    $replay = array_key_exists("replay", $row)
        ? (!empty($row["replay"]) ? 1 : 0)
        : (empty($row["first"]) ? 1 : 0);
    $stmt->execute([
        $t,
        $id,
        (string) ($row["ev"] ?? ""),
        (string) ($row["p"] ?? ""),
        (string) ($row["item"] ?? ""),
        (string) ($row["level"] ?? ""),
        !empty($row["first"]) ? 1 : 0,
        $replay,
        !empty($row["daily"]) ? 1 : 0,
        $total === null ? null : (int) $total,
        $moves === null ? null : (int) $moves,
        !empty($row["clean"]) ? 1 : 0,
        $payout === null ? null : (int) $payout,
        $spent === null ? null : (int) $spent,
        $name,
        $dedupe,
    ]);
    return $stmt->rowCount();
}

function mosaelia_db_upsert_rank(PDO $pdo, string $level, string $id, int $moves, int $clean, string $name, ?int $at = null): void {
    $level = substr(preg_replace("/[^a-z0-9_-]/", "", $level), 0, 32);
    $id = preg_replace("/[^a-zA-Z0-9_-]/", "", $id);
    $name = function_exists("mosaelia_sanitize_name") ? mosaelia_sanitize_name($name) : trim($name);
    if ($level === "" || $id === "" || $moves < 1 || $moves > 9999) {
        return;
    }
    $clean = $clean ? 1 : 0;
    $now = ($at !== null && $at > 0) ? $at : (int) round(microtime(true) * 1000);
    mosaelia_db_touch_player($pdo, $id, $name, $now);
    $stmt = $pdo->prepare(
        "INSERT INTO level_best (level, player_id, name, moves, clean, t)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            name = IF(VALUES(name) <> '', VALUES(name), name),
            clean = IF(VALUES(moves) < moves, VALUES(clean), IF(VALUES(moves) = moves AND VALUES(clean) = 1, 1, clean)),
            t = IF(VALUES(moves) < moves, VALUES(t), t),
            moves = IF(VALUES(moves) < moves, VALUES(moves), moves)"
    );
    $stmt->execute([$level, $id, $name, $moves, $clean, $now]);
}

function mosaelia_db_events(PDO $pdo): array {
    $stmt = $pdo->query(
        "SELECT t, player_id AS id, ev, platform AS p, item, level,
                first_clear AS first, replay, daily, total_clears AS total,
                moves, clean, payout, spent, name
         FROM events
         ORDER BY t ASC, id ASC"
    );
    return $stmt->fetchAll();
}

function mosaelia_read_events(): array {
    if (mosaelia_db_required()) {
        $pdo = mosaelia_db();
        return $pdo ? mosaelia_db_events($pdo) : [];
    }
    $log = __DIR__ . "/data/events.jsonl";
    if (!is_file($log)) {
        return [];
    }
    $lines = file($log, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    $out = [];
    foreach ($lines as $line) {
        $row = json_decode($line, true);
        if (is_array($row) && !empty($row["id"]) && !empty($row["ev"])) {
            $out[] = $row;
        }
    }
    return $out;
}

function mosaelia_db_rank_rows(PDO $pdo, string $level, int $limit): array {
    $level = substr(preg_replace("/[^a-z0-9_-]/", "", $level), 0, 32);
    $limit = max(1, min(50, $limit));
    $stmt = $pdo->prepare(
        "SELECT player_id, name, moves, clean
         FROM level_best
         WHERE level = ?
         ORDER BY moves ASC, t ASC
         LIMIT $limit"
    );
    $stmt->execute([$level]);
    $out = [];
    $place = 0;
    foreach ($stmt->fetchAll() as $row) {
        $place++;
        $name = function_exists("mosaelia_sanitize_name")
            ? mosaelia_sanitize_name($row["name"] ?? "")
            : trim((string) ($row["name"] ?? ""));
        if ($name === "") {
            $name = "Гость " . substr((string) $row["player_id"], -4);
        }
        $out[] = [
            "id" => (string) $row["player_id"],
            "name" => $name,
            "moves" => (int) $row["moves"],
            "clean" => !empty($row["clean"]) ? 1 : 0,
            "place" => $place,
        ];
    }
    return $out;
}

function mosaelia_db_rank_total(PDO $pdo, string $level): int {
    $level = substr(preg_replace("/[^a-z0-9_-]/", "", $level), 0, 32);
    if ($level === "") {
        return 0;
    }
    $best = $pdo->prepare("SELECT COUNT(*) FROM level_best WHERE level = ?");
    $best->execute([$level]);
    $fromBest = (int) $best->fetchColumn();
    $log = $pdo->prepare("SELECT COUNT(DISTINCT player_id) FROM events WHERE ev = 'complete' AND level = ?");
    $log->execute([$level]);
    $fromLog = (int) $log->fetchColumn();
    return max($fromBest, $fromLog);
}

function mosaelia_db_rank_me(PDO $pdo, string $level, string $id): ?array {
    $level = substr(preg_replace("/[^a-z0-9_-]/", "", $level), 0, 32);
    $id = preg_replace("/[^a-zA-Z0-9_-]/", "", $id);
    if ($level === "" || $id === "") {
        return null;
    }
    $mine = $pdo->prepare("SELECT moves, clean, t FROM level_best WHERE level = ? AND player_id = ?");
    $mine->execute([$level, $id]);
    $row = $mine->fetch();
    if (!$row) {
        return null;
    }
    $placeStmt = $pdo->prepare(
        "SELECT 1 + COUNT(*) FROM level_best
         WHERE level = ? AND (moves < ? OR (moves = ? AND t < ?))"
    );
    $placeStmt->execute([$level, (int) $row["moves"], (int) $row["moves"], (int) $row["t"]]);
    return [
        "place" => (int) $placeStmt->fetchColumn(),
        "moves" => (int) $row["moves"],
        "clean" => !empty($row["clean"]) ? 1 : 0,
    ];
}

function mosaelia_db_score_rows(PDO $pdo, string $scoreSql, string $where, array $params): array {
    $sql = "SELECT e.player_id AS id, ($scoreSql) AS score, COALESCE(MAX(p.name), '') AS name
            FROM events e
            LEFT JOIN players p ON p.id = e.player_id
            WHERE $where
            GROUP BY e.player_id
            HAVING score >= 1";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $scores = [];
    $names = [];
    foreach ($stmt->fetchAll() as $row) {
        $id = (string) $row["id"];
        $scores[$id] = (int) $row["score"];
        $name = function_exists("mosaelia_sanitize_name")
            ? mosaelia_sanitize_name($row["name"] ?? "")
            : trim((string) ($row["name"] ?? ""));
        if ($name !== "") {
            $names[$id] = $name;
        }
    }
    return ["scores" => $scores, "names" => $names];
}

function mosaelia_db_leader_scores(string $board, string $period): array {
    $pdo = mosaelia_db();
    if (!$pdo) {
        return ["scores" => [], "names" => []];
    }
    $period = in_array($period, ["day", "week", "month", "all"], true) ? $period : "week";
    $cutoff = function_exists("mosaelia_period_cutoff_ms") ? mosaelia_period_cutoff_ms($period) : 0;
    $time = "(? = 0 OR e.t = 0 OR e.t >= ?)";
    $timeParams = [$cutoff, $cutoff];

    if (preg_match("/^buy-([a-zA-Z0-9_-]+)$/", $board, $buyMatch)) {
        return mosaelia_db_shop_scores($pdo, $buyMatch[1], $time, $timeParams);
    }
    if (preg_match("/^use-([a-zA-Z0-9_-]+)$/", $board, $useMatch)) {
        $item = $useMatch[1];
        if (!in_array($item, ["shuffles", "undos", "wands", "extraTokens"], true)) {
            return ["scores" => [], "names" => []];
        }
        return mosaelia_db_score_rows(
            $pdo,
            "SUM(1)",
            "e.ev = 'booster_use' AND e.item = ? AND $time",
            array_merge([$item], $timeParams)
        );
    }

    $board = in_array($board, ["clears", "activity", "coins"], true) ? $board : "clears";
    if ($board === "clears") {
        return mosaelia_db_score_rows(
            $pdo,
            "SUM(1)",
            "e.ev = 'complete' AND e.first_clear = 1 AND $time",
            $timeParams
        );
    }
    if ($board === "activity") {
        return mosaelia_db_score_rows(
            $pdo,
            "SUM(1)",
            "e.ev = 'complete' AND e.replay = 0 AND $time",
            $timeParams
        );
    }
    $score = "SUM(LEAST(500, GREATEST(0, CASE
        WHEN e.payout IS NOT NULL AND e.payout >= 1 THEN e.payout
        WHEN e.first_clear = 1 THEN 50
        ELSE 5 END)))";
    return mosaelia_db_score_rows(
        $pdo,
        $score,
        "e.ev = 'complete' AND e.replay = 0 AND $time",
        $timeParams
    );
}

function mosaelia_db_shop_scores(PDO $pdo, string $item, string $time, array $timeParams): array {
    if ($item === "spent") {
        return mosaelia_db_score_rows(
            $pdo,
            "SUM(LEAST(500, e.spent))",
            "e.ev = 'shop_buy' AND e.spent >= 1 AND $time",
            $timeParams
        );
    }
    if ($item === "frames") {
        return mosaelia_db_score_rows(
            $pdo,
            "SUM(1)",
            "e.ev = 'shop_buy' AND e.item REGEXP '^frame-[A-Za-z0-9_-]+$' AND $time",
            $timeParams
        );
    }
    $allowed = ["shuffles", "undos", "wands", "extraTokens", "chest", "spent", "frames"];
    if (!in_array($item, $allowed, true)) {
        return ["scores" => [], "names" => []];
    }
    return mosaelia_db_score_rows(
        $pdo,
        "SUM(1)",
        "e.ev = 'shop_buy' AND e.item = ? AND $time",
        array_merge([$item], $timeParams)
    );
}

function mosaelia_db_shop_item_stats(PDO $pdo): array {
    $allowed = ["shuffles", "undos", "wands", "extraTokens", "chest"];
    $marks = implode(",", array_fill(0, count($allowed), "?"));
    $stmt = $pdo->prepare(
        "SELECT item, COUNT(*) AS buys, COUNT(DISTINCT player_id) AS buyers
         FROM events
         WHERE ev = 'shop_buy' AND item IN ($marks)
         GROUP BY item"
    );
    $stmt->execute($allowed);
    $out = [];
    foreach ($allowed as $key) {
        $out[$key] = ["buys" => 0, "buyers" => 0];
    }
    foreach ($stmt->fetchAll() as $row) {
        $item = (string) $row["item"];
        if (!isset($out[$item])) {
            continue;
        }
        $out[$item] = [
            "buys" => (int) $row["buys"],
            "buyers" => (int) $row["buyers"],
        ];
    }
    return $out;
}

if (isset($_SERVER["SCRIPT_FILENAME"]) && realpath((string) $_SERVER["SCRIPT_FILENAME"]) === __FILE__) {
    http_response_code(404);
    exit;
}
