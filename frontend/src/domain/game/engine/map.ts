import type { GameState, MapBiome, RouteLocation } from "../types";
import { LOCATION_INDEX } from "./constants";
import { applyMutatorRouteBias } from "./mutators";
import { nextRandom } from "./rng";

interface MapNodeDef {
  id: string;
  x: number;
  y: number;
  biome: MapBiome;
  spriteSrc: string;
  travelHint: string;
  travelDanger: number;
}

const MAP_COLUMNS = 6;
const MAP_ROWS = 5;

const MAP_NODES: ReadonlyArray<MapNodeDef> = [
  {
    id: "arena",
    x: 0,
    y: 4,
    biome: "city",
    spriteSrc: "/assets/map-city-node.svg",
    travelHint: "Crowded roads, loud promises, and hired steel.",
    travelDanger: 3,
  },
  {
    id: "market",
    x: 1,
    y: 1,
    biome: "city",
    spriteSrc: "/assets/map-city-node.svg",
    travelHint: "Packed alleys where merchants and thieves use the same map.",
    travelDanger: 2,
  },
  {
    id: "tavern",
    x: 1,
    y: 3,
    biome: "city",
    spriteSrc: "/assets/map-city-node.svg",
    travelHint: "Short cuts through lamplight, gossip, and side bets.",
    travelDanger: 1,
  },
  {
    id: "camp",
    x: 2,
    y: 2,
    biome: "forest",
    spriteSrc: "/assets/map-forest-node.svg",
    travelHint: "Safer tracks with scouts, smoke, and restless wildlife.",
    travelDanger: 1,
  },
  {
    id: "sewers",
    x: 3,
    y: 4,
    biome: "dungeon",
    spriteSrc: "/assets/map-dungeon-node.svg",
    travelHint: "Wet tunnels and bad footing under the city.",
    travelDanger: 3,
  },
  {
    id: "dungeon",
    x: 4,
    y: 2,
    biome: "dungeon",
    spriteSrc: "/assets/map-dungeon-node.svg",
    travelHint: "Tight corridors where distance quickly turns into blood loss.",
    travelDanger: 4,
  },
  {
    id: "shrine",
    x: 4,
    y: 0,
    biome: "forest",
    spriteSrc: "/assets/map-forest-node.svg",
    travelHint: "Old pilgrimage paths with strange blessings in the brush.",
    travelDanger: 2,
  },
  {
    id: "crypt",
    x: 5,
    y: 1,
    biome: "dungeon",
    spriteSrc: "/assets/map-dungeon-node.svg",
    travelHint: "Grave roads, fog pockets, and things that follow too quietly.",
    travelDanger: 5,
  },
];

const MAP_NODE_INDEX: Record<string, MapNodeDef> = Object.fromEntries(
  MAP_NODES.map((node) => [node.id, node]),
);

function weightedIndex(weights: number[], roll: number): number {
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = 0;
  for (let i = 0; i < weights.length; i += 1) {
    cursor += weights[i] / totalWeight;
    if (roll <= cursor) {
      return i;
    }
  }
  return weights.length - 1;
}

function buildRouteChoiceWeight(state: GameState, destinationId: string): number {
  const node = MAP_NODE_INDEX[destinationId];
  const distance = getTravelDistance(state.currentLocationId, destinationId);
  const unvisitedBonus = state.visitedLocationIds.includes(destinationId) ? 0 : 4;
  const healthBias = state.hp < 40 && node.biome === "forest" ? 3 : 0;
  const goldBias = state.gold < 18 && node.biome === "city" ? 2 : 0;
  const dangerPenalty = node.travelDanger;
  const baseWeight =
    16 - distance * 2 - dangerPenalty + unvisitedBonus + healthBias + goldBias;
  return Math.max(1, applyMutatorRouteBias(state, node.biome, baseWeight));
}

function buildRouteLocation(state: GameState, destinationId: string): RouteLocation {
  const location = LOCATION_INDEX[destinationId];
  const node = MAP_NODE_INDEX[destinationId];
  const distance = getTravelDistance(state.currentLocationId, destinationId);
  return {
    id: destinationId,
    name: location?.name ?? destinationId,
    flavor: location?.flavor ?? "Unknown route.",
    x: node?.x ?? 0,
    y: node?.y ?? 0,
    biome: node?.biome ?? "dungeon",
    spriteSrc: node?.spriteSrc ?? "/assets/map-dungeon-node.svg",
    distance,
    travelDanger: node?.travelDanger ?? 1,
    travelHint: node?.travelHint ?? "The road is unclear.",
    reachable: state.routeChoices.includes(destinationId),
    current: state.currentLocationId === destinationId,
    visited: state.visitedLocationIds.includes(destinationId),
  };
}

export function getMapColumns(): number {
  return MAP_COLUMNS;
}

export function getMapRows(): number {
  return MAP_ROWS;
}

export function getMapNode(destinationId: string): MapNodeDef | null {
  return MAP_NODE_INDEX[destinationId] ?? null;
}

export function getTravelDistance(fromId: string, toId: string): number {
  const fromNode = MAP_NODE_INDEX[fromId];
  const toNode = MAP_NODE_INDEX[toId];
  if (!fromNode || !toNode) {
    return 0;
  }
  return Math.abs(fromNode.x - toNode.x) + Math.abs(fromNode.y - toNode.y);
}

export function buildTravelMap(state: GameState): RouteLocation[] {
  return MAP_NODES.map((node) => buildRouteLocation(state, node.id));
}

export function buildRouteChoices(state: GameState): RouteLocation[] {
  return state.routeChoices.map((destinationId) => buildRouteLocation(state, destinationId));
}

export function rollRouteChoices(state: GameState): string[] {
  const candidates = MAP_NODES.filter((node) => node.id !== state.currentLocationId);
  const picks: string[] = [];
  const pool = [...candidates];

  while (picks.length < 3 && pool.length > 0) {
    const weights = pool.map((node) => buildRouteChoiceWeight(state, node.id));
    const roll = nextRandom(state);
    const idx = weightedIndex(weights, roll);
    picks.push(pool[idx].id);
    pool.splice(idx, 1);
  }

  return picks;
}
