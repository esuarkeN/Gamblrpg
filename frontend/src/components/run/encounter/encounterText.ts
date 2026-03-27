import type { ActionEvent, EventMetadata, GameState, MapBiome } from "../../../domain/game";

export type EncounterPhase = "arrival" | "dialogue" | "decision" | "resolve" | "aftermath";

export const LOCATION_COPY: Record<MapBiome, { label: string; description: string }> = {
  city: {
    label: "City node",
    description: "City stops are thick with intrigue, coin, and fragile loyalties waiting to snap.",
  },
  forest: {
    label: "Wild node",
    description: "Forest nodes carry omens, recovery, and quieter dangers before the next descent.",
  },
  dungeon: {
    label: "Dungeon node",
    description:
      "Dungeon nodes are the cruelest pushes. Resolve one scene, then claw your way back to the road.",
  },
};

export function formatTag(tag: string): string {
  return tag
    .split(/[_-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatTier(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function buildSceneDescription(
  metadata: EventMetadata | undefined,
  fallback = "Choose a node action to seal the scene, then let the wheel of fate decide the next beat.",
): string {
  if (!metadata) {
    return fallback;
  }

  if (metadata.npcId && metadata.enemyId) {
    return `This scene is pulling both a contact and a threat into the same chamber. ${formatTier(
      metadata.encounterTier,
    ) ?? "Mid"} stakes, ${formatTier(metadata.hpTier) ?? "unknown"} health pressure.`;
  }
  if (metadata.npcId) {
    return "A local contact is steering this beat. Expect leverage, gossip, and a tilted bet.";
  }
  if (metadata.enemyId) {
    return `A hostile presence is waiting here. Expect a ${formatTier(
      metadata.encounterTier,
    ) ?? "dangerous"} exchange with ${formatTier(metadata.hpTier) ?? "unknown"} health swings.`;
  }
  if (metadata.plotTags && metadata.plotTags.length > 0) {
    return `This scene is pushing ${metadata.plotTags.map(formatTag).join(", ").toLowerCase()} threads forward.`;
  }
  return fallback;
}

export function buildRunSummary(params: {
  hp: number;
  maxHp: number;
  gold: number;
  luck: number;
  floor: number;
  level: number;
  corruption: number;
  locationName?: string;
  lastEventLabel?: string;
}): string {
  const parts = [
    `HP ${params.hp}/${params.maxHp}`,
    `${params.gold} gold`,
    `${params.luck} luck`,
    `floor ${params.floor}`,
    `level ${params.level}`,
    `${params.corruption} corruption`,
  ];

  if (params.locationName) {
    parts.push(`at ${params.locationName}`);
  }
  if (params.lastEventLabel) {
    parts.push(`last beat: ${params.lastEventLabel}`);
  }

  return parts.join(", ");
}

export function deriveEncounterPhase(params: {
  gameState: GameState;
  selectedActionId: string | null;
  selectedActionAvailable: boolean;
  arrivalEvent: ActionEvent | null;
  latestActionEvent: ActionEvent | null;
  hasDialogue: boolean;
  spinning: boolean;
}): EncounterPhase {
  if (params.gameState.status !== "running" || params.gameState.ending || params.latestActionEvent) {
    return "aftermath";
  }
  if (params.spinning || (params.selectedActionId && params.selectedActionAvailable)) {
    return "resolve";
  }
  if (params.arrivalEvent) {
    return "arrival";
  }
  if (params.hasDialogue) {
    return "dialogue";
  }
  return "decision";
}
