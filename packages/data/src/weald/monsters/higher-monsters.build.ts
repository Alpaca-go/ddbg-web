import { z } from "zod";
import rules from "./higher-monster-rules.json";
import { wealdHigherMonsterRulesSchema, wealdHigherMonstersSchema } from "./higher-monsters";
import { matchesMonsterPrintIcon, verifyWealdAttackPrint } from "./monster-print.build";
import { wealdMonsterEffectLine } from "./monster-effect-line";
import { monsterLargeCardSchema, monsterMediumCardSchema } from "../../shared/extract/parsed";
import type { RawFile } from "../../shared/extract/raw";
import { printedLabels, unlabeledNumbers } from "../../shared/card-normalization";
import type { IconLookup } from "../../shared/icons";
import { resolveLines } from "../../shared/icons";

const parsedDeckSchema = z.object({
  source: z.string(),
  cards: z.array(z.looseObject({ id: z.string() })),
});
type CardRule = z.infer<typeof wealdHigherMonsterRulesSchema>["cards"][number];

function readSource(
  raw: RawFile,
  parsedInput: unknown,
  category: "monster_medium" | "monster_large",
) {
  const parsed = parsedDeckSchema.parse(parsedInput);
  if (raw.category !== category || parsed.source !== `raw/extension/weald/${category}.json`)
    throw new Error(`Weald R-263 ${category} 目录来源不符`);
  const stem =
    category === "monster_large"
      ? "DD_EN_WEALD_CARDS_140x140_monster_large"
      : "DD_EN_WEALD_CARDS_70_120_monsters_medium";
  return (identity: Pick<CardRule, "id" | "pages">) => {
    const printed = raw.cards.filter((card) => card.id === identity.id);
    const extracted = parsed.cards.filter((card) => card.id === identity.id);
    const front = printed[0]?.faces.front;
    if (
      printed.length !== 1 ||
      extracted.length !== 1 ||
      !front ||
      front.file !== `DARKEST_DUNGEON_PRINT_EN_WAVE 2/MG_DD_06_EN_WEALD/${stem}_FRONT.pdf` ||
      front.page !== identity.pages[0] ||
      printed[0]?.source_set !== "extension" ||
      JSON.stringify(printed[0]?.pages) !== JSON.stringify(identity.pages)
    )
      throw new Error(`Weald R-263 印刷来源漂移：${identity.id}`);
    return { front, extracted: extracted[0] };
  };
}

export function buildWealdHigherMonsters(input: {
  largeRaw: RawFile;
  mediumRaw: RawFile;
  largeParsed: unknown;
  mediumParsed: unknown;
  lookup: IconLookup;
}) {
  const approved = wealdHigherMonsterRulesSchema.parse(rules);
  const medium = readSource(input.mediumRaw, input.mediumParsed, "monster_medium");
  const large = readSource(input.largeRaw, input.largeParsed, "monster_large");
  const cards = approved.cards.map((card) => {
    const isLarge = card.stanceSlots === 2;
    const printed = (isLarge ? large : medium)(card);
    const parsed = (isLarge ? monsterLargeCardSchema : monsterMediumCardSchema).parse(
      printed.extracted,
    );
    if (
      !("skills" in parsed) ||
      parsed.name !== card.name ||
      parsed.level !== card.level ||
      parsed.hp !== card.life ||
      parsed.header_unlabeled_numbers.length !== 1 ||
      Number(parsed.header_unlabeled_numbers[0]?.text) !== card.dodge ||
      JSON.stringify(parsed.pages) !== JSON.stringify(card.pages) ||
      JSON.stringify(parsed.type_position_tags) !== JSON.stringify(card.type_position_tags) ||
      parsed.issues.length !== 0 ||
      parsed.skills.length !== card.skills.length ||
      new Set(parsed.skills.map(({ slot }) => slot)).size !== card.skills.length
    )
      throw new Error(`Weald R-263 战斗卡属性漂移：${card.id}`);

    if (isLarge) {
      const [page] = card.entityPages;
      const ref = medium({
        id: `monster_medium:weald:p${String(page).padStart(3, "0")}`,
        pages: card.entityPages,
      });
      const reference = monsterMediumCardSchema.parse(ref.extracted);
      if (
        !("card_kind" in reference) ||
        reference.name !== card.name ||
        reference.level !== card.level ||
        JSON.stringify(reference.pages) !== JSON.stringify(card.entityPages)
      )
        throw new Error(`Weald R-263 大型怪物实体参考漂移：${card.id}`);
    } else if (JSON.stringify(card.entityPages) !== JSON.stringify(card.pages)) {
      throw new Error(`Weald R-263 中型副本页漂移：${card.id}`);
    }

    const placements = printed.front.icons.filter((icon) => !icon.decor);
    const speed = placements.filter(({ bbox: [x, y] }) =>
      isLarge ? x > 124 && y > 59 && y < 73 : x > 55 && y >= 15 && y < 30,
    ).length;
    // Giant 抗性区的第三枚在第二排，按图像先分排再从左到右。
    const defences = (left: number, right: number) =>
      placements
        .filter(
          ({ bbox: [x1, y1, x2, y2] }) =>
            x1 >= left &&
            x2 <= right &&
            (y1 + y2) / 2 >= 33 &&
            (y1 + y2) / 2 <= (isLarge ? 45 : 39),
        )
        .sort((a, b) => {
          const row = (entry: typeof a) => ((entry.bbox[1] + entry.bbox[3]) / 2 >= 40 ? 1 : 0);
          return row(a) - row(b) || a.bbox[0] - b.bbox[0];
        });
    const matchesDefences = (
      icons: ReturnType<typeof defences>,
      fingerprints: string[],
      keys: string[],
    ) =>
      icons.length === keys.length &&
      fingerprints.length === keys.length &&
      icons.every(
        ({ iconId }, index) =>
          fingerprints.includes(iconId) &&
          matchesMonsterPrintIcon(input.lookup.resolve(iconId), `${keys[index]}_resist`),
      );
    if (
      speed !== card.speed ||
      !matchesDefences(defences(5, 18), parsed.resistances_icons, card.resistances) ||
      !matchesDefences(defences(21, 33), parsed.immunities_icons, card.immunities)
    )
      throw new Error(`Weald R-263 速度或防御栏漂移：${card.id}`);

    return {
      ...card,
      skills: card.skills.map(({ effects, ...skill }) => {
        const source = parsed.skills.find(({ slot }) => slot === skill.slot);
        if (!source) throw new Error(`Weald R-263 缺少技能：${card.id} / ${skill.slot}`);
        const [left, top, right, bottom] = source.block_bbox;
        const rowIcons = new Set(
          placements
            .filter(({ bbox: [x1, y1, x2, y2] }) => {
              const x = (x1 + x2) / 2;
              const y = (y1 + y2) / 2;
              return x >= left && x <= right && y >= top && y <= bottom;
            })
            .map(({ iconId }) => iconId),
        );
        const reasons = new Set<string>();
        const [crit, criticalDamage, acc, damage] = skill.damage;
        const rule = {
          ...skill,
          ruling: "R-263" as const,
          cardId: card.id,
          crit,
          criticalDamage,
          acc,
          damage,
          effects,
        };
        verifyWealdAttackPrint(
          {
            name: source.name,
            target: source.target ?? null,
            printed_labels: printedLabels(source),
            unlabeled_numbers: unlabeledNumbers(source, input.lookup, reasons),
            lines: resolveLines(source.lines_raw, input.lookup, reasons),
            effect_lines: resolveLines(source.effect_lines_raw, input.lookup, reasons),
          },
          rule,
          rowIcons,
        );
        return {
          ...skill,
          plan: { source: "print_front", signatures: [wealdMonsterEffectLine(rule)], effects },
        };
      }),
    };
  });
  return wealdHigherMonstersSchema.parse({
    ...approved,
    schema: "ddbg-weald-higher-monsters-v1",
    cards,
  });
}
