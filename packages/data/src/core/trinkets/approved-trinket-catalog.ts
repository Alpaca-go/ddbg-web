import source from "../../../normalized/corebox/trinket.json";
import { normalizedTrinketFileSchema } from "../../shared/schema";

/** 只导出已核验的静态目录，正式网页构建时由 normalizedCatalogPlugin 写出等价数据。 */
export default normalizedTrinketFileSchema.parse(source).cards;
