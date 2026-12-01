export const TEMPLARS_SPIKE_AREAS = [
  { areaId: "B", min: 1, max: 2 },
  { areaId: "E", min: 3, max: 4 },
  { areaId: "H", min: 5, max: 6 },
  { areaId: "K", min: 7, max: 8 },
  { areaId: "N", min: 9, max: 10 },
] as const;

export const TEMPLARS_SPIKES = {
  damage: 5,
  bleed: { kind: "bleed", amount: 3, duration: 3 },
} as const;
