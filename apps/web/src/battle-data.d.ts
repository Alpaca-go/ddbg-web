declare module "virtual:battle-icon-labels" {
  export const iconLabels: Readonly<
    Record<
      string,
      {
        readonly en: string;
        readonly zh: string;
        readonly summaryZh: string;
        readonly role?: string;
      }
    >
  >;
  export const artIgnoreIconKeys: readonly string[];
}

declare module "virtual:battle-data" {
  export const battleData: import("./battle/battle-data-types").BattleData;
}

declare module "virtual:quest-battle-data" {
  export const battleData: typeof import("virtual:battle-data").battleData;
}
declare module "virtual:quest-battle-data-v1" {
  export const battleData: typeof import("virtual:battle-data").battleData;
}
declare module "virtual:quest-battle-data-v2" {
  export const battleData: typeof import("virtual:battle-data").battleData;
}

declare module "virtual:embark-roster" {
  export const roster: ReturnType<typeof import("../battle-data-plugin").buildEmbarkRoster>;
}
