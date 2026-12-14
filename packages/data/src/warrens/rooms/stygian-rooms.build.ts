import type { RawFile } from "../../shared/extract/raw";
import { renderSemanticLines } from "../../shared/icons";
import {
  WARRENS_STYGIAN_ROOM_BACK,
  WARRENS_STYGIAN_ROOM_FRONT,
  validateWarrensStygianRoomNames,
  warrensStygianRoomIdentity,
  type WarrensStygianRule,
  warrensStygianRoomsSchema,
} from "./stygian-rooms";

const rules: Readonly<Record<number, WarrensStygianRule>> = {
  1: { kind: "infectiousMucus", stressOnHeroTurnEnd: 1 },
  2: { kind: "toxicSewage", blightStacks: 2, blightDuration: 3 },
  3: { kind: "trashSearch", actions: 1, provisions: 4 },
  4: { kind: "experimentDeposit", areaId: "G", buffDuration: 2 },
  5: {
    kind: "putridSewerage",
    enterDamagePerLevel: 3,
    enterBlightStacks: 2,
    enterBlightDuration: 3,
    actions: 1,
    provisionCost: 2,
    rewardBlightStacks: 2,
    rewardBlightDuration: 2,
    fallbackGold: 20,
  },
  6: { kind: "infectedWeaponry", bonusDamagePerLevel: 3, bleedStacks: 2, bleedDuration: 3 },
  7: { kind: "rottenFoodStore", extraBuffDuration: 3, buffDuration: 2, areaIds: ["C", "D", "I"] },
  8: { kind: "blightedWater", blightStacks: 4, blightDuration: 2 },
  9: {
    kind: "foulThrone",
    heroBuffDuration: 2,
    monsterDebuffDuration: 1,
    monsterAuraBuffDuration: 2,
  },
};

function checkPrint(rule: WarrensStygianRule, printed: string, cardId: string) {
  const text = printed.replace(/\{icon:[^}]+\}/g, "@").replace(/\s+/g, " ");
  let lines: string[];
  let summary: string;
  switch (rule.kind) {
    case "infectiousMucus":
      lines = [
        `Infectious Mucus: Heroes ending their turn here must discard a Provision and suffer @ +${rule.stressOnHeroTurnEnd}.`,
      ];
      summary = `Infectious Mucus：英雄在此结束回合弃 1 份补给并承受［压力］+${rule.stressOnHeroTurnEnd}。`;
      break;
    case "toxicSewage":
      lines = [
        `Toxic Sewage: Heroes entering this area following an @ caused by a monster or ending their turn here, suffer ${rule.blightStacks} @ ${rule.blightDuration}t.`,
      ];
      summary = `Toxic Sewage：英雄被怪物位移至星区或在此结束回合，承受 ${rule.blightStacks} 堆腐蚀 ${rule.blightDuration}t。`;
      break;
    case "trashSearch":
      lines = [
        `Trash Search: Spend ${rule.actions} action and suffer @ ; gain ${rule.provisions} Provisions of your choice.`,
      ];
      summary = `Trash Search：花 ${rule.actions} 行动并承受疾病，自选 ${rule.provisions} 份补给。`;
      break;
    case "experimentDeposit":
      lines = [
        `@ : First wounded Monster each round will always move towards here, will fully heal and gains @ ${rule.buffDuration}t if it ends its turn here.`,
      ];
      summary = `每轮首只新受伤的怪物向 ${rule.areaId} 区移动，在该区结束回合时完全治疗并获得增益 ${rule.buffDuration}t。`;
      break;
    case "putridSewerage":
      lines = [
        `Putrid Sewerage:Heroes entering here suffer @ ${rule.enterDamagePerLevel} /Dungeon Level and ${rule.enterBlightStacks} @ ${rule.enterBlightDuration}t.`,
        `Shinies: When no Monsters are here, spend an action and discard ${rule.provisionCost} Provisions to suffer ${rule.rewardBlightStacks} @ ${rule.rewardBlightDuration}t and draw a Trinket of higher Level (or of equal level +${rule.fallbackGold} @ ).`,
      ];
      summary = `Putrid Sewerage：进入橙星区承受每地牢等级 ${rule.enterDamagePerLevel} 点伤害和 ${rule.enterBlightStacks} 堆腐蚀 ${rule.enterBlightDuration}t。Shinies：绿星区无怪时花 ${rule.actions} 行动并弃 ${rule.provisionCost} 份补给，承受 ${rule.rewardBlightStacks} 堆腐蚀 ${rule.rewardBlightDuration}t，抽高一级饰品或同级饰品加 ${rule.fallbackGold} 金。`;
      break;
    case "infectedWeaponry":
      lines = [
        `Infected Weaponry: Monsters attacking from these Areas deal @ +${rule.bonusDamagePerLevel} /Dungeon Level and ${rule.bleedStacks} @ ${rule.bleedDuration}t.`,
      ];
      summary = `Infected Weaponry：怪物从星区发动攻击，每地牢等级追加 ${rule.bonusDamagePerLevel} 点伤害，并施加 ${rule.bleedStacks} 堆流血 ${rule.bleedDuration}t。`;
      break;
    case "rottenFoodStore":
      lines = [
        `Rotten Food Store: Monsters starting their turn here gain @ ${rule.extraBuffDuration}t, @ ${rule.buffDuration}t.`,
      ];
      summary = `Rotten Food Store：怪物在星区开始回合，获得增益 ${rule.extraBuffDuration}t 和增益 ${rule.buffDuration}t 各一堆。`;
      break;
    case "blightedWater":
      lines = [
        `Blighted Water: Charactersentering this area following an @ caused by a enemy or ending their turn here, suffer ${rule.blightStacks} @ ${rule.blightDuration}t.`,
      ];
      summary = `Blighted Water：角色被敌方位移至星区或在此结束回合，承受 ${rule.blightStacks} 堆腐蚀 ${rule.blightDuration}t。`;
      break;
    case "foulThrone":
      lines = [
        `Sneak Attack!: If the very first Initiative Card is Hero, Heroes gain @ ${rule.heroBuffDuration}t. If it is Monster, Monsters gain @ ${rule.monsterDebuffDuration}t.`,
        `Corrupting Aura: Heroes endind their turn here gain a Negative Quirk. If a Monster ends its turn here, all other Monsters gain @ ${rule.monsterAuraBuffDuration}t.`,
      ];
      summary = `Sneak Attack!：首张先攻为英雄时英雄增益 ${rule.heroBuffDuration}t，为怪物时怪物减益 ${rule.monsterDebuffDuration}t。Corrupting Aura：英雄在星区结束回合获负面怪癖，怪物在星区结束回合时其余怪物增益 ${rule.monsterAuraBuffDuration}t。`;
      break;
  }
  if (lines.some((line) => !text.includes(line)))
    throw new Error(`Warrens Stygian 房间核准效果的来源文字漂移：${cardId}`);
  return summary;
}

/** 保留印刷转录，并登记已绑定区域的运行规则。 */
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
        const rule = rules[front.page]!;
        const summary = checkPrint(rule, lines.join(" "), card.id);
        return {
          id: `stygian_room:warrens:${String(front.page).padStart(2, "0")}`,
          name,
          copies: 1 as const,
          ...identity,
          printedLines: renderSemanticLines(lines),
          reviewedEffect: {
            summary,
            runtimeReady: true,
            effectAreaBinding: "confirmed",
          },
          rule,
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
