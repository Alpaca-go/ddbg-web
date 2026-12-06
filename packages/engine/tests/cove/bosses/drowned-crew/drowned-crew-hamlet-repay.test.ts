import { beforeAll, describe, expect, it } from "vitest";
import { applyCommand, type GameState } from "../../../../src/shared/core/command";
import { ensureCampaignBossScriptsRegistered } from "../../../../src/shared/core/registry";
import { blacksmithOptions } from "../../../../src/shared/hamlet/hamlet-blacksmith";
import { hamletActionOptions } from "../../../../src/shared/hamlet/hamlet-actions";
import { coreQuestSources } from "../../../helpers/core-quest";
import { guildQuest } from "../../../helpers/guild-quest";

let baselineGame: GameState;

beforeAll(() => {
  ensureCampaignBossScriptsRegistered(["core", "cove"]);
  baselineGame = guildQuest(coreQuestSources, 12, false).game;
}, 30000);

function repayHamletState(gold: number, withXp = 4): GameState {
  const base = baselineGame;
  const d = base.dungeon!;
  const h = d.hamlet!;
  const currentId = h.heroOrder[0]!;
  return {
    ...base,
    dungeon: {
      ...d,
      contentPacks: ["core", "cove"],
      activeBossThreatScriptId: "boss:cove:drowned-crew:1",
      gold,
      heroes: d.heroes.map((hero) => (hero.id === currentId ? { ...hero, xp: withXp } : hero)),
      hamlet: {
        ...h,
        blockedBuildings: [],
        visitedBuildings: [],
      },
    },
  };
}

describe("R-287：Drowned Crew Repay 建筑服务加价范围", () => {
  it("Guild、Blacksmith、Nomad Wagon 收费服务各加 Repay 金币，免费服务与建筑升级不加价", () => {
    const base = repayHamletState(20);
    const actorId = base.dungeon!.hamlet!.heroOrder[0]!;

    // 1. Blacksmith：原 1 金 → Repay +1 = 2 金
    const smithOpts = blacksmithOptions(base);
    expect(smithOpts[0]?.label).toContain("2金");
    const smithed = applyCommand(base, smithOpts[0]!.command);
    expect(smithed.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(smithed.state.dungeon!.gold).toBe(18);

    // 2. Guild：英雄升级原 2 金 → 3 金，技能升级原 1 金 → 2 金
    const visitedGuild = applyCommand(base, { type: "visitGuild", actorId });
    expect(visitedGuild.pendingChoice?.prompt).toContain("英雄4 XP+3金 / 技能2 XP+2金");
    const skillOpt = visitedGuild.pendingChoice!.options.find((o) => o.id.startsWith("upgrade:"))!;
    expect(skillOpt.label).toContain("2金");
    const upgradedSkill = applyCommand(visitedGuild.state, {
      type: "resolveChoice",
      choiceId: visitedGuild.pendingChoice!.id,
      optionId: skillOpt.id,
    });
    expect(upgradedSkill.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(upgradedSkill.state.dungeon!.gold).toBe(18);

    // 3. Nomad Wagon：I 级饰品原 4 金 → 5 金
    const visitedNomad = applyCommand(base, { type: "visitNomadWagon", actorId });
    const buyOpt = visitedNomad.pendingChoice!.options.find((o) => o.id.startsWith("buy:"))!;
    expect(buyOpt.label).toContain("5 金");
    const bought = applyCommand(visitedNomad.state, {
      type: "resolveChoice",
      choiceId: visitedNomad.pendingChoice!.id,
      optionId: buyOpt.id,
    });
    expect(bought.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(bought.state.dungeon!.gold).toBe(15);

    // 4. 免费服务（首次墓地美德 0 金）：不因 Repay 加价
    const zeroGold = repayHamletState(0);
    const graveyardOpt = hamletActionOptions(zeroGold).find(
      (o) => o.command.type === "visitHamletBuilding" && o.command.serviceId === "graveyardVirtue",
    );
    expect(graveyardOpt).toBeTruthy();
    const visitedGraveyard = applyCommand(zeroGold, graveyardOpt!.command);
    expect(visitedGraveyard.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(visitedGraveyard.state.dungeon!.gold).toBe(0);

    // 5. 建筑升级（酒馆 20 金 / 铁匠 10 金）：不因 Repay 加价
    const upgradedTavern = applyCommand(repayHamletState(20), {
      type: "upgradeHamletBuilding",
      building: "tavern",
    });
    expect(upgradedTavern.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(upgradedTavern.state.dungeon!.gold).toBe(0);

    const upgradedSmith = applyCommand(repayHamletState(10), {
      type: "upgradeHamletBuilding",
      building: "blacksmith",
    });
    expect(upgradedSmith.events.filter((e) => e.type === "commandRefused")).toEqual([]);
    expect(upgradedSmith.state.dungeon!.gold).toBe(0);
  });
});
