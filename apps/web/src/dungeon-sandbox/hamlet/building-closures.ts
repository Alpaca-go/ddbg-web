import {
  bossThreatHamletBlockedBuildings,
  getBossScript,
  readActiveBossThreatScriptId,
  type DungeonState,
} from "@ddbg/engine";

/** 每日封锁表混有周事件和首领威胁。短标签优先显示持续原因，详情保留重叠的来源。 */
export function buildingClosures(d: DungeonState) {
  const day = d.hamlet;
  const closures = new Map<string, { label: string; detail: string }>();
  if (!day) return closures;
  const threat = bossThreatHamletBlockedBuildings(d);
  const script = readActiveBossThreatScriptId(d);
  const boss = script && getBossScript(script)?.displayName;
  const week = day.weekBlockedBuildings ?? [];
  for (const id of new Set([...day.blockedBuildings, ...week, ...threat])) {
    const reasons = [];
    if (threat.includes(id)) reasons.push("威胁封锁 · " + (boss ?? "首领"));
    if (week.includes(id)) reasons.push("本周封锁 · 村庄事件");
    if (day.caretaker === id) reasons.push("今日封锁 · 看守人");
    if (!reasons.length) reasons.push("今日封锁 · 村庄事件");
    closures.set(id, {
      label: threat.includes(id) ? "威胁封锁" : week.includes(id) ? "本周封锁" : "今日封锁",
      detail: reasons.join(" / "),
    });
  }
  return closures;
}
