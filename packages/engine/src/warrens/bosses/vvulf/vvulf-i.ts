import { vvulfIContent, VVULF_I_ATTACKS } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import type { BossScriptDefinition } from "../../../core/bosses/types";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { VVULF_I_SCRIPT_ID } from "./vvulf-i-threat";

const {
  abilities,
  faces: [face],
  setup,
} = vvulfIContent;

export function buildVvulfICombatCatalog(): readonly (MonsterCardView & {
  readonly name: string;
})[] {
  return [
    {
      id: face.rawId,
      name: face.name,
      life: face.life,
      speed: face.speed,
      dodge: face.dodge,
      verification: { unverified: false },
      type_position_tags: ["Human", "Large"],
      resistances: face.resistances.map((key) => ({ key, naming: "confirmed" })),
      immunities: face.immunities.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
      stanceGroups: face.stanceGroups,
      skills: face.skills.map(({ slot, name }) => {
        const attack = VVULF_I_ATTACKS.find((rule) => rule.slot === slot);
        return {
          slot,
          name,
          target: attack?.target ?? "Special",
          printed_labels: [],
          unlabeled_numbers: [],
          effect_lines: [],
          lines: [],
          ...(attack && { rules: { warrensAttack: attack } }),
        };
      }),
    },
  ];
}

export const vvulfIBossScript: BossScriptDefinition = {
  id: VVULF_I_SCRIPT_ID,
  displayName: "Brigand Vvulf I",
  rules: DEFAULT_BOSS_BATTLE_RULES,
  combatEntry: {
    descriptionAbilityCardId: abilities.descriptionCardId,
    combatAbilityCardId: abilities.combatCardId,
    combatMonsterCardId: face.rawId,
    printedInitiativeCards: setup.monsterInitiativeCards,
    printedActionsPerRound: abilities.actionsPerRound,
  },
  hooks: {
    faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
    bossSlotPlacement: defaultBossSlotPlacementHook,
    monsterTurnActionCount: () => ({ status: "ok", value: abilities.actionsPerRound }),
  },
};

export function ensureVvulfIBossScriptRegistered(): void {
  if (!getBossScript(VVULF_I_SCRIPT_ID)) registerBossScript(vvulfIBossScript);
}
