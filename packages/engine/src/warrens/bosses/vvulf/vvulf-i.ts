import { vvulfIContent, VVULF_I_ATTACKS } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import type { BossScriptDefinition } from "../../../core/bosses/types";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { VVULF_I_SCRIPT_ID } from "./script-ids";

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

export function buildVvulfICombatCatalog() {
  return buildVvulfCombatCatalog(vvulfIContent.faces[0], VVULF_I_ATTACKS);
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
      faceTheThreatEmbark: defaultFaceTheThreatEmbarkHook,
      bossSlotPlacement: defaultBossSlotPlacementHook,
      monsterTurnActionCount: () => ({ status: "ok", value: abilities.actionsPerRound }),
    },
  } satisfies BossScriptDefinition;
}

export const vvulfIBossScript = buildVvulfBossScript(
  VVULF_I_SCRIPT_ID,
  "Brigand Vvulf I",
  vvulfIContent,
);

export function ensureVvulfIBossScriptRegistered(): void {
  if (!getBossScript(vvulfIBossScript.id)) registerBossScript(vvulfIBossScript);
}
