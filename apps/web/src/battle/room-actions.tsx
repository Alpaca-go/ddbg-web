import { InfectedOakAction } from "./infected-oak-action";
import {
  type GameState,
  type Command,
  readCoveRoomAction,
  readCoveSampleAction,
  readCovePurifySignAction,
  readCoveShipwreckSearchAction,
  readCoveCleanseTaintedTrinketAction,
} from "@ddbg/engine";

export function RoomActions({
  game,
  send,
  frozen,
}: {
  game: GameState;
  send: (command: Command) => void;
  frozen: boolean;
}) {
  const battle = game.battle!;
  const turn = battle.encounter?.turn;
  if (turn?.type !== "hero") return null;
  const actor = battle.entities.find((e) => e.id === turn.actorId)!;
  const actorArea = battle.areas.find((a) => a.id === actor.areaId);
  const room = readCoveRoomAction(game);
  const coveQuestActions = [
    { label: "取水样（2 行动）", action: readCoveSampleAction(game) },
    { label: "净化异界印记（弃置 1 枚药水）", action: readCovePurifySignAction(game) },
    { label: "搜寻沉船（1 行动）", action: readCoveShipwreckSearchAction(game) },
    { label: "净化污染饰品（1 行动）", action: readCoveCleanseTaintedTrinketAction(game) },
  ].flatMap(({ label, action }) => (action ? [{ label, ...action }] : []));
  const altarSection = actor?.areaId === "C" || actor?.areaId === "I" ? actor.areaId : undefined;

  return (
    <div data-action-group="room" className="room-actions">
      {room && (
        <fieldset disabled={frozen || turn.mustMove}>
          <legend>房间交互 · {room.areas.join(" / ")} 区</legend>
          <button type="button" disabled={!!room.disabledReason} onClick={() => send(room.command)}>
            {room.label}
          </button>
          {room.disabledReason && <p className="muted">{room.disabledReason}</p>}
        </fieldset>
      )}
      {battle.coveMechanics &&
        game.dungeon?.roomCards?.active?.tileId === "room_tile:cove:11" &&
        altarSection &&
        battle.areas.some((area) => area.id === altarSection && area.shamblerAltar) && (
          <button
            disabled={frozen || turn.mustMove || turn.actions < 1}
            onClick={() =>
              send({
                type: "useShamblersAltar",
                actorId: actor.id,
                tileSection: altarSection,
              })
            }
          >
            使用 Shambler 祭坛（1 行动，火把 +1）
          </button>
        )}

      {coveQuestActions.length > 0 && (
        <fieldset disabled={frozen}>
          <legend>任务操作</legend>
          {coveQuestActions.map(({ label, command, disabledReason }) => (
            <div key={command.type}>
              <button disabled={!!disabledReason} onClick={() => send(command)}>
                {label}
              </button>
              {disabledReason && <p className="muted">{disabledReason}</p>}
            </div>
          ))}
        </fieldset>
      )}
      <InfectedOakAction game={game} dispatch={send} frozen={frozen} />
      {actorArea?.lootTheChest && (
        <button
          disabled={frozen || turn.mustMove || turn.actions < 2 || battle.lootChestUsed}
          onClick={() => send({ type: "lootTreasureChest", actorId: actor.id })}
        >
          Loot the Chest（2行动
          {actorArea.lootTheChestStress ? `、压力+${actorArea.lootTheChestStress}` : ""}
          ，本场一次）
        </button>
      )}
      {actorArea?.evilGaze && !battle.evilEyeDestroyed && (
        <button
          disabled={frozen || turn.mustMove || turn.actions < 2}
          onClick={() => send({ type: "destroyEvilEye", actorId: actor.id })}
        >
          摧毁眼睛（2行动，正面怪癖、全体压力−5）
        </button>
      )}
      {actorArea?.warrensTrashSearchAction && (
        <button
          disabled={frozen || turn.mustMove || turn.actions < 1}
          onClick={() => send({ type: "warrensTrashSearch", actorId: actor.id })}
        >
          Trash Search
        </button>
      )}
      {actorArea?.warrensShiniesAction && (
        <button
          disabled={frozen || turn.mustMove || turn.actions < 1}
          onClick={() => send({ type: "warrensShinies", actorId: actor.id })}
        >
          Shinies
        </button>
      )}
      {actorArea?.eldritchVaultTrinkets && (
        <button
          disabled={frozen || turn.mustMove || turn.actions < 2}
          onClick={() => send({ type: "eldritchVault", actorId: actor.id })}
        >
          Eldritch Vault（2 行动，按在场英雄数支付压力并抽 III 级饰品）
        </button>
      )}
      {actorArea?.hallOfAscension && (
        <button
          disabled={frozen || turn.mustMove || turn.actions < 2}
          onClick={() => send({ type: "hallAscension", actorId: actor.id })}
        >
          升华（2行动、压力+
          {actorArea.hallOfAscensionStress ?? 3}
          ，另付XP/金币）
        </button>
      )}
      {actorArea?.hideAndHeal && (
        <button
          disabled={
            frozen ||
            turn.mustMove ||
            turn.actions < 1 ||
            actorArea.healingForbidden ||
            battle.entities.some(
              (e) => e.side === "monster" && !e.dead && e.areaId === actor.areaId,
            )
          }
          onClick={() => send({ type: "hideAndHeal", actorId: actor.id })}
        >
          Hide and Heal（1行动，压力+
          {actorArea.hideAndHealStress ?? 2}）
        </button>
      )}
    </div>
  );
}
