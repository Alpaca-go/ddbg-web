import { basicQuests } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { QuestPair } from "../quest-setup/quest-card-field";
import { playerText, heroName } from "../../shared/hero-name";
import {
  readObjectiveRecoveryStepLabel,
  canLeaveDungeon,
  canRestDungeon,
  canSetupForwardCamp,
  canBaitSwineSkiver,
  PROVISION_EFFECTS,
  dungeonProvisionWindow,
  warmUpDarkRoomNeedsTorch,
} from "@ddbg/engine";
import type { DungeonState, GameEvent, GameState, PendingChoice } from "@ddbg/engine";
import {
  formatProvisionUseButton,
  humanizeChoiceOptionLabel,
} from "../../shared/choice-display-label";
import { provisionEffectLabels } from "../../shared/provision-labels";
import { FundraiserChoice } from "../fundraiser-choice";
import type { DungeonViewProps } from "../view-props";

export const BOSS_ROOM_LABELS: Readonly<Partial<Record<string, string>>> = {
  "room:weald:10": "Hag",
  "room:weald:11": "Shrieker",
  "room:weald:12": "Brigand Pounder",
  "room:cove:10": "Siren’s Room",
  "room:cove:11": "Shambler’s Room",
  "room:cove:12": "Drowned Crew Room",
};

export function formatConditionsLine(d: DungeonState): string {
  return (
    d.heroes
      .filter((h) => h.diseaseId || h.quirkIds?.length)
      .map(
        (h) =>
          `${h.id} · 疾病：${d.conditions?.diseases.find((c) => c.id === h.diseaseId)?.name ?? "无"} · 怪癖：${h.quirkIds?.map((id) => d.conditions?.quirks.find((q) => q.id === id)?.name ?? id).join("、") || "无"}`,
      )
      .join("；") || "疾病 / 怪癖：无"
  );
}

export function formatStatusStacksLine(d: DungeonState): string {
  return d.heroes
    .map(
      (h) =>
        `${h.id}：${
          (h.statusStacks ?? h.combat?.statusStacks)
            ?.map((s) => `${s.kind} ${s.remaining}t`)
            .join("、") || "无状态"
        }`,
    )
    .join("；");
}

export function formatScoutingEventsLine(d: DungeonState, events: readonly GameEvent[]): string {
  return events
    .map((e) =>
      e.type === "resolveTested"
        ? `${e.entityId}：d10 ${e.roll}，${d.resolveCards.find((c) => c.id === e.cardId)?.name}，压力归零`
        : e.message,
    )
    .join("；");
}

export function ScoutingPendingChoice({
  game,
  pendingChoice,
  gold,
  dispatch,
}: {
  readonly pendingChoice: PendingChoice | null | undefined;
  game: GameState;
  readonly gold: number;
  readonly dispatch: DungeonViewProps["dispatch"];
}) {
  if (!pendingChoice) return null;
  const quests = pendingChoice.id.startsWith("hamlet-next-quest:")
    ? pendingChoice.options.flatMap((o) => basicQuests.filter((q) => q.id === o.id))
    : [];
  return (
    <div data-testid="dungeon-pending-choice">
      <p>{playerText(game, pendingChoice.prompt)}</p>
      {quests.length === 2 && pendingChoice.options.length === 2 ? (
        <QuestPair
          quests={quests}
          choose={(optionId) =>
            dispatch({ type: "resolveChoice", choiceId: pendingChoice.id, optionId })
          }
        />
      ) : pendingChoice.id.startsWith("dungeon-fundraiser:") ? (
        <FundraiserChoice
          key={pendingChoice.id}
          choice={pendingChoice}
          availableGold={gold}
          choose={(optionId) =>
            dispatch({ type: "resolveChoice", choiceId: pendingChoice.id, optionId })
          }
        />
      ) : (
        pendingChoice.options.map((o) => (
          <button
            key={o.id}
            onClick={() =>
              dispatch({
                type: "resolveChoice",
                choiceId: pendingChoice.id,
                optionId: o.id,
              })
            }
          >
            {playerText(game, humanizeChoiceOptionLabel(o.label, o.id))}
          </button>
        ))
      )}
    </div>
  );
}

export const roomLocationLabels = {
  ruins: "遗迹",
  weald: "荒野",
  cove: "海湾",
  warrens: "Warrens",
  darkestDungeon: "最暗地牢",
} as const;
export function roomDeckSummary(
  location: keyof typeof roomLocationLabels,
  deck: readonly string[] | null,
) {
  return `${roomLocationLabels[location]} · 普通牌堆${deck === null ? "尚未洗牌" : `余 ${deck.length} 张`}`;
}

export function ScoutingRoomResolutionNotice({
  d,
  alertStyle = false,
}: {
  readonly d: DungeonState;
  readonly alertStyle?: boolean;
}) {
  if (d.roomResolution?.roomId !== d.position) return null;
  return (
    <p
      data-testid="dungeon-room-resolution"
      className={alertStyle ? "tt-alert" : undefined}
      role={alertStyle ? "status" : undefined}
    >
      {d.roomResolution.kind === "objective" ? (
        <>
          {readObjectiveRecoveryStepLabel(d)} ·{" "}
          {d.roomResolution.completed
            ? "已完成"
            : `还需 ${d.roomResolution.actionsRemaining} 次行动`}
        </>
      ) : (
        <>
          {d.roomResolution.kind === "dark"
            ? "Dark 光照降低已支付"
            : `Trap 已分配：${d.roomResolution.resolvedHeroIds.join("、") || "无"}`}
          {d.roomResolution.completed ? "；全员完成，保留代币" : "；仍需完成房间结算"}
          {d.roomResolution.kind !== "dark" && "；先压力，再对存活英雄结算分配伤口"}
          {d.roomResolution.pendingAllocation &&
            `；${d.roomResolution.pendingAllocation.heroId} 尚待 ${d.roomResolution.pendingAllocation.wounds} 伤口`}
        </>
      )}
    </p>
  );
}

export function ScoutingRoomEntryActions({
  d,
  currentRoom,
  pendingChoice,
  dispatch,
}: {
  readonly d: DungeonState;
  readonly currentRoom: DungeonState["rooms"][number] | undefined;
  readonly pendingChoice: PendingChoice | null | undefined;
  readonly dispatch: DungeonViewProps["dispatch"];
}) {
  if (d.phase !== "awaitingRoom" || pendingChoice) return null;
  if (
    currentRoom?.kind === "objective" &&
    d.roomResolution?.kind === "objective" &&
    d.roomResolution.roomId === d.position
  )
    return d.roomResolution.completed ? null : (
      <button onClick={() => dispatch({ type: "resolveDungeonRoom" })}>
        {readObjectiveRecoveryStepLabel(d)}
      </button>
    );
  return (
    <>
      {(currentRoom?.kind === "lair" ||
        currentRoom?.kind === "treasure" ||
        currentRoom?.kind === "objective" ||
        (currentRoom?.kind === "curio" &&
          d.curioRoom?.roomId === d.position &&
          d.curioRoom.stage === "guarded")) &&
        !d.roomCards?.active && (
          <button onClick={() => dispatch({ type: "prepareDungeonBattle" })}>
            抽房间牌并匹配战斗板块
          </button>
        )}
      {d.darkest && currentRoom?.kind === "empty" && !currentRoom.cleared && (
        <button onClick={() => dispatch({ type: "resolveDungeonRoom" })}>
          结算挖掘点：补给与免费休息
        </button>
      )}
      {(["trap", "dark"].includes(currentRoom?.kind ?? "") ||
        (currentRoom?.kind === "curio" && d.curioRoom?.roomId !== d.position)) && (
        <button onClick={() => dispatch({ type: "resolveDungeonRoom" })}>
          结算{" "}
          {currentRoom?.kind === "dark"
            ? "Dark"
            : currentRoom?.kind === "curio"
              ? "Curio 守卫骰"
              : "Trap"}{" "}
          房间
        </button>
      )}
    </>
  );
}

export function ScoutingNavigationButtons({
  game,
  questId,
  pendingChoice,
  dispatch,
}: {
  readonly game: GameState;
  readonly questId: string | undefined;
  readonly pendingChoice: PendingChoice | null | undefined;
  readonly dispatch: DungeonViewProps["dispatch"];
}) {
  const d = game.dungeon!;
  const hasUnrevealedAdjacent = d.layout.edges.some(([a, b]) => {
    const nextId = a === d.position ? b : b === d.position ? a : null;
    return nextId ? d.rooms.find((r) => r.id === nextId)?.revealed === false : false;
  });
  const atRoom = d.layout.nodes.find((n) => n.id === d.position)?.kind === "room";
  const scoutRedundant = Boolean(d.scoutBonus && !hasUnrevealedAdjacent);
  return (
    <>
      {!(questId === "quest:warrens:p014" && d.warrensLevelThreeQuests) && (
        <button
          disabled={
            !!pendingChoice ||
            d.phase !== "ready" ||
            d.mustLeaveRoomId === d.position ||
            !atRoom ||
            scoutRedundant
          }
          title={
            !atRoom
              ? "只有在房间内才能侦察"
              : scoutRedundant
                ? "当前房间已侦察且已享有下次探索减骰，无需重复侦察"
                : undefined
          }
          onClick={() => dispatch({ type: "scoutDungeon" })}
        >
          侦察
        </button>
      )}{" "}
      <button
        disabled={!!pendingChoice || d.phase !== "ready"}
        onClick={() => dispatch({ type: "beginDungeonExploration" })}
      >
        选择下一段探索
      </button>{" "}
      <button
        disabled={!!pendingChoice || d.phase !== "ready"}
        onClick={() => dispatch({ type: "beginDungeonBacktrack" })}
      >
        原路返回
      </button>{" "}
      <button disabled={!canLeaveDungeon(game)} onClick={() => dispatch({ type: "leaveDungeon" })}>
        离开地牢
      </button>{" "}
      <button disabled={!canRestDungeon(game)} onClick={() => dispatch({ type: "restDungeon" })}>
        柴火休息
      </button>
      {canSetupForwardCamp(game) &&
        d
          .explorationSetup!.provisions.filter((p) => p.face === "torch" || p.face === "tool")
          .map((p) => (
            <button
              key={`forward-camp:${p.id}`}
              type="button"
              onClick={() => dispatch({ type: "setupForwardCamp", provisionId: p.id })}
            >
              设 forward camp（{p.face === "torch" ? "Torch" : "Shovel"}）
            </button>
          ))}
      {canBaitSwineSkiver(game) && (
        <button type="button" onClick={() => dispatch({ type: "baitSwineSkiver" })}>
          消耗 1 份食物诱敌
        </button>
      )}
      {questId === "quest:p012" && (
        <p data-testid="forward-camp-count">设营次数：{d.forwardCampSetups ?? 0}</p>
      )}
    </>
  );
}

export function ScoutingProvisionFieldset({
  d,
  provisionTarget,
  setProvisionTarget,
  dispatch,
}: {
  readonly d: DungeonState;
  readonly provisionTarget: string;
  readonly setProvisionTarget: (id: string) => void;
  readonly dispatch: DungeonViewProps["dispatch"];
}) {
  const livingHeroes = d.heroes.filter((h) => !h.dead);
  const activeProvisionTarget = livingHeroes.some((h) => h.id === provisionTarget)
    ? provisionTarget
    : (livingHeroes[0]?.id ?? "");
  const torchHeroId = livingHeroes[0]?.id ?? "";
  return (
    <>
      <fieldset>
        <legend>探索间补给</legend>
        <label>
          补给接收英雄
          <select
            aria-label="探索补给接收英雄"
            value={activeProvisionTarget}
            onChange={(e) => setProvisionTarget(e.target.value)}
          >
            {livingHeroes.map((h) => (
              <option key={h.id} value={h.id}>
                {heroName(
                  d.battleCatalog?.heroStats.find((stat) => stat.id === h.heroStatId)?.name ??
                    "英雄",
                )}
              </option>
            ))}
          </select>
        </label>
        {d
          .explorationSetup!.provisions.filter((p) => p.face !== "torch")
          .flatMap((p) =>
            PROVISION_EFFECTS[p.face].map((effect) => (
              <button
                key={`${p.id}:${effect}`}
                disabled={!dungeonProvisionWindow(d) || !activeProvisionTarget}
                onClick={() =>
                  activeProvisionTarget &&
                  dispatch({
                    type: "useProvision",
                    provisionId: p.id,
                    targetId: activeProvisionTarget,
                    effect,
                  })
                }
              >
                {formatProvisionUseButton(p.face, provisionEffectLabels[effect])}
              </button>
            )),
          )}
      </fieldset>
      {(d.explorationSetup!.light < 5 || warmUpDarkRoomNeedsTorch(d)) &&
        d
          .explorationSetup!.provisions.filter((p) => p.face === "torch")
          .map((p) => (
            <button
              key={p.id}
              disabled={!dungeonProvisionWindow(d) || !torchHeroId}
              onClick={() =>
                torchHeroId &&
                dispatch({
                  type: "useProvision",
                  provisionId: p.id,
                  targetId: torchHeroId,
                  effect: "raiseLight",
                })
              }
            >
              使用火把：光照 +1
            </button>
          ))}
    </>
  );
}
