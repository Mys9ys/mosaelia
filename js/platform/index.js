export function detectPlatform() {
    const query = new URLSearchParams(location.search);
    const forced = query.get("platform");
    if (forced === "yandex" || forced === "vk" || forced === "stub") return forced;
    if (window.YaGames) return "yandex";
    if (/[?&]vk_/.test(location.search || "")) return "vk";
    const host = location.hostname;
    if (
        host.includes("yandex") ||
        host.includes("yagames") ||
        host.includes("playhop")
    ) {
        return "yandex";
    }
    return "stub";
}

export async function createPlatform() {
    const id = detectPlatform();
    if (id === "yandex") {
        const { createYandex } = await import("./yandex.js?v=103");
        const platform = createYandex();
        await platform.init();
        return platform;
    }
    if (id === "vk") {
        const { createVk } = await import("./vk.js?v=106");
        const platform = createVk();
        await platform.init();
        return platform;
    }
    const { createStub } = await import("./stub.js?v=106");
    const platform = createStub();
    await platform.init();
    return platform;
}
