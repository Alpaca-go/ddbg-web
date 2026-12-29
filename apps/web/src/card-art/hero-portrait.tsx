import type { FormalHeroName } from "@ddbg/engine";
import { useState } from "react";
import { HeroFigure } from "./campaign-art";
import { art } from "./private-art";
import { heroHasPortraitRoster, heroPortraitRosterUrl } from "./resolve-hero-portrait-roster-art";

export function HeroPortrait({ name }: { name: FormalHeroName }) {
  const [failed, setFailed] = useState(false);
  const portrait =
    art.campaign && name !== "SHIELDBREAKER"
      ? "/campaign-art/portrait" + name.toLowerCase().replace(/[^a-z]/g, "") + ".png"
      : art.icons && heroHasPortraitRoster(name) && heroPortraitRosterUrl(name);
  return portrait && !failed ? (
    <img src={portrait + "?thumb=icon"} alt="" draggable={false} onError={() => setFailed(true)} />
  ) : (
    <HeroFigure name={name} />
  );
}
