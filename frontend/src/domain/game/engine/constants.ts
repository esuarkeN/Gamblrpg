import { LOCATIONS, RELICS } from "../content";
import type { CharacterAttributeKey, LocationDef, Relic, Tone } from "../types";

export const CORE_GROWTH_POOL: ReadonlyArray<CharacterAttributeKey> = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

export const SPECIAL_GROWTH_POOL: ReadonlyArray<CharacterAttributeKey> = [
  "perception",
  "stealth",
  "bargaining",
  "resolve",
  "critChance",
  "critDamage",
  "armor",
  "evasion",
  "spellDamage",
  "spellShield",
];

export const TONE_COLORS: Record<Tone, string> = {
  jackpot: "#c9a34a",
  good: "#728b52",
  mixed: "#7a8fa5",
  bad: "#a96a3c",
  disaster: "#8e463d",
};

export const RELIC_INDEX: Record<string, Relic> = Object.fromEntries(
  RELICS.map((relic) => [relic.id, relic]),
);

export const LOCATION_INDEX: Record<string, LocationDef> = Object.fromEntries(
  LOCATIONS.map((location) => [location.id, location]),
);
