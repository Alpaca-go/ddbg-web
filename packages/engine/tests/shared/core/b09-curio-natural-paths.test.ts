import { expect, it } from "vitest";
import { naturalQuest } from "../../helpers/natural-quest";

// Q-19 由 R-199 关闭（2026-11-07）：位移终点切入大型怪的格位改为整块让位 + 级联，
// 顶到轨道头尾则截断姿态位移。这里不再容忍任何 Q-19 停点。
// R-060：确实没有合法相邻去处时，移动命令保留状态并拒绝；这是合法停点，不是 Q-19 回归。
// R-276 提高怪物属性后，个别种子自然全灭也属于合法结果。
for (const questId of ["quest:p001", "quest:p005"] as const) {
  it(`${questId} seeds 1-100：无未预期的 commandRefused`, () => {
    const failures: string[] = [];
    for (let seed = 1; seed <= 100; seed++) {
      try {
        const run = naturalQuest(seed, questId, true);
        const refused = run.events.filter(
          (e) => e.type === "commandRefused" && !e.message.includes("挤出角色没有合法相邻去处"),
        );
        if (refused.length)
          failures.push(`seed ${seed}: ${refused.map((e) => e.message).join(" | ")}`);
        if (
          run.stopReason &&
          !run.stopReason.includes("awaitingReplacement") &&
          !run.stopReason.includes("heroesDefeated") &&
          !run.stopReason.includes("挤出角色没有合法相邻去处")
        )
          failures.push(`seed ${seed} stop: ${run.stopReason}`);
      } catch (e) {
        failures.push(`seed ${seed} throw: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    expect(failures).toEqual([]);
  }, 300000);
}
