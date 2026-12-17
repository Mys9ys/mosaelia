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

$group = mosaelia_vk_group();
$pdo = mosaelia_db();
if (!$group || !$pdo) {
    echo json_encode(["ok" => 0, "error" => "config"], JSON_UNESCAPED_UNICODE);
    exit;
}

$raw = file_get_contents("php://input");
$data = is_string($raw) ? json_decode($raw, true) : [];
if (!is_array($data)) {
    $data = [];
}

$player = mosaelia_session_player();
$playerId = (string) ($player["id"] ?? "");
$vkId = (string) ($player["vk_user_id"] ?? "");
$fromSession = $vkId !== "";

if ($vkId === "") {
    $vkId = mosaelia_vk_token_user((string) ($data["vk_token"] ?? ""));
}
if ($vkId === "") {
    $vkId = mosaelia_vk_launch_user(
        (string) ($data["vk_query"] ?? ""),
        $group["client_secret"],
        $group["client_id"]
    );
}
if ($vkId === "") {
    echo json_encode(["ok" => 0, "error" => "who"], JSON_UNESCAPED_UNICODE);
    exit;
}
if (!$fromSession) {
    $guest = mosaelia_auth_guest_id((string) ($data["id"] ?? ""));
    $owned = $pdo->prepare("SELECT vk_user_id FROM players WHERE id = ?");
    $owned->execute([$guest]);
    $ownedVk = (string) ($owned->fetchColumn() ?: "");
    if ($ownedVk !== "" && $ownedVk !== $vkId) {
        $found = $pdo->prepare("SELECT id FROM players WHERE vk_user_id = ?");
        $found->execute([$vkId]);
        $playerId = (string) ($found->fetchColumn() ?: "");
        if ($playerId === "") {
            echo json_encode(["ok" => 0, "error" => "vk"], JSON_UNESCAPED_UNICODE);
            exit;
        }
    } else {
        $playerId = mosaelia_auth_link($pdo, $guest, "vk", $vkId, "");
    }
}

$stamp = $pdo->prepare("SELECT vk_group_at FROM players WHERE id = ?");
$stamp->execute([$playerId]);
if ((int) $stamp->fetchColumn() > 0) {
    echo json_encode(["ok" => 1, "already" => 1], JSON_UNESCAPED_UNICODE);
    exit;
}

$check = mosaelia_vk_is_member($group["group_id"], $vkId, $group["service_token"]);
if (($check["member"] ?? null) === null) {
    echo json_encode([
        "ok" => 0,
        "error" => "vk",
        "vk_code" => (int) ($check["vk_code"] ?? 0),
        "key" => mosaelia_vk_key_kind($group["service_token"]),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}
$member = (bool) $check["member"];
if (!$member) {
    echo json_encode(["ok" => 1, "member" => 0, "group_id" => $group["group_id"]], JSON_UNESCAPED_UNICODE);
    exit;
}

$now = (int) round(microtime(true) * 1000);
$upd = $pdo->prepare("UPDATE players SET vk_group_at = ? WHERE id = ? AND vk_group_at IS NULL");
$upd->execute([$now, $playerId]);
if ($upd->rowCount() < 1) {
    echo json_encode(["ok" => 1, "already" => 1], JSON_UNESCAPED_UNICODE);
    exit;
}

echo json_encode([
    "ok" => 1,
    "granted" => 1,
    "coins" => 100,
], JSON_UNESCAPED_UNICODE);
