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
];
