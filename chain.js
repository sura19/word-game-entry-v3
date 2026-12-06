// chain.js — the CHAIN LINK rule of LETTER THIEF v3: every word from round 2
// on must START with the last letter of the word before it (THUMP → P…).
// One file, one job: the chain itself — what links, what is valid, and
// whether a rack can answer the chain at all.
import { WORDS, isWord } from './words.js';

// The letter the next word must start with: the last letter of `word`.
export function chainStartFor(word) {
  return word[word.length - 1].toUpperCase();
}

// Is `word` a legal link in the chain? Round 1 has no chain (null start).
// A waived chain (no dictionary word can link it) never blocks the player.
export function chainValid(word, chainStart, chainWaived) {
  if (!chainStart || chainWaived) return true;
  return word[0].toUpperCase() === chainStart;
}

// Is there ANY dictionary word that can link this chain: starting with
// `chainStart` and, when a letter is demanded, containing it too? If not,
// the round waives the chain rather than stranding the player — a rule the
// player sees on screen, not a hidden dead end.
export function chainPossible(chainStart, required) {
  if (!chainStart) return true;
  const start = chainStart.toLowerCase();
  const need = required ? required.toLowerCase() : null;
  for (const w of WORDS) {
    if (w.length < 3 || w.length > 6) continue;
    if (!w.startsWith(start)) continue;
    if (need && !w.includes(need)) continue;
    return true;
  }
  return false;
}

// Can this rack spell at least one chain-legal word? The rack builder calls
// this before dealing, so a round never opens without an answer.
export function rackHasAnswer(rackLetters, required, chainStart, chainWaived) {
  const counts = {};
  for (const letter of rackLetters) counts[letter] = (counts[letter] ?? 0) + 1;
  const canSpell = (word) => {
    const need = {};
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] ?? 0) + 1;
      if (need[ch] > (counts[ch] ?? 0)) return false;
    }
    if (required && !word.toUpperCase().includes(required)) return false;
    if (!chainValid(word, chainStart, chainWaived)) return false;
    return true;
  };
  for (const w of WORDS) {
    if (w.length < 3 || w.length > 6) continue;
    if (canSpell(w)) return true;
  }
  return false;
}

// The chain, as the player reads it: "THUMP → P".
export function chainLabel(prevWord, chainStart) {
  if (!prevWord || !chainStart) return '';
  return `${prevWord} → ${chainStart}`;
}
