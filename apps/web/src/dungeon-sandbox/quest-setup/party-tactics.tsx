import { useRef, useState } from "react";
import { EMBARK_ROSTER_SLOT_STANCES } from "../../../../../packages/engine/src/shared/hamlet/embark-roster-slots";
import type { FormalHeroName, QuestParty } from "@ddbg/engine";
import { heroTitles } from "../../shared/hero-name";
import { stanceFit, stanceLabels } from "./formal-party";
import { HealingReview } from "./healing-review";

const order = [...EMBARK_ROSTER_SLOT_STANCES].reverse();
type Stance = (typeof order)[number];
function arrangements(slots: readonly Stance[]): Stance[][] {
  return slots.length
    ? slots.flatMap((slot) =>
        arrangements(slots.filter((s) => s !== slot)).map((tail) => [slot, ...tail]),
      )
    : [[]];
}
const formations = arrangements(order);
export function evaluateFormation(party: QuestParty, names: readonly FormalHeroName[]) {
  const rows = party.map((hero, i) =>
    order.map((s) => stanceFit(names[i]!, hero.skillIds, s).picked),
  );
  const evaluate = (placement: Stance[]) => {
    const skills = placement.map((s, i) => rows[i]![order.indexOf(s)]!);
    return {
      placement,
      skills,
      ready: skills.flat().length,
      blocked: skills.filter((a) => !a.length).length,
      changes: placement.filter((s, i) => s !== party[i]!.stance).length,
    };
  };
  const current = evaluate(party.map((h) => h.stance));
  const best = formations
    .map(evaluate)
    .sort((a, b) => a.blocked - b.blocked || b.ready - a.ready || a.changes - b.changes)[0]!;
  return { current, best, rows };
}

type Props = {
  party: QuestParty;
  names: readonly FormalHeroName[];
  onApply: (party: QuestParty) => void;
};
function FormationReview({ party, names, onApply }: Props) {
  const { current, best, rows } = evaluateFormation(party, names);
  const categories = [
    ["直接伤害", "attack"],
    ["治疗", "heal"],
    ["控制", "control"],
    ["距离 2 及以上", "longRange"],
  ] as const;
  return (
    <>
      <h2>
        队伍战术 · 当前可用 {current.ready} / {party.reduce((n, h) => n + h.skillIds.length, 0)}
      </h2>
      <p>
        按起手姿态统计。实战还要满足距离和目标要求，距离 0
        需同区。进攻位优先行动，换位会改变英雄先后。
      </p>
      <table>
        <thead>
          <tr>
            <th>英雄</th>
            {order.map((s) => (
              <th key={s}>{stanceLabels[s]}</th>
            ))}
            <th>当前可用技能</th>
          </tr>
        </thead>
        <tbody>
          {order.map((stance) => {
            const i = current.placement.indexOf(stance);
            return (
              <tr key={stance}>
                <th>{heroTitles[names[i]!]}</th>
                {rows[i]!.map((list, j) => (
                  <td
                    key={order[j]}
                    title={list.map((s) => s.name).join("、") || "无可用技能"}
                    data-current={stance === order[j]}
                    data-empty={!list.length}
                  >
                    {list.length}/{party[i]!.skillIds.length}
                  </td>
                ))}
                <td>{current.skills[i]!.map((s) => s.name).join(" · ") || "建议换位或更换技能"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ul>
        {categories.map(([label, key]) => {
          const from = current.skills.flat().filter((s) => s[key]);
          const to = best.skills.flat().filter((s) => s[key]);
          return (
            <li key={key} title={from.map((s) => s.name).join("、") || "当前姿态无此类技能"}>
              {label}{" "}
              <b>
                {from.length}
                {best.changes ? " → " + to.length : ""} 项
              </b>
            </li>
          );
        })}
      </ul>
      {best.changes ? (
        <section>
          <h3>
            当前 → 建议阵型 · 可用 {current.ready} → {best.ready} 项
          </h3>
          {current.placement.indexOf("aggressive") !== best.placement.indexOf("aggressive") && (
            <p>
              保留现阵由{heroTitles[names[current.placement.indexOf("aggressive")]!]}站进攻位。
              采用建议后，{heroTitles[names[best.placement.indexOf("aggressive")]!]}
              将排在英雄行动顺序首位。
            </p>
          )}
          {party.map((hero, i) => {
            const next = best.placement[i]!;
            if (next === hero.stance) return null;
            const before = current.skills[i]!;
            const after = best.skills[i]!;
            const gain = after.filter((s) => !before.includes(s)).map((s) => s.name);
            const loss = before.filter((s) => !after.includes(s)).map((s) => s.name);
            return (
              <p key={hero.heroStatId} className="formation-change">
                <b>
                  {heroTitles[names[i]!]} · {stanceLabels[hero.stance]} → {stanceLabels[next]}
                </b>
                {!!gain.length && <span>新增可用 {gain.join("、")}</span>}
                {!!loss.length && <span className="stance-loss">不再可用 {loss.join("、")}</span>}
                {!gain.length && !loss.length && <span>可用技能不变</span>}
              </p>
            );
          })}
          <p>优先让更多人能行动，再比较可用技能总数和换位人数。已选技能与锁定状态保持不变。</p>
          <button
            type="button"
            onClick={() => onApply(party.map((h, i) => ({ ...h, stance: best.placement[i]! })))}
          >
            采用建议阵型
          </button>
        </section>
      ) : (
        <p>现有站位已覆盖最多可用技能。{best.blocked ? "如需补足，请更换技能。" : ""}</p>
      )}
    </>
  );
}
export function PartyTactics(props: Props & { locked: readonly boolean[]; healing: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const starts = props.party
    .map((h, i) => stanceFit(props.names[i]!, h.skillIds, h.stance).picked.filter((s) => s.heal))
    .filter((a) => a.length);
  const groups = starts.flat().filter((s) => (s.healing?.targets ?? 1) > 1).length;
  const [view, setView] = useState<"formation" | "healing" | null>(null);
  const apply = (party: QuestParty) => {
    props.onApply(party);
    ref.current?.close();
  };
  return (
    <>
      <button
        type="button"
        className="tactics-trigger healing-trigger"
        aria-haspopup="dialog"
        aria-label={`治疗 ${props.healing} 项`}
        title="查看符合当前姿态的治疗技能，预览替换"
        onClick={() => {
          setView("healing");
          ref.current?.showModal();
        }}
      >
        {props.healing ? (
          <>
            {starts.length} 人治疗 · 单体 {props.healing - groups} / 群体 {groups}
          </>
        ) : (
          "治疗 0 项 · 查看建议"
        )}
      </button>
      <button
        type="button"
        className="tactics-trigger"
        aria-haspopup="dialog"
        onClick={() => {
          setView("formation");
          ref.current?.showModal();
        }}
      >
        队伍战术
      </button>
      <dialog
        className="tactics-dialog"
        aria-label="队伍战术"
        ref={ref}
        onClose={() => setView(null)}
      >
        <button className="close-review" type="button" onClick={() => ref.current?.close()}>
          关闭
        </button>
        <div className="tactics-pages" role="group" aria-label="战术比较">
          <button
            type="button"
            aria-pressed={view === "formation"}
            onClick={() => setView("formation")}
          >
            阵型建议
          </button>
          <button
            type="button"
            aria-pressed={view === "healing"}
            onClick={() => setView("healing")}
          >
            治疗配置
          </button>
        </div>
        {view === "formation" && <FormationReview {...props} onApply={apply} />}
        {view === "healing" && <HealingReview {...props} onApply={apply} />}
      </dialog>
    </>
  );
}
