// meter.js — the HEIST METER of LETTER THIEF v3: every letter won back
// fills one of three segments; a full meter means the NEXT word scores
// double ("HEIST READY"), then the meter empties. One file, one job: the
// meter's fill, its doubling, and what it looks like on screen.
export const METER_MAX = 3;

// One reclaim fills one segment. A full meter arms the doubling for the
// next word — it does not pay the word that filled it.
export function applyReclaimToMeter(state) {
  state.meter += 1;
  if (state.meter >= METER_MAX) {
    state.meter = METER_MAX;
    state.meterReady = true;
  }
}

// The meter pays out on the word that uses it, then empties. Returns true
// when this word was the one the meter doubled.
export function consumeMeter(state) {
  if (!state.meterReady) return false;
  state.meter = 0;
  state.meterReady = false;
  state.meterTriggers += 1;
  return true;
}

// Does this word score double from the meter? (The final round doubles too.)
export function meterDoubles(state) {
  return state.meterReady;
}

// The meter as three segments on screen: filled or empty.
export function meterSegments(state) {
  const out = [];
  for (let i = 0; i < METER_MAX; i++) out.push(i < state.meter);
  return out;
}

// The meter, as the player reads it on screen.
export function meterLabel(state) {
  if (state.meterReady) return 'HEIST READY — next word ×2';
  return `HEIST ${state.meter}/${METER_MAX}`;
}
