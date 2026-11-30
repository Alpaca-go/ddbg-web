import type { WealdHagContent } from "./hag";
import type { z } from "zod";
import type { wealdHagHigherContentSchema } from "./hag-higher";
import type { RawFile } from "../../../shared/extract/raw";
import type { IconLookup } from "../../../shared/icons";
import { monsterLargeCardSchema } from "../../../shared/extract/parsed";
import type { MonsterEffectPlan } from "../../../core/monsters/monster-effects";
import { wealdMonsterEffectLine } from "../../monsters/monster-effect-line";
import {
  assertWealdBossPrintText,
  requireWealdBossFace,
  verifyWealdBossAttack,
} from "../../boss-print.build";

type Higher = z.infer<typeof wealdHagHigherContentSchema>;

export function verifyWealdHagPrint(
  normal: WealdHagContent,
  higher: Higher,
  raw: RawFile,
  abilities: RawFile,
  parsed: readonly { id: string }[],
  lookup: IconLookup,
): void {
  for (const card of [normal, ...higher.cards]) {
    for (const face of card.faces) {
      const source = requireWealdBossFace(raw, face.rawId, face.face);
      if (face.role === "empty") {
        if (face.skills.length !== 0) throw new Error("Hag 空锅不能选招");
        assertWealdBossPrintText(source, face.rawId, face.name, "{icon} " + face.life);
        continue;
      }
      if (face.role === "full") {
        const [boil] = face.skills;
        const [stress] = boil?.effects ?? [];
        if (!boil || stress?.kind !== "stress") throw new Error("Hag Boil 缺少核准技能");
        assertWealdBossPrintText(
          source,
          face.rawId,
          face.name,
          "{icon} " + face.life + " Crit",
          `{icon} Closest${boil.range} {icon}`,
          `{icon} ${boil.slot} ${boil.name}`,
          `Crit ${boil.crit} {icon} ${boil.critDamage} Acc ${boil.accuracy} {icon} ${boil.damage}`,
          `{icon} {icon} +${stress.amount}`,
        );
        continue;
      }
      const matches = parsed.filter(({ id }) => id === face.rawId);
      const printed = monsterLargeCardSchema.parse(matches[0]);
      if (
        matches.length !== 1 ||
        printed.name !== face.name ||
        printed.hp !== face.life ||
        printed.level !== face.level ||
        printed.skills.length !== face.skills.length
      )
        throw new Error(`Hag 战斗卡面漂移：${face.rawId}`);
      for (const skill of face.skills) {
        const matches = printed.skills.filter(({ slot }) => slot === skill.slot);
        if (matches.length !== 1)
          throw new Error(`Hag 技能位置漂移：${face.rawId} / ${skill.slot}`);
        const effects: MonsterEffectPlan["effects"] = [];
        for (const effect of skill.effects) {
          if (effect.kind === "selfPull")
            effects.push({
              type: "shuffle",
              scope: "self",
              distance: effect.distance,
              direction: "pull",
            });
          else if (effect.kind === "debuff")
            effects.push({
              type: "status",
              scope: "target",
              kind: "debuff",
              duration: effect.duration,
            });
          else if (effect.kind === "stress")
            effects.push({ type: "stress", scope: "target", amount: effect.amount });
        }
        const rule: Parameters<typeof verifyWealdBossAttack>[2] = {
          ruling: "R-254" as const,
          cardId: face.rawId,
          slot: skill.slot,
          name: skill.name,
          target: ({ closest: "Closest", crowded: "Crowded", furthest: "Furthest" } as const)[
            skill.target
          ],
          range: skill.range,
          targets: skill.maxTargets,
          acc: skill.accuracy,
          effects,
          ...(skill.crit === null ? {} : { crit: skill.crit }),
          ...(skill.critDamage === null ? {} : { criticalDamage: skill.critDamage }),
          ...(skill.damage === null ? {} : { damage: skill.damage }),
        };
        const capture = skill.effects.some(({ kind }) => kind === "putInCauldron")
          ? "{target_effects}Put in the Cauldron"
          : "";
        verifyWealdBossAttack(source, matches[0]!, rule, lookup, {
          effect: (wealdMonsterEffectLine(rule) + capture).replace(/\s+/g, ""),
          // Q-192 仅 Hag I 的现行 R-254 审阅表是三目标。
          ...(face.level === 1 && skill.slot === 2 ? { targets: 4 } : {}),
        });
      }
    }
    const { abilities: rule } = card;
    const pot = requireWealdBossFace(abilities, rule.cauldronCardId, "front");
    const hag = requireWealdBossFace(abilities, rule.hagCardId, "front");
    const threat = requireWealdBossFace(abilities, rule.hagCardId, "back");
    const stress =
      "potionStress" in rule.threats.dungeon
        ? rule.threats.dungeon.potionStress
        : rule.threats.dungeon.stressPerUse;
    assertWealdBossPrintText(
      hag,
      rule.hagCardId,
      `ACTIONS / Round: ${rule.hagActionsPerRound}`,
      "if no Hero is in the Cauldron",
      "she will use the Into the Pot! Skill and a second one after that",
    );
    assertWealdBossPrintText(
      pot,
      rule.cauldronCardId,
      "Something’s Cooking",
      "move or be {icon}",
      "place that Hero in an adjacent Area",
      "removing all Wounds from it.",
    );
    assertWealdBossPrintText(
      threat,
      rule.hagCardId,
      rule.threats.dungeon.name,
      rule.threats.hamlet.name,
      `they suffer {icon} +${stress}`,
      `The Sanitarium heals ${rule.threats.hamlet.sanitariumHealingReduction} less Life`,
    );
    requireWealdBossFace(abilities, rule.descriptionCardId, "front");
  }
}
