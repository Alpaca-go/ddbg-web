import {
  ABOMINATION_DOUBLE_FACED_SKILL_IDS,
  readHeroSkillStanceMarks,
  readStanceChange,
  type BattleState,
  type Command,
  type GameState,
  type SkillStance,
} from "@ddbg/engine";
import { stanceLabelZh } from "../tabletop/tabletop-stance-label";
import type { BattleTab } from "../tabletop/sections/battle-actions-surface";
import { useTabletopFormalUi } from "../tabletop/tabletop-formal-ui-context";
import { currentSkillTargets, movementOptions } from "./battle-intent";

const directions = ["forward", "backward"] as const;
type Actions = {
  name: (id: string) => string;
  send: (command: Command) => void;
};

function describeExchange(
  battle: BattleState,
  name: Actions["name"],
  skillName: Actions["name"],
  direction: (typeof directions)[number],
) {
  const turn = battle.encounter?.turn;
  const change = readStanceChange(battle, direction);
  if (turn?.type !== "hero" || !change) return [];
  const describe = (id: string, area: string, before: SkillStance, after: SkillStance) => {
    const unit = battle.entities.find((e) => e.id === id)!;
    const skills = battle.skills
      .filter((s) => unit.skillIds.includes(s.id))
      .map((s) => ({
        marks: readHeroSkillStanceMarks(s),
        label:
          unit.form === "beast" && Object.values(ABOMINATION_DOUBLE_FACED_SKILL_IDS).includes(s.id)
            ? (s.back_face_skill?.name ?? skillName(s.id))
            : skillName(s.id),
      }));
    const lit = (stance: SkillStance) => skills.filter((s) => s.marks?.[stance] === "lit");
    const old = lit(before),
      next = lit(after);
    const gained = next.filter((s) => !old.includes(s)).map((s) => s.label);
    const lost = old.filter((s) => !next.includes(s)).map((s) => s.label);
    return [
      `${name(id)} · ${area} 区 · ${stanceLabelZh(before)} → ${stanceLabelZh(after)} · 点亮 ${old.length} → ${next.length} 项`,
      gained.length && "新增 " + gained.join("、"),
      lost.length && "失去 " + lost.join("、"),
      id !== turn.actorId && battle.encounter?.actedIds.includes(id) && "本轮已行动",
    ]
      .filter(Boolean)
      .join(" · ");
  };

  const partner = change.other;
  return [
    describe(change.actor.id, change.actor.areaId, change.from, change.stance),
    ...(partner ? [describe(partner.id, partner.areaId, change.stance, change.from)] : []),
  ];
}

export function StanceComparison({
  battle,
  name,
  skillName,
}: {
  battle: BattleState;
  name: Actions["name"];
  skillName: Actions["name"];
}) {
  return (
    <section className="stance-comparison" aria-label="交换双方的技能变化">
      {directions.map((direction) => {
        const rows = describeExchange(battle, name, skillName, direction);
        return (
          <div key={direction}>
            <strong>{direction === "forward" ? "向前换姿态" : "向后换姿态"}</strong>
            {rows.length ? rows.map((line) => <p key={line}>{line}</p>) : <p>当前无法交换</p>}
          </div>
        );
      })}
    </section>
  );
}

export function StanceActions({
  game,
  battle,
  formal,
  send,
  name,
  skillName,
}: Actions & {
  game?: GameState;
  battle: BattleState;
  formal: boolean;
  skillName: (id: string) => string;
}) {
  const planning = useTabletopFormalUi()?.roundOrder;
  const turn = battle.encounter?.turn;
  if (turn?.type !== "hero") return null;
  const cost =
    turn.actions === 1 ? (planning ? "最后行动" : "结束回合") : `剩余 ${turn.actions - 1} 行动`;
  return (
    <div className={formal ? "stance-options" : "button-row"}>
      {directions.map((direction) => {
        const change = readStanceChange(battle, direction);
        const label = direction === "forward" ? "向前换姿态" : "向后换姿态";
        const partner = change?.other;
        const target = partner
          ? `与${name(partner.id)}交换`
          : change && "移入" + stanceLabelZh(change.stance) + "空位";
        const projected =
          change && formal && game && turn.actions > 1 && battle.encounter
            ? currentSkillTargets({
                ...game,
                battle: {
                  ...battle,
                  entities: battle.entities.map((e) =>
                    e === change.actor
                      ? { ...e, stance: change.stance }
                      : e === partner
                        ? { ...e, stance: change.from }
                        : e,
                  ),
                  encounter: { ...battle.encounter, turn: { ...turn, actions: turn.actions - 1 } },
                },
              })
            : undefined;
        const usable =
          projected &&
          [...projected]
            .filter(([, v]) => v === "角色" || v === "自身")
            .map(([id]) => skillName(id));
        const detail = change && [
          ...(usable
            ? [usable.length ? "换后有目标 · " + usable.join("、") : "换后无可选角色，无法对敌出手"]
            : []),
          ...describeExchange(battle, name, skillName, direction),
        ];
        const apply = () => send({ type: "changeStance", actorId: turn.actorId, direction });
        if (!formal)
          return (
            <button
              type="button"
              key={direction}
              disabled={!change}
              aria-label={label}
              onClick={apply}
            >
              {label}
            </button>
          );
        return (
          <div className="stance-option" key={direction} data-empty={!change || undefined}>
            <button
              type="button"
              disabled={!change}
              aria-label={label}
              aria-description={
                detail
                  ? [target, "消耗 1 行动", cost, "区域不变", ...detail].join(" · ")
                  : undefined
              }
              onClick={apply}
            >
              <span>
                {label}
                {change && (
                  <>
                    {" "}
                    {target} · {cost}
                  </>
                )}
              </span>
              {change && (
                <b data-blocked={usable?.length === 0}>
                  {usable ? detail?.[0] : planning ? "换后核对本回合" : "换后结束本回合"}
                </b>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** 没有可施放的技能时，沿用移动页的路径校验。选择落点只打开预览。 */
export function OtherHeroActions({
  game,
  reason,
  name,
  send,
  open,
  hasSupplies,
}: Actions & {
  game: GameState;
  reason: string | undefined;
  open: (tab: BattleTab, path?: string[]) => void;
  hasSupplies: boolean;
}) {
  const battle = game.battle!;
  const planning = useTabletopFormalUi()?.roundOrder;
  const turn = battle.encounter?.turn;
  if (turn?.type !== "hero" || turn.mustMove || battle.pending || battle.shuffleIntents.length)
    return null;
  const actor = battle.entities.find((e) => e.id === turn.actorId)!;
  const { next, planned } = movementOptions(game, actor, []);
  const shifts = directions.flatMap((direction) => {
    const change = readStanceChange(battle, direction);
    return change
      ? [change.other ? name(change.other.id) : stanceLabelZh(change.stance) + "空位"]
      : [];
  });
  return (
    <div className="other-actions">
      <strong>
        {reason?.includes("空区") ? "当前仅可选空区" : "暂无可用技能"} · 剩余 {turn.actions} 行动
      </strong>
      {reason && <p>{reason}</p>}
      <div className="button-row">
        {next
          .filter((item) => !item.reason)
          .map(({ id, through, mustLeave }) => (
            <button type="button" key={id} onClick={() => open("move", [id])}>
              预览移动至 {id}
              {through ? "（仅经过）" : mustLeave ? "（下一行动须离开）" : ""}
            </button>
          ))}
        {shifts.length > 0 && (
          <button type="button" onClick={() => open("stance")}>
            预览换姿态 · {shifts.join(" / ")}
          </button>
        )}
        {hasSupplies && (
          <button type="button" onClick={() => open("provisions")}>
            查看补给
          </button>
        )}
        {!planned.reason && (
          <button type="button" className="stay-put" onClick={() => send(planned.command)}>
            原地移动 · {turn.actions === 1 ? (planning ? "最后行动" : "结束回合") : "消耗 1 行动"}
          </button>
        )}
      </div>
    </div>
  );
}
