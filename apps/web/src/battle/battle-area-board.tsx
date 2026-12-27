import type { BattleState, PendingChoice } from "@ddbg/engine";
import { BattleAreaCell } from "../card-art/battle/battle-area-tile";
import { BattleRoomTileBoard } from "../card-art/battle/battle-room-tile-board";
import { BattleStanceTrack } from "./battle-stance-track";

export function BattleAreaBoard({
  battle,
  tileName,
  roomTileId,
  formal,
  actorId,
  actorAreaId,
  pending,
  pendingArea,
  collectorLootPending,
  entityName,
  onSelectEntity,
}: {
  readonly battle: BattleState;
  readonly tileName: string;
  readonly roomTileId: string | undefined;
  readonly formal: boolean;
  readonly actorId: string | undefined;
  readonly actorAreaId: string | undefined;
  readonly pending: PendingChoice | null | undefined;
  readonly pendingArea: boolean;
  readonly collectorLootPending: boolean;
  readonly entityName: (id: string) => string;
  readonly onSelectEntity?: ((side: "hero" | "monster", entityId: string) => void) | undefined;
}) {
  return (
    <section className="panel board" aria-label="区域板">
      <h2>
        {battle.roomName ?? tileName} <small>区域邻接视图</small>
      </h2>
      <p className="muted">移动请按各区域列出的连接判断相邻关系。</p>
      {formal && (
        <BattleStanceTrack
          battle={battle}
          entityName={entityName}
          actorId={actorId}
          compactSide="monster"
          onSelectEntity={onSelectEntity}
        />
      )}
      <BattleRoomTileBoard
        inspectable={formal}
        {...(roomTileId ? { roomTileId } : {})}
        tileLabel={battle.roomName ?? tileName}
      >
        {battle.areas.map((area) => {
          const occupants = battle.entities.filter((e) => !e.dead && e.areaId === area.id);
          const count = occupants.reduce(
            (sum, e) => sum + (e.side === "hero" ? 1 : e.stanceSlots!),
            0,
          );
          return (
            <BattleAreaCell
              key={area.id}
              areaId={area.id}
              active={actorAreaId === area.id}
              choice={!!pendingArea && !!pending?.options.some((option) => option.id === area.id)}
              testId={`area-${area.id}`}
            >
              <div className="area-heading">
                <strong>{area.id}</strong>
                <span>
                  {count}/{area.capacity} 格{area.elevation === "high" ? " · 高地" : ""}
                </span>
              </div>
              <p className="connections">连接：{area.adjacent.join(" · ") || "无"}</p>
              {(area.endTurnStress === 1 || area.endTurnStress === 2) && (
                <p className="muted">
                  {area.endTurnStressName ?? "Cornered"}：英雄结束回合压力 +{area.endTurnStress}
                </p>
              )}
              {area.endTurnStress === -1 && (
                <p className="muted">
                  {area.endTurnStressName ?? "Beacon of Light"}：英雄结束回合恢复 1 压力
                </p>
              )}
              {area.monsterAttackAccuracyBonus && (
                <p className="muted">Drowning Waters：怪物攻击本区英雄时命中 +1</p>
              )}
              {area.healingForbidden && (
                <p className="muted">
                  Unholy Aura：英雄不能治疗或被治疗
                  {area.endTurnWoundsPerHeroLevel &&
                    `，结束回合承受 ${area.endTurnWoundsPerHeroLevel} × 英雄等级个伤口`}
                </p>
              )}
              {area.poolOfRebirth && area.poolOfRebirth !== true && (
                <p className="muted">
                  Pool of Rebirth：英雄结束回合，每个负面怪癖承受压力 +
                  {area.poolOfRebirth.stressPerNegativeQuirk}，存活后治疗{" "}
                  {area.poolOfRebirth.healPerNegativeQuirk}。
                </p>
              )}
              {area.ancestorGlory && (
                <p>
                  Ancestor’s Glory：站立英雄免疫并移除 Blight／Bleed／Debuff／Stun／Mark，免疫目标
                  Shuffle；技能的自身效果无视这项免疫。
                </p>
              )}
              {area.endTurnAncestorCleanse && (
                <p>Ancestor’s Glory：英雄结束回合移除腐蚀、流血、减益、眩晕与标记。</p>
              )}
              {area.feelingThePresence && (
                <p>
                  Feeling the Presence：英雄结束回合先压力 +
                  {area.feelingThePresenceStressPerNegativeQuirk ?? 1} × 负面怪癖数，存活再治疗 HL ×
                  正面怪癖数。
                </p>
              )}
              {area.spikedPit && (
                <p>
                  Spiked Pit：{area.spikedPitHeroesOnly ? "仅英雄。" : ""}
                  Shuffle实际落点或结束回合站立时，伤害3 → Bleed 1·3t；先坑后Vertigo。
                </p>
              )}
              {area.invokerGoal && (
                <p>The Invokers：本轮最后一只可行动怪物改为向本区移动，替代整个第2步。</p>
              )}
              {area.invokingAbyss && (
                <p>
                  Invoking Abyss：轮末本区有存活怪物时，全体存活英雄各压力+
                  {area.invokingAbyssStress ?? 2}。
                </p>
              )}
              {area.lootTheChest && (
                <p>
                  Loot the Chest：花 2 行动
                  {area.lootTheChestStress ? `并承受压力 +${area.lootTheChestStress}` : ""}，抽 1
                  张饰品，每场一次。
                </p>
              )}
              {area.hideAndHeal && (
                <p>
                  Hide and Heal：本区无怪物时，花 1 行动、压力 +{area.hideAndHealStress ?? 2}
                  ，存活后移除全部伤口。
                </p>
              )}
              {area.riteOfTheChosen && (
                <p>
                  Rite of the Chosen：怪物在此结束回合，全体怪物治疗 5。
                  {area.riteOfTheChosenStygian
                    ? `英雄各承受压力 +${area.riteOfTheChosenStygian.stress}，每个负面怪癖另承受 ${area.riteOfTheChosenStygian.woundsPerNegativeQuirk} 个伤口。`
                    : "英雄各承受压力 +1，并按自身负面怪癖数追加压力。"}
                </p>
              )}
              {area.evilGaze && (
                <p>
                  {battle.evilEyeDestroyed
                    ? "Evil Gaze：眼睛已摧毁，本场不再触发。"
                    : `Evil Gaze：结束回合获得负面怪癖${area.evilGazeDisease ? "，存活后再结算疾病" : ""}。花 2 行动摧毁眼睛，获得正面怪癖并让全体英雄压力 −5。`}
                </p>
              )}
              {area.staringEyes && (
                <p>Staring Eyes：英雄结束回合压力 +{area.staringEyesStress ?? 2}。</p>
              )}
              {area.circleOfPower && (
                <p>Circle of Power：怪物在本区结束回合治疗 {area.circleOfPowerHeal ?? 4}。</p>
              )}
              {area.endTurnHeal === 3 && (
                <p className="muted">
                  Healing Waters：英雄结束回合治疗 3
                  {area.endTurnHealPerHeroLevel ? " × 英雄等级" : ""}
                </p>
              )}
              {area.toxicVapors && (
                <p>
                  Toxic Vapors：区内英雄 Acc −3。
                  {area.endTurnToxicBlight &&
                    `英雄结束回合承受腐蚀 ${area.endTurnToxicBlight.amount}，持续 ${area.endTurnToxicBlight.duration} 回合。`}
                </p>
              )}
              {area.eldritchPower && (
                <p>
                  Eldritch Power：怪物在此结束回合时，每名英雄承受 {area.eldritchPowerDamage ?? 5}{" "}
                  伤害。
                </p>
              )}
              {area.teleporter && (
                <p>Teleporters：英雄移动经过本区，压力 +{area.teleporterStress ?? 1}。</p>
              )}
              {battle.loot?.placed.some((token) => token.areaId === area.id) && (
                <p>
                  宝箱 ×{battle.loot.placed.filter((token) => token.areaId === area.id).length}
                  {collectorLootPending ? "（拾取待确认）" : "：可在同区花一个行动拾取一枚"}
                </p>
              )}
              {battle.vvulfBarrelAreaId === area.id && <span>炸药桶</span>}
              {battle.woodenPews?.some((pew) => pew.areaId === area.id) && (
                <p>
                  木长椅 ×{battle.woodenPews.filter((pew) => pew.areaId === area.id).length}
                  （Wooden Pew）
                </p>
              )}
              <ul className={formal ? "area-occupants area-occupants--cards" : undefined}>
                {occupants.map((e) => (
                  <li key={e.id} className={e.side}>
                    {formal ? (
                      <button
                        type="button"
                        className="area-occupant-card"
                        data-testid={`area-occupant-${e.id}`}
                        aria-label={`区域 ${area.id} · ${entityName(e.id)}`}
                        onClick={() => onSelectEntity?.(e.side, e.id)}
                      >
                        <span className="area-occupant-card__name">{entityName(e.id)}</span>
                      </button>
                    ) : (
                      entityName(e.id)
                    )}
                  </li>
                ))}
              </ul>
            </BattleAreaCell>
          );
        })}
      </BattleRoomTileBoard>
      <BattleStanceTrack
        battle={battle}
        entityName={entityName}
        actorId={actorId}
        {...(formal ? { compactSide: "hero", onSelectEntity } : {})}
      />
    </section>
  );
}
