import type { ControlEntry } from "./types";
import type { BuffGuardEntry, HealSupportEntry, DirectAttackEntry } from "./types";
import type { HeroAnnotationEntries, SkillCorrection } from "./types";
import { defineHeroModule } from "./patch-helpers";

/**
 * R-200：Houndmaster II–III（p338–p357 中 14 张）+ 同技能族 L1 OCR 洗净（p337–p355 七族）。
 * Q-178～Q-180 Kyries 已真确认：Rush buff（词典 773）=自身起效；Cry Havoc 压力行（非目标减益）；Blackjack=Stun。
 */
const fixes: readonly SkillCorrection[] = [
  {
    id: "hero_skill:weald:h17:p337",
    name: "Hound’s Rush",
    page: 337,
    level: 1,
    expectedEffects: [
      "{self_effects}{buff}Self{buff}{duration0}t",
      "{target_effects}{amount1}{bleed}{duration1}t",
    ],
    expectedStats: "{range}1{target_monster}Crit1{damage}8Acc9{damage}5",
    effects: [
      [
        { line: 0, segment: 2, expectKey: "buff", relabelAs: "self_effects" },
        " Self ",
        { line: 0, segment: 4, expectKey: "buff", relabelAs: "buff" },
        " {duration0}t",
      ],
      [{ icon: "target_effects" }, " {amount1} ", { icon: "bleed" }, " {duration1}t"],
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "self", kind: "buff", duration: 2 },
        { lineIndex: 1, segmentIndex: 2, scope: "target", kind: "bleed", duration: 3, amount: 1 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p338",
    name: "Hound’s Rush",
    page: 338,
    level: 2,
    expectedEffects: [
      "{self_effects}{buff}Self{buff}{duration0}t",
      "{target_effects}{amount1}{bleed}{duration1}t",
    ],
    expectedStats: "{range}1{target_monster}Crit1{damage}11Acc10{damage}7",
    effects: [
      [
        { line: 0, segment: 2, expectKey: "buff", relabelAs: "self_effects" },
        " Self ",
        { line: 0, segment: 4, expectKey: "buff", relabelAs: "buff" },
        " {duration0}t",
      ],
      [{ icon: "target_effects" }, " {amount1} ", { icon: "bleed" }, " {duration1}t"],
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "self", kind: "buff", duration: 3 },
        { lineIndex: 1, segmentIndex: 2, scope: "target", kind: "bleed", duration: 2, amount: 2 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p339",
    name: "Hound’s Rush",
    page: 339,
    level: 3,
    expectedEffects: [
      "{self_effects}{buff}Self{buff}{duration0}t",
      "{target_effects}{amount1}{bleed}{duration1}t",
    ],
    expectedStats: "{range}1{target_monster}Crit1{damage}14Acc11{damage}8",
    effects: [
      [
        { line: 0, segment: 2, expectKey: "buff", relabelAs: "self_effects" },
        " Self ",
        { line: 0, segment: 4, expectKey: "buff", relabelAs: "buff" },
        " {duration0}t",
      ],
      [{ icon: "target_effects" }, " {amount1} ", { icon: "bleed" }, " {duration1}t"],
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "self", kind: "buff", duration: 3 },
        { lineIndex: 1, segmentIndex: 2, scope: "target", kind: "bleed", duration: 3, amount: 2 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p340",
    name: "Hound’s Harry",
    page: 340,
    level: 1,
    expectedEffects: ["{target_effects}{amount0}{bleed}{duration0}t"],
    expectedStats:
      "{range}1{target_hero}{target_hero}{target_hero}{target_hero}Crit0{damage}4Acc9{damage}2",
    effects: [[{ icon: "target_effects" }, " {amount0} ", { icon: "bleed" }, " {duration0}t"]],
    stats: [
      { line: "stats", segment: 0, expectKey: "range" },
      " 1 ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " Crit 0 ",
      { line: "stats", segment: 10, expectKey: "damage", variantRank: 1 },
      " 4 Acc 9 ",
      { line: "stats", segment: 12, expectKey: "damage", variantRank: 1 },
      " 2",
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "bleed", duration: 3, amount: 1 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p341",
    name: "Hound’s Harry",
    page: 341,
    level: 2,
    expectedEffects: ["{target_effects}{amount0}{bleed}{duration0}t"],
    expectedStats:
      "{range}1{target_hero}{target_hero}{target_hero}{target_hero}Crit0{damage}5Acc10{damage}3",
    effects: [[{ icon: "target_effects" }, " {amount0} ", { icon: "bleed" }, " {duration0}t"]],
    stats: [
      { line: "stats", segment: 0, expectKey: "range" },
      " 1 ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " Crit 0 ",
      { line: "stats", segment: 10, expectKey: "damage", variantRank: 1 },
      " 5 Acc 10 ",
      { line: "stats", segment: 12, expectKey: "damage", variantRank: 1 },
      " 3",
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "bleed", duration: 2, amount: 2 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p342",
    name: "Hound’s Harry",
    page: 342,
    level: 3,
    expectedEffects: ["{target_effects}{amount0}{bleed}{duration0}t"],
    expectedStats:
      "{range}1{target_hero}{target_hero}{target_hero}{target_hero}Crit0{damage}6Acc11{damage}4",
    effects: [[{ icon: "target_effects" }, " {amount0} ", { icon: "bleed" }, " {duration0}t"]],
    stats: [
      { line: "stats", segment: 0, expectKey: "range" },
      " 1 ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " ",
      { sourceIcon: "target_monster" },
      " Crit 0 ",
      { line: "stats", segment: 10, expectKey: "damage", variantRank: 1 },
      " 6 Acc 11 ",
      { line: "stats", segment: 12, expectKey: "damage", variantRank: 1 },
      " 4",
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "bleed", duration: 2, amount: 3 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p343",
    name: "Target Whistle",
    page: 343,
    level: 1,
    expectedEffects: ["{target_effects}{mark}{duration0}t,{debuff}{duration1}t"],
    expectedStats: "Acc10",
    expectedLabels: [{ label: "Acc", raw: "Acc 10", value: 10 }],
    effects: [
      [
        { icon: "target_effects" },
        " ",
        { icon: "mark" },
        " {duration0}t, ",
        { icon: "debuff" },
        " {duration1}t",
      ],
    ],
    stats: [{ icon: "range" }, " 0-2 ", { icon: "target_monster" }, " Acc 10"],
    numbers: {
      append: [{ text: "0-2", numeric: null, left: { icon: "range" } }],
      remove: [{ text: "0-2" }, { text: "0", numeric: 0, beside: true }],
    },
    annotations: {
      annotation_range: { min: 0, max: 2, source: "print_front" },
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "mark", duration: 2 },
        { lineIndex: 0, segmentIndex: 4, scope: "target", kind: "debuff", duration: 1 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p344",
    name: "Target Whistle",
    page: 344,
    level: 2,
    expectedEffects: ["{heal}{mark}{duration0}t,{debuff}{duration1}t"],
    expectedStats: "Acc11",
    expectedLabels: [{ label: "Acc", raw: "Acc 11", value: 11 }],
    effects: [
      [
        { line: 0, segment: 0, expectKey: "heal", variantRank: 25, relabelAs: "target_effects" },
        " ",
        { icon: "mark" },
        " {duration0}t, ",
        { icon: "debuff" },
        " {duration1}t",
      ],
    ],
    stats: [{ icon: "range" }, " 0-2 ", { icon: "target_monster" }, " Acc 11"],
    numbers: {
      append: [{ text: "0-2", numeric: null, left: { icon: "range" } }],
      remove: [{ text: "0-2" }, { text: "0", numeric: 0, beside: true }],
    },
    annotations: {
      annotation_range: { min: 0, max: 2, source: "print_front" },
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "mark", duration: 3 },
        { lineIndex: 0, segmentIndex: 4, scope: "target", kind: "debuff", duration: 2 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p345",
    name: "Target Whistle",
    page: 345,
    level: 3,
    expectedEffects: ["{heal}{mark}{duration0}t,{debuff}{duration1}t"],
    expectedStats: "Acc12",
    expectedLabels: [{ label: "Acc", raw: "Acc 12", value: 12 }],
    effects: [
      [
        { line: 0, segment: 0, expectKey: "heal", variantRank: 25, relabelAs: "target_effects" },
        " ",
        { icon: "mark" },
        " {duration0}t, ",
        { icon: "debuff" },
        " {duration1}t",
      ],
    ],
    stats: [{ icon: "range" }, " 0-2 ", { icon: "target_monster" }, " Acc 12"],
    numbers: {
      append: [{ text: "0-2", numeric: null, left: { icon: "range" } }],
      remove: [{ text: "0-2" }, { text: "0", numeric: 0, beside: true }],
    },
    annotations: {
      annotation_range: { min: 0, max: 2, source: "print_front" },
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "mark", duration: 3 },
        { lineIndex: 0, segmentIndex: 4, scope: "target", kind: "debuff", duration: 3 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p346",
    name: "Cry Havoc",
    page: 346,
    level: 1,
    expectedEffects: ["{target_effects}{buff}-1", "{self_effects}{buff}Self{buff}-1"],
    expectedStats: "Acc9",
    expectedLabels: [{ label: "Acc", raw: "Acc 9", value: 9 }],
    effects: [
      [{ sourceIcon: "target_effects" }, " ", { sourceIcon: "stress" }, " -1"],
      [{ icon: "self_effects" }, " Self ", { sourceIcon: "stress" }, " -1"],
    ],
    stats: [
      { sourceIcon: "range" },
      " 1 ",
      { sourceIcon: "target_hero" },
      " ",
      { sourceIcon: "target_hero" },
      " Acc 9",
    ],
    numbers: {
      append: [
        { text: "-1", numeric: -1, left: { sourceIcon: "stress" } },
        { text: "-1", numeric: -1, left: { sourceIcon: "stress" } },
        { text: "1", numeric: 1, left: { sourceIcon: "range" } },
      ],
      remove: [
        { leftKeys: ["range", "stress"], insideId: null },
        { inside: { line: 1, segment: 2, expectKey: "buff" } },
      ],
    },
    annotations: {
      annotation_self_stress: { lineIndex: 1, amount: -1, source: "print_front" },
      annotation_target_stress: { lineIndex: 0, amount: -1, source: "print_front" },
    },
  },
  {
    id: "hero_skill:weald:h17:p347",
    name: "Cry Havoc",
    page: 347,
    level: 2,
    expectedEffects: ["{target_effects}{buff}-1", "{self_effects}{buff}Self{buff}-1"],
    expectedStats: "Acc10",
    expectedLabels: [{ label: "Acc", raw: "Acc 10", value: 10 }],
    effects: [
      [{ sourceIcon: "target_effects" }, " ", { sourceIcon: "stress" }, " -1"],
      [{ icon: "self_effects" }, " Self ", { sourceIcon: "stress" }, " -1"],
    ],
    stats: [
      { sourceIcon: "range" },
      " 1 ",
      { sourceIcon: "target_hero" },
      " ",
      { sourceIcon: "target_hero" },
      " ",
      { sourceIcon: "target_hero" },
      " Acc 10",
    ],
    numbers: {
      append: [
        { text: "-1", numeric: -1, left: { sourceIcon: "stress" } },
        { text: "-1", numeric: -1, left: { sourceIcon: "stress" } },
        { text: "1", numeric: 1, left: { sourceIcon: "range" } },
      ],
      remove: [
        { leftKeys: ["range", "stress"], insideId: null },
        { inside: { line: 1, segment: 2, expectKey: "buff" } },
      ],
    },
    annotations: {
      annotation_self_stress: { lineIndex: 1, amount: -1, source: "print_front" },
      annotation_target_stress: { lineIndex: 0, amount: -1, source: "print_front" },
    },
  },
  {
    id: "hero_skill:weald:h17:p348",
    name: "Cry Havoc",
    page: 348,
    level: 3,
    expectedEffects: ["{target_effects}{buff}-1", "{self_effects}{buff}Self{buff}-2"],
    expectedStats: "Acc11",
    expectedLabels: [{ label: "Acc", raw: "Acc 11", value: 11 }],
    effects: [
      [{ sourceIcon: "target_effects" }, " ", { sourceIcon: "stress" }, " -1"],
      [{ icon: "self_effects" }, " Self ", { sourceIcon: "stress" }, " -2"],
    ],
    stats: [
      { sourceIcon: "range" },
      " 1 ",
      { sourceIcon: "target_hero" },
      " ",
      { sourceIcon: "target_hero" },
      " ",
      { sourceIcon: "target_hero" },
      " Acc 11",
    ],
    numbers: {
      append: [
        { text: "-1", numeric: -1, left: { sourceIcon: "stress" } },
        { text: "-2", numeric: -2, left: { sourceIcon: "stress" } },
        { text: "1", numeric: 1, left: { sourceIcon: "range" } },
      ],
      remove: [
        { leftKeys: ["range", "stress"], insideId: null },
        { inside: { line: 1, segment: 2, expectKey: "buff" } },
      ],
    },
    annotations: {
      annotation_self_stress: { lineIndex: 1, amount: -2, source: "print_front" },
      annotation_target_stress: { lineIndex: 0, amount: -1, source: "print_front" },
    },
  },
  {
    id: "hero_skill:weald:h17:p349",
    name: "Guard Dog",
    page: 349,
    level: 1,
    expectedEffects: ["{range}{buff}Self", "{self_effects}{buff}Self{protection}{duration0}t"],
    expectedStats: null,
    effects: [
      [{ icon: "range" }, " Self"],
      [{ icon: "self_effects" }, " Self ", { icon: "protection" }, " {duration0}t"],
    ],
    numbers: { append: [{ text: "0", numeric: 0, left: { icon: "range" } }] },
    annotations: {
      annotation_self_range: true,
      annotation_status_effects: [
        { lineIndex: 1, segmentIndex: 2, scope: "self", kind: "protection", duration: 2 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p350",
    name: "Guard Dog",
    page: 350,
    level: 2,
    expectedEffects: ["{range}{buff}Self", "{self_effects}{buff}Self{protection}{duration0}t"],
    expectedStats: null,
    effects: [
      [{ icon: "range" }, " Self"],
      [{ icon: "self_effects" }, " Self ", { icon: "protection" }, " {duration0}t"],
    ],
    numbers: { append: [{ text: "0", numeric: 0, left: { icon: "range" } }] },
    annotations: {
      annotation_self_range: true,
      annotation_status_effects: [
        { lineIndex: 1, segmentIndex: 2, scope: "self", kind: "protection", duration: 3 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p351",
    name: "Guard Dog",
    page: 351,
    level: 3,
    expectedEffects: ["{range}{buff}Self", "{self_effects}{buff}Self{protection}{duration0}t"],
    expectedStats: null,
    effects: [
      [{ icon: "range" }, " Self"],
      [{ icon: "self_effects" }, " Self ", { icon: "protection" }, " {duration0}t"],
    ],
    numbers: { append: [{ text: "0", numeric: 0, left: { icon: "range" } }] },
    annotations: {
      annotation_self_range: true,
      annotation_status_effects: [
        { lineIndex: 1, segmentIndex: 2, scope: "self", kind: "protection", duration: 4 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p352",
    name: "Lick Wounds",
    page: 352,
    level: 1,
    expectedEffects: [],
    expectedStats: "{range}{target_hero}SelfCrit2{heal}{damage}5Acc20{heal}{damage}3",
    expectedLabels: [
      { label: "Crit", raw: "Crit 2", value: 2 },
      { label: "Acc", raw: "Acc 20", value: 20 },
    ],
    effects: [],
    stats: [
      { icon: "range" },
      " Self Crit 2 ",
      { icon: "heal" },
      " 5 Acc 20 ",
      { icon: "heal" },
      " 3",
    ],
    annotations: { annotation_self_range: true },
  },
  {
    id: "hero_skill:weald:h17:p353",
    name: "Lick Wounds",
    page: 353,
    level: 2,
    expectedEffects: [],
    expectedStats: "{range}{target_hero}SelfCrit2{heal}{damage}6Acc20{heal}{damage}4",
    expectedLabels: [
      { label: "Crit", raw: "Crit 2", value: 2 },
      { label: "Acc", raw: "Acc 20", value: 20 },
    ],
    effects: [],
    stats: [
      { icon: "range" },
      " Self Crit 2 ",
      { icon: "heal" },
      " 6 Acc 20 ",
      { icon: "heal" },
      " 4",
    ],
    annotations: { annotation_self_range: true },
  },
  {
    id: "hero_skill:weald:h17:p354",
    name: "Lick Wounds",
    page: 354,
    level: 3,
    expectedEffects: [],
    expectedStats: "{range}{target_hero}SelfCrit2{heal}{damage}8Acc20{heal}{damage}6",
    expectedLabels: [
      { label: "Crit", raw: "Crit 2", value: 2 },
      { label: "Acc", raw: "Acc 20", value: 20 },
    ],
    effects: [],
    stats: [
      { icon: "range" },
      " Self Crit 2 ",
      { icon: "heal" },
      " 8 Acc 20 ",
      { icon: "heal" },
      " 6",
    ],
    annotations: { annotation_self_range: true },
  },
  {
    id: "hero_skill:weald:h17:p355",
    name: "Blackjack",
    page: 355,
    level: 1,
    expectedEffects: ["{target_effects}{buff}1t"],
    expectedStats: "{range}0{target_monster}Crit1{damage}5Acc10{damage}3",
    effects: [
      [
        { icon: "target_effects" },
        " ",
        { line: 0, segment: 2, expectKey: "buff", relabelAs: "stun" },
        " {duration0}t",
      ],
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "stun", duration: 1 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p356",
    name: "Blackjack",
    page: 356,
    level: 2,
    expectedEffects: ["{target_effects}{buff}1t"],
    expectedStats: "{range}0{target_monster}Crit2{damage}6Acc11{damage}4",
    effects: [
      [
        { icon: "target_effects" },
        " ",
        { line: 0, segment: 2, expectKey: "buff", relabelAs: "stun" },
        " {duration0}t",
      ],
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "stun", duration: 1 },
      ],
    },
  },
  {
    id: "hero_skill:weald:h17:p357",
    name: "Blackjack",
    page: 357,
    level: 3,
    expectedEffects: ["{target_effects}{buff}1t"],
    expectedStats: "{range}0{target_monster}Crit3{damage}7Acc12{damage}5",
    effects: [
      [
        { icon: "target_effects" },
        " ",
        { line: 0, segment: 2, expectKey: "buff", relabelAs: "stun" },
        " {duration0}t",
      ],
    ],
    annotations: {
      annotation_status_effects: [
        { lineIndex: 0, segmentIndex: 2, scope: "target", kind: "stun", duration: 1 },
      ],
    },
  },
];

const directAttackEntries: readonly DirectAttackEntry[] = [
  {
    id: "hero_skill:weald:h17:p337",
    name: "Hound’s Rush",
    stances: ["support", "ranged", "defensive"],
    range: 1,
    monsterTargets: 1,
    hit: { threshold: 9, damage: 5 },
    critical: { threshold: 1, damage: 8 },
  },
  {
    id: "hero_skill:weald:h17:p338",
    name: "Hound’s Rush",
    stances: ["support", "ranged", "defensive"],
    range: 1,
    monsterTargets: 1,
    hit: { threshold: 10, damage: 7 },
    critical: { threshold: 1, damage: 11 },
  },
  {
    id: "hero_skill:weald:h17:p339",
    name: "Hound’s Rush",
    stances: ["support", "ranged", "defensive"],
    range: 1,
    monsterTargets: 1,
    hit: { threshold: 11, damage: 8 },
    critical: { threshold: 1, damage: 14 },
  },
  {
    id: "hero_skill:weald:h17:p340",
    name: "Hound’s Harry",
    stances: ["support", "ranged", "defensive", "aggressive"],
    range: 1,
    monsterTargets: 4,
    hit: { threshold: 9, damage: 2 },
    critical: { threshold: 0, damage: 4 },
  },
  {
    id: "hero_skill:weald:h17:p341",
    name: "Hound’s Harry",
    stances: ["support", "ranged", "defensive", "aggressive"],
    range: 1,
    monsterTargets: 4,
    hit: { threshold: 10, damage: 3 },
    critical: { threshold: 0, damage: 5 },
  },
  {
    id: "hero_skill:weald:h17:p342",
    name: "Hound’s Harry",
    stances: ["support", "ranged", "defensive", "aggressive"],
    range: 1,
    monsterTargets: 4,
    hit: { threshold: 11, damage: 4 },
    critical: { threshold: 0, damage: 6 },
  },
  {
    id: "hero_skill:weald:h17:p355",
    name: "Blackjack",
    stances: ["defensive", "aggressive"],
    range: 0,
    monsterTargets: 1,
    hit: { threshold: 10, damage: 3 },
    critical: { threshold: 1, damage: 5 },
  },
  {
    id: "hero_skill:weald:h17:p356",
    name: "Blackjack",
    stances: ["defensive", "aggressive"],
    range: 0,
    monsterTargets: 1,
    hit: { threshold: 11, damage: 4 },
    critical: { threshold: 2, damage: 6 },
  },
  {
    id: "hero_skill:weald:h17:p357",
    name: "Blackjack",
    stances: ["defensive", "aggressive"],
    range: 0,
    monsterTargets: 1,
    hit: { threshold: 12, damage: 5 },
    critical: { threshold: 3, damage: 7 },
  },
];

const healSupportEntries: readonly HealSupportEntry[] = [
  {
    id: "hero_skill:weald:h17:p346",
    name: "Cry Havoc",
    stances: ["support", "ranged"],
    range: 1,
    heroTargets: 2,
    hit: { threshold: 9 },
  },
  {
    id: "hero_skill:weald:h17:p347",
    name: "Cry Havoc",
    stances: ["support", "ranged"],
    range: 1,
    heroTargets: 3,
    hit: { threshold: 10 },
  },
  {
    id: "hero_skill:weald:h17:p348",
    name: "Cry Havoc",
    stances: ["support", "ranged"],
    range: 1,
    heroTargets: 3,
    hit: { threshold: 11 },
  },
  {
    id: "hero_skill:weald:h17:p352",
    name: "Lick Wounds",
    stances: ["support", "ranged", "defensive"],
    selfRange: true,
    heroTargets: 1,
    effect: "heal",
    hit: { threshold: 20, heal: 3 },
    critical: { threshold: 2, heal: 5 },
  },
  {
    id: "hero_skill:weald:h17:p353",
    name: "Lick Wounds",
    stances: ["support", "ranged", "defensive"],
    selfRange: true,
    heroTargets: 1,
    effect: "heal",
    hit: { threshold: 20, heal: 4 },
    critical: { threshold: 2, heal: 6 },
  },
  {
    id: "hero_skill:weald:h17:p354",
    name: "Lick Wounds",
    stances: ["support", "ranged", "defensive"],
    selfRange: true,
    heroTargets: 1,
    effect: "heal",
    hit: { threshold: 20, heal: 6 },
    critical: { threshold: 2, heal: 8 },
  },
];

const buffGuardEntries: readonly BuffGuardEntry[] = [
  {
    id: "hero_skill:weald:h17:p349",
    name: "Guard Dog",
    stances: ["support", "ranged", "defensive", "aggressive"],
    selfRange: true,
    heroTargets: 0,
  },
  {
    id: "hero_skill:weald:h17:p350",
    name: "Guard Dog",
    stances: ["support", "ranged", "defensive", "aggressive"],
    selfRange: true,
    heroTargets: 0,
  },
  {
    id: "hero_skill:weald:h17:p351",
    name: "Guard Dog",
    stances: ["support", "ranged", "defensive", "aggressive"],
    selfRange: true,
    heroTargets: 0,
  },
];

const controlEntries: readonly ControlEntry[] = [
  {
    id: "hero_skill:weald:h17:p343",
    name: "Target Whistle",
    stances: ["support", "ranged", "defensive", "aggressive"],
    range: 2,
    rangeMinimum: 0,
    monsterTargets: 1,
    hit: { threshold: 10 },
  },
  {
    id: "hero_skill:weald:h17:p344",
    name: "Target Whistle",
    stances: ["support", "ranged", "defensive", "aggressive"],
    range: 2,
    rangeMinimum: 0,
    monsterTargets: 1,
    hit: { threshold: 11 },
  },
  {
    id: "hero_skill:weald:h17:p345",
    name: "Target Whistle",
    stances: ["support", "ranged", "defensive", "aggressive"],
    range: 2,
    rangeMinimum: 0,
    monsterTargets: 1,
    hit: { threshold: 12 },
  },
];

const entries: HeroAnnotationEntries = {
  control: controlEntries,
  buffGuard: buffGuardEntries,
  healSupport: healSupportEntries,
  directAttack: directAttackEntries,
  targetCount: [],
};

export const h17 = defineHeroModule({
  id: "h17",
  hero: "HOUNDMASTER",
  entries,
  fixes,
});
