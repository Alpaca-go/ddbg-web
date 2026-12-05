import printed from "../../../../../data/normalized/extension/cove/drowned_crew_higher.json";
import { coveDrownedCrewHigherContentSchema } from "../../../../../data/src/cove/bosses/drowned-crew/drowned-crew-higher";

export const COVE_DROWNED_CREW_HIGHER_CONTENT = coveDrownedCrewHigherContentSchema.parse(printed);

export const DROWNED_CREW_II_SCRIPT_ID = "boss:cove:drowned-crew:2" as const;
export const DROWNED_CREW_III_SCRIPT_ID = "boss:cove:drowned-crew:3" as const;
