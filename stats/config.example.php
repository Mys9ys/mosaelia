<?php
return [
    "key" => "CHANGE_ME",
    "ingest_token" => "mosaelia-local-ingest",
    // Пока user пустой, статистика остаётся в stats/data/*.
    // На Beget: создай базу MySQL, впиши имя, пользователя и пароль, залей config.php
    // и один раз открой /stats/migrate.php?k=КЛЮЧ
    "db" => [
        "dsn" => "mysql:host=localhost;dbname=mosaelia;charset=utf8mb4",
        "user" => "",
        "pass" => "",
    ],
    // Вход только на mosaelia.ru. Пока client_id пустой, кнопок входа нет.
    // VK ID: https://id.vk.com  Яндекс OAuth: https://oauth.yandex.ru
    // redirect в кабинете приложения должен совпасть с полем redirect.
    // group_id и service_token включают «100 монет за группу». client_secret — защищённый ключ VK.
    // service_token — ключ сообщества (Управление → Дополнительно → Работа с API), не сервисный ключ приложения:
    // ключ приложения VK не пускает к списку участников.
    "auth" => [
        "vk" => [
            "client_id" => "",
            "client_secret" => "",
            "service_token" => "",
            "group_id" => "",
            // Игра внутри VK (приложение 54764345). Защищённый ключ этой игры,
            // чтобы награда за группу узнала тот же профиль и не выдалась второй раз.
            "game_client_id" => "54764345",
            "game_client_secret" => "",
            "redirect" => "https://mosaelia.ru/api/auth/vk/callback",
        ],
        "yandex" => [
            "client_id" => "",
            "client_secret" => "",
            "redirect" => "https://mosaelia.ru/stats/auth-callback.php",
        ],
    ],
];
