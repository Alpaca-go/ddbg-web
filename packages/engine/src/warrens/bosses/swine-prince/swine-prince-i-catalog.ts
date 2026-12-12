import {
  SWINE_PRINCE_I_ATTACKS,
  SWINE_PRINCE_II_ATTACKS,
  SWINE_PRINCE_III_ATTACKS,
  swinePrinceIContent,
} from "../../../../../data/src/warrens/bosses/swine-prince/swine-prince-attacks";
import {
  swinePrinceIIContent,
  swinePrinceIIIContent,
} from "../../../../../data/src/warrens/bosses/swine-prince/swine-prince-higher";
import { monsterStanceGroupsSchema } from "../../../../../data/src/shared/monster-stance";
import type { MonsterCardView, MonsterSkillView } from "../../../shared/core/monster-skill";
import { readWarrensMonsterAttack } from "../../monsters/monster-attack";

/** 核准两张普通战斗面。能力卡触发与正式出征准入另由 Boss 运行时处理。 */
export function buildSwinePrinceICombatCatalog(): readonly MonsterCardView[] {
  return buildSwinePrinceCombatCatalog(swinePrinceIContent.faces, SWINE_PRINCE_I_ATTACKS);
}

export function buildSwinePrinceIICombatCatalog(): readonly MonsterCardView[] {
  return buildSwinePrinceCombatCatalog(swinePrinceIIContent.faces, SWINE_PRINCE_II_ATTACKS);
}

export function buildSwinePrinceIIICombatCatalog(): readonly MonsterCardView[] {
  return buildSwinePrinceCombatCatalog(swinePrinceIIIContent.faces, SWINE_PRINCE_III_ATTACKS);
}

function buildSwinePrinceCombatCatalog(
  faces: typeof swinePrinceIContent.faces,
  attacks: typeof SWINE_PRINCE_I_ATTACKS,
): readonly MonsterCardView[] {
  return faces.map((face) => {
    const card: MonsterCardView & { readonly name: string } = {
      id: face.rawId,
      name: face.name,
      life: face.life,
      speed: face.speed,
      dodge: face.dodge,
      verification: { unverified: false },
      type_position_tags: face.types.map((tag) => {
        if (tag === "beast") return "Beast";
        return tag === "large" ? "Large" : "Small";
      }),
      resistances: face.resistances.map((key) => ({ key, naming: "confirmed" })),
      immunities: face.immunities.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
      stanceGroups: monsterStanceGroupsSchema.parse([
        {
          stances: [...face.skills[0]!.requiredStances],
          rollTable: face.selection.map(({ min, max, slot }) => ({ min, max, skill: slot })),
        },
      ]),
      skills: [],
    };
    const skills = attacks
      .filter((rule) => rule.cardId === face.rawId)
      .map((rule) => {
        const skill: MonsterSkillView = {
          slot: rule.slot,
          name: rule.name,
          target: rule.target,
          printed_labels: [],
          unlabeled_numbers: [],
          effect_lines: [],
          lines: [],
          rules: { warrensAttack: rule },
        };
        const attack = readWarrensMonsterAttack(card, skill);
        if (attack.status === "refused") throw new Error(`${card.id}：${attack.reason}`);
        return {
          ...skill,
          printed_labels: attack.view.printed_labels,
          unlabeled_numbers: attack.view.unlabeled_numbers,
          effect_lines: attack.view.effect_lines,
          lines: [
            ...(attack.view.stats_line ? [attack.view.stats_line] : []),
            ...attack.view.effect_lines,
          ],
        };
      });
    return { ...card, skills };
  });
}
