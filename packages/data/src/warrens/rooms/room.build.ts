import { warrensOrdinaryRoomEffect } from "./room-effect-catalog";
import { POISONOUS_WATERS } from "../bosses/swine-prince/swine-prince-room";
import { BARRICADES } from "../bosses/vvulf/vvulf-room";
import type { RawFile } from "../../shared/extract/raw";
import { renderSemanticLines } from "../../shared/icons";
import {
  WARRENS_ROOM_BACK,
  WARRENS_ROOM_FRONT,
  warrensRoomFileSchema,
  type WarrensBossRoomCard,
  type WarrensNormalRoomCard,
  type WarrensRoomCard,
} from "./room";
const EXPECTED_NAMES = [
  "Putrid Cellar",
  "The Sewage",
  "Infected Storage",
  "Experiment Deposit",
  "Dumped Shinies",
  "Rusted Armory",
  "Swinery",
  "The Gutter",
  "Foul Throne",
] as const;

const EFFECT_SUMMARIES = [
  {
    summary: "Infectious Mucus：英雄在此结束回合须弃 1 份补给。印刷无「and suffer +1」",
  },
  {
    summary:
      "Toxic Sewage：因怪物造成的［位移］进入此区域，或在此结束回合 → 2×［腐蚀］2t。保留 this area。",
  },
  {
    summary: "Trash Search：花费 1 行动 + suffer［疾病］；自选 6 份给养。",
  },
  {
    summary:
      "无效果名（勿补标题）：每轮第一只受伤怪物始终向此处移动；在此结束回合则完全治愈。无 gains…2t。",
  },
  {
    summary:
      "Putrid Sewerage：进入 →［伤害］3 + 1×［腐蚀］3t。Shinies：无怪时花 1 行动弃 2 给养 → 2×［腐蚀］2t + 抽更高等级饰品（或同级+20［金币］）。",
  },
  {
    summary: "Infected Weaponry：怪物从 these Areas 攻击 →［伤害］+3 + 2×［流血］2t。",
  },
  {
    summary: "Rotten Food Store：怪物在此开始回合 →［增益］2t。",
  },
  {
    summary:
      "Blighted Water：Characters entering this area following an ［位移］ caused by a enemy or ending their turn here, suffer 4×［腐蚀］1t。",
  },
  {
    summary:
      "Sneak Attack!：首张先攻为英雄则英雄［增益］3t，为怪物则怪物［减益］2t。Corrupting Aura：英雄回合结束无负面怪癖则获 Negative Quirk；怪物回合结束则其余怪物［增益］2t。",
  },
];

function stripIcons(line: string) {
  return line.replace(/\{icon:[^}]+\}/g, "").trim();
}

function parsePrintedName(lines: readonly string[], page: number): string {
  const cleaned = lines.map(stripIcons).filter((line) => line.length > 0);
  const titleLine =
    cleaned.find((line) => new RegExp(`^${page}\\s*[—–-]`).test(line)) ??
    cleaned.find((line) => /[—–-]/.test(line)) ??
    cleaned[0];
  if (!titleLine) throw new Error(`Warrens 房间 p${page} 无法从印刷行解析名称`);
  const name = titleLine.replace(/^\d+\s*[—–-]\s*/, "").trim();
  if (!name) throw new Error(`Warrens 房间 p${page} 名称片段为空`);
  return name;
}

function assertRoomFace(
  raw: RawFile,
  page: number,
): { readonly lines: readonly string[]; readonly page: number } {
  const card = raw.cards.find((entry) => entry.faces.front.page === page);
  if (!card) throw new Error(`raw 缺少 Warrens 房间 p${page}`);
  const front = card.faces.front;
  const back = card.faces.back;
  if (
    front.file !== WARRENS_ROOM_FRONT ||
    back?.file !== WARRENS_ROOM_BACK ||
    back.page !== front.page ||
    card.copies !== 1 ||
    card.id !== `room:warrens:p${String(front.page).padStart(3, "0")}`
  )
    throw new Error(`Warrens 房间 p${page} 来源、页码或 ID 不一致`);
  const lines = front.lines.map((line) => line.text);
  const plain = lines.map(stripIcons).filter((line) => line.length > 0);
  if (plain.some((line) => line === "BOSS"))
    throw new Error(`Warrens p${page} 为 Boss 房，本刀不接入`);
  return {
    lines,
    page: front.page,
  };
}

function assertInteractiveRoomPrint(page: number, lines: readonly string[]) {
  const effect = warrensOrdinaryRoomEffect(page);
  const text = lines
    .join(" ")
    .replace(/\{icon:[^}]+\}/g, "@")
    .replace(/\s+/g, " ");
  const expected: string[] = [];
  switch (effect?.kind) {
    case "trashSearch":
      expected.push(
        `Trash Search: Spend ${effect.actions} action and suffer @ ; gain ${effect.provisions} Provisions of your choice.`,
      );
      break;
    case "experimentDeposit":
      expected.push(
        "@ : First wounded Monster each round will always move towards here and will fully heal if it ends its turn here.",
      );
      break;
    case "putridSewerage":
      expected.push(
        `Putrid Sewerage: Heroes entering here suffer @ ${effect.enterDamage} and ${effect.enterBlightStacks} @ ${effect.enterBlightDuration}t.`,
        `Shinies: When no Monsters are here, spend ${effect.actions === 1 ? "an action" : effect.actions + " actions"} and discard ${effect.provisionCost} Provisions to suffer ${effect.rewardBlightStacks} @ ${effect.rewardBlightDuration}t and draw a Trinket of higher level (or of equal level +${effect.fallbackGold} @ ).`,
      );
      break;
    case "infectedWeaponry":
      expected.push(
        `Infected Weaponry: Monsters attacking from these Areas deal @ +${effect.bonusDamage} and ${effect.bleedStacks} @ ${effect.bleedDuration}t.`,
      );
      break;
  }
  if (expected.some((line) => !text.includes(line)))
    throw new Error(`Warrens 普通房 p${page} 的印刷效果与结算参数不符`);
}

const BOSS_EFFECTS: Partial<Record<number, string>> = {
  10: `Poisonous Waters：英雄进入橙星区域 → ${POISONOUS_WATERS.blightStacks}×［腐蚀］${POISONOUS_WATERS.blightDuration}t。`,
  12: `Barricades：英雄进入此 Area → suffer ${BARRICADES.woundsPerDungeonLevel}×［Wound］/Dungeon Level。`,
};

function buildWarrensBossRoomCards(raw: RawFile): WarrensBossRoomCard[] {
  return [10, 11, 12].map((page) => {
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
    const summary = BOSS_EFFECTS[page];
    if (page === 11 && plain.some((line) => ![titleLine, String(page), "BOSS"].includes(line)))
      throw new Error("Flesh Room 出现尚未接入的印刷效果行");
    if (
      page === 10 &&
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
      printedLines: renderSemanticLines(lines),
      source: { front: WARRENS_ROOM_FRONT, back: WARRENS_ROOM_BACK, page },
      reviewedEffect: summary
        ? { summary, runtimeReady: true, effectAreaBinding: "confirmed" }
        : null,
      classificationEvidence: [
        `印刷正文含独立一行「BOSS」（FRONT p${page}）`,
        `标题解析为「${titleLine}」`,
      ],
      pendingReview: [],
    };
  });
}

/** 十二张 Warrens 房间：普通房 p1–p9 + Boss 房 p10–p12。 */
export function buildWarrensRooms(raw: RawFile) {
  if (raw.category !== "room" || raw.cards.length < 12)
    throw new Error("需要完整 Warrens Room raw（含普通房 p1–p9 与 Boss 房 p10–p12）");
  const normalCards: WarrensNormalRoomCard[] = Array.from({ length: 9 }, (_, index) => {
    const page = index + 1;
    const { lines } = assertRoomFace(raw, page);
    const name = parsePrintedName(lines, page);
    if (name !== EXPECTED_NAMES[index])
      throw new Error(
        `Warrens 房间 p${page} 名称「${name}」与核准表「${EXPECTED_NAMES[index]}」不一致`,
      );
    assertInteractiveRoomPrint(page, lines);
    const effect = warrensOrdinaryRoomEffect(page);
    if (!effect) throw new Error(`Warrens 普通房 p${page} 缺少已发布规则`);
    return {
      id: `room:warrens:${String(page).padStart(2, "0")}`,
      name,
      copies: 1 as const,
      location: "warrens" as const,
      number: page,
      boss: false as const,
      printedLines: renderSemanticLines(lines),
      source: {
        front: WARRENS_ROOM_FRONT,
        back: WARRENS_ROOM_BACK,
        page,
      },
      reviewedEffect: {
        summary: EFFECT_SUMMARIES[index]!.summary,
        runtimeReady: effect.runtimeReady,
        effectAreaBinding: "confirmed",
      },
      pendingReview: [],
    };
  });
  const cards: WarrensRoomCard[] = [...normalCards, ...buildWarrensBossRoomCards(raw)];
  return warrensRoomFileSchema.parse({ schema: "ddbg-warrens-room-v1", cards });
}
