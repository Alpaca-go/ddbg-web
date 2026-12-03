import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildCoveHigherMonsterInstances,
  coveHigherMonsterInstancesSchema,
} from "../../../src/cove/monsters/monster-pool";

const root = new URL("../../../", import.meta.url);
const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(file, root), "utf8")) as unknown;

const higher = () => ({
  mediumHigher: read("normalized/extension/cove/monster_medium_higher.json"),
  largeHigher: read("normalized/extension/cove/monster_large_higher.json"),
});

describe("Cove II／III 当地实体目录", () => {
  it.each([2, 3] as const)("%i 级实例与印刷页、部署一致", (level) => {
    const instances = buildCoveHigherMonsterInstances(
      level,
      higher().mediumHigher,
      higher().largeHigher,
    );
    expect(coveHigherMonsterInstancesSchema(level).parse(instances)).toEqual(instances);
    expect(instances.every((entry) => entry.combatReady === (level === 2))).toBe(true);
    if (level === 2) {
      expect(instances).toHaveLength(2);
      expect(instances.map((entry) => entry.instanceId)).toEqual([
        "monster-deck:cove:p018",
        "monster-deck:cove:p019",
      ]);
      expect(instances.map((entry) => entry.cardId)).toEqual([
        "monster_large:cove:p001",
        "monster_large:cove:p002",
      ]);
    } else {
      expect(instances).toHaveLength(3);
      expect(instances.every((entry) => entry.cardId === "monster_medium:cove:p020")).toBe(true);
      expect(instances.every((entry) => entry.edge === "back")).toBe(true);
    }
  });

  it("来源或目录篡改时拒绝", () => {
    const broken = higher();
    const medium = structuredClone(broken.mediumHigher) as { cards: unknown[] };
    medium.cards.pop();
    expect(() => buildCoveHigherMonsterInstances(2, medium, broken.largeHigher)).toThrow();
  });
});
