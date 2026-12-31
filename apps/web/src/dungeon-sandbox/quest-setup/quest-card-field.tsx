import { roomKindLabels } from "../labels";
import { basicQuests } from "../../../../../packages/data/src/shared/quests/basic-quests";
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

const deepHorrorsGoal =
  "每击杀一只 Uca Major 得 1 XP，最多 3 XP。额外抽到的同名怪和撤退前的击杀都计入。";

// 选择任务时的中文速览。规则与发放数量仍以引擎结算为准。
const questGoals: Partial<Record<BasicQuestId, string>> = {
  "quest:weald:p006": "每击杀 1 只 Hateful Virago 得 1 XP，最多 3 XP。",
  "quest:weald:p010":
    "不掷常规开局补给骰，额外补给照常获得。每带回 2 颗得 1 XP，最多 3 XP，每颗照常换 1 金币。",
  "quest:weald:p011": "每烧毁 1 棵目标橡树得 1 XP，最多 3 XP。烧毁目标和结束战斗分别结算。",
  "quest:warrens:p004":
    "目标房先部署一只 II 级 Large Carrion Eater，再用 I 级怪物补满姿态。每击杀一只得 1 XP，最多 3 XP。",
  "quest:p004": "目标房为 7 号房。英雄在指定区域用 2 行动取回骨骸，每份 1 XP。取回后才能清理。",
  "quest:p005": "每清理一间奇物房得 1 XP。奇物房必有战斗，部署包含一只 II 级怪物。",
  "quest:p009":
    "目标房生成 1 只 III 级 Bone Bearer。若死灵法师 II 的首战威胁生效，先额外生成 Bone Captain。每清理一间目标房得 1 XP。",
  "quest:p010": "3 瓶任务药水只用于净化。守卫战获胜后花 2 行动和 1 瓶任务药水净化喷泉，每座 1 XP。",
  "quest:weald:p001": "每带回一个坏死真菌得 1 XP。目标房战斗获胜时至少保留一个未被砸碎的真菌。",
  "quest:weald:p002": "揭示目标房时使用 9 号房间卡，开战部署 II 级 Crone。每击杀一只得 1 XP。",
  "quest:weald:p003":
    "额外携带 3 枚药水。到 5 号目标房的指定区域花 1 行动和 1 枚药水消毒，每棵橡树 1 XP。",
  "quest:weald:p004": "每清理一个巢穴得 1 XP。巢穴只部署怪物。",
  "quest:weald:p005": "每清理两间房得 1 XP。开战掷 d10，超过光照时首轮怪物先攻牌全部置顶。",
  "quest:cove:p001": `在 2、5 或 8 号目标房的 A 区花 2 行动取样。每 ${testTheWatersQuest.roomsPerXp} 份水样得 1 XP，最多记录 ${testTheWatersQuest.maxSamples} 份。`,
  "quest:cove:p002": "每清理两间房得 1 XP。奇物房必有战斗。",
  "quest:cove:p003": "目标房优先部署一只 Uca Major，再从怪物牌堆补齐。" + deepHorrorsGoal,
  "quest:cove:p008":
    "目标房先部署 Uca Major 和 Squiffy Ghast，再从怪物牌堆补抽一张。" + deepHorrorsGoal,
  "quest:cove:p004": "每清理一间巢穴得 1 XP。击杀海湾怪物的英雄承受腐蚀 2，持续 3 回合。",
  "quest:cove:p005":
    "净化一个异界印记得 1 XP。在目标房指定区域弃一枚药水，每战一次。开局可将补给转为药水。",
  "quest:cove:p014":
    "在 7 号目标房的绿星区搜寻，掷出 4–8 可找到神像。每艘沉船限 1 个，每找到 1 个神像得 1 XP，最多 3 XP。",
  "quest:cove:p015":
    "在 1、5 或 9 号目标房的红星区花 1 行动净化污染饰品。每间限 1 件，每净化 1 件饰品得 1 XP，最多 3 XP。",
  "quest:warrens:p008":
    "开局额外获得 3 份食物。可在已清理的空房花费 1 份食物诱敌，每击杀一只 Swine Skiver 得 1 XP，最多 3 XP。",
  "quest:warrens:p005": "每清理一间目标房得 1 XP。目标房为 6 号房，只部署怪物。",
};

export function questReward(quest: QuestCardOption): string {
  const goal = questGoals[quest.id];
  if (goal) return goal;
  switch (quest.xpKind) {
    case "flat":
      return "击败首领并回村后，每名英雄与驿站各得 " + (quest.flatXp ?? 3) + " XP。";
    case "broughtBack":
      return "每带回 1 个坏死真菌得 1 XP，最多 3 XP。任务目标与带回数量分别结算。";
    case "returnedTrinkets":
      return "每个巢穴的首个宝箱含一件 II 级饰品。每交还一件本次地牢获得的 II 级饰品得 1 XP，最多 3 XP。";
    case "gold":
      return "每清理一间巢穴奖励 10 金币。至少清理一间后可捐款，每 20 金币得 1 XP，最多 3 XP。";
    case "camp":
      return "在已清理的空房消耗 1 份火把或工具设营，每次得 1 XP，最多 3 XP。";
  }
  const units = {
    all: "间房",
    treasure: "间宝藏房",
    lair: "间巢穴",
    curio: "间奇物房",
    dark: "间已点亮暗房",
    objective: "个目标",
  };
  const per = quest.roomsPerXp ?? 1;
  const max = quest.maxRooms ? "，最多 " + Math.floor(quest.maxRooms / per) + " XP" : "";
  return "每清理 " + per + " " + units[quest.xpKind] + "得 1 XP" + max + "。";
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
  return (
    <div
      className="quest-pair"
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
          <div className="quest-brief" id={"brief-" + quest.id}>
            <div>
              <span>
                <CampaignIcon name="map" />
                {questLocation(quest)}
              </span>
              {quest.restPoints !== null && <span>休息 {quest.restPoints} 点</span>}
            </div>
            <p>{questReward(quest)}</p>
            <small className="quest-mix">{roomMix(quest.id)}</small>
          </div>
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
        <QuestSelectionSummary quests={quests} selected={selected} />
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
