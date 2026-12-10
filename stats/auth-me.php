<?php

require_once __DIR__ . "/auth-lib.php";

mosaelia_auth_cors();
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

$player = mosaelia_session_player();
if (!$player) {
    echo json_encode(["ok" => 0], JSON_UNESCAPED_UNICODE);
    exit;
}

$save = json_decode((string) ($player["save_json"] ?? ""), true);
echo json_encode([
    "ok" => 1,
    "id" => (string) $player["id"],
    "name" => (string) ($player["name"] ?? ""),
    "vk" => !empty($player["vk_user_id"]),
    "yandex" => !empty($player["yandex_user_id"]),
    "save" => is_array($save) ? $save : null,
], JSON_UNESCAPED_UNICODE);
