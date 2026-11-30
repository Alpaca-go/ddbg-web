import { CRONE_ATTACKS, CRONE_CARD_ID, readWealdCroneProfile } from "./crone";
import { monsterMediumCardSchema } from "../../shared/extract/parsed";
import { printedLabels, unlabeledNumbers } from "../../shared/card-normalization";
import type { RawCard } from "../../shared/card-normalization";
import type { IconLookup } from "../../shared/icons";
import { resolveLines } from "../../shared/icons";
import { wealdMonsterEffectLine } from "./monster-effect-line";
import { verifyWealdAttackPrint } from "./monster-print.build";

/** R-253：第三招的全局光照印在目标行，与运行时的结算作用域不同。 */
export function verifyCronePrint(raw: RawCard, parsed: unknown, lookup: IconLookup): void {
  const card = monsterMediumCardSchema.parse(parsed);
  const profile = readWealdCroneProfile();
  if (
    raw.id !== CRONE_CARD_ID ||
    raw.faces.front.page !== 15 ||
    !raw.faces.front.file.endsWith(
      "/MG_DD_06_EN_WEALD/DD_EN_WEALD_CARDS_70_120_monsters_medium_FRONT.pdf",
    ) ||
    raw.pages.join() !== "15,16" ||
    card.id !== raw.id ||
    card.pages.join() !== raw.pages.join() ||
    !("skills" in card) ||
    card.hp !== profile.life ||
    card.level !== profile.level ||
    card.name !== profile.name ||
    card.skills.length !== CRONE_ATTACKS.length ||
    card.resistances_icons.length !== profile.resistances.length ||
    card.immunities_icons.length !== 0
  )
    throw new Error("Weald R-253 Crone 印刷来源或属性漂移");
  const frontIcons = new Set(
    raw.faces.front.icons.filter((icon) => !icon.decor).map(({ iconId }) => iconId),
  );
  for (const approved of CRONE_ATTACKS) {
    const matches = card.skills.filter(({ slot }) => slot === approved.slot);
    const source = matches[0];
    if (matches.length !== 1 || !source) throw new Error("Weald R-253 Crone 技能位置漂移");
    const { damage, ...rule } = approved;
    const numbers = damage
      ? { crit: damage[0], criticalDamage: damage[1], acc: damage[2], damage: damage[3] }
      : {};
    const line = wealdMonsterEffectLine(rule).replace("{self_effects}Self{light}", ",{light}");
    const reasons = new Set<string>();
    verifyWealdAttackPrint(
      {
        name: source.name,
        target: source.target ?? null,
        printed_labels: printedLabels(source),
        unlabeled_numbers: unlabeledNumbers(source, lookup, reasons),
        lines: resolveLines(source.lines_raw, lookup, reasons),
        effect_lines: resolveLines(source.effect_lines_raw, lookup, reasons),
      },
      { ...rule, ...numbers, ruling: "R-253" },
      frontIcons,
      { effect: line },
    );
  }
}
