import { createLevel as level } from "./levels.js";

function g(...rows) {
    return rows.map((row) => row.trim().split(/\s+/));
}

export const NOV_LEVELS = [
    level("nov01", "Листопад", g(
        "skyL  cloud skyL  cloud skyL",
        "leaf  leafD leaf  leafD leaf",
        "leafL leaf  leafL leaf  leafL",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("nov02", "Туман", g(
        "cloud cloud skyL  cloud cloud",
        "skyL  stoneL stoneL skyL  skyL",
        "leaf  leafL leaf  leafL leaf",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("nov03", "Дождь", g(
        "ink   sky   ink   sky   ink",
        "sea   sea   sea   sea   sea",
        "stone stoneL stone stoneL stone",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("nov04", "Зонт", g(
        "skyL  cloud cloud cloud skyL",
        "rose  rose  rose  rose  rose",
        "wood  wood  wood  wood  wood",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("nov05", "Лужи", g(
        "cloud skyL  cloud skyL  cloud",
        "leaf  sea   leaf  sea   leaf",
        "sea   sea   stoneL sea   sea",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("nov06", "Каштан", g(
        "sky   sky   sky   sky   sky",
        "leafL leaf  leafD leaf  leafL",
        "leaf  woodD wood  woodD leaf",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("nov07", "Жёлудь", g(
        "leaf  leafL leaf  leafL leaf",
        "leafD woodD wood  woodD leafD",
        "leaf  wood  wood  wood  leaf",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("nov08", "Гриб", g(
        "leaf  leafL leaf  leafL leaf",
        "wood  stoneL wood  stoneL wood",
        "leafD glow  leafD sun   leafD",
        "leaf  leaf  leaf  leaf  leaf"
    ), 2, 3),
    level("nov09", "Рябина", g(
        "sky   sky   sky   sky   sky   sky",
        "leaf  glow  leaf  glow  leaf  glow",
        "leafL leaf  leafL leaf  leafL leaf",
        "wood  wood  wood  wood  wood  wood"
    ), 2, 3),
    level("nov10", "Аллея", g(
        "leafL leaf  leafL leaf  leafL",
        "wood  wood  wood  wood  wood",
        "glow  sun   glow  bloomY glow",
        "leaf  leafD leaf  leafD leaf"
    ), 2, 3),
    level("nov11", "Плед", g(
        "rose  rose  lav   lav   rose",
        "wood  wood  wood  wood  wood",
        "leaf  leafL leaf  leafL leaf",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("nov12", "Чай", g(
        "woodD wood  wood  wood  woodD",
        "wood  glow  glow  glow  wood",
        "porcelain porcelain porcelain porcelain porcelain",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("nov13", "Свеча", g(
        "ink   ink   ink   ink   ink",
        "ink   glow  sun   glow  ink",
        "wood  glow  glow  glow  wood",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("nov14", "Книга", g(
        "wood  wood  wood  wood  wood",
        "wood  skyL  sky   skyL  wood",
        "wood  leaf  glow  leaf  wood",
        "woodD wood  wood  wood  woodD"
    ), 2, 3),
    level("nov15", "Окно", g(
        "wood  wood  wood  wood  wood",
        "wood  cloud skyL  cloud wood",
        "wood  leaf  glow  leaf  wood",
        "woodD wood  wood  wood  woodD"
    ), 2, 3),
    level("nov16", "Ветер", g(
        "skyL  cloud cloud sky   skyL",
        "cloud leaf  leafL leaf  cloud",
        "leaf  leafD leaf  leafD leaf",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("nov17", "Парк", g(
        "sky   sky   sky   sky   sky   sky",
        "leaf  wood  wood  wood  wood  leaf",
        "leafL sea   sea   sea   sea  leafL",
        "leaf  leafD leaf  leaf  leafD leaf"
    ), 2, 3),
    level("nov18", "Дорожка", g(
        "leaf  leafL leaf  leafL leaf",
        "stone stone stone stone stone",
        "stoneL wood  wood  wood  stoneL",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("nov19", "Фонари", g(
        "ink   glow  ink   glow  ink   ink",
        "wood  wood  wood  wood  wood  wood",
        "leaf  leafL leaf  leafL leaf  leaf",
        "stoneL stone stone stone stone stoneL"
    ), 2, 3),
    level("nov20", "Пирог", g(
        "wood  wood  wood  wood  wood",
        "glow  sun   glow  sun   glow",
        "stoneL porcelain porcelain porcelain stoneL",
        "woodD wood  wood  wood  woodD"
    ), 2, 3),
    level("nov21", "Урожай", g(
        "leaf  leafL leaf  leafL leaf  leaf",
        "glow  sun   glow  sun   glow  leaf",
        "wood  wood  wood  wood  wood  wood",
        "stone stoneL stone stoneL stone stone"
    ), 2, 3),
    level("nov22", "Корзина", g(
        "leafL leaf  leafL leaf  leafL",
        "wood  wood  wood  wood  wood",
        "glow  sun   glow  bloomY glow",
        "leaf  leafD leaf  leafD leaf"
    ), 2, 3),
    level("nov23", "Сова", g(
        "ink   sun   ink   sun   ink",
        "leafD lav   ink   lav   leafD",
        "leaf  leaf  leaf  leaf  leaf",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("nov24", "Костёр", g(
        "ink   ink   ink   ink   ink",
        "ink   glow  sun   glow  ink",
        "wood  woodD wood  woodD wood",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("nov25", "Мокрый день", g(
        "ink   sky   ink   sky   ink",
        "sea   sea   sea   sea   sea",
        "stone stoneL stone stoneL stone",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("nov26", "Иней", g(
        "skyL  porcelain skyL porcelain skyL",
        "cloud cloud cloud cloud cloud",
        "leafL leaf  leafL leaf  leafL",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("nov27", "Последний лист", g(
        "sky   sky   sky   sky   sky",
        "leafD leaf  glow  leaf  leafL",
        "wood  wood  wood  wood  wood",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("nov28", "Облака", g(
        "cloud cloud cloud cloud cloud",
        "skyL  cloud skyL  cloud skyL",
        "leaf  leafL leaf  leafL leaf",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("nov29", "Закат", g(
        "glow  glow  sun   glow  glow",
        "leaf  leafL leaf  leafL leaf",
        "wood  wood  wood  wood  wood",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("nov30", "Ноябрь", g(
        "ink   ink   glow  ink   ink",
        "ink   glow  sun   glow  ink",
        "wood  wood  wood  wood  wood",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3)
];
