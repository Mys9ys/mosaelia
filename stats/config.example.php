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
    // group_id и service_token включают «50 монет за группу». client_secret — защищённый ключ VK.
    "auth" => [
        "vk" => [
            "client_id" => "",
            "client_secret" => "",
            "service_token" => "",
            "group_id" => "",
            "redirect" => "https://mosaelia.ru/stats/auth-callback.php",
        ],
        "yandex" => [
            "client_id" => "",
            "client_secret" => "",
            "redirect" => "https://mosaelia.ru/stats/auth-callback.php",
        ],
    ],
];
