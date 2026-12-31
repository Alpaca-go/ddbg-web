import type { GameEvent, HeroSkillResolution } from "@ddbg/engine";
import { stanceLabelZh } from "../tabletop/tabletop-stance-label";

const outcome = { crit: "暴击", hit: "命中", miss: "落空" };
function resultLine(
  r: HeroSkillResolution,
  name: (id: string) => string,
  log: GameEvent["battleLog"],
) {
  if (r.status === "refused") return name(r.targetId) + " · " + r.reason;
  const target = log?.units.find((u) => u.id === r.targetId);
  return [
    name(r.targetId),
    r.outcome ? outcome[r.outcome] : "生效",
    r.damageDealt !== null && "伤害 " + r.damageDealt,
    target &&
      !target.shared &&
      target.from !== undefined &&
      target.to !== undefined &&
      r.damageDealt !== null &&
      target.from - target.to > r.damageDealt &&
      "额外失去 " + (target.from - target.to - r.damageDealt) + " 生命",
    target &&
      !target.shared &&
      target.from !== undefined &&
      target.to !== undefined &&
      target.from !== target.to &&
      `生命 ${target.from} → ${target.to}`,
    r.effect === "heal" && r.printedAmount !== null && "卡面治疗 " + r.printedAmount,
    r.targetProtectionIgnored && "无视防护",
    r.riposteDamage !== null && "反击 " + r.riposteDamage,
    r.targetBleedCleared && "清除流血",
    r.targetBlightCleared && "清除腐蚀",
    r.targetDead && "击败",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** 只使用刚刚派发的事件。未完成的选择不提前给出攻击或治疗结果。 */
export function battleResultLine(
  events: readonly GameEvent[],
  name: (id: string) => string,
  skill: (id: string) => string,
) {
  const lines: string[] = [];
  const doom = events.map((e) => e.message.match(/Impending Doom：d10=(\d+)/)?.[1]).find(Boolean);
  for (const e of events) {
    switch (e.type) {
      case "stanceChanged": {
        if (!e.actorId || !e.stanceChange) break;
        const { from, to, otherId } = e.stanceChange;
        lines.push(
          name(e.actorId) +
            " · " +
            stanceLabelZh(from) +
            " → " +
            stanceLabelZh(to) +
            (otherId ? " · " + name(otherId) + " → " + stanceLabelZh(from) : "（空位）") +
            " · 区域不变",
        );
        break;
      }
      case "heroSkillResolved":
      case "heroSkillTargetsResolved":
      case "monsterSkillResolved":
      case "monsterSkillTargetsResolved": {
        if ("phase" in e && e.phase === "ownPending") break;
        const rows = "resolutions" in e ? e.resolutions : [e.resolution];
        if (!rows.length) break;
        if (
          e.type === "heroSkillTargetsResolved" &&
          rows.length > 1 &&
          rows.every(
            (r) =>
              r.status !== "refused" &&
              r.effect === "damage" &&
              !r.riposteDamage &&
              !r.targetDead &&
              !r.targetProtectionIgnored &&
              !r.targetBleedCleared &&
              !r.targetBlightCleared,
          )
        ) {
          const hits = rows.filter((r) => r.outcome === "hit" || r.outcome === "crit").length;
          const critical = rows.filter((r) => r.outcome === "crit").length;
          const damage = rows.reduce((sum, r) => sum + (r.damageDealt ?? 0), 0);
          lines.push(
            name(e.actorId) +
              " · " +
              skill(rows[0]!.skillId) +
              " · 命中 " +
              hits +
              "/" +
              rows.length +
              " 名" +
              (critical ? "（暴击 " + critical + " 名）" : "") +
              " · 共造成 " +
              damage +
              " 点伤害",
          );
          break;
        }
        const roll =
          ("phase" in e && e.phase === "afterOwn") || e.roll === null ? "" : " · d10 " + e.roll;
        lines.push(
          name(e.actorId) +
            (doom ? " · 本次选招 " + doom : "") +
            " · " +
            skill(rows[0]!.skillId) +
            (doom ? roll.replace("d10", "攻击骰") : roll) +
            " → " +
            rows.map((r) => resultLine(r, name, e.battleLog)).join(" ｜ "),
        );
        break;
      }
      case "heroSkillEmptyAreaResolved":
        lines.push(
          name(e.actorId) + " · " + skill(e.skillId) + " → " + e.areaId + " 空区 · 未判定命中",
        );
        break;
      case "monsterPositioned":
        lines.push(
          name(e.actorId) +
            " · " +
            e.from +
            " → " +
            e.to +
            " · 移动 " +
            e.steps +
            " 步" +
            (e.skipped ? " · 不攻击" : ""),
        );
        break;
      case "heroMoved":
        lines.push(
          name(e.actorId) +
            " · " +
            [e.from, ...e.path].join(" → ") +
            (e.mustMove ? " · 必须继续移动" : ""),
        );
        break;
    }
  }
  return lines.join(" ｜ ");
}
