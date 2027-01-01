import {
  currentHamletEvent,
  encounterForcesRetreatAfterRound,
  type GameEvent,
  type GameState,
} from "@ddbg/engine";
import { playerEvent } from "../../dungeon-sandbox/player-event";
import { buildingLabels, roomKindLabels } from "../../dungeon-sandbox/labels";
import { buildingBenefit } from "../../dungeon-sandbox/hamlet/building-upgrade";
import { bossVitals } from "../../battle/battle-insight";
import { monsterCardName } from "../../shared/resolve-monster-skill-display";
import { partyName } from "../../shared/hero-name";
import { lookupResolveCardRule } from "../../shared/card-rule-catalog";
import type { TableAction } from "../../dungeon-sandbox/store";

export type Cue = "hit" | "glass" | "card" | "coin" | "step" | "omen";
export type Moment = {
  title: string;
  detail: string;
  sound: Cue;
  hero?: string;
  boss?: string;
  item?: string;
  tone?: "danger" | "reward" | "rest";
  major?: boolean;
};
const signed = (n: number) => (n > 0 ? "+" + n : String(n));
export function virtueResults(game: GameState, events: readonly GameEvent[]) {
  const rolls = events.find((e) => e.hamletRolls)?.hamletRolls;
  return rolls
    ?.filter((r) => r.cardId)
    .map(
      (r) =>
        partyName(game, r.heroId) +
        " " +
        r.roll +
        " 点 · " +
        (lookupResolveCardRule(r.cardId!)?.name ?? "美德") +
        " · 翻红",
    )
    .join("、");
}
export function tableMoment(game: GameState, action: TableAction | undefined): Moment | undefined {
  const b = game.battle,
    d = game.dungeon;
  if (!action || !d || action.kind === "undo") return;
  const label = (id: string) => partyName(game, id);
  const turn = b?.encounter?.turn;
  const ended = turn?.type === "finished" || turn?.type === "halted";
  const victory = turn?.type === "finished" && turn.outcome === "victory";
  const end = (): Moment => ({
    title: victory ? "战斗胜利" : turn?.type === "halted" ? "战斗中止" : "撤退",
    detail:
      "第 " +
      b!.encounter!.round +
      " 轮 · 击败 " +
      b!.entities.filter((u) => u.side === "monster" && u.dead && !u.untargetable).length +
      " 名敌人 · 请核对战果",
    sound: victory ? "coin" : "omen",
    tone: victory ? "reward" : "danger",
    major: true,
  });
  // 预演时让玩家核对预计结果，战果只在正式确认后公布。
  if (action.kind === "commit") return ended ? end() : undefined;
  const { events, before, command } = action;
  const prior = before.dungeon;
  if (!prior) return;
  const loss = events.find(
    (e) => (e.type === "heroHealthResolved" && e.resolution.deathblow) || e.type === "heartAttack",
  );
  if (loss && "entityId" in loss)
    return {
      title: label(loss.entityId) + " · 阵亡",
      detail: playerEvent(game, loss),
      hero: loss.entityId,
      tone: "danger",
      sound: "omen",
      major: true,
    };
  const gate = events.find(
    (e) =>
      e.type === "heroHealthResolved" &&
      (e.resolution.enteredDeathDoor || e.resolution.leftDeathDoor || e.resolution.face),
  );
  if (gate?.type === "heroHealthResolved") {
    const left = gate.resolution.leftDeathDoor;
    return {
      title:
        label(gate.entityId) +
        " · " +
        (left ? "脱离死门" : gate.resolution.face ? "死门幸存" : "进入死亡之门"),
      detail: playerEvent(game, gate),
      hero: gate.entityId,
      tone: left ? "reward" : "danger",
      sound: left ? "glass" : "omen",
      major: true,
    };
  }
  const resolve = events.find((e) => e.type === "resolveTested");
  if (resolve?.type === "resolveTested") {
    const card = lookupResolveCardRule(resolve.cardId);
    return {
      title: (card?.role === "virtue" ? "美德" : "苦难") + " · " + (card?.name ?? "意志检定"),
      detail: playerEvent(game, resolve),
      hero: resolve.entityId,
      tone: card?.role === "virtue" ? "reward" : "danger",
      sound: card?.role === "virtue" ? "glass" : "omen",
      major: true,
    };
  }
  if (ended && action.kind === "live" && before.battle?.encounter?.turn.type !== turn.type)
    return end();
  if (
    b?.encounter &&
    !before.battle?.encounter &&
    !events.some((e) => e.type === "dungeonUpdated" && e.report?.kind === "formDeployed")
  ) {
    const boss = bossVitals(b).find((v) => !v.entity.dead);
    if (boss && boss.entity.monsterCardId) {
      const card = boss.entity.monsterCardId;
      return {
        title: monsterCardName(card, b.monsters),
        boss: boss.entity.id,
        detail: "首领登场 · " + (b.roomName ?? "") + " · 生命 " + boss.text,
        tone: "danger",
        sound: "omen",
        major: true,
      };
    }
  }
  if (
    b?.encounter?.round === 4 &&
    events.some((e) => e.type === "roundStarted") &&
    encounterForcesRetreatAfterRound(game, 4)
  )
    return {
      title: "最后一轮",
      detail: "第 4 轮结束仍有怪物时，将被迫撤退",
      sound: "omen",
      tone: "danger",
      major: true,
    };
  const report = events.flatMap((e) => (e.type === "dungeonUpdated" && e.report ? [e.report] : []));
  for (const r of report) {
    if (r.kind === "formDeployed")
      return {
        title: "新形态 · " + r.ordinal + " / " + r.total,
        detail: monsterCardName(r.cardId, b?.monsters) + " · 部署 " + r.monsterCount + " 名敌人",
        tone: "danger",
        sound: "omen",
        major: true,
      };
    if (r.kind === "bossRoom")
      return {
        title: r.boss,
        detail: r.room + " · 准备部署",
        sound: "omen",
        tone: "danger",
        major: true,
      };
    if (r.kind === "bossSkill")
      return {
        title: r.boss,
        detail: r.skill + (r.targetId ? " → " + label(r.targetId) : ""),
        sound: "hit",
        tone: "danger",
      };
    if (r.kind === "upgrade")
      return {
        title: buildingLabels[r.building] + " " + ["I", "II", "III"][r.level - 1] + " · 建筑升级",
        detail:
          "金币 −" +
          r.cost +
          " · " +
          (buildingBenefit(r.building, r.level - 1) ?? "现有 " + r.balance + " 金"),
        tone: "reward",
        sound: "coin",
      };
  }
  if (command.type === "finishReturnToHamlet" && d.hamletReturn?.phase === "complete") {
    const count = prior.explorationSetup?.provisions.length ?? 0;
    return {
      title: "回村结算 · " + d.gold + " 金",
      detail: count + " 份补给已兑换 · 金币 " + prior.gold + " → " + d.gold,
      sound: "coin",
      tone: "reward",
    };
  }
  if (!prior.rest?.used && d.rest?.used) {
    const results = d.heroes.flatMap((h) => {
      const p = prior.heroes.find((v) => v.id === h.id);
      if (!p) return [];
      const life = (p.wounds ?? 0) - (h.wounds ?? 0),
        stress = h.stress - p.stress;
      return life || stress
        ? [
            label(h.id) +
              " " +
              [life && "生命 " + signed(life), stress && "压力 " + signed(stress)]
                .filter(Boolean)
                .join(" "),
          ]
        : [];
    });
    return {
      title: "营火休息 · 柴火已使用",
      detail: results.join("　") || "本次生命和压力未变化",
      tone: "rest",
      sound: "glass",
    };
  }
  if (command.type === "drawHamletEvent") {
    const card = currentHamletEvent(game);
    const winners = virtueResults(game, events);
    return {
      title: card?.name ?? "村庄事件",
      detail:
        winners ??
        events
          .map((e) => playerEvent(game, e))
          .filter(Boolean)
          .join(" · "),
      tone: winners ? "reward" : "rest",
      sound: "card",
    };
  }
  const gained = d.heroes.find(
    (h) =>
      !h.dead && h.level && (prior.heroes.find((x) => x.id === h.id)?.level ?? h.level) < h.level,
  );
  if (gained)
    return {
      title: label(gained.id) + " · 升至 " + gained.level + " 级",
      detail: "生命上限 " + gained.life + " · 查看英雄档案",
      hero: gained.id,
      tone: "reward",
      sound: "glass",
    };
  if (command.type === "visitBlacksmith") {
    const h = d.heroes.find((v) => v.id === command.actorId);
    const upgrade = h?.nextQuestSkillUpgrades?.find((v) => v.originalSkillId === command.skillId);
    const card = d.battleCatalog?.skills.find((c) => c.id === upgrade?.temporarySkillId);
    if (card && h)
      return {
        title: card.name + " " + ["I", "II", "III"][card.level - 1] + " · 强化",
        detail: label(h.id) + " · 仅下次任务 · 金币 " + prior.gold + " → " + d.gold,
        hero: h.id,
        tone: "reward",
        sound: "coin",
      };
  }
  const pool = b?.trinkets ?? d.trinkets,
    old = before.battle?.trinkets ?? prior.trinkets;
  const item = pool?.held.find(
    (t) =>
      !old?.held.some((p) => p.heroId === t.heroId && p.cardId === t.cardId && p.face === t.face),
  );
  if (item && old) {
    const priorItem = old.held.find((p) => p.cardId === item.cardId);
    const verb =
      priorItem?.heroId === item.heroId
        ? item.face === "upright"
          ? "翻回正面"
          : "翻至倒置面"
        : "装备";
    return {
      title: pool!.cards.find((c) => c.id === item.cardId)?.name ?? "饰品",
      item: item.cardId,
      hero: item.heroId,
      detail: label(item.heroId) + " · " + verb,
      sound: "card",
      tone: "reward",
    };
  }
  const loot = events.find((e) => e.type === "lootResolved" || e.type === "lootRevealed");
  if (loot)
    return {
      title: loot.type === "lootResolved" ? "战利品入账" : "打开宝箱",
      detail: playerEvent(game, loot),
      sound: "coin",
      tone: "reward",
    };
  if (!b && prior.position !== d.position && prior.layout.id === d.layout.id) {
    const site = d.rooms.find((r) => r.id === d.position && r.revealed);
    return {
      title: "抵达 " + d.position + (site ? " · " + roomKindLabels[site.kind] : ""),
      detail: prior.position + " → " + d.position + (site?.cleared ? " · 房间已清理" : ""),
      sound: "step",
    };
  }
  if (command.type === "rollHamletCaretaker")
    return {
      title: "看守人 · 第 " + d.hamlet?.day + " 天",
      detail: events.map((e) => playerEvent(game, e)).join(" · "),
      sound: "step",
    };
}
