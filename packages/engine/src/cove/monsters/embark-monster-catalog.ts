import {
  normalizedMonsterLargeFileSchema,
  normalizedMonsterMediumFileSchema,
} from "../../../../data/src/shared/schema";
import {
  COVE_HIGHER_MONSTER_IDENTITIES,
  COVE_LEVEL_ONE_MONSTER_IDENTITIES,
} from "../../../../data/src/cove/monsters/monsters.build";
import medium from "../../../../data/normalized/extension/cove/monster_medium.json";
import mediumHigher from "../../../../data/normalized/extension/cove/monster_medium_higher.json";
import largeHigher from "../../../../data/normalized/extension/cove/monster_large_higher.json";
import type { MonsterCardView } from "../../shared/core/monster-skill";
import type { SkillSegment } from "../../core/heroes/hero-skill";
import { COVE_LEVEL_ONE_COMBAT_CARD_IDS } from "../../../../data/src/cove/monsters/monster-pool";

type CoveEmbarkMonster = MonsterCardView & {
  readonly name: string;
  readonly level: number;
  readonly dodge: number;
  readonly stanceSlots: 1;
};

const confirmedIcon = (key: string) => ({ key, naming: "confirmed" as const });
const icon = (key: string): SkillSegment => ({ type: "icon", icon: confirmedIcon(key) });
const text = (text: string): SkillSegment => ({ type: "text", text });

/** 旧 Cove 出征存档的身份占位投影。 */
export function legacyCoveLevelOneMonster(
  card: Pick<MonsterCardView, "id" | "type_position_tags"> & { readonly name: string },
): CoveEmbarkMonster {
  return {
    id: card.id,
    name: card.name,
    level: 1,
    life: 1,
    dodge: 0,
    speed: 0,
    stanceSlots: 1,
    type_position_tags: [...(card.type_position_tags ?? [])],
    stanceGroups: [],
    resistances: [],
    immunities: [],
    skills: [],
    verification: { unverified: true },
  };
}

/** 只投影普通出征已核准的战斗面；其余卡保留身份停点。 */
export function buildCoveEmbarkMonsterCatalog(): CoveEmbarkMonster[] {
  const file = normalizedMonsterMediumFileSchema.parse(medium);
  if (
    file.sources.raw !== "extract/extension/cove/raw/monster_medium.json" ||
    file.sources.parsed !== "extract/extension/cove/parsed/monster_medium.json"
  )
    throw new Error("Cove 出征怪物目录来源不符");
  return COVE_LEVEL_ONE_MONSTER_IDENTITIES.map((identity) => {
    const source = file.cards.find((card) => card.id === identity.id);
    if (!source || source.level !== 1) throw new Error(`Cove 出征目录缺卡：${identity.id}`);
    const base = {
      id: identity.id,
      name: identity.name,
      level: 1,
      dodge: 0,
      stanceSlots: 1 as const,
      type_position_tags: [...source.type_position_tags],
      life: 1,
      skills: [],
      verification: { unverified: true },
    };
    if (!COVE_LEVEL_ONE_COMBAT_CARD_IDS.includes(identity.id))
      return legacyCoveLevelOneMonster(base);

    const profile = "skills" in source ? source.rules?.coveProfile : undefined;
    if (
      !profile ||
      profile.cardId !== identity.id ||
      profile.level !== 1 ||
      !("skills" in source) ||
      source.skills.length < 1 ||
      new Set(source.skills.map((skill) => skill.slot)).size !== source.skills.length ||
      source.skills.some(
        (skill) =>
          !skill.rules?.coveAttack ||
          skill.rules.coveAttack.cardId !== identity.id ||
          skill.rules.coveAttack.slot !== skill.slot ||
          skill.effect_lines.length > 0 !== Boolean(skill.rules.coveAttack.effects?.length),
      )
    )
      throw new Error(`Cove 缺少已核准战斗字段：${identity.id}`);
    return {
      ...base,
      life: profile.life,
      speed: profile.speed,
      dodge: profile.dodge,
      stanceGroups: profile.stanceGroups,
      ...(profile.innateProtection === undefined
        ? {}
        : { innateProtection: profile.innateProtection }),
      ...(profile.shuffleResist ? { rules: { shuffleResist: true } } : {}),
      resistances: profile.resistances.map((key) => ({
        key: `${key}_resist`,
        naming: "confirmed",
      })),
      immunities: profile.immunities.map((key) => ({ key: `${key}_resist`, naming: "confirmed" })),
      skills: source.skills.map((skill) => {
        const attack = skill.rules!.coveAttack!;
        const { crit, criticalDamage, acc, damage, range, targets } = attack;
        if (attack.shuffle || skill.target !== attack.target)
          throw new Error(`Cove 普通攻击字段不完整：${identity.id} / ${skill.slot}`);
        const self = attack.target === "Self";
        const rangeIcon = confirmedIcon("range");
        const effects = attack.effects;
        const effectLines: SkillSegment[][] = [];
        if (effects?.length) {
          const line = self ? [icon("self_effects"), text("Self")] : [icon("target_effects")];
          for (const [index, effect] of effects.entries()) {
            if (index) line.push(text(","));
            if (effect.type === "status" && effect.scope === (self ? "self" : "target")) {
              if (effect.amount !== undefined) line.push(text(String(effect.amount)));
              line.push(icon(effect.kind), text(`${effect.duration}t`));
            } else if (effect.type === "disease" && !self) {
              line.push(icon("disease"));
            } else {
              throw new Error(`Cove 普通攻击含未接线效果：${identity.id} / ${skill.slot}`);
            }
          }
          effectLines.push(line);
        }
        const effectPlan = effects?.length
          ? {
              effects: {
                source: "print_front" as const,
                effects,
                signatures: effectLines.map((line) =>
                  line.map((s) => (s.type === "text" ? s.text : `{${s.icon.key}}`)).join(""),
                ),
              },
            }
          : {};
        const base = {
          slot: skill.slot,
          name: attack.name,
          target: attack.target,
          effect_lines: effectLines,
          rules: effectPlan,
        };
        if (self)
          return {
            ...base,
            printed_labels: [],
            unlabeled_numbers: [],
            lines: [
              [icon("skill_number"), text(`${skill.slot} ${attack.name} Self`)],
              ...effectLines,
            ],
          };
        if (
          crit === undefined ||
          criticalDamage === undefined ||
          acc === undefined ||
          damage === undefined ||
          range === undefined ||
          targets === undefined
        )
          throw new Error(`Cove 普通攻击字段不完整：${identity.id} / ${skill.slot}`);
        const lines: SkillSegment[][] = [
          [
            { type: "icon", icon: confirmedIcon("damage") },
            { type: "icon", icon: rangeIcon },
            { type: "text", text: String(range) },
            ...Array.from({ length: targets }, () => ({
              type: "icon" as const,
              icon: confirmedIcon("target_hero"),
            })),
          ],
        ];
        return {
          ...base,
          printed_labels: [
            { label: "Crit", value: crit },
            { label: "Acc", value: acc },
          ],
          unlabeled_numbers: [
            { numeric: criticalDamage, anchor: { type: "printed_label" as const, label: "Crit" } },
            { numeric: damage, anchor: { type: "printed_label" as const, label: "Acc" } },
            {
              numeric: range,
              anchor: { type: "beside_icon" as const, left_icon: rangeIcon, inside_icon: null },
            },
          ],
          lines: [...lines, ...effectLines],
        };
      }),
      verification: { unverified: false },
    };
  });
}

/** Q-186 停点：II／III 身份占位；参考卡不进战斗目录，大型战斗卡入牌堆 cardId。 */
export function buildCoveHigherEmbarkMonsterCatalog(level: 2 | 3): (MonsterCardView & {
  readonly name: string;
  readonly level: number;
  readonly dodge: number;
})[] {
  if (level !== 2 && level !== 3) throw new Error("Cove 高等级出征目录只支持 II／III");
  const medium = normalizedMonsterMediumFileSchema.parse(mediumHigher);
  const large = normalizedMonsterLargeFileSchema.parse(largeHigher);
  const placeholder = (
    id: string,
    name: string,
    cardLevel: number,
    tags: readonly string[],
    stanceSlots: 1 | 2,
  ) => ({
    id,
    name,
    level: cardLevel,
    life: 1,
    dodge: 0,
    speed: 0,
    stanceSlots,
    type_position_tags: [...tags],
    stanceGroups: [],
    resistances: [],
    immunities: [],
    skills: [],
    verification: { unverified: true },
  });
  const combatIds =
    level === 2
      ? (["monster_large:cove:p001", "monster_large:cove:p002"] as const)
      : (["monster_medium:cove:p020"] as const);
  return combatIds.map((id) => {
    const identity = COVE_HIGHER_MONSTER_IDENTITIES.find((entry) => entry.id === id);
    if (!identity || identity.level !== level) throw new Error(`Cove 出征目录缺卡：${id}`);
    const file = id.startsWith("monster_large:") ? large : medium;
    const source = file.cards.find((card) => card.id === id);
    if (!source || source.level !== level) throw new Error(`Cove 出征目录缺卡：${id}`);
    return placeholder(
      id,
      identity.name,
      level,
      source.type_position_tags,
      id.startsWith("monster_large:") ? 2 : 1,
    );
  });
}
