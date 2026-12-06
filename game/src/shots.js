// shots.js — deterministic scenes for screenshots: ?shot=howto|play|steal|end
// with &seed=N. Every scene is built by playing the real game with a seeded
// RNG, so the screenshots are true renders of the app, reproducible from the
// URL alone. The scenes are chosen to show the v3 twist at its best: the
// play scene has a reclaim streak alive, the vault banked and the meter at
// 2/3; the steal scene freezes on the third reclaim — HEIST READY; and the
// end scene shows a full seven-round heist with the chain, the vault spent
// and the meter fired.
import { mulberry32 } from './rng.js';
import { TOTAL_ROUNDS, newGame, startRound, submitWord, pickLetter, currentWord, scoreWord } from './rules.js';
import { bankToVault, useVault } from './vault.js';
import { chainValid } from './chain.js';
import { WORDS } from './words.js';

// A word the current rack can spell, honoring the thief's demanded letter
// and the chain's first letter. When `minRansomScore` is set, only words
// whose ransom score beats it count — that is how a scene plays a reclaim
// instead of a plain word.
function findSpellableWord(state, rng, minRansomScore) {
  const counts = {};
  for (const t of state.rack) counts[t.letter] = (counts[t.letter] ?? 0) + 1;
  const canSpell = (word) => {
    const need = {};
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) return false;
    }
    if (state.required && !word.toUpperCase().includes(state.required)) return false;
    if (!chainValid(word, state.chainStart, state.chainWaived)) return false;
    return true;
  };
  let candidates = WORDS.filter((w) => w.length >= 4 && w.length <= 6 && canSpell(w));
  if (minRansomScore) {
    const beating = candidates.filter((w) => scoreWord(state, w).ransomScore >= minRansomScore);
    if (beating.length) candidates = beating;
  }
  if (!candidates.length) return null;
  return candidates[Math.floor(rng() * candidates.length)];
}

// Play one round for real: pick a spellable word, submit it. Prefer a word
// that beats the ransom, so the scenes show reclaims happening. When `bank`
// is true and the vault is empty, a reclaimed letter is banked right away —
// the scenes show the vault in use. (The steal scene plays with bank off,
// so its card can show the BANK button beside HEIST READY.)
function playOneRound(state, rng, bank = true) {
  const ransom = state.required ? state.ransom : 0;
  const word = findSpellableWord(state, rng, ransom || undefined);
  if (!word) return false;
  for (const ch of word.toUpperCase()) pickLetter(state, ch);
  if (currentWord(state).toUpperCase() !== word.toUpperCase()) return false;
  const ok = submitWord(state);
  if (bank && ok && state.steal && state.steal.reclaimed && !state.vault && !state.vaultUsed) {
    bankToVault(state);
  }
  return ok;
}

// Move past the steal card: next round, or the results screen.
function advanceRound(state) {
  if (state.phase !== 'steal') return false;
  if (state.round >= TOTAL_ROUNDS) {
    state.phase = 'end';
    state.steal = null;
  } else {
    state.round += 1;
    startRound(state);
  }
  return true;
}

export function applyShot(shot, seed) {
  const rng = mulberry32(seed);
  const state = newGame(rng);

  if (shot === 'howto') {
    state.phase = 'howto';
    return state;
  }

  // Every other scene plays the first three rounds for real, reclaiming the
  // stolen letter in rounds 2 and 3, so the meter stands at 2/3 and the
  // vault holds the first letter won back.
  state.phase = 'play';
  for (let r = 0; r < 3; r++) {
    if (!playOneRound(state, rng)) break;
    advanceRound(state);
  }

  if (shot === 'play') {
    // Round 4 in progress: a word half-built, so the display shows a word
    // being formed, with the live score preview to match. Prefer a 5-6
    // letter word so the partial word is genuinely unfinished.
    let word = null;
    for (let i = 0; i < 10 && !word; i++) {
      const cand = findSpellableWord(state, rng);
      if (cand && cand.length >= 5) word = cand;
    }
    if (!word) word = findSpellableWord(state, rng);
    if (word) {
      const partial = word.toUpperCase().slice(0, 4);
      for (const ch of partial) pickLetter(state, ch);
    }
    state.phase = 'play';
    return state;
  }

  if (shot === 'steal') {
    // Round 4: submit a word that beats the ransom and freeze on the steal
    // card showing the third reclaim — the meter full, HEIST READY. A single
    // seed is not guaranteed a reclaim on round 4, so try sibling seeds
    // (derived from the same seed, still deterministic) until one reclaims
    // with the meter full; the first fully played attempt is the fallback if
    // none does. The hit is rare — a reclaim in round 3 raises round 4's
    // ransom, so the third reclaim lands in roughly 1 of 200 attempts —
    // hence the wide search. It stays deterministic: same seed, same card.
    let fallback = null;
    for (let attempt = 0; attempt < 300; attempt++) {
      const rng2 = mulberry32(seed * 1000 + attempt);
      const trial = newGame(rng2);
      trial.phase = 'play';
      let ok = true;
      for (let r = 0; r < 3; r++) {
        if (!playOneRound(trial, rng2, false)) { ok = false; break; }
        advanceRound(trial);
      }
      if (!ok) continue;
      const word = findSpellableWord(trial, rng2, trial.required ? trial.ransom : undefined);
      if (!word) continue;
      for (const ch of word.toUpperCase()) pickLetter(trial, ch);
      if (!submitWord(trial)) continue;
      if (!fallback) fallback = trial;
      if (trial.steal && trial.steal.reclaimed && trial.steal.meterReadyNow) return trial;
    }
    return fallback || state;
  }

  if (shot === 'end') {
    // Play the game out to the results screen. On round 5, spend the vault
    // once before spelling, so the end screen shows it used.
    let guard = 0;
    while (state.phase !== 'end' && guard < 20) {
      guard += 1;
      if (state.phase === 'play') {
        if (state.round === 5 && state.vault && !state.vaultUsed) useVault(state);
        if (!playOneRound(state, rng)) break;
      } else if (state.phase === 'steal') {
        advanceRound(state);
      } else {
        break;
      }
    }
    return state;
  }

  state.phase = 'howto';
  return state;
}
