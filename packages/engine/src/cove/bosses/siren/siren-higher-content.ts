import printed from "../../../../../data/normalized/extension/cove/siren_higher.json";
import { coveSirenHigherContentSchema } from "../../../../../data/src/cove/bosses/siren/siren-higher";

export const COVE_SIREN_HIGHER_CONTENT = coveSirenHigherContentSchema.parse(printed);

export const SIREN_II_SCRIPT_ID = "boss:cove:siren:2" as const;
export const SIREN_III_SCRIPT_ID = "boss:cove:siren:3" as const;
