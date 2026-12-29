import type { DungeonState } from "../../shared/dungeon/dungeon";
import { ensureBossScriptsForPacks } from "../../shared/core/boss-registration";
import { getBossScript } from "./registry";
import {
  activeBossThreatMatchesDungeonLocation,
  readEffectiveBossThreatScriptId,
} from "./threat-campaign";
import type { BossScriptDefinition } from "./types";

export function readActiveBossThreatScript(d: DungeonState): BossScriptDefinition | undefined {
  const scriptId = readEffectiveBossThreatScriptId(d);
  if (!scriptId) return undefined;
  ensureBossScriptsForPacks(d.contentPacks, d);
  const script = getBossScript(scriptId);
  return script?.id === scriptId ? script : undefined;
}

/** 地牢侧能力只在该 Boss 所属地点的地牢生效；村庄侧仍用未过滤的读取。 */
export function readDungeonBossThreatScript(d: DungeonState): BossScriptDefinition | undefined {
  return activeBossThreatMatchesDungeonLocation(d) ? readActiveBossThreatScript(d) : undefined;
}
