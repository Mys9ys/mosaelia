<?php

require_once __DIR__ . "/auth-lib.php";

mosaelia_auth_cors();
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

$ready = mosaelia_auth_ready();
$group = mosaelia_vk_group();
echo json_encode([
    "ok" => 1,
    "vk" => $ready && mosaelia_auth_provider("vk") !== null,
    "yandex" => $ready && mosaelia_auth_provider("yandex") !== null,
    "group" => $group !== null,
    "group_app" => $group !== null && $group["client_secret"] !== "",
    "group_id" => $group["group_id"] ?? "",
    "group_key" => $group ? mosaelia_vk_key_kind($group["service_token"]) : "",
], JSON_UNESCAPED_UNICODE);
