import { iconDictionarySchema } from "../../../src/shared/dictionary/schema";
import { rawFileSchema } from "../../../src/shared/extract/raw";
import { readDataJson } from "../../../src/shared/write-files";

export function wealdLevelOneMonsterInput() {
  return {
    mediumRaw: rawFileSchema.parse(readDataJson("extract/extension/weald/raw/monster_medium.json")),
    largeRaw: rawFileSchema.parse(readDataJson("extract/extension/weald/raw/monster_large.json")),
    mediumParsed: readDataJson("extract/extension/weald/parsed/monster_medium.json") as {
      cards: Record<string, unknown>[];
    },
    largeParsed: readDataJson("extract/extension/weald/parsed/monster_large.json"),
    dictionary: iconDictionarySchema.parse(readDataJson("dictionary/icon-dictionary-v1.8.json")),
  };
}
