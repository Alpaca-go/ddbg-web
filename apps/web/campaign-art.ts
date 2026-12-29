import { createReadStream, statSync } from "node:fs";
import { resolve } from "node:path";
import type { Connect } from "vite";

const town = "04_城镇与战役/campaign/town";
const ui = "07_界面与图标";
const scenes = "08_加载与过场画面/loading_screen/loading_screen";

// Public aliases are deliberately independent of the private asset tree.
const files = new Map(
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
      ].map((id) => [
        "town" + (id === "camping_trainer" ? "survivalist" : id.replaceAll("_", "")),
        `${town}/buildings/${id}/${id}.town_button`,
      ]),
    ),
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

export function campaignArtMiddleware(repoRoot: string): Connect.NextHandleFunction {
  const root =
    process.env.DDBG_CAMPAIGN_ART_ROOT ??
    (process.platform === "win32"
      ? "D:/DarkestDungeon_美术资产"
      : resolve(repoRoot, ".cache/campaign-art"));
  return (req, res, next) => {
    const alias = req.url?.match(/^\/campaign-art\/([a-z]+)\.png(?:\?|$)/)?.[1];
    if (!alias) return next();
    const asset = files.get(alias);
    const path = asset && resolve(root, asset + ".png");
    if (!path || !statSync(path, { throwIfNoEntry: false })?.isFile()) {
      res.statusCode = 404;
      res.end();
      return;
    }
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "private, max-age=3600");
    createReadStream(path).on("error", next).pipe(res);
  };
}
