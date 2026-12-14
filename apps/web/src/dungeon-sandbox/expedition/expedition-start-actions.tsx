import { WARRENS_STYGIAN_ROOM_RULES } from "../../../../../packages/data/src/warrens/rooms/stygian-rooms";
import { getBossScript } from "@ddbg/engine";
import type { Command, ContentPackId, DungeonState } from "@ddbg/engine";
import type { DungeonDispatch } from "../view-props";
import { needsInitialThreat } from "../initial-threat";

function locationBossPoolBlurb(
  packs: readonly ContentPackId[] | undefined,
  warrensBosses: boolean,
): string {
  const parts = ["遗迹"];
  if (packs?.includes("weald"))
    parts.push("Weald（Hag、Brigand Pounder、Shrieker 的 I–III 级战斗已部分开放）");
  if (packs?.includes("cove")) parts.push("Cove（Siren、Shambler、Drowned Crew；未核能力仍停点）");
  if (warrensBosses) parts.push("Warrens（Swine Prince、The Flesh、Brigand Vvulf I 级）");
  return `将遗迹与 ${parts.slice(1).join("、") || "（无扩展地点）"} 在该战役等级下的 Boss 描述卡洗入同一堆，再随机确定迫近威胁。`;
}

function productionLocationThreatExtras(
  packs: readonly ContentPackId[] | undefined,
): Partial<Extract<Command, { type: "establishImminentThreat" }>> {
  if (!packs?.includes("weald")) return {};
  return {
    pounderDungeonThreats: true,
    pounderHamletThreats: true,
    pounderBossBattles: true,
    shriekerBossBattles: true,
    wealdHigherBosses: true,
  };
}

export function ExpeditionStartActions({
  dungeon,
  formal,
  pending,
  dispatch,
}: {
  readonly dungeon: DungeonState;
  readonly formal: boolean;
  readonly pending: boolean;
  readonly dispatch: DungeonDispatch;
}) {
  const missing = formal && needsInitialThreat(dungeon);
  const packs = dungeon.contentPacks;
  const warrensBosses =
    !!packs?.includes("warrens") &&
    !!dungeon.warrensLevelOneQuests &&
    (dungeon.mode !== "stygian" || dungeon.warrensStygianRoomRules === WARRENS_STYGIAN_ROOM_RULES);
  const locationBosses =
    !!packs?.includes("core") &&
    (packs.includes("weald") || packs.includes("cove") || warrensBosses);
  const unavailable = dungeon.bossLocationSources && !!dungeon.unregisteredImminentThreatHold;
  const threat = dungeon.activeBossThreatScriptId
    ? getBossScript(dungeon.activeBossThreatScriptId)
    : undefined;
  const unavailableName =
    dungeon.imminentThreatDescriptionCardId === "boss_ability:weald:p001"
      ? "Shrieker I"
      : dungeon.imminentThreatDescriptionCardId === "boss_ability:weald:p007"
        ? "Brigand Pounder I"
        : "已确定";
  return (
    <div data-testid="expedition-start-actions">
      {missing && (
        <div data-testid="initial-threat-setup">
          <p>
            {locationBosses
              ? locationBossPoolBlurb(packs, warrensBosses)
              : "新战役先从四名遗迹 Boss 中随机确定迫近威胁，再掷开局补给骰。"}
          </p>
          <button
            className="ov-btn-primary"
            disabled={pending}
            onClick={() =>
              dispatch({
                type: "establishImminentThreat",
                ...(locationBosses
                  ? {
                      locationBosses: true,
                      locationSources: true,
                      ...productionLocationThreatExtras(packs),
                      ...(warrensBosses
                        ? { warrensLevelOneBosses: true, warrensVvulfI: true }
                        : {}),
                    }
                  : {}),
              })
            }
          >
            抽取迫近威胁
          </button>
        </div>
      )}
      {formal && dungeon.imminentThreatDescriptionCardId && (
        <p data-testid="initial-threat-result">
          迫近威胁：{threat?.displayName ?? unavailableName}
        </p>
      )}
      {unavailable && <p role="status">抽到的 Boss 尚未开放，已保留抽取结果，可保存战役。</p>}
      <button
        className="ov-btn-primary"
        disabled={pending || missing || unavailable}
        onClick={() => dispatch({ type: "rollDungeonProvisions" })}
      >
        掷开局补给骰
      </button>
    </div>
  );
}
