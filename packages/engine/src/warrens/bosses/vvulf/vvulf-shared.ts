import { vvulfIContent } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import type { VVULF_I_ATTACKS } from "../../../../../data/src/warrens/bosses/vvulf/vvulf-attacks";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/boss-hooks";
import type { BossScriptDefinition } from "../../../core/bosses/types";
import type { MonsterCardView } from "../../../shared/core/monster-skill";

export function buildVvulfCombatCatalog(
  face: {
    readonly rawId: string;
    readonly name: string;
    readonly life: number;
    readonly speed: number;
    readonly dodge: number;
    readonly resistances: readonly string[];
    readonly immunities: readonly string[];
    readonly stanceGroups: (typeof vvulfIContent.faces)[0]["stanceGroups"];
    readonly skills: readonly { readonly slot: number; readonly name: string }[];
  },
  attacks: typeof VVULF_I_ATTACKS,
): readonly (MonsterCardView & {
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
        const attack = attacks.find((rule) => rule.slot === slot);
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

export function buildVvulfBossScript(
  id: BossScriptDefinition["id"],
  displayName: string,
  content: {
    readonly abilities: {
      readonly descriptionCardId: string;
      readonly combatCardId: string;
      readonly actionsPerRound: number;
    };
    readonly faces: readonly [{ readonly rawId: string }];
  },
) {
  const {
    abilities,
    faces: [face],
  } = content;
  return {
    id,
    displayName,
    rules: DEFAULT_BOSS_BATTLE_RULES,
    combatEntry: {
      descriptionAbilityCardId: abilities.descriptionCardId,
      combatAbilityCardId: abilities.combatCardId,
      combatMonsterCardId: face.rawId,
      printedInitiativeCards: vvulfIContent.setup.monsterInitiativeCards,
      printedActionsPerRound: abilities.actionsPerRound,
    },
    hooks: {
      faceTheThreatEmbark: (ctx) => defaultFaceTheThreatEmbarkHook(ctx),
      bossSlotPlacement: (ctx) => defaultBossSlotPlacementHook(ctx),
      monsterTurnActionCount: () => ({ status: "ok", value: abilities.actionsPerRound }),
    },
  } satisfies BossScriptDefinition;
}
