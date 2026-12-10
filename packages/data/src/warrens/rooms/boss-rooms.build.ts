import type { RawFile } from "../../shared/extract/raw";
import { WARRENS_ROOM_BACK, WARRENS_ROOM_FRONT } from "../bosses/print";
import { warrensBossRoomFileSchema, type WarrensBossRoomCard } from "./room";
import { POISONOUS_WATERS } from "./swine-prince-room";
import { BARRICADES } from "./brigand-vvulf-room";

const BOSS_PENDING = "Warrens Boss 房留待专属 Boss 刀核准；不得进入普通房间牌堆";
const FLESH_DEPLOY_PENDING = "Flesh Boss 房部署与战斗接入待核准";

function stripIcons(line: string) {
  return line.replace(/\{icon:[^}]+\}/g, "").trim();
}

const EFFECTS: Record<number, { summary: string; pendingReview: readonly string[] }> = {
  10: {
    summary: `Poisonous Waters：英雄进入橙星区域 → ${POISONOUS_WATERS.blightStacks}×［腐蚀］${POISONOUS_WATERS.blightDuration}t。`,
    pendingReview: [],
  },
  11: {
    summary: "Flesh Boss 房：印刷面无额外房间效果文案（仅 BOSS 标签）。",
    pendingReview: [BOSS_PENDING, FLESH_DEPLOY_PENDING],
  },
  12: {
    summary: `Barricades：英雄进入此 Area → suffer ${BARRICADES.woundsPerDungeonLevel}×［Wound］/Dungeon Level。`,
    pendingReview: [BOSS_PENDING],
  },
};

/** 从完整 room raw（含 p1–p12）构建 Boss 房 normalized；普通房由 #838 切片另行输出。 */
export function buildWarrensBossRooms(raw: RawFile) {
  if (raw.category !== "room" || raw.cards.length < 12)
    throw new Error("需要 Warrens Room raw 含 p10–p12（十二面）");
  const cards: WarrensBossRoomCard[] = [10, 11, 12].map((page) => {
    const card = raw.cards.find((entry) => entry.faces.front.page === page);
    if (!card) throw new Error(`raw 缺少 Warrens Boss 房 p${page}`);
    const front = card.faces.front;
    const back = card.faces.back;
    if (
      front.file !== WARRENS_ROOM_FRONT ||
      back?.file !== WARRENS_ROOM_BACK ||
      back.page !== front.page ||
      card.copies !== 1 ||
      card.id !== `room:warrens:p${String(front.page).padStart(3, "0")}`
    )
      throw new Error(`Warrens Boss 房 p${page} 来源、页码或 raw ID 不一致`);
    const lines = front.lines.map((line) => line.text);
    const plain = lines.map(stripIcons).filter((line) => line.length > 0);
    if (!plain.some((line) => line === "BOSS"))
      throw new Error(`Warrens p${page} 缺少印刷 BOSS 标签`);
    const titleLine = plain.find((line) => new RegExp(`^${page}\\s*[—–-]`).test(line)) ?? plain[0]!;
    const name = titleLine
      .replace(/^\d+\s*[—–-]\s*/, "")
      .replace(/\s+Room$/, "")
      .trim();
    const meta = EFFECTS[page]!;
    const poisonousWaters = page === 10;
    if (
      poisonousWaters &&
      !plain
        .join(" ")
        .replace(/\s+/g, " ")
        .includes(
          `Poisonous Waters: Heroes entering here, suffer ${POISONOUS_WATERS.blightStacks} ${POISONOUS_WATERS.blightDuration}t.`,
        )
    )
      throw new Error("Poisonous Waters 印刷效果行与核准数值不一致");
    if (
      page === 12 &&
      !plain
        .join(" ")
        .replace(/\s+/g, " ")
        .includes(
          `Barricades: Heroes entering this Area suffer ${BARRICADES.woundsPerDungeonLevel} /Dungeon Level.`,
        )
    )
      throw new Error("Barricades 印刷效果行与核准数值不一致");
    return {
      id: `room:warrens:${String(page).padStart(2, "0")}` as WarrensBossRoomCard["id"],
      name,
      copies: 1 as const,
      location: "warrens" as const,
      number: page,
      boss: true as const,
      poolEligible: false as const,
      printedLines: [...lines],
      source: { front: WARRENS_ROOM_FRONT, back: WARRENS_ROOM_BACK, page },
      verifiedEffect:
        poisonousWaters || page === 12
          ? { summary: meta.summary, runtimeReady: true, effectAreaBinding: "confirmed" }
          : { summary: meta.summary, runtimeReady: false, effectAreaBinding: "pending" },
      classificationEvidence: [
        `印刷正文含独立一行「BOSS」（FRONT p${page}）`,
        `标题解析为「${titleLine}」`,
      ],
      pendingReview: [...meta.pendingReview],
    };
  });
  return warrensBossRoomFileSchema.parse({ schema: "ddbg-warrens-boss-room-v0", cards });
}
