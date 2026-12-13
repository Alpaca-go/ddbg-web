import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";
import { vvulfIBossScript } from "../../warrens/bosses/vvulf/vvulf-i";
import { vvulfIIBossScript, vvulfIIIBossScript } from "../../warrens/bosses/vvulf/vvulf-higher";
import { bossEnabledForPacks, type ContentPackId } from "../../../../data/src/shared/content-packs";
import { ensureCoreBossScriptsRegistered } from "./necromancer/necromancer-i";
import {
  NECROMANCER_I_DESCRIPTION_ABILITY_CARD_ID,
  NECROMANCER_I_SCRIPT_ID,
} from "./necromancer/necromancer-i";
import { PROPHET_I_DESCRIPTION_ABILITY_CARD_ID, PROPHET_I_SCRIPT_ID } from "./prophet/prophet-i";
import { HAG_I_DESCRIPTION_ABILITY_CARD_ID, HAG_I_SCRIPT_ID } from "../../weald/bosses/hag/hag-i";
import {
  SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID,
  SWINE_PRINCE_I_SCRIPT_ID,
} from "../../warrens/bosses/swine-prince/swine-prince-i";
import {
  FLESH_I_DESCRIPTION_ABILITY_CARD_ID,
  FLESH_I_SCRIPT_ID,
} from "../../warrens/bosses/flesh/flesh-i";
import {
  SIREN_I_DESCRIPTION_ABILITY_CARD_ID,
  SIREN_I_SCRIPT_ID,
} from "../../cove/bosses/siren/siren-i";
import {
  COLLECTOR_I_DESCRIPTION_ABILITY_CARD_ID,
  COLLECTOR_I_SCRIPT_ID,
} from "./collector/collector-i";
import { FANATIC_I_DESCRIPTION_ABILITY_CARD_ID, FANATIC_I_SCRIPT_ID } from "./fanatic/fanatic-i";
import { getBossScript, listBossScripts } from "./registry";
import type { BossScriptId } from "./types";

/** 核心盒 Ruins 四 Boss（spec §2.3 §2.4）。 */
export type RuinsBossIdentity = "necromancer" | "prophet" | "collector" | "fanatic";

/** Boss Description 印刷 id（extract `boss_ability.json` 核实）。 */
export const RUINS_BOSS_DESCRIPTION_CARD_ID: Record<
  RuinsBossIdentity,
  Record<CampaignLevel, string>
> = {
  necromancer: {
    1: "boss_ability:p001",
    2: "boss_ability:p002",
    3: "boss_ability:p003",
  },
  prophet: {
    1: "boss_ability:p007",
    2: "boss_ability:p008",
    3: "boss_ability:p009",
  },
  collector: {
    1: "boss_ability:p013",
    2: "boss_ability:p014",
    3: "boss_ability:p015",
  },
  fanatic: {
    1: "boss_ability:p019",
    2: "boss_ability:p020",
    3: "boss_ability:p021",
  },
};

export const RUINS_BOSS_IDENTITIES: readonly RuinsBossIdentity[] = [
  "necromancer",
  "prophet",
  "collector",
  "fanatic",
];

import {
  WEALD_BOSS_IDENTITIES,
  WEALD_BOSS_DESCRIPTION_CARD_ID,
  type WealdBossIdentity,
} from "../../weald/catalog";
export { WEALD_BOSS_IDENTITIES, WEALD_BOSS_DESCRIPTION_CARD_ID };
export type { WealdBossIdentity };
import {
  WARRENS_BOSS_IDENTITIES,
  WARRENS_BOSS_DESCRIPTION_CARD_ID,
  type WarrensBossIdentity,
} from "../../warrens/catalog";
export { WARRENS_BOSS_IDENTITIES, WARRENS_BOSS_DESCRIPTION_CARD_ID };
export type { WarrensBossIdentity };
import {
  COVE_BOSS_IDENTITIES,
  COVE_BOSS_DESCRIPTION_CARD_ID,
  type CoveBossIdentity,
} from "../../cove/catalog";
export { COVE_BOSS_IDENTITIES, COVE_BOSS_DESCRIPTION_CARD_ID };
export type { CoveBossIdentity };

let coveDescriptionToIdentity: Map<string, CoveBossIdentity> | undefined;

function readCoveDescriptionToIdentity(): Map<string, CoveBossIdentity> {
  if (!coveDescriptionToIdentity) {
    coveDescriptionToIdentity = new Map();
    for (const identity of COVE_BOSS_IDENTITIES) {
      for (const level of [1, 2, 3] as const) {
        const cardId = COVE_BOSS_DESCRIPTION_CARD_ID[identity][level];
        if (cardId) coveDescriptionToIdentity.set(cardId, identity);
      }
    }
  }
  return coveDescriptionToIdentity;
}

export function coveBossIdentityForDescriptionCard(
  descriptionCardId: string,
): CoveBossIdentity | undefined {
  return readCoveDescriptionToIdentity().get(descriptionCardId);
}

const COVE_SCRIPT_IDENTITY: Record<string, CoveBossIdentity> = {
  siren: "siren",
  shambler: "shambler",
  "drowned-crew": "drownedCrew",
};

export function coveBossIdentityForScriptId(scriptId: BossScriptId): CoveBossIdentity | undefined {
  if (!scriptId.startsWith("boss:cove:")) return undefined;
  const slug = scriptId.split(":")[2];
  return slug ? COVE_SCRIPT_IDENTITY[slug] : undefined;
}

const WEALD_SCRIPT_IDENTITY: Record<string, WealdBossIdentity> = {
  hag: "hag",
  shrieker: "shrieker",
  brigandPounder: "brigandPounder",
};

export function wealdBossIdentityForScriptId(
  scriptId: BossScriptId,
): WealdBossIdentity | undefined {
  if (!scriptId.startsWith("boss:weald:")) return undefined;
  const slug = scriptId.split(":")[2];
  return slug ? WEALD_SCRIPT_IDENTITY[slug] : undefined;
}

const warrensDescriptionToIdentity = new Map<string, WarrensBossIdentity>();
for (const identity of WARRENS_BOSS_IDENTITIES) {
  for (const level of [1, 2, 3] as const) {
    const cardId = WARRENS_BOSS_DESCRIPTION_CARD_ID[identity][level];
    if (cardId) warrensDescriptionToIdentity.set(cardId, identity);
  }
}

export function warrensBossIdentityForDescriptionCard(
  descriptionCardId: string,
): WarrensBossIdentity | undefined {
  return warrensDescriptionToIdentity.get(descriptionCardId);
}

const wealdDescriptionToIdentity = new Map<string, WealdBossIdentity>();
for (const identity of WEALD_BOSS_IDENTITIES) {
  for (const level of [1, 2, 3] as const) {
    const cardId = WEALD_BOSS_DESCRIPTION_CARD_ID[identity][level];
    if (cardId) wealdDescriptionToIdentity.set(cardId, identity);
  }
}

export function wealdBossIdentityForDescriptionCard(
  descriptionCardId: string,
): WealdBossIdentity | undefined {
  return wealdDescriptionToIdentity.get(descriptionCardId);
}

const descriptionToIdentity = new Map<string, RuinsBossIdentity>();
for (const identity of RUINS_BOSS_IDENTITIES) {
  for (const level of [1, 2, 3] as const) {
    descriptionToIdentity.set(RUINS_BOSS_DESCRIPTION_CARD_ID[identity][level], identity);
  }
}

export function ruinsBossIdentityForDescriptionCard(
  descriptionCardId: string,
): RuinsBossIdentity | undefined {
  return descriptionToIdentity.get(descriptionCardId);
}

/** 已注册脚本中，由 Description 卡反查 Boss 身份（随脚本落地扩展）。 */
export function ruinsBossIdentityForScriptId(
  scriptId: BossScriptId,
): RuinsBossIdentity | undefined {
  ensureCoreBossScriptsRegistered();
  const script = getBossScript(scriptId);
  const cardId = script?.combatEntry?.descriptionAbilityCardId;
  return cardId ? ruinsBossIdentityForDescriptionCard(cardId) : undefined;
}

/** 静态映射 + 已注册脚本 `combatEntry.descriptionAbilityCardId`。 */
function resolveAnyScriptIdForDescriptionCard(descriptionCardId: string): BossScriptId | undefined {
  if (descriptionCardId === vvulfIBossScript.combatEntry?.descriptionAbilityCardId)
    return vvulfIBossScript.id;
  if (descriptionCardId === vvulfIIBossScript.combatEntry.descriptionAbilityCardId)
    return vvulfIIBossScript.id;
  if (descriptionCardId === vvulfIIIBossScript.combatEntry.descriptionAbilityCardId)
    return vvulfIIIBossScript.id;
  if (descriptionCardId === NECROMANCER_I_DESCRIPTION_ABILITY_CARD_ID) {
    return NECROMANCER_I_SCRIPT_ID;
  }
  if (descriptionCardId === PROPHET_I_DESCRIPTION_ABILITY_CARD_ID) {
    return PROPHET_I_SCRIPT_ID;
  }
  if (descriptionCardId === COLLECTOR_I_DESCRIPTION_ABILITY_CARD_ID) {
    return COLLECTOR_I_SCRIPT_ID;
  }
  if (descriptionCardId === FANATIC_I_DESCRIPTION_ABILITY_CARD_ID) {
    return FANATIC_I_SCRIPT_ID;
  }
  if (descriptionCardId === HAG_I_DESCRIPTION_ABILITY_CARD_ID) {
    return HAG_I_SCRIPT_ID;
  }
  if (descriptionCardId === SWINE_PRINCE_I_DESCRIPTION_ABILITY_CARD_ID) {
    return SWINE_PRINCE_I_SCRIPT_ID;
  }
  if (descriptionCardId === FLESH_I_DESCRIPTION_ABILITY_CARD_ID) {
    return FLESH_I_SCRIPT_ID;
  }
  if (descriptionCardId === SIREN_I_DESCRIPTION_ABILITY_CARD_ID) {
    return SIREN_I_SCRIPT_ID;
  }
  ensureCoreBossScriptsRegistered();
  for (const script of listBossScripts()) {
    if (script.combatEntry?.descriptionAbilityCardId === descriptionCardId) return script.id;
  }
  return undefined;
}

/** 包权限来自战役配置，不能由全局注册表是否曾加载过推断。 */
export function resolveScriptIdForDescriptionCard(
  descriptionCardId: string,
  packs?: readonly ContentPackId[],
  pounderDungeonThreats = false,
  shriekerBossBattles = false,
  wealdHigherBosses = false,
): BossScriptId | undefined {
  const id = resolveAnyScriptIdForDescriptionCard(descriptionCardId);
  if (id?.startsWith("boss:weald:") && !id.endsWith(":1") && !wealdHigherBosses) return undefined;
  if (id === "boss:weald:shrieker:1" && !shriekerBossBattles) return undefined;
  // 注册表是全局缓存；新版本不得改变旧日志的 Pounder 未注册停点。
  if (id === "boss:weald:brigandPounder:1" && !pounderDungeonThreats) return undefined;
  return id && bossEnabledForPacks(packs, id) ? id : undefined;
}

export function imminentThreatPoolForCampaign(
  campaignLevel: CampaignLevel,
  defeated: readonly RuinsBossIdentity[],
): readonly string[] {
  const remaining = RUINS_BOSS_IDENTITIES.filter((id) => !defeated.includes(id));
  return remaining.map((identity) => RUINS_BOSS_DESCRIPTION_CARD_ID[identity][campaignLevel]);
}

export function unregisteredImminentThreatHold(descriptionCardId: string): string {
  const ruinsIdentity = ruinsBossIdentityForDescriptionCard(descriptionCardId);
  if (ruinsIdentity) {
    return `${ruinsIdentity} 迫近威胁脚本未注册（spec §2.3）；被动与 Face the Threat 仍 hold`;
  }
  const wealdIdentity = wealdBossIdentityForDescriptionCard(descriptionCardId);
  if (wealdIdentity) {
    return `${wealdIdentity} 迫近威胁脚本未注册（Weald / spec §2.3）；被动与 Face the Threat 仍 hold`;
  }
  const warrensIdentity = warrensBossIdentityForDescriptionCard(descriptionCardId);
  if (warrensIdentity) {
    return `${warrensIdentity} 迫近威胁脚本未注册（Warrens / spec §2.3）；被动与 Face the Threat 仍 hold`;
  }
  const coveIdentity = coveBossIdentityForDescriptionCard(descriptionCardId);
  if (coveIdentity) {
    return `${coveIdentity} 迫近威胁脚本未注册（Cove / spec §2.3）；被动与 Face the Threat 仍 hold`;
  }
  return `未知 Boss 描述卡 ${descriptionCardId}；脚本未注册`;
}
