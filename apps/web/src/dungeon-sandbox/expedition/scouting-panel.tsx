import { embarkGearIssues } from "../hamlet/embark-gear";
import { ExplorationRolls } from "./exploration-dice";
import { partyName } from "../../shared/hero-name";
import {
  RuinsBossRoomActions,
  ruinsBossRoomEntryVisible,
  locationBossRoomName,
} from "./ruins-boss-room-actions";
import { DarkestBossRoomActions, darkestBossRoomEntryVisible } from "./darkest-boss-room-actions";
import { needsInitialThreat } from "../initial-threat";
import { ExpeditionStartActions } from "./expedition-start-actions";
import { isFaceChoice, SupplyTray } from "./opening-provisions";
import { canSetDungeonStances } from "@ddbg/engine";
import { CoreTrinketActions } from "../../shared/core-trinket-actions";
import { useState, type ReactNode } from "react";
import { readRoomTile, readActiveStygianRoom } from "@ddbg/engine";
import type { PendingChoice } from "@ddbg/engine";
import { readBasicQuest } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { optionalRestPoints } from "../../../../../packages/data/src/shared/quests/scout-rest";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import { cachedPrintCurioUrl, lookupPrintCurioFace } from "../../card-art/resolve-print-curio-art";
import { RoomCardFace } from "../../card-art/room-card-face";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import { DungeonStanceOrder } from "./dungeon-stance-order";
import { formatProvisionInventoryLine } from "../../shared/choice-display-label";
import { provisionTallyLine } from "./provision-tally";
import { CurioRowItem } from "./curio-row-item";
import { HamletEventSection } from "../hamlet/hamlet-event-section";
import { QuestSummaryPanel } from "../quest-return/quest-summary-panel";
import type { DungeonViewProps } from "../view-props";
import type { DungeonState } from "@ddbg/engine";
import { QuestCardField, QuestComparison } from "../quest-setup/quest-card-field";
import { dungeonFlowStep } from "../../tabletop/phase/dungeon-flow-step";
import { FormalTabletopScoutingPanel } from "./formal-tabletop-scouting-panel";
import { ReplacementHeroActions } from "./replacement-hero-actions";
import {
  roomDeckSummary,
  deployedMonsterName,
  roomLocationLabels,
  ScoutingNavigationButtons,
  ScoutingPendingChoice,
  ScoutingProvisionFieldset,
  ScoutingRoomEntryActions,
  ScoutingRoomResolutionNotice,
  formatConditionsLine,
  formatScoutingEventsLine,
  formatStatusStacksLine,
} from "./scouting-shared-blocks";

function FormalPhaseSection({
  testId,
  extraClass,
  layout,
  children,
}: {
  readonly testId: string;
  readonly extraClass?: string;
  readonly layout: "panel" | "tabletop";
  readonly children: ReactNode;
}) {
  if (layout === "tabletop") {
    return (
      <div
        className={["tt-scouting-tabletop", "panel", "tt-formal-phase-center", extraClass]
          .filter(Boolean)
          .join(" ")}
        data-testid={testId}
      >
        <div className="tt-scouting-tabletop__decisions">{children}</div>
      </div>
    );
  }
  return (
    <section className={["panel", extraClass].filter(Boolean).join(" ")} data-testid={testId}>
      {children}
    </section>
  );
}

export function ScoutingPanel({
  navigation,
  game,
  dispatch,
  events,
  commands,
  formal,
  reset,
  pendingChoice,
  layout = "panel",
}: DungeonViewProps & {
  reset: (mode: DungeonState["mode"]) => void;
  pendingChoice: PendingChoice | null | undefined;
  layout?: "panel" | "tabletop";
  navigation?: ReactNode;
}) {
  const [provisionTarget, setProvisionTarget] = useState("hero-0");
  const [inspectPayload, setInspectPayload] = useState<CardInspectPayload | null>(null);
  const d = game.dungeon!;
  const currentRoom = d.rooms.find((r) => r.id === d.position);
  const quest = readBasicQuest(d.questDistribution);
  const shownCurio = d.curio?.active ?? d.curio?.last;
  const card = d.curio?.cards.find((c) => c.id === shownCurio?.cardId);
  const activeQuest = quest
    ? {
        id: quest.id,
        name: quest.name,
        restPoints: quest.restPoints,
        xpKind: quest.xpKind,
        ...(quest.xpKind === "flat"
          ? { flatXp: quest.flatXp }
          : quest.xpKind === "broughtBack"
            ? { roomsPerXp: quest.roomsPerXp }
            : quest.xpKind === "returnedTrinkets"
              ? {}
              : { roomsPerXp: quest.roomsPerXp, maxRooms: quest.maxRooms }),
      }
    : null;

  const pendingBlock = (
    <ScoutingPendingChoice
      game={game}
      pendingChoice={pendingChoice}
      gold={d.gold}
      dispatch={dispatch}
    />
  );

  if (d.hamletReturn || d.phase === "exited") {
    const gear = pendingChoice?.id.startsWith("hamlet-next-quest:") ? embarkGearIssues(game) : [];
    const reviewOnly =
      formal &&
      /^(hamlet-next-quest|hamlet-nomad|hamlet-trinket-scrounge:equip):/.test(
        pendingChoice?.id ?? "",
      );
    const summary = (
      <QuestSummaryPanel
        key={d.hamlet ? [d.hamlet.day, d.hamlet.phase, pendingChoice?.id].join("-") : "return"}
        game={game}
        dispatch={dispatch}
        formal={formal}
        pendingChoice={pendingChoice}
        events={events}
        commands={commands}
        returnSupplies={
          formal &&
          d.hamletReturn?.phase === "provisions" &&
          d.explorationSetup && (
            <ScoutingProvisionFieldset
              d={d}
              provisionTarget={provisionTarget}
              setProvisionTarget={setProvisionTarget}
              dispatch={dispatch}
            />
          )
        }
      />
    );
    return (
      <FormalPhaseSection
        testId="quest-return-center"
        extraClass="quest-return-center"
        layout={layout}
      >
        {gear.length > 0 && (
          <div role="alert" className="gear-warning">
            <h4>抽牌时有技能尚未装回</h4>
            <p>
              {gear
                .map(
                  (g) =>
                    g.hero + (g.missing.length ? "缺少 " + g.missing.join("、") : "有空技能槽"),
                )
                .join("，")}
              。请在「存档管理」选择「另存抽牌前进度」，导入副本后调整技能。原档不变。
            </p>
          </div>
        )}
        {pendingBlock}
        {(!formal || !d.hamlet || pendingChoice) && (
          <CoreTrinketActions game={game} send={dispatch} />
        )}
        {reviewOnly ? (
          <details className="visit-review" key={pendingChoice?.id}>
            <summary>回看村庄与本趟结算</summary>
            {summary}
          </details>
        ) : (
          summary
        )}
        {!formal && (
          <>
            <p data-testid="dungeon-checkpoint">{dungeonFlowStep(game)}</p>
            <p data-testid="dungeon-pressure">
              {d.heroes
                .map(
                  (h) =>
                    `${partyName(game, h.id)} 压力 ${h.stress}${h.dead ? (h.wounds === h.life ? "（死门死亡）" : "（心脏病死亡）") : h.resolveCardId ? ` · 意志卡 ${d.resolveCards.find((c) => c.id === h.resolveCardId)?.name}` : ""} · 伤口 ${h.wounds}/${h.life}`,
                )
                .join(" · ")}
            </p>
            <p data-testid="dungeon-provisions">剩余补给：{provisionTallyLine(d)}</p>
          </>
        )}
        {formal && !d.hamlet && d.hamletReturn?.phase === "complete" ? (
          <details className="arrival-stance">
            <summary>免费调整站位</summary>
            <DungeonStanceOrder game={game} dispatch={dispatch} />
          </details>
        ) : (
          !formal && <DungeonStanceOrder game={game} dispatch={dispatch} />
        )}
        {d.hamletReturn?.phase !== "awaitingReplacement" && (
          <ReplacementHeroActions game={game} dispatch={dispatch} />
        )}
        {!formal && (
          <>
            <p data-testid="dungeon-provision-count">
              公共补给（{d.explorationSetup?.provisions.length ?? 0}/16）
            </p>
            <p data-testid="dungeon-gold">共享金币：{d.gold}</p>
          </>
        )}
      </FormalPhaseSection>
    );
  }

  if (d.hamlet) {
    return (
      <FormalPhaseSection
        testId="hamlet-phase-center"
        extraClass="hamlet-phase-center"
        layout={layout}
      >
        {pendingBlock}
        <CoreTrinketActions game={game} send={dispatch} />
        <HamletEventSection
          game={game}
          dispatch={dispatch}
          formal={formal}
          pendingChoice={pendingChoice}
          events={events}
          commands={commands}
        />
        {!formal && <DungeonStanceOrder game={game} dispatch={dispatch} />}
        <p data-testid="dungeon-checkpoint">{dungeonFlowStep(game)}</p>
        <p data-testid="dungeon-provision-count">
          公共补给（{d.explorationSetup?.provisions.length ?? 0}/16）
        </p>
        <p data-testid="dungeon-gold">共享金币：{d.gold}</p>
      </FormalPhaseSection>
    );
  }

  if (formal && d.phase === "awaitingProvisions") {
    return (
      <FormalPhaseSection
        testId="expedition-prep-center"
        extraClass="expedition-prep-center"
        layout={layout}
      >
        <div
          className="expedition-prep-inline"
          aria-label="出征准备"
          data-testid="expedition-prep-inline"
        >
          <h2>{needsInitialThreat(d) ? "抽取迫近威胁" : "开局补给"}</h2>
          <small>{needsInitialThreat(d) ? "本幕威胁确定后领取补给" : "领完补给后进入地图"}</small>
          {activeQuest ? (
            <QuestCardField quests={[activeQuest]} questId={activeQuest.id} readOnly />
          ) : (
            <p>{d.darkest ? "最暗地牢" : "当前任务"}</p>
          )}
        </div>
        <ExpeditionStartActions
          dungeon={d}
          formal={formal}
          pending={!!pendingChoice}
          dispatch={dispatch}
        />
        {!pendingChoice && activeQuest && <QuestComparison quest={activeQuest} />}
        {pendingBlock}
        {!isFaceChoice(pendingChoice) &&
          !pendingChoice?.id.startsWith("dungeon-lost-shipment:") && <SupplyTray d={d} />}
        {canSetDungeonStances(game) && <DungeonStanceOrder game={game} dispatch={dispatch} />}
      </FormalPhaseSection>
    );
  }

  const tabletop = formal && layout === "tabletop";
  if (tabletop) {
    return (
      <FormalTabletopScoutingPanel
        navigation={navigation}
        game={game}
        dispatch={dispatch}
        events={events}
        commands={commands}
        pendingChoice={pendingChoice}
      />
    );
  }
  const PanelTag = "section";
  const panelClass = "panel";

  return (
    <PanelTag className={panelClass}>
      <h2>侦察流程</h2>
      <DungeonStanceOrder game={game} dispatch={dispatch} />
      {d.mustLeaveRoomId === d.position && (
        <p>战斗按逃跑收尾：本房间未清理，须先离开才能再次进入。</p>
      )}
      <p data-testid="dungeon-pressure">
        {d.heroes
          .map(
            (h) =>
              `${partyName(game, h.id)} 压力 ${h.stress}${h.dead ? (h.wounds === h.life ? "（死门死亡）" : "（心脏病死亡）") : h.resolveCardId ? ` · 意志卡 ${d.resolveCards.find((c) => c.id === h.resolveCardId)?.name}` : ""} · 伤口 ${h.wounds}/${h.life}`,
          )
          .join(" · ")}
      </p>
      <p data-testid="dungeon-bonus">
        下一次探索：每人 {(d.mode === "radiant" ? 1 : 2) - (d.scoutBonus ? 1 : 0)} 骰 · {d.mode}
      </p>
      <p data-testid="dungeon-conditions">{formatConditionsLine(d)}</p>
      <CoreTrinketActions game={game} send={dispatch} />
      <div data-testid="dungeon-trinkets">
        <p>携带饰品：</p>
        {d.trinkets?.held.length ? (
          <div className="trinket-held-row">
            {d.trinkets.held.map((h) => {
              const trinketCard = d.trinkets!.cards.find((c) => c.id === h.cardId)!;
              return (
                <CoreboxPrintCardFace
                  key={`${h.heroId}-${h.cardId}`}
                  deck="trinket"
                  cardId={h.cardId}
                  face={h.face === "upright" ? "front" : "back"}
                  size="sm"
                  label={`${h.heroId} · ${trinketCard.name}（${h.face === "upright" ? "正面" : "反面"}）`}
                />
              );
            })}
          </div>
        ) : (
          <p>无</p>
        )}
      </div>
      {!formal && (
        <>
          <button onClick={() => reset("standard")}>重置标准模式</button>{" "}
          <button onClick={() => reset("radiant")}>重置 Radiant</button>
        </>
      )}
      {d.phase === "blockedPressure" && (
        <button onClick={() => dispatch({ type: "resolveDungeonPressure" })}>恢复意志检定</button>
      )}
      <ScoutingRoomEntryActions
        d={d}
        currentRoom={currentRoom}
        pendingChoice={pendingChoice}
        dispatch={dispatch}
      />
      {d.roomCards?.active &&
        (() => {
          const active = d.roomCards.active;
          const bossRoom = locationBossRoomName(active.cardId);
          if (bossRoom) {
            return (
              <div className="panel" data-testid="dungeon-room-card">
                <RoomCardFace roomCardId={active.cardId} label={bossRoom} />
                <RuinsBossRoomActions dungeon={d} dispatch={dispatch} />
              </div>
            );
          }
          const roomCard = d.roomCards.cards.find((c) => c.id === active.cardId);
          if (!roomCard) return null;
          const stygianCard = readActiveStygianRoom(d);
          const printedCard = stygianCard ?? roomCard;
          const label = stygianCard ? `${stygianCard.name} · Stygian` : roomCard.name;
          const selectedTile = readRoomTile(roomCard, active.tileId);
          return (
            <div className="panel" data-testid="dungeon-room-card">
              <div className="dungeon-room-card-row">
                <RoomCardFace key={printedCard.id} roomCardId={printedCard.id} label={label} />
                <div>
                  <h3>
                    {label} · {roomLocationLabels[roomCard.location]} {roomCard.number}
                  </h3>
                  <p>
                    {roomDeckSummary(roomCard.location, d.roomCards.deck)} · 印刷页{" "}
                    {printedCard.source.page}
                  </p>
                  <p>地点与 Boss 分堆。转录保留原文和图标 ID。</p>
                </div>
              </div>
              <details>
                <summary>查看卡面转录（含未解释图标）</summary>
                {printedCard.printedLines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </details>
              {active.tileId && selectedTile.status === "matched" && (
                <p>
                  已匹配 {selectedTile.tile.name}（部署已核实），
                  {selectedTile.tile.areas.length} 个区域，英雄部署{" "}
                  {[...new Set(Object.values(selectedTile.deployment.heroes))].join(" / ")}
                  ，怪物部署{" "}
                  {[...new Set(Object.values(selectedTile.deployment.monsters))].join(" / ")}。
                </p>
              )}
              {!ruinsBossRoomEntryVisible(d) &&
                !darkestBossRoomEntryVisible(d) &&
                active.blockedReason &&
                !active.tileId && <p role="status">{active.blockedReason}</p>}
              <RuinsBossRoomActions dungeon={d} dispatch={dispatch} />
              <DarkestBossRoomActions dungeon={d} dispatch={dispatch} />
              {!roomCard.boss &&
                active.tileId &&
                !(d.darkest ? d.darkest.ordinaryDeployment : d.monsterPool?.active) && (
                  <button onClick={() => dispatch({ type: "prepareDungeonMonsters" })}>
                    {d.darkest ? "布置房间怪物" : "抽取怪物并记录部署"}
                  </button>
                )}
              {active.tileId && d.darkest?.ordinaryDeployment && (
                <button onClick={() => dispatch({ type: "startDungeonBattle" })}>
                  进入房间战斗
                </button>
              )}
              {d.monsterPool?.active && (
                <div data-testid="dungeon-monsters">
                  <button onClick={() => dispatch({ type: "startDungeonBattle" })}>
                    进入房间战斗
                  </button>
                  <p>
                    怪物池 · 余牌 {d.monsterPool.remaining?.length ?? "—"} · 部署{" "}
                    {d.monsterPool.active.monsters.length} · 弃牌 {d.monsterPool.discarded.length}
                  </p>
                  {d.monsterPool.active.monsters.map((m) => (
                    <p key={m.instanceId}>
                      {deployedMonsterName(d, m.cardId)} · {m.instanceId} ·{" "}
                      {
                        {
                          aggressive: "进攻",
                          defensive: "防御",
                          ranged: "远程",
                          support: "支援",
                        }[m.stance]
                      }{" "}
                      → {m.areaId} · 占 {m.stanceSlots} 格
                    </p>
                  ))}
                  <p>原牌与余牌已保留，等待正式战斗接线。</p>
                </div>
              )}
            </div>
          );
        })()}
      <ScoutingRoomResolutionNotice d={d} />
      {d.phase === "awaitingProvisions" && (
        <ExpeditionStartActions
          dungeon={d}
          formal={formal}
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
      <p data-testid="dungeon-firewood">
        {quest?.name ?? "任务"} 柴火：
        {(d.darkest?.excavation?.originalRest ?? d.rest)?.used
          ? "已弃置"
          : d.rest && (optionalRestPoints(d.rest.questId) ?? 0) > 0
            ? `可用（${optionalRestPoints(d.rest.questId)}点）`
            : "无柴火"}
      </p>
      {d.rest && (
        <p className="muted">
          休息时，每名英雄的 Life 和压力按各自分配总量恢复，相关怪癖各触发一次。
        </p>
      )}
      <p className="muted">原路返回不掷骰，每条已走过的边全员压力 +1；包含灰点、岔路与起点出入。</p>
      {d.phase === "awaitingHazards" && !d.exploration?.rolls && (
        <button
          disabled={!!pendingChoice}
          onClick={() => dispatch({ type: "rollDungeonExploration" })}
        >
          掷探索骰并开始结算
        </button>
      )}
      <p data-testid="dungeon-provision-count">
        公共补给（{d.explorationSetup!.provisions.length}/16）
      </p>
      <p data-testid="dungeon-status-stacks">{formatStatusStacksLine(d)}</p>
      <p data-testid="dungeon-provisions">
        剩余补给：
        {(() => {
          const tallies = new Map<string, number>();
          for (const p of d.explorationSetup!.provisions) {
            tallies.set(p.face, (tallies.get(p.face) ?? 0) + 1);
          }
          const parts = [...tallies.entries()].map(([face, count]) =>
            formatProvisionInventoryLine(face, count),
          );
          return parts.join(" · ") || "无";
        })()}
      </p>
      <p data-testid="dungeon-gold">共享金币：{d.gold}</p>
      {quest?.id === "quest:p003" && (
        <p>Fundraiser最低目标：清理一间巢穴；未达目标可提前离开，保留金币并跳过捐献。</p>
      )}
      <QuestSummaryPanel
        game={game}
        dispatch={dispatch}
        formal={formal}
        pendingChoice={pendingChoice}
        events={events}
        commands={commands}
      />
      <ScoutingProvisionFieldset
        d={d}
        provisionTarget={provisionTarget}
        setProvisionTarget={setProvisionTarget}
        dispatch={dispatch}
      />
      {card && shownCurio && (
        <div className="panel" data-testid="dungeon-curio">
          <div className="dungeon-room-card-row">
            <button
              type="button"
              className="tt-detail__zoom-btn"
              aria-label={`放大查看奇物卡 ${card.name}`}
              onClick={() => {
                const art = lookupPrintCurioFace(card.id, "front");
                setInspectPayload({
                  title: `奇物 · ${card.name}`,
                  subtitle: `p${card.source.page} · ${shownCurio.protected ? "抽卡前已使用火把" : "未使用火把"}`,
                  imageUrl: art ? cachedPrintCurioUrl(art.faceEntry) : undefined,
                  imageAlt: card.name,
                  summaryZh: card.text,
                  textLines: card.rows.map((r) => r.printed),
                });
              }}
            >
              <CoreboxPrintCardFace deck="curio" cardId={card.id} label={card.name} />
              <span className="tt-detail__zoom-hint" aria-hidden="true">
                点击放大
              </span>
            </button>
            <div>
              <h3>
                奇物 · {card.name} · p{card.source.page}
              </h3>
              <p>{card.text}</p>
              <p>
                按卡面行序结算，新疾病／怪癖影响后续行；死亡取消剩余效果和未发奖励。行间使用火把只改变光照。
              </p>
              <p>
                {shownCurio.heroId ? partyName(game, shownCurio.heroId) : "等待选择处理英雄"} ·
                抽卡前
                {shownCurio.protected ? "已使用火把" : "未使用火把"} · 牌池剩余{" "}
                {d.curio!.deck?.length ?? 24} · 弃牌 {d.curio!.discard.length}
              </p>
            </div>
          </div>
          <ul className="curio-row-list">
            {card.rows.map((r, i) => (
              <CurioRowItem key={i} row={r} protectedByTorch={shownCurio.protected} />
            ))}
          </ul>
          {d.phase === "awaitingCurio" && (
            <button
              disabled={!!pendingChoice}
              onClick={() => dispatch({ type: "resolveDungeonCurio" })}
            >
              结算当前奇物
            </button>
          )}
          {d.curio!.active?.blockedReason && <p role="status">{d.curio!.active.blockedReason}</p>}
        </div>
      )}
      <CardInspectModal payload={inspectPayload} onClose={() => setInspectPayload(null)} />
      {!pendingChoice?.id.startsWith("dungeon-die:") && <ExplorationRolls game={game} />}
      <ReplacementHeroActions game={game} dispatch={dispatch} />
      {pendingBlock}
      <p data-testid="dungeon-checkpoint">{dungeonFlowStep(game)}</p>
      <p data-testid="dungeon-events">{formatScoutingEventsLine(d, events)}</p>
      <p className="muted">
        命令 {commands.length} · 布置 RNG 游标 {d.cursor} · 探索按当前光照结算
      </p>
    </PanelTag>
  );
}
