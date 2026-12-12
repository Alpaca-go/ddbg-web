import type { RawFile } from "../../shared/extract/raw";
import {
  WARRENS_STYGIAN_ROOM_BACK,
  WARRENS_STYGIAN_ROOM_FRONT,
  validateWarrensStygianRoomNames,
  warrensStygianRoomIdentity,
  putridCellarStygianRuleSchema,
  warrensStygianRoomsSchema,
} from "./stygian-rooms";

const putridCellarRule = putridCellarStygianRuleSchema.parse({
  kind: "infectiousMucus",
  stressOnHeroTurnEnd: 1,
});

const VERIFIED_EFFECTS: readonly {
  readonly summary: string;
  readonly effectAreaBinding: "partial" | "confirmed";
}[] = [
  {
    summary:
      "Infectious Mucus：英雄在此结束回合须弃 1 份补给并 suffer［压力］+1。（Stygian 有别于普通房无 +1）",
    effectAreaBinding: "confirmed",
  },
  {
    summary:
      "Toxic Sewage：因怪物造成的［位移］进入此区域，或在此结束回合 → 2×［腐蚀］3t。保留 this area。",
    effectAreaBinding: "partial",
  },
  {
    summary: "Trash Search：花费 1 行动并 suffer［疾病］；自选 4 份给养。",
    effectAreaBinding: "partial",
  },
  {
    summary:
      "无效果名（勿补标题）：每轮第一只受伤怪物始终向此处移动；在此结束回合则完全治愈并 gains［增益］2t。",
    effectAreaBinding: "partial",
  },
  {
    summary:
      "Putrid Sewerage：进入 →［伤害］3/Dungeon Level + 2×［腐蚀］3t。Shinies：无怪时花 1 行动弃 2 给养 → 2×［腐蚀］2t + 抽更高等级饰品（或同级+20［金币］）。",
    effectAreaBinding: "partial",
  },
  {
    summary:
      "Infected Weaponry：怪物从 these Areas 攻击 →［伤害］+3/Dungeon Level + 2×［流血］3t。",
    effectAreaBinding: "partial",
  },
  {
    summary: "Rotten Food Store：怪物在此开始回合 →［增益］3t、［增益］2t。",
    effectAreaBinding: "partial",
  },
  {
    summary:
      "Blighted Water：Charactersentering this area following an ［位移］ caused by a enemy or ending their turn here, suffer 4×［腐蚀］2t。",
    effectAreaBinding: "partial",
  },
  {
    summary:
      "Sneak Attack!：首张先攻为英雄则英雄［增益］2t，为怪物则怪物［减益］1t。Corrupting Aura：英雄回合结束获 Negative Quirk（勿补「若无怪癖」）；怪物回合结束则其余怪物［增益］2t。",
    effectAreaBinding: "partial",
  },
];

function assertPrintedDrift(page: number, printed: string, cardId: string) {
  const checks: Partial<Record<number, () => boolean>> = {
    1: () =>
      printed.includes("Infectious Mucus") &&
      printed.includes("discard a Provision") &&
      printed.includes(`+${putridCellarRule.stressOnHeroTurnEnd}.`),
    2: () =>
      printed.includes("Toxic Sewage") && printed.includes("suffer 2") && printed.includes("3t."),
    3: () =>
      printed.includes("Trash Search") &&
      printed.includes("Spend 1 action") &&
      printed.includes("4 Provisions"),
    4: () =>
      printed.includes("First wounded Monster") &&
      printed.includes("fully heal") &&
      printed.includes("2t") &&
      !printed.match(/[A-Za-z]+:\s*First wounded/),
    5: () =>
      printed.includes("Putrid Sewerage") &&
      printed.includes("Shinies") &&
      printed.includes("draw a Trinket"),
    6: () =>
      printed.includes("Infected Weaponry") && printed.includes("+3") && printed.includes("3t."),
    7: () =>
      printed.includes("Rotten Food Store") && printed.includes("3t") && printed.includes("2t."),
    8: () =>
      printed.includes("Blighted Water") && printed.includes("suffer 4") && printed.includes("2t."),
    9: () =>
      printed.includes("Sneak Attack") &&
      printed.includes("Corrupting Aura") &&
      printed.includes("Negative Quirk"),
  };
  const check = checks[page];
  if (check && !check()) throw new Error(`Warrens Stygian 房间核准效果的来源文字漂移：${cardId}`);
}

/** 保留印刷转录；续审稿效果以 verifiedEffect 摘要登记，运行时未接通。 */
export function buildWarrensStygianRooms(raw: RawFile) {
  if (raw.category !== "stygian_room" || raw.cards.length !== 9)
    throw new Error("需要完整 9 张 Warrens Stygian 房间 raw");
  const file = warrensStygianRoomsSchema.parse({
    schema: "ddbg-warrens-stygian-rooms-v1",
    cards: [...raw.cards]
      .sort((a, b) => a.faces.front.page - b.faces.front.page)
      .map((card) => {
        const front = card.faces.front;
        const back = card.faces.back;
        const identity = warrensStygianRoomIdentity(front.page);
        if (
          card.source_set !== "extension" ||
          card.copies !== 1 ||
          front.file !== WARRENS_STYGIAN_ROOM_FRONT ||
          !back ||
          back.file !== WARRENS_STYGIAN_ROOM_BACK ||
          back.page !== front.page ||
          card.id !== `stygian_room:warrens:p${String(front.page).padStart(3, "0")}`
        )
          throw new Error("Warrens Stygian 房间来源/份数/双面页码或 ID 不一致");
        const lines = front.lines.map((l) => l.text);
        const titleLine =
          lines.find((line) =>
            new RegExp(`^\\s*(?:\\{icon:[^}]+\\}\\s*)*${front.page}[—–-]`).test(line),
          ) ?? lines.find((line) => /^\d+[—–-]/.test(line.replace(/\{icon:[^}]+\}/g, "").trim()));
        if (!titleLine) throw new Error(`Warrens Stygian 房间 p${front.page} 无法解析标题`);
        const title = titleLine.replace(/\{icon:[^}]+\}/g, "").trim();
        const name = title.replace(/^\d+\s*[—–-]\s*/, "").trim();
        if (!name) throw new Error(`Warrens Stygian 房间 p${front.page} 无法解析名称`);
        const printed = lines.join(" ");
        assertPrintedDrift(front.page, printed, card.id);
        const verified = VERIFIED_EFFECTS[front.page - 1]!;
        return {
          id: `stygian_room:warrens:${String(front.page).padStart(2, "0")}`,
          name,
          copies: 1 as const,
          ...identity,
          printedLines: lines,
          verifiedEffect: {
            summary: verified.summary,
            runtimeReady: false as const,
            effectAreaBinding: verified.effectAreaBinding,
          },
          ...(front.page === 1 ? { rule: putridCellarRule } : {}),
          pendingReview: [],
          source: {
            front: WARRENS_STYGIAN_ROOM_FRONT,
            back: WARRENS_STYGIAN_ROOM_BACK,
            page: front.page,
          },
        };
      }),
  });
  validateWarrensStygianRoomNames(file);
  return file;
}
