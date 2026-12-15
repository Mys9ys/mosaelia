import { accountDisplayName, pullAccount } from "../auth.js?v=105";
import { bindVisibility, placeholderAd, readLocal, writeLocal } from "./local.js?v=103";

export function createStub() {
    const pauseFns = [];
    const resumeFns = [];

    const firePause = () => pauseFns.forEach((fn) => fn());
    const fireResume = () => resumeFns.forEach((fn) => fn());

    return {
        id: "stub",
        async init() {
            bindVisibility(firePause, fireResume);
        },
        ready() {},
        gameplayStart() {},
        gameplayStop() {},
        async save(data) {
            writeLocal(data);
        },
        async load() {
            const local = readLocal();
            const merged = await pullAccount(local);
            return merged || local;
        },
        async showInterstitial() {
            return placeholderAd(
                "Между картинами",
                "Заглушка для OSPanel. На площадке здесь будет полноэкранный ролик."
            );
        },
        async showRewarded() {
            return placeholderAd(
                "Награда за просмотр",
                "Заглушка. На площадке ролик даст дополнительный бустер."
            );
        },
        onPause(fn) {
            pauseFns.push(fn);
        },
        onResume(fn) {
            resumeFns.push(fn);
        },
        locale() {
            return (navigator.language || "ru").slice(0, 2);
        },
        playerName() {
            return accountDisplayName();
        },
        async submitScore() {},
        async showLeaderboard() {
            return false;
        },
        async share() {
            return false;
        }
    };
}
