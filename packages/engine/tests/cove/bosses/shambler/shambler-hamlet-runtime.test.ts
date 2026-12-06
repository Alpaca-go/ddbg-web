import { describe, expect, it } from "vitest";
import events from "../../../../../data/normalized/corebox/hamlet_event.json";
import { hamletEventFileSchema } from "../../../../../data/src/core/hamlet/hamlet-event";
import { applyCommand, type Command, type GameState } from "../../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../../src/shared/dungeon/dungeon-quest-entry";
import { ensureCampaignBossScriptsRegistered } from "../../../../src/shared/core/registry";
import { coreParty, coreQuestSources } from "../../../helpers/core-quest";

const allEventIds = hamletEventFileSchema.parse(events).cards.map((c) => c.id);

function hamletState(
  scriptId: "boss:cove:shambler:1" | "boss:cove:shambler:2",
  deckOrder: readonly string[],
  withDisease = false,
): GameState {
  ensureCampaignBossScriptsRegistered(["core", "cove"]);
  let game = createCoreDungeonQuest(
    7,
    "quest:p001",
    "radiant",
    coreParty,
    coreQuestSources,
    true,
    null,
    ["core", "cove"],
  );
  const step = (c: Command) => {
    const r = applyCommand(game, c);
    if (r.events.some((e) => e.type === "commandRefused")) {
      throw new Error(JSON.stringify(r.events));
    }
    game = r.state;
    return r;
  };
  let r = step({ type: "rollDungeonProvisions" });
  while (r.pendingChoice) {
    r = step({
      type: "resolveChoice",
      choiceId: r.pendingChoice.id,
      optionId: r.pendingChoice.options[0]!.id,
    });
  }
  r = step({ type: "leaveDungeon" });
  step({ type: "resolveChoice", choiceId: r.pendingChoice!.id, optionId: "agree" });
  step({ type: "summarizeDungeonQuest" });
  step({ type: "beginReturnToHamlet" });
  step({ type: "finishReturnToHamlet" });
  const d = game.dungeon!;
  const heroes = withDisease
    ? d.heroes.map((h, i) => (i === 0 ? { ...h, diseaseId: d.conditions!.diseases[0]!.id } : h))
    : d.heroes;
  return {
    ...game,
    dungeon: {
      ...d,
      heroes,
      activeBossThreatScriptId: scriptId,
      hamletMemory: {
        deck: [...deckOrder],
        permanentlyRemoved: [],
      },
    },
  };
}

function deckStartingWith(...firstIds: string[]): string[] {
  return [...firstIds, ...allEventIds.filter((id) => !firstIds.includes(id))];
}

describe("Shambler 村庄威胁运行时回归", () => {
  it("Shambler I（Unfortunate Events）：较高准备日为延迟事件（Lost Shipment）时正常结算且牌库守恒 16 张", () => {
    // p002 (2d) vs p003 (4d, lostShipment) -> 准备 2 天，生效 p003
    const state = hamletState(
      "boss:cove:shambler:1",
      deckStartingWith("hamlet_event:p002", "hamlet_event:p003"),
    );
    const result = applyCommand(state, { type: "drawHamletEvent" });
    expect(result.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    const hamlet = result.state.dungeon!.hamlet!;
    expect(hamlet.preparationDays).toBe(2);
    expect(hamlet.phase).toBe("awaitingCaretaker");
    expect(hamlet.active).toBeNull();
    expect(hamlet.deck).toHaveLength(16);
    expect(result.state.dungeon!.hamletMemory).toBeUndefined();
  });

  it("Shambler I（Unfortunate Events）：较高准备日为 Medical Breakthrough 时触发治病待选并保持牌库完整", () => {
    // p002 (2d) vs p011 (3d, removeDisease) -> 准备 2 天，触发治病选择
    const state = hamletState(
      "boss:cove:shambler:1",
      deckStartingWith("hamlet_event:p002", "hamlet_event:p011"),
      true,
    );
    const drawn = applyCommand(state, { type: "drawHamletEvent" });
    expect(drawn.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(drawn.pendingChoice?.id).toMatch(/^hamlet-medical:/);
    expect(drawn.state.dungeon!.hamlet!.deck).toHaveLength(15);
    expect(drawn.state.dungeon!.hamlet!.active).toBe("hamlet_event:p011");

    const cured = applyCommand(drawn.state, {
      type: "resolveChoice",
      choiceId: drawn.pendingChoice!.id,
      optionId: drawn.pendingChoice!.options[0]!.id,
    });
    expect(cured.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(cured.state.dungeon!.heroes[0]!.diseaseId).toBeNull();
    expect(cured.state.dungeon!.hamlet!.deck).toHaveLength(16);
    expect(cured.state.dungeon!.hamlet!.phase).toBe("awaitingCaretaker");
  });

  it("Shambler II（Dreamlight）：抽到 1–2 天延迟事件（The Feast）时忽略事件效果并将原卡洗回 16 张牌堆", () => {
    const state = hamletState("boss:cove:shambler:2", deckStartingWith("hamlet_event:p010"));
    const result = applyCommand(state, { type: "drawHamletEvent" });
    expect(result.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(result.pendingChoice).toBeUndefined();
    const hamlet = result.state.dungeon!.hamlet!;
    expect(hamlet.phase).toBe("awaitingCaretaker");
    expect(hamlet.active).toBeNull();
    expect(hamlet.preparationDays).toBe(1);
    expect(hamlet.deck).toHaveLength(16);
    expect(hamlet.deck).toContain("hamlet_event:p010");
  });
});
