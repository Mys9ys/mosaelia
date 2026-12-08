import { createLevel as level } from "./levels.js";

function g(...rows) {
    return rows.map((row) => row.trim().split(/\s+/));
}

export const JAN_LEVELS = [
    level("jan01", "У порога", g(
        "woodD wood  wood  wood  woodD",
        "wood  cloud cloud cloud wood",
        "stoneL porcelain porcelain porcelain stoneL",
        "stone stone stone stone stone"
    ), 2, 3),
    level("jan02", "Сосульки", g(
        "skyL  sky   skyL  sky   skyL",
        "azure skyL  azure skyL  azure",
        "porcelain azure porcelain azure porcelain",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("jan03", "Морозко", g(
        "sky   azure sky   azure sky",
        "ink   porcelain ink porcelain ink",
        "cloud cloud cloud cloud cloud",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan04", "Блины", g(
        "wood  wood  wood  wood  wood",
        "glow  sun   glow  sun   glow",
        "stone glow  stone glow  stone",
        "porcelain porcelain porcelain porcelain porcelain"
    ), 2, 3),
    level("jan05", "Каток", g(
        "skyL  sky   sky   sky   skyL",
        "sea   azure sea   azure sea",
        "wood  sea   wood  sea   wood",
        "stone stone stone stone stone"
    ), 2, 3),
    level("jan06", "Снегирь", g(
        "skyL  skyL  cloud skyL  skyL",
        "leafD rose  leafD rose  leafD",
        "wood  woodD wood woodD wood",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan07", "Рассвет", g(
        "glow  glow  sun   glow  glow",
        "skyL  glow  sun   glow  skyL",
        "cloud cloud cloud cloud cloud",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("jan08", "Термос", g(
        "woodD wood  wood  wood  woodD",
        "wood  azure wood azure wood",
        "stone stone stone stone stone",
        "stoneL cloud cloud cloud stoneL"
    ), 2, 3),
    level("jan09", "Уют", g(
        "ink   ink   glow  ink   ink",
        "wood  glow  glow  glow  wood",
        "lav   lav   lav   lav   lav",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan10", "Роща", g(
        "skyL  sky   sky   sky   skyL",
        "leafD leaf  leaf  leaf  leafD",
        "woodD wood  wood  wood  woodD",
        "leaf  leafD leaf leafD leaf"
    ), 2, 3),
    level("jan11", "Иней", g(
        "azure porcelain azure porcelain azure",
        "porcelain skyL porcelain skyL porcelain",
        "cloud cloud cloud cloud cloud",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan12", "Метель", g(
        "cloud cloud cloud cloud cloud",
        "cloud skyL  cloud skyL  cloud",
        "skyL  cloud skyL  cloud skyL",
        "wood  porcelain wood porcelain wood"
    ), 2, 3),
    level("jan13", "Бархат", g(
        "ink   lav   ink   lav   ink",
        "lav   rose  lav   rose  lav",
        "wood  wood  wood  wood  wood",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("jan14", "Стылый день", g(
        "sky   skyL  sky   skyL  sky",
        "azure azure azure azure azure",
        "sea   sea   sea   sea   sea",
        "stone stone stone stone stone"
    ), 2, 3),
    level("jan15", "Лыжня", g(
        "skyL  cloud cloud cloud skyL",
        "wood  wood  wood  wood  wood",
        "porcelain cloud cloud cloud porcelain",
        "stone stone stone stone stone"
    ), 2, 3),
    level("jan16", "Хоккей", g(
        "sea   sea   sea   sea   sea",
        "wood  glow  wood  glow  wood",
        "stone wood  stone wood stone",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan17", "Баня", g(
        "woodD wood  wood  wood  woodD",
        "wood  glow  glow  glow  wood",
        "stone stone stone stone stone",
        "cloud cloud cloud cloud cloud"
    ), 2, 3),
    level("jan18", "Чайник", g(
        "wood  wood  wood  wood  wood",
        "azure azure glow  azure azure",
        "stoneL stone stone stone stoneL",
        "porcelain cloud cloud cloud porcelain"
    ), 2, 3),
    level("jan19", "Пирог", g(
        "glow  sun   glow  sun   glow",
        "stone glow  stone glow  stone",
        "wood  wood  wood  wood  wood",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan20", "Сугроб", g(
        "skyL  skyL  skyL  skyL  skyL  skyL",
        "cloud porcelain porcelain porcelain porcelain cloud",
        "wood  wood  wood  wood  wood  wood",
        "stone stone stone stone stone stone"
    ), 2, 3),
    level("jan21", "Луна", g(
        "ink   ink   ink   ink   ink",
        "ink   sun   glow  sun   ink",
        "ink   ink   lav   ink   ink",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("jan22", "Сияние", g(
        "ink   lav   glow  lav   ink",
        "lav   glow  sun   glow  lav",
        "ink   azure glow  azure ink",
        "ink   ink   ink   ink   ink"
    ), 2, 3),
    level("jan23", "Север", g(
        "skyL  sky   skyL  sky   skyL",
        "sea   sea   sea   sea   sea",
        "woodD wood  wood  wood  woodD",
        "stone stone stone stone stone"
    ), 2, 3),
    level("jan24", "Хрусталь", g(
        "azure porcelain azure porcelain azure",
        "skyL  azure skyL  azure skyL",
        "porcelain cloud porcelain cloud porcelain",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan25", "Тропа", g(
        "leafD leaf  leaf  leaf  leafD",
        "wood  porcelain wood porcelain wood",
        "stone stone stone stone stone",
        "cloud cloud cloud cloud cloud"
    ), 2, 3),
    level("jan26", "Избушка", g(
        "roof  roof  roof  roof  roof",
        "wood  wood  wood  wood  wood",
        "woodD wood  glow  wood  woodD",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan27", "Дымок", g(
        "skyL  cloud cloud cloud skyL",
        "cloud cloud cloud cloud cloud",
        "wood  glow  wood  glow  wood",
        "stone stone stone stone stone"
    ), 2, 3),
    level("jan28", "Вьюга", g(
        "cloud cloud cloud cloud cloud",
        "cloud cloud cloud cloud cloud",
        "porcelain cloud porcelain cloud porcelain",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("jan29", "Стыль", g(
        "azure skyL azure skyL azure",
        "sky   azure sky   azure sky",
        "sea   sea   sea   sea   sea",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("jan30", "Вечер", g(
        "ink   glow  glow  glow  ink",
        "wood  glow  sun   glow  wood",
        "lav   lav   lav   lav   lav",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("jan31", "Костёр", g(
        "ink   ink   ink   ink   ink",
        "ink   glow  sun   glow  ink",
        "wood  woodD wood woodD wood",
        "stone stoneL stone stoneL stone"
    ), 2, 3)
];
