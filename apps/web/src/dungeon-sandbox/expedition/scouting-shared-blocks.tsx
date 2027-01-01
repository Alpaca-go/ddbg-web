import { QuirkChoice, ReturnRisk } from "../../shared/condition-advice";
import { provisionLabels } from "../../shared/provision-labels";
import { EstateDecision } from "../estate-decision";
import {
  confirmProvision,
  provisionWarning,
  healLabel,
  provisionStress,
} from "../../shared/provision-feedback";
import { byStance } from "../../shared/party-order";
import { campaignCommand } from "../campaign-command";
import { applyCommand } from "@ddbg/engine";
import { ExplorationRolls, HazardChoice, hazardAction } from "./exploration-dice";
import { OnStage, ExplorationStage } from "../formal/exploration-stage";
import { activeExplorationRoll } from "../../shared/dungeon-choice-actor";
import { focusNewDecision } from "./focus-new-decision";
import { curioGuardAction } from "../../tabletop/phase/dungeon-flow-step";
import { CampChoice } from "./camp-choice";
import { DiscardSupplies, isFaceChoice, SupplyTray } from "./opening-provisions";
import { lostShipment, supplyExchange } from "./special-provisions";
import { ProvisionIcon } from "../../card-art/provision-icon";
import { provisionGroups } from "../../shared/provision-groups";
import { RouteOptions, pressureRisk } from "./exploration-overview";
import { useContext, useEffect, useRef, useState } from "react";
import { GuildChoice, NomadChoice } from "../hamlet/hamlet-choice";
import { basicQuests } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { NextQuestChoice } from "../quest-setup/quest-card-field";
import { partyName, playerText, heroName } from "../../shared/hero-name";
import { conditionCardNames } from "../../shared/card-rule-catalog";
import { exitConsequences } from "../../shared/quest-objective-line";
import { useTabletopFormalUi } from "../../tabletop/tabletop-formal-ui-context";
import {
  hasUnfinishedObjectiveHere,
  nextBossExpeditionRegion,
  guildChoiceSummary,
  missingObjectivePotion,
  readObjectiveRecoveryStepLabel,
  canResumeDrawnCurio,
  explorationCost,
  forwardDestinations,
  backtrackDestinations,
  canLeaveDungeon,
  canRestDungeon,
  canSetupForwardCamp,
  canBaitSwineSkiver,
  PROVISION_EFFECTS,
  dungeonProvisionWindow,
  isQuestProvisionId,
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

function ReturnMethod({ confirm }: { confirm: (quick: boolean) => void }) {
  const [quick, setQuick] = useState(false);
  return (
    <>
      <fieldset className="leave-options">
        <legend>返程方式</legend>
        <label>
          <input
            type="radio"
            name="return-method"
            checked={!quick}
            onChange={() => setQuick(false)}
          />
          逐步结算<small>先查看回村清单，手动核对收益</small>
        </label>
        <label>
          <input
            type="radio"
            name="return-method"
            checked={quick}
            onChange={() => setQuick(true)}
          />
          自动核对收益<small>前往兑换预览，遇到需要决定的步骤会暂停</small>
        </label>
      </fieldset>
      <button type="button" className="confirm-exit" onClick={() => confirm(quick)}>
        全员同意离开
      </button>
    </>
  );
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
  const choiceRef = useRef<HTMLDivElement>(null);
  const context = useTabletopFormalUi();
  const stage = useContext(ExplorationStage);
  const history = context?.quests;
  const choiceId = pendingChoice?.id;
  useEffect(() => {
    if (choiceId) {
      const pick = stage?.querySelector<HTMLElement>(".exploration-dice button");
      focusNewDecision(
        pick && !choiceRef.current?.querySelector(".resolve-blanks") ? pick : choiceRef.current,
      );
    }
  }, [choiceId, stage]);
  if (!pendingChoice) return null;
  if (
    game.dungeon?.deathTrinketChoice?.id === choiceId ||
    game.dungeon?.replacementPreparation?.choice.id === choiceId
  )
    return (
      <div data-testid="dungeon-pending-choice">
        <EstateDecision game={game} dispatch={dispatch} key={choiceId} />
      </div>
    );
  if (game.dungeon && canResumeDrawnCurio(game.dungeon))
    return (
      <div data-testid="dungeon-pending-choice">
        <p>奇物已经抽出，保留已使用的火把效果。</p>
        <button type="button" onClick={() => dispatch({ type: "resolveDungeonCurio" })}>
          继续结算已抽奇物
        </button>
      </div>
    );
  const choose = (optionId: string) =>
    dispatch({ type: "resolveChoice", choiceId: pendingChoice.id, optionId });
  if (game.dungeon && isFaceChoice(pendingChoice)) {
    return <SupplyTray d={game.dungeon} selection={{ game, choice: pendingChoice, choose }} />;
  }
  if (
    game.dungeon?.conditions?.incomingQuirk &&
    /^(hamlet-quirk|dungeon-condition):/.test(pendingChoice.id)
  )
    return (
      <div ref={choiceRef} tabIndex={-1} data-testid="dungeon-pending-choice">
        <QuirkChoice game={game} choice={pendingChoice} choose={choose} />
      </div>
    );
  const feast =
    choiceId?.startsWith("hamlet-feast:") &&
    game.dungeon?.heroes.find((h) => h.id === pendingChoice.actorId);
  const dig = game.dungeon?.darkest?.excavation;
  const digStock = game.dungeon?.explorationSetup?.provisions ?? [];
  const blanks =
    game.dungeon?.exploration?.rolls?.filter(
      (r) => !r.resolved && r.face === "blank" && pendingChoice.options.some((o) => o.id === r.id),
    ) ?? [];
  const die = choiceId?.startsWith("dungeon-die:") && game.dungeon?.exploration?.rolls?.length;
  const hazard = hazardAction(game, pendingChoice);
  // 唯一或相同的危险骰直接预览处理选项。饰品拦截和其他分支仍由玩家逐步选择。
  const same =
    die && (context || pendingChoice.options.length > 1)
      ? game.dungeon?.exploration?.rolls?.filter(
          (r) =>
            !r.resolved && r.face !== "blank" && pendingChoice.options.some((o) => o.id === r.id),
        )
      : [];
  const lead = same?.[0];
  const preview =
    lead &&
    same?.length === pendingChoice.options.length &&
    same.every((r) => r.heroId === lead.heroId && r.face === lead.face)
      ? applyCommand(
          game,
          campaignCommand(game, {
            type: "resolveChoice",
            choiceId: pendingChoice.id,
            optionId: lead.id,
          }),
        )
      : undefined;
  const following = !preview?.state.trinketChoice && preview?.state.dungeon?.pending;
  const samePlan = following ? hazardAction(preview!.state, following) : undefined;
  if (pendingChoice.id.startsWith("dungeon-trap-hero:") && game.dungeon?.roomResolution) {
    const total = game.dungeon.roomResolution.dungeonLevel;
    return (
      <div
        ref={choiceRef}
        tabIndex={-1}
        data-testid="dungeon-pending-choice"
        className="trap-allocation"
        onClickCapture={(e) => {
          if (e.detail > 1) e.stopPropagation();
        }}
        onKeyDownCapture={(e) => {
          if (e.repeat) e.preventDefault();
        }}
      >
        <p>陷阱房 · 每人分配 {total} 点，任选顺序。点选即生效，先压力后伤口，工具无效。</p>
        {byStance(game.dungeon.heroes)
          .filter((h) => pendingChoice.options.some((o) => o.id === h.id))
          .map((h) => {
            const first = {
              type: "resolveChoice" as const,
              choiceId: pendingChoice.id,
              optionId: h.id,
            };
            const split = applyCommand(game, campaignCommand(game, first)).state.dungeon?.pending;
            const hp = (h.life ?? 0) - (h.wounds ?? 0);
            return (
              <div key={h.id}>
                <strong>
                  {context?.owners?.get(h.id)} {partyName(game, h.id)} · 生命 {hp} · 压力 {h.stress}
                </strong>
                <div className="button-row">
                  {split?.id.startsWith("dungeon-trap-split:") && split.actorId === h.id ? (
                    split.options.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        aria-label={partyName(game, h.id) + " " + o.label}
                        onClick={() => dispatch(first, { nextChoice: split.id, optionId: o.id })}
                      >
                        {o.label}
                        {(() => {
                          const hit = Number(o.id),
                            risk = pressureRisk(game.dungeon!, h, total - hit);
                          return (
                            <small>
                              {" "}
                              → 生命 {Math.max(0, hp - hit - risk.extra)} · 压力 {risk.stress}{" "}
                              {risk.label}
                              {hp === 0 && risk.extra + hit > 0 ? " · 死门判定" : ""}
                            </small>
                          );
                        })()}
                      </button>
                    ))
                  ) : (
                    <button onClick={() => choose(h.id)}>选择分配</button>
                  )}
                </div>
              </div>
            );
          })}
      </div>
    );
  }
  if (die || hazard) {
    const rolls = game.dungeon?.exploration?.rolls ?? [];
    const actor = game.dungeon && activeExplorationRoll(game.dungeon, pendingChoice)?.heroId;
    const next = rolls.find((r) => !r.resolved && r.heroId !== actor)?.heroId;
    return (
      <div
        ref={choiceRef}
        tabIndex={-1}
        data-testid="dungeon-pending-choice"
        role="group"
        className="roll-decision"
        aria-label={die && !samePlan ? "选择探索骰" : "选择处理方式"}
      >
        {(die || hazard?.roll) && (
          <OnStage>
            <ExplorationRolls
              game={game}
              {...(die && !samePlan ? { selection: { choice: pendingChoice, choose } } : {})}
            />
          </OnStage>
        )}
        {stage && actor && die && !samePlan && (
          <p className="roll-prompt">
            {partyName(game, actor)} ·{" "}
            {blanks.length === pendingChoice.options.length
              ? "空白骰无需消耗补给"
              : "请在左侧选择先处理的骰面"}
          </p>
        )}
        {samePlan && following && lead && (
          <>
            {same!.length > 1 && <p>本人的 {same!.length} 颗相同，先处理第一颗</p>}
            <HazardChoice
              game={preview!.state}
              choice={following}
              plan={samePlan}
              choose={(optionId) =>
                dispatch(
                  { type: "resolveChoice", choiceId: pendingChoice.id, optionId: lead.id },
                  { nextChoice: following.id, optionId },
                )
              }
            />
          </>
        )}
        {die && blanks.length > 1 && blanks.length === pendingChoice.options.length && (
          <button
            className="resolve-blanks"
            type="button"
            onClick={() =>
              dispatch(
                { type: "resolveChoice", choiceId: pendingChoice.id, optionId: blanks[0]!.id },
                "blanks",
              )
            }
          >
            一起结算本人的 {blanks.length} 颗空白
          </button>
        )}
        {!die && <HazardChoice game={game} choice={pendingChoice} choose={choose} plan={hazard!} />}
        {stage && actor && (
          <small className="roll-next">
            {next ? "下一位 · " + partyName(game, next) : "本段最后一位英雄"}
          </small>
        )}
      </div>
    );
  }
  const supplies = game.dungeon?.explorationSetup?.provisions;
  const exchange = supplies && supplyExchange(pendingChoice, supplies, choose);
  const shipment = lostShipment(game, pendingChoice, choose);
  const discard =
    /^(inventory-overflow|dungeon-provision-discard|shrieker-theft|dungeon-deep-in-the-warrens):/.test(
      pendingChoice.id,
    ) &&
    supplies &&
    pendingChoice.options.every((o) =>
      supplies.some((p) => p.id === o.id && !isQuestProvisionId(p.id)),
    );
  const quests = pendingChoice.id.startsWith("hamlet-next-quest:")
    ? pendingChoice.options.flatMap((option) => {
        const quest = basicQuests.find((q) => q.id === option.id);
        if (!quest) return [];
        const region = game.dungeon && nextBossExpeditionRegion(game.dungeon, quest.id);
        return [region ? { ...quest, expeditionRegion: region } : quest];
      })
    : [];
  const leaving = pendingChoice.id.startsWith("dungeon-exit:") && exitConsequences(game, history);
  if (leaving)
    return (
      <div
        ref={choiceRef}
        tabIndex={-1}
        className="leave-choice"
        data-testid="dungeon-pending-choice"
      >
        <p>确认离开后，本趟探索结束。</p>
        <aside className="exit-preview" aria-label="离开前核对">
          <span>{leaving.progress}</span>
          <ReturnRisk game={game} />
          {leaving.reward && <span>{leaving.reward}</span>}
          {leaving.pending && <span>{leaving.pending}</span>}
          {leaving.supplies && <span>{leaving.supplies}</span>}
          {leaving.slot && <strong>{leaving.slot}</strong>}
        </aside>
        {pendingChoice.options.some((o) => o.id === "agree") && (
          <ReturnMethod
            key={pendingChoice.id}
            confirm={(quick) =>
              dispatch(
                { type: "resolveChoice", choiceId: pendingChoice.id, optionId: "agree" },
                quick ? "returnIfReady" : undefined,
              )
            }
          />
        )}
        {pendingChoice.options
          .filter((o) => o.id !== "agree")
          .map((o) => (
            <button type="button" key={o.id} className="cancel-exit" onClick={() => choose(o.id)}>
              {o.label}
            </button>
          ))}
      </div>
    );
  return (
    <div ref={choiceRef} tabIndex={-1} data-testid="dungeon-pending-choice">
      <p>
        {pendingChoice.id.startsWith("dungeon-rest:") && game.dungeon?.rest?.plan
          ? "分配休息点，确认后生效"
          : playerText(
              game,
              pendingChoice.id.startsWith("hamlet-guild:")
                ? guildChoiceSummary(pendingChoice.options, game.dungeon?.hamlet?.guildUpgrades)
                : pendingChoice.id.startsWith("cove-provision-flip:")
                  ? "净化异界印记 · 可把任意补给改为药水"
                  : conditionCardNames(pendingChoice.prompt)
                      .replace("当前幕普通任务已完成", "本幕普通任务次数已用完")
                      .replace("挖掘点 Wild", "挖掘点自选奖励"),
            )}
      </p>
      {dig && (
        <p>
          挖掘点 · 已领 {dig.heroIndex}/4（
          {digStock
            .filter((p) => p.id.startsWith("excavation:" + dig.roomId + ":"))
            .map((p) => provisionLabels[p.face])
            .join("、") || "暂无"}
          ） · 库存 {digStock.length}/16{" "}
          {dig.stage === "provisions" &&
            " · 当前" +
              (dig.reward === "wild"
                ? "自选一份"
                : dig.reward
                  ? provisionLabels[dig.reward]
                  : "待定") +
              " · 未掷 " +
              (3 - dig.heroIndex) +
              " 颗"}
        </p>
      )}
      {choiceId?.startsWith("siren-blank-reroll:") && (
        <p>
          塞壬的威胁 ·
          保留空白可安全结算这颗骰。重掷仅一次，可能得到奇物，也可能触发陷阱或消耗补给。
        </p>
      )}
      {pendingChoice.id.startsWith("dungeon-scout:") && game.dungeon && (
        <ScoutEstimate d={game.dungeon} />
      )}
      {shipment || exchange ? (
        (shipment ?? exchange)
      ) : discard && supplies ? (
        <DiscardSupplies choice={pendingChoice} items={supplies} choose={choose} />
      ) : pendingChoice.id.startsWith("dungeon-rest:") ? (
        <CampChoice
          key={pendingChoice.id}
          dispatch={dispatch}
          game={game}
          choice={pendingChoice}
          choose={choose}
        />
      ) : /^(dungeon-route|dungeon-backtrack):/.test(pendingChoice.id) && game.dungeon ? (
        <RouteOptions d={game.dungeon} choice={pendingChoice} choose={choose} />
      ) : /^(hamlet-guild|hamlet-guild-training):/.test(pendingChoice.id) ? (
        <GuildChoice key={pendingChoice.id} choice={pendingChoice} game={game} choose={choose} />
      ) : (pendingChoice.id.startsWith("hamlet-nomad:") ||
          pendingChoice.id.startsWith("hamlet-trinket-scrounge:equip:") ||
          pendingChoice.id.startsWith("dungeon-trinket:")) &&
        game.dungeon?.trinkets ? (
        <NomadChoice choice={pendingChoice} game={game} choose={choose} />
      ) : quests.length > 0 && quests.length === pendingChoice.options.length ? (
        <NextQuestChoice
          key={pendingChoice.id + quests.map((q) => q.id).join("/")}
          quests={quests}
          confirm={choose}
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
            {playerText(game, humanizeChoiceOptionLabel(o.label, o.id)).replace("Tool", "工具")}
            {feast && o.id === "wounds" && (
              <>
                {" "}
                · 生命 {(feast.life ?? 0) - (feast.wounds ?? 0)} → {feast.life}
                {!feast.wounds && "（已满）"}
              </>
            )}
            {feast && o.id === "stress" && (
              <>
                {" "}
                · 压力 {feast.stress} → 0{!feast.stress && "（无变化）"}
              </>
            )}
          </button>
        ))
      )}
    </div>
  );
}

/** 地点实例、任务守卫和普通怪共用战斗卡目录，实体牌堆可以只含其中一部分。 */
export function deployedMonsterName(d: DungeonState, cardId: string) {
  return (
    d.battleCatalog?.monsters.find((m) => m.id === cardId)?.name ??
    d.monsterPool?.cards.find((c) => c.combatCardId === cardId)?.name ??
    "守卫"
  );
}

export const roomLocationLabels = {
  ruins: "遗迹",
  weald: "荒野",
  cove: "海湾",
  warrens: "兽窟",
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
  log = [],
  alertStyle = false,
}: {
  readonly d: DungeonState;
  readonly alertStyle?: boolean;
  readonly log?: readonly GameEvent[];
}) {
  if (d.roomResolution?.roomId !== d.position || (missingObjectivePotion(d) && d.pending))
    return null;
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
            : missingObjectivePotion(d)
              ? "任务药水已用尽"
              : `还需 ${d.roomResolution.actionsRemaining} 次行动`}
        </>
      ) : (
        <>
          {d.roomResolution.kind === "dark"
            ? "暗房已扣除光照"
            : d.roomResolution.resolvedHeroIds.length
              ? `陷阱已结算 · ${d.roomResolution.resolvedHeroIds.map((id) => partyName({ dungeon: d }, id)).join("、")}`
              : "陷阱待分配"}
          {d.roomResolution.completed ? "；全员完成，保留代币" : "；仍需完成房间结算"}
          {d.roomResolution.kind !== "dark" && "；先压力，再对存活英雄结算分配伤口"}
          {d.roomResolution.kind !== "dark" &&
            d.roomResolution.resolvedHeroIds.map((id) => {
              const hero = d.heroes.find((h) => h.id === id);
              const paid = [...log]
                .reverse()
                .find(
                  (e) => e.type === "dungeonUpdated" && e.message.startsWith(id + "：Trap 承受 "),
                );
              return (
                hero &&
                paid && (
                  <span key={id} style={{ display: "block" }}>
                    {partyName({ dungeon: d }, id)} · {paid.message.split("Trap 承受 ")[1]} →{" "}
                    {hero.dead
                      ? "阵亡"
                      : "生命 " +
                        Math.max(0, (hero.life ?? 0) - (hero.wounds ?? 0)) +
                        " · 压力 " +
                        hero.stress +
                        (hero.resolveCardId ? " · 有意志卡" : "")}
                  </span>
                )
              );
            })}
          {d.roomResolution.pendingAllocation &&
            `；${partyName({ dungeon: d }, d.roomResolution.pendingAllocation.heroId)} 尚待 ${d.roomResolution.pendingAllocation.wounds} 伤口`}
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
      <button className="map-primary" onClick={() => dispatch({ type: "resolveDungeonRoom" })}>
        {missingObjectivePotion(d) ? "跳过未净化的喷泉" : readObjectiveRecoveryStepLabel(d)}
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
          <button
            className="map-primary"
            onClick={() => dispatch({ type: "prepareDungeonBattle" })}
          >
            抽房间牌并匹配战斗板块
          </button>
        )}
      {d.darkest && currentRoom?.kind === "empty" && !currentRoom.cleared && (
        <button className="map-primary" onClick={() => dispatch({ type: "resolveDungeonRoom" })}>
          结算挖掘点：补给与免费休息
        </button>
      )}
      {(["trap", "dark"].includes(currentRoom?.kind ?? "") ||
        (currentRoom?.kind === "curio" && d.curioRoom?.roomId !== d.position)) && (
        <button className="map-primary" onClick={() => dispatch({ type: "resolveDungeonRoom" })}>
          {currentRoom?.kind === "dark"
            ? "结算暗房"
            : currentRoom?.kind === "curio"
              ? curioGuardAction(d)
              : "结算陷阱房"}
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
  if (d.phase === "ready" && !pendingChoice && hasUnfinishedObjectiveHere(d))
    return (
      <button
        type="button"
        className="map-primary"
        onClick={() => dispatch({ type: "resolveDungeonRoom" })}
      >
        {missingObjectivePotion(d) ? "跳过未净化的喷泉" : readObjectiveRecoveryStepLabel(d)}
      </button>
    );
  const hasUnrevealedAdjacent = d.layout.edges.some(([a, b]) => {
    const nextId = a === d.position ? b : b === d.position ? a : null;
    return nextId ? d.rooms.find((r) => r.id === nextId)?.revealed === false : false;
  });
  const routes = forwardDestinations(d);
  const atRoom = d.layout.nodes.find((n) => n.id === d.position)?.kind === "room";
  const scoutRedundant = Boolean(d.scoutBonus && !hasUnrevealedAdjacent);
  return (
    <>
      {routes.length === 1 && d.phase === "ready" && !pendingChoice && (
        <button
          className="map-primary"
          onClick={() => dispatch({ type: "beginDungeonExploration" }, "onlyRoute")}
        >
          确认前往 {routes[0]}
        </button>
      )}
      <button
        className={routes.length === 1 ? "" : "map-primary"}
        disabled={!!pendingChoice || d.phase !== "ready" || !routes.length}
        title={forwardDestinations(d).length ? undefined : "没有可探索的新走廊"}
        onClick={() => dispatch({ type: "beginDungeonExploration" })}
      >
        {routes.length === 1 ? "查看唯一路线风险" : "选择下一段探索"}
      </button>{" "}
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
        disabled={!!pendingChoice || d.phase !== "ready" || !backtrackDestinations(d).length}
        title={
          backtrackDestinations(d).length
            ? "每段不掷探索骰，全员基础压力 +1"
            : "没有可原路返回的相邻走廊"
        }
        onClick={() => dispatch({ type: "beginDungeonBacktrack" })}
      >
        原路返回
      </button>{" "}
      <button
        className="leave-dungeon"
        disabled={!canLeaveDungeon(game)}
        onClick={() => dispatch({ type: "leaveDungeon" })}
      >
        离开地牢
      </button>{" "}
      <button disabled={!canRestDungeon(game)} onClick={() => dispatch({ type: "restDungeon" })}>
        柴火休息
      </button>
      {canSetupForwardCamp(game) &&
        provisionGroups(d.explorationSetup!.provisions).groups.map(({ face, items }) => {
          const item = items[0];
          if (!item || (face !== "torch" && face !== "tool")) return null;
          return (
            <button
              key={face}
              type="button"
              onClick={() => dispatch({ type: "setupForwardCamp", provisionId: item.id })}
            >
              <ProvisionIcon face={face} />用 1 份{face === "torch" ? "火把" : "工具"}设营 · 余{" "}
              {items.length - 1} 份
            </button>
          );
        })}
      {canBaitSwineSkiver(game) && (
        <button type="button" onClick={() => dispatch({ type: "baitSwineSkiver" })}>
          <ProvisionIcon face="food" />
          消耗 1 份食物诱敌
        </button>
      )}
      {questId === "quest:p012" && (
        <p data-testid="forward-camp-count">
          已设营 {d.forwardCampSetups ?? 0} 次 · 可在已清理的空房重复设营
        </p>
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
  const supplies = d.explorationSetup!.provisions;
  const { groups, reserved } = provisionGroups(supplies);
  const enabled = dungeonProvisionWindow(d);
  const clearDark = warmUpDarkRoomNeedsTorch(d);
  const torchAllowed = d.explorationSetup!.light < 5 || clearDark;
  const torchAction = clearDark
    ? d.explorationSetup!.light < 5
      ? "点亮暗房 · 光照 +1"
      : "点亮暗房 · 光照已满"
    : provisionEffectLabels.raiseLight;
  const target = livingHeroes.find((hero) => hero.id === activeProvisionTarget);
  const actor = heroName(
    d.battleCatalog?.heroStats.find((stat) => stat.id === target?.heroStatId)?.name ?? "该英雄",
  );
  const info = target && {
    ...target,
    stress: target.stress,
    statusStacks: target.statusStacks ?? target.combat?.statusStacks,
  };
  return (
    <fieldset className="supply-use">
      <legend>{d.hamletReturn?.phase === "provisions" ? "回村前补给" : "探索间补给"}</legend>
      {reserved > 0 && (
        <p className="reserved-potions">
          <ProvisionIcon face="potion" />
          净化喷泉 · 任务药水 × {reserved}
        </p>
      )}
      {groups.some((g) => g.items.length && g.face !== "torch" && g.face !== "tool") && (
        <label>
          接收英雄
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
          {target && (
            <span>
              {target.life !== undefined &&
                "生命 " +
                  Math.max(0, target.life - (target.wounds ?? 0)) +
                  "/" +
                  target.life +
                  " · "}
              压力 {target.stress}/10
            </span>
          )}
        </label>
      )}
      {groups.map(({ face, label, items }) => {
        const item = items[0];
        if (!item) return null;
        const torch = face === "torch";
        const targetId = torch ? torchHeroId : activeProvisionTarget;
        const price = torch || face === "tool" ? undefined : provisionStress(d, face);
        return (
          <div key={face} className="supply-use-row">
            <b>
              <ProvisionIcon face={face} />
              {face === "tool" ? "工具" : label} × {items.length}
            </b>
            {face === "tool" ? (
              <small>遇到陷阱或碎石时选择使用</small>
            ) : torch && !torchAllowed ? (
              <small>光照已满，可在抽奇物前使用</small>
            ) : (
              PROVISION_EFFECTS[face].map((effect) => {
                const label = torch
                  ? torchAction
                  : "为" +
                    actor +
                    (effect === "reduceStress"
                      ? "减压 1"
                      : effect === "heal"
                        ? healLabel(info)
                        : provisionEffectLabels[effect]);
                const warning = torch
                  ? undefined
                  : provisionWarning(info, effect, d.explorationSetup!.light);
                return (
                  <button
                    data-limited={!!warning}
                    aria-description={warning}
                    title={warning ? warning + "，使用前会再次确认" : undefined}
                    type="button"
                    key={effect}
                    disabled={!enabled || !targetId}
                    aria-label={
                      torch ? "使用火把：" + torchAction : formatProvisionUseButton(face, label)
                    }
                    onClick={() =>
                      targetId &&
                      confirmProvision(warning, face, actor) &&
                      dispatch({ type: "useProvision", provisionId: item.id, targetId, effect })
                    }
                  >
                    {label}
                  </button>
                );
              })
            )}
            {price && <small className="supply-price">{price}</small>}
          </div>
        );
      })}
      {!supplies.length && <small>公共补给已用完</small>}
    </fieldset>
  );
}

function ScoutEstimate({ d }: { d: DungeonState }) {
  const adjacent = d.layout.edges.flatMap(([a, b]) =>
    a === d.position ? [b] : b === d.position ? [a] : [],
  );
  const unknown = d.rooms.filter((r) => !r.revealed && adjacent.includes(r.id));
  return (
    <p>
      揭示相邻房间 {unknown.length} 间 {unknown.map((r) => r.id).join("、")} · 下段通常每人{" "}
      {explorationCost(d).dicePerHero} → {explorationCost({ ...d, scoutBonus: true }).dicePerHero}{" "}
      骰
    </p>
  );
}
