import { expect, it } from "vitest";
import dictionary from "../../../dictionary/icon-dictionary-v1.8.json";
import mediumParsed from "../../../extract/extension/weald/parsed/monster_medium.json";
import mediumRaw from "../../../extract/extension/weald/raw/monster_medium.json";
import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { monsterMediumCardSchema } from "../../../src/shared/extract/parsed";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { createIconLookup } from "../../../src/shared/icons";
import { CRONE_CARD_ID } from "../../../src/weald/monsters/p015-crone";
import { verifyCronePrint } from "../../../src/weald/monsters/p015-crone.build";

it("R-253 按正面核对 Crone 三招，纯效果招拒绝多出 Acc", () => {
  const raw = rawFileSchema.parse(mediumRaw).cards.find((card) => card.id === CRONE_CARD_ID);
  if (!raw) throw new Error("缺少 Crone 原始卡面");
  const parsed = monsterMediumCardSchema.parse(
    mediumParsed.cards.find((card) => card.id === CRONE_CARD_ID),
  );
  if (!("skills" in parsed)) throw new Error("缺少 Crone 战斗技能");
  const lookup = createIconLookup(iconDictionarySchema.parse(dictionary));
  expect(() => verifyCronePrint(raw, parsed, lookup)).not.toThrow();
  parsed.skills[2]!.acc = 9;
  expect(() => verifyCronePrint(raw, parsed, lookup)).toThrow("技能卡面漂移");
});
