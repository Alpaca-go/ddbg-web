import { basicQuests, readBasicQuest } from "../../../../data/src/shared/quests/basic-quests";
import { roomCatalogSchema } from "../../../../data/src/core/rooms/room";
import { wealdRoomCatalogSchema } from "../../../../data/src/weald/rooms/room";
import { coveExpeditionRoomPoolSchema } from "../../../../data/src/cove/rooms/room-pool";
import { warrensExpeditionRoomPoolSchema } from "../../../../data/src/warrens/rooms/room-pool";
import { replayCatalog } from "../core/card-validation";
import type { DungeonState } from "./dungeon";

export type ExpeditionRoomRegion = "ruins" | "weald" | "cove" | "warrens";

export const ORDINARY_EXPEDITION_ROOM_COUNT = 9 as const;

export function expeditionRegionForQuestId(questId: string | undefined): ExpeditionRoomRegion {
  const quest = questId ? basicQuests.find((q) => q.id === questId) : undefined;
  if (quest?.expeditionRegion === "weald") return "weald";
  if (quest?.expeditionRegion === "cove") return "cove";
  if (quest?.expeditionRegion === "warrens") return "warrens";
  return "ruins";
}

/** 结合任务卡与怪物池来源识别出征区域（含最暗地牢）。 */
export function readDungeonExpeditionRegion(
  d: Pick<DungeonState, "questDistribution" | "monsterPool">,
): "ruins" | "weald" | "cove" | "warrens" | "darkestDungeon" {
  const quest = basicQuests.find((q) => q.id === d.questDistribution?.questId);
  const questRegion =
    (quest as { readonly expeditionRegion?: string } | undefined)?.expeditionRegion ??
    quest?.expeditionRegion;
  if (questRegion === "darkestDungeon") return "darkestDungeon";
  if (questRegion === "weald" || d.monsterPool?.location === "weald") return "weald";
  if (questRegion === "cove" || d.monsterPool?.location === "cove") return "cove";
  if (questRegion === "warrens" || d.monsterPool?.location === "warrens") return "warrens";
  return "ruins";
}

const verifiedQuest = replayCatalog(
  (distribution: NonNullable<DungeonState["questDistribution"]>) => readBasicQuest(distribution),
);

export function readExpeditionRoomRegion(
  d: Pick<
    DungeonState,
    "questDistribution" | "bossExpeditionRegion" | "locationBossThreats" | "bossLocationSources"
  >,
): ExpeditionRoomRegion {
  if (
    d.locationBossThreats &&
    d.bossLocationSources &&
    (d.bossExpeditionRegion === "weald" ||
      d.bossExpeditionRegion === "cove" ||
      d.bossExpeditionRegion === "warrens") &&
    d.questDistribution?.questId === "quest:p019"
  )
    return d.bossExpeditionRegion;
  return expeditionRegionForQuestId(
    d.questDistribution ? verifiedQuest(d.questDistribution)?.id : undefined,
  );
}

export function expeditionRoomCatalogParses(cards: unknown, region: ExpeditionRoomRegion): boolean {
  if (region === "weald") return wealdRoomCatalogSchema.safeParse(cards).success;
  if (region === "cove") return coveExpeditionRoomPoolSchema.safeParse(cards).success;
  if (region === "warrens") return warrensExpeditionRoomPoolSchema.safeParse(cards).success;
  return roomCatalogSchema.safeParse(cards).success;
}

export function ordinaryRoomCardsInCatalog<
  T extends { readonly id: string; readonly location: string; readonly boss?: boolean },
>(cards: readonly T[], region: ExpeditionRoomRegion): readonly T[] {
  if (region === "weald") return cards.filter((c) => c.location === "weald" && !c.boss);
  if (region === "cove") return cards.filter((c) => c.location === "cove" && !c.boss);
  if (region === "warrens") return cards.filter((c) => c.location === "warrens" && !c.boss);
  return cards.filter((c) => c.location === "ruins" && !c.boss);
}

export function expeditionRoomDeckWithoutSetAside(
  cards: readonly { readonly id: string; readonly location: string; readonly boss?: boolean }[],
  region: ExpeditionRoomRegion,
  setAsideRoomCardId?: string | readonly string[],
) {
  const pool = ordinaryRoomCardsInCatalog(cards, region);
  const aside =
    typeof setAsideRoomCardId === "string" ? [setAsideRoomCardId] : (setAsideRoomCardId ?? []);
  if (!aside.length) return pool.map((c) => c.id);
  if (
    new Set(aside).size !== aside.length ||
    aside.some((id) => !pool.some((c) => c.id === id)) ||
    pool.length !== ORDINARY_EXPEDITION_ROOM_COUNT
  )
    throw new Error("旁置房间牌需要完整地点普通房间目录");
  return pool.filter((c) => !aside.includes(c.id)).map((c) => c.id);
}
