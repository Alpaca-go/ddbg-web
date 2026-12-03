import type { CampaignLevel } from "../../../../data/src/core/quests/basic-quests";
import { RUINS_COMBAT_LEVELS } from "../../core/bosses/ruins/ruins-combat-levels";
import type { RuinsBossIdentity } from "../../core/bosses/threat-description-catalog";
import { RUINS_BOSS_IDENTITIES } from "../../core/bosses/threat-description-catalog";
import type { DungeonState } from "../dungeon/dungeon";
import { wealdBossActEntry } from "../../weald/bosses/boss-act-entry";
import { WEALD_BOSS_IDENTITIES, type WealdBossIdentity } from "../../weald/catalog";
import { COVE_BOSS_IDENTITIES } from "../../cove/catalog";
import { COVE_HIGHER_BOSS_ENTRIES } from "../../cove/bosses/higher-boss-entries";
import { SIREN_I_DEPLOYMENT_ENTRY } from "../../cove/bosses/siren/siren-i-content";
import { SHAMBLER_I_DEPLOYMENT_ENTRY } from "../../cove/bosses/shambler/shambler-i-content";
import { DROWNED_CREW_I_DEPLOYMENT_ENTRY } from "../../cove/bosses/drowned-crew/drowned-crew-i-content";

export function coveLocationActAdvanceEnabled(
  d: Pick<DungeonState, "locationBossThreats" | "contentPacks">,
): boolean {
  return d.locationBossThreats === true && d.contentPacks?.includes("cove") === true;
}

const COVE_LEVEL_ONE_ACT_ENTRIES = [
  { scriptId: "boss:cove:siren:1", ...SIREN_I_DEPLOYMENT_ENTRY },
  { scriptId: "boss:cove:shambler:1", ...SHAMBLER_I_DEPLOYMENT_ENTRY },
  { scriptId: "boss:cove:drowned-crew:1", ...DROWNED_CREW_I_DEPLOYMENT_ENTRY },
];
export type BossActCombatEntry = {
  readonly script: string;
  readonly description: string;
  readonly card: string;
  readonly ability: string;
};

export function readCampaignBossDefeatCounts(d: DungeonState) {
  const ruins = d.defeatedRuinsBossIdentities ?? [];
  const weald = d.defeatedWealdBossIdentities ?? [];
  const cove = coveLocationActAdvanceEnabled(d) ? (d.defeatedCoveBossIdentities ?? []) : [];
  return { ruins, weald, cove, total: ruins.length + weald.length + cove.length };
}

function validateDefeatRecords(
  ruins: readonly RuinsBossIdentity[],
  weald: readonly WealdBossIdentity[],
) {
  if (
    new Set(ruins).size !== ruins.length ||
    ruins.some((id) => !RUINS_BOSS_IDENTITIES.includes(id))
  )
    throw new Error("遗迹 Boss 击败记录无效");
  if (
    new Set(weald).size !== weald.length ||
    weald.some((id) => !WEALD_BOSS_IDENTITIES.includes(id))
  )
    throw new Error("Weald Boss 击败记录无效");
}

/** III 幕按战役启用的地点合计 Boss 击败记录。 */
export function campaignActIIIBossesComplete(d: DungeonState): boolean {
  const { ruins, weald, cove } = readCampaignBossDefeatCounts(d);
  try {
    validateDefeatRecords(ruins, weald);
  } catch {
    return false;
  }
  if (new Set(cove).size !== cove.length || cove.some((id) => !COVE_BOSS_IDENTITIES.includes(id)))
    return false;
  const wealdCount =
    d.locationBossThreats && d.wealdHigherBosses && d.bossLocationSources ? weald.length : 0;
  return ruins.length + wealdCount + cove.length === 3;
}

export function allDefeatedBossIdentityKeys(
  ruins: readonly RuinsBossIdentity[],
  weald: readonly WealdBossIdentity[],
): ReadonlySet<string> {
  return new Set<string>([...ruins, ...weald]);
}

export function bossActEntryFromCeasedScript(
  script: string,
  level: CampaignLevel,
): BossActCombatEntry | undefined {
  if (script.startsWith("boss:cove:")) {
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
  const wealdMatch = /^boss:weald:(hag|brigandPounder|shrieker):(\d)$/.exec(script);
  if (wealdMatch) {
    const identity = wealdMatch[1] as WealdBossIdentity;
    const scriptLevel = Number(wealdMatch[2]);
    if (scriptLevel !== level) return undefined;
    return wealdBossActEntry(identity, level);
  }
  const ruinsMatch = /^boss:ruins:(\w+):(\d)$/.exec(script);
  if (!ruinsMatch) return undefined;
  const identity = ruinsMatch[1] as RuinsBossIdentity;
  const scriptLevel = Number(ruinsMatch[2]);
  if (!Object.hasOwn(RUINS_COMBAT_LEVELS, identity) || scriptLevel !== level) return undefined;
  const row = RUINS_COMBAT_LEVELS[identity][level - 1]!;
  return {
    script: row.script,
    description: row.description,
    card: row.card,
    ability: row.ability,
  };
}
