import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";
import { COVE_HIGHER_BOSS_ENTRIES } from "./higher-boss-entries";
import { SIREN_I_DEPLOYMENT_ENTRY } from "./siren/siren-i-content";
import { SHAMBLER_I_DEPLOYMENT_ENTRY } from "./shambler/shambler-i-content";
import { DROWNED_CREW_I_DEPLOYMENT_ENTRY } from "./drowned-crew/drowned-crew-i-content";

export type CoveBossActCombatEntry = {
  readonly script: string;
  readonly description: string;
  readonly card: string;
  readonly ability: string;
};

const COVE_LEVEL_ONE_ACT_ENTRIES = [
  { scriptId: "boss:cove:siren:1", ...SIREN_I_DEPLOYMENT_ENTRY },
  { scriptId: "boss:cove:shambler:1", ...SHAMBLER_I_DEPLOYMENT_ENTRY },
  { scriptId: "boss:cove:drowned-crew:1", ...DROWNED_CREW_I_DEPLOYMENT_ENTRY },
];

/** 升幕读回：按战役等级对齐最近一次击败的 Cove Boss 与出征／威胁面（含 I 与 II／III 条目）。 */
export function coveBossActEntry(
  script: string,
  level: CampaignLevel,
): CoveBossActCombatEntry | undefined {
  if (!script.startsWith("boss:cove:")) return undefined;
  const entries = level === 1 ? COVE_LEVEL_ONE_ACT_ENTRIES : COVE_HIGHER_BOSS_ENTRIES;
  const row = entries.find((entry) => entry.scriptId === script && script.endsWith(`:${level}`));
  return row
    ? {
        script,
        card: row.combatMonsterCardId,
        ability: row.combatAbilityCardId,
        description: row.descriptionAbilityCardId,
      }
    : undefined;
}
