import { APP_VERSION_SHORT } from "./version.js?v=5";
import { COLORS, LEVELS as CAMPAIGN, tilesFor } from "./levels.js?v=59";
import { FRAMES } from "./frames.js?v=59";
import { HW_LEVELS } from "./halloween.js?v=59";
import {
    calendarDayRecordValid,
    calendarLevelsForIso,
    calendarMonthParts,
    calendarMonthsForPager,
    calendarPagerYears
} from "./calendar-levels.js?v=5";
import { daysInMonth, isoDay, mondayIndex, MONTHS_RU, moscowParts, octIndexForIso, todayIso } from "./calendar.js?v=60";
import {
    ADVENT_CHESTS,
    ADVENT_LENGTH,
    ADVENT_REWARDS,
    adventCurrent,
    adventDateLabel,
    adventDayState,
    adventIso,
    adventRewardText,
    visibleAdvents
} from "./advent.js?v=4";
import { createPlatform } from "./platform/index.js?v=106";
import { accountState, authAllowed, claimVkGroup, loadAuthProviders, logoutAccount, queueAccountSave, startLogin } from "./auth.js?v=106";
import { fetchLeaders, fetchRanks, fetchShopStats, guestId, track } from "./stats.js?v=103";

const LEVELS = CAMPAIGN.concat(HW_LEVELS);

const STACK_COUNT = 5;
const STACK_VISIBLE = 6;
const STACK_PAD_TOP = 8;
const STACK_PAD_BOT = 10;
const UNDO_MAX = 5;
const SHUFFLE_MAX = 3;
const WAND_MAX = 2;
const REWARD = 50;
const REPLAY_REWARD = 5;
const CLEAN_BONUS = 25;
const DAILY_BONUS = 20;
const RANK_PLACE_COIN = 10;
const RANK_PLACE_CAP = 50;
const AD_HELP_MAX = 3;
const CHEST_INTERVAL_MS = 4 * 3600 * 1000;
const CHEST_COINS = 30;
const BOOSTER_STOCK_MAX = 9;
const SHOP_BUY_DAILY_MAX = 2;
const SHOP_BOOSTER = {
    shuffles: { label: "Перемешать", price: 35, max: SHUFFLE_MAX },
    undos: { label: "Отмена", price: 28, max: UNDO_MAX },
    wands: { label: "Палочка", price: 48, max: WAND_MAX },
    extraTokens: { label: "Слот", price: 55, max: 3 }
};
const SHOP_CHEST_ART = [
    "shop-chest.jpg"
];
const SHOP_BOOSTER_CLASS = {
    shuffles: "booster-shuffle",
    undos: "booster-undo",
    wands: "booster-wand",
    extraTokens: "booster-extra"
};

const SHOP_CHEST_ART_V = 69;

function shopChestArtSrc() {
    const iso = todayIso();
    let h = 0;
    for (let i = 0; i < iso.length; i++) h = (h * 31 + iso.charCodeAt(i)) | 0;
    const file = SHOP_CHEST_ART[Math.abs(h) % SHOP_CHEST_ART.length];
    return `img/${file}?v=${SHOP_CHEST_ART_V}`;
}
const NEWS_ID = "2026-12-15-advent";
const NEWS_PAGE_COUNT = 3;
const HINT = "Выложи плитки в канавки. Три одинаковых сверху — в рамку";

window.__mosBoot?.prog(72, "Платформа…");
const platform = await Promise.race([
    createPlatform(),
    new Promise((_, reject) => {
        setTimeout(() => reject(new Error("platform")), 20000);
    })
]).catch(async (err) => {
    console.warn("Платформа не ответила, открываю локальную копию", err);
    const { createStub } = await import("./platform/stub.js?v=105");
    const fallback = createStub();
    await fallback.init();
    return fallback;
});

const $ = (id) => document.getElementById(id);

const ui = {
    screens: {
        menu: $("screen-menu"),
        howto: $("screen-howto"),
        gallery: $("screen-gallery"),
        bonus: $("screen-bonus"),
        advent: $("screen-advent"),
        shop: $("screen-shop"),
        leaders: $("screen-leaders"),
        play: $("screen-play")
    },
    mosaic: $("mosaic"),
    frame: $("frame"),
    stacks: $("stacks"),
    hand: $("hand"),
    deck: $("deck"),
    deckCount: $("deck-count"),
    coins: $("coins"),
    menuCoins: $("menu-coins"),
    menuProgress: $("menu-progress"),
    playBtn: $("play-btn"),
    levelName: $("level-name"),
    hint: $("hint"),
    overlay: $("overlay"),
    winTitle: $("win-title"),
    winCopy: $("win-copy"),
    reward: $("reward"),
    claim: $("claim"),
    retry: $("retry"),
    winMenu: $("win-menu"),
    menuBtn: $("menu-btn"),
    mute: $("mute"),
    moves: $("moves"),
    winMoves: $("win-moves"),
    winStars: $("win-stars"),
    winShare: $("win-share"),
    winClean: $("win-clean"),
    winRankList: $("win-rank-list"),
    rankCaption: $("rank-caption"),
    rankFoot: $("rank-foot"),
    leadersList: $("leaders-list"),
    leadersMe: $("leaders-me"),
    leadersFoot: $("leaders-foot"),
    leadersSub: $("leaders-sub"),
    leadersPager: $("leaders-pager"),
    leadersPageLabel: $("leaders-page-label"),
    leadersPrev: $("leaders-prev"),
    leadersNext: $("leaders-next"),
    leadersShopBlock: $("leaders-shop-block"),
    leadersUseBlock: $("leaders-use-block"),
    shuffle: $("shuffle"),
    undo: $("undo"),
    extra: $("extra"),
    extraUses: $("extra-uses"),
    wand: $("wand"),
    shuffleUses: $("shuffle-uses"),
    undoUses: $("undo-uses"),
    wandUses: $("wand-uses"),
    toast: $("toast"),
    fx: $("fx"),
    galleryGrid: $("gallery-grid"),
    gallerySheet: $("gallery-sheet"),
    galleryPage1: $("gallery-page-1"),
    galleryPage2: $("gallery-page-2"),
    galleryPage3: $("gallery-page-3"),
    galleryPageHw: $("gallery-page-hw"),
    galleryPageSoon: $("gallery-page-soon")
};

let galleryPage = 1;
let pendingDaily = false;
let pendingCalIso = "";
let overlayBack = "menu";
let browsingRanks = false;
let stackFit = { shown: STACK_VISIBLE, peek: 18 };

function readTilePx() {
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:var(--tile);height:var(--tile)";
    document.getElementById("app").appendChild(probe);
    const tile = probe.getBoundingClientRect().width || 40;
    probe.remove();
    return tile;
}

function measureStackFit() {
    void ui.screens.play.offsetHeight;
    const h = ui.stacks.getBoundingClientRect().height || parseFloat(getComputedStyle(ui.stacks).height) || 180;
    if (h < 40) return stackFit;
    const tile = readTilePx();
    const inner = Math.max(tile, h - STACK_PAD_TOP - STACK_PAD_BOT);
    const peek = (inner - tile) / (STACK_VISIBLE - 1);
    stackFit = { shown: STACK_VISIBLE, peek };
    return stackFit;
}

function syncViewport() {
    const h = Math.round(window.visualViewport?.height || window.innerHeight || 0);
    if (h > 40) document.documentElement.style.setProperty("--app-h", `${h}px`);
    if (screen === "play") {
        fitPlayMosaic();
        if (ui.stacks?.childElementCount) renderStacks();
    }
}

let tileSeq = 1;
let busy = false;
let paused = false;
let toastTimer = 0;
let audioCtx = null;
let screen = "menu";

function defaultSave() {
    return {
        coins: 0,
        mute: false,
        unlocked: 0,
        completed: [],
        seenHowto: false,
        dev: false,
        shuffles: SHUFFLE_MAX,
        undos: UNDO_MAX,
        wands: WAND_MAX,
        extraUsed: false,
        bestMoves: {},
        bestStars: {},
        cleanRuns: {},
        framesOwned: ["oak"],
        frame: "oak",
        dailyDate: "",
        dailyBest: 0,
        dailyLevel: "",
        dailyStars: 0,
        dailyClean: false,
        calDays: {},
        calAds: {},
        adHelpDate: "",
        adHelps: 0,
        chestAt: 0,
        extraTokens: 0,
        shopBuyDate: "",
        shopBuys: {},
        seenNews: "",
        advent: {},
        vkGroupVisit: 0
    };
}

window.__mosBoot?.prog(86, "Прогресс…");
const save = { ...defaultSave(), ...((await platform.load()) || {}) };
await loadAuthProviders();

const state = {
    levelIndex: 0,
    mosaic: [],
    stacks: [],
    deck: [],
    hand: null,
    shuffles: SHUFFLE_MAX,
    undos: UNDO_MAX,
    extraUsed: false,
    extraAdUsed: false,
    wands: WAND_MAX,
    history: [],
    won: false,
    claimed: false,
    moves: 0,
    usedShuffle: false,
    usedWand: false,
    dailyMode: false,
    calIso: "",
    payout: REWARD,
    leaderBoard: "clears",
    leaderShopItem: "shuffles",
    leaderUseItem: "shuffles",
    leaderPeriod: "week",
    leaderPage: 1,
    shopStats: null,
    calViewY: 0,
    calViewM: 0
};

function persist() {
    Promise.resolve(platform.save(save)).catch(() => {});
    queueAccountSave(save);
}

function readCount(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback;
}

function syncBoosters() {
    save.shuffles = state.shuffles;
    save.undos = state.undos;
    save.wands = state.wands;
    save.extraUsed = state.extraUsed;
    persist();
}

function applyBoostersFromSave() {
    state.shuffles = readCount(save.shuffles, SHUFFLE_MAX);
    state.undos = readCount(save.undos, UNDO_MAX);
    state.wands = readCount(save.wands, WAND_MAX);
    state.extraUsed = Boolean(save.extraUsed);
}

function isDev() {
    return Boolean(save.dev);
}

const NY_BANNER_JAN_LAST = 15;

function halloweenLive() {
    if (isDev()) return true;
    const q = new URLSearchParams(location.search);
    if (q.has("hw") || q.has("shot")) return true;
    return todayIso() >= "2026-10-15";
}

/** Баннер в меню: декабрь и 1–15 января (МСК). */
function newYearBannerLive() {
    if (isDev()) return true;
    const q = new URLSearchParams(location.search);
    if (q.has("ny")) return true;
    const { m, day } = moscowParts();
    if (m === 12) return true;
    if (m === 1 && day <= NY_BANNER_JAN_LAST) return true;
    return false;
}

function syncHalloweenUi() {
    const live = halloweenLive();
    const tab = $("gallery-page-hw");
    if (tab) tab.hidden = !live;
    if (!live && galleryPage === 4) galleryPage = 1;
}

function syncNewYearBanner() {
    const banner = $("ny-banner");
    if (banner) banner.hidden = !newYearBannerLive();
}

function fitPlayMosaic() {
    const wrap = ui.frame?.parentElement;
    if (!wrap || !ui.frame || !ui.mosaic || screen !== "play") return;
    const level = currentLevel();
    const cols = Math.max(1, level?.cols || 5);
    const rows = Math.max(1, level?.rows || 4);
    ui.mosaic.style.width = "";
    ui.mosaic.style.height = "";
    const wrapBox = wrap.getBoundingClientRect();
    if (wrapBox.width < 20 || wrapBox.height < 20) return;
    const frameCs = getComputedStyle(ui.frame);
    const inner = ui.frame.querySelector(".frame-inner");
    const innerCs = inner ? getComputedStyle(inner) : null;
    const chromeX = (parseFloat(frameCs.paddingLeft) || 0)
        + (parseFloat(frameCs.paddingRight) || 0)
        + (innerCs ? (parseFloat(innerCs.paddingLeft) || 0) + (parseFloat(innerCs.paddingRight) || 0) : 0);
    const chromeY = (parseFloat(frameCs.paddingTop) || 0)
        + (parseFloat(frameCs.paddingBottom) || 0)
        + (innerCs ? (parseFloat(innerCs.paddingTop) || 0) + (parseFloat(innerCs.paddingBottom) || 0) : 0);
    const maxW = Math.max(48, Math.min(wrapBox.width, 340) - chromeX);
    const maxH = Math.max(48, wrapBox.height - chromeY);
    const cell = Math.min(maxW / cols, maxH / rows);
    const w = Math.floor(cell * cols);
    const h = Math.floor(cell * rows);
    ui.mosaic.style.width = `${w}px`;
    ui.mosaic.style.height = `${h}px`;
    ui.mosaic.style.maxWidth = "none";
    ui.mosaic.style.maxHeight = "none";
    ui.mosaic.style.aspectRatio = "auto";
}

function isUnlocked(index) {
    const level = LEVELS[index];
    const w = wingOf(level);
    if (isDev() || save.completed.includes(level?.id)) return true;
    if (w === 4) {
        if (!halloweenLive()) return false;
        const i = HW_LEVELS.findIndex((item) => item.id === level.id);
        return i === 0 || save.completed.includes(HW_LEVELS[i - 1]?.id);
    }
    if (w > 3) return false;
    if (w === 2 && !workshop2Open()) return false;
    if (w === 3 && !workshop3Open()) return false;
    const first3 = LEVELS.findIndex((item) => wingOf(item) === 3);
    const gate = workshop3Open() && first3 >= 0 ? first3 : 0;
    return index <= Math.max(save.unlocked, gate);
}

function wingOf(level) {
    return level.wing || 1;
}

function workshop2Open() {
    return isDev() || LEVELS.filter((level) => wingOf(level) === 1).every((level) => save.completed.includes(level.id));
}

function workshop3Open() {
    return isDev() || LEVELS.filter((level) => wingOf(level) === 2).every((level) => save.completed.includes(level.id));
}

function campaignCompletedCount() {
    return save.completed.filter((id) => {
        const level = LEVELS.find((item) => item.id === id);
        return level && wingOf(level) < 4;
    }).length;
}

const TITLE_STEPS = [10, 24, 50, 75, 100];

function playerTitle() {
    const n = campaignCompletedCount();
    if (n >= TITLE_STEPS[4]) return "Король мозаик";
    if (n >= TITLE_STEPS[3]) return "Хранитель галереи";
    if (n >= TITLE_STEPS[2]) return "Мастер II";
    if (n >= TITLE_STEPS[1]) return "Мастер I";
    if (n >= TITLE_STEPS[0]) return "Ученик";
    return "Новичок";
}

function playerTitleProgress() {
    const n = campaignCompletedCount();
    const titles = ["Ученик", "Мастер I", "Мастер II", "Хранитель галереи", "Король мозаик"];
    const max = TITLE_STEPS[TITLE_STEPS.length - 1];
    if (n >= max) return { title: playerTitle(), next: null, cur: n, goal: max };
    for (let i = 0; i < TITLE_STEPS.length; i++) {
        if (n < TITLE_STEPS[i]) {
            return {
                title: playerTitle(),
                next: titles[i],
                cur: n,
                goal: TITLE_STEPS[i]
            };
        }
    }
    return { title: playerTitle(), next: null, cur: n, goal: max };
}

function chestReady() {
    return Date.now() - (Number(save.chestAt) || 0) >= CHEST_INTERVAL_MS;
}

function chestWaitText() {
    if (chestReady()) return "Открыть за ролик";
    const left = CHEST_INTERVAL_MS - (Date.now() - Number(save.chestAt));
    const h = Math.floor(left / 3600000);
    const m = Math.max(1, Math.ceil((left % 3600000) / 60000));
    if (h > 0) return `Через ${h} ч ${m} мин`;
    return `Через ${m} мин`;
}

function addBoosterStock(key, amount = 1) {
    const spec = SHOP_BOOSTER[key];
    if (!spec) return;
    const cap = key === "extraTokens" ? spec.max : BOOSTER_STOCK_MAX;
    const base = key === "extraTokens" ? Number(save.extraTokens) || 0 : readCount(save[key], spec.max);
    save[key] = Math.min(cap, base + amount);
}

function playableLevels() {
    return LEVELS.filter((level) => wingOf(level) < 4);
}

function lastPlayableIndex() {
    let last = 0;
    LEVELS.forEach((level, i) => {
        if (wingOf(level) < 4) last = i;
    });
    return last;
}

function nextAfterWin() {
    if (state.dailyMode) return null;
    const wing = wingOf(currentLevel());
    if (wing === 4) {
        for (let i = state.levelIndex + 1; i < LEVELS.length; i++) {
            if (wingOf(LEVELS[i]) === 4) return i;
        }
        return null;
    }
    if (wing > 3) return null;
    if (state.levelIndex >= lastPlayableIndex()) return null;
    return state.levelIndex + 1;
}

function moscowDateKey() {
    return todayIso();
}

function dailyPack(iso = todayIso()) {
    return calendarLevelsForIso(iso);
}

function dailyLevelIndex(iso = todayIso()) {
    const pack = dailyPack(iso);
    return octIndexForIso(iso, pack.length);
}

function currentLevel() {
    const pack = state.dailyMode ? dailyPack(state.calIso || todayIso()) : LEVELS;
    const i = Math.max(0, Math.min(state.levelIndex, pack.length - 1));
    return pack[i];
}

function calRecord(iso) {
    const rec = save.calDays?.[iso] || null;
    if (!rec) return null;
    if (!calendarDayRecordValid(iso, rec)) return null;
    return rec;
}

function calPrevForIso(iso) {
    const rec = calRecord(iso);
    if (Number(rec?.moves) > 0) return rec;
    if (iso === todayIso() && save.dailyDate === iso && Number(save.dailyBest) > 0) {
        return {
            moves: Number(save.dailyBest),
            clean: save.dailyClean,
            stars: save.dailyStars,
            level: save.dailyLevel
        };
    }
    return null;
}

function calAdOpen(iso) {
    return Boolean(save.calAds?.[iso]);
}

function calStatus(iso) {
    const today = todayIso();
    if (calRecord(iso)?.moves) return "done";
    if (iso > today) return isDev() ? "open" : "future";
    if (iso === today) return "today";
    if (calAdOpen(iso) || isDev()) return "open";
    return "missed";
}

function dailyDoneToday() {
    const today = todayIso();
    return Boolean(calRecord(today)?.moves) || (save.dailyDate === today && Number(save.dailyBest) > 0);
}

function syncAdHelps() {
    const today = todayIso();
    if (save.adHelpDate !== today) {
        save.adHelpDate = today;
        save.adHelps = 0;
        persist();
    }
    return readCount(save.adHelps, 0);
}

function adHelpsLeft() {
    return Math.max(0, AD_HELP_MAX - syncAdHelps());
}

function adHelpBlocked() {
    return adHelpsLeft() <= 0;
}

function syncShopBuys() {
    const today = todayIso();
    if (save.shopBuyDate !== today) {
        save.shopBuyDate = today;
        save.shopBuys = {};
        persist();
    }
    if (!save.shopBuys || typeof save.shopBuys !== "object") save.shopBuys = {};
}

function shopBuysToday(key) {
    syncShopBuys();
    return readCount(save.shopBuys[key], 0);
}

function shopBuyLeft(key) {
    return Math.max(0, SHOP_BUY_DAILY_MAX - shopBuysToday(key));
}

function shopBuyBlocked(key) {
    return shopBuyLeft(key) <= 0;
}

function trackBoosterUse(item) {
    track("booster_use", {
        platform: platform.id,
        item,
        name: platform.playerName?.() || ""
    });
}

function recordShopBuy(key, spent = 0) {
    syncShopBuys();
    save.shopBuys[key] = shopBuysToday(key) + 1;
    persist();
    track("shop_buy", {
        platform: platform.id,
        item: key,
        spent: Math.max(0, Number(spent) || 0),
        name: platform.playerName?.() || ""
    });
}

function syncChestArtImages() {
    const src = shopChestArtSrc();
    const fallback = `img/shop-chest.jpg?v=${SHOP_CHEST_ART_V}`;
    document.querySelectorAll(".shop-chest-img, .leaders-chest-ico").forEach((img) => {
        img.src = src;
        img.onerror = () => {
            img.onerror = null;
            img.src = fallback;
        };
    });
}

function shopBuysLabel(n) {
    const x = Math.max(0, Number(n) || 0);
    return `${x} ${purchasesWord(x)}`;
}

function shopOpensLabel(n) {
    const x = Math.max(0, Number(n) || 0);
    return `${x} ${opensWord(x)}`;
}

function purchasesWord(n) {
    const x = Math.abs(Number(n) || 0) % 100;
    const d = x % 10;
    if (x > 10 && x < 20) return "покупок";
    if (d === 1) return "покупка";
    if (d >= 2 && d <= 4) return "покупки";
    return "покупок";
}

function opensWord(n) {
    const x = Math.abs(Number(n) || 0) % 100;
    const d = x % 10;
    if (x > 10 && x < 20) return "открытий";
    if (d === 1) return "открытие";
    if (d >= 2 && d <= 4) return "открытия";
    return "открытий";
}

function paintUses(el, count, { hidden = false, wantAd = false } = {}) {
    if (!el) return;
    if (hidden) {
        el.hidden = true;
        return;
    }
    el.hidden = false;
    if (count > 0) {
        el.classList.remove("uses-ico");
        el.textContent = String(count);
        return;
    }
    el.classList.add("uses-ico");
    el.innerHTML = wantAd && !adHelpBlocked()
        ? '<svg class="ico"><use href="#i-ad"/></svg>'
        : '<svg class="ico"><use href="#i-ad-off"/></svg>';
}

function ownedFrames() {
    const owned = Array.isArray(save.framesOwned) ? save.framesOwned.slice() : ["oak"];
    if (!owned.includes("oak")) owned.unshift("oak");
    save.framesOwned = owned;
    if (!owned.includes(save.frame)) save.frame = "oak";
    return owned;
}

function currentFrame() {
    ownedFrames();
    return save.frame || "oak";
}

function applyFrameSkin(el) {
    if (!el) return;
    [...el.classList].filter((cls) => cls.startsWith("skin-")).forEach((cls) => el.classList.remove(cls));
    el.classList.add(`skin-${currentFrame()}`);
}

function setDev(on, { silent = false } = {}) {
    save.dev = on;
    persist();
    renderMenu();
    if (screen === "gallery") renderGallery();
    if (screen === "bonus") renderCalendar();
    if (!silent) {
        toast(on ? "Режим мастера: все картины открыты" : "Режим мастера выключен");
    }
}

function isReturner() {
    return Boolean(save.seenHowto)
        || Number(save.unlocked) > 0
        || (Array.isArray(save.completed) && save.completed.length > 0)
        || Number(save.coins) > 0;
}

function showNewsPage(index) {
    const page = Math.max(0, Math.min(NEWS_PAGE_COUNT - 1, index));
    document.querySelectorAll(".news-page").forEach((el) => {
        el.hidden = Number(el.dataset.newsPage) !== page;
    });
    document.querySelectorAll(".news-dot").forEach((dot, i) => {
        const on = i === page;
        dot.classList.toggle("active", on);
        dot.setAttribute("aria-selected", on ? "true" : "false");
    });
    return page;
}

function maybeShowNews() {
    const news = $("news");
    if (!news) return;
    const qs = new URLSearchParams(location.search);
    if (qs.has("shot")) return;
    const forceNews = qs.has("news");
    if (!forceNews && (save.seenNews === NEWS_ID || !isReturner())) {
        news.classList.remove("show");
        return;
    }
    showNewsPage(0);
    news.classList.add("show");
}

function closeNews() {
    save.seenNews = NEWS_ID;
    persist();
    $("news")?.classList.remove("show");
    showNewsPage(0);
}

function nextPlayIndex() {
    const last = lastPlayableIndex();
    const playable = playableLevels();
    if (playable.every((level) => save.completed.includes(level.id))) return 0;
    for (let i = 0; i <= save.unlocked && i <= last; i++) {
        if (wingOf(LEVELS[i]) >= 4) continue;
        if (!save.completed.includes(LEVELS[i].id)) return i;
    }
    return Math.min(save.unlocked, last);
}

function showScreen(name) {
    screen = name;
    if (name !== "play") ui.overlay.classList.remove("show");
    Object.entries(ui.screens).forEach(([key, el]) => {
        el.classList.toggle("active", key === name);
    });
    if (name === "menu") {
        renderMenu();
        maybeShowNews();
    } else {
        $("news")?.classList.remove("show");
    }
    if (name === "gallery") renderGallery();
    if (name === "bonus") {
        const cur = calendarMonthParts();
        state.calViewY = cur.y;
        state.calViewM = cur.m;
        renderCalendar();
    }
    if (name === "advent") renderAdvent();
    if (name === "shop") {
        state.shopStats = null;
        void renderShop();
    }
    if (name === "leaders") renderLeaders();
    if (name === "play" && !state.won) platform.gameplayStart();
    else platform.gameplayStop();
}

function renderMenu() {
    const playable = playableLevels();
    const donePlay = save.completed.filter((id) => playable.some((level) => level.id === id)).length;
    ui.menuProgress.textContent = isDev()
        ? `Мастер · ${save.completed.length} / ${LEVELS.length}`
        : `Картины ${donePlay} / ${playable.length}`;
    const rankEl = $("menu-rank");
    if (rankEl) {
        const prog = playerTitleProgress();
        rankEl.textContent = prog.next
            ? `Звание: ${prog.title} · до «${prog.next}» ${prog.cur}/${prog.goal}`
            : `Звание: ${prog.title}`;
    }
    ui.menuCoins.textContent = String(save.coins);
    const verEl = $("app-version");
    if (verEl) verEl.textContent = APP_VERSION_SHORT;
    const today = todayIso();
    const daily = dailyPack()[dailyLevelIndex()];
    const { m, day } = moscowParts();
    const dailyEl = $("daily-meta");
    const dailyBtn = $("daily-btn");
    if (dailyBtn) dailyBtn.textContent = dailyDoneToday() ? "Результат дня" : "Картина дня";
    if (dailyEl) {
        dailyEl.textContent = dailyDoneToday()
            ? `${day} ${MONTHS_RU[m - 1].toLowerCase()} · ${daily.title} · ${formatMoves(calRecord(today)?.moves || save.dailyBest)}`
            : `Сегодня ${day} · ${daily.title}`;
    }
    const nxt = nextPlayIndex();
    const allDone = playable.every((level) => save.completed.includes(level.id));
    ui.playBtn.textContent = allDone
        ? "Играть снова"
        : (donePlay === 0 ? "Играть" : `Продолжить · ${LEVELS[nxt].title}`);
    $("dev-panel").hidden = !isDev();
    $("dev-mark").classList.toggle("dev-on", isDev());
    const stats = $("dev-stats");
    if (stats) stats.href = "https://mosaelia.ru/stats/?k=ms2026";
    const chip = $("platform-chip");
    const forced = new URLSearchParams(location.search).has("platform");
    chip.hidden = !(isDev() || forced);
    chip.textContent = `Площадка: ${platform.id}`;
    syncHalloweenUi();
    syncNewYearBanner();
    paintAuth();
    syncAdventEntry();
}

function syncAdventEntry() {
    const today = todayIso();
    const list = visibleAdvents(today);
    const show = list.length > 0;
    const ready = list.some((advent) => {
        const claims = adventClaims(advent.id);
        for (let index = 0; index < ADVENT_LENGTH; index++) {
            if (adventDayState(advent, index, Boolean(claims[index]), today) === "ready") return true;
        }
        return false;
    });
    for (const id of ["advent-gallery", "advent-cal"]) {
        const btn = $(id);
        if (!btn) continue;
        btn.hidden = !show;
        btn.classList.toggle("ready", ready);
        btn.setAttribute("aria-label", ready ? "Адвент, есть подарок" : "Адвент");
    }
    for (const id of ["gallery-hud-pad", "cal-hud-pad"]) {
        const pad = $(id);
        if (pad) pad.hidden = show;
    }
}

function paintAuth() {
    const box = $("menu-auth");
    if (!box) return;
    const allowed = platform.id === "stub" && authAllowed();
    const inVk = platform.id === "vk";
    const { session, providers } = accountState();
    const showVk = allowed && !session && providers.vk;
    const showYa = allowed && !session && providers.yandex;
    const showGroup = !save.vkGroup && ((inVk && providers.groupApp) || (allowed && session?.vk && providers.group));
    box.hidden = !(showVk || showYa || showGroup || (allowed && session));
    const user = $("auth-user");
    const out = $("auth-out");
    const vk = $("auth-vk");
    const ya = $("auth-ya");
    const group = $("auth-group");
    if (vk) vk.hidden = !showVk;
    if (ya) ya.hidden = !showYa;
    if (group) {
        group.hidden = !showGroup;
        group.textContent = save.vkGroupVisit ? "Проверить подписку" : "100 монет за группу VK";
    }
    if (user) {
        user.hidden = !session || !allowed;
        user.textContent = session ? `Вы вошли: ${session.name || "игрок"}` : "";
    }
    if (out) out.hidden = !session || !allowed;
}

function miniMosaic(level, filled) {
    const mosaic = document.createElement("div");
    mosaic.className = "gallery-mosaic";
    mosaic.style.setProperty("--cols", String(level.cols));
    mosaic.style.setProperty("--rows", String(level.rows));
    mosaic.style.gridTemplateColumns = `repeat(${level.cols}, 1fr)`;
    mosaic.style.gridTemplateRows = `repeat(${level.rows}, 1fr)`;
    level.pieces.forEach((p) => {
        const pal = COLORS[p.color];
        const cell = document.createElement("div");
        cell.className = `gallery-cell${filled ? " filled" : ""}`;
        cell.style.gridColumn = `${p.x + 1} / span ${p.w}`;
        cell.style.gridRow = `${p.y + 1} / span ${p.h}`;
        cell.style.setProperty("--c", pal.c);
        cell.style.setProperty("--d", pal.d);
        mosaic.appendChild(cell);
    });
    return mosaic;
}

function renderGallery() {
    syncHalloweenUi();
    ui.galleryGrid.replaceChildren();
    const sheet = $("gallery-sheet");
    if (![1, 2, 3, 4, 5].includes(galleryPage)) galleryPage = 1;
    ui.galleryPage1?.classList.toggle("on", galleryPage === 1);
    ui.galleryPage2?.classList.toggle("on", galleryPage === 2);
    ui.galleryPage3?.classList.toggle("on", galleryPage === 3);
    ui.galleryPageHw?.classList.toggle("on", galleryPage === 4);
    ui.galleryPageSoon?.classList.toggle("on", galleryPage === 5);
    if (galleryPage === 5) {
        if (sheet) sheet.textContent = "Скоро";
        const empty = document.createElement("div");
        empty.className = "gallery-soon";
        empty.innerHTML = '<svg class="ico"><use href="#i-lock"/></svg><p>Скоро</p>';
        ui.galleryGrid.appendChild(empty);
        return;
    }
    const wing = galleryPage;
    if (sheet) {
        if (wing === 1) sheet.textContent = "Мастерская 1";
        else if (wing === 2) {
            sheet.textContent = workshop2Open() ? "Мастерская 2" : "Мастерская 2 · после первой";
        } else if (wing === 3) {
            sheet.textContent = workshop3Open() ? "Мастерская 3" : "Мастерская 3 · после второй";
        } else if (wing === 4) sheet.textContent = "Хэллоуин";
    }
    LEVELS.forEach((level, index) => {
        if (wingOf(level) !== wing) return;
        const done = save.completed.includes(level.id);
        const coming = false;
        const open = isUnlocked(index);
        const card = document.createElement("div");
        card.className = `gallery-card${open ? "" : " locked"}${done ? " done" : ""}`;
        const play = document.createElement("button");
        play.type = "button";
        play.className = "gallery-play";
        play.disabled = !open;
        const frame = document.createElement("div");
        frame.className = "gallery-frame";
        applyFrameSkin(frame);
        frame.appendChild(miniMosaic(level, done || isDev()));
        if (save.cleanRuns?.[level.id]) {
            const badge = document.createElement("span");
            badge.className = "gallery-clean";
            badge.title = "Чистый проход";
            badge.innerHTML = '<svg class="ico"><use href="#i-leaf"/></svg>';
            frame.appendChild(badge);
        }
        if (!open) {
            const lock = document.createElement("span");
            lock.className = "gallery-lock";
            lock.setAttribute("aria-hidden", "true");
            lock.innerHTML = '<svg class="ico"><use href="#i-lock"/></svg>';
            frame.appendChild(lock);
        }
        const n = LEVELS.filter((item) => wingOf(item) < wing).length;
        const title = document.createElement("div");
        title.className = "gallery-title";
        title.textContent = coming ? "Скоро" : (open ? `${index - n + 1}. ${level.title}` : "Закрыто");
        play.append(frame, title);
        const best = save.bestMoves?.[level.id];
        if (open) {
            play.addEventListener("click", () => enterPlay(index));
        }
        card.append(play);
        if (open) {
            const foot = document.createElement("div");
            foot.className = "gallery-foot";
            if (best) {
                const meta = document.createElement("span");
                meta.className = "gallery-meta";
                meta.textContent = formatMoves(best);
                foot.append(meta);
            }
            const rankBtn = document.createElement("button");
            rankBtn.type = "button";
            rankBtn.className = "gallery-rank-btn";
            rankBtn.setAttribute("aria-label", `Рейтинг: ${level.title}`);
            rankBtn.innerHTML = '<svg class="ico"><use href="#i-bars"/></svg>';
            rankBtn.addEventListener("click", () => showPictureRanks(index));
            foot.append(rankBtn);
            card.append(foot);
        }
        ui.galleryGrid.appendChild(card);
    });
}

async function renderShop() {
    const grid = $("shop-grid");
    const boosters = $("shop-boosters");
    const chestBtn = $("shop-chest");
    const coinsEl = $("shop-coins");
    if (coinsEl) coinsEl.textContent = `${save.coins} монет`;
    if (state.shopStats === null) {
        state.shopStats = await fetchShopStats();
    }
    const pop = state.shopStats || {};
    const chestPop = pop.chest?.buys || 0;
    const chestSocial = $("shop-chest-social");
    if (chestSocial) {
        chestSocial.textContent = shopOpensLabel(chestPop);
        chestSocial.hidden = false;
    }
    syncChestArtImages();
    if (chestBtn) {
        chestBtn.disabled = !chestReady();
        chestBtn.classList.toggle("ready", chestReady());
        const label = chestBtn.querySelector(".shop-chest-action");
        if (label) label.textContent = chestReady() ? "Открыть за ролик" : chestWaitText();
    }
    if (boosters) {
        boosters.replaceChildren();
        const icons = { shuffles: "#i-shuffle", undos: "#i-undo", wands: "#i-wand", extraTokens: "#i-plus" };
        Object.entries(SHOP_BOOSTER).forEach(([key, spec]) => {
            const stock = key === "extraTokens"
                ? readCount(save.extraTokens, 0)
                : readCount(save[key], spec.max);
            const cap = key === "extraTokens" ? spec.max : BOOSTER_STOCK_MAX;
            const left = shopBuyLeft(key);
            const buyCount = pop[key]?.buys || 0;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `booster ${SHOP_BOOSTER_CLASS[key]} shop-booster-buy`;
            const buyerLine = shopBuysLabel(buyCount);
            const boughtToday = SHOP_BUY_DAILY_MAX - left;
            btn.innerHTML = `<span class="booster-face"><svg class="ico"><use href="${icons[key]}"/></svg><span class="shop-price-tag"><span class="coin-dot"></span>${spec.price}</span></span>
                ${spec.label}
                <span class="shop-booster-note">запас ${stock} · ${boughtToday}/${SHOP_BUY_DAILY_MAX} сегодня</span>
                <span class="shop-booster-note shop-booster-social">${buyerLine}</span>`;
            btn.addEventListener("click", () => {
                if (shopBuyBlocked(key)) {
                    toast("Лимит на сегодня — завтра снова");
                    return;
                }
                if (save.coins < spec.price) {
                    toast("Нужно больше монет");
                    return;
                }
                if (stock >= cap) {
                    toast("Запас полный");
                    return;
                }
                save.coins -= spec.price;
                addBoosterStock(key, 1);
                recordShopBuy(key, spec.price);
                if (state.shopStats?.[key]) {
                    state.shopStats[key].buys = (state.shopStats[key].buys || 0) + 1;
                }
                persist();
                renderMenu();
                void renderShop();
                if (screen === "play") applyBoostersFromSave();
                toast(`+1 ${spec.label.toLowerCase()}`);
            });
            boosters.appendChild(btn);
        });
    }
    if (!grid) return;
    const owned = ownedFrames();
    grid.replaceChildren();
    FRAMES.forEach((item) => {
        const have = owned.includes(item.id);
        const on = currentFrame() === item.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `shop-card${on ? " on" : ""}`;
        const swatch = document.createElement("div");
        swatch.className = `shop-swatch gallery-frame skin-${item.id}`;
        const name = document.createElement("div");
        name.className = "shop-name";
        name.textContent = item.name;
        const price = document.createElement("div");
        price.className = "shop-price";
        price.textContent = on ? "Надето" : (have ? "Надеть" : `${item.price} монет`);
        btn.append(swatch, name, price);
        btn.addEventListener("click", () => {
            if (have) {
                save.frame = item.id;
                persist();
                renderShop();
                toast(`Рамка «${item.name}»`);
                return;
            }
            if (save.coins < item.price) {
                toast("Нужно больше монет");
                return;
            }
            save.coins -= item.price;
            save.framesOwned = [...owned, item.id];
            save.frame = item.id;
            track("shop_buy", {
                platform: platform.id,
                item: `frame-${item.id}`,
                spent: item.price,
                name: platform.playerName?.() || ""
            });
            persist();
            renderMenu();
            renderShop();
            toast(`Куплена рамка «${item.name}»`);
        });
        grid.appendChild(btn);
    });
}

function enterPlay(index, { fromHowto = false, daily = false, calIso = "", back } = {}) {
    if (daily) pendingDaily = true;
    if (calIso) pendingCalIso = calIso;
    if (back) overlayBack = back;
    if (!fromHowto && !save.seenHowto) {
        showScreen("howto");
        return;
    }
    if (fromHowto) {
        save.seenHowto = true;
        persist();
    }
    const useDaily = pendingDaily;
    const iso = pendingCalIso || (useDaily ? todayIso() : "");
    pendingDaily = false;
    pendingCalIso = "";
    const idx = iso ? octIndexForIso(iso, dailyPack(iso).length) : index;
    if (!iso && !isUnlocked(idx)) {
        toast("Этот лист ещё закрыт");
        return;
    }
    showScreen("play");
    startLevel(idx, { daily: useDaily, calIso: iso, back: back || overlayBack });
}

function shuffle(list, rand = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function makeTile(color) {
    return { id: tileSeq++, color };
}

function cloneRun() {
    return JSON.parse(JSON.stringify({
        mosaic: state.mosaic,
        stacks: state.stacks,
        deck: state.deck,
        hand: state.hand,
        shuffles: state.shuffles,
        extraUsed: state.extraUsed,
        extraAdUsed: state.extraAdUsed,
        moves: state.moves,
        usedShuffle: state.usedShuffle,
        usedWand: state.usedWand,
        dailyMode: state.dailyMode,
        calIso: state.calIso
    }));
}

function restoreRun(snap) {
    Object.assign(state, snap);
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function beep(freq, dur = 0.08, type = "sine", gain = 0.04) {
    if (save.mute) return;
    try {
        audioCtx = audioCtx || new AudioContext();
        const t0 = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(gain, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(t0);
        osc.stop(t0 + dur);
    } catch {
        /* ignore */
    }
}

function toast(text, ms = 1600) {
    ui.toast.textContent = text;
    ui.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove("show"), ms);
}

function topMatch(pile) {
    if (!pile || pile.length < 3) return false;
    const a = pile[pile.length - 1];
    const b = pile[pile.length - 2];
    const c = pile[pile.length - 3];
    return a.color === b.color && b.color === c.color;
}

function startLevel(index, { daily = false, calIso = "", back } = {}) {
    const pack = daily ? dailyPack(calIso || todayIso()) : LEVELS;
    const safe = Math.max(0, Math.min(index, pack.length - 1));
    const level = pack[safe];
    state.levelIndex = safe;
    state.dailyMode = Boolean(daily);
    state.calIso = daily ? (calIso || todayIso()) : "";
    if (state.calIso) overlayBack = back || "bonus";
    else if (!daily && wingOf(level) === 4) {
        overlayBack = back || "gallery";
        galleryPage = 4;
    } else overlayBack = back || "menu";
    state.mosaic = level.pieces.map((p) => ({
        color: p.color,
        w: p.w,
        h: p.h,
        x: p.x,
        y: p.y,
        poly: p.poly,
        filled: false
    }));
    state.hand = null;
    save.extraUsed = false;
    state.extraUsed = false;
    state.extraAdUsed = false;
    applyBoostersFromSave();
    state.history = [];
    state.won = false;
    state.claimed = false;
    state.moves = 0;
    state.usedShuffle = false;
    state.usedWand = false;
    state.payout = REWARD;
    ui.overlay.classList.remove("show");
    ui.frame.classList.remove("complete");
    applyFrameSkin(ui.frame);

    const pile = shuffle(tilesFor(level).map(makeTile));
    state.stacks = Array.from({ length: STACK_COUNT }, () => []);
    for (let s = 0; s < STACK_COUNT; s++) {
        const count = s + 1;
        for (let n = 0; n < count; n++) {
            const tile = pile.shift();
            if (tile) state.stacks[s].push(tile);
        }
    }
    state.deck = pile;
    render();
    requestAnimationFrame(() => {
        fitPlayMosaic();
        renderStacks();
    });
    if (screen === "play") platform.gameplayStart();
}

function pushHistory() {
    state.history.push(cloneRun());
    if (state.history.length > 20) state.history.shift();
}

function tileNode(tile, extraClass = "") {
    const pal = COLORS[tile.color];
    const el = document.createElement("div");
    el.className = `tile ${extraClass}`.trim();
    el.style.setProperty("--c", pal.c);
    el.style.setProperty("--d", pal.d);
    el.dataset.id = String(tile.id);
    el.dataset.color = tile.color;
    return el;
}

function renderMosaic() {
    const level = currentLevel();
    ui.mosaic.style.setProperty("--cols", String(level.cols));
    ui.mosaic.style.setProperty("--rows", String(level.rows));
    ui.mosaic.style.gridTemplateColumns = `repeat(${level.cols}, 1fr)`;
    ui.mosaic.style.gridTemplateRows = `repeat(${level.rows}, 1fr)`;
    ui.mosaic.style.backgroundImage = "none";
    ui.mosaic.replaceChildren();
    state.mosaic.forEach((cell, i) => {
        const pal = COLORS[cell.color];
        const el = document.createElement("div");
        el.className = `cell${cell.filled ? " filled" : ""}`;
        el.style.gridColumn = `${cell.x + 1} / span ${cell.w}`;
        el.style.gridRow = `${cell.y + 1} / span ${cell.h}`;
        el.style.setProperty("--c", pal.c);
        el.style.setProperty("--d", pal.d);
        el.dataset.i = String(i);
        ui.mosaic.appendChild(el);
    });
}

function renderStacks() {
    const { shown, peek } = measureStackFit();
    ui.stacks.replaceChildren();
    const holding = Boolean(state.hand);
    state.stacks.forEach((pile, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `stack${holding ? " can-drop" : ""}`;
        btn.dataset.i = String(i);
        btn.setAttribute(
            "aria-label",
            holding
                ? (pile.length ? "Выложить в канавку" : "Выложить в пустую канавку")
                : (pile.length ? "Взять верхнюю плитку" : "Пустая канавка")
        );
        if (!pile.length) {
            const empty = document.createElement("div");
            empty.className = "stack-empty";
            btn.appendChild(empty);
        } else {
            const hidden = pile.length - shown;
            if (hidden > 0) {
                const more = document.createElement("span");
                more.className = "stack-count";
                more.setAttribute("aria-hidden", "true");
                more.textContent = `+${hidden}`;
                btn.appendChild(more);
            }
            pile.slice(-shown).forEach((tile, vis) => {
                const el = tileNode(tile);
                el.style.setProperty("--stack-y", `${STACK_PAD_TOP + vis * peek}px`);
                el.style.zIndex = String(vis + 1);
                btn.appendChild(el);
            });
        }
        ui.stacks.appendChild(btn);
    });
}

function renderHand() {
    ui.hand.replaceChildren();
    ui.hand.classList.toggle("has-tile", Boolean(state.hand));
    if (state.hand) ui.hand.appendChild(tileNode(state.hand));
}

function render() {
    const level = currentLevel();
    ui.levelName.textContent = state.calIso
        ? `${Number(state.calIso.slice(-2))} ${MONTHS_RU[Number(state.calIso.slice(5, 7)) - 1].toLowerCase()} · ${level.title}`
        : (state.dailyMode
            ? `Картина дня · ${level.title}`
            : `Картина ${state.levelIndex + 1} · ${level.title}`);
    applyFrameSkin(ui.frame);
    ui.coins.textContent = String(save.coins);
    if (ui.moves) ui.moves.textContent = String(state.moves);
    ui.hint.textContent = state.hand
        ? "Теперь выложи её в канавку — в том числе в пустую"
        : HINT;
    ui.deck.classList.toggle("empty", state.deck.length === 0);
    ui.deckCount.textContent = String(state.deck.length);
    ui.deck.disabled = busy || state.won || state.deck.length === 0 || Boolean(state.hand);
    const adWait = adHelpBlocked();
    const shuffleAd = state.shuffles <= 0;
    const undoAd = state.undos <= 0;
    const wandAd = state.wands <= 0;
    const extraToken = Number(save.extraTokens) > 0;
    const extraAd = state.extraUsed && !state.extraAdUsed && !extraToken;
    paintUses(ui.shuffleUses, state.shuffles, { wantAd: shuffleAd });
    paintUses(ui.undoUses, state.undos, { wantAd: undoAd });
    paintUses(ui.wandUses, state.wands, { wantAd: wandAd });
    paintUses(
        ui.extraUses,
        extraAd ? 0 : (state.extraUsed && extraToken ? Number(save.extraTokens) : 1),
        { hidden: state.extraUsed && state.extraAdUsed, wantAd: extraAd }
    );
    ui.shuffle.classList.toggle("booster-ad", shuffleAd && !adWait);
    ui.undo.classList.toggle("booster-ad", undoAd && !adWait);
    ui.wand.classList.toggle("booster-ad", wandAd && !adWait);
    ui.extra.classList.toggle("booster-ad", extraAd && !adWait);
    ui.shuffle.classList.toggle("booster-wait", shuffleAd && adWait);
    ui.undo.classList.toggle("booster-wait", undoAd && adWait);
    ui.wand.classList.toggle("booster-wait", wandAd && adWait);
    ui.extra.classList.toggle("booster-wait", extraAd && adWait);
    ui.shuffle.disabled = busy || state.won || paused;
    ui.undo.disabled = busy || state.won || paused || (state.undos <= 0 && !state.history.length && !undoAd);
    ui.wand.disabled = busy || state.won || paused;
    ui.extra.disabled = busy || state.won || paused || (state.extraUsed && state.extraAdUsed && !extraToken);
    ui.mute.classList.toggle("is-muted", save.mute);
    ui.mute.setAttribute("aria-label", save.mute ? "Включить звук" : "Выключить звук");
    renderMosaic();
    fitPlayMosaic();
    renderStacks();
    renderHand();
}

function shake(el) {
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
    beep(140, 0.1, "square", 0.03);
}

function flyClone(fromEl, toRect, color) {
    const from = fromEl.getBoundingClientRect();
    const pal = COLORS[color];
    const clone = document.createElement("div");
    clone.className = "tile fx-tile";
    clone.style.setProperty("--c", pal.c);
    clone.style.setProperty("--d", pal.d);
    clone.style.width = `${from.width}px`;
    clone.style.height = `${from.height}px`;
    clone.style.left = `${from.left}px`;
    clone.style.top = `${from.top}px`;
    ui.fx.appendChild(clone);
    const dx = toRect.left + toRect.width / 2 - (from.left + from.width / 2);
    const dy = toRect.top + toRect.height / 2 - (from.top + from.height / 2);
    const scale = Math.max(0.35, toRect.width / from.width);
    requestAnimationFrame(() => {
        clone.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        clone.style.opacity = "0.35";
    });
    return wait(420).then(() => clone.remove());
}

async function resolveMerges() {
    for (let s = 0; s < state.stacks.length; s++) {
        while (topMatch(state.stacks[s])) {
            const pile = state.stacks[s];
            const color = pile[pile.length - 1].color;
            const target = state.mosaic.findIndex((c) => c.color === color && !c.filled);
            if (target < 0) break;

            const stackEl = ui.stacks.querySelector(`[data-i="${s}"]`);
            const tileEls = [...(stackEl?.querySelectorAll(".tile") || [])].slice(-3);
            const cellEl = ui.mosaic.querySelector(`[data-i="${target}"]`);
            const dest = cellEl.getBoundingClientRect();
            tileEls.forEach((el) => {
                el.style.visibility = "hidden";
            });
            beep(420, 0.07, "triangle", 0.045);
            await Promise.all(tileEls.map((el) => flyClone(el, dest, color)));

            pile.splice(-3, 3);
            state.mosaic[target].filled = true;
            render();
            ui.mosaic.querySelector(`[data-i="${target}"]`)?.classList.add("pop");
            beep(620, 0.1, "sine", 0.05);
            try {
                navigator.vibrate?.(12);
            } catch {
                /* ignore */
            }
            s = -1;
            break;
        }
    }
}

function noteMove() {
    state.moves += 1;
}

function parFor(level) {
    return tilesFor(level).length;
}

function starsFor(moves, par) {
    if (moves <= par) return 3;
    if (moves <= Math.ceil(par * 1.35)) return 2;
    return 1;
}

function formatMoves(n) {
    const m = Number(n) || 0;
    const mod10 = m % 10;
    const mod100 = m % 100;
    let word = "ходов";
    if (mod100 < 11 || mod100 > 14) {
        if (mod10 === 1) word = "ход";
        else if (mod10 >= 2 && mod10 <= 4) word = "хода";
    }
    return `${m} ${word}`;
}

function masteryScore() {
    return LEVELS.reduce((sum, level, index) => {
        const best = Number(save.bestMoves?.[level.id]);
        if (!best) return sum;
        return sum + Math.max(0, parFor(level) * 4 - best) + (index + 1);
    }, 0);
}

function paintWinStars(count) {
    if (!ui.winStars) return;
    [...ui.winStars.querySelectorAll("span")].forEach((el, i) => {
        el.classList.toggle("on", i < count);
    });
}

function rankPlace(rows, id, moves) {
    const board = (Array.isArray(rows) ? rows : []).map((row) => ({
        id: String(row.id || ""),
        moves: Number(row.moves) || 9999
    }));
    const mine = String(id || "");
    const at = board.findIndex((row) => row.id === mine);
    if (at >= 0) board[at].moves = Number(moves) || 9999;
    else board.push({ id: mine, moves: Number(moves) || 9999 });
    board.sort((a, b) => a.moves - b.moves);
    const i = board.findIndex((row) => row.id === mine);
    return i >= 0 ? i + 1 : 0;
}

function playersWord(n) {
    const x = Math.abs(Number(n) || 0) % 100;
    const y = x % 10;
    if (x > 10 && x < 20) return "игроков";
    if (y > 1 && y < 5) return "игрока";
    if (y === 1) return "игрок";
    return "игроков";
}

function pictureRankFoot(pack, mine) {
    const total = Number(pack?.total) || 0;
    const me = pack?.me;
    if (me?.place && total > 0) {
        return `${me.place}-е место из ${total} ${playersWord(total)}`;
    }
    const moves = Number(mine?.moves) || 0;
    if (moves > 0 && total > 0) {
        const place = rankPlace(pack?.rows || [], guestId(), moves);
        if (place > 0) return `${place}-е место из ${total} ${playersWord(total)}`;
    }
    if (total > 0) return `Картину прошли: ${total} ${playersWord(total)}`;
    return "";
}

function setRankFoot(text) {
    if (!ui.rankFoot) return;
    if (text) {
        ui.rankFoot.textContent = text;
        ui.rankFoot.hidden = false;
    } else {
        ui.rankFoot.textContent = "";
        ui.rankFoot.hidden = true;
    }
}

const LEADER_BOARD_COPY = {
    clears: { title: "Новые картины", unit: "картин", hint: "Первое прохождение картины: кампания и календарь, включая прошлые дни. Повторы не считаются." },
    activity: { title: "Сборы", unit: "сборов", hint: "Завершённые мозаики без повторов: кампания и картина дня." },
    coins: { title: "Монеты с картин", unit: "монет", hint: "Монеты за первые прохождения кампании и календаря. Повторы, сундук и магазин не считаются." }
};

const LEADER_SHOP_META = {
    shuffles: { title: "Перемешать", unit: "покупок", hint: "Покупки «Перемешать» в магазине." },
    undos: { title: "Отмена", unit: "покупок", hint: "Покупки «Отмена» в магазине." },
    wands: { title: "Палочка", unit: "покупок", hint: "Покупки «Палочка» в магазине." },
    extraTokens: { title: "Слот", unit: "покупок", hint: "Покупки дополнительного слота." },
    chest: { title: "Сундук", unit: "открытий", hint: "Открытия сундука за ролик в магазине." },
    spent: { title: "Траты", unit: "монет", hint: "Монеты, потраченные в магазине на бусты и рамки." },
    frames: { title: "Рамки", unit: "покупок", hint: "Сколько декоративных рамок купили за монеты." }
};

const LEADER_USE_META = {
    shuffles: { title: "Перемешать", unit: "использований", hint: "Сколько раз игроки нажали «Перемешать» на поле." },
    undos: { title: "Отмена", unit: "использований", hint: "Использования «Отмена» в партии." },
    wands: { title: "Палочка", unit: "использований", hint: "Использования «Палочка»." },
    extraTokens: { title: "Слот", unit: "использований", hint: "Дополнительные канавки — бесплатная, за ролик или из запаса." }
};

function leaderBoardMeta(board, shopItem, useItem) {
    if (board === "shop") return LEADER_SHOP_META[shopItem] || LEADER_SHOP_META.shuffles;
    if (board === "use") return LEADER_USE_META[useItem] || LEADER_USE_META.shuffles;
    return LEADER_BOARD_COPY[board] || LEADER_BOARD_COPY.clears;
}

const LEADER_PERIOD_COPY = { day: "за день", week: "за неделю", month: "за месяц", all: "за всё время" };

async function renderLeaders() {
    const board = state.leaderBoard;
    const period = state.leaderPeriod;
    const shopMode = board === "shop";
    const useMode = board === "use";
    const apiBoard = shopMode
        ? `buy-${state.leaderShopItem}`
        : useMode
            ? `use-${state.leaderUseItem}`
            : board;
    document.querySelectorAll(".leaders-tab[data-period]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.period === period);
    });
    document.querySelectorAll(".leaders-tab[data-board]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.board === board);
    });
    document.querySelectorAll("[data-shop]").forEach((btn) => {
        btn.classList.toggle("active", shopMode && btn.dataset.shop === state.leaderShopItem);
    });
    document.querySelectorAll("[data-use]").forEach((btn) => {
        btn.classList.toggle("active", useMode && btn.dataset.use === state.leaderUseItem);
    });
    if (ui.leadersShopBlock) ui.leadersShopBlock.hidden = !shopMode;
    if (ui.leadersUseBlock) ui.leadersUseBlock.hidden = !useMode;
    if (shopMode || useMode) syncChestArtImages();
    const meta = leaderBoardMeta(board, state.leaderShopItem, state.leaderUseItem);
    const when = LEADER_PERIOD_COPY[period] || "";
    if (ui.leadersSub) ui.leadersSub.textContent = `${meta.title} ${when}`.trim();
    if (ui.leadersList) {
        ui.leadersList.replaceChildren();
        const loading = document.createElement("li");
        loading.className = "rank-empty";
        loading.textContent = "Загружаем…";
        ui.leadersList.appendChild(loading);
    }
    const page = state.leaderPage;
    const pack = await fetchLeaders(apiBoard, period, page);
    const meId = guestId();
    if (pack.page && pack.page !== page) state.leaderPage = pack.page;
    if (ui.leadersList) {
        ui.leadersList.replaceChildren();
        if (!pack.rows.length) {
            const empty = document.createElement("li");
            empty.className = "rank-empty";
            empty.textContent = shopMode
                ? "Пока пусто — купи в магазине или открой сундук."
                : useMode
                    ? "Пока пусто — используй буст на поле."
                    : "Пока пусто — сыграй картину и обнови таблицу.";
            ui.leadersList.appendChild(empty);
        } else {
            pack.rows.forEach((row) => {
                const li = document.createElement("li");
                if (row.id === meId) li.classList.add("me");
                const who = row.id === meId ? "Ты" : row.name;
                li.innerHTML = `<span class="rank-n">${row.place}</span><span>${who}</span><span>${row.score}</span>`;
                ui.leadersList.appendChild(li);
            });
        }
    }
    if (ui.leadersMe) {
        if (pack.me?.place) {
            ui.leadersMe.hidden = false;
            ui.leadersMe.textContent = `Ты: ${pack.me.place}-е место · ${pack.me.score} ${meta.unit}`;
        } else {
            ui.leadersMe.hidden = true;
            ui.leadersMe.textContent = "";
        }
    }
    const pages = pack.pages || 1;
    const curPage = pack.page || state.leaderPage || 1;
    if (ui.leadersPager) {
        ui.leadersPager.hidden = pages <= 1;
    }
    if (ui.leadersPageLabel) {
        ui.leadersPageLabel.textContent = `${curPage} / ${pages}`;
    }
    if (ui.leadersPrev) ui.leadersPrev.disabled = curPage <= 1;
    if (ui.leadersNext) ui.leadersNext.disabled = curPage >= pages;
    if (ui.leadersFoot) {
        const n = pack.players || 0;
        const pageHint = pages > 1 ? ` Страница ${curPage} из ${pages}, по 20 игроков.` : "";
        ui.leadersFoot.textContent = n
            ? `${meta.hint} В таблице ${n} ${playersWord(n)}.${pageHint}`
            : meta.hint;
    }
}

async function rankClimbPrize(levelId, oldMoves, newMoves) {
    if (!oldMoves || !(newMoves < oldMoves)) return 0;
    const { rows } = await fetchRanks(levelId);
    const me = guestId();
    const oldPlace = rankPlace(rows, me, oldMoves);
    const newPlace = rankPlace(rows, me, newMoves);
    if (newPlace && oldPlace && newPlace < oldPlace) {
        return Math.min(RANK_PLACE_CAP, (oldPlace - newPlace) * RANK_PLACE_COIN);
    }
    return 0;
}

async function finishLevel() {
    const level = currentLevel();
    const id = level.id;
    const first = !save.completed.includes(id);
    if (!state.dailyMode && first) save.completed.push(id);
    if (!state.dailyMode && wingOf(level) < 4) {
        save.unlocked = Math.max(save.unlocked, Math.min(state.levelIndex + 1, lastPlayableIndex()));
    }
    const moves = state.moves;
    const par = parFor(level);
    const stars = starsFor(moves, par);
    const prev = Number(save.bestMoves?.[id]) || 0;
    const record = !prev || moves < prev;
    const clean = !state.usedShuffle && !state.usedWand;
    if (!save.bestMoves) save.bestMoves = {};
    if (!save.bestStars) save.bestStars = {};
    if (!save.cleanRuns) save.cleanRuns = {};
    if (record) save.bestMoves[id] = moves;
    save.bestStars[id] = Math.max(Number(save.bestStars[id]) || 0, stars);
    const newClean = clean && !save.cleanRuns[id];
    if (clean) save.cleanRuns[id] = true;
    const today = todayIso();
    let bonus = 0;
    let payout = REWARD;
    let firstDay = false;
    let rankPrize = 0;
    let replay = false;
    if (state.dailyMode) {
        const iso = state.calIso || today;
        if (!save.calDays) save.calDays = {};
        const prevDay = calPrevForIso(iso);
        firstDay = !Number(prevDay?.moves);
        replay = !firstDay;
        if (firstDay) {
            if (newClean) bonus += CLEAN_BONUS;
            bonus += DAILY_BONUS;
            payout = REWARD + bonus;
        } else {
            rankPrize = await rankClimbPrize(id, Number(prevDay.moves), moves);
            payout = REPLAY_REWARD + rankPrize;
            bonus = rankPrize;
        }
        if (!prevDay?.moves || moves < prevDay.moves) {
            save.calDays[iso] = { moves, stars, clean, level: id };
        } else if (clean && !prevDay.clean) {
            save.calDays[iso] = { ...prevDay, clean: true, stars: Math.max(prevDay.stars || 0, stars) };
        }
        if (iso === today) {
            save.dailyDate = today;
            save.dailyBest = save.calDays[iso].moves;
            save.dailyLevel = id;
            save.dailyStars = save.calDays[iso].stars;
            save.dailyClean = Boolean(save.calDays[iso].clean);
        }
    } else if (!first) {
        replay = true;
        rankPrize = await rankClimbPrize(id, prev, moves);
        payout = REPLAY_REWARD + rankPrize;
        bonus = rankPrize;
    } else {
        if (newClean) bonus += CLEAN_BONUS;
        payout = REWARD + bonus;
    }
    state.payout = payout;
    persist();
    platform.submitScore?.(masteryScore());
    track("complete", {
        platform: platform.id,
        level: id,
        first: state.dailyMode ? (firstDay ? 1 : 0) : (first ? 1 : 0),
        replay: replay ? 1 : 0,
        daily: state.dailyMode ? 1 : 0,
        total: save.completed.length,
        moves,
        record: record ? 1 : 0,
        clean: clean ? 1 : 0,
        name: platform.playerName?.() || "",
        payout: state.payout || 0
    });
    return { moves, par, stars, record, prev, clean, bonus, payout, firstDay, rankPrize, replay };
}

function paintRankList(rows, mine, meFromServer) {
    const list = ui.winRankList;
    if (!list) return;
    list.replaceChildren();
    const me = guestId();
    const myName = platform.playerName?.() || "Ты";
    const myPlace = Number(meFromServer?.place) || 0;
    let board = Array.isArray(rows) ? rows.map((row) => ({ ...row })) : [];
    if (mine && Number(mine.moves) > 0) {
        const found = board.findIndex((row) => row.id === me);
        if (found >= 0) {
            if (mine.moves < Number(board[found].moves) || !board[found].moves) {
                board[found] = {
                    ...board[found],
                    name: board[found].name || myName,
                    moves: mine.moves,
                    clean: mine.clean ? 1 : board[found].clean
                };
            }
            if (myPlace > 0) board[found].place = myPlace;
        } else if (myPlace > 0) {
            board.push({
                id: me,
                name: myName,
                moves: mine.moves,
                clean: mine.clean ? 1 : 0,
                place: myPlace
            });
        }
    }
    const hasPlaces = board.some((row) => Number(row.place) > 0);
    if (hasPlaces) {
        board.sort((a, b) => Number(a.place) - Number(b.place));
    } else {
        board.sort((a, b) => Number(a.moves) - Number(b.moves));
    }
    if (!board.length) {
        const empty = document.createElement("li");
        empty.className = "rank-empty";
        empty.textContent = "Ты первый в рейтинге этой картины.";
        list.appendChild(empty);
        return;
    }
    board.forEach((row, i) => {
        const li = document.createElement("li");
        if (row.id === me) li.classList.add("me");
        const who = row.id === me ? "Ты" : row.name;
        const rankN = Number(row.place) > 0 ? row.place : i + 1;
        li.innerHTML = `<span class="rank-n">${rankN}</span><span>${who}${row.clean ? " · лист" : ""}</span><span>${formatMoves(row.moves)}</span>`;
        list.appendChild(li);
    });
}

async function loadWinRanks(mine) {
    const id = currentLevel()?.id;
    const fallback = mine || (state.moves
        ? { moves: state.moves, clean: !state.usedShuffle && !state.usedWand }
        : { moves: save.dailyBest, clean: save.dailyClean });
    if (ui.winRankList && !ui.winRankList.children.length) {
        const loading = document.createElement("li");
        loading.className = "rank-empty";
        loading.textContent = "Загружаем рейтинг…";
        ui.winRankList.appendChild(loading);
    }
    const pack = id ? await fetchRanks(id) : { rows: [], total: 0, me: null };
    paintRankList(pack.rows, fallback, pack.me);
    setRankFoot(pictureRankFoot(pack, fallback));
}

function fillWinSheet({ title, copy, movesText, clean, stars, rewardText, claimText, retryText, caption, hideRewards = false }) {
    ui.winTitle.textContent = title;
    ui.winCopy.textContent = copy;
    if (ui.winMoves) ui.winMoves.textContent = movesText;
    if (ui.winClean) {
        ui.winClean.hidden = !clean;
        ui.winClean.textContent = clean ? "Чистый проход" : "";
    }
    paintWinStars(stars);
    ui.reward.textContent = rewardText;
    ui.claim.textContent = claimText;
    ui.claim.hidden = hideRewards;
    const rewards = document.querySelector(".win-rewards");
    if (rewards) rewards.hidden = hideRewards;
    ui.retry.textContent = retryText;
    if (ui.rankCaption) ui.rankCaption.textContent = caption;
    if (ui.winShare) ui.winShare.classList.toggle("show", platform.id === "vk");
}

function closeWinSheet() {
    ui.overlay.classList.remove("show");
    browsingRanks = false;
    const back = overlayBack || "menu";
    if (screen === "play") {
        if (back === "calendar" || back === "gallery-oct" || back === "bonus") {
            showScreen("bonus");
        } else if (back === "gallery") showScreen("gallery");
        else showScreen("menu");
    }
}

function showPictureRanks(index) {
    const level = LEVELS[index];
    const moves = Number(save.bestMoves?.[level.id]) || 0;
    overlayBack = screen === "play" ? "menu" : screen;
    browsingRanks = true;
    state.levelIndex = index;
    state.dailyMode = false;
    state.won = true;
    state.claimed = true;
    state.moves = moves;
    fillWinSheet({
        title: level.title,
        copy: "Общий рейтинг всех игроков. Чем меньше ходов — тем выше место.",
        movesText: moves ? `Твой лучший: ${formatMoves(moves)}` : "Ещё нет личного результата",
        clean: Boolean(save.cleanRuns?.[level.id]),
        stars: 3,
        rewardText: "",
        claimText: "Закрыть",
        retryText: "Играть",
        caption: "Рейтинг всех игроков",
        hideRewards: true
    });
    if (ui.winRankList) ui.winRankList.replaceChildren();
    loadWinRanks({
        moves,
        clean: Boolean(save.cleanRuns?.[level.id])
    });
    ui.overlay.classList.add("show");
}

function showCalRecap(iso, back = "bonus") {
    const pack = dailyPack(iso);
    const index = octIndexForIso(iso, pack.length);
    const level = pack[index];
    const rec = calRecord(iso) || {};
    const moves = Number(rec.moves) || 0;
    overlayBack = back;
    browsingRanks = true;
    state.levelIndex = index;
    state.dailyMode = true;
    state.calIso = iso;
    state.won = true;
    state.claimed = true;
    state.moves = moves;
    const day = Number(iso.slice(-2));
    const month = MONTHS_RU[Number(iso.slice(5, 7)) - 1];
    fillWinSheet({
        title: level.title,
        copy: `${day} ${month.toLowerCase()}. Общий рейтинг всех игроков.`,
        movesText: moves ? `Твой результат: ${formatMoves(moves)}` : "Ещё нет результата",
        clean: Boolean(rec.clean),
        stars: 3,
        rewardText: "Награда уже получена",
        claimText: "Закрыть",
        retryText: "Сыграть ещё раз",
        caption: "Рейтинг всех игроков",
        hideRewards: true
    });
    if (ui.winRankList) ui.winRankList.replaceChildren();
    loadWinRanks({ moves, clean: rec.clean });
    ui.overlay.classList.add("show");
}

function showDailyRecap() {
    showCalRecap(todayIso(), "menu");
}

function renderBonusYearPager(y) {
    const nav = $("bonus-year-pager");
    if (!nav) return;
    const years = calendarPagerYears();
    nav.replaceChildren();
    if (!years.length) return;
    if (years.length === 1) {
        const label = document.createElement("span");
        label.className = "cal-year-label";
        label.textContent = String(years[0]);
        nav.appendChild(label);
        return;
    }
    for (const year of years) {
        const btn = document.createElement("button");
        btn.type = "button";
        const on = year === y;
        btn.className = `gallery-page cal-year-btn${on ? " on" : ""}`;
        btn.textContent = String(year);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) btn.setAttribute("aria-current", "true");
        btn.addEventListener("click", () => {
            if (year === state.calViewY) return;
            state.calViewY = year;
            const months = calendarMonthsForPager(year);
            const pick = months.find((p) => !p.teaser) || months[0];
            if (pick) state.calViewM = pick.m;
            renderCalendar();
        });
        nav.appendChild(btn);
    }
}

function renderBonusMonthPager(y, m) {
    const nav = $("bonus-month-pager");
    if (!nav) return;
    const months = calendarMonthsForPager(y);
    nav.replaceChildren();
    for (const part of months) {
        const short = MONTHS_RU[part.m - 1].slice(0, 3);
        const on = !part.teaser && part.y === y && part.m === m;
        if (part.teaser) {
            const chip = document.createElement("span");
            chip.className = "gallery-page wide soon";
            chip.textContent = short;
            chip.setAttribute("aria-disabled", "true");
            chip.setAttribute(
                "aria-label",
                `${MONTHS_RU[part.m - 1]} ${part.y} — с 1 числа`
            );
            chip.title = `${MONTHS_RU[part.m - 1]} ${part.y} — с 1 числа`;
            nav.appendChild(chip);
            continue;
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `gallery-page wide${on ? " on" : ""}`;
        btn.textContent = short;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        if (on) btn.setAttribute("aria-current", "true");
        btn.addEventListener("click", () => {
            state.calViewY = part.y;
            state.calViewM = part.m;
            renderCalendar();
        });
        nav.appendChild(btn);
    }
}

function renderCalendar() {
    const grid = $("cal-grid");
    if (!grid) return;
    const cur = calendarMonthParts();
    const y = state.calViewY || cur.y;
    const m = state.calViewM || cur.m;
    const sheet = $("bonus-sheet");
    if (sheet) sheet.textContent = `${MONTHS_RU[m - 1]} ${y}`;
    renderBonusYearPager(y);
    renderBonusMonthPager(y, m);
    const today = todayIso();
    const startPad = mondayIndex(y, m, 1);
    const count = daysInMonth(y, m);
    grid.replaceChildren();
    for (let i = 0; i < startPad; i++) {
        const pad = document.createElement("div");
        pad.className = "cal-pad";
        grid.appendChild(pad);
    }
    for (let d = 1; d <= count; d++) {
        const iso = isoDay(y, m, d);
        const st = calStatus(iso);
        const pack = dailyPack(iso);
        const level = pack[octIndexForIso(iso, pack.length)];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `cal-day ${st}`;
        btn.disabled = st === "future";
        const n = document.createElement("span");
        n.className = "cal-n";
        n.textContent = String(d);
        const mark = document.createElement("span");
        mark.className = "cal-mark";
        if (st === "done") mark.textContent = "готово";
        else if (st === "today") mark.textContent = iso === today ? "сегодня" : level.title;
        else if (st === "open") mark.textContent = "играть";
        else if (st === "missed") {
            mark.classList.add("cal-ad-mark");
            mark.innerHTML = '<svg class="ico cal-lock" aria-hidden="true"><use href="#i-lock"/></svg><svg class="ico cal-ad" aria-hidden="true"><use href="#i-ad"/></svg>';
            const monthName = MONTHS_RU[m - 1].toLowerCase();
            btn.setAttribute("aria-label", `${d} ${monthName} · открыть за ролик`);
        }
        else {
            mark.classList.add("cal-lock-mark");
            mark.innerHTML = '<svg class="ico cal-lock" aria-hidden="true"><use href="#i-lock"/></svg>';
        }
        btn.append(n, mark);
        if (st !== "future") {
            btn.addEventListener("click", () => onCalDayClick(iso));
        }
        grid.appendChild(btn);
    }
}

async function onCalDayClick(iso) {
    const st = calStatus(iso);
    if (st === "future") {
        toast("Новые дни открываются только по числу");
        return;
    }
    if (st === "missed") {
        busy = true;
        const ok = await runAd("rewarded");
        busy = false;
        if (!ok) {
            toast("Ролик не показался — день пока закрыт");
            return;
        }
        if (!save.calAds) save.calAds = {};
        save.calAds[iso] = 1;
        persist();
        toast("Пропущенный день открыт");
        enterPlay(octIndexForIso(iso, dailyPack(iso).length), { daily: true, calIso: iso, back: "bonus" });
        return;
    }
    if (st === "done") {
        showCalRecap(iso);
        return;
    }
    enterPlay(octIndexForIso(iso, dailyPack(iso).length), { daily: true, calIso: iso, back: "bonus" });
}

async function checkWin() {
    if (!state.mosaic.every((c) => c.filled)) return;
    state.won = true;
    browsingRanks = false;
    if (state.dailyMode) overlayBack = overlayBack || "menu";
    else if (wingOf(currentLevel()) === 4) overlayBack = overlayBack || "gallery";
    else overlayBack = "menu";
    const result = await finishLevel();
    platform.gameplayStop();
    ui.frame.classList.add("complete");
    const nxt = nextAfterWin();
    const last = !state.dailyMode && nxt === null;
    const hw = !state.dailyMode && wingOf(currentLevel()) === 4;
    const openedWing2 = !state.dailyMode && wingOf(currentLevel()) === 1 && workshop2Open();
    const openedWing3 = !state.dailyMode && currentLevel().id === "aurora" && workshop3Open();
    const bits = [];
    if (result.replay) {
        bits.push(`+${REPLAY_REWARD} монет`);
        if (result.rankPrize) bits.push(`+${result.rankPrize} за место`);
    } else {
        bits.push(`+${REWARD} монет`);
        if (result.bonus) bits.push(`+${result.bonus} бонус`);
    }
    const replayCopy = result.rankPrize
        ? "Место в рейтинге выросло — вот приз за это."
        : "Повтор: 5 монет. Приз будет, если поднимешься в рейтинге.";
    if (state.dailyMode) {
        fillWinSheet({
            title: "Картина дня готова!",
            copy: result.firstDay
                ? "Вот твой результат и рейтинг. Повтор — 5 монет, приз за более высокое место."
                : replayCopy,
            movesText: result.record
                ? `Новый рекорд: ${formatMoves(result.moves)}`
                : `${formatMoves(result.moves)} · лучший ${formatMoves(result.prev || result.moves)}`,
            clean: result.clean,
            stars: result.stars,
            rewardText: bits.join(" · "),
            claimText: "Забрать награду",
            retryText: "Улучшить результат",
            caption: "Рейтинг картины дня"
        });
    } else if (hw) {
        fillWinSheet({
            title: last ? "Хэллоуин собран!" : "Картина готова!",
            copy: last
                ? "Все хэллоуинские картины можно снова открыть в галерее."
                : (result.replay ? replayCopy : "Мозаика собрана. В галерее лист «Хэл»."),
            movesText: result.record
                ? `Новый рекорд: ${formatMoves(result.moves)}`
                : `${formatMoves(result.moves)} · лучший ${formatMoves(result.prev || result.moves)}`,
            clean: result.clean,
            stars: result.stars,
            rewardText: bits.join(" · "),
            claimText: "Забрать награду",
            retryText: "Ещё раз эту картину",
            caption: "Рейтинг картины"
        });
    } else {
        fillWinSheet({
            title: last
                ? "Королевство полно!"
                : (openedWing3
                    ? "Мастерская 2 готова!"
                    : (openedWing2 && currentLevel().id === "night" ? "Мастерская 1 готова!" : "Картина готова!")),
            copy: last
                ? "Все картины собраны. Их можно снова открыть в галерее."
                : (openedWing3
                    ? "Третья мастерская открыта в галерее."
                    : (openedWing2 && currentLevel().id === "night"
                        ? "Вторая мастерская открыта в галерее."
                        : (result.replay ? replayCopy : "Мозаика собрана и повешена в галерею."))),
            movesText: result.record
                ? `Новый рекорд: ${formatMoves(result.moves)}`
                : `${formatMoves(result.moves)} · лучший ${formatMoves(result.prev || result.moves)}`,
            clean: result.clean,
            stars: result.stars,
            rewardText: bits.join(" · "),
            claimText: "Забрать награду",
            retryText: "Ещё раз эту картину",
            caption: "Рейтинг картины"
        });
    }
    if (ui.winRankList) ui.winRankList.replaceChildren();
    loadWinRanks({ moves: result.moves, clean: result.clean });
    render();
    beep(523, 0.12);
    setTimeout(() => beep(659, 0.12), 90);
    setTimeout(() => beep(784, 0.18), 180);
    setTimeout(() => ui.overlay.classList.add("show"), 420);
}

async function placeOnStack(index) {
    if (paused || busy || state.won || !state.hand) return;
    busy = true;
    pushHistory();
    noteMove();
    state.stacks[index].push(state.hand);
    state.hand = null;
    render();
    beep(320, 0.05, "sine", 0.03);
    await resolveMerges();
    await checkWin();
    busy = false;
    render();
}

function pickFromStack(index) {
    if (paused || busy || state.won || state.hand) return;
    const pile = state.stacks[index];
    if (!pile.length) {
        toast("Сначала возьми плитку из колоды");
        return;
    }
    pushHistory();
    noteMove();
    state.hand = pile.pop();
    beep(280, 0.05, "sine", 0.03);
    render();
}

function onStackClick(index) {
    if (paused || busy || state.won) return;
    if (state.hand) placeOnStack(index);
    else pickFromStack(index);
}

function drawDeck() {
    if (paused || busy || state.won || !state.deck.length) return;
    if (state.hand) {
        shake(ui.hand);
        toast("Сначала выложи плитку в канавку");
        return;
    }
    pushHistory();
    noteMove();
    state.hand = state.deck.shift();
    beep(300, 0.05, "sine", 0.03);
    render();
}

async function runAd(kind) {
    paused = true;
    audioCtx?.suspend();
    platform.gameplayStop();
    render();
    try {
        if (kind === "rewarded") return await platform.showRewarded();
        return await platform.showInterstitial();
    } catch {
        return false;
    } finally {
        paused = false;
        if (!document.hidden) audioCtx?.resume();
        if (screen === "play" && !state.won) platform.gameplayStart();
        render();
    }
}

function doUndo() {
    if (paused || busy || state.won) return;
    if (state.undos <= 0) {
        refillWithAd("undos", "Ещё одна отмена");
        return;
    }
    if (!state.history.length) return;
    restoreRun(state.history.pop());
    state.undos -= 1;
    syncBoosters();
    trackBoosterUse("undos");
    beep(240, 0.08);
    render();
}

function doShuffle() {
    if (paused || busy || state.won) return;
    if (state.shuffles <= 0) {
        refillWithAd("shuffles", "Ещё одно перемешивание");
        return;
    }
    pushHistory();
    const held = state.hand ? [state.hand] : [];
    state.hand = null;
    const sizes = state.stacks.map((s) => s.length);
    const pool = shuffle(state.stacks.flat().concat(state.deck, held));
    state.stacks = sizes.map((n) => pool.splice(0, n));
    state.deck = pool;
    state.shuffles -= 1;
    state.usedShuffle = true;
    syncBoosters();
    trackBoosterUse("shuffles");
    beep(280, 0.06);
    beep(340, 0.08);
    render();
    toast("Плитки перемешаны");
}

function pickWandColor() {
    const counts = {};
    for (const pile of state.stacks) {
        for (const tile of pile) {
            counts[tile.color] = (counts[tile.color] || 0) + 1;
        }
    }
    const ready = Object.keys(counts).filter(
        (color) =>
            counts[color] >= 3 && state.mosaic.some((cell) => cell.color === color && !cell.filled)
    );
    ready.sort((a, b) => counts[b] - counts[a]);
    return ready[0] || null;
}

function takeWandTiles(color) {
    const taken = [];
    for (let s = state.stacks.length - 1; s >= 0 && taken.length < 3; s--) {
        const pile = state.stacks[s];
        for (let i = pile.length - 1; i >= 0 && taken.length < 3; i--) {
            if (pile[i].color === color) taken.push({ s, i, tile: pile[i] });
        }
    }
    const byStack = new Map();
    for (const item of taken) {
        if (!byStack.has(item.s)) byStack.set(item.s, []);
        byStack.get(item.s).push(item.i);
    }
    const removed = [];
    for (const [s, indexes] of byStack) {
        indexes.sort((a, b) => b - a);
        for (const i of indexes) {
            removed.push({ s, tile: state.stacks[s].splice(i, 1)[0] });
        }
    }
    return removed;
}

async function doWand() {
    if (paused || busy || state.won) return;
    if (state.wands <= 0) {
        refillWithAd("wands", "Ещё одна палочка");
        return;
    }
    const color = pickWandColor();
    if (!color) {
        toast("В канавках нет трёх одинаковых");
        shake(ui.wand);
        return;
    }
    const picked = [];
    for (let s = state.stacks.length - 1; s >= 0 && picked.length < 3; s--) {
        const pile = state.stacks[s];
        for (let i = pile.length - 1; i >= 0 && picked.length < 3; i--) {
            if (pile[i].color === color) picked.push({ s, i });
        }
    }
    const tileEls = picked
        .map(({ s, i }) => {
            const pile = state.stacks[s];
            const dom = i - Math.max(0, pile.length - stackFit.shown);
            return ui.stacks.querySelector(`[data-i="${s}"]`)?.querySelectorAll(".tile")[dom];
        })
        .filter(Boolean);
    const target = state.mosaic.findIndex((c) => c.color === color && !c.filled);
    const cellEl = ui.mosaic.querySelector(`[data-i="${target}"]`);
    if (target < 0 || !cellEl || tileEls.length < 3) {
        toast("В канавках нет трёх одинаковых");
        return;
    }
    busy = true;
    pushHistory();
    noteMove();
    state.wands -= 1;
    state.usedWand = true;
    syncBoosters();
    trackBoosterUse("wands");
    const dest = cellEl.getBoundingClientRect();
    tileEls.forEach((el) => {
        el.style.visibility = "hidden";
    });
    beep(480, 0.08, "triangle", 0.05);
    await Promise.all(tileEls.map((el) => flyClone(el, dest, color)));
    takeWandTiles(color);
    state.mosaic[target].filled = true;
    render();
    ui.mosaic.querySelector(`[data-i="${target}"]`)?.classList.add("pop");
    beep(620, 0.1, "sine", 0.05);
    await resolveMerges();
    await checkWin();
    busy = false;
    render();
}

function doExtra() {
    if (paused || busy || state.won) return;
    if (state.extraUsed) {
        if (state.extraAdUsed) return;
        if (Number(save.extraTokens) > 0) {
            pushHistory();
            save.extraTokens -= 1;
            state.extraAdUsed = true;
            state.stacks.push([]);
            persist();
            syncBoosters();
            trackBoosterUse("extraTokens");
            beep(500, 0.08);
            render();
            toast("Ещё одна канавка");
            return;
        }
        refillWithAd("extra", "Ещё одна канавка");
        return;
    }
    pushHistory();
    state.extraUsed = true;
    state.stacks.push([]);
    syncBoosters();
    trackBoosterUse("extraTokens");
    beep(500, 0.08);
    render();
    toast("Ещё одна канавка");
}

async function openShopChest() {
    if (!chestReady()) {
        toast(chestWaitText());
        renderShop();
        return;
    }
    busy = true;
    renderShop();
    const ok = await runAd("rewarded");
    busy = false;
    if (!ok) {
        toast("Ролик не показался");
        renderShop();
        return;
    }
    save.chestAt = Date.now();
    track("shop_buy", {
        platform: platform.id,
        item: "chest",
        name: platform.playerName?.() || ""
    });
    if (state.shopStats?.chest) {
        state.shopStats.chest.buys = (state.shopStats.chest.buys || 0) + 1;
    }
    save.coins += CHEST_COINS;
    const roll = Math.random();
    let extra = "";
    if (roll < 0.4) {
        addBoosterStock("shuffles", 1);
        extra = " и перемешивание";
    } else if (roll < 0.7) {
        addBoosterStock("undos", 1);
        extra = " и отмена";
    } else if (roll < 0.85) {
        addBoosterStock("wands", 1);
        extra = " и палочка";
    }
    persist();
    renderMenu();
    renderShop();
    toast(`Сундук: +${CHEST_COINS} монет${extra}`);
}

async function refillWithAd(kind, okText) {
    if (busy) return;
    if (adHelpBlocked()) {
        toast("Завтра снова");
        render();
        return;
    }
    busy = true;
    render();
    const ok = await runAd("rewarded");
    busy = false;
    if (!ok) {
        toast("Реклама не показалась — можно играть и так");
        render();
        return;
    }
    save.adHelps = syncAdHelps() + 1;
    persist();
    if (kind === "shuffles") state.shuffles += 1;
    if (kind === "undos") state.undos += 1;
    if (kind === "wands") state.wands += 1;
    if (kind === "extra") {
        pushHistory();
        state.extraAdUsed = true;
        state.stacks.push([]);
        trackBoosterUse("extraTokens");
    }
    syncBoosters();
    beep(500, 0.08);
    render();
    toast(okText);
}

async function claimReward() {
    if (state.claimed && browsingRanks) {
        closeWinSheet();
        return;
    }
    if (state.claimed && (screen === "menu" || screen === "gallery" || screen === "bonus")) {
        closeWinSheet();
        return;
    }
    if (!state.claimed) {
        state.claimed = true;
        save.coins += state.payout || REWARD;
        persist();
        ui.coins.textContent = String(save.coins);
        renderMenu();
        const nxt = nextAfterWin();
        ui.claim.textContent = state.dailyMode || !nxt ? "В меню" : "Следующая картина";
        beep(700, 0.12);
        return;
    }
    const nxt = nextAfterWin();
    if (state.dailyMode || !nxt) {
        closeWinSheet();
        return;
    }
    startLevel(nxt);
}

ui.stacks.addEventListener("click", (e) => {
    const stack = e.target.closest(".stack");
    if (stack) onStackClick(Number(stack.dataset.i));
});

ui.deck.addEventListener("click", drawDeck);
ui.hand.addEventListener("click", () => {
    if (!state.hand) drawDeck();
    else toast("Нажми на канавку, чтобы выложить");
});
ui.undo.addEventListener("click", doUndo);
ui.shuffle.addEventListener("click", doShuffle);
ui.wand.addEventListener("click", doWand);
ui.extra.addEventListener("click", doExtra);
ui.claim.addEventListener("click", claimReward);
ui.retry.addEventListener("click", () => {
    ui.overlay.classList.remove("show");
    enterPlay(state.levelIndex, { daily: state.dailyMode, calIso: state.calIso });
});
ui.winMenu.addEventListener("click", () => {
    if (state.won && !state.claimed) {
        state.claimed = true;
        save.coins += state.payout || REWARD;
        persist();
    }
    closeWinSheet();
});
ui.menuBtn.addEventListener("click", () => {
    if (state.won && !state.claimed) {
        state.claimed = true;
        save.coins += state.payout || REWARD;
        persist();
    }
    closeWinSheet();
    if (screen === "play") showScreen("menu");
});
ui.mute.addEventListener("click", () => {
    save.mute = !save.mute;
    persist();
    render();
});
ui.winShare?.addEventListener("click", async () => {
    const level = currentLevel();
    const ok = await platform.share?.(
        `Мозаэлия: «${level.title}» за ${formatMoves(state.moves)}. Чем меньше ходов — тем выше место!`
    );
    if (!ok) toast("Поделиться можно в VK");
});

ui.playBtn.addEventListener("click", () => enterPlay(nextPlayIndex()));
$("daily-btn").addEventListener("click", () => {
    if (dailyDoneToday()) showDailyRecap();
    else enterPlay(dailyLevelIndex(), { daily: true, calIso: todayIso(), back: "menu" });
});
$("shop-btn").addEventListener("click", () => showScreen("shop"));
$("shop-back").addEventListener("click", () => showScreen("menu"));
$("leaders-btn").addEventListener("click", () => showScreen("leaders"));
$("auth-vk")?.addEventListener("click", () => startLogin("vk"));
$("auth-ya")?.addEventListener("click", () => startLogin("yandex"));
function groupCheckFailText(data) {
    if (data?.error === "config") return "Проверка ещё не настроена на сервере";
    if (data?.error === "who") return "Не удалось узнать аккаунт VK";
    const code = Number(data?.vk_code) || 0;
    const community = data?.key === "community";
    if (code === 203 && !community) return "На сервере всё ещё старый ключ приложения";
    if (code === 203) return "Ключ сообщества не видит участников";
    if (code === 5 || code === 28) return "VK не принял ключ на сервере";
    if (code === 30) return "Профиль закрыт, проверка не прошла";
    if (code) return `Не удалось проверить подписку (${code})`;
    return "Не удалось проверить подписку";
}

function vkGroupId() {
    const { providers } = accountState();
    return String(providers.groupId || "241412133").replace(/\D/g, "");
}

function openVkGroup() {
    const url = `https://vk.com/club${vkGroupId()}`;
    if (platform.id === "vk") {
        platform.joinGroup?.(vkGroupId());
        return;
    }
    const tab = window.open(url, "_blank", "noopener");
    if (!tab) location.assign(url);
}

$("auth-group")?.addEventListener("click", async () => {
    const btn = $("auth-group");
    if (btn?.disabled) return;
    if (!save.vkGroupVisit) {
        save.vkGroupVisit = 1;
        persist();
        if (btn) btn.textContent = "Проверить подписку";
        openVkGroup();
        toast("Вступи в группу и вернись. Затем нажми «Проверить подписку».", 4200);
        return;
    }
    if (btn) {
        btn.disabled = true;
        btn.textContent = "Проверяю…";
    }
    try {
        let token = "";
        let vkQuery = "";
        if (platform.id === "vk") {
            token = (await platform.userToken?.()) || "";
            vkQuery = (await platform.launchQuery?.()) || "";
        }
        let data = null;
        try {
            data = await claimVkGroup({ token, query: vkQuery });
        } catch {
            data = null;
        }
        if (data?.granted) {
            save.coins += Number(data.coins) || 0;
            save.vkGroup = true;
            persist();
            renderMenu();
            toast(`+${Number(data.coins) || 100} монет за группу`);
            return;
        }
        if (data?.already) {
            save.vkGroup = true;
            persist();
            renderMenu();
            toast("Награда за группу уже получена");
            return;
        }
        if (data && data.member === 0) {
            openVkGroup();
            toast("Подписки ещё нет. Вступи в группу и проверь снова.", 4200);
            return;
        }
        toast(groupCheckFailText(data), 4200);
    } finally {
        if (btn && !save.vkGroup) {
            btn.disabled = false;
            btn.textContent = "Проверить подписку";
        }
    }
});
$("auth-out")?.addEventListener("click", async () => {
    await logoutAccount();
    renderMenu();
});
$("leaders-back").addEventListener("click", () => showScreen("menu"));
document.querySelectorAll(".leaders-tab[data-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
        state.leaderPeriod = btn.dataset.period || "week";
        state.leaderPage = 1;
        renderLeaders();
    });
});
document.querySelectorAll(".leaders-tab[data-board]").forEach((btn) => {
    btn.addEventListener("click", () => {
        state.leaderBoard = btn.dataset.board || "clears";
        state.leaderPage = 1;
        renderLeaders();
    });
});
document.querySelectorAll("[data-shop]").forEach((btn) => {
    btn.addEventListener("click", () => {
        state.leaderBoard = "shop";
        state.leaderShopItem = btn.dataset.shop || "shuffles";
        state.leaderPage = 1;
        renderLeaders();
    });
});
document.querySelectorAll("[data-use]").forEach((btn) => {
    btn.addEventListener("click", () => {
        state.leaderBoard = "use";
        state.leaderUseItem = btn.dataset.use || "shuffles";
        state.leaderPage = 1;
        renderLeaders();
    });
});
ui.leadersPrev?.addEventListener("click", () => {
    if (state.leaderPage > 1) {
        state.leaderPage -= 1;
        renderLeaders();
    }
});
ui.leadersNext?.addEventListener("click", () => {
    state.leaderPage += 1;
    renderLeaders();
});
$("shop-chest")?.addEventListener("click", () => openShopChest());
$("howto-btn").addEventListener("click", () => showScreen("howto"));
$("howto-back").addEventListener("click", () => showScreen("menu"));
$("gallery-btn").addEventListener("click", () => {
    galleryPage = 1;
    showScreen("gallery");
});
$("gallery-back").addEventListener("click", () => showScreen("menu"));
let adventViewId = "";
let adventOpen = null;

function adventClock() {
    const host = location.hostname;
    const local = host === "127.0.0.1" || host === "localhost" || host.endsWith(".loc");
    const q = new URLSearchParams(location.search).get("advent");
    if (local && /^\d{4}-\d{2}-\d{2}$/.test(q || "")) return q;
    return todayIso();
}

function adventClaims(id) {
    if (!save.advent || typeof save.advent !== "object") save.advent = {};
    if (!save.advent[id] || typeof save.advent[id] !== "object") save.advent[id] = {};
    return save.advent[id];
}

function renderAdvent() {
    const today = adventClock();
    const list = visibleAdvents(today);
    if (!list.length) {
        showScreen("menu");
        return;
    }
    if (!list.some((advent) => advent.id === adventViewId)) {
        adventViewId = (adventCurrent(today) || list[0]).id;
    }
    const advent = list.find((item) => item.id === adventViewId) || list[0];
    const title = $("advent-title");
    const lead = $("advent-lead");
    if (title) title.textContent = advent.title;
    if (lead) {
        lead.textContent = today < advent.start
            ? `Подарки с ${adventDateLabel(advent.start)}. Седьмой и четырнадцатый дни самые щедрые.`
            : advent.lead;
    }
    const tabs = $("advent-tabs");
    if (tabs) {
        tabs.replaceChildren();
        tabs.hidden = list.length < 2;
        for (const item of list) {
            const tab = document.createElement("button");
            tab.type = "button";
            tab.className = `advent-tab${item.id === advent.id ? " on" : ""}`;
            tab.textContent = item.title;
            tab.setAttribute("aria-pressed", item.id === advent.id ? "true" : "false");
            tab.addEventListener("click", () => {
                adventViewId = item.id;
                renderAdvent();
            });
            tabs.appendChild(tab);
        }
    }
    const grid = $("advent-grid");
    if (!grid) return;
    const claims = adventClaims(advent.id);
    grid.replaceChildren();
    for (let index = 0; index < ADVENT_LENGTH; index++) {
        const reward = ADVENT_REWARDS[index];
        const st = adventDayState(advent, index, Boolean(claims[index]), today);
        const prize = adventRewardText(reward);
        const dayNum = Number(adventIso(advent.start, index).slice(8));
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `advent-day ${st}${index === 6 || index === 13 ? " peak" : ""}`;
        const img = document.createElement("img");
        img.src = `img/${ADVENT_CHESTS[index % ADVENT_CHESTS.length]}`;
        img.alt = "";
        const date = document.createElement("span");
        date.className = "advent-date";
        date.textContent = String(dayNum);
        const seq = document.createElement("span");
        seq.className = "advent-seq";
        seq.textContent = String(index + 1);
        const action = st === "ready" ? "забрать" : (st === "missed" ? "открыть за ролик" : (st === "claimed" ? "получено" : "позже"));
        btn.setAttribute("aria-label", `${dayNum}, ${prize}, ${action}`);
        btn.append(img, date, seq);
        if (st === "missed") {
            const mark = document.createElement("span");
            mark.className = "advent-miss";
            mark.textContent = "ролик";
            btn.appendChild(mark);
        }
        btn.addEventListener("click", () => openAdventWindow(advent, index));
        grid.appendChild(btn);
    }
}

function grantAdventReward(reward) {
    if (reward.coins) save.coins += reward.coins;
    for (const key of ["shuffles", "undos", "wands", "extraTokens"]) {
        if (!reward[key]) continue;
        save[key] = Math.min(BOOSTER_STOCK_MAX, (Number(save[key]) || 0) + Number(reward[key]));
    }
}

function closeAdventWindow() {
    const pop = $("advent-pop");
    if (pop) pop.hidden = true;
    adventOpen = null;
}

function openAdventWindow(advent, index) {
    const today = adventClock();
    const claims = adventClaims(advent.id);
    const st = adventDayState(advent, index, Boolean(claims[index]), today);
    const reward = ADVENT_REWARDS[index];
    const dayNum = Number(adventIso(advent.start, index).slice(8));
    const iso = adventIso(advent.start, index);
    const month = iso.slice(5, 7) === "01" ? "января" : "декабря";
    $("advent-pop-seq").textContent = String(index + 1);
    $("advent-pop-date").textContent = String(dayNum);
    $("advent-pop-month").textContent = month;
    $("advent-pop-chest").src = `img/${ADVENT_CHESTS[index % ADVENT_CHESTS.length]}`;
    $("advent-pop-prize").textContent = adventRewardText(reward);
    const note = $("advent-pop-note");
    const claim = $("advent-pop-claim");
    if (st === "future") {
        note.textContent = "Это окошко откроется в свой день.";
        claim.hidden = true;
    } else if (st === "claimed") {
        note.textContent = "Этот подарок уже у тебя.";
        claim.hidden = true;
    } else if (st === "missed") {
        note.textContent = "День пропущен. Окошко откроется за ролик.";
        claim.hidden = false;
        claim.textContent = "Открыть за ролик";
    } else {
        note.textContent = "Можно забрать сейчас.";
        claim.hidden = false;
        claim.textContent = "Забрать";
    }
    adventOpen = { advent, index };
    $("advent-pop").hidden = false;
}

async function claimAdventDay(advent, index) {
    if (busy) return false;
    const claims = adventClaims(advent.id);
    const st = adventDayState(advent, index, Boolean(claims[index]), adventClock());
    if (st === "claimed" || st === "future") return false;
    busy = true;
    try {
        if (st === "missed") {
            const ok = await runAd("rewarded");
            if (!ok) {
                toast("Ролик не показался — день пока закрыт");
                return false;
            }
        }
        if (claims[index]) return false;
        grantAdventReward(ADVENT_REWARDS[index]);
        claims[index] = 1;
        persist();
        renderAdvent();
        toast(`+${adventRewardText(ADVENT_REWARDS[index])}`);
        return true;
    } finally {
        busy = false;
    }
}

for (const id of ["advent-gallery", "advent-cal"]) {
    $(id)?.addEventListener("click", () => showScreen("advent"));
}
$("advent-back")?.addEventListener("click", () => {
    closeAdventWindow();
    showScreen("menu");
});
$("advent-pop-close")?.addEventListener("click", closeAdventWindow);
$("advent-pop-back")?.addEventListener("click", closeAdventWindow);
$("advent-pop-claim")?.addEventListener("click", async () => {
    if (!adventOpen) return;
    const ok = await claimAdventDay(adventOpen.advent, adventOpen.index);
    if (ok) closeAdventWindow();
});
$("bonus-btn").addEventListener("click", () => showScreen("bonus"));
$("bonus-back").addEventListener("click", () => showScreen("menu"));
$("gallery-page-1").addEventListener("click", () => {
    galleryPage = 1;
    renderGallery();
});
$("gallery-page-2").addEventListener("click", () => {
    galleryPage = 2;
    renderGallery();
});
$("gallery-page-3").addEventListener("click", () => {
    galleryPage = 3;
    renderGallery();
});
$("gallery-page-hw").addEventListener("click", () => {
    galleryPage = 4;
    renderGallery();
});
$("gallery-page-soon").addEventListener("click", () => {
    galleryPage = 5;
    renderGallery();
});
$("ny-banner")?.addEventListener("click", () => {
    showScreen("bonus");
});
$("howto-play").addEventListener("click", () => enterPlay(nextPlayIndex(), { fromHowto: true }));
$("news-close").addEventListener("click", closeNews);
document.querySelectorAll("[data-news-dot]").forEach((btn) => {
    btn.addEventListener("click", () => {
        showNewsPage(Number(btn.dataset.newsDot) || 0);
    });
});
$("news-ok").addEventListener("click", closeNews);

let markTaps = 0;
let markTimer = 0;
$("dev-mark").addEventListener("click", () => {
    markTaps += 1;
    clearTimeout(markTimer);
    if (markTaps >= 5) {
        markTaps = 0;
        setDev(true);
        return;
    }
    markTimer = setTimeout(() => {
        markTaps = 0;
    }, 1400);
});
$("dev-reset").addEventListener("click", () => {
    save.unlocked = 0;
    save.completed = [];
    save.shuffles = SHUFFLE_MAX;
    save.undos = UNDO_MAX;
    save.wands = WAND_MAX;
    save.extraUsed = false;
    save.bestMoves = {};
    save.bestStars = {};
    save.cleanRuns = {};
    save.framesOwned = ["oak"];
    save.frame = "oak";
    save.dailyDate = "";
    save.dailyBest = 0;
    save.dailyLevel = "";
    save.dailyStars = 0;
    save.dailyClean = false;
    save.calDays = {};
    save.calAds = {};
    save.adHelpDate = "";
    save.adHelps = 0;
    save.seenNews = "";
    persist();
    renderMenu();
    toast("Прогресс сброшен, картины в мастере всё ещё открыты");
});
$("dev-off").addEventListener("click", () => setDev(false));

if (new URLSearchParams(location.search).has("dev") || location.hash === "#dev") {
    setDev(true, { silent: true });
}

platform.onPause(() => {
    paused = true;
    audioCtx?.suspend();
});
platform.onResume(() => {
    paused = false;
    audioCtx?.resume();
});

document.addEventListener("contextmenu", (e) => e.preventDefault());

syncViewport();
window.addEventListener("resize", syncViewport);
window.visualViewport?.addEventListener("resize", syncViewport);

showScreen("menu");
const authError = new URLSearchParams(location.search).get("auth_error");
if (authError) {
    toast(authError === "config" ? "Вход ещё не настроен" : "Не удалось войти");
    const url = new URL(location.href);
    url.searchParams.delete("auth_error");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
}
document.documentElement.lang = (platform.locale() || "ru").slice(0, 2);
platform.ready();
window.__mosGameReady = true;
window.__mosBoot?.prog(100, "Готово");
window.__mosBoot?.hide();
track("launch", { platform: platform.id, total: save.completed.length });

if (new URLSearchParams(location.search).has("shot")) {
    Object.assign(save, {
        seenHowto: true,
        dev: false,
        mute: false,
        coins: 240,
        unlocked: 8,
        completed: LEVELS.slice(0, 6).map((level) => level.id),
        shuffles: SHUFFLE_MAX,
        undos: UNDO_MAX,
        wands: WAND_MAX,
        extraUsed: false,
        bestMoves: Object.fromEntries(LEVELS.slice(0, 6).map((level, i) => [level.id, 80 + i * 6])),
        bestStars: Object.fromEntries(LEVELS.slice(0, 6).map((level) => [level.id, 2]))
    });
    const shotPlay = (index, fill) => {
        showScreen("play");
        startLevel(index);
        const n = Math.max(1, Math.floor(state.mosaic.length * fill));
        state.mosaic.forEach((cell, i) => {
            cell.filled = i < n;
        });
        if (state.deck.length) state.hand = state.deck.pop();
        render();
    };
    const shotWin = (index) => {
        showScreen("play");
        startLevel(index);
        state.mosaic.forEach((cell) => {
            cell.filled = true;
        });
        state.won = true;
        state.hand = null;
        ui.frame.classList.add("complete");
        ui.winTitle.textContent = "Картина готова!";
        ui.winCopy.textContent = "Мозаика собрана и повешена в галерею.";
        ui.reward.textContent = `+${REWARD} монет`;
        ui.claim.textContent = "Забрать награду";
        if (ui.winMoves) ui.winMoves.textContent = "Новый рекорд: 86 ходов";
        paintWinStars(3);
        render();
        ui.overlay.classList.add("show");
    };
    window.__mosaeliaShot = {
        menu() {
            showScreen("menu");
        },
        howto() {
            showScreen("howto");
        },
        gallery() {
            galleryPage = 1;
            showScreen("gallery");
        },
        gallery2() {
            galleryPage = 2;
            showScreen("gallery");
        },
        gallery3() {
            galleryPage = 3;
            showScreen("gallery");
        },
        halloween() {
            galleryPage = 4;
            showScreen("gallery");
        },
        soon() {
            galleryPage = 5;
            showScreen("gallery");
        },
        october() {
            showScreen("bonus");
        },
        play() {
            shotPlay(0, 0.48);
        },
        playfull() {
            shotPlay(6, 0.42);
            const color = state.stacks[4]?.[0]?.color || "leaf";
            while (state.stacks[4].length < 16) {
                state.stacks[4].push(makeTile(color));
            }
            render();
        },
        win() {
            shotWin(1);
        }
    };
    const shotMode = new URLSearchParams(location.search).get("shot");
    if (shotMode && window.__mosaeliaShot[shotMode]) {
        window.__mosaeliaShot[shotMode]();
    }
}
