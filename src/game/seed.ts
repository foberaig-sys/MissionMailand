// Das Los eines Spiels: eine Zahl, aus der sich alle zufälligen Reihenfolgen ergeben. So muss sich die App nur sie merken,
// und trotzdem bleibt jede Mission gleich, sooft man sie ansieht.

/** Neues Los. 0 ist für Spiele reserviert, die noch ohne Los begonnen haben. */
export const newSeed = (random: () => number = Math.random) => 1 + Math.floor(random() * 0x7ffffffe);

/** Zufallsfolge, die für dasselbe Los und denselben Zweck immer gleich ist (Mulberry32). */
function sequence(seed: number, purpose: string): () => number {
  let a = seed;
  for (const c of purpose) a = Math.imul(a ^ c.charCodeAt(0), 0x5bd1e995) ^ (a >>> 13);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

/** Die Liste in der Reihenfolge dieses Spiels. Ohne Los bleibt sie, wie sie ist. */
export function mixed<T>(list: readonly T[], seed: number, purpose: string): readonly T[] {
  if (!seed) return list;
  const random = sequence(seed, purpose);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
