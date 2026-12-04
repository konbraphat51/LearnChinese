// Seedable pseudo-random number generator and sampling helpers (deterministic tests).

/** A random source returning floats in [0, 1). */
export type SourceRandom = () => number;

/** Creates a mulberry32 generator from a 32-bit seed. */
export function createRandom(seed: number = Date.now()): SourceRandom {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns a shuffled copy of the array (Fisher–Yates). */
export function shuffleArray<T>(items: readonly T[], random: SourceRandom): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/** Picks one element uniformly; throws on an empty array. */
export function pickItem<T>(items: readonly T[], random: SourceRandom): T {
  if (items.length === 0) throw new Error("Cannot pick from an empty array");
  return items[Math.floor(random() * items.length)] as T;
}

/** Picks one element with probability proportional to its weight. */
export function pickWeighted<T>(items: readonly T[], weights: readonly number[], random: SourceRandom): T {
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) return pickItem(items, random);
  let threshold = random() * total;
  for (let i = 0; i < items.length; i++) {
    threshold -= Math.max(0, weights[i] ?? 0);
    if (threshold < 0) return items[i] as T;
  }
  return items[items.length - 1] as T;
}

/** Creates a short random identifier. */
export function createId(random: SourceRandom = Math.random): string {
  return Array.from({ length: 12 }, () => Math.floor(random() * 36).toString(36)).join("");
}
