import { useState } from "react";
import { art } from "./private-art";
import { heroName } from "../shared/hero-name";
import { cachedPrintHeroStandeeUrl, lookupHeroStandeeArt } from "./resolve-print-hero-standee-art";

export function sceneArt(name: string, size: "region" | "scene" | "icon" = "scene") {
  if (!art.campaign) return "none";
  const url = "/campaign-art/" + name + ".png?thumb=" + size;
  return size === "region" ? `image-set(url("${url}") 1x, url("${url}2") 2x)` : `url("${url}")`;
}

export function HeroFigure({ name }: { name: string }) {
  const entry = art.print && lookupHeroStandeeArt(name);
  const url = entry && cachedPrintHeroStandeeUrl(entry);
  const [missing, setMissing] = useState<string>();
  return url && missing !== name ? (
    <img
      className="hero-figure"
      src={url + "?thumb=figure"}
      srcSet={`${url}?thumb=figure 1x, ${url}?thumb=figure2 2x`}
      alt={name}
      draggable={false}
      onError={() => setMissing(name)}
    />
  ) : (
    <span
      className="hero-figure-fallback"
      role="img"
      aria-label={name}
      data-initial={heroName(name).slice(0, 1)}
      data-title={heroName(name)}
    >
      {name}
    </span>
  );
}

export function CampaignIcon({ name }: { name: string }) {
  return (
    <span
      className="campaign-icon"
      aria-hidden="true"
      style={{ backgroundImage: sceneArt(name, "icon") }}
    />
  );
}
