import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs", "advent");
mkdirSync(outDir, { recursive: true });

const chests = [
    ["advent-chest-wood.jpg", "деревянный"],
    ["advent-chest-peach.jpg", "персиковый"],
    ["advent-chest-silver.jpg", "серебряный"],
    ["advent-chest-rose.jpg", "розовый"],
    ["advent-chest-emerald.jpg", "изумрудный"],
    ["advent-chest-ruby.jpg", "рубиновый"],
    ["advent-chest-gold.jpg", "золотой"]
];

const rewards = [
    "25 монет",
    "перемешать",
    "30 монет",
    "отмена",
    "40 монет",
    "20 монет и перемешать",
    "120 монет, палочка и слот",
    "30 монет",
    "отмена",
    "40 монет",
    "перемешать",
    "50 монет",
    "палочка",
    "180 монет, перемешать, отмена, палочка и слот"
];

const december = [
    "До нового года две недели. В первом окошке уже горит огонёк.",
    "Перемешай вечер, как колоду: лишнее вниз, тёплое наверх.",
    "За окном темнеет рано. В сундуке как раз на чай и на картину.",
    "Самый короткий день года. Один ход можно отменить, суету тоже.",
    "Гирлянду можно не снимать. Сорок монет уже лежат в окошке.",
    "Завтра щедрый день. Сегодня в сундуке монеты и перемешивание.",
    "Седьмой день. Этот сундук самый полный на первой неделе.",
    "Неделя подарков не кончилась. Окошко снова деревянное, приз новый.",
    "Между ёлкой и оливье остался один тихий ход.",
    "В окне уже ночь, в игре ещё светло.",
    "До главного тоста три дня. В сундуке снова тёплый цвет.",
    "Пахнет мандаринами. В окошке пятьдесят монет.",
    "Завтра полночь. Сегодня в сундуке палочка.",
    "Последний день года. Золотой сундук собран до краёв."
];

const january = [
    "С Новым годом. Первое окошко года уже открыто.",
    "Каникулы только начались. Колоду можно перемешать не спеша.",
    "Третий день января тихий. Сундук тоже не торопится.",
    "Праздники ещё длятся. Спешку можно отменить.",
    "До Рождества два дня. В окошке сорок монет.",
    "Сочельник. Завтра самый светлый сундук этой недели.",
    "Рождество. Седьмой день, и сундук снова самый щедрый.",
    "Святки начались. Деревянное окошко открывается по второму кругу.",
    "Снег за окном, в копилке ещё тридцать монет.",
    "До финала четыре окошка. Серебро снова на месте.",
    "Перемешай колоду и планы на вечер.",
    "Зима в самом мягком месте. Пятьдесят монет ждут в окошке.",
    "Завтра последнее окошко. Сегодня палочка.",
    "Святки на исходе. Золотой сундук в последний раз полный."
];

function dateLabel(month, day) {
    return `${day} ${month === 12 ? "декабря" : "января"}`;
}

function days(year, month, start, wishes) {
    return wishes.map((wish, index) => {
        const day = start + index;
        const chest = chests[index % 7];
        return {
            when: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} 10:00`,
            label: dateLabel(month, day),
            day,
            monthName: month === 12 ? "декабря" : "января",
            index,
            wish,
            reward: rewards[index],
            file: chest[0],
            chest: chest[1],
            peak: index === 6 || index === 13
        };
    });
}

const posts = [
    ...days(2026, 12, 18, december),
    ...days(2027, 1, 1, january)
];

const md = [
    "# Посты адвента для группы ВКонтакте",
    "",
    "28 записей: 18–31 декабря 2026 и 1–14 января 2027. Время каждый день 10:00 по Москве.",
    "В игре автопостинга нет. В группе открой отложенные записи и поставь время из заголовка.",
    "К записи приложи картинку из строки «Картинка» или скрин карточки из `banners.html`.",
    "Один и тот же сундук повторяется через неделю: день 1 и день 8, день 2 и день 9, и так до золотого на 7 и 14.",
    "",
    ...posts.flatMap((post) => [
        `## ${post.label}, ${post.when}`,
        "",
        `Картинка: img/${post.file}`,
        "",
        "```",
        `🎁 День ${post.index + 1} из 14. ${post.label}`,
        "",
        `В окошке ${post.chest} сундук.`,
        `Внутри: ${post.reward}.`,
        "",
        post.wish,
        "Зайди в игру и забери свой день. Пропущенное окошко откроется за ролик.",
        "```",
        ""
    ])
].join("\n");

const cards = posts.map((post) => `
<article class="card${post.peak ? " peak" : ""}">
  <div class="paper"></div>
  <div class="face">
    <div class="garland">
      <img src="../../img/advent-snow.jpg" alt="">
      <img src="../../img/advent-bauble.jpg" alt="">
      <img src="../../img/advent-sprig.jpg" alt="">
      <img class="candy" src="../../img/advent-candy.jpg" alt="">
    </div>
    <div class="window">
      <img class="chest" src="../../img/${post.file}" alt="">
      <span class="date">${post.day}</span>
      <span class="seq">${post.index + 1}</span>
    </div>
    <p class="kicker">${post.monthName}</p>
    <div class="copy">
      <p class="reward">${post.reward}</p>
      <p class="wish">${post.wish}</p>
    </div>
  </div>
</article>`).join("\n");

const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Адвент — карточки для группы</title>
<style>
  body { margin: 0; background: #f3e6d4; font-family: system-ui, sans-serif; color: #3a2a22; }
  h1 { position: relative; z-index: 1; font-weight: 700; text-align: center; padding: 28px 16px 0; font-size: 28px; }
  p.note { position: relative; z-index: 1; text-align: center; max-width: 420px; margin: 10px auto 24px; padding: 8px 14px; border-radius: 14px; background: rgba(255, 248, 238, 0.94); font-size: 14px; color: #5c4636; }
  .sheet { position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 22px; justify-content: center; padding: 0 16px 48px; }
  body::before { content: ""; position: fixed; inset: 0; background: url("../../img/advent-wallpaper.jpg") repeat; background-size: 560px; opacity: 0.45; pointer-events: none; }
  .card { position: relative; width: 360px; overflow: hidden; border-radius: 28px; background: #f3e6d4; box-shadow: 0 12px 28px rgba(90, 50, 20, 0.16); }
  .paper { position: absolute; inset: 0; background: url("../../img/advent-wallpaper.jpg") repeat; background-size: 560px; opacity: 0.45; pointer-events: none; }
  .face { position: relative; z-index: 1; padding: 16px 18px 18px; text-align: center; }
  .garland { display: flex; justify-content: space-between; align-items: center; margin: 0 6px 14px; background: linear-gradient(#c4a06a, #c4a06a) center / 100% 1px no-repeat; }
  .garland img { width: 46px; height: 46px; object-fit: cover; border-radius: 50%; background: #f6efe4; box-shadow: 0 3px 8px rgba(90, 50, 20, 0.16); }
  .garland .candy { transform: rotate(14deg); }
  .window { position: relative; box-sizing: border-box; width: 220px; height: 220px; margin: 0 auto; padding: 8px; border-radius: 18px; background: linear-gradient(180deg, #fff8ee, #f0ddc4); box-shadow: inset 0 0 0 3px #8d6230; }
  .peak .window { box-shadow: inset 0 0 0 3px #c9a46a; }
  img.chest { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 42%; border-radius: 12px; background: #f6efe4; }
  .date { position: absolute; left: 16px; bottom: 14px; font-size: 28px; font-weight: 800; line-height: 1; color: #3a2a22; text-shadow: 0 1px 0 #fff8ee, 0 0 8px #fff8ee; }
  .seq { position: absolute; top: 14px; right: 16px; font-size: 13px; font-weight: 700; color: #b3a394; text-shadow: 0 1px 0 #fff8ee; }
  .kicker { margin: 10px 0 0; letter-spacing: 0.14em; text-transform: uppercase; font-size: 12px; font-weight: 800; color: #a85a48; }
  .copy { margin-top: 10px; padding: 10px 12px 12px; border-radius: 16px; background: rgba(255, 248, 238, 0.94); }
  .reward { margin: 0 0 4px; font-weight: 800; font-size: 18px; }
  .wish { margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: 16px; line-height: 1.4; }
</style>
</head>
<body>
<h1>Окошки адвента</h1>
<p class="note">28 карточек для постов в 10:00. У седьмого и четырнадцатого дня золотая рамка окошка.</p>
<div class="sheet">
${cards}
</div>
</body>
</html>
`;

writeFileSync(join(outDir, "posts.md"), md, "utf8");
writeFileSync(join(outDir, "banners.html"), html, "utf8");
console.log("posts", posts.length);
