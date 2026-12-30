import { existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const town = "04_城镇与战役/campaign/town";
const ui = "07_界面与图标";
const scenes = "08_加载与过场画面/loading_screen/loading_screen";

// Public aliases are deliberately independent of the private asset tree.
export const campaignFiles = new Map(
  Object.entries({
    ...Object.fromEntries(
      [
        "abomination",
        "antiquarian",
        "arbalest",
        "bounty_hunter",
        "crusader",
        "flagellant",
        "grave_robber",
        "hellion",
        "highwayman",
        "houndmaster",
        "jester",
        "leper",
        "man_at_arms",
        "musketeer",
        "occultist",
        "plague_doctor",
        "vestal",
      ].map((hero) => [
        "portrait" + hero.replaceAll("_", ""),
        `01_英雄与角色/${hero}/${hero}_A/${hero}_portrait_roster`,
      ]),
    ),
    ...Object.fromEntries(
      [
        "abbey",
        "tavern",
        "guild",
        "graveyard",
        "blacksmith",
        "nomad_wagon",
        "stage_coach",
        "camping_trainer",
        "sanitarium",
      ].flatMap((id) => {
        const key = id === "camping_trainer" ? "survivalist" : id.replaceAll("_", "");
        const path = `${town}/buildings/${id}/${id}`;
        return [
          ["town" + key, path + ".town_button"],
          ["keeper" + key, path + ".character"],
          ["inside" + key, path + ".character_background"],
        ];
      }),
    ),
    ...Object.fromEntries(
      [
        "bleed",
        "poison",
        "stun",
        "buff",
        "debuff",
        "guard",
        "tag",
        "riposte",
        "virtued",
        "afflicted",
        "disease",
        "move",
      ].map((name) => ["status" + name, ui + "/overlays/tray_" + name]),
    ),
    deathsdoor: `${ui}/overlays/tray_deathsdoor`,
    stressempty: `${ui}/overlays/stress_pip_empty`,
    stressfull: `${ui}/overlays/stress_pip_full`,
    mark: `${ui}/activity_log/darkest_dungeon_log_icon`,
    rules: `${town}/glossary/glossary.icon`,
    journal: `${town}/estate_title/estate_activity_log_button`,
    torch: `${ui}/panels/icons_curio_tracker/torch_up.curio_tracker`,
    map: `${town}/quest_select/quest_select.icon`,
    supplies: `${town}/provision/provision.icon`,
    gold: `${ui}/shared/estate/currency.gold.icon`,
    guild: `${town}/buildings/guild/guild.icon`,
    abbey: `${town}/buildings/abbey/abbey.icon`,
    tavern: `${town}/buildings/tavern/tavern.icon`,
    sanitarium: `${town}/buildings/sanitarium/sanitarium.icon`,
    blacksmith: `${town}/buildings/blacksmith/blacksmith.icon`,
    nomadwagon: `${town}/buildings/nomad_wagon/nomad_wagon.icon`,
    stagecoach: `${town}/buildings/stage_coach/stage_coach.icon`,
    survivalist: `${town}/buildings/camping_trainer/camping_trainer.icon`,
    graveyard: `${town}/buildings/graveyard/graveyard.icon`,
    ...Object.fromEntries(
      [
        ["ruins", "crypts"],
        ["weald", "weald"],
        ["cove", "cove"],
        ["warrens", "warrens"],
        ["darkest", "darkestdungeon"],
      ].map(([name, dir]) => [
        "corridor" + name,
        "03_地牢与场景/dungeons/" +
          dir +
          (name === "darkest" ? "/quest_1" : "") +
          "/" +
          dir +
          ".corridor_mid",
      ]),
    ),
    road: `${scenes}.old_road`,
    ruins: `${scenes}.crypts_0`,
    weald: `${scenes}.weald_0`,
    warrens: `${scenes}.warrens_0`,
    cove: `${scenes}.cove_0`,
    darkest: `${scenes}.darkestdungeon_0`,
    hamlet: `${scenes}.town_visit`,
    return: `${scenes}.town_0`,
    expedition: `${town}/quest_select/quest_select.background`,
  }),
);

const LEGACY_WINDOWS_ASSETS_PLUS_ROOT = "D:/ddbg-assets plus";

export function resolvePrintCacheRoot(repoRoot: string, configured?: string): string {
  const local = resolve(repoRoot, ".cache/print-card-art");
  if (!configured) return local;
  const preferred = resolve(configured);
  if (statSync(preferred, { throwIfNoEntry: false })?.isDirectory()) return preferred;
  return statSync(local, { throwIfNoEntry: false })?.isDirectory() ? local : preferred;
}

function resolveAssetsPlusRoot(repoRoot: string): string {
  if (process.env.DDBG_ASSETS_PLUS_ROOT) return resolve(process.env.DDBG_ASSETS_PLUS_ROOT);
  const localCache = resolve(repoRoot, ".cache/ddbg-assets-plus");
  if (existsSync(localCache)) return localCache;
  if (process.platform === "win32" && existsSync(LEGACY_WINDOWS_ASSETS_PLUS_ROOT)) {
    return resolve(LEGACY_WINDOWS_ASSETS_PLUS_ROOT);
  }
  return localCache;
}

export function privateArtRoots(repoRoot: string) {
  const extras = resolveAssetsPlusRoot(repoRoot);
  return {
    extras,
    icons: resolve(process.env.DDBG_HERO_SKILL_ICON_ROOT || resolve(extras, "hero")),
    print: resolvePrintCacheRoot(repoRoot, process.env.DDBG_PRINT_CARD_ART_CACHE),
    campaign: resolve(
      process.env.DDBG_CAMPAIGN_ART_ROOT ??
        (process.platform === "win32"
          ? "D:/DarkestDungeon_美术资产"
          : resolve(repoRoot, ".cache/campaign-art")),
    ),
    thumbnails: resolve(repoRoot, ".cache/web-art"),
  };
}

// 文件编号顺序与牌序不同。按印刷技能牌的图标逐一比对，只建立美术别名。
const numberedSkills = {
  hellion:
    "wicked_hack iron_swan barbaric_yawp if_it_bleeds breakthrough adrenaline_rush bleed_out",
  bounty_hunter: "collect_bounty mark_for_death come_hither uppercut flashbang finish_him caltrops",
  highwayman:
    "wicked_slice pistol_shot point_blank_shot grapeshot_blast tracking_shot duelists_advance open_vein",
  vestal:
    "judgement mace_bash dazzling_light divine_grace divine_comfort illumination hand_of_light",
  jester: "dirk_stab harvest finale solo slice_off battle_ballad inspiring_tune",
  plague_doctor:
    "noxious_blast plague_grenade blinding_gas incision battlefield_medicine emboldening_vapours disorienting_blast",
  arbalest:
    "sniper_shot suppressive_fire snipers_mark bola blindfire battlefield_bandage rallying_flare",
  grave_robber:
    "pick_to_the_face lunge flashing_daggers shadow_fade throw_dagger poison_dart toxin_trickery",
  occultist:
    "sacrificial_stab abyssal_artillery weakening_curse wyrd_reconstruction vulnerability_hex hands_from_the_abyss daemons_pull",
  abomination: "transform_to_beast manacles beasts_bile absolution rake rage slam",
  leper: "chop hew purge revenge solemnity withstand intimidate",
  antiquarian:
    "nervous_stab festering_vapours get_down flashpowder fortifying_vapours invigorating_vapours protect_me",
  man_at_arms: "crush rampart bellow defender retribution command bolster",
  flagellant: "punish rain_of_sorrows exsanguinate reclaim redeem endure suffer",
  houndmaster: "hounds_rush hounds_harry target_whistle cry_havoc guard_dog lick_wounds blackjack",
  musketeer: "aimed_shot smokescreen call_the_shot buckshot sidearm patch_up skeet_shot",
};
const ordinals = ["one", "two", "three", "four", "five", "six", "seven"];

export function campaignSkillFiles(root: string) {
  const icons = new Map<string, string>();
  const heroes = resolve(root, "01_英雄与角色");
  for (const [dir, list] of Object.entries(numberedSkills)) {
    const hero = dir === "man_at_arms" ? "man-at-arms" : dir;
    list.split(" ").forEach((skill, i) => {
      const file = resolve(heroes, dir, dir + ".ability." + ordinals[i] + ".png");
      if (existsSync(file)) icons.set(hero + "/" + hero + "." + skill + ".png", file);
    });
  }
  // 十字军文件直接使用英文技能名，Zealous Accusation 中间有双空格。
  for (const name of [
    "smite",
    "zealous  accusation",
    "stunning blow",
    "bulwark of faith",
    "battle heal",
    "holy lance",
    "inspiring cry",
  ]) {
    const file = resolve(heroes, "crusader", "crusader." + name + ".png");
    if (existsSync(file)) icons.set("crusader/crusader." + name.replace(/ +/g, "_") + ".png", file);
  }
  return icons;
}

export const variants = {
  figure: [240, 0.94],
  figure2: [480, 0.94],
  region: [350, 0.9],
  region2: [700, 0.9],
  scene: [1920, 0.88],
  icon: [100, 0.96],
  stat: [112, 0.94],
  skill: [480, 0.93],
} as const;

export function variantPath(dir: string, source: string, variant: keyof typeof variants) {
  const info = statSync(source);
  const key = createHash("sha256")
    .update(JSON.stringify([source, info.size, info.mtimeMs, variants[variant]]))
    .digest("hex");
  return resolve(dir, key + ".webp");
}
