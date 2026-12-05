// Entry for scripts/b15-tankmin-repro.mjs: re-exports the engine pieces the repro calls, so one rolldown bundle serves the whole script.
export { tankFor, tankOptions, fitIn, gearedSetup, catalogueSizes } from '../../src/scene/tankfit';
export { speciesMinimum, minDataOf, geometryOf, floorOf, whoOf, tankMinimum, LARGE_BODY_MM } from '../../src/scene/tankMin';
export { habitatView } from '../../src/shell/logic/checks';
export { turnExempt, turnNeedMm, TURN_K } from '../../src/scene/turnclear';
export { SPECIES, getSpecies } from '../../src/data/species';
export { CARE } from '../../src/data/care';
export { careOf, zoneOf } from '../../src/scene/zone';
export { groupMinimum } from '../../src/scene/groupMin';
export { countsAgainstWater } from '../../src/scene/stocking';
export { TANK_MODELS } from '../../src/data/tanks';
export { MIN_SLACK_PCT } from '../../src/scene/animalfit';
export { rosterPlan } from '../../src/ui/discovery/animals';
export { ARCHETYPES } from '../../src/scene/archetypes';
export { minTank } from '../../src/scene/recipes';
export { lookSizes } from '../../src/scene/looks';
export { SIZE_MULTIPLES } from '../../src/explore/constants';
