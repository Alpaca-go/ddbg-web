import { useBattleShortcuts } from "../../shared/battle-shortcuts";
import { heroName } from "../../shared/hero-name";
import {
  readInitiativeActor,
  type BattleEntity,
  type EncounterState,
  type GameState,
} from "@ddbg/engine";
import { monsterNumbers, TokenFace } from "../../battle/battle-insight";

type Side = "hero" | "monster";
type Candidate = { actor: BattleEntity; name: string } | undefined;
type Outlook = { hero: Candidate; monster: Candidate | "pending" };

/** 仅预览当前姿态下的候选。牌堆只用于计数，不读牌序，也不执行回合结束效果。 */
export function initiativeOutlook(
  game: GameState,
  name: (id: string) => string,
  fourRoundLimit: boolean,
): Outlook | undefined {
  const battle = game.battle;
  const encounter = battle?.encounter;
  if (!battle || !encounter || !encounter.deck.length) return;
  const { turn, actedIds, deck } = encounter;
  if (turn.type === "finished" || turn.type === "halted") return;

  // 查询器只在等待抽牌时响应。行动中仅在只读副本中排除当前角色。
  const waiting: GameState =
    turn.type === "awaitingInitiative"
      ? game
      : {
          ...game,
          battle: {
            ...battle,
            encounter: {
              ...encounter,
              actedIds: [...actedIds, turn.actorId],
              turn: { type: "awaitingInitiative" },
            },
          },
        };
  const entities = battle.entities;
  function candidate(side: Side): Candidate {
    if (!deck.includes(side)) return;
    const actor = readInitiativeActor(waiting, side);
    if (!actor) return;
    if (side === "hero") return { actor, name: heroName(actor.hero ?? name(actor.id)) };
    const number = monsterNumbers(entities).get(actor.id);
    const label = name(actor.id);
    return {
      actor,
      name: number + " · " + (label === actor.id || label === actor.monsterCardId ? "怪物" : label),
    };
  }
  // 首领可能连续行动，配额在回合结算时更新。
  const pending = !fourRoundLimit && turn.type === "monster" && deck.includes("monster");
  return { hero: candidate("hero"), monster: pending ? "pending" : candidate("monster") };
}

function InitiativeRow({ side, count, next }: { side: Side; count: number; next: Outlook[Side] }) {
  const label = side === "hero" ? "英雄" : "怪物";
  return (
    <div className="initiative-row" data-side={side} data-empty={!count}>
      <span>
        {label} <strong>{count}</strong>
      </span>
      {next && next !== "pending" ? (
        <span
          className="initiative-next"
          title={"按当前姿态，抽到" + label + "时由 " + next.name + " 行动"}
          data-candidate-id={next.actor.id}
        >
          <TokenFace e={next.actor} fallback={label[0]!} />
          <b>{next.name}</b>
        </span>
      ) : (
        <span className="muted">
          {!count ? "本轮已抽完" : next === "pending" ? "回合结算后确定" : "无人可行动"}
        </span>
      )}
    </div>
  );
}

/** 正式先攻只读取当前遭遇，避免从 mock 补齐未知值。 */
export function InitiativeDeck({
  encounter,
  candidates,
  outlook,
  lastRound,
  candidatesOnly = false,
}: {
  encounter: EncounterState | undefined;
  candidatesOnly?: boolean;
  lastRound?: boolean;
  outlook?: Outlook | undefined;
  candidates?: Partial<Record<"hero" | "monster", string>>;
}) {
  const total = encounter?.deck.length;
  const heroes = encounter?.deck.filter((side) => side === "hero").length ?? 0;
  const monsters = (total ?? 0) - heroes;
  const turn = encounter?.turn;
  const ended = turn?.type === "finished" || turn?.type === "halted";
  const singleSide = !heroes ? "仅剩怪物牌" : !monsters ? "仅剩英雄牌" : "";
  return (
    <>
      {!candidatesOnly && (
        <div className="initiative-order">
          <div className="initiative-columns">
            <span data-testid="formal-initiative-remaining">余牌 {total ?? "—"} 张</span>
            {lastRound ? (
              <strong className="initiative-warning">最后一轮 · 未胜将撤退</strong>
            ) : outlook ? (
              <span title="按当前姿态预览，换位或阵亡后可能变化">
                {singleSide || "下次先攻候选"}
              </span>
            ) : null}
          </div>
          {encounter && !ended && total ? (
            <div
              className="initiative-sides"
              role="group"
              aria-label={"英雄 " + heroes + " · 怪物 " + monsters}
            >
              <InitiativeRow side="hero" count={heroes} next={outlook?.hero} />
              <InitiativeRow side="monster" count={monsters} next={outlook?.monster} />
            </div>
          ) : (
            <div className="initiative-empty">
              {ended ? "本场战斗结束" : encounter ? "本轮先攻牌已抽完" : "开战后显示先攻顺序"}
            </div>
          )}
        </div>
      )}
      {candidates && (
        <div className="tt-init__candidates">
          {candidates.hero && (
            <div>
              抽到英雄时 · <b>{candidates.hero}</b>
            </div>
          )}
          {candidates.monster && (
            <div>
              抽到怪物时 · <b>{candidates.monster}</b>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export function FormalBattleInitiative({
  encounter,
  outlook,
  fourRoundLimit = true,
  intermission,
  entityName,
  revealed,
  quick,
  orderMode,
  reviewNote,
}: {
  readonly reviewNote?: string | undefined;
  readonly orderMode?: { enabled: boolean; change: (enabled: boolean) => void; locked: boolean };
  readonly quick?: {
    enabled: boolean;
    settings?: import("react").ReactNode;
    summary: string;
    change: (enabled: boolean) => void;
  };
  readonly fourRoundLimit?: boolean;
  readonly intermission?: { completed: number; total: number };
  readonly encounter: EncounterState | undefined;
  readonly outlook?: Outlook | undefined;
  readonly revealed: readonly ("hero" | "monster")[];
  readonly entityName: (id: string) => string;
}) {
  const shortcuts = useBattleShortcuts();
  const turn = encounter?.turn;
  const ordered = orderMode?.enabled;
  const upcoming =
    ordered && turn?.type !== "finished" && turn?.type !== "halted" ? (encounter?.deck ?? []) : [];
  const sequence = ordered ? [...revealed, ...upcoming] : revealed;
  const playing = turn?.type === "hero" || turn?.type === "monster";
  const lastRound =
    fourRoundLimit &&
    encounter?.round === 4 &&
    turn?.type !== "finished" &&
    turn?.type !== "halted";
  const status =
    turn?.type === "hero"
      ? heroName(entityName(turn.actorId)) + " · 剩余 " + turn.actions + " 行动"
      : turn?.type === "monster"
        ? entityName(turn.actorId) + " · 怪物回合"
        : turn?.type === "finished"
          ? "本场战斗结束"
          : "";
  return (
    <section
      className="tt-init tt-init--formal"
      aria-label={intermission ? "最终战形态交接" : status ? "战斗顺序 · " + status : "战斗顺序"}
      data-testid="tabletop-initiative"
    >
      <div className="initiative-title">
        <h3 className="tt-init__title">{intermission ? "最终战" : "战斗顺序"}</h3>
        {!intermission && (
          <div
            className="tt-init__round"
            data-last={lastRound}
            title={fourRoundLimit ? "第 4 轮结束仍有怪物时，将被迫撤退" : "本战没有轮数上限"}
          >
            第 <strong>{encounter?.round ?? "—"}</strong>
            {fourRoundLimit ? " / 4 轮" : " 轮 · 无上限"}
          </div>
        )}
        {quick && (
          <label title="仅本页。连续处理当前角色没有选择的步骤，遇到补给、饰品或玩家决定时暂停。">
            <input
              type="checkbox"
              aria-label="快速战斗"
              checked={quick.enabled}
              onChange={(e) => quick.change(e.currentTarget.checked)}
            />
            快速
          </label>
        )}
      </div>

      {intermission ? (
        <>
          <p className="tt-init__round" role="status">
            已击败 {intermission.completed} / {intermission.total} 个形态
          </p>
          <p>等待部署下一形态</p>
        </>
      ) : (
        <>
          {fourRoundLimit && (
            <ol className="tt-init__round-track" aria-label="回合轨" data-last={lastRound}>
              {[1, 2, 3, 4].map((round) => (
                <li
                  key={round}
                  title={"第 " + round + " 轮"}
                  data-past={round < (encounter?.round ?? 0)}
                  aria-current={encounter?.round === round ? "step" : undefined}
                >
                  <span className="sr-only">{round}</span>
                </li>
              ))}
            </ol>
          )}
          {reviewNote ? (
            <div className="initiative-order">
              <strong className="initiative-empty">{reviewNote}</strong>
            </div>
          ) : (
            <InitiativeDeck encounter={encounter} outlook={outlook} lastRound={lastRound} />
          )}
          <div className="initiative-history">
            <span
              title={
                ordered ? "每轮随机排列。由左至右，金框为当前，亮色为后续，暗色为已过。" : undefined
              }
            >
              {ordered ? "本轮" : "已翻"}
            </span>
            <div
              className="tt-init__revealed"
              data-order={ordered}
              aria-label={ordered ? "本轮行动顺序" : "本轮已翻开先攻"}
            >
              {sequence.length ? (
                sequence.map((side, index) => (
                  <span
                    key={index}
                    className="tt-init__card"
                    data-last={(!ordered || playing) && index === revealed.length - 1}
                    data-past={ordered && index < revealed.length - Number(playing)}
                    data-next={ordered && index === revealed.length}
                    aria-current={
                      ordered && playing && index === revealed.length - 1 ? "step" : undefined
                    }
                    title={
                      ordered
                        ? "第 " +
                          (index + 1) +
                          " 张 · " +
                          (side === "hero" ? "英雄" : "怪物") +
                          (playing && index === revealed.length - 1
                            ? " · 当前"
                            : index === revealed.length
                              ? " · 下一张"
                              : "")
                        : undefined
                    }
                    aria-label={side === "hero" ? "英雄先攻" : "怪物先攻"}
                  >
                    {side === "hero" ? "英" : "怪"}
                  </span>
                ))
              ) : (
                <span className="muted">{ordered ? "等待开战" : "暂无"}</span>
              )}
            </div>
          </div>
        </>
      )}
      <details className="initiative-options">
        <summary title="先攻模式、快捷键与自动操作">设置</summary>
        {orderMode && (
          <label
            className="first-keys"
            title={
              orderMode.locked
                ? "请先结束回合或撤销全部预演"
                : "每轮公开阵营顺序，自动翻牌，英雄结束回合后才提交。关闭后恢复手动抽牌与即时结算。"
            }
          >
            <input
              type="checkbox"
              aria-label="自动顺序与回合确认"
              checked={orderMode.enabled}
              disabled={orderMode.locked}
              onChange={(e) => orderMode.change(e.currentTarget.checked)}
            />
            自动顺序与回合确认
          </label>
        )}
        {ordered && <small>金框为当前，暗色已过。关掉后手动抽牌，行动立即生效。</small>}
        {quick?.enabled && quick.settings}
        <label
          className="first-keys"
          title="D 先攻 · M 移动 · S 技能 · P 补给 · 数字键选技 · Esc 取消"
        >
          <input
            type="checkbox"
            checked={shortcuts.enabled}
            onChange={(e) => shortcuts.change(e.target.checked)}
          />{" "}
          启用快捷键
        </label>
        {(!turn || (!revealed.length && encounter?.round === 1)) && (
          <small>D 先攻 · M 移动 · S 技能 · P 补给</small>
        )}
      </details>
      {quick?.enabled && (
        <p className="quick-summary" aria-live="polite">
          {quick.summary ? "已衔接 · " + quick.summary : "遇补给或决定时暂停"}
        </p>
      )}
    </section>
  );
}
