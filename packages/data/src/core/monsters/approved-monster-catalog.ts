import { verifiedMonsterSpeeds } from "./verified-monster-speeds.build";
import { verifiedMonsterStances } from "./verified-monster-stances.build";
import { verifiedLargeMonsterFields } from "./verified-large-monster-fields.build";
import { verifiedMonsterProtection } from "./verified-monster-protection.build";

/** 只导出已核验的静态目录，正式网页构建时由 normalizedCatalogPlugin 写出等价数据。 */
export default {
  verifiedMonsterSpeeds,
  verifiedMonsterStances,
  verifiedLargeMonsterFields,
  verifiedMonsterProtection,
};
