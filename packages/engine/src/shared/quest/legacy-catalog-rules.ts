import {
  upgradeLegacyCurioBlock,
  upgradeLegacyDeploymentStop,
  upgradeLegacyDungeonChoice,
  upgradeLegacyRoomStop,
  upgradeLegacySuspendedBattleEvents,
} from "./legacy-dungeon-messages";
import { upgradeLegacyCoreBossDungeon } from "../../core/bosses/legacy-save-metadata";
import type { DungeonState } from "../dungeon/dungeon";
import { curioCardSchema, planCurioEffects } from "../../../../data/src/shared/curios/curio";
import { HEART_OF_DARKNESS } from "../../../../data/src/core/bosses/final/heart-of-darkness";
import { GESTATING_HEART } from "../../../../data/src/core/bosses/final/gestating-heart";
import {
  ANCESTOR_FIRST_FORM,
  ANCESTOR_FIRST_FORM_SKILLS,
  ANCESTOR_SECOND_FORM,
  TIME_HEALS_ALL,
} from "../../../../data/src/core/bosses/ancestor/ancestor";
import { SHUFFLING_HORROR } from "../../../../data/src/core/bosses/shuffling-horror/shuffling-horror";
import {
  MAMMOTH_CYST,
  WHITE_CELL_STALK,
} from "../../../../data/src/core/bosses/mammoth-cyst/mammoth-cyst";
import { TEMPLARS } from "../../../../data/src/core/bosses/templars/templars";
import { FANATIC_COMBAT } from "../../../../data/src/core/bosses/fanatic/fanatic";
import { isPyreCard, PYRE_DODGE } from "../../../../data/src/core/bosses/fanatic/pyre";
import { COLLECTOR_HEADERS } from "../../../../data/src/core/bosses/collector/collector";
import { CORE_MONSTER_ATTACKS } from "../../../../data/src/core/monsters/core-monster-attacks";
import { CORE_MONSTER_NO_ACC } from "../../../../data/src/core/monsters/core-monster-no-acc";
import { PROPHET_COMBAT } from "../../../../data/src/core/bosses/prophet/prophet";
import { NECROMANCER_COMBAT } from "../../../../data/src/core/bosses/necromancer/necromancer";
import {
  coreOrdinaryMonsterDefence,
  coreOrdinaryMonsterHeader,
} from "../../../../data/src/core/monsters/core-ordinary-monster-headers";

import {
  legacyWealdBossRoomReasons,
  legacyWealdDistributionSources,
  legacyWealdRoomEffects,
} from "../../weald/quests/legacy-save-metadata";

const coreMonsterRuleMigrations = [
  ...CORE_MONSTER_ATTACKS.map(({ id, name, slot, attack, effects }) => ({
    id,
    name,
    slot,
    key: "coreAttack",
    value: attack,
    addedEffects:
      attack.summonOnHit ||
      (id === ANCESTOR_FIRST_FORM.cardId &&
        slot === ANCESTOR_FIRST_FORM_SKILLS.imperfectReproduction.slot)
        ? effects
        : undefined,
  })),
  ...CORE_MONSTER_NO_ACC.map(({ id, name, slot, rule }) => ({
    id,
    name,
    slot,
    key: "coreNoAcc",
    value: rule,
    addedEffects:
      id === TIME_HEALS_ALL.id && slot === TIME_HEALS_ALL.slot ? TIME_HEALS_ALL.effects : undefined,
  })),
];
import { upgradeLegacyCoveCurioRows } from "../../cove/quests/legacy-curio";

const legacyRulePaths: Readonly<Record<string, readonly string[]>> = {
  actor_damage_bonus: ["actorDamage"],
  allies_stress: ["alliesStress"],
  bleed_blight_transfer: ["transfer"],
  buff_defence: ["buffDefence"],
  condition_defence: ["conditionDefence"],
  damage_bonus: ["damage"],
  damage_bonuses: ["damageBonuses"],
  effect_line_receipts: ["receipts"],
  higher_condition_defence: ["higherConditionDefence"],
  monster_effects: ["effects"],
  rallying_flare: ["rallyingFlare"],
  range: ["range"],
  self_heal: ["self", "heal"],
  self_range: ["self", "range"],
  self_stress: ["self", "stress"],
  status_effects: ["statuses"],
  target_header: ["target", "header"],
  target_heal: ["target", "heal"],
  target_stress: ["target", "stress"],
  target_support: ["target", "support"],
  turn_start: ["turnStart"],
  weald_attack: ["wealdAttack"],
  weald_profile: ["wealdProfile"],
};

type RecordView = Readonly<Record<string, unknown>>;
const record = (value: unknown): RecordView | undefined =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as RecordView) : undefined;

function at(value: unknown, path: readonly string[]): unknown {
  return path.reduce<unknown>((node, key) => record(node)?.[key], value);
}

function upgradeCoreOrdinaryHeader(
  before: RecordView,
  after: RecordView,
  equal: (old: unknown, current: unknown) => boolean,
): RecordView {
  if (typeof before.id !== "string") return before;
  const header = coreOrdinaryMonsterHeader(before.id);
  if (!header || after.dodge !== header.dodge) return before;
  const previous = { ...after };
  if (!("dodge" in before)) delete previous.dodge;
  // 空白抗性、免疫两栏的 Rapturous Cultist 在旧目录中没有卡级规则对象。
  if (
    before.id === "monster_medium:p069" &&
    !("rules" in before) &&
    equal(after.rules, coreOrdinaryMonsterDefence(header))
  )
    delete previous.rules;
  return equal(before, previous) ? after : before;
}

function upgradeCoreBossDodge(
  before: RecordView,
  after: RecordView,
  equal: (old: unknown, current: unknown) => boolean,
): RecordView {
  const boss =
    [ANCESTOR_FIRST_FORM, ANCESTOR_SECOND_FORM, GESTATING_HEART, HEART_OF_DARKNESS].find(
      ({ cardId }) => cardId === before.id,
    ) ??
    [MAMMOTH_CYST, WHITE_CELL_STALK].find(({ id }) => id === before.id) ??
    (SHUFFLING_HORROR.id === before.id ? SHUFFLING_HORROR : undefined) ??
    Object.values(TEMPLARS).find(({ id }) => id === before.id) ??
    FANATIC_COMBAT.find(({ id }) => id === before.id) ??
    COLLECTOR_HEADERS.find(({ id }) => id === before.id) ??
    PROPHET_COMBAT.find(({ id }) => id === before.id) ??
    Object.values(NECROMANCER_COMBAT).find(({ cardId }) => cardId === before.id);
  const dodge =
    boss?.dodge ??
    (typeof before.id === "string" && isPyreCard(before.id) ? PYRE_DODGE : undefined);
  if (dodge === undefined || after.dodge !== dodge || "dodge" in before) return before;
  const { dodge: _dodge, ...previous } = after;
  void _dodge;
  return equal(before, previous) ? after : before;
}

// 只升级完整匹配旧文案的停点。整张牌池及其他状态仍参加快照比较。
function upgradeCurioStop(old: unknown, current: unknown): unknown {
  const before = record(old);
  const after = record(current);
  if (!before || !after || !Array.isArray(after.cards)) return old;
  const active = record(before.active);
  const replayActive = record(after.active);
  if (!active || !replayActive || active.cardId !== replayActive.cardId) return old;
  const card = curioCardSchema.safeParse(
    after.cards.find((item) => record(item)?.id === active.cardId),
  );
  if (!card.success) return old;
  const plan = planCurioEffects(card.data, false);
  if (plan.status !== "pending") return old;
  const label = `${card.data.id} p${card.data.source.page}`;
  const rows = plan.rows.map((row) => `${row.printed}（${row.reason}）`).join("；");
  const previous = `${label} 待确认（R-048 / Q-60 停点模板）：${rows}；未结算任何效果，不把未知行判作负面或装饰`;
  const currentReason = `${label} 效果行待复核：${rows}；整张卡暂缓结算`;
  return active.blockedReason === previous && replayActive.blockedReason === currentReason
    ? { ...before, active: { ...active, blockedReason: currentReason } }
    : old;
}

/** 旧目录把核准来源写在卡内；来源为确切旧值且其余字段全等时才去掉。 */
function upgradeCardSource(
  old: unknown,
  current: unknown,
  field: string,
  expected: string,
  equal: (a: unknown, b: unknown) => boolean,
) {
  const before = record(old);
  const after = record(current);
  if (!before || !after || before[field] !== expected) return old;
  const previous = { ...before };
  delete previous[field];
  return equal(previous, after) ? after : old;
}

/**
 * 旧疾病规则带规则书页来源，旧怪癖带正负来源标签。
 * 只有来源是确切旧形状、其余字段逐项相等时才去掉。
 */
function upgradeConditionCards(
  old: unknown,
  current: unknown,
  equal: (a: unknown, b: unknown) => boolean,
): unknown {
  const before = record(old);
  const after = record(current);
  if (!before || !after) return old;
  const upgradeRowsWith = (
    cards: unknown,
    currentCards: unknown,
    upgrade: (before: unknown, after: unknown) => unknown,
  ): unknown =>
    Array.isArray(cards) && Array.isArray(currentCards) && cards.length === currentCards.length
      ? cards.map((card, index) => upgrade(card, currentCards[index]))
      : cards;
  const upgradeDiseaseCard = (disease: unknown, currentDisease: unknown): unknown => {
    const beforeDisease = record(disease);
    const afterDisease = record(currentDisease);
    if (!beforeDisease || !afterDisease || beforeDisease.id !== afterDisease.id) return disease;
    const beforeRule = record(beforeDisease.rule);
    const afterRule = record(afterDisease.rule);
    const source = record(beforeRule?.source);
    if (
      !beforeRule ||
      !afterRule ||
      !source ||
      source.file !== "DD_EN_COREBOX_RULES.pdf" ||
      (source.page !== 27 && source.page !== 28)
    )
      return disease;
    const { source: _source, ...previousRule } = beforeRule;
    void _source;
    if (!equal(previousRule, afterRule)) return disease;
    return equal({ ...beforeDisease, rule: afterRule }, afterDisease) ? afterDisease : disease;
  };
  return {
    ...before,
    ...(Array.isArray(before.diseases)
      ? { diseases: upgradeRowsWith(before.diseases, after.diseases, upgradeDiseaseCard) }
      : {}),
    ...(Array.isArray(before.quirks)
      ? {
          quirks: upgradeRowsWith(before.quirks, after.quirks, (quirk, currentQuirk) =>
            upgradeCardSource(quirk, currentQuirk, "polarity_source", "rulebook_r26_r27", equal),
          ),
        }
      : {}),
  };
}

/**
 * 旧任务分布把 R/Q、图样哈希和审阅日期写在 `source`。
 * Weald 核对完整历史来源；核心沿用原有页前缀兼容。其余字段仍须逐项一致。
 */
function upgradeQuestDistributionSource(
  old: unknown,
  current: unknown,
  equal: (a: unknown, b: unknown) => boolean,
): unknown {
  const before = record(old);
  const after = record(current);
  if (!before || !after || before.questId !== after.questId) return old;
  if (typeof before.source !== "string" || typeof after.source !== "string") return old;
  if (before.source === after.source) return old;
  if (typeof after.questId === "string" && after.questId.startsWith("quest:weald:")) {
    if (before.source !== legacyWealdDistributionSources[after.questId]) return old;
  } else {
    const legacyPrefix = after.source.replace(/^02_DD_CARDS_COREBOX\//, "");
    if (before.source !== legacyPrefix && !before.source.startsWith(`${legacyPrefix};`)) return old;
  }
  return equal({ ...before, source: after.source }, after) ? after : old;
}

function upgradeWealdRoomCatalog(
  old: unknown,
  current: unknown,
  equal: (a: unknown, b: unknown) => boolean,
): unknown {
  const after = record(current);
  if (!after || !Array.isArray(after.cards) || after.cards.length !== 9) return old;
  const legacyCards: RecordView[] = [];
  for (const entry of after.cards) {
    const card = record(entry);
    if (
      !card ||
      card.boss !== false ||
      typeof card.id !== "string" ||
      !/^room:weald:0[1-9]$/.test(card.id) ||
      "verifiedEffect" in card ||
      "pendingReview" in card
    )
      return old;
    legacyCards.push({
      ...card,
      verifiedEffect: legacyWealdRoomEffects[card.id] ?? null,
      pendingReview: [],
    });
  }
  return equal(old, { ...after, cards: legacyCards }) ? after : old;
}

function previousWealdMonsterMetadata(card: RecordView): RecordView | undefined {
  if (card.id === "monster_medium:weald:p015")
    return { ...card, verifiedRuleRulings: ["R-244", "R-247", "R-253"] };
  if (!Array.isArray(card.skills)) return undefined;
  let hasWealdAttack = false;
  const skills: unknown[] = [];
  for (const row of card.skills) {
    const skill = record(row);
    const rules = record(skill?.rules);
    const attack = record(rules?.wealdAttack);
    if (attack && attack.cardId === card.id && attack.slot === skill?.slot) {
      hasWealdAttack = true;
      skills.push({ ...skill, rules: { ...rules, wealdAttack: { ...attack, ruling: "R-230" } } });
    } else {
      skills.push(row);
    }
  }
  return hasWealdAttack ? { ...card, skills } : undefined;
}

function upgradeLegacyWealdBossRoomReason(
  old: unknown,
  current: unknown,
  equal: (a: unknown, b: unknown) => boolean,
): unknown {
  const active = record(current);
  if (!active || typeof active.cardId !== "string") return old;
  const previous = legacyWealdBossRoomReasons
    .get(active.cardId)
    ?.find(([reason]) => reason === active.blockedReason)?.[1];
  return previous && equal(old, { ...active, blockedReason: previous }) ? current : old;
}

const legacyBossChoicePrompts = [
  [/^necromancer-summon:\d+$/, "召唤区域已满：选择角色与最近可用区域", "R-034"],
  [/^pounder-reinforcements:\d+$/, "增援区域已满：选择角色与最近可用区域", "R-034"],
  [
    /^hamlet-haunted:\d+$/,
    "Haunted Graveyard：从并列最低点数的英雄中选择一名首日墓地守卫",
    "R-125",
  ],
] as const;

function upgradeLegacyBossChoicePrompt(
  old: unknown,
  current: unknown,
  equal: (a: unknown, b: unknown) => boolean,
): unknown {
  const choice = record(current);
  const id = choice?.id;
  if (!choice || typeof id !== "string" || typeof choice.prompt !== "string") return old;
  const match = legacyBossChoicePrompts.find(
    ([pattern, text]) => pattern.test(id) && choice.prompt === text,
  );
  const collector = /^collector-summon:\d+:([^:]+)$/.exec(id);
  const priorPrompt = match
    ? match[1] + "（" + match[2] + "）"
    : collector &&
        choice.prompt === "Collect All · " + collector[1] + "：选择挤占角色与最近可用区域"
      ? choice.prompt + "（R-034）"
      : undefined;
  return priorPrompt && equal(old, { ...choice, prompt: priorPrompt }) ? current : old;
}

export function upgradeLegacyCatalogRules(
  snapshot: unknown,
  replay: unknown,
  equal: (old: unknown, current: unknown) => boolean,
  legacyIds: boolean,
): unknown {
  const upgradeRows = (old: unknown, current: unknown): unknown => {
    if (!Array.isArray(old) || !Array.isArray(current) || old.length !== current.length) return old;
    return old.map((value, index) => upgradeCard(value, current[index]));
  };

  const upgradeCard = (old: unknown, current: unknown, checkWeald = true): unknown => {
    const before = record(old);
    const after = record(current);
    if (!before || !after || before.id !== after.id || before.name !== after.name) return old;
    const historical = checkWeald ? previousWealdMonsterMetadata(after) : undefined;
    if (historical) {
      const supplied = legacyIds ? upgradeCard(old, historical, false) : old;
      if (equal(supplied, historical)) return after;
    }
    const supplied = record(before.rules);
    if (!legacyIds) {
      const migrations = coreMonsterRuleMigrations.filter(
        ({ id, name }) => id === before.id && name === before.name,
      );
      if (migrations.length && Array.isArray(before.skills) && Array.isArray(after.skills)) {
        const replaySkills: unknown[] = after.skills;
        const next = {
          ...before,
          skills: before.skills.map((row: unknown) => {
            const migration = migrations.find(({ slot }) => slot === record(row)?.slot);
            if (!migration) return row;
            const newSkill = record(
              replaySkills.find((item) => record(item)?.slot === migration.slot),
            );
            const newRules = record(newSkill?.rules);
            if (!newSkill || !newRules || !equal(newRules[migration.key], migration.value))
              return row;
            const { rules: _rules, ...legacySkill } = newSkill;
            const legacyRules: Record<string, unknown> = { ...newRules };
            delete legacyRules[migration.key];
            void _rules;
            if (migration.addedEffects) {
              if (!equal(record(legacyRules.effects)?.effects, migration.addedEffects)) return row;
              delete legacyRules.effects;
            }
            const legacy = Object.keys(legacyRules).length
              ? { ...legacySkill, rules: legacyRules }
              : legacySkill;
            return equal(row, legacy) ? newSkill : row;
          }),
        };
        return upgradeCoreBossDodge(upgradeCoreOrdinaryHeader(next, after, equal), after, equal);
      }
      if (typeof before.id === "string" && isPyreCard(before.id))
        return upgradeCoreBossDodge(before, after, equal);
      const verified = record(after.rules);
      // 第 5 组首版的 Absolution 缺少形态字段。只升级其余规则完全匹配的目录记录。
      const suppliedHeal = record(supplied?.healSupport);
      const verifiedHeal = record(verified?.healSupport);
      if (supplied && verified && suppliedHeal && verifiedHeal?.requiredForm === "human") {
        const { requiredForm: _form, ...previousHeal } = verifiedHeal;
        void _form;
        if (equal(supplied, { ...verified, healSupport: previousHeal }))
          return { ...before, rules: verified };
      }
      if (
        !supplied ||
        !verified ||
        "directAttack" in supplied ||
        "healSupport" in supplied ||
        "buffGuard" in supplied ||
        "control" in supplied ||
        "special" in supplied ||
        (!("directAttack" in verified) &&
          !("healSupport" in verified) &&
          !("buffGuard" in verified) &&
          !("control" in verified) &&
          !("special" in verified))
      )
        return old;
      const {
        directAttack: _attack,
        healSupport: _heal,
        buffGuard: _guard,
        control: _control,
        special: _special,
        ...previousRules
      } = verified;
      void _attack;
      void _heal;
      void _guard;
      void _control;
      void _special;
      return equal(supplied, previousRules) ? { ...before, rules: verified } : old;
    }
    if (
      "rules" in before &&
      (!supplied ||
        Object.entries(supplied).some(([key, field]) => !equal(field, record(after.rules)?.[key])))
    )
      return old;

    const next = { ...before };
    for (const [key, field] of Object.entries(before)) {
      if (!key.startsWith("verified_")) continue;
      const path = legacyRulePaths[key.slice("verified_".length)];
      if (!path || !equal(field, at(after.rules, path))) return old;
      delete next[key];
    }
    if (after.rules !== undefined) next.rules = after.rules;
    if (Array.isArray(before.skills)) next.skills = upgradeRows(before.skills, after.skills);
    return upgradeCoreBossDodge(upgradeCoreOrdinaryHeader(next, after, equal), after, equal);
  };

  // 未登记兼容转换的快照字段仍按原值比较。
  const upgradeFields = (
    old: unknown,
    current: unknown,
    transform: Readonly<Record<string, (a: unknown, b: unknown) => unknown>>,
  ): unknown => {
    const before = record(old);
    const after = record(current);
    if (!before || !after) return old;
    const result = { ...before };
    for (const [key, upgrade] of Object.entries(transform))
      if (key in before) result[key] = upgrade(before[key], after[key]);
    return result;
  };
  const upgradeConditions = (old: unknown, current: unknown): unknown =>
    upgradeConditionCards(old, current, equal);
  const upgradeQuestDistribution = (old: unknown, current: unknown): unknown =>
    upgradeQuestDistributionSource(old, current, equal);
  const upgradeResolveCards = (old: unknown, current: unknown): unknown =>
    Array.isArray(old) && Array.isArray(current) && old.length === current.length
      ? old.map((card, index) =>
          upgradeCardSource(
            upgradeCard(card, current[index]),
            current[index],
            "role_source",
            "ruling_r053",
            equal,
          ),
        )
      : old;
  const catalog = (old: unknown, current: unknown) =>
    upgradeFields(old, current, {
      heroStats: upgradeRows,
      skills: upgradeRows,
      monsters: upgradeRows,
      conditions: upgradeConditions,
    });
  const upgradeChoice = (old: unknown, current: unknown) =>
    upgradeLegacyDungeonChoice(upgradeLegacyBossChoicePrompt(old, current, equal), current, equal);
  const upgradeDeployment = (old: unknown, current: unknown) =>
    upgradeLegacyDeploymentStop(old, current, equal);
  const upgradeCurioBlock = (old: unknown, current: unknown) =>
    upgradeLegacyCurioBlock(old, current, equal);
  const upgradeRoomCards = (old: unknown, current: unknown) =>
    upgradeWealdRoomCatalog(
      upgradeFields(old, current, {
        active: (old, current) =>
          upgradeLegacyRoomStop(
            upgradeLegacyWealdBossRoomReason(old, current, equal),
            current,
            equal,
          ),
      }),
      current,
      equal,
    );
  const upgradeBattle = (old: unknown, current: unknown): unknown =>
    upgradeFields(catalog(old, current), current, {
      resolveCards: upgradeResolveCards,
      conditions: upgradeConditions,
      skillPrefix: (old, current) => upgradeFields(old, current, { original: upgradeBattle }),
      pending: (old, current) =>
        upgradeFields(old, current, {
          prefix: (old, current) => upgradeFields(old, current, { original: upgradeBattle }),
          choice: upgradeChoice,
          events: (old, current) => upgradeLegacySuspendedBattleEvents(old, current, equal),
        }),
    });
  const upgradeGame = (old: unknown, current: unknown): unknown =>
    upgradeFields(old, current, {
      dungeon: (old, current) => {
        const before = record(old);
        const after = record(current);
        const dungeon =
          before && after
            ? upgradeLegacyCoreBossDungeon(
                before as unknown as DungeonState,
                after as unknown as DungeonState,
                equal,
              )
            : old;
        return upgradeFields(dungeon, current, {
          battleCatalog: catalog,
          resolveCards: upgradeResolveCards,
          conditions: upgradeConditions,
          questDistribution: upgradeQuestDistribution,
          roomCards: upgradeRoomCards,
          curio: (old, current) =>
            upgradeFields(upgradeCurioStop(old, current), current, {
              active: upgradeCurioBlock,
              last: upgradeCurioBlock,
              cards: (old, current) => upgradeLegacyCoveCurioRows(old, current, equal),
            }),
          darkest: (old, current) =>
            upgradeFields(old, current, { ordinaryDeployment: upgradeDeployment }),
          monsterPool: (old, current) => upgradeFields(old, current, { active: upgradeDeployment }),
          replacementPreparation: (old, current) =>
            upgradeFields(old, current, { choice: upgradeChoice }),
          pending: upgradeChoice,
          deathTrinketChoice: upgradeChoice,
        });
      },
      battle: upgradeBattle,
      trinketChoice: (old, current) =>
        upgradeFields(old, current, { original: upgradeGame, choice: upgradeChoice }),
    });
  return upgradeLegacyIconMetadata(upgradeGame(snapshot, replay));
}

/**
 * 旧档图样元数据只按精确旧值升级：
 * - R-089 的两张赏金猎人卡曾把含义写成 `Debuff (R-089 card-specific)`；
 * - R-056 的两张意志卡曾带 `approval: "R-056"` 审核标记。
 * 其他含义或 approval 保持原样，不把篡改过的快照洗成新数据。
 */
export function upgradeLegacyIconMetadata(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(upgradeLegacyIconMetadata);
  const before = record(value);
  if (!before) return value;
  const next: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(before)) next[key] = upgradeLegacyIconMetadata(field);
  if (
    before.meaning_en === "Debuff (R-089 card-specific)" &&
    before.meaning_zh === "减益（R-089本卡限定）"
  ) {
    next.meaning_en = "Debuff";
    next.meaning_zh = "减益";
  }
  if (before.approval === "R-056") delete next.approval;
  return next;
}
