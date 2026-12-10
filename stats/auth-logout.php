<?php

require_once __DIR__ . "/auth-lib.php";

mosaelia_auth_cors();
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

$token = (string) ($_COOKIE["mosaelia_session"] ?? "");
$pdo = mosaelia_db();
if ($pdo && preg_match("/^[a-f0-9]{64}$/", $token)) {
    $pdo->prepare("DELETE FROM sessions WHERE token = ?")->execute([$token]);
}
mosaelia_cookie_clear("mosaelia_session");
echo json_encode(["ok" => 1], JSON_UNESCAPED_UNICODE);
