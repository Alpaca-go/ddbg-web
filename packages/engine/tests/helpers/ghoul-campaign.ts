import { HERO_SKILL_TRINKET_IDS } from "../../../data/src/core/heroes/hero-skill-trinkets";
import { applyCommand, type Command, type GameEvent } from "../../src/shared/core/command";
import { createCampaignQuest } from "../../src/shared/hamlet/campaign-entry";
import { createCompactQuestSave, loadQuestSave } from "../../src/shared/quest/quest-save";
import { coreQuestSources } from "./core-quest";
import { naturalParty } from "./natural-quest";
import { playNaturalBattle } from "./natural-battle";
import { normalizeSkillSlots, useCombatProvisions } from "./weald-face-the-threat-natural-prefix";
import { settleCampaignChoices } from "./campaign-choices";

const hellion = "hero-0",
  crusader = "hero-1",
  highwayman = "hero-2",
  vestal = "hero-3";
const monster = (id: number) => "monster-deck:p" + String(id).padStart(3, "0");
type Turn = (actorId: string) => Command;
const move =
  (...path: string[]): Turn =>
  (actorId) => ({ type: "moveHero", actorId, path });
const backward: Turn = (actorId) => ({ type: "changeStance", actorId, direction: "backward" });
const forward: Turn = (actorId) => ({ type: "changeStance", actorId, direction: "forward" });
const cast =
  (skillId: string) =>
  (targetId: string, second?: string): Turn =>
  (actorId) =>
    second
      ? { type: "playHeroSkillTargets", actorId, targetIds: [targetId, second], skillId }
      : { type: "playHeroSkill", actorId, targetId, skillId };
const bleed = cast("hero_skill:core:h02:p031");
const zeal = cast("hero_skill:core:h01:p004");
const pistol = cast("hero_skill:core:h04:p067");
const grace = cast("hero_skill:core:h05:p094");
const judgement = cast("hero_skill:core:h05:p088");
const swan = cast("hero_skill:core:h02:p025");
const comfort = cast("hero_skill:core:h05:p097");
const lance = cast("hero_skill:core:h01:p016");
const smite = cast("hero_skill:core:h01:p002");
const grape = cast("hero_skill:core:h04:p073");
const hack = cast("hero_skill:core:h02:p023");
const slice = cast("hero_skill:core:h04:p065");
const swanIII = cast("hero_skill:core:h02:p027");
const stun = cast("hero_skill:core:h01:p007");
const bounty = cast("hero_skill:core:h03:p043");
const judgementIII = cast("hero_skill:core:h05:p090");
const mark = cast("hero_skill:core:h03:p046");

const encounters: readonly (readonly Turn[])[] = [
  // Wipe ‘Em Out
  [
    bleed(monster(18)),
    move("D", "B"),
    move("H"),
    zeal(monster(41)),
    move("H", "E"),
    pistol(monster(41)),
    grace(vestal),
    forward,
    bleed(monster(26)),
    move("C"),
    move("E"),
    move("B"),
    judgement(monster(8)),
    grace(vestal),
    pistol(monster(26)),
    move("B", "D"),
    swan(monster(8)),
    move("B"),
    move("A"),
    move("B"),
    grace(vestal),
    forward,
    pistol(monster(18)),
  ],
  // 首幕守卫
  [
    swan(monster(32)),
    move("F", "G"),
    move("H"),
    comfort(hellion),
    lance(monster(25)),
    move("E"),
    move("F", "D"),
    pistol(monster(37)),
    bleed(monster(25)),
    move("F", "D"),
    zeal(monster(20)),
    move("B"),
    move("E"),
    move("B"),
    move("B"),
    forward,
    bleed(monster(20)),
    move("F", "G"),
  ],
  // Fanatic I
  [
    move("E"),
    bleed("boss:fanatic:1"),
    smite("boss:fanatic:1"),
    backward,
    pistol("boss:fanatic:pyre"),
    grape("boss:fanatic:pyre"),
    judgement("boss:fanatic:1"),
    move("B"),
    hack("boss:fanatic:pyre"),
    bleed("boss:fanatic:1"),
    pistol("boss:fanatic:pyre"),
    move("G"),
    move("B"),
    move("A"),
    grace(hellion),
    comfort(hellion),
    move("B"),
    move("C"),
    move("D", "A"),
    pistol("boss:fanatic:1"),
  ],
  // Reduce to Rubble
  [
    bleed(monster(55)),
    pistol(monster(54)),
    move("T2", "T5"),
    lance(monster(12)),
    smite(monster(12)),
    judgement(monster(54)),
    grace(vestal),
    move("T9", "T7"),
    bleed(monster(54)),
    move("T7"),
    move("T5"),
    slice(monster(54)),
    slice(monster(54)),
    grace(vestal),
    move("T2"),
    swanIII(monster(55)),
    bleed(monster(12)),
    zeal(monster(55)),
    move("T1"),
    pistol(monster(12)),
    grape(monster(55)),
    judgement(monster(55)),
    move("T5"),
    bleed(monster(12)),
  ],
  // Disruption
  [
    swanIII(monster(14)),
    bleed(monster(15)),
    move("L4"),
    zeal(monster(14)),
    pistol(monster(15)),
    grape(monster(15)),
    judgement(monster(29)),
    grace(vestal),
    bleed(monster(55)),
    forward,
    backward,
    move("L3"),
    move("L1"),
    move("L4"),
    grace(highwayman),
    bleed(monster(55)),
    move("L3"),
    move("L1"),
    forward,
    slice(monster(55)),
    pistol(monster(29)),
    comfort(highwayman),
    judgement(monster(15)),
  ],
  // 第二幕守卫
  [
    move("L3"),
    move("L1"),
    move("L4"),
    bleed(monster(54)),
    move("L3", "L1"),
    slice(monster(54)),
    judgement(monster(54)),
    comfort(hellion),
    smite(monster(54)),
    smite(monster(54)),
    hack(monster(25)),
    bleed(monster(36)),
    move("L3"),
    slice(monster(9)),
    grace(vestal),
    comfort(hellion),
    smite(monster(9)),
  ],
  // Prophet II
  [
    move("B"),
    move("E"),
    bleed("boss:prophet:2"),
    bleed("boss:prophet:2"),
    pistol("boss:prophet:2"),
    grape("boss:prophet:2"),
    judgement("boss:prophet:2"),
    move("H"),
    smite("boss:prophet:2"),
    stun("boss:prophet:2"),
    bleed("boss:prophet:2"),
    move("D"),
    pistol("boss:prophet:2"),
    grape("boss:prophet:2"),
    judgement("boss:prophet:2"),
    smite("boss:prophet:2"),
    backward,
    bleed("boss:prophet:2"),
    backward,
    pistol("boss:prophet:2"),
    comfort(hellion),
    move("D"),
    smite("boss:prophet:2"),
    backward,
    bleed("boss:prophet:2"),
    move("H"),
    move("E"),
    move("H"),
    comfort(hellion, highwayman),
    judgement("boss:prophet:2"),
    bleed("boss:prophet:2"),
    bleed("boss:prophet:2"),
  ],
  // Creeping Darkness · Ghoul
  [
    move("O5", "O1"),
    bleed(monster(23)),
    move("O5"),
    bounty(monster(49)),
    lance(monster(49)),
    move("O8"),
    judgementIII(monster(2)),
    grace("replacement-1"),
    bleed(monster(49)),
    hack(monster(23)),
    zeal(monster(49)),
    zeal(monster(49)),
    bounty(monster(2)),
    mark(monster(49)),
    judgementIII(monster(49)),
    grace("replacement-1"),
    hack("reanimated:monster-deck:p023:7"),
    bleed(monster(49)),
  ],
];

const visit = (
  actorId: string,
  serviceId: Extract<Command, { type: "visitHamletBuilding" }>["serviceId"],
): Command => ({ type: "visitHamletBuilding", actorId, serviceId, quirkIds: [] });
const guild = (actorId: string): Command => ({ type: "visitGuild", actorId });
const smith = (actorId: string, skillId: string): Command => ({
  type: "visitBlacksmith",
  actorId,
  skillId,
});
const cleanGuns: Command = { type: "useHamletSkill", actorId: highwayman, skill: "cleanGuns" };
const pray: Command = { type: "useHamletSkill", actorId: vestal, skill: "pray" };
const days = [
  [
    smith(hellion, "hero_skill:core:h02:p025"),
    visit(vestal, "heal5"),
    visit(crusader, "survivalist1"),
    cleanGuns,
  ],
  [
    smith(hellion, "hero_skill:core:h02:p025"),
    visit(vestal, "tavern3"),
    visit(crusader, "heal5"),
    visit(highwayman, "survivalist1"),
  ],
  [
    guild(hellion),
    visit(highwayman, "tavern6"),
    visit(crusader, "graveyardVirtue"),
    visit(vestal, "survivalist1"),
  ],
  [
    visit(hellion, "heal14"),
    guild(highwayman),
    visit(crusader, "tavern6"),
    visit(vestal, "survivalist1"),
  ],
  [smith(hellion, "hero_skill:core:h02:p025"), cleanGuns, guild(crusader), pray],
  [visit(hellion, "tavern6"), visit(highwayman, "heal7"), visit(crusader, "survivalist1"), pray],
  [
    smith(hellion, "hero_skill:core:h02:p025"),
    visit(crusader, "survivalist1"),
    visit(highwayman, "heal7"),
    guild(vestal),
  ],
  [
    smith(hellion, "hero_skill:core:h02:p025"),
    visit(crusader, "tavern3"),
    cleanGuns,
    visit(vestal, "heal7"),
  ],
  [
    smith(hellion, "hero_skill:core:h02:p025"),
    visit(crusader, "survivalist1"),
    visit(highwayman, "tavern3"),
    pray,
  ],
  [
    visit(crusader, "graveyardVirtue"),
    visit(hellion, "heal7"),
    visit(highwayman, "tavern6"),
    visit(vestal, "survivalist1"),
  ],
  [
    visit(hellion, "graveyardVirtue"),
    guild(crusader),
    visit(highwayman, "heal14"),
    smith(vestal, "hero_skill:core:h05:p088"),
  ],
  [
    guild(hellion),
    visit(crusader, "heal14"),
    smith(highwayman, "hero_skill:core:h04:p067"),
    visit(vestal, "tavern3"),
  ],
  [
    smith(hellion, "hero_skill:core:h02:p025"),
    visit(crusader, "heal14"),
    guild(highwayman),
    visit(vestal, "survivalist1"),
  ],
  [
    smith(hellion, "hero_skill:core:h02:p025"),
    visit(crusader, "tavern6"),
    cleanGuns,
    visit(vestal, "heal7"),
  ],
];

/** 正式首抽、两次升幕、第三幕遇见随通用牌堆保留的 II 级 Ghoul。 */
export function ghoulCampaign() {
  const party = [1, 0, 2, 3].map((index, position) => ({
    ...naturalParty[index]!,
    stance: naturalParty[position]!.stance,
    skillIds:
      index === 1
        ? ["hero_skill:core:h02:p025", "hero_skill:core:h02:p031", "hero_skill:core:h02:p022"]
        : naturalParty[index]!.skillIds,
  }));
  const start = {
    seed: 5,
    questId: "quest:p002",
    mode: "radiant",
    contentPacks: ["core"] as ["core"],
    party,
    bossEdgeRooms: true,
    initialQuestDrawMode: "hamlet-quest-draw:ruins-two",
  } as const;
  let game = createCampaignQuest(
    start.seed,
    start.questId,
    start.mode,
    party,
    coreQuestSources,
    start.contentPacks,
    start.initialQuestDrawMode,
  );
  const commands: Command[] = [],
    events: GameEvent[] = [];
  const step = (c: Command) => {
    const command: Command = {
      ...c,
      allTrinkets: true,
      inventoryOverflow: true,
      ...(!game.battle?.pending &&
      !game.dungeon?.pending &&
      !game.trinketChoice &&
      !game.inventoryOverflowHold
        ? { chainCrowding: true as const }
        : {}),
      ...(c.type === "resolveChoice" ? { bossEdgeRooms: true as const } : {}),
      ...(c.type === "playHeroSkill" || c.type === "playHeroSkillTargets"
        ? { trinketWindow: HERO_SKILL_TRINKET_IDS, damageStoneWindow: true as const }
        : {}),
      ...(c.type === "playMonsterSkill" ? { damageStoneWindow: true as const } : {}),
    };
    const r = applyCommand(game, command);
    const refused = r.events.find((e) => e.type === "commandRefused");
    if (refused) throw new Error(`第${commands.length + 1}步 ${c.type} ${refused.message}`);
    game = r.state;
    commands.push(command);
    events.push(...r.events);
  };
  const state = () => game,
    d = () => game.dungeon!,
    settle = () => settleCampaignChoices(state, step);
  const choose = (optionId: string) =>
    step({ type: "resolveChoice", choiceId: d().pending!.id, optionId });
  const moveTo = (id: string) => {
    step({ type: "beginDungeonExploration" });
    choose(id);
    step({ type: "rollDungeonExploration" });
    settle();
  };
  const room = () => {
    step({ type: "resolveDungeonRoom" });
    settle();
  };
  const rest = () => {
    step({ type: "restDungeon" });
    settle();
  };
  let encounter = 0;
  const fight = (deploy?: "deployFanaticI" | "deployProphetII") => {
    step({ type: "prepareDungeonBattle" });
    if (deploy) step({ type: deploy });
    else {
      step({ type: "prepareDungeonMonsters" });
      step({ type: "startDungeonBattle" });
    }
    const actions = [...encounters[encounter++]!];
    if (encounter === encounters.length) {
      events.length = 0;
      const save = createCompactQuestSave(start, commands, game, coreQuestSources);
      game = loadQuestSave(JSON.parse(JSON.stringify(save)), coreQuestSources).game;
    }
    playNaturalBattle(
      { state, step, settle },
      {
        heroAction(s) {
          const provision = encounter === encounters.length ? undefined : useCombatProvisions(s);
          if (provision) return provision;
          const turn = s.battle!.encounter!.turn;
          const action = actions.shift();
          if (turn.type !== "hero" || !action) throw new Error("战斗行动顺序改变");
          return action(turn.actorId);
        },
      },
    );
    if (actions.length) throw new Error("战斗提前结束");
  };
  const leave = () => {
    step({ type: "leaveDungeon" });
    choose("agree");
    step({ type: "summarizeDungeonQuest" });
    settle();
  };
  let day = 0;
  const next = (quest: string, upgrade?: "blacksmith" | "sanitarium") => {
    leave();
    step({ type: "beginReturnToHamlet" });
    settle();
    step({ type: "finishReturnToHamlet" });
    if (d().bossQuestVictory) step({ type: "advanceRuinsAct" });
    step({ type: "drawHamletEvent" });
    settle();
    if (upgrade) step({ type: "upgradeHamletBuilding", building: upgrade });
    while (d().hamlet?.phase === "awaitingCaretaker") {
      step({ type: "rollHamletCaretaker" });
      settle();
      for (const action of days[day++]!) {
        step(action);
        settle();
      }
    }
    const equip: Command[] = [];
    normalizeSkillSlots(game, equip);
    equip.forEach(step);
    step({
      type: "offerNextQuest",
      ...(commands.some((c) => c.type === "offerNextQuest")
        ? {}
        : { trackCompletedQuests: true as const }),
    });
    choose(quest);
    step({ type: "rollDungeonProvisions" });
    settle();
  };
  step({ type: "establishImminentThreat" });
  step({ type: "rollDungeonProvisions" });
  settle();
  moveTo("G");
  fight();
  next("quest:p001", "blacksmith");
  moveTo("F");
  moveTo("B");
  next("quest:p019", "blacksmith");
  moveTo("A");
  fight();
  moveTo("B");
  moveTo("C");
  fight("deployFanaticI");
  next("quest:p008", "sanitarium");
  moveTo("G");
  fight();
  rest();
  next("quest:p006");
  moveTo("A");
  fight();
  rest();
  next("quest:p019");
  moveTo("G");
  rest();
  moveTo("D");
  fight();
  moveTo("A");
  room();
  moveTo("B");
  fight("deployProphetII");
  next("quest:p014");
  moveTo("G");
  room();
  moveTo("D");
  room();
  step({ type: "setDungeonStances", heroIds: [hellion, "replacement-1", crusader, vestal] });
  moveTo("Y");
  moveTo("B");
  rest();
  moveTo("A");
  fight();
  leave();
  const exited = game;
  step({ type: "beginReturnToHamlet" });
  settle();
  return { state: game, exited, start, events, commands };
}
