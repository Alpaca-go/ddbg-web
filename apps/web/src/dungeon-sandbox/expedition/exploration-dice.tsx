import { provisionStress } from "../../shared/provision-feedback";
import { activeExplorationRoll, hazardSupply } from "../../shared/dungeon-choice-actor";
import {
  trapForecast,
  explorationHazardBase,
  explorationTrapBase,
  isQuestProvisionId,
  type DungeonState,
  type GameState,
  type PendingChoice,
} from "@ddbg/engine";
import { ExplorationIcon, ProvisionIcon } from "../../card-art/provision-icon";
import { partyName } from "../../shared/hero-name";
import { explorationFaces as faceNames } from "../labels";
import { provisionLabels } from "../../shared/provision-labels";
import { humanizeChoiceOptionLabel } from "../../shared/choice-display-label";
import "./exploration-dice.css";
import { journeyResults, rollReceipt } from "./journey-results";
import { useTabletopFormalUi } from "../../tabletop/tabletop-formal-ui-context";

type Roll = NonNullable<NonNullable<DungeonState["exploration"]>["rolls"]>[number];
export const rollLabel = (game: GameState, roll: Roll) =>
  partyName(game, roll.heroId) + " · " + faceNames[roll.face];

type Props = { game: GameState; choice: PendingChoice; choose: (optionId: string) => void };

/** 所有骰面都来自已掷出的公开结果，按钮只来自当前可提交的选项。 */
export function ExplorationRolls({
  game,
  selection,
}: {
  game: GameState;
  selection?: Pick<Props, "choice" | "choose">;
}) {
  const d = game.dungeon!;
  const rolls = d.exploration?.rolls;
  const history = useTabletopFormalUi()?.eventLog ?? [];
  const { route, results } = journeyResults(history);
  if (!rolls?.length) return null;
  const active = activeExplorationRoll(d, selection?.choice ?? d.pending);
  const available = new Set(selection?.choice.options.map((o) => o.id));
  const heroes = [...new Set(rolls.map((r) => r.heroId))];
  const left = rolls.filter((r) => !r.resolved).length;
  const related = !selection && active ? hazardSupply(active.face) : undefined;
  const stock =
    related &&
    d.explorationSetup?.provisions.filter((p) => p.face === related && !isQuestProvisionId(p.id))
      .length;
  return (
    <section className="exploration-dice" data-testid="dungeon-rolls" aria-label="本段探索骰">
      <header aria-live="polite">
        <b>
          {selection && active
            ? partyName(game, active.heroId) +
              (available.size > 1 &&
              new Set(rolls.filter((r) => available.has(r.id)).map((r) => r.face)).size > 1
                ? " · 先结算哪一颗？"
                : " · 结算探索骰")
            : "本段探索骰"}
        </b>
        <small>
          待处理 {left}/{rolls.length}
        </small>
        <span className="roll-progress" aria-hidden="true">
          {rolls.map((r) => (
            <i
              key={r.id}
              data-resolved={r.resolved}
              data-current={!selection && active?.id === r.id}
            />
          ))}
        </span>
      </header>
      <ol>
        {heroes.map((id) => {
          const own = rolls.filter((r) => r.heroId === id);
          const name = partyName(game, id);
          const isActive = active?.heroId === id;
          const done = own.every((r) => r.resolved);
          return (
            <li key={id} data-active={isActive} data-done={done}>
              <strong>
                {name}
                <small className="roll-step">
                  {done ? "已结算" : isActive ? (selection ? "选择骰子" : "结算中") : "等待"}
                </small>
              </strong>
              <div>
                {own.map((r, index) => {
                  const label = faceNames[r.face];
                  const settled =
                    r.resolved &&
                    route?.from === d.exploration?.from &&
                    route?.to === d.exploration?.to
                      ? results.get(r.id)
                      : undefined;
                  const receipt = settled && rollReceipt(game, settled);
                  const shared =
                    !!related &&
                    !r.resolved &&
                    active?.id !== r.id &&
                    related === hazardSupply(r.face);
                  const body = (
                    <>
                      <ExplorationIcon face={r.face} />
                      {label}
                    </>
                  );
                  return selection && available.has(r.id) && !r.resolved ? (
                    <button
                      type="button"
                      key={r.id}
                      data-roll={r.id}
                      title={"先结算第 " + (index + 1) + " 颗 · " + label}
                      onClick={() => selection.choose(r.id)}
                      aria-label={name + "第 " + (index + 1) + " 颗 · " + label}
                    >
                      {body}
                    </button>
                  ) : (
                    <span
                      key={r.id}
                      data-resolved={r.resolved}
                      data-die-id={r.id}
                      data-receipt={receipt ? true : undefined}
                      title={receipt?.text}
                      data-current={!selection && active?.id === r.id}
                      data-related={shared && !!stock}
                      data-missing={shared && !stock}
                    >
                      {body}
                      <small>
                        {r.resolved
                          ? (receipt?.short ?? "已处理")
                          : active?.id === r.id
                            ? "当前"
                            : shared && related
                              ? (stock ? "可用" : "缺少") +
                                (related === "tool" ? "工具" : provisionLabels[related])
                              : "待处理"}
                      </small>
                    </span>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function hazardAction(game: GameState, choice: PendingChoice) {
  const d = game.dungeon;
  if (!d?.explorationSetup || !/^(dungeon-hazard|dungeon-room-curio-draw):/.test(choice.id)) return;
  const roll = activeExplorationRoll(d, choice);
  const draw = choice.id.startsWith("dungeon-room-curio-draw:") || roll?.face === "curio";
  if (!roll && !draw) return;
  const hero = d.heroes.find((h) => h.id === roll?.heroId);
  const pool = d.explorationSetup.provisions;
  const uses = choice.options.filter((o) => o.id.startsWith("use:"));
  const face = pool.find((item) => "use:" + item.id === uses[0]?.id)?.face;
  if (
    uses.length &&
    (!face ||
      uses.some(
        (o) =>
          !pool.some(
            (item) =>
              item.face === face && !isQuestProvisionId(item.id) && "use:" + item.id === o.id,
          ),
      ))
  )
    return;
  const level = d.explorationSetup.dungeonLevel;
  const base = roll && hero?.level ? explorationHazardBase(roll.face, hero.level, level) : null;
  const trap = explorationTrapBase(level);
  const actions = choice.options
    .filter((o) => !o.id.startsWith("use:"))
    .map((o) => {
      if (o.id === "suffer" && base) {
        const cost = [base.wounds && "伤口 +" + base.wounds, base.stress && "压力 +" + base.stress]
          .filter(Boolean)
          .join(" · ");
        if (cost) return { id: o.id, title: "承受危险", detail: "基础" + cost };
      }
      if (o.id === "attack")
        return {
          id: o.id,
          title: "接受陷阱攻击",
          detail: "基础伤害 " + trap.hit + " · 暴击 " + trap.critical,
        };
      if (o.id === "light")
        return {
          id: o.id,
          title: "降低光照",
          detail: "光照 " + d.explorationSetup!.light + " → " + (d.explorationSetup!.light - 1),
        };
      if (o.id === "draw") return { id: o.id, title: "直接抽奇物", detail: "不使用火把" };
      return { id: o.id, title: humanizeChoiceOptionLabel(o.label, o.id), detail: "" };
    });
  return { roll, hero, uses, face, actions, draw };
}

export function HazardChoice({
  game,
  choice,
  choose,
  plan,
}: { plan: NonNullable<ReturnType<typeof hazardAction>> } & Props) {
  const { roll, hero, uses, face, actions, draw } = plan;
  const use = uses[0];
  const other =
    game.dungeon?.exploration?.rolls?.filter(
      (r) => !r.resolved && r.id !== roll?.id && !!face && hazardSupply(r.face) === face,
    ) ?? [];
  const needed = roll && hazardSupply(roll.face);
  const trap = hero && roll?.face === "trap" && trapForecast(game, hero.id);
  const pressure = face && provisionStress(game.dungeon, face);
  return (
    <section className="hazard-plan" aria-label="处理危险" key={choice.id}>
      <header>
        <strong>
          {roll ? (
            <>
              <ExplorationIcon face={roll.face} />
              {rollLabel(game, roll)}
            </>
          ) : (
            "抽取房间奇物"
          )}
        </strong>
        {hero && (
          <small>
            {hero.life !== undefined &&
              hero.wounds !== undefined &&
              "生命 " + Math.max(0, hero.life - hero.wounds) + "/" + hero.life + " · "}
            压力 {hero.stress}/10
          </small>
        )}
      </header>
      {trap && (
        <p>
          {!use && "没有可用工具 · "}精准 {trap.accuracy} − 闪避 {trap.dodge} · 命中 {trap.hit * 10}
          %（含暴击 {trap.critical * 10}%）· 未计可选饰品
        </p>
      )}

      {!face && !draw && !trap && needed && (
        <p className="hazard-missing">当前没有可用{provisionLabels[needed]}。</p>
      )}
      {draw && (
        <p>
          {uses.length
            ? "抽牌前用火把可忽略负面效果，保留正面效果，不增加光照。"
            : "没有可用火把。"}
        </p>
      )}
      <div>
        {use && face && (
          <button type="button" className="hazard-pay" onClick={() => choose(use.id)}>
            <ProvisionIcon face={face} />
            <span>
              用 1 份{face === "tool" ? "工具" : provisionLabels[face]}
              <small>
                {draw ? "保护后抽牌" : "抵消危险"} · 余 {uses.length - 1} 份
              </small>
            </span>
          </button>
        )}
        {actions.map(({ id, title, detail }) => (
          <button type="button" key={id} onClick={() => choose(id)} data-hazard-action={id}>
            <span>
              {title}
              {detail && <small>{detail}</small>}
            </span>
          </button>
        ))}
      </div>
      {face && other.length > 0 && (
        <p className="shared-supply">
          <strong>
            另有 {other.length} 颗也需要{provisionLabels[face]}
          </strong>{" "}
          · {other.map((r) => rollLabel(game, r)).join("、")}
        </p>
      )}
      {actions.some((a) => a.id === "light") && (
        <p>
          降光后 ·{" "}
          {
            (
              {
                5: "全队失去光照闪避 +1，双方暴击阈值 +1",
                4: "双方暴击阈值仍 +1",
                3: "全队每次受压额外 +1，双方暴击阈值仍 +1",
                2: "仍为双方暴击阈值 +1、全队受压额外 +1",
                1: "怪物闪避和精准再 +1，保留暴击和压力修正",
              } as Record<number, string>
            )[game.dungeon!.explorationSetup!.light]
          }
        </p>
      )}
      {pressure && <footer className="supply-price">{pressure}</footer>}
      {actions.some((a) => a.id === "suffer" || a.id === "attack") && (
        <footer>基础值未计入被动、光照和饰品。</footer>
      )}
    </section>
  );
}
