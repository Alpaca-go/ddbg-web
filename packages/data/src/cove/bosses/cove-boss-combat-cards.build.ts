import type { RawFile } from "../../shared/extract/raw";
import {
  COVE_BOSS_LARGE_FRONT,
  COVE_BOSS_MEDIUM_FRONT,
  COVE_BOSS_COMBAT_READY_IDS,
  coveBossCombatCardManifest,
  coveBossCombatCardsSchema,
} from "./cove-boss-combat-cards";

const PENDING_CATALOG = "Q-186：Cove Boss 战斗／召唤卡未核准，不得进入 I 级普通怪物牌堆";
const PENDING_SHAMBLER =
  "Q-186：speed 未录入；抗性未收录图标；summon/life/buff−1 运行时；开战站位 hold";
const PENDING_SIREN =
  "Song of Desire 魅惑 hold；召唤姿态语义待 #845 / 图标；Luring Tunes / Songs in the Dark 威胁被动 partial";
const PENDING_DROWNED_CREW =
  "All Hands On Deck 召唤姿态 hold；Merry/Haunted/Eldritch Shanties 与 Repay 威胁被动 stub";

function printedName(lines: readonly string[]) {
  const raw = lines[0] ?? "";
  return raw.replace(/\{icon:[^}]+\}/g, "").trim();
}

function printedType(lines: readonly string[]) {
  return lines.find((line) => line.includes(" - ")) ?? "";
}

function requireMonsterCard(raw: RawFile, id: string, sourceFile: string) {
  const matches = raw.cards.filter((card) => card.id === id);
  if (matches.length !== 1 || matches[0]?.source_set !== "extension")
    throw new Error(`Cove Boss 战斗卡漂移：${id}`);
  const card = matches[0];
  const front = card.faces.front;
  if (front.file !== sourceFile) throw new Error(`Cove Boss 战斗卡来源漂移：${id}`);
  return card;
}

/** Boss 大型卡与专属召唤物：仅登记印刷身份与正文，不接 parsed 技能核准。 */
export function buildCoveBossCombatCards(mediumRaw: RawFile, largeRaw: RawFile) {
  if (mediumRaw.category !== "monster_medium" || largeRaw.category !== "monster_large")
    throw new Error("Cove Boss 战斗卡来源类别不符");

  return coveBossCombatCardsSchema.parse({
    schema: "ddbg-cove-boss-combat-cards-v1",
    textOnly: true,
    cards: coveBossCombatCardManifest.map((entry) => {
      const sourceFile = entry.size === "large" ? COVE_BOSS_LARGE_FRONT : COVE_BOSS_MEDIUM_FRONT;
      const raw = entry.size === "large" ? largeRaw : mediumRaw;
      const card = requireMonsterCard(raw, entry.id, sourceFile);
      const frontLines = card.faces.front.lines.map((line) => line.text);
      const name = printedName(frontLines);
      if (name !== entry.name)
        throw new Error(`Cove Boss 战斗卡名称漂移：${entry.id}（印刷「${name}」）`);
      const roman = ["I", "II", "III"][entry.level - 1] ?? "";
      const romanOk =
        entry.role === "summon" || (roman && frontLines.some((line) => line.includes(roman)));
      if (!romanOk) throw new Error(`Cove Boss 战斗卡等级漂移：${entry.id}`);

      return {
        id: entry.id,
        bossId: entry.bossId,
        name: entry.name,
        level: entry.level,
        size: entry.size,
        role: entry.role,
        ...("roomId" in entry ? { roomId: entry.roomId } : {}),
        printedType: printedType(frontLines),
        sourcePage: card.faces.front.page,
        sourceFile,
        printedLines: frontLines,
        boss: true as const,
        poolEligible: false as const,
        combatReady: (COVE_BOSS_COMBAT_READY_IDS as readonly string[]).includes(entry.id),
        textOnly: !(COVE_BOSS_COMBAT_READY_IDS as readonly string[]).includes(entry.id),
        pendingReview: (COVE_BOSS_COMBAT_READY_IDS as readonly string[]).includes(entry.id)
          ? entry.bossId === "shambler"
            ? [PENDING_SHAMBLER]
            : entry.bossId === "drowned_crew"
              ? [PENDING_DROWNED_CREW]
              : [PENDING_SIREN]
          : [PENDING_CATALOG],
      };
    }),
  });
}
