export const ATTRIBUTE_BASELINE = 10;

export const CHARACTER_ATTRIBUTE_KEYS = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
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
] as const;

export type CharacterAttributeKey = (typeof CHARACTER_ATTRIBUTE_KEYS)[number];

export type CharacterAttributes = Record<CharacterAttributeKey, number>;

export type CharacterAttributeDelta = Partial<Record<CharacterAttributeKey, number>>;

export interface CharacterAttributeDef {
  key: CharacterAttributeKey;
  label: string;
  description: string;
  min: number;
  max: number;
}

export const CHARACTER_ATTRIBUTE_DEFS: ReadonlyArray<CharacterAttributeDef> = [
  {
    key: "strength",
    label: "Strength",
    description: "Raw force, heavy actions, and brutal options.",
    min: 1,
    max: 30,
  },
  {
    key: "dexterity",
    label: "Dexterity",
    description: "Precision and finesse for traps and tight plays.",
    min: 1,
    max: 30,
  },
  {
    key: "constitution",
    label: "Constitution",
    description: "Endurance under pressure and long-run survival.",
    min: 1,
    max: 30,
  },
  {
    key: "intelligence",
    label: "Intelligence",
    description: "Planning, reading odds, and strategy execution.",
    min: 1,
    max: 30,
  },
  {
    key: "wisdom",
    label: "Wisdom",
    description: "Instinct, timing, and curse-safe decisions.",
    min: 1,
    max: 30,
  },
  {
    key: "charisma",
    label: "Charisma",
    description: "Social leverage for taverns and negotiations.",
    min: 1,
    max: 30,
  },
  {
    key: "perception",
    label: "Perception",
    description: "Spot hidden value, threats, and fake opportunities.",
    min: 1,
    max: 30,
  },
  {
    key: "stealth",
    label: "Stealth",
    description: "Avoid noise, avoid trouble, avoid bad attention.",
    min: 1,
    max: 30,
  },
  {
    key: "bargaining",
    label: "Bargaining",
    description: "Better market rates and trade outcomes.",
    min: 1,
    max: 30,
  },
  {
    key: "resolve",
    label: "Resolve",
    description: "Mental stability against corruption and pressure.",
    min: 1,
    max: 30,
  },
  {
    key: "critChance",
    label: "Crit Chance",
    description: "How often your swings turn decisive.",
    min: 0,
    max: 100,
  },
  {
    key: "critDamage",
    label: "Crit Damage",
    description: "How hard your decisive hits land.",
    min: 0,
    max: 200,
  },
  {
    key: "armor",
    label: "Armor",
    description: "Flat mitigation against incoming HP loss.",
    min: 0,
    max: 100,
  },
  {
    key: "evasion",
    label: "Evasion",
    description: "Extra mitigation through movement and avoidance.",
    min: 0,
    max: 100,
  },
  {
    key: "spellDamage",
    label: "Spell Damage",
    description: "Arcane output that improves mystical rolls.",
    min: 0,
    max: 200,
  },
  {
    key: "spellShield",
    label: "Spell Shield",
    description: "Arcane barrier reducing magical backlash.",
    min: 0,
    max: 100,
  },
];

export const CHARACTER_ATTRIBUTE_LABELS: Record<CharacterAttributeKey, string> = {
  strength: "Strength",
  dexterity: "Dexterity",
  constitution: "Constitution",
  intelligence: "Intelligence",
  wisdom: "Wisdom",
  charisma: "Charisma",
  perception: "Perception",
  stealth: "Stealth",
  bargaining: "Bargaining",
  resolve: "Resolve",
  critChance: "Crit Chance",
  critDamage: "Crit Damage",
  armor: "Armor",
  evasion: "Evasion",
  spellDamage: "Spell Damage",
  spellShield: "Spell Shield",
};

export const CHARACTER_ATTRIBUTE_BOUNDS: Record<
  CharacterAttributeKey,
  { min: number; max: number }
> = {
  strength: { min: 1, max: 30 },
  dexterity: { min: 1, max: 30 },
  constitution: { min: 1, max: 30 },
  intelligence: { min: 1, max: 30 },
  wisdom: { min: 1, max: 30 },
  charisma: { min: 1, max: 30 },
  perception: { min: 1, max: 30 },
  stealth: { min: 1, max: 30 },
  bargaining: { min: 1, max: 30 },
  resolve: { min: 1, max: 30 },
  critChance: { min: 0, max: 100 },
  critDamage: { min: 0, max: 200 },
  armor: { min: 0, max: 100 },
  evasion: { min: 0, max: 100 },
  spellDamage: { min: 0, max: 200 },
  spellShield: { min: 0, max: 100 },
};

export const INITIAL_CHARACTER_ATTRIBUTES: CharacterAttributes = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
  perception: 9,
  stealth: 9,
  bargaining: 8,
  resolve: 10,
  critChance: 5,
  critDamage: 12,
  armor: 4,
  evasion: 5,
  spellDamage: 8,
  spellShield: 7,
};
