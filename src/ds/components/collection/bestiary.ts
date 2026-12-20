/**
 * Story data for the collections: sightings of the Bugs of Nexus Prime,
 * generated (deterministic), as many as asked.
 */

export type Sighting = {
  id: number;
  creature: string;
  sector: string;
  threat: "ok" | "warn" | "error";
  hits: number;
};

const CREATURES = [
  "NullKrab",
  "Loop Mantis",
  "Race Scorpion",
  "Cache Beetle",
  "Off-by-One Locust",
  "Deadlock Lobster",
  "Dependency Spider",
  "Memory Leech",
  "Phantom Ant",
  "Merge Kraken",
  "Latency Wasp",
  "Stack Overflow Hermit",
];

const SECTORS = [
  "Haute-Stack",
  "Ligne Zéro",
  "Marée Glitch",
  "Essaim Rouge",
  "Brèche de Corruption",
  "Faille du Deadlock",
];

const THREATS: Sighting["threat"][] = ["ok", "warn", "error"];

export function sightings(count: number, from = 0): Sighting[] {
  return Array.from({ length: count }, (_, k) => {
    const i = from + k;
    return {
      id: i + 1,
      creature: `${CREATURES[i % CREATURES.length]} #${String(i + 1).padStart(5, "0")}`,
      sector: SECTORS[(i * 7) % SECTORS.length] as string,
      threat: THREATS[(i * 5) % THREATS.length] as Sighting["threat"],
      hits: (i * 37) % 997,
    };
  });
}

/** Rank of an entry of the bestiary. */
export type Rank = "COMMUN" | "RARE" | "ÉPIQUE" | "BOSS";

/** An entry of the bestiary of Nexus Prime, for the card stories. */
export type BestiaryEntry = {
  id: number;
  name: string;
  rank: Rank;
  lore: string;
  threat: string;
  sector: string;
  signal: string;
};

const CREATURE_LORE: Record<string, string> = {
  NullKrab: "Ses pinces se referment sur le vide, et le vide se referme sur vous.",
  "Loop Mantis": "Elle prie sans fin la même prière, jusqu'à l'épuisement du monde.",
  "Race Scorpion": "Il frappe deux fois au même instant ; une seule frappe compte.",
  "Cache Beetle": "Il garde en carapace des vérités mortes depuis longtemps.",
  "Off-by-One Locust": "Toujours un de trop, toujours un de moins : la nuée ne se compte pas.",
  "Deadlock Lobster": "Deux pinces, deux verrous, et plus rien ne bouge jamais.",
  "Dependency Spider": "Chaque fil tire un autre fil ; la toile entière vient avec.",
  "Memory Leech": "Elle boit la mémoire goutte à goutte et ne rend jamais rien.",
  "Phantom Ant": "Elle disparaît dès qu'on la regarde. Les capteurs mentent.",
  "Merge Kraken": "Ses tentacules mêlent deux histoires en une seule hérésie.",
  "Latency Wasp": "Sa piqûre arrive toujours après la douleur.",
  "Stack Overflow Hermit": "Sa coquille s'empile sur elle-même jusqu'à l'effondrement.",
};

const BOSS_LORE: Record<string, string> = {
  "The Monolith Exception": "Une faute si vaste qu'aucun bloc ne peut la rattraper.",
  "The Dependency Leviathan": "Il traîne derrière lui mille versions qui ne s'accordent pas.",
  "Chrono Race Prime": "Il a déjà gagné la course que vous n'avez pas encore lancée.",
  "The Merge Cataclysm": "Toutes les branches convergent vers lui, et brûlent.",
  "The Infinite Swarm": "La boucle sans sortie, devenue armée.",
  "The Grand Deadlock": "Chaque thread de la ville attend un autre, pour toujours.",
  "The Memory Devourer": "Il ne libère rien. Il n'a jamais rien libéré.",
  "The Heisen Sovereign": "Observez-le et il change ; ignorez-le et il règne.",
  "The Container Colossus": "Des couches sur des couches, et au fond, rien.",
  "The Stack Abyss": "Le dernier appel avant que la pile ne touche le fond.",
};

const CREATURE_NAMES = Object.keys(CREATURE_LORE);
const BOSS_NAMES = Object.keys(BOSS_LORE);
const RANKS: Rank[] = ["COMMUN", "COMMUN", "RARE", "COMMUN", "ÉPIQUE", "RARE"];
const LEVELS = ["Basse", "Moyenne", "Haute", "Critique"];

/**
 * The 12 creatures and the 10 bosses, repeated with serial numbers: a boss
 * every 11 entries, the creatures in between.
 */
export function bestiary(count: number): BestiaryEntry[] {
  return Array.from({ length: count }, (_, i) => {
    const serial = String(i + 1).padStart(4, "0");
    const boss = i % 11 === 10;
    const base = boss
      ? (BOSS_NAMES[Math.floor(i / 11) % BOSS_NAMES.length] as string)
      : (CREATURE_NAMES[(i - Math.floor(i / 11)) % CREATURE_NAMES.length] as string);
    return {
      id: i + 1,
      name: `${base} #${serial}`,
      rank: boss ? "BOSS" : (RANKS[(i * 5) % RANKS.length] as Rank),
      lore: (boss ? BOSS_LORE[base] : CREATURE_LORE[base]) as string,
      threat: boss ? "Apocalyptique" : (LEVELS[(i * 3) % LEVELS.length] as string),
      sector: SECTORS[(i * 7) % SECTORS.length] as string,
      signal: `${(i * 37) % 100} %`,
    };
  });
}
