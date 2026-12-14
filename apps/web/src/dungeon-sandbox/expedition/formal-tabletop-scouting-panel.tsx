import { RuinsBossRoomActions, ruinsBossRoomEntryVisible } from "./ruins-boss-room-actions";
import { DarkestBossRoomActions, darkestBossRoomEntryVisible } from "./darkest-boss-room-actions";
import { ExpeditionStartActions } from "./expedition-start-actions";
import { CoreTrinketActions } from "../../shared/core-trinket-actions";
import { useState } from "react";
import { readRoomTile, readActiveStygianRoom } from "@ddbg/engine";
import type { DungeonState, PendingChoice } from "@ddbg/engine";
import { readBasicQuest } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { restPoints } from "../../../../../packages/data/src/shared/quests/scout-rest";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { cachedPrintCurioUrl, lookupPrintCurioFace } from "../../card-art/resolve-print-curio-art";
import { MonsterCardFace } from "../../card-art/monster-card-face";
import { RoomCardFace } from "../../card-art/room-card-face";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import { SemanticTextLines } from "../../shared/semantic-icon-badge";
import { DungeonStanceOrder } from "./dungeon-stance-order";
import { provisionTallyLine } from "./provision-tally";
import { CurioRowItem } from "./curio-row-item";
import type { CurioCard } from "../../../../../packages/data/src/shared/curios/curio";
import type { DungeonViewProps } from "../view-props";
import { dungeonFlowStep } from "../../tabletop/phase/dungeon-flow-step";
import { ReplacementHeroActions } from "./replacement-hero-actions";
import {
  BOSS_ROOM_LABELS,
  roomDeckSummary,
  ScoutingNavigationButtons,
  ScoutingPendingChoice,
  ScoutingProvisionFieldset,
  ScoutingRoomEntryActions,
  ScoutingRoomResolutionNotice,
  formatConditionsLine,
  formatScoutingEventsLine,
  formatStatusStacksLine,
} from "./scouting-shared-blocks";

function CurioBlock({
  card,
  curio,
  phase,
  deckLength,
  discardLength,
  pendingChoice,
  dispatch,
  variant,
  onInspect,
}: {
  readonly card: CurioCard;
  readonly curio: NonNullable<NonNullable<DungeonState["curio"]>["active"]>;
  readonly phase: DungeonState["phase"];
  readonly deckLength: number;
  readonly discardLength: number;
  readonly pendingChoice: PendingChoice | null | undefined;
  readonly dispatch: DungeonViewProps["dispatch"];
  readonly variant: "active" | "settled";
  readonly onInspect: (payload: CardInspectPayload) => void;
}) {
  if (!curio) return null;
  const testId = variant === "active" ? "dungeon-curio" : "dungeon-curio-settled";
  const curioArt = lookupPrintCurioFace(card.id, "front");
  const curioArtUrl = curioArt ? cachedPrintCurioUrl(curioArt.faceEntry) : undefined;
  return (
    <div className="panel" data-testid={testId} data-curio-variant={variant}>
      <div className="dungeon-room-card-row">
        <button
          type="button"
          className="tt-detail__zoom-btn"
          aria-label={`放大查看奇物卡 ${card.name}`}
          onClick={() =>
            onInspect({
              title: `Curio · ${card.name}`,
              subtitle: `p${card.source.page} · ${curio.protected ? "抽卡前已使用 Torch" : "未使用 Torch"}`,
              imageUrl: curioArtUrl,
              imageAlt: card.name,
              summaryZh: card.text,
              textLines: card.rows.map((r) => r.printed),
            })
          }
        >
          <CoreboxPrintCardFace deck="curio" cardId={card.id} label={card.name} />
          <span className="tt-detail__zoom-hint" aria-hidden="true">
            点击放大
          </span>
        </button>
        <div>
          <h3>
            {variant === "settled" ? "已结算 · " : ""}
            Curio · {card.name}
            {variant === "active" ? "" : ` · p${card.source.page}`}
          </h3>
          {variant === "active" && <p className="tt-curio-teaser">{card.text}</p>}
          {variant === "active" && (
            <p className="muted tt-curio-rules-hint">
              按卡面行序结算；死亡取消剩余效果。Torch 仅改变光照。
            </p>
          )}
          <p>
            {curio.heroId || "（无处理英雄记录）"} · 抽卡前{" "}
            {curio.protected ? "已使用 Torch" : "未使用 Torch"}
            {variant === "settled" && (
              <>
                {" "}
                · 牌池剩余 {deckLength} · 弃牌 {discardLength}
              </>
            )}
          </p>
        </div>
      </div>
      {variant === "active" && (
        <ul className="curio-row-list">
          {card.rows.map((r, i) => (
            <CurioRowItem key={i} row={r} protectedByTorch={curio.protected} />
          ))}
        </ul>
      )}
      {variant === "active" && phase === "awaitingCurio" && (
        <button
          className="ov-btn-primary"
          disabled={!!pendingChoice}
          onClick={() => dispatch({ type: "resolveDungeonCurio" })}
        >
          结算当前 Curio
        </button>
      )}
      {variant === "active" && curio.blockedReason && <p role="status">{curio.blockedReason}</p>}
      {variant === "settled" && (
        <details>
          <summary>查看 Curio 卡面全文与行效果</summary>
          <p>{card.text}</p>
          <ul className="curio-row-list">
            {card.rows.map((r, i) => (
              <CurioRowItem key={i} row={r} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function FormalTabletopScoutingPanel({
  game,
  dispatch,
  events,
  commands,
  pendingChoice,
}: Pick<DungeonViewProps, "game" | "dispatch" | "events" | "commands"> & {
  readonly pendingChoice: PendingChoice | null | undefined;
}) {
  const [provisionTarget, setProvisionTarget] = useState("hero-0");
  const [inspectPayload, setInspectPayload] = useState<CardInspectPayload | null>(null);
  const d = game.dungeon!;
  const currentRoom = d.rooms.find((r) => r.id === d.position);
  const quest = readBasicQuest(d.questDistribution);

  const activeCurio = d.curio?.active;
  const activeCurioCard = activeCurio
    ? d.curio!.cards.find((c) => c.id === activeCurio.cardId)
    : undefined;
  const lastCurio = d.curio?.last;
  const lastCurioCard = lastCurio
    ? d.curio!.cards.find((c) => c.id === lastCurio.cardId)
    : undefined;

  const pendingRolls =
    d.exploration?.rolls?.filter((r) => !r.resolved).map((r) => `${r.id} ${r.face}（待结算）`) ??
    [];
  const settledRolls =
    d.exploration?.rolls?.filter((r) => r.resolved).map((r) => `${r.id} ${r.face}（已结算）`) ?? [];

  const pendingBlock = (
    <ScoutingPendingChoice pendingChoice={pendingChoice} gold={d.gold} dispatch={dispatch} />
  );

  const eventLine = formatScoutingEventsLine(d, events);

  return (
    <div className="tt-scouting-tabletop ov-exploration-stage">
      <CoreTrinketActions game={game} send={dispatch} />
      <div
        className="tt-scouting-tabletop__decisions ov-frame"
        style={{ padding: "0.85rem" }}
        data-testid="dungeon-exploration-decisions"
      >
        <p className="ov-label" style={{ marginBottom: "0.35rem" }}>
          当前决策 / ACTIVE DECISION
        </p>
        <DungeonStanceOrder game={game} dispatch={dispatch} />
        {d.mustLeaveRoomId === d.position && (
          <p className="tt-alert" role="status">
            战斗按逃跑收尾：本房间未清理，须先离开才能再次进入。
          </p>
        )}
        {pendingBlock}
        {d.phase === "blockedPressure" && (
          <button onClick={() => dispatch({ type: "resolveDungeonPressure" })}>恢复意志检定</button>
        )}
        <ScoutingRoomResolutionNotice d={d} alertStyle />
        {d.roomCards?.active &&
          (() => {
            const active = d.roomCards.active;
            const bossRoomName = BOSS_ROOM_LABELS[active.cardId];
            if (bossRoomName) {
              return (
                <div className="panel" data-testid="dungeon-room-card">
                  <div className="dungeon-room-card-row">
                    <RoomCardFace roomCardId={active.cardId} label={bossRoomName} />
                    <div>
                      <h3>{bossRoomName}</h3>
                      <RuinsBossRoomActions dungeon={d} dispatch={dispatch} />
                    </div>
                  </div>
                </div>
              );
            }
            const roomCard = d.roomCards.cards.find((c) => c.id === active.cardId);
            if (!roomCard) return null;
            const stygianCard = readActiveStygianRoom(d);
            const label = stygianCard ? `${stygianCard.name} · Stygian` : roomCard.name;
            const selectedTile = readRoomTile(roomCard, active.tileId);
            return (
              <div className="panel" data-testid="dungeon-room-card">
                <div className="dungeon-room-card-row">
                  <RoomCardFace
                    key={stygianCard?.id ?? roomCard.id}
                    roomCardId={stygianCard?.id ?? roomCard.id}
                    label={label}
                  />
                  <div>
                    <h3>{label}</h3>
                    {active.tileId && selectedTile.status === "matched" && (
                      <p>
                        已匹配 {selectedTile.tile.name}，{selectedTile.tile.areas.length} 个区域。
                      </p>
                    )}
                    {!ruinsBossRoomEntryVisible(d) &&
                      !darkestBossRoomEntryVisible(d) &&
                      active.blockedReason && <p role="status">{active.blockedReason}</p>}
                    <RuinsBossRoomActions dungeon={d} dispatch={dispatch} />
                    <DarkestBossRoomActions dungeon={d} dispatch={dispatch} />
                  </div>
                </div>
                {!roomCard.boss &&
                  active.tileId &&
                  !(d.darkest ? d.darkest.ordinaryDeployment : d.monsterPool?.active) && (
                    <button
                      className="ov-btn-primary"
                      onClick={() => dispatch({ type: "prepareDungeonMonsters" })}
                    >
                      {d.darkest ? "布置房间怪物" : "抽取怪物并记录部署"}
                    </button>
                  )}
                {active.tileId && d.darkest?.ordinaryDeployment && (
                  <button
                    className="ov-btn-primary"
                    onClick={() => dispatch({ type: "startDungeonBattle" })}
                  >
                    进入房间战斗
                  </button>
                )}
                {d.monsterPool?.active && (
                  <div data-testid="dungeon-monsters">
                    <button
                      className="ov-btn-primary"
                      onClick={() => dispatch({ type: "startDungeonBattle" })}
                    >
                      进入房间战斗
                    </button>
                    {d.monsterPool.active.monsters.map((m) => {
                      const card = d.monsterPool!.cards.find((c) => c.combatCardId === m.cardId)!;
                      return (
                        <div key={m.instanceId} className="dungeon-monster-deploy-row">
                          <MonsterCardFace
                            monsterCardId={card.combatCardId}
                            label={card.name}
                            size="chip"
                          />
                          <p>
                            {card.name} · {m.instanceId} → {m.areaId}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        {activeCurioCard && activeCurio && (
          <CurioBlock
            card={activeCurioCard}
            curio={activeCurio}
            phase={d.phase}
            deckLength={d.curio!.deck?.length ?? 24}
            discardLength={d.curio!.discard.length}
            pendingChoice={pendingChoice}
            dispatch={dispatch}
            variant="active"
            onInspect={setInspectPayload}
          />
        )}
        {pendingRolls.length > 0 && (
          <p data-testid="dungeon-rolls" className="tt-alert" role="status">
            {pendingRolls.join(" · ")}
          </p>
        )}
        <ReplacementHeroActions game={game} dispatch={dispatch} />
      </div>

      <div
        className="tt-scouting-tabletop__commands ov-frame ov-commandbar"
        data-testid="dungeon-exploration-commands"
      >
        <p className="ov-label" style={{ margin: "0 0.5rem 0 0" }}>
          探索命令
        </p>
        <ScoutingRoomEntryActions
          d={d}
          currentRoom={currentRoom}
          pendingChoice={pendingChoice}
          dispatch={dispatch}
        />
        {d.phase === "awaitingProvisions" && (
          <ExpeditionStartActions
            dungeon={d}
            formal={true}
            pending={!!pendingChoice}
            dispatch={dispatch}
          />
        )}
        <ScoutingNavigationButtons
          game={game}
          questId={quest?.id}
          pendingChoice={pendingChoice}
          dispatch={dispatch}
        />
        {d.phase === "awaitingHazards" && !d.exploration?.rolls && (
          <button
            className="ov-btn-primary"
            disabled={!!pendingChoice}
            onClick={() => dispatch({ type: "rollDungeonExploration" })}
          >
            掷探索骰并开始结算
          </button>
        )}
        {quest?.id === "quest:p003" && (
          <p className="muted">Fundraiser：未达巢穴目标可提前离开并跳过捐献。</p>
        )}
        <ScoutingProvisionFieldset
          d={d}
          provisionTarget={provisionTarget}
          setProvisionTarget={setProvisionTarget}
          dispatch={dispatch}
        />
      </div>

      <details
        className="tt-scouting-tabletop__archive ov-frame"
        style={{ padding: "0.65rem 0.85rem" }}
        data-testid="dungeon-exploration-archive"
      >
        <summary>探索记录与牌池（只读，不代替当前决策）</summary>
        <p data-testid="dungeon-checkpoint">{dungeonFlowStep(game)}</p>
        <p data-testid="dungeon-bonus">
          下一次探索：每人 {(d.mode === "radiant" ? 1 : 2) - (d.scoutBonus ? 1 : 0)} 骰 · {d.mode}
        </p>
        <p data-testid="dungeon-firewood">
          {quest?.name ?? "任务"} 柴火：
          {(d.darkest?.excavation?.originalRest ?? d.rest)?.used
            ? "已弃置"
            : d.rest
              ? `可用（${restPoints(d.rest.questId)}点）`
              : "无已核实柴火"}
        </p>
        <p data-testid="dungeon-provision-count">
          公共补给（{d.explorationSetup!.provisions.length}/16）
        </p>
        <p data-testid="dungeon-provisions">剩余补给：{provisionTallyLine(d)}</p>
        <p data-testid="dungeon-gold">共享金币：{d.gold}</p>
        <p data-testid="dungeon-pressure">
          {d.heroes
            .map(
              (h) =>
                `${h.id} 压力 ${h.stress} · 伤口 ${h.wounds}/${h.life}${h.dead ? "（阵亡）" : ""}`,
            )
            .join(" · ")}
        </p>
        <p data-testid="dungeon-conditions">{formatConditionsLine(d)}</p>
        <p data-testid="dungeon-status-stacks">{formatStatusStacksLine(d)}</p>
        {settledRolls.length > 0 && (
          <p data-testid="dungeon-rolls-settled">{settledRolls.join(" · ")}</p>
        )}
        {lastCurioCard && lastCurio && (
          <CurioBlock
            card={lastCurioCard}
            curio={lastCurio}
            phase={d.phase}
            deckLength={d.curio!.deck?.length ?? 24}
            discardLength={d.curio!.discard.length}
            pendingChoice={pendingChoice}
            dispatch={dispatch}
            variant="settled"
            onInspect={setInspectPayload}
          />
        )}
        {d.roomCards?.active &&
          (() => {
            const active = d.roomCards.active;
            const roomCard = d.roomCards.cards.find((c) => c.id === active.cardId);
            if (!roomCard) return null;
            const stygianCard = readActiveStygianRoom(d);
            const printedCard = stygianCard ?? roomCard;
            const selectedTile = readRoomTile(roomCard, active.tileId);
            return (
              <details>
                <summary>
                  房间牌池与印刷转录（{roomCard.name}
                  {stygianCard && " · Stygian"}）
                </summary>
                <p>
                  {roomDeckSummary(roomCard.location, d.roomCards.deck)} · 印刷页{" "}
                  {printedCard.source.page}
                </p>
                {active.tileId && selectedTile.status === "matched" && (
                  <p>
                    部署：英雄{" "}
                    {[...new Set(Object.values(selectedTile.deployment.heroes))].join(" / ")}；怪物{" "}
                    {[...new Set(Object.values(selectedTile.deployment.monsters))].join(" / ")}
                  </p>
                )}
                <SemanticTextLines lines={printedCard.printedLines} />
              </details>
            );
          })()}
        {d.monsterPool?.active && (
          <p>
            怪物池余牌 {d.monsterPool.remaining!.length} · 弃牌 {d.monsterPool.discarded.length}
          </p>
        )}
        {eventLine ? (
          <p data-testid="dungeon-events">{eventLine}</p>
        ) : (
          <p data-testid="dungeon-events" className="muted">
            暂无本回合事件文本（完整记录见顶栏「日志」）。
          </p>
        )}
        <p className="muted">
          命令 {commands.length} · 布置 RNG 游标 {d.cursor} · 探索按当前光照结算
        </p>
      </details>
      <CardInspectModal payload={inspectPayload} onClose={() => setInspectPayload(null)} />
    </div>
  );
}
