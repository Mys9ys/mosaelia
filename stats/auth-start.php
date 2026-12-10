<?php

require_once __DIR__ . "/auth-lib.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    exit;
}

$providerName = (string) ($_GET["provider"] ?? "");
$provider = mosaelia_auth_provider($providerName);
if (!$provider || !mosaelia_auth_ready()) {
    mosaelia_auth_fail("config");
}

$pdo = mosaelia_db();
$guestId = mosaelia_auth_guest_id((string) ($_GET["id"] ?? ""));
$verifier = rtrim(strtr(base64_encode(random_bytes(32)), "+/", "-_"), "=");
$state = bin2hex(random_bytes(16));
$pdo->prepare("INSERT INTO oauth_states (state, provider, guest_id, verifier, created_at) VALUES (?, ?, ?, ?, ?)")->execute([
    $state,
    $providerName,
    $guestId,
    $verifier,
    time(),
]);
$pdo->prepare("DELETE FROM oauth_states WHERE created_at < ?")->execute([time() - 900]);
mosaelia_cookie("mosaelia_oauth", $state, 900);

if ($providerName === "vk") {
    $query = http_build_query([
        "response_type" => "code",
        "client_id" => $provider["client_id"],
        "redirect_uri" => $provider["redirect"],
        "state" => $state,
        "code_challenge" => mosaelia_pkce_challenge($verifier),
        "code_challenge_method" => "S256",
        "scope" => "vkid.personal_info",
    ]);
    header("Location: https://id.vk.com/authorize?" . $query);
    exit;
}

$query = http_build_query([
    "response_type" => "code",
    "client_id" => $provider["client_id"],
    "redirect_uri" => $provider["redirect"],
    "state" => $state,
]);
header("Location: https://oauth.yandex.ru/authorize?" . $query);
exit;
