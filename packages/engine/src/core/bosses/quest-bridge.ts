import { COVE_HIGHER_BOSS_ENTRIES } from "../../cove/bosses/higher-boss-entries";
import { WEALD_HIGHER_BOSS_ENTRIES } from "../../weald/bosses/higher-boss-entries";
import { ensureCampaignBossScriptsRegistered } from "../../shared/core/registry";
import { bossEnabledForPacks } from "../../../../data/src/shared/content-packs";
import { RUINS_COMBAT_LEVELS } from "./ruins/ruins-combat-levels";
import {
  basicQuests,
  type BasicQuestId,
  type CampaignLevel,
} from "../../../../data/src/shared/quests/basic-quests";
import { readCampaignLevel } from "../../shared/hamlet/hamlet-campaign";
import { ensureCoreBossScriptsRegistered } from "./boss-scripts";
import {
  DARKEST_MAMMOTH_CYST_SCRIPT_ID,
  DARKEST_SHUFFLING_HORROR_SCRIPT_ID,
  DARKEST_TEMPLARS_SCRIPT_ID,
} from "./darkest/darkest-mid-boss-scripts";
import { getBossScript } from "./registry";
import type { BossScriptId } from "./types";
import { warrensBossActEntry } from "../../warrens/bosses/boss-act-entry";

/** quest:p019 @ CL I 沙盒缺省；与 `necromancer-i` 脚本 id 一致，避免 quest-bridge ↔ 脚本模块循环依赖。 */
const FACE_THE_THREAT_DEFAULT_SCRIPT_ID_CL1 =
  "boss:ruins:necromancer:1" as const satisfies BossScriptId;

/** 是否为 Boss / 最暗定额任务卡。 */
export function isBossQuestId(questId: string): questId is BasicQuestId {
  const quest = basicQuests.find((q) => q.id === questId);
  return quest !== undefined && "bossQuest" in quest && quest.bossQuest;
}

/**
 * Boss 任务 → 战斗脚本 id（一对一任务卡，如最暗 p016–p018）。
 * 仅填入**已注册** Boss 脚本；无脚本则留空，不编造 id。
 *
 * | questId     | 印刷 Boss（p16–18 SPECIAL） | 脚本 |
 * |-------------|------------------------------|------|
 * | quest:p016  | Shuffling Horror             | boss:darkest:shuffling-horror |
 * | quest:p017  | Templars                     | boss:darkest:templars           |
 * | quest:p018  | Mammoth Cyst                 | boss:darkest:mammoth-cyst       |
 */
export const bossQuestScriptId: Partial<Record<BasicQuestId, BossScriptId>> = {
  "quest:p016": DARKEST_SHUFFLING_HORROR_SCRIPT_ID,
  "quest:p017": DARKEST_TEMPLARS_SCRIPT_ID,
  "quest:p018": DARKEST_MAMMOTH_CYST_SCRIPT_ID,
};

/**
 * quest:p019 **Face the Threat!** 随战役等级对应 Ruins Boss **等级**（规则书 §2.1 / §14.1）；
 * 具体四 Boss 之一由迫近威胁决定（§2.2），运行时未接。
 *
 * 已核实且已注册：战役 I 级 → Necromancer I（`boss:ruins:necromancer:1`，#331）。
 * II/III 与其它 Boss 脚本落地后再填；未映射等级仍走普通第 4 轮撤退（Kyries 认可）。
 */
export const faceTheThreatBossScriptByCampaignLevel: Partial<Record<CampaignLevel, BossScriptId>> =
  {
    1: FACE_THE_THREAT_DEFAULT_SCRIPT_ID_CL1,
  };

/** Face the Threat 任务卡 id（印刷 p19）。 */
export const FACE_THE_THREAT_QUEST_ID = "quest:p019" as const satisfies BasicQuestId;

export function isFaceTheThreatQuestId(
  questId: string,
): questId is typeof FACE_THE_THREAT_QUEST_ID {
  return questId === FACE_THE_THREAT_QUEST_ID;
}

export type BossQuestScriptContext = {
  readonly contentPacks?: readonly import("../../../../data/src/shared/content-packs").ContentPackId[];
  readonly wealdHigherBosses?: true;
  readonly coveHigherBosses?: true;
  readonly warrensSwinePrinceII?: true;
  readonly warrensSwinePrinceIII?: true;
  readonly warrensFleshII?: true;
  readonly warrensFleshIII?: true;
  readonly warrensVvulfII?: true;
  readonly warrensVvulfIII?: true;
  readonly campaignLevel?: CampaignLevel;
  readonly activeBossThreatScriptId?: BossScriptId;
  readonly imminentThreatDescriptionCardId?: string;
};

export function resolveBossScriptIdForQuest(
  questId: string,
  context?: BossQuestScriptContext | null,
): BossScriptId | undefined {
  if (
    context?.activeBossThreatScriptId &&
    !bossEnabledForPacks(context.contentPacks, context.activeBossThreatScriptId)
  )
    return undefined;
  if (!isBossQuestId(questId)) return undefined;
  const level = readCampaignLevel(context ?? {});
  if (questId === FACE_THE_THREAT_QUEST_ID && level > 1) {
    if (
      (context?.warrensSwinePrinceII ||
        context?.warrensFleshII ||
        context?.warrensVvulfII ||
        context?.warrensSwinePrinceIII ||
        context?.warrensFleshIII ||
        context?.warrensVvulfIII) &&
      context.contentPacks?.includes("warrens")
    ) {
      const enabled = {
        flesh: level === 2 ? context.warrensFleshII : context.warrensFleshIII,
        swinePrince: level === 2 ? context.warrensSwinePrinceII : context.warrensSwinePrinceIII,
        brigandVvulf: level === 2 ? context.warrensVvulfII : context.warrensVvulfIII,
      };
      const active = context.activeBossThreatScriptId;
      const warrens = active && warrensBossActEntry(active, level);
      if (
        warrens &&
        enabled[warrens.identity] &&
        context.imminentThreatDescriptionCardId === warrens.description
      ) {
        ensureCampaignBossScriptsRegistered(context.contentPacks);
        if (getBossScript(warrens.script)?.combatEntry?.combatMonsterCardId === warrens.card)
          return warrens.script;
      }
    }
    const wealdEntry = WEALD_HIGHER_BOSS_ENTRIES.find(
      (e) => e.scriptId === context?.activeBossThreatScriptId && e.scriptId.endsWith(`:${level}`),
    );
    if (context?.wealdHigherBosses && context.contentPacks?.includes("weald") && wealdEntry) {
      ensureCampaignBossScriptsRegistered(context.contentPacks);
      const entry = getBossScript(wealdEntry.scriptId)?.combatEntry;
      const { scriptId, ...expected } = wealdEntry;
      return context.imminentThreatDescriptionCardId === expected.descriptionAbilityCardId &&
        entry &&
        Object.entries(expected).every(([key, value]) => entry[key as keyof typeof entry] === value)
        ? scriptId
        : undefined;
    }
    const coveEntry = COVE_HIGHER_BOSS_ENTRIES.find(
      (e) => e.scriptId === context?.activeBossThreatScriptId && e.scriptId.endsWith(`:${level}`),
    );
    if (context?.contentPacks?.includes("cove") && coveEntry) {
      ensureCampaignBossScriptsRegistered(context.contentPacks);
      const entry = getBossScript(coveEntry.scriptId)?.combatEntry;
      const { scriptId, ...expected } = coveEntry;
      return context.imminentThreatDescriptionCardId === expected.descriptionAbilityCardId &&
        entry &&
        Object.entries(expected).every(([key, value]) => entry[key as keyof typeof entry] === value)
        ? scriptId
        : undefined;
    }
    // II 只按本次实际威胁匹配；不使用沙盒缺省或任务级临时映射。
    ensureCoreBossScriptsRegistered();
    const active = context?.activeBossThreatScriptId;
    const entry = active ? getBossScript(active)?.combatEntry : undefined;
    const expected = Object.values(RUINS_COMBAT_LEVELS)
      .flat()
      .find((e) => e.script === active && e.script.endsWith(`:${level}`));
    return expected &&
      context?.imminentThreatDescriptionCardId === expected.description &&
      entry?.descriptionAbilityCardId === expected.description
      ? active
      : undefined;
  }
  const direct = bossQuestScriptId[questId];
  if (direct) return direct;
  if (questId === FACE_THE_THREAT_QUEST_ID) {
    ensureCoreBossScriptsRegistered();
    const active = context?.activeBossThreatScriptId;
    if (active && !active.endsWith(":1")) return undefined;
    if (active && getBossScript(active)) return active;
    return faceTheThreatBossScriptByCampaignLevel[level];
  }
  return undefined;
}
