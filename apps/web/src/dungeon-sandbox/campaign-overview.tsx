import { SoundControls } from "../tabletop/sections/table-sound";
import { Journey, questBalance } from "./quest-return/journey";
import { dungeonThreatHint } from "./expedition/threat-brief";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  getBossScript,
  REGULAR_QUESTS_PER_ACT_BEFORE_FACE_THE_THREAT as regularLimit,
  readFinalFormSequence,
  type CampaignJournal,
  type GameEvent,
  type GameState,
  type FormalHeroName,
} from "@ddbg/engine";
import { CampaignIcon } from "../card-art/campaign-art";
import { AidIcon } from "../card-art/player-aid-icon";
import { HeroPortrait } from "../card-art/hero-portrait";
import { ProvisionIcon } from "../card-art/provision-icon";
import { provisionGroups } from "../shared/provision-groups";
import { heroName, playerText, partyName } from "../shared/hero-name";
import { conditionCardNames } from "../shared/card-rule-catalog";
import { dungeonFlowStep } from "../tabletop/phase/dungeon-flow-step";
import { battleStep } from "../battle/battle-step";
import { adaptQuestMetaFromGame } from "../tabletop/phase/adapt-quest-meta-from-game";
import { campaignParty } from "./campaign-party";
import { byStance } from "../shared/party-order";
import { useDungeonStore, useDungeonDisplay } from "./store";
import { useBattleShortcuts } from "../shared/battle-shortcuts";
import { TablePlayersButton } from "../shared/table-players-button";
import { usePlayers } from "../shared/table-players";
import { partySeats } from "./handoff";
import { playerEvent } from "./player-event";
import { endingHighlight } from "./quest-return/ending-highlight";
import "./campaign-overview.css";

function nextAction(game: GameState, last?: GameEvent) {
  const d = game.dungeon!;
  if (d.campaignVictory) return "战役胜利 · 已击败 Heart of Darkness";
  if (d.campaignFailure) return "战役失败 · 可导出终局回看";
  if (last?.type === "commandRefused" && last.blockedDisplacement)
    return "移动受阻，可保留当前进度并重试本战。";
  const choice =
    game.trinketChoice?.choice ??
    d.deathTrinketChoice ??
    d.replacementPreparation?.choice ??
    game.battle?.pending?.choice ??
    d.pending;
  if (game.battle?.pending?.type === "turnStartProvision" && choice === game.battle.pending.choice)
    return battleStep(game.battle).hint;
  if (choice?.id.startsWith("dungeon-starting-provisions:")) {
    const who =
      choice.actorId && choice.actorId !== "party" ? partyName(game, choice.actorId) : "全队";
    return who + "自选补给骰面 · 尚有 " + (d.startingProvisionChoices?.length ?? 1) + " 颗待选";
  }
  if (choice?.id.startsWith("hamlet-guild:")) return dungeonFlowStep(game);
  if (choice) return playerText(game, conditionCardNames(choice.prompt));
  if (d.finalFormSequence?.status === "awaitingDeployment")
    return "准备下一形态，确认部署后开始战斗";
  if (game.battle) {
    const turn = game.battle.encounter?.turn;
    if (turn?.type === "hero")
      return (
        partyName(game, turn.actorId) +
        "行动 · 剩余 " +
        turn.actions +
        " 行动" +
        (turn.mustMove ? " · 必须离开当前区域" : "")
      );
    if (turn?.type === "finished" && d.finalFormSequence) return "本形态已结束，等待结算";
    if (turn?.type === "finished")
      return turn.outcome === "victory"
        ? "战斗胜利，返回地图完成结算"
        : "四轮结束，返回地图处理撤退";
    const step = battleStep(game.battle);
    return step.label + " · " + step.hint;
  }
  if (d.finalBattleProvisions === "ready") return "最终战补给已就绪，准备形态流程";
  if (d.finalBattleProvisions === "awaiting") return "领取最终战补给";
  return dungeonFlowStep(game);
}

export function actGoal(game: GameState, journal: CampaignJournal) {
  const d = game.dungeon!;
  const act = d.darkest ? 4 : (d.campaignLevel ?? 1);
  const completed = journal.quests.filter((q) => q.act === act);
  const count = completed.filter((q) => !q.bossVictory).length;
  const final = readFinalFormSequence(game);
  if (d.campaignVictory || d.campaignFailure) return "战役已结束";
  if (final)
    return (
      "最终战 · 已完成 " +
      final.progress.completedForms.length +
      " / " +
      final.forms.length +
      " 个形态"
    );
  if (d.darkest)
    return completed.length ? "最后一次村庄准备后进入最终战" : "击败最暗地牢首领并回村";
  if (completed.some((q) => q.bossVictory))
    return act === 3 ? "首领已击败，村庄准备后进入最暗地牢" : "首领已击败，等待推进下一幕";
  if (d.bossQuestVictory) return "已击败首领，回村完成结算";
  if (d.faceTheThreatEmbarkPlan || count >= regularLimit) return "本幕目标 · 击败迫近威胁";
  return "本幕已结算 " + count + " / " + regularLimit + " 个普通任务，随后挑战首领";
}

const change = (value: number) => (value > 0 ? "+" + value : String(value));
export function LastBattle({
  report,
  game,
}: {
  report: NonNullable<CampaignJournal["last"]>;
  game: GameState;
}) {
  const d = game.dungeon!;
  const conditions = game.battle?.conditions ?? d.conditions;
  const order = byStance(campaignParty(game)).map((h) => h.id);
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  const quirk = (id: string) => conditions?.quirks.find((q) => q.id === id)?.name ?? "怪癖";
  return (
    <section className="recent-battle" aria-label="战后小结">
      <h3>
        上一场战斗 · 仅计场内{" "}
        <small>
          {report.room} · 第 {report.round} 轮 ·{" "}
          {report.outcome === "victory"
            ? "胜利"
            : report.outcome === "retreat"
              ? "撤退"
              : "战斗中止"}
        </small>
      </h3>
      <div className="recap-values">
        <span>
          <AidIcon kind="damage" /> 对敌技能伤害 <b>{report.damage}</b>（含溢出）
        </span>
        <span>
          <CampaignIcon name="supplies" /> 使用补给 <b>{report.spent}</b> 颗
        </span>
        <span>
          补给净变化 <b>{change(report.supplies)}</b>
        </span>
        {report.gold !== 0 && (
          <span>
            <CampaignIcon name="gold" /> 金币净变化 <b>{change(report.gold)}</b>
          </span>
        )}
      </div>
      <ul>
        {[...report.party]
          .sort((a, b) => rank(a.id) - rank(b.id))
          .map((p) => (
            <li key={p.id}>
              <b>{heroName(p.hero ?? "英雄")}</b>
              {p.dead && <em>阵亡</em>}
              <span data-risk={p.wounds > 0}>
                <AidIcon kind="wound" /> 伤口 {change(p.wounds)}
              </span>
              <span data-risk={p.stress > 0}>
                <AidIcon kind="stress" /> 压力 {change(p.stress)}
              </span>
              {p.disease !== undefined && (
                <span>
                  {p.disease
                    ? "患上 " +
                      (conditions?.diseases.find((c) => c.id === p.disease)?.name ?? "疾病")
                    : "疾病移除"}
                </span>
              )}
              {p.gained.map((q) => (
                <span key={q}>获得 {quirk(q)}</span>
              ))}
              {p.lost.map((q) => (
                <span key={q}>移除 {quirk(q)}</span>
              ))}
            </li>
          ))}
      </ul>
    </section>
  );
}

function OverviewBody({
  game,
  journal,
  events,
  battleFirst,
}: {
  game: GameState;
  journal: CampaignJournal;
  events: readonly GameEvent[];
  battleFirst: boolean;
}) {
  const shortcuts = useBattleShortcuts();
  const table = usePlayers((s) => s.table);
  const autoDraw = useDungeonStore((s) => s.autoDraw);
  const roundOrder = useDungeonStore((s) => s.roundOrder);
  const planning = useDungeonStore((s) => !!s.plan);
  const setRoundOrder = useDungeonStore((s) => s.setRoundOrder);
  const diceSpeed = useDungeonStore((s) => s.diceSpeed);
  const quickBattle = useDungeonStore((s) => s.quickBattle);
  const d = game.dungeon!;
  const meta = adaptQuestMetaFromGame(game);
  const current = d.darkest ? 4 : (d.campaignLevel ?? 1);
  const threat = d.activeBossThreatScriptId && getBossScript(d.activeBossThreatScriptId);
  const hint = threat && !d.hamlet && !d.hamletReturn ? dungeonThreatHint(d) : null;
  const { groups, reserved } = provisionGroups(
    game.battle?.provisions ?? d.explorationSetup?.provisions ?? [],
  );
  const recent = events
    .filter((e) => e.type !== "commandRefused" && e.message)
    .slice(-3)
    .reverse();
  const recap = journal.last && <LastBattle report={journal.last} game={game} />;
  const highlight = endingHighlight(game, events);
  return (
    <div className="overview-content">
      <div className="overview-report" role="region" aria-label="战役信息" tabIndex={0}>
        <section className="current-plan">
          <h3>
            {d.finalFormSequence ? "最终战" : (meta?.questLabel ?? d.questSummary?.name ?? "任务")}{" "}
            ·{" "}
            {game.battle?.roomName ??
              (d.hamlet ? "村庄第 " + d.hamlet.day + " 天" : d.position + " 区")}
          </h3>
          <p>{nextAction(game, events.at(-1))}</p>
          {highlight && (
            <p className="end-highlight">
              <b>{highlight.label}</b> {highlight.text}
            </p>
          )}
          <div>
            <CampaignIcon name="gold" /> {game.battle?.loot?.gold ?? d.gold} 金
            {groups.map((g) => (
              <span key={g.face} title={g.label}>
                <ProvisionIcon face={g.face} />
                {g.label} {g.items.length}
              </span>
            ))}
            {reserved > 0 && <span>净化专用 × {reserved}</span>}
          </div>
          {journal.balance && !d.finalFormSequence && !d.hamlet?.finalPreparation && (
            <aside className="current-balance">
              <b>
                {d.hamletReturn?.phase === "complete" ? "本次村庄准备" : "本趟收支（含出发前准备）"}
              </b>
              <span>{questBalance({ balance: journal.balance })}</span>
              {game.battle && <small>本场金币回到地图后计入</small>}
            </aside>
          )}
        </section>
        <Journey game={game} journal={journal} />
        {battleFirst && recap}
        <div className="overview-main">
          <section aria-label="各幕任务记录">
            <h3>战役进度 · 历次个人奖励合计 {journal.quests.reduce((n, q) => n + q.xp, 0)} XP</h3>
            <small>每趟从上次回村后开始，包含村庄准备支出。战斗与房间收入一并统计。</small>
            {(d.hamlet?.finalPreparation || d.finalFormSequence) && journal.balance && (
              <p>最终准备与决战 · {questBalance({ balance: journal.balance })}</p>
            )}
            <p>{actGoal(game, journal)}</p>
            {threat && (
              <p className="overview-threat">
                迫近威胁 · {threat.displayName}
                {hint && <small>{hint}</small>}
              </p>
            )}
            <ol className="act-path">
              {["第一幕", "第二幕", "第三幕", "最暗地牢"].map((name, i) => {
                const records = journal.quests.filter((q) => q.act === i + 1);
                return (
                  <li
                    key={name}
                    aria-current={current === i + 1 ? "step" : undefined}
                    data-complete={
                      i === 3 ? !!d.campaignVictory : records.some((q) => q.bossVictory)
                    }
                  >
                    <b>{name}</b>
                    {records.map((q, j) => (
                      <div key={j}>
                        <span>{(q.boss && getBossScript(q.boss)?.displayName) || q.name}</span>
                        <small>
                          清理 {q.cleared} 间 · 每人 +{q.xp} XP
                          {q.balance && (
                            <small style={{ display: "block" }}>{questBalance(q)}</small>
                          )}
                        </small>
                      </div>
                    ))}
                  </li>
                );
              })}
            </ol>
          </section>
          <div>
            <h3>队伍现况</h3>
            <ul className="overview-party">
              {byStance(campaignParty(game)).map((h) => {
                const life = h.life === undefined ? undefined : Math.max(0, h.life - h.wounds);
                return (
                  <li key={h.id}>
                    {h.name && <HeroPortrait name={h.name as FormalHeroName} />}
                    <div>
                      <b>{partyName(game, h.id)}</b>
                      <span data-risk={h.dead || life === 0}>
                        {h.dead
                          ? "阵亡"
                          : life === 0
                            ? "死门"
                            : "生命 " + (life === undefined ? "—" : life + "/" + h.life)}
                      </span>
                      {!h.dead && <span data-risk={h.stress >= 8}>压力 {h.stress}/10</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <h3>最近记录</h3>
            {recent.length ? (
              <ul className="overview-events">
                {recent.map((event, i) => (
                  <li key={i}>{playerEvent(game, event)}</li>
                ))}
              </ul>
            ) : (
              <p>新战役，还没有行动记录。</p>
            )}
          </div>
        </div>
        {!battleFirst && recap}
      </div>
      <section className="overview-settings" aria-label="游戏设置">
        <h3>游戏设置</h3>
        {!d.campaignVictory && !d.campaignFailure && (
          <div className="players-setting">
            <TablePlayersButton
              heroes={partySeats(game, journal).map((id) => partyName(game, id))}
            />
            {table.names.length > 1 ? table.names.join(" · ") : "分配席位，按当前决定提示交接"}
          </div>
        )}
        {!d.campaignVictory && !d.campaignFailure && (
          <label className="shortcut-check">
            <input
              type="checkbox"
              checked={roundOrder}
              aria-label="自动顺序与回合确认"
              disabled={planning}
              onChange={(e) => setRoundOrder(e.currentTarget.checked)}
            />
            自动顺序与回合确认
            <span>
              {planning
                ? "正在预演。请先结束回合或撤销全部步骤。存档仅含已提交进度。"
                : roundOrder
                  ? "每轮公开阵营顺序，自动翻牌后可用补给。英雄行动可逐步撤销，结束回合后提交。"
                  : "桌游模式 · 手动抽牌，操作立即生效。开启后若正等待抽牌，会立即翻牌。"}
            </span>
          </label>
        )}
        <label className="shortcut-check">
          掷骰动画与桌面动效
          <select
            aria-label="掷骰动画与桌面动效"
            value={diceSpeed ?? "normal"}
            onChange={(e) =>
              useDungeonStore.setState({
                diceSpeed: e.currentTarget.value as "slow" | "normal" | "fast" | "off",
              })
            }
          >
            <option value="slow">沉浸</option>
            <option value="normal">标准</option>
            <option value="fast">快速</option>
            <option value="off">关闭</option>
          </select>
          <span>本页生效 · 点击骰盘或按空格跳过</span>
        </label>
        <SoundControls />
        {!d.campaignVictory && !d.campaignFailure && (
          <label className="shortcut-check">
            <input
              type="checkbox"
              checked={quickBattle}
              onChange={(e) =>
                useDungeonStore.setState({ quickBattle: e.currentTarget.checked, quickSummary: "" })
              }
            />
            快速战斗{" "}
            <span>
              仅本页 · 遇到待选决定暂停。
              {roundOrder
                ? "自动先攻独立于快速战斗。"
                : quickBattle && autoDraw
                  ? "无可用补给、主动饰品和死门风险时，完成行动可续抽一张先攻。"
                  : "下一张先攻由你抽取。"}
            </span>
          </label>
        )}
        {!d.campaignVictory && !d.campaignFailure && (
          <label className="shortcut-check">
            <input
              type="checkbox"
              checked={shortcuts.enabled}
              onChange={(e) => shortcuts.change(e.currentTarget.checked)}
            />
            战斗快捷键 <span>D 抽先攻 · M 移动 · S 技能 · P 补给</span>
          </label>
        )}
      </section>
    </div>
  );
}

export function CampaignOverview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const { game, journal, eventLog, saveMark, commands } = useDungeonDisplay((s) => s);
  if (!game.dungeon) return null;
  const loaded = saveMark?.action === "load" && saveMark.step === commands.length;
  const last = journal.last?.step === commands.length;
  const title = loaded ? "读档摘要" : last ? "战后小结" : "战役概览";
  return (
    <>
      <button
        className="tt-top__btn overview-toggle"
        type="button"
        aria-label={loaded || last ? "战役概览 · " + title : title}
        data-highlight={loaded || last}
        aria-haspopup="dialog"
        title="查看各幕任务、队伍状态、最近记录与战后小结"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <CampaignIcon name="map" />
        {loaded ? "战役概览" : title}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <dialog
            className="campaign-overview"
            ref={dialog}
            aria-label="战役概览"
            onClose={() => setOpen(false)}
          >
            {open && (
              <>
                <header>
                  <h2>{loaded ? "战役概览 · 正在回看读入的存档" : title}</h2>
                  <span>
                    {
                      { radiant: "Radiant", standard: "标准", stygian: "Stygian" }[
                        game.dungeon.mode
                      ]
                    }{" "}
                    · 种子 {game.seed} · 第 {commands.length} 步
                  </span>
                  <button type="button" onClick={() => dialog.current?.close()}>
                    关闭
                  </button>
                </header>
                <OverviewBody
                  game={game}
                  journal={journal}
                  events={eventLog}
                  battleFirst={!loaded && last}
                />
              </>
            )}
          </dialog>,
          document.body,
        )}
    </>
  );
}
