import { drumsOfDoomQuest } from "../../../../data/src/warrens/quests/p015-drums-of-doom";
import type { BattleEntity } from "../../shared/battle/battle";
import type { ApplyResult } from "../../shared/core/command";
import { statusProjection, type StatusStack } from "../../shared/core/status";
import type { DungeonState } from "../../shared/dungeon/dungeon";
import { WARRENS_LEVEL_ONE_MONSTER_INSTANCES } from "../monsters/monster-pool";
import { warrensLevelThreeLair } from "./higher-lair";

export const drumsOfDoomSpawn = WARRENS_LEVEL_ONE_MONSTER_INSTANCES.find(
  ({ cardId }) => cardId === drumsOfDoomQuest.lairMonsterCardId,
)!;

export function drumsOfDoomLair(d: DungeonState | undefined) {
  return warrensLevelThreeLair(d, drumsOfDoomQuest.id);
}

const stancePriority = ["aggressive", "defensive", "ranged", "support"];
const questGuard: StatusStack & { readonly source: string } = {
  kind: "guard",
  remaining: drumsOfDoomQuest.guardDuration,
  source: drumsOfDoomQuest.id,
};

function addStacks(entity: BattleEntity, extra: readonly StatusStack[]): BattleEntity {
  const stacks = [...(entity.statusStacks ?? []), ...extra];
  return { ...entity, statusStacks: stacks, ...statusProjection(stacks, entity.innateProtection) };
}

export function startDrumsOfDoom(result: ApplyResult): ApplyResult {
  const { dungeon, battle } = result.state;
  if (!battle || !dungeon || !drumsOfDoomLair(dungeon)) return result;
  const monsters = dungeon.monsterPool?.active?.monsters ?? [];
  const drummer = monsters.findIndex(
    ({ instanceId }) => instanceId === drumsOfDoomSpawn.instanceId,
  );
  const recipient = drummer < 0 ? undefined : monsters[drummer + 1];
  if (!recipient) return result;
  return {
    state: {
      ...result.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) =>
          entity.id === recipient.instanceId ? addStacks(entity, [questGuard]) : entity,
        ),
      },
    },
    events: [
      ...result.events,
      { type: "dungeonUpdated", message: "Drums of Doom：鼓手之后首个部署的怪物获得 Guard 4t" },
    ],
  };
}

export function activateDrumsOfDoom(result: ApplyResult, actorId: string): ApplyResult {
  const { dungeon, battle } = result.state;
  if (
    !battle ||
    !drumsOfDoomLair(dungeon) ||
    !battle.entities.some(
      ({ id, monsterCardId, dead }) =>
        id === actorId && monsterCardId === drumsOfDoomQuest.lairMonsterCardId && !dead,
    )
  )
    return result;
  const buffs = Array.from({ length: drumsOfDoomQuest.buffStacks }, (): StatusStack => ({
    kind: "buff",
    remaining: drumsOfDoomQuest.buffDuration,
  }));
  return {
    state: {
      ...result.state,
      battle: {
        ...battle,
        entities: battle.entities.map((entity) =>
          entity.side === "monster" && !entity.dead ? addStacks(entity, buffs) : entity,
        ),
      },
    },
    events: [
      ...result.events,
      { type: "dungeonUpdated", message: "Drums of Doom：所有存活怪物获得两堆 Buff 2t" },
    ],
  };
}

export function transferDrumsOfDoomGuard(
  result: ApplyResult,
  casualties: readonly string[],
): ApplyResult {
  const { dungeon, battle } = result.state;
  if (!battle || !drumsOfDoomLair(dungeon)) return result;
  const guard = battle.entities
    .filter(({ id, dead, side }) => side === "monster" && dead && casualties.includes(id))
    .flatMap(({ statusStacks }) => statusStacks ?? [])
    .find(
      (stack) =>
        stack.kind === "guard" && "source" in stack && stack.source === drumsOfDoomQuest.id,
    );
  if (!guard) return result;
  const recipient = stancePriority
    .map((stance) =>
      battle.entities.find(
        (entity) => entity.side === "monster" && !entity.dead && entity.stance === stance,
      ),
    )
    .find((entity) => entity !== undefined);
  const entities = battle.entities.map((entity) => {
    if (entity.id === recipient?.id) return addStacks(entity, [guard]);
    const stacks = entity.statusStacks;
    if (!stacks?.includes(guard)) return entity;
    const remaining = stacks.filter((stack) => stack !== guard);
    return {
      ...entity,
      statusStacks: remaining,
      ...statusProjection(remaining, entity.innateProtection),
    };
  });
  return {
    state: { ...result.state, battle: { ...battle, entities } },
    events: recipient
      ? [
          ...result.events,
          {
            type: "dungeonUpdated",
            message: `Drums of Doom：将剩余 Guard ${guard.remaining}t 转给 ${recipient.id}`,
          },
        ]
      : result.events,
  };
}
