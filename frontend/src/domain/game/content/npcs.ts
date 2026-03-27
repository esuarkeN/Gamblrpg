import type { EncounterHPTier } from "../types/content";

export interface NpcDescriptor {
  id: string;
  locationId: string;
  name: string;
  role: string;
  demeanor: string;
  specialty: string;
  flavor: string;
}

export interface EnemyDescriptor {
  id: string;
  locationHint: string;
  name: string;
  role: string;
  threat: string;
  hpTier: EncounterHPTier;
  flavor: string;
}

export const NPCS: NpcDescriptor[] = [
  {
    id: "npc_vale_graze",
    locationId: "camp",
    name: "Vale Graze",
    role: "Scout Warden",
    demeanor: "Stoic, measured, and impossible to surprise",
    specialty: "route shaping",
    flavor: "Vale sketches supply lines in charcoal, then bets them on your luck.",
  },
  {
    id: "npc_bram_ashfell",
    locationId: "camp",
    name: "Bram Ashfell",
    role: "Quartermaster of Ashes",
    demeanor: "Gruff, patient, and impossible to bully",
    specialty: "supplies and repairs",
    flavor: "Bram can mend a spear, a wound, or a lie if you give him a breath and a prayer.",
  },
  {
    id: "npc_tamsin_roe",
    locationId: "camp",
    name: "Tamsin Roe",
    role: "Oathbinder",
    demeanor: "Soft-spoken, alert, and forever counting consequences",
    specialty: "camp vows",
    flavor: "Tamsin ties ribbons to old promises and knows which ones still bite.",
  },
  {
    id: "npc_mira_rill",
    locationId: "tavern",
    name: "Mira Rill",
    role: "Odds Whisperer",
    demeanor: "Playfully cruel, always leaning in",
    specialty: "social leverage",
    flavor: "Her whispers smell like rum and calculated betrayal.",
  },
  {
    id: "npc_sable_roud",
    locationId: "tavern",
    name: "Sable Roud",
    role: "Ballad Broker",
    demeanor: "Warm smile, sharp ears, and a talent for turning rumors into coin",
    specialty: "gossip and introductions",
    flavor: "Sable sells songs, secrets, and the names of people who owe you favors.",
  },
  {
    id: "npc_harro_wick",
    locationId: "tavern",
    name: "Harro Wick",
    role: "Dice Chaplain",
    demeanor: "Jovial until the stake gets serious",
    specialty: "luck rites",
    flavor: "Harro blesses dice with candle smoke and never forgets who cheated.",
  },
  {
    id: "npc_nyx_ledger",
    locationId: "market",
    name: "Nyx Ledger",
    role: "Broker of Promises",
    demeanor: "Glacial smile, razor-sharp ledger",
    specialty: "contraband contracts",
    flavor: "Nyx rewrites debts while measuring your pulse on a brass dial.",
  },
  {
    id: "npc_ellis_wren",
    locationId: "market",
    name: "Ellis Wren",
    role: "Relic Appraiser",
    demeanor: "Polite, distant, and delighted by cursed valuables",
    specialty: "artifact valuation",
    flavor: "Ellis can tell if a trinket is holy, stolen, or merely haunted.",
  },
  {
    id: "npc_maera_fog",
    locationId: "market",
    name: "Maera Fog",
    role: "Tallow Alchemist",
    demeanor: "Dry wit, ink-stained hands, and no fear of bad ingredients",
    specialty: "street tonics",
    flavor: "Maera bottles remedies that work better than they smell, which is saying something.",
  },
  {
    id: "npc_lyra_ashwell",
    locationId: "camp",
    name: "Lyra Ashwell",
    role: "Field Medic",
    demeanor: "Calm, precise, and hard to rattle",
    specialty: "triage and recovery",
    flavor: "Lyra stitches wounds with practiced speed and tells you which scars still matter.",
  },
  {
    id: "npc_benno_wild",
    locationId: "camp",
    name: "Benno Wild",
    role: "Beast Wrangler",
    demeanor: "Loud, cheerful, and delighted by dangerous animals",
    specialty: "camp beasts",
    flavor: "Benno can calm a mule, a wolf, or a panicked mercenary with the same whistle.",
  },
  {
    id: "npc_erin_dool",
    locationId: "tavern",
    name: "Erin Dool",
    role: "Glass Runner",
    demeanor: "Bright-eyed, nosy, and always carrying a tray",
    specialty: "backroom access",
    flavor: "Erin knows which booths are protected by vows and which are protected by knives.",
  },
  {
    id: "npc_kest_vane",
    locationId: "tavern",
    name: "Kest Vane",
    role: "Stage Confessor",
    demeanor: "Melancholic, theatrical, and unexpectedly kind",
    specialty: "performer contacts",
    flavor: "Kest trades applause for introductions and never misses a bad omen.",
  },
  {
    id: "npc_soren_mint",
    locationId: "market",
    name: "Soren Mint",
    role: "Charm Cutter",
    demeanor: "Precise, patient, and allergic to scams",
    specialty: "amulets and counterfeit spotting",
    flavor: "Soren can cut a curse out of silver if you give him enough light.",
  },
  {
    id: "npc_niva_salt",
    locationId: "market",
    name: "Niva Salt",
    role: "Fence Runner",
    demeanor: "Quick, amused, and gone before the deal feels real",
    specialty: "moving stolen goods",
    flavor: "Niva knows three exits from every stall and two lies for each one.",
  },
  {
    id: "npc_tovin_rake",
    locationId: "dungeon",
    name: "Tovin Rake",
    role: "Mapbone Cartographer",
    demeanor: "Nervous, brilliant, and ink-stained",
    specialty: "route maps",
    flavor: "Tovin sketches corridors from memory and charges by the lie.",
  },
  {
    id: "npc_sister_audra",
    locationId: "shrine",
    name: "Sister Audra",
    role: "Ashen Confessor",
    demeanor: "Compassionate, stern, and impossible to intimidate",
    specialty: "cleansing rites",
    flavor: "Sister Audra hears confessions, burns curses, and never asks the same question twice.",
  },
  {
    id: "npc_thalen_mort",
    locationId: "crypt",
    name: "Thalen Mort",
    role: "Mortuary Scribe",
    demeanor: "Dry, exact, and unbothered by tomb dust",
    specialty: "lineage records",
    flavor: "Thalen catalogs the dead by debt, title, and the shape of their regrets.",
  },
  {
    id: "npc_pella_drain",
    locationId: "sewers",
    name: "Pella Drain",
    role: "Drain Guide",
    demeanor: "Sharp, practical, and always wearing boots",
    specialty: "smuggler routes",
    flavor: "Pella knows every culvert that still smells like profit.",
  },
  {
    id: "npc_cedra_iron",
    locationId: "arena",
    name: "Cedra Iron",
    role: "Cutman",
    demeanor: "Blunt, efficient, and weirdly affectionate",
    specialty: "patching fighters",
    flavor: "Cedra can stop a bleed, set a bone, and restart a career.",
  },
];

export const ENEMIES: EnemyDescriptor[] = [
  {
    id: "enemy_woods_stalker",
    locationHint: "camp",
    name: "Woods Stalker",
    role: "Trail Assassin",
    threat: "Silent, agile, and armed with poisoned blades",
    hpTier: "renegade",
    flavor: "Shadows melt aside to reveal a hunter wearing your friend's cloak.",
  },
  {
    id: "enemy_reckless_ledger",
    locationHint: "tavern",
    name: "Reckless Ledger",
    role: "Gutter Enforcer",
    threat: "Charges in with a broken ledger turned weapon",
    hpTier: "champion",
    flavor: "His tattoos burn when he thinks about unpaid bets.",
  },
  {
    id: "enemy_abyssal_crystal",
    locationHint: "dungeon",
    name: "Abyssal Crystal",
    role: "Rift Wraith",
    threat: "Phasing shards that eat wards",
    hpTier: "nightmare",
    flavor: "Light refracts wrong around her, and your blood freezes in the glow.",
  },
  {
    id: "enemy_ledger_reaver",
    locationHint: "market",
    name: "Ledger Reaver",
    role: "Debt Collector",
    threat: "Crows that drain your stamina after each strike",
    hpTier: "champion",
    flavor: "He tallies ruinations while reaping limbs.",
  },
  {
    id: "enemy_ash_wolf_pack",
    locationHint: "camp",
    name: "Ash Wolf Pack",
    role: "Trail Maw",
    threat: "Pack hunters that flank and drag",
    hpTier: "renegade",
    flavor: "Their paws leave ember prints around the firelight.",
  },
  {
    id: "enemy_false_sentry",
    locationHint: "camp",
    name: "False Sentry",
    role: "Camp Infiltrator",
    threat: "Wears camp colors and attacks from inside",
    hpTier: "scout",
    flavor: "The watchman at the edge of camp is not a watchman.",
  },
  {
    id: "enemy_ale_bruiser",
    locationHint: "tavern",
    name: "Ale Bruiser",
    role: "Taproom Enforcer",
    threat: "Uses tankards, tables, and crowd cover",
    hpTier: "champion",
    flavor: "He fights like every tab in the room is his personal insult.",
  },
  {
    id: "enemy_masked_cutpurse",
    locationHint: "tavern",
    name: "Masked Cutpurse",
    role: "Stage Thief",
    threat: "Steals gold mid-fight and vanishes into applause",
    hpTier: "renegade",
    flavor: "The mask is cheap, but the blade work is expensive.",
  },
  {
    id: "enemy_counterfeit_hound",
    locationHint: "market",
    name: "Counterfeit Hound",
    role: "Forgery Hunter",
    threat: "Sniffs out weak signatures and weak throats",
    hpTier: "renegade",
    flavor: "It follows the smell of false seals and fresh fear.",
  },
  {
    id: "enemy_smoke_golem",
    locationHint: "market",
    name: "Smoke Golem",
    role: "Dockside Hazard",
    threat: "Smothers the alley and crushes stalls",
    hpTier: "champion",
    flavor: "It was built to erase evidence and learned to enjoy the work.",
  },
  {
    id: "enemy_rune_horror",
    locationHint: "dungeon",
    name: "Rune Horror",
    role: "Seal Breaker",
    threat: "Detonates ancient wards when struck",
    hpTier: "nightmare",
    flavor: "Old glyphs crawl over its skin and flash before the hit lands.",
  },
  {
    id: "enemy_reliquary_imp",
    locationHint: "shrine",
    name: "Reliquary Imp",
    role: "Sanctum Defiler",
    threat: "Steals offerings and taints incense",
    hpTier: "scout",
    flavor: "Its hands are sticky with candle wax and stolen prayers.",
  },
  {
    id: "enemy_bone_herald",
    locationHint: "crypt",
    name: "Bone Herald",
    role: "Tomb Herald",
    threat: "Commands ossuaries with a bell",
    hpTier: "champion",
    flavor: "It announces your death long before it swings.",
  },
  {
    id: "enemy_sump_leech",
    locationHint: "sewers",
    name: "Sump Leech",
    role: "Drain Parasite",
    threat: "Drains stamina from the dark water",
    hpTier: "scout",
    flavor: "It clings to the underside of bridges and patience.",
  },
  {
    id: "enemy_sand_basilisk",
    locationHint: "arena",
    name: "Sand Basilisk",
    role: "Pit Beast",
    threat: "Turns momentum into stone",
    hpTier: "champion",
    flavor: "The arena sands harden wherever its gaze lingers.",
  },
];

export const NPCS_BY_ID = Object.fromEntries(NPCS.map((npc) => [npc.id, npc]));
export const ENEMIES_BY_ID = Object.fromEntries(ENEMIES.map((enemy) => [enemy.id, enemy]));
export const NPCS_BY_LOCATION: Record<string, NpcDescriptor[]> = NPCS.reduce((acc, npc) => {
  acc[npc.locationId] = [...(acc[npc.locationId] ?? []), npc];
  return acc;
}, {} as Record<string, NpcDescriptor[]>);
export const ENEMIES_BY_LOCATION: Record<string, EnemyDescriptor[]> = ENEMIES.reduce((acc, enemy) => {
  acc[enemy.locationHint] = [...(acc[enemy.locationHint] ?? []), enemy];
  return acc;
}, {} as Record<string, EnemyDescriptor[]>);
