import { expect } from "vitest";
import type { Command, GameState } from "@ddbg/engine";
import { settleCampaignChoices } from "../../../../packages/engine/tests/helpers/campaign-choices";
import { playNaturalBattle } from "../../../../packages/engine/tests/helpers/natural-battle";
import { useCombatProvisions } from "../../../../packages/engine/tests/helpers/weald-face-the-threat-natural-prefix";

const hunter = "replacement-1",
  robber = "replacement-16",
  doctor = "replacement-8",
  highwayman = "hero-2",
  vestal = "hero-3";
const impaler = "darkest-mid-boss:quest:p017:0",
  warlord = "darkest-mid-boss:quest:p017:1";
const monster = (page: number) => "monster-deck:p" + String(page).padStart(3, "0");
type Action = (actorId: string, boss: string) => Command;
const move =
  (path: string): Action =>
  (actorId) => ({ type: "moveHero", actorId, path: [...path] });
const forward: Action = (actorId) => ({ type: "changeStance", actorId, direction: "forward" });
const backward: Action = (actorId) => ({ type: "changeStance", actorId, direction: "backward" });
const cast =
  (skillId: string) =>
  (target?: string): Action =>
  (actorId, boss) => ({
    type: "playHeroSkill",
    actorId,
    skillId,
    targetId: target ?? boss,
  });
const pull = cast("hero_skill:core:h03:p049");
const pistol = cast("hero_skill:core:h04:p069");
const incision = cast("hero_skill:core:h07:p136");
const judgement = cast("hero_skill:core:h05:p090");
const grace = cast("hero_skill:core:h05:p096");
const tracking = cast("hero_skill:core:h04:p076");
const blast = cast("hero_skill:core:h07:p127");
const gas = cast("hero_skill:core:h07:p133");
const light = cast("hero_skill:core:h05:p091");
const mark = cast("hero_skill:core:h03:p046");
const grenade = cast("hero_skill:core:h07:p130");
const uppercut = cast("hero_skill:core:h03:p052");
const slice = cast("hero_skill:core:h04:p064");
const grapeshot = cast("hero_skill:core:h04:p073");
const medicine = cast("hero_skill:core:h07:p139");
const mace = cast("hero_skill:core:h05:p085");
const lunge = cast("hero_skill:core:h09:p172");
const fade = cast("hero_skill:core:h09:p178");
const pick = cast("hero_skill:core:h09:p169");
const pointBlank = cast("hero_skill:core:h04:p070");
const maceIII = cast("hero_skill:core:h05:p087");
const comfort = cast("hero_skill:core:h05:p097");
const dagger = cast("hero_skill:core:h09:p181");
const daggers = cast("hero_skill:core:h09:p175");

// 六场实战的玩家操作。空参数攻击指向当前形态本体，行动者由翻开的先攻决定。
const encounters: readonly (readonly Action[])[] = [
  // K
  [
    move("D"),
    pull(monster(77)),
    pistol(monster(77)),
    move("HE"),
    incision(monster(77)),
    judgement(monster(77)),
    grace(vestal),
    pull(monster(77)),
    move("DE"),
    pistol(monster(74)),
    tracking(monster(74)),
    blast(monster(71)),
    gas(monster(74)),
    judgement(monster(71)),
    light(monster(71)),
    mark(monster(63)),
    mark(monster(63)),
    pistol(monster(63)),
    move("GEB"),
    incision(monster(63)),
    blast(monster(74)),
    grace(highwayman),
    judgement(monster(74)),
    move("E"),
    move("B"),
    pistol(monster(74)),
  ],
  // I
  [
    pull(monster(63)),
    mark(monster(75)),
    tracking(monster(88)),
    pistol(monster(88)),
    grenade(monster(88)),
    incision(monster(63)),
    grace(hunter),
    forward,
    pull(monster(75)),
    uppercut(monster(75)),
    slice(monster(63)),
    grapeshot(monster(63)),
    judgement(monster(76)),
    grace(hunter),
    grenade(monster(76)),
    medicine(doctor),
    mark(monster(75)),
    pull(monster(75)),
    pistol(monster(75)),
    move("DAB"),
    judgement(monster(76)),
    grace(doctor),
    move("DA"),
    move("BE"),
    pull(monster(76)),
    mark(monster(76)),
    pistol(monster(76)),
  ],
  // Templars
  [
    tracking(impaler),
    mace(warlord),
    move("HL"),
    blast(warlord),
    medicine(doctor),
    lunge(warlord),
    forward,
    fade(robber),
    lunge(warlord),
    tracking(warlord),
    pistol(warlord),
    grace(highwayman),
    judgement(warlord),
    blast(impaler),
    move("D"),
    move("CD"),
    pistol(warlord),
    forward,
    move("HF"),
    judgement(impaler),
    blast(impaler),
    move("G"),
    move("LI"),
    slice(impaler),
    pick(impaler),
    grace(highwayman),
    judgement(impaler),
    medicine(doctor),
    blast(impaler),
    backward,
    pick(impaler),
    move("E"),
    judgement(impaler),
    grace(highwayman),
    blast(impaler),
    move("D"),
    move("D"),
    pistol(impaler),
  ],
  // Ancestor 2
  [
    move("GEB"),
    pointBlank(),
    maceIII(),
    move("EB"),
    move("GJ"),
    pick(),
    medicine(doctor),
    move("B"),
    backward,
    comfort(highwayman),
    move("D"),
    tracking(),
    pick(),
    forward,
    move("A"),
    move("B"),
    pointBlank(),
    pistol(),
    move("GE"),
    pick(),
    judgement(),
    forward,
    blast(),
    gas(),
    maceIII(),
    move("E"),
    tracking(),
    pistol(),
    dagger(),
    lunge(),
    blast(),
    forward,
    pick(),
    fade(robber),
    maceIII(),
    backward,
    grenade(),
    medicine(doctor),
    pistol(),
    tracking(),
    move("E"),
    maceIII(),
    move("GJ"),
    pick(),
    backward,
    medicine(doctor),
    pistol(),
  ],
  // Gestating Heart
  [
    move("GE"),
    pick(),
    move("B"),
    maceIII(),
    move("AB"),
    medicine(vestal),
    pistol(),
    tracking(),
    fade(robber),
    move("B"),
    maceIII(),
    move("E"),
    forward,
    move("AD"),
    pistol(),
    forward,
    incision("gestating-summon:monster_medium:p080:974"),
    move("A"),
    maceIII("gestating-summon:monster_medium:p080:974"),
    light("gestating-summon:monster_medium:p080:974"),
    pistol(),
    grapeshot(),
    dagger(),
    forward,
    maceIII("gestating-summon:monster_medium:p086:984"),
    backward,
    fade(robber),
    dagger(),
    blast(),
    move("EF"),
    pistol(),
    tracking(),
    backward,
    move("H"),
    maceIII(),
    forward,
    lunge(),
  ],
  // Heart of Darkness
  [
    pick(),
    backward,
    maceIII(),
    move("EH"),
    medicine(vestal),
    blast(),
    pistol(),
    tracking(),
    maceIII(),
    move("F"),
    pick(),
    move("H"),
    medicine(robber),
    move("E"),
    pistol(),
    forward,
    maceIII(),
    backward,
    fade(robber),
    dagger(),
    pistol(),
    grapeshot(),
    medicine(doctor),
    blast(),
    maceIII(),
    move("H"),
    pistol(),
    move("E"),
    dagger(),
    backward,
    medicine(robber),
    blast(),
    move("E"),
    move("D"),
    forward,
    backward,
    blast(),
    forward,
    dagger(),
    move("F"),
    maceIII(),
    backward,
    move("E"),
    move("B"),
    slice(),
    forward,
    daggers(),
    dagger(),
    move("EG"),
    slice(),
    forward,
    judgement(),
    forward,
    dagger(),
    forward,
    pointBlank(),
    forward,
    maceIII(),
    light(),
    dagger(),
  ],
];

type Service = Extract<Command, { type: "visitHamletBuilding" }>["serviceId"];
const service = (actorId: string, serviceId: Service): Command => ({
  type: "visitHamletBuilding",
  actorId,
  serviceId,
  quirkIds: [],
});
const smith = (actorId: string, skillId: string): Command => ({
  type: "visitBlacksmith",
  actorId,
  skillId,
});
const vapours = (targetId: string): Command => ({
  type: "useHamletSkill",
  actorId: doctor,
  skill: "experimentalVapours",
  targetId,
});
const clean: Command = { type: "useHamletSkill", actorId: highwayman, skill: "cleanGuns" };
const gun = smith(highwayman, "hero_skill:core:h04:p067");
const upgradeJudgement = smith(vestal, "hero_skill:core:h05:p088");
const upgradeGrace = smith(vestal, "hero_skill:core:h05:p094");

// 兽窟第三幕回村后的另一组选择。复用网页的逐条派发与严格存读，所有骰子、先攻和怪物行动由引擎结算。
export function playDarkestVictory(
  state: () => GameState,
  step: (c: Command) => void,
  reload: () => void,
) {
  const dungeon = () => state().dungeon!;
  const day = (...actions: Command[]) => {
    step({ type: "rollHamletCaretaker" });
    actions.forEach(step);
  };
  const settle = () => settleCampaignChoices(state, step);
  const fight = (index: number) => {
    const actions = [...encounters[index]!];
    playNaturalBattle(
      { state, step, settle },
      {
        alreadyStarted: !!state().battle?.encounter,
        heroAction(game) {
          const aid = useCombatProvisions(game);
          if (aid) return aid;
          const b = game.battle!,
            turn = b.encounter!.turn,
            action = actions.shift();
          if (!action || turn.type !== "hero") throw new Error("行动顺序发生变化");
          const boss = b.entities.find((e) => e.id.startsWith("final-") && e.id.endsWith("-actor"));
          return action(turn.actorId, boss?.id ?? "");
        },
      },
    );
    expect(actions).toHaveLength(0);
  };
  step({ type: "drawHamletEvent" });
  for (const building of ["stagecoach", "blacksmith", "blacksmith", "sanitarium"] as const)
    step({ type: "upgradeHamletBuilding", building });
  day(service(vestal, "tavern6"), gun, service(hunter, "graveyardVirtue"), vapours(vestal));
  day(service(vestal, "heal14"), clean, service(hunter, "tavern6"), vapours(hunter));
  day(upgradeJudgement, service(highwayman, "heal7"), service(hunter, "tavern3"), vapours(doctor));
  day(
    upgradeGrace,
    service(highwayman, "graveyardVirtue"),
    service(hunter, "heal7"),
    vapours(doctor),
  );
  step({ type: "setHamletStances", heroIds: [hunter, highwayman, doctor, vestal] });
  expect(dungeon().heroes.map((h) => h.wounds)).toEqual([0, 0, 0, 0]);
  expect(dungeon().waitingHeroTokens).toBe(1);
  step({ type: "enterDarkestDungeon" });
  expect(dungeon().pending?.options.map((o) => o.id)).toEqual(["quest:p017"]);
  settle();
  step({ type: "rollDungeonProvisions" });
  settle();
  for (const to of ["O", "K", "L", "I", "E", "X", "C", "B"]) {
    step({ type: "beginDungeonExploration" });
    step({ type: "resolveChoice", choiceId: dungeon().pending!.id, optionId: to });
    step({ type: "rollDungeonExploration" });
    settle();
    if (["O", "K", "L", "E", "C"].includes(to)) {
      step({ type: "resolveDungeonRoom" });
      settle();
    }
    if (to === "O") {
      step({ type: "restDungeon" });
      settle();
    }
    if (to === "E") {
      expect(dungeon().waitingHeroTokens).toBe(0);
      expect(dungeon().heroes.map((h) => h.id)).toContain(robber);
    }
    if (to === "K" || to === "I" || to === "B") {
      step({ type: "prepareDungeonBattle" });
      if (to === "B") step({ type: "deployTemplarsI" });
      else {
        step({ type: "prepareDungeonMonsters" });
        step({ type: "startDungeonBattle" });
      }
      fight(to === "K" ? 0 : to === "I" ? 1 : 2);
    }
  }
  expect(dungeon().bossQuestVictory).toBe(true);
  step({ type: "leaveDungeon" });
  settle();
  step({ type: "summarizeDungeonQuest" });
  step({ type: "beginReturnToHamlet" });
  settle();
  step({ type: "finishReturnToHamlet" });
  expect(dungeon().questSummary).toMatchObject({ awarded: true, xpPerHero: 3 });
  reload();
  step({ type: "beginFinalPreparation" });
  day(service(robber, "graveyardVirtue"), gun, service(vestal, "survivalist1"), vapours(robber));
  day(
    service(robber, "heal14"),
    service(highwayman, "tavern6"),
    upgradeJudgement,
    vapours(highwayman),
  );
  day(service(robber, "tavern6"), clean, upgradeGrace, vapours(doctor));
  day(
    service(robber, "graveyardVirtue"),
    service(highwayman, "tavern6"),
    smith(vestal, "hero_skill:core:h05:p085"),
    vapours(highwayman),
  );
  step({ type: "beginFinalBattleProvisions" });
  step({ type: "rollDungeonProvisions" });
  settle();
  step({ type: "prepareFinalBattleForms" });
  const forms = ["ancestor2", "gestatingHeart", "heartOfDarkness"];
  for (const [index, form] of forms.entries()) {
    const party = state().battle?.entities.filter((e) => e.side === "hero");
    step({ type: "deployFinalBattleForm", startBattle: true });
    const entities = state().battle!.entities;
    if (party) expect(entities.filter((e) => e.side === "hero")).toEqual(party);
    expect(entities.map((e) => e.id)).toContain("final-" + form + "-actor");
    if (index === 0) expect(entities.filter((e) => e.untargetable)).toHaveLength(3);
    fight(index + 3);
    expect(dungeon().finalFormSequence?.completedForms).toEqual(forms.slice(0, index + 1));
    expect(state().battle!.entities.some((e) => e.side === "monster" && !e.dead)).toBe(false);
    expect(Boolean(dungeon().campaignVictory)).toBe(index === 2);
    reload();
  }
  expect(dungeon().finalFormSequence?.status).toBe("complete");
}
