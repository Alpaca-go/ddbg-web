import type { CampaignLevel } from "../../../../data/src/shared/quests/basic-quests";

export function readCampaignLevel(d: { readonly campaignLevel?: CampaignLevel }): CampaignLevel {
  return d.campaignLevel ?? 1;
}
