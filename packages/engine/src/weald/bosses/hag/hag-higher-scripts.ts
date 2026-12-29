import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/boss-hooks";
import { WEALD_HAG_HIGHER_CONTENT as content } from "./hag-higher-content";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import type { BossScriptDefinition } from "../../../core/bosses/types";

// 注册只提供脚本，出征资格由战役状态决定。
const scripts: BossScriptDefinition[] = content.cards.map((card) => {
  const scriptId = `boss:weald:hag:${card.level}` as const;
  const ability = card.abilities.hagCardId;
  return {
    id: scriptId,
    displayName: `Hag ${card.level === 2 ? "II" : "III"}`,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    combatEntry: {
      descriptionAbilityCardId: card.abilities.descriptionCardId,
      combatAbilityCardId: ability,
      combatMonsterCardId: card.faces[0]!.rawId,
      printedInitiativeCards: 2,
      printedActionsPerRound: card.abilities.hagActionsPerRound,
    },
    hooks: {
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      intoThePot: () => ({
        status: "ok",
        effect: "forceIntoThePotWhileCauldronEmptyEachTurn",
        skillSlot: 1,
        sourceAbilityCardId: ability,
        rulesRef: [ability],
      }),
      monsterTurnActionCount: () => ({ status: "ok", value: card.abilities.hagActionsPerRound }),
      threatPassiveDungeon: () => ({
        status: "ok",
        effect: "stressOnHeroProvisionUse",
        stressDelta: card.abilities.threats.dungeon.stressPerUse,
        provisions: card.abilities.threats.dungeon.provisions,
        sourceAbilityCardId: ability,
        rulesRef: [ability],
      }),
      threatPassiveHamlet: () => ({
        status: "ok",
        effect: "sanitariumHealLifeDelta",
        healDelta: -card.abilities.threats.hamlet.sanitariumHealingReduction,
        sourceAbilityCardId: ability,
        rulesRef: [ability],
      }),
    },
  };
});
export function ensureHagHigherScriptsRegistered() {
  for (const script of scripts) if (!getBossScript(script.id)) registerBossScript(script);
}
