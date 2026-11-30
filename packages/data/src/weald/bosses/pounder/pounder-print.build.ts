import type { WealdPounderContent } from "./pounder";
import type { WealdPounderHigherContent } from "./pounder-higher";
import type { RawFile } from "../../../shared/extract/raw";
import type { IconLookup } from "../../../shared/icons";
import { monsterLargeCardSchema } from "../../../shared/extract/parsed";
import {
  assertWealdBossPrintText,
  requireWealdBossFace,
  verifyWealdBossAttack,
} from "../../boss-print.build";

export function verifyWealdPounderPrint(
  normal: WealdPounderContent,
  higher: WealdPounderHigherContent,
  raw: RawFile,
  abilities: RawFile,
  parsed: readonly { id: string }[],
  lookup: IconLookup,
): void {
  for (const card of [normal, ...higher.cards]) {
    for (const approved of card.faces) {
      const source = requireWealdBossFace(raw, approved.rawId, "front");
      const matches = parsed.filter(({ id }) => id === approved.rawId);
      const printed = monsterLargeCardSchema
        .pick({ name: true, level: true, hp: true, skills: true })
        .strip()
        .parse(matches[0]);
      // Matchman 的解析 Life 误取技能号。直接读右上生命框的文字位置。
      const life = source.spans.filter(({ bbox: [x, y] }) => x > 55 && y > 30 && y < 40);
      if (
        matches.length !== 1 ||
        printed.name !== approved.name ||
        printed.level !== approved.level ||
        life.length !== 1 ||
        Number(life[0]?.t) !== approved.life ||
        printed.skills.length !== 1
      )
        throw new Error(`Pounder 战斗卡面漂移：${approved.rawId}`);
      const { skill } = approved;
      const actual = printed.skills[0]!;
      if (skill.target === "crowded") {
        verifyWealdBossAttack(
          source,
          actual,
          {
            ruling: "R-258",
            cardId: approved.rawId,
            slot: skill.slot,
            name: skill.name,
            target: "Crowded",
            range: skill.range,
            targets: skill.maxTargets,
            crit: skill.crit,
            criticalDamage: skill.critDamage,
            acc: skill.accuracy,
            damage: skill.damage,
            effects: [{ type: "stress", scope: "target", amount: skill.onHitStress }],
          },
          lookup,
          { range: `${skill.minRange}-${skill.range}` },
        );
      } else {
        const header = actual.lines_raw[0]
          ?.replace(/\{icon:[0-9a-f]+\}/g, "{icon}")
          .replace(/\s+/g, "");
        const expected =
          `{icon}${skill.slot}${skill.name}Brigand Pounder{icon}${skill.range}{icon}`.replace(
            /\s+/g,
            "",
          );
        if (
          actual.name !== skill.name ||
          actual.slot !== skill.slot ||
          actual.target !== "Brigand Pounder" ||
          actual.crit !== undefined ||
          actual.acc !== undefined ||
          actual.crit_value !== undefined ||
          actual.acc_value !== undefined ||
          header !== expected ||
          actual.effect_lines_raw.length !== 1
        )
          throw new Error(`Matchman 触发技能印刷漂移：${approved.rawId}`);
        assertWealdBossPrintText(source, approved.rawId, `{icon} Trigger ${skill.triggerSkill}`);
      }
    }
    const rule = card.abilities;
    requireWealdBossFace(abilities, rule.descriptionCardId, "front");
    const front = requireWealdBossFace(abilities, rule.combatCardId, "front");
    const back = requireWealdBossFace(abilities, rule.combatCardId, "back");
    const reinforcement = rule.reinforcements;
    const companions =
      "fusiliers" in reinforcement
        ? `${reinforcement.fusiliers} Brigand Fusiliers`
        : reinforcement.companionLevel === 1
          ? "a Brigand Bloodletter"
          : `${reinforcement.companions} Brigand Raiders`;
    assertWealdBossPrintText(
      front,
      rule.combatCardId,
      `ACTIONS / Round: ${rule.actionsPerRound}`,
      `summon the Brigand Matchman and ${companions}`,
      "if not already in play",
    );
    const { dungeon, hamlet } = rule.threats;
    assertWealdBossPrintText(
      back,
      rule.combatCardId,
      dungeon.name,
      hamlet.name,
      `it gains {icon} ${dungeon.buffDuration}t and {icon} ${dungeon.riposteDuration}t`,
      `they take {icon} ${hamlet.heroDamage}`,
      "If the Caretaker is there, nothing happens.",
    );
  }
}
