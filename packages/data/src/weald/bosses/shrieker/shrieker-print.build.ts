import type { WealdShriekerContent } from "./shrieker";
import { projectShriekerEffect } from "./shrieker";
import type { z } from "zod";
import type { wealdShriekerHigherContentSchema } from "./shrieker-higher";
import type { RawFile } from "../../../shared/extract/raw";
import type { IconLookup } from "../../../shared/icons";
import { monsterLargeCardSchema } from "../../../shared/extract/parsed";
import {
  assertWealdBossPrintText,
  requireWealdBossFace,
  verifyWealdBossAttack,
} from "../../boss-print.build";

type Higher = z.infer<typeof wealdShriekerHigherContentSchema>;

export function verifyWealdShriekerPrint(
  normal: WealdShriekerContent,
  higher: Higher,
  raw: RawFile,
  abilities: RawFile,
  parsed: readonly { id: string }[],
  lookup: IconLookup,
): void {
  for (const card of [normal, ...higher.cards]) {
    for (const face of card.faces) {
      const front = requireWealdBossFace(raw, face.rawId, "front");
      if (face.role === "nest") {
        if (face.skills.length !== 0) throw new Error("Shrieker’s Nest 不能选招");
        assertWealdBossPrintText(front, face.rawId, face.name, `{icon} ${face.life} {icon}`);
        continue;
      }
      const matches = parsed.filter(({ id }) => id === face.rawId);
      const printed = monsterLargeCardSchema.parse(matches[0]);
      if (
        matches.length !== 1 ||
        printed.hp !== face.life ||
        printed.name !== face.name ||
        printed.level !== face.level ||
        printed.skills.length !== face.skills.length
      )
        throw new Error(`Shrieker 卡面漂移：${face.rawId}`);
      for (const skill of face.skills) {
        const matches = printed.skills.filter(({ slot }) => slot === skill.slot);
        if (matches.length !== 1)
          throw new Error(`Shrieker 技能位置漂移：${face.rawId} / ${skill.slot}`);
        const effects = skill.effects.map(projectShriekerEffect);
        verifyWealdBossAttack(
          front,
          matches[0]!,
          {
            ruling: "R-261",
            cardId: face.rawId,
            slot: skill.slot,
            name: skill.name,
            target: skill.target === "closest" ? "Closest" : "Crowded",
            range: skill.range,
            targets: skill.maxTargets,
            crit: skill.crit,
            criticalDamage: skill.critDamage,
            acc: skill.accuracy,
            damage: skill.damage,
            effects,
          },
          lookup,
        );
      }
    }
    const rule = card.abilities;
    requireWealdBossFace(abilities, rule.descriptionCardId, "front");
    const front = requireWealdBossFace(abilities, rule.combatCardId, "front");
    const back = requireWealdBossFace(abilities, rule.combatCardId, "back");
    const call = card.faces[0].skills.find((skill) => skill.name === "Call the Murder");
    const push = call?.effects.find((effect) => effect.kind === "selfPush");
    if (!push || !("distance" in push)) throw new Error("Call the Murder 缺少印刷 Push");
    assertWealdBossPrintText(
      front,
      rule.combatCardId,
      `ACTIONS / Round: ${rule.actionsPerRound}`,
      "only the Shrieker may enter the area where it is located",
      `will fly in its Area instead of {icon} Push ${push.distance}. When it does so, it {icon} {icon} ${rule.callTheMurder.printedHeal}`,
    );
    const { dungeon, hamlet } = rule.threats;
    if ("trigger" in dungeon && "trigger" in hamlet) {
      assertWealdBossPrintText(
        back,
        rule.combatCardId,
        dungeon.name,
        hamlet.name,
        "choose and discard one from your pool",
        "select one from the reserve and discard it",
      );
    } else if ("mode" in dungeon && "mode" in hamlet) {
      if (dungeon.mode === "skipRoll") {
        assertWealdBossPrintText(
          back,
          rule.combatCardId,
          "When you would gain a Provision in the Dungeon, ignore it",
        );
      } else {
        const count = ["zero", "one", "two", "three"][dungeon.discardCount];
        assertWealdBossPrintText(
          back,
          rule.combatCardId,
          `choose and discard ${count} from your pool`,
        );
      }
      if (hamlet.mode === "discardReserve") {
        const count = ["zero", "one", "two", "three"][hamlet.discardCount];
        assertWealdBossPrintText(
          back,
          rule.combatCardId,
          `select ${count} from the reserve and discard them`,
        );
      } else {
        assertWealdBossPrintText(
          back,
          rule.combatCardId,
          `Each Hero rolls -${hamlet.reductionPerHero} {icon}`,
        );
      }
    }
  }
}
