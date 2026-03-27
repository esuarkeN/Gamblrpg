import type { Tone } from "./resources";

export type RunMutatorId =
  | "high_stakes"
  | "pilgrims_ward"
  | "lean_purse"
  | "blood_price"
  | "scout_charter"
  | "grave_wind"
  | "loaded_crowd";

export interface RunMutatorDef {
  id: RunMutatorId;
  name: string;
  summary: string;
  description: string;
  effectList: string[];
  startState?: {
    hp?: number;
    maxHp?: number;
    gold?: number;
    luck?: number;
    ward?: number;
    corruption?: number;
  };
  routeBias?: Partial<Record<"city" | "forest" | "dungeon", number>>;
  toneBias?: Partial<Record<Tone, number>>;
}
