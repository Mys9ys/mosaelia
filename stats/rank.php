<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Private-Network: true");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    exit;
}

require __DIR__ . "/ranks-lib.php";

if (mosaelia_db_required() && !mosaelia_db()) {
    http_response_code(500);
    echo json_encode(["ok" => 0, "error" => "db"], JSON_UNESCAPED_UNICODE);
    exit;
}

$level = (string) ($_GET["level"] ?? "");
$rows = mosaelia_rank_rows($level, 10);
$total = mosaelia_rank_total($level);
$meId = preg_replace("/[^a-zA-Z0-9_-]/", "", (string) ($_GET["id"] ?? ""));
$me = $meId !== "" ? mosaelia_rank_me($level, $meId) : null;
echo json_encode([
    "ok" => 1,
    "level" => $level,
    "rows" => $rows,
    "total" => $total,
    "me" => $me
], JSON_UNESCAPED_UNICODE);
