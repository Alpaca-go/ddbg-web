import type { TrinketCard, TrinketFile } from "../../shared/extract/parsed";
import type { RawFile } from "../../shared/extract/raw";
import {
  finishVerification,
  publishIcons,
  publishNonEmptyLines,
  resolveLines,
} from "../../shared/icons";
import type { IconLookup } from "../../shared/icons";
import { ATTACK_TRINKET_RULES, FORTUNATE_ARMLET_ID } from "./attack-trinket-rules";
import { attackTrinketPrintProblem, statusCharmPrintProblem } from "./trinket-print-alignment";
import { STATUS_CHARM_RULES, isStatusCharm } from "./trinket-rules";
import {
  CORE_TRINKET_IDS,
  matchesBracerFrontStance,
  matchesCoreTrinketPrint,
  matchesFortunateArmletPrint,
} from "./trinket-bindings";
import type { NormalizedTrinketFile } from "../../shared/schema";
import { normalizedTrinketFileSchema } from "../../shared/schema";
import {
  DICTIONARY_SOURCE,
  rawIndex,
  requireRaw,
  faceIcons,
  cardStats,
} from "../../shared/card-normalization";

export function buildTrinkets(
  parsed: TrinketFile,
  raw: RawFile,
  lookup: IconLookup,
): NormalizedTrinketFile {
  const rawCards = rawIndex(raw);
  const cards = parsed.cards.map((card) => {
    const printed = requireRaw(rawCards, card.id);
    const reasons = new Set<string>();
    const back = printed.faces.back;
    if (!back) throw new Error(`${card.id} 缺少背面`);
    const half = (source: TrinketCard["upright_half"]) => ({
      name: source.name,
      level: source.level,
      effect_lines: publishNonEmptyLines(resolveLines(source.effect_lines_raw, lookup, reasons)),
      printed_rotation: source.printed_rotation,
    });
    const useStress =
      card.id === FORTUNATE_ARMLET_ID
        ? ATTACK_TRINKET_RULES[FORTUNATE_ARMLET_ID].useStress
        : undefined;
    const normalized = {
      id: card.id,
      pages: card.pages,
      copies: card.copies,
      name: card.name,
      level: card.level,
      back_level: card.back_level,
      upright_half: half(card.upright_half),
      inverted_half: half(card.inverted_half),
      ...(useStress === undefined ? {} : { rules: { useStress } }),
      front_icons: publishIcons(faceIcons(printed.faces.front.icons, lookup, reasons)),
      back_icons: publishIcons(faceIcons(back.icons, lookup, reasons)),
      issues: card.issues,
      verification: finishVerification(reasons),
    };
    const reviewedId = CORE_TRINKET_IDS.find((id) => id === card.id);
    if (
      reviewedId &&
      (!matchesCoreTrinketPrint(normalized, reviewedId) ||
        (reviewedId === "trinket:p013" && !matchesBracerFrontStance(normalized)) ||
        (reviewedId === FORTUNATE_ARMLET_ID && !matchesFortunateArmletPrint(normalized)))
    )
      throw new Error(reviewedId + " 饰品效果规则与已核卡面不符");
    // 引擎读取的攻击 / 状态参数必须与同一份整面签名一致。
    const printProblem = Object.hasOwn(ATTACK_TRINKET_RULES, card.id)
      ? attackTrinketPrintProblem(card.id as keyof typeof ATTACK_TRINKET_RULES)
      : isStatusCharm(card.id)
        ? statusCharmPrintProblem(card.id)
        : null;
    if (printProblem) throw new Error(printProblem);
    return normalized;
  });
  for (const id of [...Object.keys(ATTACK_TRINKET_RULES), ...Object.keys(STATUS_CHARM_RULES)]) {
    if (!cards.some((card) => card.id === id))
      throw new Error(`${id} 已登记攻击 / 状态规则但缺少饰品卡`);
  }
  return normalizedTrinketFileSchema.parse({
    schema: "ddbg-normalized-v2",
    category: "trinket",
    sources: {
      parsed: "extract/corebox/parsed/trinket.json",
      raw: "extract/corebox/raw/trinket.json",
      dictionary: DICTIONARY_SOURCE,
    },
    stats: cardStats(cards),
    cards,
  });
}
