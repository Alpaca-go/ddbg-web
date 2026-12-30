import { CoreboxPrintCardFace } from "../../card-art/corebox-print-card-face";
import type { BasicQuestId } from "../../../../../packages/data/src/shared/quests/basic-quests";

export type QuestCardOption = {
  readonly id: BasicQuestId;
  readonly name: string;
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
  "quest:p004": "目标房为 7 号房。英雄在指定区域用 2 行动取回骨骸，每份 1 XP。取回后才能清理。",
  "quest:p005": "每清理一间奇物房得 1 XP。奇物房必有战斗，部署包含一只 II 级怪物。",
  "quest:p009":
    "目标房生成 1 只 III 级 Bone Bearer。若死灵法师 II 的首战威胁生效，先额外生成 Bone Captain。每清理一间目标房得 1 XP。",
  "quest:p010": "3 瓶任务药水只用于净化。守卫战获胜后花 2 行动和 1 瓶任务药水净化喷泉，每座 1 XP。",
  "quest:weald:p001": "每带回一个坏死真菌得 1 XP。目标房战斗获胜时至少保留一个未被砸碎的真菌。",
  "quest:weald:p002": "目标房固定为 9 号房，开战部署 II 级 Crone。每击杀一只得 1 XP。",
  "quest:weald:p003":
    "额外携带 3 枚药水。到 5 号目标房的指定区域花 1 行动和 1 枚药水消毒，每棵橡树 1 XP。",
  "quest:weald:p004": "每清理一个巢穴得 1 XP。巢穴只部署怪物。",
  "quest:weald:p005": "每清理两间房得 1 XP。开战掷 d10，超过光照时首轮怪物先攻牌全部置顶。",
  "quest:cove:p001": "在 2、5 或 8 号目标房的 A 区花 2 行动取样。每两份水样得 1 XP，最多记录六份。",
  "quest:cove:p002": "每清理两间房得 1 XP。奇物房必有战斗。",
  "quest:cove:p003": "目标房优先部署一只 Uca Major，再从怪物牌堆补齐。" + deepHorrorsGoal,
  "quest:cove:p008":
    "目标房先部署 Uca Major 和 Squiffy Ghast，再从怪物牌堆补抽一张。" + deepHorrorsGoal,
  "quest:cove:p004": "每清理一间巢穴得 1 XP。击杀海湾怪物的英雄承受腐蚀 2，持续 3 回合。",
  "quest:cove:p005":
    "净化一个异界印记得 1 XP。在目标房指定区域弃一枚药水，每战一次。开局可将补给转为药水。",
  "quest:warrens:p008":
    "开局额外获得 3 份食物。可在已清理的空房花费 1 份食物诱敌，每击杀一只 Swine Skiver 得 1 XP，最多 3 XP。",
  "quest:warrens:p005": "每清理一间目标房得 1 XP。目标房为 6 号房，只部署怪物。",
};

export function QuestGoalNotes({ quest }: { readonly quest: QuestCardOption }) {
  const goal = questGoals[quest.id];
  if (goal)
    return (
      <>
        <p>{goal}</p>
        <p>{quest.restPoints !== null ? "休息 " + quest.restPoints + " 点 · " : ""}回村发放经验</p>
      </>
    );
  return (
    <>
      <p>
        从起点 S 开始，房间代币按任务随机分布。
        {quest.id === "quest:weald:p010"
          ? "Lost Supplies 不掷常规开局补给骰；技能等额外补给照常。"
          : "先领取八颗开局补给。"}
        {quest.id.startsWith("quest:weald:")
          ? "本趟使用 Weald 房间、板块和地点牌堆。"
          : quest.id.startsWith("quest:cove:")
            ? "本趟使用 Cove 房间、奇物与地点牌堆。"
            : quest.id.startsWith("quest:warrens:")
              ? "本趟使用 Warrens 房间、板块和奇物牌堆。"
              : "本趟探索遗迹。"}
      </p>
      <p>
        {quest.restPoints !== null ? (
          <>柴火休息 {quest.restPoints} 点。</>
        ) : (
          <>卡面无印刷休息点数。</>
        )}
        {quest.id === "quest:weald:p006"
          ? "每击杀1只 Hateful Virago 获得1XP，最多3XP。"
          : quest.id === "quest:weald:p010"
            ? "每带回2颗补给获得1XP，最多3XP；每颗补给照常返还1金币。"
            : quest.id === "quest:weald:p011"
              ? "每烧毁1棵目标橡树获得1XP，最多3XP；目标烧毁与战斗结束分别交接。"
              : quest.id === "quest:warrens:p004"
                ? "目标房先部署一只 II 级 Large Carrion Eater，再用 I 级怪物补满姿态。每击杀一只获得 1 XP，最多 3 XP。"
                : quest.xpKind === "flat"
                  ? `击败 Boss 并回村后每名英雄与驿站各固定 ${quest.flatXp ?? 3} XP；回村完成时发放。`
                  : quest.xpKind === "broughtBack"
                    ? "每带回 1 个坏死真菌获得 1 XP，最多 3 XP。任务目标与带回数量分别结算。"
                    : quest.xpKind === "returnedTrinkets"
                      ? "每个巢穴的首个宝箱含一件 II 级饰品。每交还一件本次地牢获得的 II 级饰品得 1 XP，最多 3 XP。"
                      : quest.xpKind === "gold"
                        ? "清理巢穴奖励10金币。至少清理一间后可捐献任意不超过余额的金币，每20金币获得1XP，最多3XP。"
                        : quest.xpKind === "camp"
                          ? "在已清理 Empty 房每次消耗 1 Torch 或 1 Shovel 设营获得 1XP，最多 3XP。"
                          : `每清理${quest.roomsPerXp ?? 1}${
                              quest.xpKind === "treasure"
                                ? "间宝藏房"
                                : quest.xpKind === "lair"
                                  ? "间巢穴"
                                  : quest.xpKind === "curio"
                                    ? "间 Curio 房"
                                    : quest.xpKind === "dark"
                                      ? "间已点亮暗房"
                                      : quest.xpKind === "objective"
                                        ? "个目标"
                                        : "个房间"
                            }获得1XP，最多${(quest.maxRooms ?? 0) / (quest.roomsPerXp ?? 1)}XP。`}
        回村发放经验。
      </p>
    </>
  );
}

export function QuestPair({
  quests,
  selected,
  choose,
}: {
  quests: readonly QuestCardOption[];
  selected?: string;
  choose: (id: BasicQuestId) => void;
}) {
  return (
    <div className="quest-pair" aria-label="比较任务" data-testid="quest-pair">
      {quests.map((quest) => (
        <article key={quest.id} data-kept={selected === quest.id}>
          <button
            type="button"
            data-quest={quest.id}
            aria-pressed={selected === quest.id}
            onClick={() => choose(quest.id)}
          >
            {quest.name}
          </button>
          {selected && <strong>{selected === quest.id ? "保留" : "出征时永久弃置"}</strong>}
          <div className="quest-start-card">
            <CoreboxPrintCardFace
              deck="quest"
              cardId={quest.id}
              label={quest.name}
              testId={"quest-card-face-" + quest.id}
            />
          </div>
          <QuestGoalNotes quest={quest} />
        </article>
      ))}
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
  readonly questId: BasicQuestId;
  readonly onQuestIdChange?: (id: BasicQuestId) => void;
  readonly readOnly?: boolean;
}) {
  const selected = quests.find((q) => q.id === questId) ?? quests[0]!;
  if (!readOnly && quests.length === 2 && onQuestIdChange)
    return <QuestPair quests={quests} selected={selected.id} choose={onQuestIdChange} />;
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
