import {
  vvulfIIContent,
  vvulfIIIContent,
  VVULF_II_ATTACKS,
  VVULF_III_ATTACKS,
} from "../../../../../data/src/warrens/bosses/vvulf/vvulf-higher";
import { vvulfIContent, VVULF_I_ATTACKS } from "../../../../../data/src/warrens/bosses/vvulf/vvulf";
import {
  defaultBossSlotPlacementHook,
  defaultFaceTheThreatEmbarkHook,
} from "../../../core/bosses/boss-hooks";
import { getBossScript, registerBossScript } from "../../../core/bosses/registry";
import { DEFAULT_BOSS_BATTLE_RULES } from "../../../core/bosses/rules";
import type { BossScriptDefinition } from "../../../core/bosses/types";
import type { MonsterCardView } from "../../../shared/core/monster-skill";
import { VVULF_I_SCRIPT_ID, VVULF_II_SCRIPT_ID, VVULF_III_SCRIPT_ID } from "./vvulf-i-threat";

function buildVvulfCombatCatalog(
  face: (
    typeof vvulfIContent.faces | typeof vvulfIIContent.faces | typeof vvulfIIIContent.faces
  )[0],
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

export function buildVvulfIICombatCatalog() {
  return buildVvulfCombatCatalog(vvulfIIContent.faces[0], VVULF_II_ATTACKS);
}

export function buildVvulfIIICombatCatalog() {
  return buildVvulfCombatCatalog(vvulfIIIContent.faces[0], VVULF_III_ATTACKS);
}

function vvulfBossScript(
  id: BossScriptDefinition["id"],
  displayName: string,
  content: typeof vvulfIContent | typeof vvulfIIContent | typeof vvulfIIIContent,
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

export const vvulfIBossScript = vvulfBossScript(
  VVULF_I_SCRIPT_ID,
  "Brigand Vvulf I",
  vvulfIContent,
);
export const vvulfIIBossScript = vvulfBossScript(
  VVULF_II_SCRIPT_ID,
  "Brigand Vvulf II",
  vvulfIIContent,
);

export const vvulfIIIBossScript = vvulfBossScript(
  VVULF_III_SCRIPT_ID,
  "Brigand Vvulf III",
  vvulfIIIContent,
);

export function ensureVvulfBossScriptsRegistered(): void {
  for (const script of [vvulfIBossScript, vvulfIIBossScript, vvulfIIIBossScript]) {
    if (!getBossScript(script.id)) registerBossScript(script);
  }
}
