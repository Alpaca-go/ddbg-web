import { isDeepStrictEqual } from "node:util";
import { expect, it } from "vitest";
import { upgradeLegacyCatalogRules } from "../../../src/shared/quest/legacy-catalog-rules";

it.each([
  ["necromancer-summon:1", "召唤区域已满：选择角色与最近可用区域", "R-034"],
  ["pounder-reinforcements:1", "增援区域已满：选择角色与最近可用区域", "R-034"],
  ["collector-summon:1:vestal", "Collect All · vestal：选择挤占角色与最近可用区域", "R-034"],
  ["hamlet-haunted:1", "Haunted Graveyard：从并列最低点数的英雄中选择一名首日墓地守卫", "R-125"],
])("只替换与回放完全相符的 Boss 待选提示 %s", (id, prompt, previousReference) => {
  const choice = { id, actorId: "hero-0", prompt, options: [{ id: "A", label: "A" }] };
  const snapshot = (pending: typeof choice) =>
    id.startsWith("hamlet-haunted:")
      ? { dungeon: { pending } }
      : { battle: { pending: { choice: pending } } };
  const current = snapshot(choice);
  const older = { ...choice, prompt: choice.prompt + "（" + previousReference + "）" };
  expect(upgradeLegacyCatalogRules(snapshot(older), current, isDeepStrictEqual, false)).toEqual(
    current,
  );
  for (const invalid of [
    { ...older, actorId: "hero-1" },
    { ...older, options: [{ id: "B", label: "B" }] },
    { ...older, prompt: older.prompt + "!" },
    { ...older, id: "unrelated:1" },
  ]) {
    const unchanged = snapshot(invalid);
    expect(upgradeLegacyCatalogRules(unchanged, current, isDeepStrictEqual, false)).toEqual(
      unchanged,
    );
  }
});
