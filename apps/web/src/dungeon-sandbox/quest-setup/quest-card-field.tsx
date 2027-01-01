import { roomKindLabels } from "../labels";
import { useTabletopFormalUi } from "../../tabletop/tabletop-formal-ui-context";
import {
  basicQuests,
  questPrintedXpCap,
} from "../../../../../packages/data/src/shared/quests/basic-quests";
import { useState } from "react";
import "./expedition-prep.css";
import { CampaignIcon } from "../../card-art/campaign-art";
import { CardInspectModal, type CardInspectPayload } from "../../shared/card-inspect-modal";
import { lookupPrintQuestFace, cachedPrintQuestUrl } from "../../card-art/resolve-print-quest-art";
import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import type { BasicQuestId } from "../../../../../packages/data/src/shared/quests/basic-quests";
import { testTheWatersQuest } from "../../../../../packages/data/src/cove/quests/p001-test-the-waters";

export function roomMix(id: BasicQuestId) {
  const dist = basicQuests.find((q) => q.id === id)?.distribution;
  if (!dist) return "";
  const rooms = dist.counts.map(({ kind, count }) => roomKindLabels[kind] + " ×" + count);
  if (dist.randomizeNonObjective) rooms.push("随机非目标房 ×" + dist.randomizeNonObjective);
  return rooms.join(" · ");
}

export type QuestCardOption = {
  readonly id: BasicQuestId;
  readonly name: string;
  readonly expeditionRegion?: string;
  readonly restPoints: number | null;
  readonly xpKind:
    | "all"
    | "treasure"
    | "lair"
    | "gold"
    | "objective"
    | "curio"
    | "dark"
    | "camp"
    | "flat"
    | "broughtBack"
    | "returnedTrinkets";
  readonly roomsPerXp?: number;
  readonly maxRooms?: number;
  readonly flatXp?: 3;
};

type Goal = { goal: string; xp: string; condition?: string };

const deepHorrors = "每击杀一只 Uca Major 得 1 XP";
const deepHorrorsNote = "额外抽到的同名怪与撤退前的击杀均计入。";

// 同一份说明用于对比区、任务详情和原卡放大。发放数量仍由引擎结算。
const questGoals: Partial<Record<BasicQuestId, Goal>> = {
  "quest:weald:p006": { goal: "击杀 Hateful Virago", xp: "每击杀 1 只得 1 XP" },
  "quest:weald:p010": {
    goal: "带回补给",
    xp: "每带回 2 颗得 1 XP，每颗照常兑换 1 金",
    condition: "不掷常规开局补给骰，仍可获得额外补给。",
  },
  "quest:weald:p011": {
    goal: "烧毁目标橡树",
    xp: "每烧毁 1 棵得 1 XP",
    condition: "烧毁目标和结束战斗分别结算。",
  },
  "quest:warrens:p004": {
    goal: "击杀 Large Carrion Eater",
    xp: "每击杀 1 只得 1 XP",
    condition: "目标房先部署一只 II 级 Large Carrion Eater，再用 I 级怪物补满姿态。",
  },
  "quest:p004": {
    goal: "在 7 号目标房取回骨骸",
    xp: "每份骨骸得 1 XP",
    condition: "在指定区域花 2 行动取回骨骸，取回后才能清理。",
  },
  "quest:p005": {
    goal: "清理奇物房",
    xp: "每清理 1 间得 1 XP",
    condition: "奇物房必有战斗，含一只 II 级怪物。",
  },
  "quest:p009": {
    goal: "清理目标房",
    xp: "每清理 1 间得 1 XP",
    condition:
      "目标房生成 III 级 Bone Bearer。死灵法师 II 首战威胁生效时，先额外生成 Bone Captain。",
  },
  "quest:p010": {
    goal: "击败守卫并净化喷泉",
    xp: "每座喷泉得 1 XP",
    condition: "获胜后花 2 行动和 1 瓶任务药水净化。3 瓶任务药水只用于净化。",
  },
  "quest:weald:p001": {
    goal: "带回坏死真菌",
    xp: "每带回 1 个得 1 XP",
    condition: "目标房获胜时，至少保留 1 个未被砸碎的真菌。",
  },
  "quest:weald:p002": {
    goal: "击杀 Crone",
    xp: "每击杀 1 只得 1 XP",
    condition: "目标房使用 9 号房间卡，开战部署 II 级 Crone。",
  },
  "quest:weald:p003": {
    goal: "在 5 号目标房消毒橡树",
    xp: "每棵橡树得 1 XP",
    condition: "额外携带 3 枚药水。指定区域每次花 1 行动和 1 枚药水。",
  },
  "quest:weald:p004": { goal: "清理巢穴", xp: "每清理 1 间得 1 XP", condition: "巢穴只部署怪物。" },
  "quest:weald:p005": {
    goal: "清理房间",
    xp: "每清理 2 间得 1 XP",
    condition: "开战掷 d10，超过光照时首轮怪物先攻牌全部置顶。",
  },
  "quest:cove:p001": {
    goal: "在目标房取水样",
    xp: "每 " + testTheWatersQuest.roomsPerXp + " 份水样得 1 XP",
    condition:
      "2、5 或 8 号房的 A 区花 2 行动取样，最多记录 " + testTheWatersQuest.maxSamples + " 份。",
  },
  "quest:cove:p002": { goal: "清理房间", xp: "每清理 2 间得 1 XP", condition: "奇物房必有战斗。" },
  "quest:cove:p003": {
    goal: "击杀 Uca Major",
    xp: deepHorrors,
    condition: "目标房先部署 Uca Major，再从怪物牌堆补齐。" + deepHorrorsNote,
  },
  "quest:cove:p008": {
    goal: "击杀 Uca Major",
    xp: deepHorrors,
    condition: "目标房先部署 Uca Major 和 Squiffy Ghast，再补抽一张。" + deepHorrorsNote,
  },
  "quest:cove:p004": {
    goal: "清理巢穴",
    xp: "每清理 1 间得 1 XP",
    condition: "击杀海湾怪物的英雄承受腐蚀 2，持续 3 回合。",
  },
  "quest:cove:p005": {
    goal: "净化异界印记",
    xp: "每净化 1 个得 1 XP",
    condition: "在目标房指定区域弃 1 枚药水，每战一次。开局可将补给转为药水。",
  },
  "quest:cove:p014": {
    goal: "在沉船搜寻神像",
    xp: "每找到 1 个神像得 1 XP",
    condition: "7 号目标房的绿星区掷出 4–8 可找到神像，每艘限 1 个。",
  },
  "quest:cove:p015": {
    goal: "净化污染饰品",
    xp: "每净化 1 件饰品得 1 XP",
    condition: "1、5 或 9 号目标房的红星区花 1 行动净化，每间限 1 件。",
  },
  "quest:warrens:p008": {
    goal: "诱敌并击杀 Swine Skiver",
    xp: "每击杀 1 只得 1 XP",
    condition: "开局额外获得 3 份食物。可在已清理的空房花 1 份食物诱敌。",
  },
  "quest:warrens:p005": {
    goal: "清理目标房",
    xp: "每清理 1 间得 1 XP",
    condition: "目标房为 6 号房，只部署怪物。",
  },
};

function questGoal(quest: QuestCardOption): Goal {
  const special = questGoals[quest.id];
  if (special) return special;
  switch (quest.xpKind) {
    case "flat":
      return { goal: "击败首领并回村", xp: "每名英雄与驿站各得 " + (quest.flatXp ?? 3) + " XP" };
    case "broughtBack":
      return {
        goal: "带回坏死真菌",
        xp: "每带回 1 个得 1 XP",
        condition: "任务目标与带回数量分别结算。",
      };
    case "returnedTrinkets":
      return {
        goal: "交还本次取得的 II 级饰品",
        xp: "每交还 1 件得 1 XP",
        condition: "每个巢穴的首个宝箱含一件 II 级饰品。",
      };
    case "gold":
      return {
        goal: "清理巢穴并捐款",
        xp: "每捐 20 金得 1 XP",
        condition: "每清理 1 间巢穴奖励 10 金。至少清理 1 间后才能捐款。",
      };
    case "camp":
      return {
        goal: "在已清理的空房设营",
        xp: "每次设营得 1 XP",
        condition: "每次消耗 1 份火把或工具。",
      };
  }
  const units = {
    all: "房间",
    treasure: "宝藏房",
    lair: "巢穴",
    curio: "奇物房",
    dark: "已点亮的暗房",
    objective: "目标",
  };
  return {
    goal: "清理" + units[quest.xpKind],
    xp:
      "每清理 " +
      (quest.roomsPerXp ?? 1) +
      " " +
      (quest.xpKind === "objective" ? "个" : "间") +
      "得 1 XP",
  };
}

function xpCap(quest: QuestCardOption) {
  const printed = basicQuests.find((q) => q.id === quest.id);
  if (!printed || printed.xpKind === "flat") return "";
  // 此处展示卡面的经验上限，不用尚未产生的带回数量推测本次奖励。
  const cap = printed.xpKind === "broughtBack" ? 3 : questPrintedXpCap(printed);
  return "上限 " + cap + " XP";
}

export function questReward(quest: QuestCardOption): string {
  const info = questGoal(quest);
  return (
    [info.goal, info.xp, xpCap(quest)].filter(Boolean).join(" · ") + "。" + (info.condition ?? "")
  );
}

export function QuestComparison({ quest }: { quest: QuestCardOption }) {
  const info = questGoal(quest);
  return (
    <div className="quest-brief" id={"brief-" + quest.id}>
      <div>
        <span>
          <CampaignIcon name="map" />
          {questLocation(quest)}
        </span>
        {quest.restPoints !== null && <span>休息 {quest.restPoints} 点</span>}
        <span>{xpCap(quest)}</span>
      </div>
      <dl>
        <dt>目标</dt>
        <dd>{info.goal}</dd>
        <dt>奖励</dt>
        <dd>{info.xp}</dd>
        {info.condition && (
          <>
            <dt>条件</dt>
            <dd>{info.condition}</dd>
          </>
        )}
      </dl>
      <small className="quest-mix">{roomMix(quest.id).replaceAll(" ×", "\u00a0×")}</small>
    </div>
  );
}

export function QuestGoalNotes({ quest }: { readonly quest: QuestCardOption }) {
  return (
    <>
      <p>{questReward(quest)}</p>
      <p>
        {quest.restPoints !== null ? "柴火休息 " + quest.restPoints + " 点" : "卡面未标注休息点数"}{" "}
        · 回村发放经验
      </p>
      {!questGoals[quest.id] && (
        <p>从起点 S 出发。先领取开局补给。本趟探索{questLocation(quest)}。</p>
      )}
    </>
  );
}

function questLocation(quest: QuestCardOption) {
  if (quest.expeditionRegion === "weald") return "荒野";
  if (quest.expeditionRegion === "cove") return "海湾";
  if (quest.expeditionRegion === "warrens") return "兽窟";
  if (quest.expeditionRegion === "darkestDungeon") return "最暗地牢";
  return "遗迹";
}

function inspectQuest(quest: QuestCardOption): CardInspectPayload {
  const art = lookupPrintQuestFace(quest.id);
  return {
    title: quest.name,
    subtitle: [
      questLocation(quest),
      quest.restPoints != null ? "柴火休息 " + quest.restPoints + " 点" : "",
      "回村发放经验",
    ]
      .filter(Boolean)
      .join(" · "),
    imageUrl: art && cachedPrintQuestUrl(art.faceEntry),
    summaryZh: questReward(quest),
  };
}

export function QuestPair({
  quests,
  selected,
  choose,
}: {
  quests: readonly QuestCardOption[];
  selected: BasicQuestId | null;
  choose: (id: BasicQuestId) => void;
}) {
  const [inspect, setInspect] = useState<CardInspectPayload | null>(null);
  const deal = !useTabletopFormalUi()?.motionOff;
  return (
    <div
      className="quest-pair"
      data-deal={deal}
      tabIndex={-1}
      role="group"
      aria-label={quests.length === 1 ? "本次任务" : "比较任务"}
      data-testid="quest-pair"
    >
      {quests.map((quest) => (
        <article
          key={quest.id}
          data-kept={selected === quest.id}
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("button")) choose(quest.id);
          }}
        >
          <button
            type="button"
            data-quest={quest.id}
            aria-pressed={selected === quest.id}
            aria-label={quest.name}
            aria-describedby={"brief-" + quest.id}
            onClick={() => choose(quest.id)}
          >
            {quest.name}
          </button>
          <strong>
            {!selected ? "点卡选择" : selected === quest.id ? "已选 · 保留" : "出征时永久弃置"}
          </strong>
          <div className="quest-start-card">
            <CoreboxPrintCardFace
              deck="quest"
              cardId={quest.id}
              label={quest.name}
              testId={"quest-card-face-" + quest.id}
            />
            <button
              type="button"
              className="quest-art-inspect"
              aria-label={"放大查看任务卡 " + quest.name}
              onClick={() => setInspect(inspectQuest(quest))}
            >
              查看原卡
            </button>
          </div>
          <QuestComparison quest={quest} />
        </article>
      ))}
      <CardInspectModal payload={inspect} onClose={() => setInspect(null)} />
    </div>
  );
}

export function QuestSelectionSummary({
  quests,
  selected,
}: {
  quests: readonly QuestCardOption[];
  selected: BasicQuestId | null;
}) {
  const kept = quests.find((q) => q.id === selected);
  const discarded = quests.find((q) => q.id !== selected);
  if (!kept) return null;
  return (
    <span className="quest-kept" aria-live="polite" aria-atomic="true">
      <strong>保留 {kept.name}</strong>
      {discarded && <>永久弃置 {discarded.name}</>}
    </span>
  );
}

/** 待选期间只改变局部选择。确认前不消耗待选决定，也不再抽牌。 */
export function NextQuestChoice({
  quests,
  confirm,
}: {
  quests: readonly QuestCardOption[];
  confirm: (id: BasicQuestId) => void;
}) {
  const [selected, select] = useState<BasicQuestId | null>(
    quests.length === 1 ? quests[0]!.id : null,
  );
  return (
    <div className="next-quest">
      <QuestPair quests={quests} selected={selected} choose={select} />
      <div className="expedition-prep-actions">
        {selected ? (
          <QuestSelectionSummary quests={quests} selected={selected} />
        ) : (
          <span className="expedition-hint">请先选择要保留的任务</span>
        )}
        <button
          className="campaign-primary"
          type="button"
          disabled={!selected}
          onClick={() => selected && confirm(selected)}
        >
          确认出征
        </button>
      </div>
    </div>
  );
}

export function QuestCardField({
  quests,
  questId,
  onQuestIdChange,
  readOnly = false,
}: {
  readonly quests: readonly QuestCardOption[];
  readonly questId: BasicQuestId | null;
  readonly onQuestIdChange?: (id: BasicQuestId) => void;
  readonly readOnly?: boolean;
}) {
  const selected = quests.find((q) => q.id === questId) ?? quests[0]!;
  if (!readOnly && quests.length === 2 && onQuestIdChange)
    return <QuestPair quests={quests} selected={questId} choose={onQuestIdChange} />;
  return (
    <div className="quest-card-field" data-testid="quest-card-field">
      <label>
        任务卡
        {readOnly ? (
          <p className="quest-card-field__readonly-name" data-testid="quest-card-readonly-name">
            {selected.name}
          </p>
        ) : (
          <select
            aria-label="任务卡"
            value={selected.id}
            onChange={(e) => onQuestIdChange?.(e.target.value as BasicQuestId)}
          >
            {quests.map((q) => (
              <option key={q.id} value={q.id}>
                {q.name}
              </option>
            ))}
          </select>
        )}
      </label>
      <div className="quest-start-card">
        <CoreboxPrintCardFace
          deck="quest"
          cardId={selected.id}
          label={selected.name}
          testId={`quest-card-face-${selected.id}`}
        />
      </div>
      {!readOnly && <QuestGoalNotes quest={selected} />}
    </div>
  );
}
