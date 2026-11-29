/** 跨卡复用的印刷来源。按源卡、栏位及段位核对语义。 */
export const HERO_PRINT_SOURCES = {
  bleed: {
    sourceCardId: "hero_skill:core:h02:p031",
    line: 0,
    segment: 2,
  },
  blight: {
    sourceCardId: "hero_skill:core:h02:p037",
    line: 1,
    segment: 4,
  },
  buff: {
    sourceCardId: "hero_skill:core:h02:p037",
    line: 1,
    segment: 6,
  },
  damage: {
    sourceCardId: "hero_skill:core:h01:p001",
    line: "stats",
    segment: 4,
  },
  damage_or_heal_combined_marker: {
    sourceCardId: "hero_skill:core:h01:p013",
    line: "stats",
    segment: 4,
  },
  debuff: {
    sourceCardId: "hero_skill:core:h03:p047",
    line: 0,
    segment: 4,
  },
  heal: {
    sourceCardId: "hero_skill:core:h01:p013",
    line: "stats",
    segment: 6,
  },
  mark: {
    sourceCardId: "hero_skill:core:h01:p010",
    line: 1,
    segment: 4,
  },
  protection: {
    sourceCardId: "hero_skill:core:h01:p010",
    line: 1,
    segment: 2,
  },
  range: {
    sourceCardId: "hero_skill:core:h01:p001",
    line: "stats",
    segment: 0,
  },
  shuffle: {
    sourceCardId: "hero_skill:core:h01:p016",
    line: 0,
    segment: 2,
  },
  stress: {
    sourceCardId: "hero_skill:core:h01:p019",
    line: 1,
    segment: 6,
  },
  stun: {
    sourceCardId: "hero_skill:core:h01:p007",
    line: 0,
    segment: 2,
  },
  target_effects: {
    sourceCardId: "hero_skill:core:h01:p001",
    line: 0,
    segment: 0,
  },
  target_hero: {
    sourceCardId: "hero_skill:core:h01:p013",
    line: "stats",
    segment: 2,
  },
  target_monster: {
    sourceCardId: "hero_skill:core:h01:p001",
    line: "stats",
    segment: 2,
  },
} as const;
