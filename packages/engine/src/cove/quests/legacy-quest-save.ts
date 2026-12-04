import type { QuestStart } from "../../../../data/src/shared/quest-save";
import type { GameState } from "../../shared/core/command";
import { legacyCoveCurioCard } from "../curios/legacy-curio";
import {
  COVE_LEVEL_ONE_COMBAT_CARD_IDS,
  COVE_LEVEL_TWO_COMBAT_CARD_IDS,
  COVE_SQUIFFY_GHAST_CARD_ID,
} from "../../../../data/src/cove/monsters/monster-pool";
import { legacyCoveMonster } from "../monsters/embark-monster-catalog";
import { matchesLegacyCoveDistributionSource } from "../../../../data/src/cove/quests/quest-cards";

export function legacyCoveMonsterSnapshot(game: GameState, saved: unknown): GameState | undefined {
  const oldCards = (saved as GameState | null)?.dungeon?.battleCatalog?.monsters;
  if (!Array.isArray(oldCards)) return undefined;
  const d = game.dungeon;
  const pool = d?.monsterPool;
  const catalog = d?.battleCatalog;
  const ids =
    pool?.coveSourceVersion === undefined
      ? COVE_LEVEL_ONE_COMBAT_CARD_IDS
      : [...COVE_LEVEL_TWO_COMBAT_CARD_IDS, COVE_SQUIFFY_GHAST_CARD_ID];
  if (!d || pool?.location !== "cove" || !pool.coveInstances || !catalog) return undefined;
  const placeholders = new Map(
    catalog.monsters.flatMap((card) =>
      ids.includes(card.id) &&
      "skills" in card &&
      !card.verification.unverified &&
      oldCards.some((old) => old?.id === card.id && old.verification?.unverified === true)
        ? [[card.id, legacyCoveMonster(card)] as const]
        : [],
    ),
  );
  if (
    !placeholders.size ||
    game.battle?.entities.some((entity) => placeholders.has(entity.monsterCardId ?? ""))
  )
    return undefined;
  return {
    ...game,
    dungeon: {
      ...d,
      battleCatalog: {
        ...catalog,
        monsters: catalog.monsters.map((card) => placeholders.get(card.id) ?? card),
      },
      monsterPool: {
        ...pool,
        coveInstances: pool.coveInstances.map((entry) =>
          placeholders.has(entry.cardId) ? { ...entry, combatReady: false } : entry,
        ),
      },
    },
    ...(game.battle?.monsters
      ? {
          battle: {
            ...game.battle,
            monsters: game.battle.monsters.map((card) => placeholders.get(card.id) ?? card),
          },
        }
      : {}),
  };
}

export function legacyCoveCurioRangeInvalid(start: QuestStart, commandCount: number): boolean {
  const legacyCount = start.legacyCoveCurioCommandCount;
  return (
    legacyCount !== undefined &&
    (legacyCount > commandCount || !start.contentPacks?.includes("cove"))
  );
}

function hasHistoricalCoveCurioHold(snapshot: unknown): boolean {
  const curio = (snapshot as GameState | null)?.dungeon?.curio;
  const active = curio?.active;
  if (
    typeof active?.cardId !== "string" ||
    !active.cardId.startsWith("curio:cove:") ||
    typeof active.blockedReason !== "string" ||
    !active.blockedReason.includes("（R-048 / Q-60 停点模板）") ||
    !Array.isArray(curio?.cards)
  )
    return false;
  const card = curio.cards.find((card) => card?.id === active.cardId);
  return (
    Array.isArray(card?.rows) &&
    card.rows.some((row: { effect?: unknown } | null) => row?.effect === null)
  );
}

export function legacyCoveQuestStart(start: QuestStart, commandCount: number, snapshot: unknown) {
  return start.legacyCoveCurioCommandCount === undefined &&
    start.contentPacks?.includes("cove") &&
    commandCount > 0 &&
    hasHistoricalCoveCurioHold(snapshot)
    ? { ...start, legacyCoveCurioCommandCount: commandCount }
    : start;
}

export function prepareLegacyCoveCurioReplay(game: GameState, start: QuestStart, index: number) {
  if (index >= (start.legacyCoveCurioCommandCount ?? 0)) return game;
  const dungeon = game.dungeon;
  const curio = dungeon?.curio;
  const activeCard = curio?.cards.find((card) => card.id === curio.active?.cardId);
  if (!dungeon || !curio || !activeCard?.id.startsWith("curio:cove:")) return game;
  const cards = curio.cards.map((card) => (card === activeCard ? legacyCoveCurioCard(card) : card));
  return { ...game, dungeon: { ...dungeon, curio: { ...curio, cards } } };
}

export function restoreLegacyCoveCurioReplay(
  original: GameState,
  prepared: GameState,
  replayed: GameState,
): GameState {
  if (prepared === original) return replayed;
  const originalCurio = original.dungeon?.curio;
  const dungeon = replayed.dungeon;
  if (!originalCurio || !dungeon?.curio || dungeon.curio.cards !== prepared.dungeon?.curio?.cards)
    return replayed;
  // 旧口径只用于历史命令；实际读出的目录仍来自当前程序。
  return {
    ...replayed,
    dungeon: { ...dungeon, curio: { ...dungeon.curio, cards: originalCurio.cards } },
  };
}

/** Cove p005 旧待选含印刷指纹，只更新该提示文本。 */
function upgradeCoveProvisionPrompt(snapshot: unknown): unknown {
  const state = snapshot as GameState | null;
  const dungeon = state?.dungeon;
  const pending = dungeon?.pending;
  if (
    typeof pending?.id !== "string" ||
    !pending.id.startsWith("cove-provision-flip:") ||
    typeof pending.prompt !== "string"
  )
    return snapshot;
  const prompt = pending.prompt.replace(
    /^(Purify the Eldritch Signs：可将任意补给翻为 Potion)（瓶形 [0-9a-f]{10}）$/u,
    "$1",
  );
  return { ...state, dungeon: { ...dungeon, pending: { ...pending, prompt } } };
}

function upgradeCoveDistributionSource(snapshot: unknown, restored: GameState): unknown {
  const state = snapshot as GameState | null;
  const dungeon = state?.dungeon;
  const saved = dungeon?.questDistribution;
  const current = restored.dungeon?.questDistribution;
  if (
    !current ||
    saved?.questId !== current.questId ||
    !matchesLegacyCoveDistributionSource(current.questId, saved.source, current.source)
  )
    return snapshot;
  return {
    ...state,
    dungeon: { ...dungeon, questDistribution: { ...saved, source: current.source } },
  };
}

export function upgradeLegacyCoveQuestSnapshot(snapshot: unknown, restored: GameState): unknown {
  return upgradeCoveDistributionSource(upgradeCoveProvisionPrompt(snapshot), restored);
}
