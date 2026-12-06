import { registerEncounterPackHooks } from "../shared/core/encounter-pack-hooks";
import { ensureSwinePrinceIBossScriptRegistered } from "./bosses/swine-prince/swine-prince-i";
import { ensureFleshIBossScriptRegistered } from "./bosses/flesh/flesh-i";
import { applyFleshIOneBodyBattleStart } from "./bosses/flesh/flesh-i-combat-runtime";
import { applySwinePrinceIWilburBattleStart } from "./bosses/swine-prince/swine-prince-i-combat-runtime";

export function registerWarrensBosses() {
  ensureSwinePrinceIBossScriptRegistered();
  ensureFleshIBossScriptRegistered();
}

export function registerWarrensPackHooks(): void {
  registerEncounterPackHooks({
    packId: "warrens",
    afterPyreBattleStart: (state) => {
      const oneBody = applyFleshIOneBodyBattleStart(state);
      if (oneBody.events.some((entry) => entry.type === "commandRefused")) return oneBody;
      const wilbur = applySwinePrinceIWilburBattleStart(oneBody.state);
      return {
        state: wilbur.state,
        events: [...oneBody.events, ...wilbur.events],
      };
    },
  });
}

export { WARRENS_BOSS_IDENTITIES, WARRENS_BOSS_DESCRIPTION_CARD_ID } from "./catalog";
export type { WarrensBossIdentity } from "./catalog";
