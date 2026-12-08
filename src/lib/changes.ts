/**
 * Monotonic change cursor for GET /api/v1/gemstones/changes.
 * Millisecond time × 1000 plus an in-process counter keeps ordering stable
 * across workers without a shared Redis counter. Consumers treat it as opaque.
 */
let counter = 0;
let lastMs = 0;
export function nextChangeSeq(): bigint {
  const ms = Date.now();
  if (ms === lastMs) counter = (counter + 1) % 1000;
  else {
    lastMs = ms;
    counter = 0;
  }
  return BigInt(ms) * 1000n + BigInt(counter);
}
