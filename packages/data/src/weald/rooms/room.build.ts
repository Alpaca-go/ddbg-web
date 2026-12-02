import type { RawFile } from "../../shared/extract/raw";
import { WEALD_ROOM_FRONT, WEALD_ROOM_BACK, wealdRoomFileSchema } from "./room";

const BOSS_PENDING = "Weald Boss 房留待专属 Boss 刀核准；不得进入普通房间牌堆";

export function buildWealdRooms(raw: RawFile) {
  if (raw.category !== "room" || raw.cards.length !== 12)
    throw new Error("需要完整 Weald Room raw（12 面）");
  const cards = raw.cards
    .map((card) => {
      const front = card.faces.front;
      if (
        front.file !== WEALD_ROOM_FRONT ||
        card.faces.back?.file !== WEALD_ROOM_BACK ||
        card.faces.back.page !== front.page ||
        card.copies !== 1 ||
        card.id !== `room:weald:p${String(front.page).padStart(3, "0")}`
      )
        throw new Error("Weald 房间来源、页码或 ID 不一致");
      const lines = front.lines.map((line) => line.text);
      const titleLine =
        lines.find((line) =>
          new RegExp(`^\\s*(?:\\{icon:[^}]+\\}\\s*)*${front.page}[—–-]`).test(line),
        ) ?? lines[0]!;
      const title = titleLine.replace(/\s*\{icon:[^}]+\}/g, "").trim();
      const name = title.replace(/^\d+\s*[—–-]\s*/, "").trim();
      if (!name) throw new Error(`Weald 房间 p${front.page} 无法从印刷行解析名称`);
      const base = {
        id: `room:weald:${String(front.page).padStart(2, "0")}`,
        name,
        copies: card.copies as 1,
        location: "weald" as const,
        number: front.page,
        printedLines: lines,
        source: { front: WEALD_ROOM_FRONT, back: WEALD_ROOM_BACK, page: front.page },
      };
      if (front.page <= 9)
        return {
          ...base,
          boss: false as const,
        };
      const plain = lines.map((line) => line.replace(/\{icon:[^}]+\}/g, "").trim());
      if (!plain.some((line) => line === "BOSS"))
        throw new Error(`Weald p${front.page} 缺少印刷 BOSS 标签，不能归类为 Boss 房`);
      return {
        ...base,
        boss: true as const,
        poolEligible: false as const,
        classificationEvidence: [
          `印刷正文含独立一行「BOSS」（FRONT p${front.page}）`,
          `标题解析为「${name}」（p${front.page} 破折号标题行）`,
        ],
        pendingReview: [BOSS_PENDING],
        verifiedEffect: null,
      };
    })
    .sort((a, b) => a.number - b.number);
  return wealdRoomFileSchema.parse({ schema: "ddbg-weald-room-v1", cards });
}
