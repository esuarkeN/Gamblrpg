import type { CharacterAttributeKey } from "./attributes";

export type GrowthDoctrineId =
  | "balanced"
  | "bruiser"
  | "broker"
  | "occultist"
  | "survivor";

export interface GrowthDoctrineDef {
  id: GrowthDoctrineId;
  name: string;
  description: string;
  primaryAttributes: CharacterAttributeKey[];
  secondaryAttributes: CharacterAttributeKey[];
}
