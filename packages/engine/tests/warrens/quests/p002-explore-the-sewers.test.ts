import { expect, it } from "vitest";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import { applyCommand, type Command, type GameState } from "../../../src/shared/core/command";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { createQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { withWarrensQuestSources } from "../../../src/warrens/quests/quest-sources";
import { coreQuestSources } from "../../helpers/core-quest";
import { naturalParty, naturalQuest } from "../../helpers/natural-quest";
import { prepareHamlet } from "../../helpers/weald-face-the-threat-natural-prefix";

const sources = withWarrensQuestSources(coreQuestSources);
const questId = "quest:warrens:p002";

it.each([
  { seed: 1, guardRoll: 1, cardId: "curio:warrens:p005", gold: 5, turnStartDeath: false },
  { seed: 3, guardRoll: 6, cardId: "curio:warrens:p006", gold: 10, turnStartDeath: false },
  { seed: 5, guardRoll: 3, cardId: "curio:warrens:p007", gold: 5, turnStartDeath: true },
])(
  "Explore the Sewers 结算奇物房、回村并重放（seed $seed）",
  ({ seed, guardRoll, cardId, gold, turnStartDeath }) => {
    const start = {
      seed,
      questId,
      mode: "radiant",
      party: naturalParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
      contentPacks: ["core", "warrens"],
      initialQuestDrawMode: "hamlet-quest-draw:warrens-two",
      bossEdgeRooms: true,
      stygianRoomRules: "full",
    } satisfies QuestStart;
    const initial = createCoreDungeonQuest(
      seed,
      questId,
      start.mode,
      start.party,
      sources,
      true,
      "full",
      start.contentPacks,
      start.initialQuestDrawMode,
      undefined,
      undefined,
      true,
    );
    const threat: Command = {
      type: "establishImminentThreat",
    };
    const established = applyCommand(initial, threat);
    expect(established.events).not.toContainEqual(
      expect.objectContaining({ type: "commandRefused" }),
    );
    const localCurios = established.state.dungeon!.curio!.cards;
    expect(localCurios).toHaveLength(24);
    expect(localCurios.filter((card) => card.id.startsWith("curio:warrens:"))).toHaveLength(16);

    const log: Command[] = [threat];
    let drawn: { state: GameState; commandCount: number; roomId: string } | undefined;
    let settled: GameState | undefined;
    let removedAtTurnStart = false;
    const guardVictories = new Set<string>();
    const run = naturalQuest(seed, questId, true, sources, 4, {
      continueFrom: established.state,
      handleDeaths: true,
      survival: true,
      emergencyHeal: true,
      radiantScouting: true,
      observe(state, command, events) {
        log.push(command);
        const d = state.dungeon!;
        if (events?.some((event) => event.type === "battleFinished" && event.outcome === "victory"))
          guardVictories.add(d.position);
        if (
          command.type === "resolveChoice" &&
          command.choiceId.startsWith("turn-start:") &&
          events?.some((event) => event.type === "casualtyRemoved" && event.side === "monster")
        ) {
          removedAtTurnStart = true;
          expect(state.battle?.encounter?.turn.type).not.toBe("monster");
        }
        if (
          command.type === "resolveChoice" &&
          command.choiceId.startsWith("dungeon-room-curio-draw:") &&
          d.curio?.active?.cardId === cardId
        )
          drawn = { state, commandCount: log.length, roomId: d.position };
        if (
          drawn &&
          !settled &&
          d.position === drawn.roomId &&
          d.curioRoom?.stage === "completed" &&
          d.curio?.last?.cardId === cardId
        )
          settled = state;
      },
    });
    expect(run.stopReason).toBeNull();
    expect(drawn).toBeDefined();
    expect(settled).toBeDefined();
    expect(guardVictories.has(drawn!.roomId)).toBe(guardRoll <= 5);
    if (turnStartDeath) expect(removedAtTurnStart).toBe(true);
    const pending = drawn!.state.dungeon!;
    expect(pending.curioRoom).toMatchObject({ roomId: drawn!.roomId, guardRoll, stage: "drawing" });
    expect(pending.pending?.id).toMatch(/^dungeon-room-curio-hero:/);
    const resolved = settled!.dungeon!;
    expect(resolved.gold - pending.gold).toBe(gold);
    expect(resolved.curio?.discard.filter((id) => id === cardId)).toHaveLength(1);
    expect(resolved.rooms.find((room) => room.id === drawn!.roomId)?.cleared).toBe(true);

    const returned = prepareHamlet(run.state, log, { handleDeaths: true, skillFallback: true });
    expect(returned.dungeon?.questSummary).toMatchObject({ questId, xpPerHero: 2, awarded: true });
    for (const [state, commands] of [
      [drawn!.state, log.slice(0, drawn!.commandCount)],
      [returned, log],
    ] as const) {
      const save = createQuestSave(start, commands, state, sources);
      const loaded = loadQuestSave(JSON.parse(JSON.stringify(save)), sources);
      expect(loaded.game).toEqual(state);
      expect(loaded.commands).toEqual(commands);
    }
  },
);
