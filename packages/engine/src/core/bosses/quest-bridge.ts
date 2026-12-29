import { ensureBossScriptsForPacks } from "../../shared/core/boss-registration";
import { ensureCoreBossScriptsRegistered } from "./boss-scripts";
import { matchQuestBossScript, type BossQuestScriptContext } from "./quest-script";
import type { BossScriptId } from "./types";

export {
  type BossQuestScriptContext,
  bossQuestScriptId,
  FACE_THE_THREAT_QUEST_ID,
  faceTheThreatBossScriptByCampaignLevel,
  isBossQuestId,
  isFaceTheThreatQuestId,
} from "./quest-script";

const registration = {
  core: ensureCoreBossScriptsRegistered,
  campaign: ensureBossScriptsForPacks,
};

export function resolveBossScriptIdForQuest(
  questId: string,
  context?: BossQuestScriptContext | null,
): BossScriptId | undefined {
  return matchQuestBossScript(questId, context, registration);
}
