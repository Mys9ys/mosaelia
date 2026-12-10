<?php

require_once __DIR__ . "/ranks-lib.php";

if (PHP_SAPI !== "cli") {
    $config = mosaelia_config();
    $key = (string) ($config["key"] ?? "");
    $given = (string) ($_GET["k"] ?? "");
    if ($key === "" || !hash_equals($key, $given)) {
        http_response_code(403);
        header("Content-Type: text/plain; charset=utf-8");
        echo "Нужен ключ. Открой /stats/migrate.php?k=…\n";
        exit;
    }
    header("Content-Type: text/plain; charset=utf-8");
}

function mosaelia_migrate_say(string $line): void {
    echo $line, "\n";
}

$pdo = mosaelia_db();
if (!$pdo) {
    $why = mosaelia_db_required()
        ? ("Не удалось открыть базу. " . mosaelia_db_error())
        : "В stats/config.php не заполнены db.dsn и db.user.";
    if (PHP_SAPI === "cli") {
        fwrite(STDERR, $why . "\n");
        exit(1);
    }
    http_response_code(500);
    echo $why, "\n";
    exit;
}

$log = __DIR__ . "/data/events.jsonl";
$inserted = 0;
$skipped = 0;
$bad = 0;
if (is_file($log)) {
    $fh = fopen($log, "rb");
    if ($fh === false) {
        mosaelia_migrate_say("Не удалось прочитать events.jsonl");
        exit(1);
    }
    $pdo->beginTransaction();
    $batch = 0;
    while (($line = fgets($fh)) !== false) {
        $trim = trim($line);
        if ($trim === "") {
            continue;
        }
        $row = json_decode($trim, true);
        if (!is_array($row) || empty($row["id"]) || empty($row["ev"])) {
            $bad++;
            continue;
        }
        $wrote = mosaelia_db_insert_event($pdo, $row, sha1($trim));
        if ($wrote > 0) {
            $inserted++;
        } else {
            $skipped++;
        }
        $batch++;
        if ($batch >= 400) {
            $pdo->commit();
            $pdo->beginTransaction();
            $batch = 0;
        }
    }
    fclose($fh);
    if ($pdo->inTransaction()) {
        $pdo->commit();
    }
}

$ranks = mosaelia_load_ranks();
$rankRows = 0;
foreach (array_keys($ranks) as $level) {
    $bucket = mosaelia_level_bucket($ranks, (string) $level);
    foreach ($bucket["best"] as $row) {
        if (!is_array($row) || empty($row["id"])) {
            continue;
        }
        mosaelia_db_upsert_rank(
            $pdo,
            (string) $level,
            (string) $row["id"],
            (int) ($row["moves"] ?? 0),
            !empty($row["clean"]) ? 1 : 0,
            (string) ($row["name"] ?? ""),
            (int) ($row["t"] ?? 0)
        );
        $rankRows++;
    }
}

$eventCount = (int) $pdo->query("SELECT COUNT(*) FROM events")->fetchColumn();
$playerCount = (int) $pdo->query("SELECT COUNT(*) FROM players")->fetchColumn();
$bestCount = (int) $pdo->query("SELECT COUNT(*) FROM level_best")->fetchColumn();

mosaelia_migrate_say("Готово.");
mosaelia_migrate_say("События из файла: записано $inserted, уже были $skipped, битых строк $bad.");
mosaelia_migrate_say("Лучшие ходы из ranks.json: $rankRows.");
mosaelia_migrate_say("В базе сейчас: $eventCount событий, $playerCount игроков, $bestCount рекордов.");
mosaelia_migrate_say("Файлы stats/data не удалялись — это запасная копия.");
