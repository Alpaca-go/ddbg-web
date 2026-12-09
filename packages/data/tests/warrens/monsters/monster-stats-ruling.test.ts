import { describe, expect, it } from "vitest";
import fleshHigher from "../../../normalized/extension/warrens/flesh_higher.json";
import fleshI from "../../../normalized/extension/warrens/flesh_i.json";
import monsterLarge from "../../../normalized/extension/warrens/monster_large.json";
import monsterMedium from "../../../normalized/extension/warrens/monster_medium.json";
import swinePrinceHigher from "../../../normalized/extension/warrens/swine_prince_higher.json";
import swinePrinceI from "../../../normalized/extension/warrens/swine_prince_i.json";
import vvulfHigher from "../../../normalized/extension/warrens/vvulf_higher.json";
import vvulfI from "../../../normalized/extension/warrens/vvulf_i.json";
import { warrensFleshHigherContentSchema } from "../../../src/warrens/bosses/flesh/flesh-higher";
import { warrensFleshIContentSchema } from "../../../src/warrens/bosses/flesh/flesh";
import { warrensSwinePrinceHigherContentSchema } from "../../../src/warrens/bosses/swine-prince/swine-prince-higher";
import { warrensSwinePrinceIContentSchema } from "../../../src/warrens/bosses/swine-prince/swine-prince";
import { warrensVvulfHigherContentSchema } from "../../../src/warrens/bosses/vvulf/vvulf-higher";
import { warrensVvulfIContentSchema } from "../../../src/warrens/bosses/vvulf/vvulf";
import { WARRENS_MONSTER_PROFILES } from "../../../src/warrens/monsters/monster-profiles";

function cardById<T extends { id: string }>(cards: readonly T[], id: string) {
  const card = cards.find((entry) => entry.id === id);
  if (!card) throw new Error(`missing ${id}`);
  return card;
}

describe("Warrens 生命闪避速度抗性免疫（Kyries 裁定表）", () => {
  it("普通怪 rules 与 profile 一致", () => {
    const medium = monsterMedium.cards as Array<{
      id: string;
      speed: number;
      dodge: number;
      rules?: {
        resistances?: string[];
        immunities?: string[];
        shuffleResist?: boolean;
        shuffleImmune?: boolean;
        warrensProfile?: { speed: number; dodge: number };
      };
    }>;
    const large = monsterLarge.cards as typeof medium;
    for (const profile of WARRENS_MONSTER_PROFILES) {
      const card = cardById([...medium, ...large], profile.cardId);
      expect(card.dodge).toBe(profile.dodge);
      expect(card.speed).toBe(profile.speed);
      expect(card.rules?.warrensProfile?.speed).toBe(profile.speed);
      expect(card.rules?.resistances).toEqual([...profile.resistances]);
      expect(card.rules?.immunities).toEqual([...profile.immunities]);
      expect(card.rules?.shuffleResist).toBe(profile.shuffleResist);
      expect(card.rules?.shuffleImmune).toBe(profile.shuffleImmune);
    }
  });

  it("Boss 面数据通过 schema 且 Wilbur I 速度为 4", () => {
    const sp = warrensSwinePrinceIContentSchema.parse(swinePrinceI);
    expect(sp.faces[1]).toMatchObject({
      role: "wilbur",
      life: 11,
      dodge: 2,
      speed: 4,
      resistances: ["stun"],
      immunities: [],
    });
    expect(sp.faces[0]).toMatchObject({
      role: "prince",
      life: 84,
      dodge: 0,
      speed: 1,
      resistances: [],
      immunities: ["stun", "shuffle"],
    });
    warrensSwinePrinceHigherContentSchema.parse(swinePrinceHigher);
    warrensVvulfIContentSchema.parse(vvulfI);
    warrensVvulfHigherContentSchema.parse(vvulfHigher);
    warrensFleshIContentSchema.parse(fleshI);
    warrensFleshHigherContentSchema.parse(fleshHigher);
  });
});
