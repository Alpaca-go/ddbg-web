import type { GameState, FormalHeroName } from "@ddbg/engine";
export const heroTitles: Record<FormalHeroName, string> = {
  CRUSADER: "十字军",
  HELLION: "恶女",
  HIGHWAYMAN: "强盗",
  VESTAL: "修女",
  ABOMINATION: "憎恶",
  ANTIQUARIAN: "古董商人",
  ARBALEST: "弩手",
  "BOUNTY HUNTER": "赏金猎人",
  FLAGELLANT: "苦修者",
  "GRAVE ROBBER": "盗墓贼",
  HOUNDMASTER: "驯犬大师",
  JESTER: "小丑",
  LEPER: "麻风剑客",
  "MAN-AT-ARMS": "老兵",
  MUSKETEER: "火枪手",
  OCCULTIST: "神秘学者",
  "PLAGUE DOCTOR": "瘟疫医生",
  SHIELDBREAKER: "破盾者",
};

export function heroName(name: string) {
  return heroTitles[name.toUpperCase() as FormalHeroName] ?? name;
}
export function partyName(game: Pick<GameState, "dungeon" | "battle">, id: string) {
  const d = game.dungeon;
  const hero = d?.heroes.find((h) => h.id === id);
  const name =
    game.battle?.entities.find((e) => e.id === id)?.hero ??
    d?.battleCatalog?.heroStats.find((s) => s.id === hero?.heroStatId)?.name;
  return name
    ? heroName(name)
    : id.startsWith("replacement-")
      ? "替补英雄"
      : id.startsWith("hero-")
        ? "英雄"
        : id;
}
export function playerText(game: GameState, text: string, monsterName?: (id: string) => string) {
  // 挤占及饰品待选带实例号。按完整标识匹配，避免把召唤物误认成同名前缀的首领。
  const entities = game.battle?.entities;
  const named =
    monsterName && entities
      ? text.replace(/[\w.-]+(?::[\w.-]+)*/g, (id) =>
          entities.some((e) => e.side === "monster" && e.id === id) ? monsterName(id) : id,
        )
      : text;
  return named.replace(/\b(?:hero|replacement)-\d+\b/g, (id) => partyName(game, id));
}
