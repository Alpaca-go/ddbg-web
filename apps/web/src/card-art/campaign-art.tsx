import { useState } from "react";
import { cachedPrintHeroStandeeUrl, lookupHeroStandeeArt } from "./resolve-print-hero-standee-art";

export function sceneArt(name: string) {
  return `url("/campaign-art/${name}.png")`;
}

export function HeroFigure({ name }: { name: string }) {
  const entry = lookupHeroStandeeArt(name);
  const [missing, setMissing] = useState<string>();
  return entry && missing !== name ? (
    <img
      className="hero-figure"
      src={cachedPrintHeroStandeeUrl(entry)}
      alt={name}
      draggable={false}
      onError={() => setMissing(name)}
    />
  ) : (
    <span className="hero-figure-fallback">{name}</span>
  );
}

export function CampaignIcon({ name }: { name: string }) {
  return (
    <span
      className="campaign-icon"
      aria-hidden="true"
      style={{ backgroundImage: sceneArt(name) }}
    />
  );
}
