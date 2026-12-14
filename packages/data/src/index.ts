export {
  monsterPoolCatalogSchema,
  monsterPoolFileSchema,
  ruinsMonsterPool,
  ruinsMonsterPoolThrough,
} from "./core/monsters/monster-pool";
export type { MonsterPoolCard } from "./core/monsters/monster-pool";
export {
  darkestMonsterPoolFileSchema,
  darkestDungeonMonsterInstances,
} from "./core/monsters/darkest-monster-pool";
export type { DarkestMonsterPoolFile } from "./core/monsters/darkest-monster-pool";
export {
  curioCardSchema,
  curioCatalogSchema,
  curioFileSchema,
  wealdCurioCatalogSchema,
  wealdCurioFileSchema,
  coveCurioCatalogSchema,
  coveCurioFileSchema,
  planCurioEffects,
  buildCurioResolutionSteps,
  isCoveCurioCard,
} from "./shared/curios/curio";
export type {
  CurioCard,
  CurioEffect,
  CurioResolutionPlan,
  CurioResolutionStep,
} from "./shared/curios/curio";
export { diseaseCardSchema, diseaseFileSchema, diseaseRuleSchema } from "./core/hamlet/disease";
export type { DiseaseCard, DiseaseFile, DiseaseRule } from "./core/hamlet/disease";
export { explorationFaceSchema, explorationDieSchema } from "./shared/exploration";
export type { ExplorationFace } from "./shared/exploration";
export {
  dungeonLayoutSchema,
  dungeonLayoutFileSchema,
  randomNonObjectiveRoomKinds,
  roomDistributionEmbarkBlockReason,
  roomDistributionSchema,
  roomDistributionTokenTotal,
} from "./shared/quests/dungeon-layout";
export type {
  DungeonLayout,
  RoomDistribution,
  RoomTokenKind,
} from "./shared/quests/dungeon-layout";
export {
  asQuestMapPairingQuest,
  basicQuestExpeditionRegion,
  sandboxEmbarkQuests,
  sandboxEmbarkQuestsForPacks,
  isSandboxCoveEmbarkQuest,
  isSandboxWarrensEmbarkQuest,
  isSandboxWealdEmbarkQuest,
  SANDBOX_COVE_EMBARK_QUEST_IDS,
  SANDBOX_WARRENS_EMBARK_QUEST_IDS,
  SANDBOX_WEALD_EMBARK_QUEST_IDS,
} from "./shared/quests/basic-quests";
export {
  compatibleQuestMapLayouts,
  coreQuestMapLayouts,
  dungeonLayoutRoomSlotCount,
  expeditionLocationEmbarkBlockReason,
  inferQuestMapRegion,
  isQuestMapPageHardBind,
  pickEmbarkQuestMapLayout,
  pickQuestMapLayout,
  pickQuestMapLayoutId,
  questIdPageNumber,
  questMapLayoutMatchesExpedition,
  questMapLayoutPageNumber,
  formalCoveProductionEmbarkAllowed,
  formalCoveStygianProductionEmbarkAllowed,
  formalWarrensProductionEmbarkAllowed,
  formalWealdProductionEmbarkAllowed,
  sandboxExpeditionEmbarkBlockReason,
} from "./shared/quests/quest-map-pairing";
export type {
  QuestExpeditionRegion,
  QuestMapPairingInput,
} from "./shared/quests/quest-map-pairing";
export {
  buildNonObjectiveRoomTokenPool,
  drawAndMaterializeRoomDistribution,
  drawRoomKindsWithoutReplacement,
  materializeRoomDistribution,
  nonObjectiveRoomTokenPoolCopiesPerKind,
} from "./shared/quests/room-distribution-expand";

export {
  bboxSchema,
  copyVariantSchema,
  iconIdSchema,
  iconRefSchema,
  levelSchema,
  pageListSchema,
  quarterTurnSchema,
  unlabeledNumberSchema,
} from "./shared/extract/common";
export { RAW_CARD_CATEGORIES, RAW_SHEET_CATEGORIES, rawFileSchema } from "./shared/extract/raw";
export type { RawFile } from "./shared/extract/raw";
export {
  heroSkillCardSchema,
  heroSkillFileSchema,
  monsterLargeCardSchema,
  monsterLargeFileSchema,
  monsterMediumCardSchema,
  monsterMediumFileSchema,
  trinketCardSchema,
  trinketFileSchema,
} from "./shared/extract/parsed";
export type {
  HeroSkillCard,
  HeroSkillFile,
  MonsterLargeCard,
  MonsterLargeFile,
  MonsterMediumCard,
  MonsterMediumFile,
  TrinketCard,
  TrinketFile,
} from "./shared/extract/parsed";
export { extractSummarySchema, reconciliationReportSchema } from "./shared/extract/reports";
export type { ExtractSummary, ReconciliationReport } from "./shared/extract/reports";
export {
  ICON_STATUSES,
  iconDictionarySchema,
  iconEntrySchema,
  iconKeyConventionIssues,
  iconStatusSchema,
} from "./shared/dictionary/schema";
export type { IconDictionary, IconEntry, IconStatus } from "./shared/dictionary/schema";
export {
  ICON_ROLES,
  LEGACY_ART_IGNORE_ALIASES,
  LEGACY_SEMANTIC_KEY_ALIASES,
  buildCurioEffectFromIcon,
  canonicalSemanticKey,
  curioIconKeyOfEffect,
  getIconEffect,
  hasIconEffect,
  iconDisplaySchema,
  iconEffectEntrySchema,
  iconEffectSpecSchema,
  iconEffectsCatalogSchema,
  iconRoleSchema,
  isArtIgnoreKey,
  legacyIconKindOf,
  loadIconEffectsCatalog,
  requireIconEffect,
  resolveIconDisplay,
} from "./shared/dictionary/icon-effects";
export type {
  IconDisplay,
  IconEffectEntry,
  IconEffectSpec,
  IconEffectsCatalog,
  IconRole,
} from "./shared/dictionary/icon-effects";
export {
  glyphEntrySchema,
  glyphMapSchema,
  loadGlyphMap,
  resolveGlyph,
  resolveGlyphEffect,
} from "./shared/dictionary/glyph-map";
export type { GlyphEntry, GlyphMap, ResolvedGlyph } from "./shared/dictionary/glyph-map";
export { monsterStanceGroupsSchema } from "./shared/monster-stance";
export type { MonsterStanceGroups } from "./shared/monster-stance";
export type { NormalizedCorebox, NormalizedCoreboxInput } from "./core/corebox.build";
export { roomTileGeometrySchema, roomTileGeometryFileSchema } from "./core/tiles/room-tile";
export type { RoomTileGeometryFile } from "./core/tiles/room-tile";
export {
  corridorLayoutBindingFileSchema,
  corridorLayoutBindingSchema,
  lookupCorridorLayoutBinding,
  resolveCorridorLayoutBinding,
  corridorBindingKey,
} from "./core/tiles/corridor-layout-bindings";
export type { CorridorLayoutBinding } from "./core/tiles/corridor-layout-bindings";
export { canonicalHeroStatCardSchema, normalizedHeroStatFileSchema } from "./core/heroes/hero-stat";
export type { NormalizedHeroStatCard } from "./core/heroes/hero-stat.build";
export type { NormalizedHeroStatFile } from "./core/heroes/hero-stat";
export {
  NAMINGS,
  namingSchema,
  normalizedHeroSkillCardSchema,
  canonicalHeroSkillFileSchema,
  normalizedHeroSkillFileSchema,
  normalizedIconSchema,
  normalizedMonsterLargeCardSchema,
  normalizedMonsterLargeFileSchema,
  normalizedMonsterMediumCardSchema,
  normalizedMonsterMediumFileSchema,
  normalizedQuirkCardSchema,
  normalizedQuirkFileSchema,
  normalizedTrinketCardSchema,
  normalizedTrinketFileSchema,
  normalizedUnlabeledNumberSchema,
  normalizedVirtueAfflictionCardSchema,
  normalizedVirtueAfflictionFileSchema,
  verificationSchema,
} from "./shared/schema";
export type {
  NormalizedHeroSkillCard,
  NormalizedHeroSkillFile,
  NormalizedIcon,
  NormalizedMonsterLargeCard,
  NormalizedMonsterLargeFile,
  NormalizedMonsterMediumCard,
  NormalizedMonsterMediumFile,
  NormalizedQuirkCard,
  NormalizedQuirkFile,
  NormalizedTrinketCard,
  NormalizedTrinketFile,
  NormalizedVirtueAfflictionCard,
  NormalizedVirtueAfflictionFile,
  Segment,
} from "./shared/schema";

export * from "./core/rooms/room";
export { wealdRoomCardSchema, wealdRoomFileSchema } from "./weald/rooms/room";
export type { WealdRoomCard } from "./weald/rooms/room";
export {
  wealdRoomTileGeometryFileSchema,
  wealdRoomTileSchema,
} from "./weald/tiles/room-tile-geometry";
export type { WealdRoomTile } from "./weald/tiles/room-tile-geometry";
export { wealdHagContentSchema } from "./weald/bosses/hag/hag";
export { wealdHagTileSchema } from "./weald/tiles/weald-10-hag-room-tile";
export type { WealdHagContent } from "./weald/bosses/hag/hag";
export { wealdHagHigherContentSchema } from "./weald/bosses/hag/hag-higher";
export type { WealdHagHigherContent } from "./weald/bosses/hag/hag-higher";

export {
  absoluteNothingnessSupportSchema,
  findAbsoluteNothingnessMonsterCards,
  readAbsoluteNothingnessSupport,
} from "./core/bosses/ancestor/absolute-nothingness-support";
export type { AbsoluteNothingnessSupport } from "./core/bosses/ancestor/absolute-nothingness-support";
export {
  darkestBossContentSchema,
  finalBattlePlanForQuest,
} from "./core/bosses/darkest/darkest-boss-content";
export type { DarkestBossContent } from "./core/bosses/darkest/darkest-boss-content";
export {
  darkestBossAbilitiesSchema,
  readDarkestBossAbility,
} from "./core/bosses/darkest/darkest-boss-abilities";
export type { DarkestBossAbilities } from "./core/bosses/darkest/darkest-boss-abilities";
export {
  ruinsBossAbilitiesSchema,
  readRuinsBossAbility,
} from "./core/bosses/ruins/ruins-boss-abilities";
export type { RuinsBossAbilities } from "./core/bosses/ruins/ruins-boss-abilities";
export { questCardsSchema, readQuestCard } from "./core/quests/quest-cards";
export type { QuestCards } from "./core/quests/quest-cards";
export { readQuestMonsterPlan } from "./core/monsters/quest-monster-plan";
export type { QuestMonsterPlan } from "./core/monsters/quest-monster-plan";
export { stygianRoomsSchema, readStygianRoomReplacement } from "./core/rooms/stygian-rooms";
export {
  wealdStygianRoomsSchema,
  readWealdStygianRoomReplacement,
} from "./weald/rooms/stygian-rooms";
export {
  warrensStygianRoomsSchema,
  readWarrensStygianRoomReplacement,
} from "./warrens/rooms/stygian-rooms";
export type { WarrensStygianRooms } from "./warrens/rooms/stygian-rooms";
export {
  coveBossRoomCardSchema,
  coveNormalRoomCardSchema,
  coveRoomCardSchema,
  coveRoomCatalogSchema,
  coveRoomFileSchema,
  COVE_ROOM_BACK,
  COVE_ROOM_FRONT,
} from "./cove/rooms/room";
export type { CoveBossRoomCard, CoveRoomCard } from "./cove/rooms/room";
export {
  COVE_TILES_FRONT,
  coveBossRoomTileCatalogSchema,
  coveNormalRoomTileCatalogSchema,
  coveRoomTileCatalogEntrySchema,
  coveRoomTileCatalogFileSchema,
} from "./cove/tiles/room-tile";
export type { CoveRoomTileCatalogEntry } from "./cove/tiles/room-tile";
export {
  coveStygianRoomsSchema,
  readCoveStygianRoomReplacement,
  COVE_STYGIAN_ROOM_FRONT,
} from "./cove/rooms/stygian-rooms";
export type { CoveStygianRooms } from "./cove/rooms/stygian-rooms";
export {
  coveBossAbilitiesSchema,
  coveBossAbilityManifest,
  readCoveBossAbility,
  COVE_BOSS_ABILITIES_FRONT,
  COVE_BOSS_ABILITIES_BACK,
} from "./cove/bosses/boss-abilities";
export type { CoveBossAbilities, CoveBossId } from "./cove/bosses/boss-abilities";
export {
  coveBossCombatCardsSchema,
  coveBossCombatCardManifest,
  COVE_BOSS_LARGE_FRONT,
  COVE_BOSS_MEDIUM_FRONT,
} from "./cove/bosses/boss-combat-cards";
export type { CoveBossCombatCards } from "./cove/bosses/boss-combat-cards";
export { coveShamblerContentSchema } from "./cove/bosses/shambler/shambler";
export type { CoveShamblerContent } from "./cove/bosses/shambler/shambler";
export { coveShamblerHigherContentSchema } from "./cove/bosses/shambler/shambler-higher";
export type { CoveShamblerHigherContent } from "./cove/bosses/shambler/shambler-higher";
export type { StygianRooms } from "./core/rooms/stygian-rooms";
export { curioPoolIdentity, locationCurioPool } from "./shared/curios/curio-pool";

export { wealdPounderHigherContentSchema } from "./weald/bosses/pounder/pounder-higher";
export type { WealdPounderHigherContent } from "./weald/bosses/pounder/pounder-higher";

export { wealdShriekerHigherContentSchema } from "./weald/bosses/shrieker/shrieker-higher";
export type { WealdShriekerHigherContent } from "./weald/bosses/shrieker/shrieker-higher";

export {
  warrensBossRoomCardSchema,
  warrensNormalRoomCardSchema,
  warrensRoomCardSchema,
  warrensRoomCatalogSchema,
  warrensRoomFileSchema,
} from "./warrens/rooms/room";
export type {
  WarrensBossRoomCard,
  WarrensNormalRoomCard,
  WarrensRoomCard,
} from "./warrens/rooms/room";
export { warrensBossTileReferenceSchema } from "./warrens/tiles/boss-tile";
export {
  WARRENS_BOSS_ABILITIES_BACK,
  WARRENS_BOSS_ABILITIES_FRONT,
  WARRENS_MONSTER_LARGE_BACK,
  WARRENS_MONSTER_LARGE_FRONT,
  WARRENS_MONSTER_MEDIUM_BACK,
  WARRENS_MONSTER_MEDIUM_FRONT,
  WARRENS_ROOM_BACK,
  WARRENS_ROOM_FRONT,
  WARRENS_TILES_BACK,
  WARRENS_TILES_FRONT,
} from "./warrens/bosses/boss-print";
export { warrensSwinePrinceIContentSchema } from "./warrens/bosses/swine-prince/swine-prince";
export type { WarrensSwinePrinceIContent } from "./warrens/bosses/swine-prince/swine-prince";
export { warrensSwinePrinceHigherContentSchema } from "./warrens/bosses/swine-prince/swine-prince-higher";
export type { WarrensSwinePrinceHigherContent } from "./warrens/bosses/swine-prince/swine-prince-higher";
export { warrensFleshIContentSchema } from "./warrens/bosses/flesh/flesh";
export type { WarrensFleshIContent } from "./warrens/bosses/flesh/flesh";
export { warrensFleshHigherContentSchema } from "./warrens/bosses/flesh/flesh-higher";
export type { WarrensFleshHigherContent } from "./warrens/bosses/flesh/flesh-higher";
export { warrensVvulfIContentSchema } from "./warrens/bosses/vvulf/vvulf";
export type { WarrensVvulfIContent } from "./warrens/bosses/vvulf/vvulf";
export { warrensVvulfHigherContentSchema } from "./warrens/bosses/vvulf/vvulf-higher";
export type { WarrensVvulfHigherContent } from "./warrens/bosses/vvulf/vvulf-higher";
