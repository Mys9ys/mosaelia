import { createLevel as level } from "./levels.js";

function g(...rows) {
    return rows.map((row) => row.trim().split(/\s+/));
}

export const DEC_LEVELS = [
    level("dec01", "Первый снег", g(
        "skyL  cloud cloud cloud skyL",
        "cloud porcelain porcelain porcelain cloud",
        "stoneL skyL  cloud skyL  stoneL",
        "wood  woodD wood  woodD wood"
    ), 2, 3),
    level("dec02", "Снежинка", g(
        "skyL  sky   skyL  sky   skyL",
        "sky   azure porcelain azure sky",
        "skyL  porcelain sky porcelain skyL",
        "wood  stoneL stone stoneL wood"
    ), 2, 3),
    level("dec03", "Игрушка", g(
        "ink   ink   skyL  ink   ink",
        "ink   glow  sun   glow  ink",
        "wood  rose  glow  rose  wood",
        "woodD wood  wood  wood  woodD"
    ), 2, 3),
    level("dec04", "Мороз", g(
        "sky   azure sky   azure sky",
        "porcelain ink  porcelain ink  porcelain",
        "azure porcelain skyL porcelain azure",
        "stoneL cloud stoneL cloud stoneL"
    ), 2, 3),
    level("dec05", "Санки", g(
        "skyL  skyL  cloud skyL  skyL",
        "cloud stoneL stoneL stoneL cloud",
        "wood  wood  wood  wood  wood",
        "stone porcelain porcelain porcelain stone"
    ), 2, 3),
    level("dec06", "Снеговик", g(
        "skyL  cloud skyL  cloud skyL",
        "cloud porcelain porcelain porcelain cloud",
        "cloud porcelain glow  porcelain cloud",
        "stoneL porcelain porcelain porcelain stoneL"
    ), 2, 3),
    level("dec07", "Лыжня", g(
        "sky   skyL  sky   skyL  sky",
        "cloud cloud cloud cloud cloud",
        "wood  porcelain cloud porcelain wood",
        "stone stone stone stone stone"
    ), 2, 3),
    level("dec08", "Коньки", g(
        "skyL  sky   sky   sky   skyL",
        "sea   azure azure azure sea",
        "sea   porcelain sea porcelain sea",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("dec09", "Варежки", g(
        "rose  lav   rose  lav   rose",
        "wood  wood  wood  wood  wood",
        "porcelain cloud cloud cloud porcelain",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("dec10", "Гирлянда", g(
        "ink   glow  sun   glow  ink",
        "glow  glow  glow  glow  glow",
        "wood  woodD wood  woodD wood",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("dec11", "Свеча", g(
        "ink   ink   ink   ink   ink",
        "ink   glow  sun   glow  ink",
        "wood  glow  glow  glow  wood",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("dec12", "Какао", g(
        "woodD wood  wood  wood  woodD",
        "wood  glow  glow  glow  wood",
        "porcelain porcelain porcelain porcelain porcelain",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("dec13", "Пряник", g(
        "wood  wood  wood  wood  wood",
        "glow  sun   glow  sun   glow",
        "stone glow  stone glow  stone",
        "woodD woodD woodD woodD woodD"
    ), 2, 3),
    level("dec14", "Подарок", g(
        "roof  roof  glow  roof  roof",
        "wood  wood  wood  wood  wood",
        "rose  rose  lav   rose  rose",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("dec15", "Колокольчик", g(
        "skyL  skyL  skyL  skyL  skyL",
        "sun   glow  sun   glow  sun",
        "stone stone stone stone stone",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("dec16", "Звезда", g(
        "ink   ink   sun   ink   ink",
        "ink   glow  sun   glow  ink",
        "lav   glow  sun   glow  lav",
        "ink   ink   ink   ink   ink"
    ), 2, 3),
    level("dec17", "Шарф", g(
        "rose  rose  rose  rose  rose",
        "lav   lav   lav   lav   lav",
        "wood  wood  wood  wood  wood",
        "cloud cloud cloud cloud cloud"
    ), 2, 3),
    level("dec18", "Сугробы", g(
        "skyL  skyL  skyL  skyL  skyL  skyL",
        "cloud cloud cloud cloud cloud cloud",
        "porcelain porcelain cloud porcelain porcelain porcelain",
        "wood  wood  wood  wood  wood  wood"
    ), 2, 3),
    level("dec19", "Закат", g(
        "glow  glow  sun   glow  glow",
        "rose  glow  sun   glow  rose",
        "sea   sea   sea   sea   sea",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("dec20", "Снегопад", g(
        "cloud cloud cloud cloud cloud",
        "skyL  cloud skyL  cloud skyL",
        "cloud skyL  cloud skyL  cloud",
        "porcelain porcelain porcelain porcelain porcelain"
    ), 2, 3),
    level("dec21", "Ёлочка", g(
        "ink   ink   sun   ink   ink",
        "ink   leafD leaf  leafD ink",
        "leafD leaf  leaf  leaf  leafD",
        "woodD wood  wood  wood  woodD"
    ), 2, 3),
    level("dec22", "Олень", g(
        "skyL  sky   skyL  sky   skyL",
        "woodD wood  wood  wood  woodD",
        "stone woodD wood woodD stone",
        "leafD leaf  leaf  leaf  leafD"
    ), 2, 3),
    level("dec23", "Сказка", g(
        "ink   lav   ink   lav   ink",
        "glow  porcelain glow porcelain glow",
        "wood  wood  wood  wood  wood",
        "stoneL cloud cloud cloud stoneL"
    ), 2, 3),
    level("dec24", "Мишура", g(
        "glow  sun   glow  sun   glow",
        "azure glow  azure glow  azure",
        "rose  glow  rose  glow  rose",
        "wood  wood  wood  wood  wood"
    ), 2, 3),
    level("dec25", "Снежная", g(
        "skyL  porcelain skyL porcelain skyL",
        "cloud cloud cloud cloud cloud",
        "sea   cloud sea   cloud sea",
        "stoneL stone stone stone stoneL"
    ), 2, 3),
    level("dec26", "Святки", g(
        "wood  wood  wood  wood  wood",
        "glow  sun   glow  sun   glow",
        "porcelain azure porcelain azure porcelain",
        "stone stoneL stone stoneL stone"
    ), 2, 3),
    level("dec27", "Полночь", g(
        "ink   ink   ink   ink   ink",
        "ink   sun   glow  sun   ink",
        "ink   glow  glow  glow  ink",
        "ink   ink   ink   ink   ink"
    ), 2, 3),
    level("dec28", "Фейерверк", g(
        "ink   glow  ink   rose  ink",
        "rose  sun   glow  sun   lav",
        "ink   azure ink   glow  ink",
        "ink   ink   ink   ink   ink"
    ), 2, 3),
    level("dec29", "Мандарины", g(
        "wood  wood  wood  wood  wood",
        "glow  sun   glow  sun   glow",
        "glow  glow  glow  glow  glow",
        "stoneL porcelain porcelain porcelain stoneL"
    ), 2, 3),
    level("dec30", "Письмо", g(
        "porcelain porcelain porcelain porcelain porcelain",
        "azure azure azure azure azure",
        "wood  wood  wood  wood  wood",
        "stone stone stone stone stone"
    ), 2, 3),
    level("dec31", "Новый год", g(
        "ink   glow  sun   glow  ink",
        "glow  sun   sun   sun   glow",
        "wood  glow  glow  glow  wood",
        "stoneL glow  stone glow  stoneL"
    ), 2, 3)
];
