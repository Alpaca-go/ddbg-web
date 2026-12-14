import { expect, it } from "vitest";
import { createCoreDungeonQuest } from "../../../src/shared/dungeon/dungeon-quest-entry";
import type { CoreQuestSources } from "../../../src/shared/dungeon/dungeon-quest-entry";
import { createQuestSave, loadQuestSave } from "../../../src/shared/quest/quest-save";
import { coreParty, coreQuestSources } from "../../helpers/core-quest";
import type { QuestStart } from "../../../../data/src/shared/quest-save";
import type { GameState } from "../../../src/shared/core/command";

const previousTerm = "\u67af\u840e";
function withLegacyMonsterMeaning(sources: CoreQuestSources, text: string): CoreQuestSources {
  return {
    ...sources,
    catalog: {
      ...sources.catalog,
      monsters: sources.catalog.monsters.map((card, index) =>
        index === 0
          ? {
              ...card,
              resistances: [
                ...(card.resistances ?? []),
                { key: "blight", naming: "confirmed", meaning_zh: text },
              ],
            }
          : card,
      ) as CoreQuestSources["catalog"]["monsters"],
    },
  };
}
function remapMeanings(value: unknown, from: string, to: string): unknown {
  if (Array.isArray(value)) return value.map((item) => remapMeanings(item, from, to));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, field]) => [
        key,
        key === "meaning_zh" && typeof field === "string"
          ? field.replaceAll(from, to)
          : remapMeanings(field, from, to),
      ]),
    );
  return value;
}
const start: QuestStart = {
  seed: 1,
  questId: "quest:p001",
  mode: "radiant",
  party: coreParty.map((hero) => ({ ...hero, skillIds: [...hero.skillIds] })),
};
const currentV1Sources = withLegacyMonsterMeaning(coreQuestSources, "腐蚀");
function oldSave() {
  const sources = withLegacyMonsterMeaning(coreQuestSources, previousTerm);
  const game = createCoreDungeonQuest(start.seed, start.questId, start.mode, start.party, sources);
  const v2 = createQuestSave(start, [], game, sources);
  const rest = { ...v2 } as Record<string, unknown>;
  delete rest.stateDigest;
  const save = {
    ...rest,
    version: 1 as const,
    snapshot: JSON.parse(JSON.stringify(game)),
  };
  expect(JSON.stringify(save.snapshot)).toContain(previousTerm);
  return save;
}

it("旧中文图标说明存档可在新译名目录中严格回放", () => {
  const loaded = loadQuestSave(oldSave(), currentV1Sources);
  expect(loaded.game).toEqual(
    createCoreDungeonQuest(start.seed, start.questId, start.mode, start.party, currentV1Sources),
  );
  expect(JSON.stringify(loaded.game)).not.toContain(previousTerm);
});

it("只兼容指定译名，不放宽任意说明文字或种子的篡改校验", () => {
  const save = oldSave();
  const badText = remapMeanings(save.snapshot, previousTerm, "被篡改的说明");
  expect(() => loadQuestSave({ ...save, snapshot: badText }, currentV1Sources)).toThrow(/不一致/);
  const snapshot = save.snapshot as unknown as GameState;
  expect(() =>
    loadQuestSave(
      { ...save, snapshot: { ...snapshot, seed: (snapshot.seed + 1) >>> 0 } },
      currentV1Sources,
    ),
  ).toThrow(/不一致/);
});
