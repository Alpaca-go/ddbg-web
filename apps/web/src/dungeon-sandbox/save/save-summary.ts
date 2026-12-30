import type { GameState, QuestStart } from "@ddbg/engine";
import { roster } from "virtual:embark-roster";
import { campaignParty } from "../campaign-party";
import { adaptQuestMetaFromGame } from "../../tabletop/phase/adapt-quest-meta-from-game";

function phaseLabel(game: GameState) {
  const d = game.dungeon!;
  if (d.campaignVictory) return "战役胜利";
  if (d.campaignFailure) return "战役失败";
  if (d.finalFormSequence) return "最终战";
  if (game.battle) return "战斗";
  if (d.phase === "inHamlet") return d.hamlet?.day ? "村庄第 " + d.hamlet.day + " 天" : "村庄";
  if (d.phase === "exited" || d.hamletReturn) return "任务结算";
  if (d.phase === "awaitingProvisions") return "出征准备";
  return "地牢探索";
}

export function slotInfo(game: GameState, start: QuestStart, step: number, milestone?: string) {
  const d = game.dungeon!;
  const meta = adaptQuestMetaFromGame(game);
  const packs = d.contentPacks;
  return {
    title: new Date().toLocaleString("zh-CN") + " · 种子 " + start.seed + " · " + step + " 步",
    summary: {
      mode: { radiant: "Radiant", standard: "Standard", stygian: "Stygian" }[d.mode],
      packs: packs
        ? roster.contentPacks
            .filter((p) => packs.includes(p.id))
            .map((p) => p.name)
            .join(" + ")
        : "旧版目录",
      quest: meta?.questLabel ?? d.questSummary?.name ?? "任务",
      act: d.darkest || d.finalFormSequence ? "最暗地牢" : "第 " + (d.campaignLevel ?? 1) + " 幕",
      phase: milestone ?? phaseLabel(game),
      gold: game.battle?.loot?.gold ?? d.gold,
      party: campaignParty(game),
    },
  };
}

export type SlotSummary = ReturnType<typeof slotInfo>["summary"];
