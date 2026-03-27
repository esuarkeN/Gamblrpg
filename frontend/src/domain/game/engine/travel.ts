import type { OutcomeDef, RouteLocation } from "../types";

function scaledGold(distance: number, base: number): number {
  return base + distance * 4;
}

function scaledXp(distance: number, base: number): number {
  return base + distance * 2;
}

function scaledDamage(distance: number, base: number): number {
  return base + distance * 3;
}

function buildForestTravelOutcomes(distance: number): OutcomeDef[] {
  return [
    {
      id: "forest_quiet_trail",
      label: "Quiet Trail",
      weight: 28,
      tone: "good",
      narrative: "A ranger-marked deer path keeps you hidden and ahead of trouble.",
      effects: { xp: scaledXp(distance, 4), luck: distance >= 3 ? 1 : 0 },
    },
    {
      id: "forest_forager_cache",
      label: "Forager Cache",
      weight: 22,
      tone: "good",
      narrative: "A hunter blind hides supplies, salves, and a forgotten coin purse.",
      effects: {
        gold: scaledGold(distance, 8),
        hp: 4 + distance,
        xp: scaledXp(distance, 3),
      },
    },
    {
      id: "forest_waystone",
      label: "Waystone Omen",
      weight: 18,
      tone: "mixed",
      narrative: "A moss-eaten waystone offers cover and a faintly cursed blessing.",
      effects: {
        ward: 5 + distance * 2,
        corruption: distance >= 3 ? 3 : 1,
        xp: scaledXp(distance, 2),
      },
    },
    {
      id: "forest_wolf_pack",
      label: "Wolf Pack",
      weight: 18 + distance,
      tone: "bad",
      narrative: "Hungry shapes pace the treeline until you buy space with blood.",
      effects: { hp: -scaledDamage(distance, 4), xp: scaledXp(distance, 3) },
    },
    {
      id: "forest_thicket_ambush",
      label: "Thicket Ambush",
      weight: 14 + distance * 2,
      tone: "disaster",
      narrative: "Brigands burst from the brush, cut packs loose, and vanish again.",
      effects: {
        hp: -scaledDamage(distance, 7),
        gold: -(6 + distance * 3),
        xp: scaledXp(distance, 4),
      },
    },
  ];
}

function buildCityTravelOutcomes(distance: number): OutcomeDef[] {
  return [
    {
      id: "city_caravan_pull",
      label: "Caravan Pull",
      weight: 24,
      tone: "good",
      narrative: "A caravan master hires your blade for the last stretch into town.",
      effects: { gold: scaledGold(distance, 10), xp: scaledXp(distance, 4) },
    },
    {
      id: "city_backalley_clinic",
      label: "Back-Alley Clinic",
      weight: 18,
      tone: "good",
      narrative: "A gutter medic patches you up between two illegal surgeries.",
      effects: { hp: 6 + distance * 2, ward: 4 + distance, xp: scaledXp(distance, 2) },
    },
    {
      id: "city_rumor_broker",
      label: "Rumor Broker",
      weight: 18,
      tone: "mixed",
      narrative: "Street whispers hand you leverage, but not all of it is clean.",
      effects: {
        luck: 1,
        corruption: distance >= 3 ? 2 : 1,
        xp: scaledXp(distance, 3),
      },
    },
    {
      id: "city_gate_tax",
      label: "Gate Tax",
      weight: 20 + distance,
      tone: "bad",
      narrative: "Checkpoint crews skim coin and call it safe passage.",
      effects: { gold: -(8 + distance * 4), xp: scaledXp(distance, 2) },
    },
    {
      id: "city_syndicate_shakedown",
      label: "Syndicate Shakedown",
      weight: 12 + distance * 2,
      tone: "disaster",
      narrative: "A local syndicate decides your route fee includes pain and inventory.",
      effects: {
        hp: -scaledDamage(distance, 5),
        gold: -(10 + distance * 4),
        xp: scaledXp(distance, 4),
      },
    },
  ];
}

function buildDungeonTravelOutcomes(distance: number): OutcomeDef[] {
  return [
    {
      id: "dungeon_secret_passage",
      label: "Secret Passage",
      weight: 20,
      tone: "good",
      narrative: "Collapsed masonry reveals a cleaner path than the main route deserved.",
      effects: { gold: scaledGold(distance, 7), xp: scaledXp(distance, 4) },
    },
    {
      id: "dungeon_hoard_spoor",
      label: "Hoard Spoor",
      weight: 14,
      tone: "jackpot",
      narrative: "Fresh monster spoor leads you straight to an abandoned stash niche.",
      effects: {
        gold: scaledGold(distance, 18),
        xp: scaledXp(distance, 5),
        ward: 4 + distance,
      },
    },
    {
      id: "dungeon_relic_echo",
      label: "Relic Echo",
      weight: 18,
      tone: "mixed",
      narrative: "Something old answers your presence with power and a small curse.",
      effects: {
        ward: 6 + distance * 2,
        corruption: 2 + Math.max(0, distance - 1),
        xp: scaledXp(distance, 4),
      },
    },
    {
      id: "dungeon_loose_stone",
      label: "Loose Stonefall",
      weight: 22 + distance,
      tone: "bad",
      narrative: "The route narrows, slips, and sends broken stone through your guard.",
      effects: { hp: -scaledDamage(distance, 5), xp: scaledXp(distance, 3) },
    },
    {
      id: "dungeon_skulkers",
      label: "Tunnel Skulkers",
      weight: 18 + distance * 2,
      tone: "disaster",
      narrative: "Tunnel predators shadow the march and strike when the light thins out.",
      effects: {
        hp: -scaledDamage(distance, 8),
        gold: -(4 + distance * 3),
        xp: scaledXp(distance, 5),
      },
    },
  ];
}

export function buildTravelOutcomes(destination: RouteLocation): OutcomeDef[] {
  if (destination.biome === "forest") {
    return buildForestTravelOutcomes(destination.distance);
  }
  if (destination.biome === "city") {
    return buildCityTravelOutcomes(destination.distance);
  }
  return buildDungeonTravelOutcomes(destination.distance);
}
