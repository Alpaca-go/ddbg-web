import { useBattleShortcuts } from "../../shared/battle-shortcuts";
import { heroName } from "../../shared/hero-name";
import type { EncounterState } from "@ddbg/engine";

/** 正式先攻只读取当前遭遇，避免从 mock 补齐未知值。 */
export function InitiativeDeck({
  encounter,
  candidates,
}: {
  encounter: EncounterState | undefined;
  candidates?: Partial<Record<"hero" | "monster", string>>;
}) {
  const heroCount = encounter?.deck.filter((side) => side === "hero").length;
  return (
    <>
      {" "}
      <div className="tt-init__deck">
        <span data-testid="formal-initiative-remaining">
          余牌 {encounter?.deck.length ?? "—"} 张
        </span>
        {encounter && (
          <small>
            英雄 {heroCount} · 怪物 {encounter.deck.length - heroCount!}
          </small>
        )}
      </div>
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
  fourRoundLimit = true,
  intermission,
  entityName,
  revealed,
  quick,
}: {
  readonly quick?: {
    enabled: boolean;
    settings?: import("react").ReactNode;
    summary: string;
    change: (enabled: boolean) => void;
  };
  readonly fourRoundLimit?: boolean;
  readonly intermission?: { completed: number; total: number };
  readonly encounter: EncounterState | undefined;
  readonly revealed: readonly ("hero" | "monster")[];
  readonly entityName: (id: string) => string;
}) {
  const shortcuts = useBattleShortcuts();
  if (intermission) {
    return (
      <section
        className="tt-init tt-init--formal"
        aria-label="最终战形态交接"
        data-testid="tabletop-initiative"
      >
        <h3 className="tt-init__title">最终战</h3>
        <p className="tt-init__round" role="status">
          已击败 {intermission.completed} / {intermission.total} 个形态
        </p>
        <p>等待部署下一形态</p>
      </section>
    );
  }
  const turn = encounter?.turn;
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
      aria-label={status ? "当前行动与先攻 · " + status : "当前行动与先攻"}
      data-testid="tabletop-initiative"
    >
      <div className="initiative-title">
        <h3 className="tt-init__title">先攻与回合</h3>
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

      <div className="tt-init__round">
        第 <strong>{encounter?.round ?? "—"}</strong>
        {fourRoundLimit ? " / 4 轮" : " 轮"}
      </div>
      {fourRoundLimit && (
        <ol className="tt-init__round-track" aria-label="回合轨">
          {[1, 2, 3, 4].map((round) => (
            <li key={round} aria-current={encounter?.round === round ? "step" : undefined}>
              {round}
            </li>
          ))}
        </ol>
      )}
      {turn?.type !== "awaitingInitiative" && <InitiativeDeck encounter={encounter} />}
      {quick?.enabled && (
        <p className="quick-summary" aria-live="polite">
          {quick.summary ? "已衔接 · " + quick.summary : "遇补给或决定时暂停"}
        </p>
      )}
      <div className="tt-init__revealed" aria-label="本轮已翻开先攻">
        {revealed.length ? (
          revealed.map((side, index) => (
            <span
              key={index}
              className="tt-init__card"
              data-last={index === revealed.length - 1}
              aria-label={side === "hero" ? "英雄先攻" : "怪物先攻"}
            >
              {side === "hero" ? "英" : "怪"}
            </span>
          ))
        ) : (
          <span className="muted">本轮尚无翻牌</span>
        )}
      </div>
      <details className="initiative-options">
        <summary>快捷键{quick?.enabled && "与自动操作"}</summary>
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
    </section>
  );
}
