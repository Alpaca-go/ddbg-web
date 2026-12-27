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

export function QuestGoalNotes({ quest }: { readonly quest: QuestCardOption }) {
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
                  ? `击败 Boss 并回村后每名英雄与驿站各固定 ${quest.flatXp ?? 3} XP；摘要于离开地牢后生成，XP 于回村完成时发放。`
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
        任务结算仅记待发XP，回村发放。
      </p>
    </>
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
      {!readOnly && quests.length === 2 && (
        <div className="quest-pair">
          {quests.map((quest) => (
            <button
              key={quest.id}
              type="button"
              aria-pressed={quest.id === selected.id}
              onClick={() => onQuestIdChange?.(quest.id)}
            >
              {quest.name}
            </button>
          ))}
        </div>
      )}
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
