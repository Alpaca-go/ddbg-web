import {
  BARRICADES,
  POISONOUS_WATERS,
  TEMPLARS_SPIKES,
  readActiveCoveRoomEffect,
  readPutridSewerageEntryRule,
  wealdStygianEffect,
  type GameState,
  type BattleState,
} from "@ddbg/engine";
type Area = BattleState["areas"][number];
export type Terrain = {
  entry?: string;
  landing?: string;
  end?: string;
  standing?: string;
  benefit?: string;
};
export function areaTerrain(game: GameState, a: Area): Terrain {
  const d = game.dungeon,
    active = d?.roomCards?.active,
    b = game.battle;
  const t: Terrain = {};
  const add = (timing: keyof Terrain, text: string) => {
    t[timing] = [t[timing], text].filter(Boolean).join(" · ");
  };
  if (a.templarsSpikes)
    add(
      "landing",
      `尖刺 · 伤害 ${TEMPLARS_SPIKES.damage}，存活后流血 ${TEMPLARS_SPIKES.bleed.amount} × ${TEMPLARS_SPIKES.bleed.duration} 回合`,
    );
  if (a.poisonousRoots) {
    const effect = wealdStygianEffect(d, "poisonousRoots");
    const rule = effect?.kind === "poisonousRoots" ? effect : undefined;
    add("end", `毒根 · 腐蚀 ${rule?.blight ?? 2} × ${rule?.duration ?? 2} 回合`);
  }
  if (a.teleporter) add("entry", "传送区 · 压力 +" + (a.teleporterStress ?? 1));
  if (a.circleOfPower) add("benefit", "怪物在此结束回合，治疗 " + (a.circleOfPowerHeal ?? 4));
  if (a.riteOfTheChosen)
    add(
      "end",
      "怪物在此结束回合，全体怪物治疗 5" + (a.riteOfTheChosenStygian ? " · 英雄受压与伤口" : ""),
    );
  if (a.eldritchPower)
    add("end", "怪物在此结束回合，所有英雄受 " + (a.eldritchPowerDamage ?? 5) + " 伤害");
  if (a.hideAndHeal) add("benefit", "本区无怪物时可治疗，查看房间与任务");
  if (a.lootTheChest) add("benefit", "可互动宝箱 · 查看房间与任务");
  if (a.spikedPit) add("end", "尖刺坑 · 伤害 3，流血 1 × 3 回合，被推拉至此也会触发");
  if (a.endTurnStress && a.endTurnStress > 0) add("end", "压力 +" + a.endTurnStress);
  if (a.endTurnStress === -1) add("benefit", "结束回合时压力 −1");
  if (a.endTurnHeal)
    add(
      "benefit",
      "结束回合时治疗 " + a.endTurnHeal + (a.endTurnHealPerHeroLevel ? " × 英雄等级" : ""),
    );
  if (a.staringEyes) add("end", "凝视 · 压力 +" + (a.staringEyesStress ?? 2));
  if (a.evilGaze && !b?.evilEyeDestroyed)
    add("end", "邪眼 · 获得负面怪癖" + (a.evilGazeDisease ? "，存活后结算疾病" : ""));
  if (a.feelingThePresence)
    add(
      "end",
      "压力 +" +
        (a.feelingThePresenceStressPerNegativeQuirk ?? 1) +
        "×负面怪癖数，存活后治疗正面怪癖数×英雄等级",
    );
  if (a.toxicVapors) add("standing", "毒雾 · 精准 −3");
  if (a.endTurnToxicBlight)
    add("end", `腐蚀 ${a.endTurnToxicBlight.amount} × ${a.endTurnToxicBlight.duration} 回合`);
  if (a.healingForbidden) add("standing", "不能治疗或被治疗");
  if (a.endTurnWoundsPerHeroLevel) add("end", `伤口 +${a.endTurnWoundsPerHeroLevel} × 英雄等级`);
  if (a.monsterAttackAccuracyBonus)
    add("standing", "怪物攻击本区英雄时精准 +" + a.monsterAttackAccuracyBonus);
  if (a.shamblerAltar) add("benefit", "祭坛 · 查看房间交互");
  if (a.coveEcho) add("standing", "回声 · 英雄受到的治疗或增益也会给予存活怪物");
  if (a.coveSharpStones) add("end", "尖石 · 伤害、流血与腐蚀，被推拉至此也会触发");
  if (a.coveSeaWaters) {
    const effect = readActiveCoveRoomEffect(d);
    add(
      "standing",
      "海水 · 速度 −1（最低 1）" +
        (effect?.kind === "seaRites" && effect.seaAccPenalty
          ? "，精准 " + effect.seaAccPenalty
          : ""),
    );
  }
  if (a.coveDeepPoolStress) add("standing", "深水池 · 回合开始压力 +" + a.coveDeepPoolStress);
  if (a.poolOfRebirth && a.poolOfRebirth !== true)
    add(
      "end",
      "每个负面怪癖压力 +" +
        a.poolOfRebirth.stressPerNegativeQuirk +
        "，存活后每个治疗 " +
        a.poolOfRebirth.healPerNegativeQuirk,
    );
  if (a.coveCursedIdol) add("end", "诅咒神像 · 获得负面怪癖");
  if (a.warrensToxicSewage || a.warrensBlightedWater) add("end", "污水 · 腐蚀");
  if (a.warrensInfectiousMucus) add("end", "感染黏液 · 有补给时弃 1 份");
  if (a.warrensCorruptingAura) add("end", "腐化光环 · 负面怪癖风险");
  if ((!b || b.warrensMechanics) && d?.contentPacks?.includes("warrens")) {
    const level = d.explorationSetup?.dungeonLevel;
    const sewer = a.warrensPutridSewerage && readPutridSewerageEntryRule(d);
    if (sewer) {
      const damage =
        "enterDamagePerLevel" in sewer
          ? level
            ? level * sewer.enterDamagePerLevel
            : "随地牢等级变化"
          : sewer.enterDamage;
      add(
        "entry",
        `污水 · 伤害 ${damage}，腐蚀 ${sewer.enterBlightStacks} × ${sewer.enterBlightDuration} 回合`,
      );
    }
    if (d.bossExpeditionRegion === "warrens") {
      if (
        active?.cardId === POISONOUS_WATERS.roomId &&
        active.tileId === POISONOUS_WATERS.tileId &&
        POISONOUS_WATERS.areaIds.some((id) => id === a.id)
      )
        add(
          "entry",
          `毒水 · 腐蚀 ${POISONOUS_WATERS.blightStacks} × ${POISONOUS_WATERS.blightDuration} 回合`,
        );
      if (
        active?.cardId === BARRICADES.roomId &&
        active.tileId === BARRICADES.tileId &&
        a.id === BARRICADES.areaId &&
        level
      )
        add("entry", "路障 · 伤口 +" + BARRICADES.woundsPerDungeonLevel * level);
    }
  }
  return t;
}
export function terrainNotes(t: Terrain) {
  return [
    t.entry && "进入或经过 · " + t.entry,
    t.landing && "移动结束或被推拉至此 · " + t.landing,
    t.standing && "站立 · " + t.standing,
    t.end && "结束回合 · " + t.end,
  ].filter(Boolean);
}
export function routeWarnings(game: GameState, steps: readonly string[], start: string) {
  const b = game.battle!,
    notes: string[] = [];
  for (const id of steps) {
    const a = b.areas.find((a) => a.id === id);
    const enter = a && areaTerrain(game, a).entry;
    if (enter) notes.push(id + " 进入 · " + enter);
  }
  const dest = b.areas.find((a) => a.id === (steps.at(-1) ?? start));
  if (dest) {
    const t = areaTerrain(game, dest);
    if (steps.length && t.landing) notes.push(dest.id + " 落点 · " + t.landing);
    if (t.standing) notes.push(dest.id + " · " + t.standing);
    if (t.end) notes.push(dest.id + " 若在此结束回合 · " + t.end);
    const turn = b.encounter?.turn;
    const hero = turn?.type === "hero" ? b.entities.find((e) => e.id === turn.actorId) : undefined;
    if (dest.feelingThePresence && hero) {
      const quirks = (hero.quirkIds ?? []).map((id) =>
        (b.conditions ?? game.dungeon?.conditions)?.quirks.find((q) => q.id === id),
      );
      if (quirks.every(Boolean)) {
        const stress =
          quirks.filter((q) => q?.polarity === "negative").length *
          (dest.feelingThePresenceStressPerNegativeQuirk ?? 1);
        const heal =
          quirks.filter((q) => q?.polarity === "positive").length * (hero.heroLevel ?? 1);
        notes.push("本人基础效果 · 压力 +" + stress + "，存活后治疗 " + heal + "（未计修正）");
      }
    }
    if (t.benefit) notes.push(dest.id + " · " + t.benefit);
  }
  return notes;
}
