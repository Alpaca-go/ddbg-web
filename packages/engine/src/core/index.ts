import { ensureCoreBossScriptsRegistered } from "./bosses/ensure-core-boss-scripts";

export function registerCoreBosses(): void {
  ensureCoreBossScriptsRegistered();
}

export { RUINS_BOSS_DESCRIPTION_CARD_ID, RUINS_BOSS_IDENTITIES } from "./catalog";
export type { RuinsBossIdentity } from "./catalog";
