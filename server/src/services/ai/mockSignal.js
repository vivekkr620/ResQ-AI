import crypto from "crypto";

export function stableHashToUnit(input) {
  const hash = crypto.createHash("sha256").update(String(input || "")).digest();
  // Take first 6 bytes for deterministic fraction.
  const n = hash.readUIntBE(0, 6);
  return n / 0xffffffffffff; // 48-bit max
}

export function pickByWeight(items, unit) {
  const total = items.reduce((acc, it) => acc + (it.weight ?? 1), 0);
  let r = unit * total;
  for (const it of items) {
    const w = it.weight ?? 1;
    if (r <= w) return it.value;
    r -= w;
  }
  return items[items.length - 1]?.value;
}

export function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

export function confidenceFromUnit(unit, { min = 0.55, max = 0.97 } = {}) {
  const v = min + (max - min) * clamp01(unit);
  return Math.round(v * 100) / 100;
}

