import { readFinalFormSequence, type GameState, type CampaignJournal } from "@ddbg/engine";
import { heroName } from "../../shared/hero-name";

const names = {
  ancestor1: "先祖第一形态",
  ancestor2: "先祖第二形态",
  gestatingHeart: "孕育之心",
  heartOfDarkness: "黑暗之心",
};
export function Journey({ game, journal }: { game: GameState; journal: CampaignJournal }) {
  const sequence = readFinalFormSequence(game);
  if (!journal.losses?.length && !journal.finals?.length) return null;
  return (
    <section className="journey" aria-label="阵亡与最终战">
      {journal.losses?.map((r) => (
        <p key={r.step + "-" + r.id}>
          <strong>{heroName(r.name)}</strong> · 第 {r.step} 步 · {r.where} · {r.cause}
          {r.successor && " · " + heroName(r.successor) + "接替"}
        </p>
      ))}
      {!!journal.finals?.length && (
        <>
          <h3>
            最终战 · 共 {journal.finals.reduce((sum, f) => sum + f.round, 0)} 轮{" "}
            {sequence && " · 跳过" + names[sequence.skippedForm]}
          </h3>
          {journal.finals.map((f, i) => {
            const form = sequence?.forms[i];
            return (
              <details key={f.step}>
                <summary>
                  第 {i + 1} 战 · {form && names[form.id]} · {f.round} 轮 · 消耗补给 {f.spent}
                </summary>
                {f.party.map((p) => (
                  <span key={p.id}>
                    {heroName(p.hero ?? "英雄")} ·{" "}
                    {p.dead
                      ? "阵亡"
                      : "伤口 " + signed(p.wounds) + " / 压力 " + signed(p.stress)}{" "}
                  </span>
                ))}
              </details>
            );
          })}
        </>
      )}
    </section>
  );
}
function signed(n: number) {
  return n > 0 ? "+" + n : String(n);
}
export function questBalance(q: Pick<CampaignJournal["quests"][number], "balance">) {
  const b = q.balance;
  if (!b) return "";
  return [
    b.curio && "奇物 +" + b.curio,
    b.exchange && "兑换 +" + b.exchange,
    b.battle && "战斗及房间 +" + b.battle,
    b.other && "其他 +" + b.other,
    b.cost && "支出 " + b.cost,
    "合计 " + signed(b.curio + b.exchange + b.battle + b.other + b.cost) + " 金",
  ]
    .filter(Boolean)
    .join(" · ");
}
