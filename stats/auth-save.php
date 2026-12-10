<?php

require_once __DIR__ . "/auth-lib.php";

mosaelia_auth_cors();
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    exit;
}

$player = mosaelia_session_player();
$pdo = mosaelia_db();
if (!$player || !$pdo) {
    http_response_code(401);
    echo json_encode(["ok" => 0], JSON_UNESCAPED_UNICODE);
    exit;
}

$raw = file_get_contents("php://input");
if ($raw === false || strlen($raw) > 200000) {
    http_response_code(400);
    exit;
}
$data = json_decode($raw, true);
if (!is_array($data) || array_is_list($data)) {
    http_response_code(400);
    exit;
}

$pdo->prepare("UPDATE players SET save_json = ? WHERE id = ?")->execute([
    json_encode($data, JSON_UNESCAPED_UNICODE),
    (string) $player["id"],
]);
echo json_encode(["ok" => 1], JSON_UNESCAPED_UNICODE);
