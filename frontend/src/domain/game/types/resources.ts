export type Tone = "jackpot" | "good" | "mixed" | "bad" | "disaster";

export type ResourceKey = "gold" | "hp" | "luck";

export type Cost = Partial<Record<ResourceKey, number>>;

export type GameStatus = "running" | "won" | "lost";
