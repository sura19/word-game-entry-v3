// vault.js — THE VAULT of LETTER THIEF v3: one letter won back from the
// thief can be banked here, and once per game the player swaps one rack tile
// for the banked letter. One file, one job: the vault's state and its rules.
import { LETTER_VALUES } from './words.js';
import { rackHasAnswer } from './chain.js';

// Bank the letter just won back (on the steal card) into the vault.
// Only when a letter was reclaimed, the vault is empty, and it has not been
// spent yet — the vault holds one letter, and only one.
export function bankToVault(state) {
  if (state.phase !== 'steal' || !state.steal || !state.steal.reclaimed) return false;
  if (state.vault || state.vaultUsed) return false;
  const letter = state.steal.wonBackLetter;
  if (!letter) return false;
  state.vault = { letter, bankedRound: state.round };
  state.steal.vaultBankable = false;
  state.feedback = { kind: 'good', text: `${letter} is banked in the vault — swap it in once, any round.` };
  return true;
}

// Can the vault be used right now? A letter banked, not yet spent, in play.
export function canUseVault(state) {
  return state.phase === 'play' && !!state.vault && !state.vaultUsed;
}

// Swap the banked letter in for the lowest-value unpicked tile — never the
// letter the thief demands, never the chain's first letter, and never a swap
// that would leave the rack without an answer to the round. The swap tries
// tiles from lowest value up and takes the first that keeps a chain-legal
// word spellable; if no tile can be swapped safely, the vault waits. One
// use per game.
export function useVault(state) {
  if (!canUseVault(state)) return false;
  const vaultLetter = state.vault.letter;
  const candidates = [];
  for (let i = 0; i < state.rack.length; i++) {
    const tile = state.rack[i];
    if (tile.picked) continue;
    if (tile.letter === state.required) continue;
    if (tile.letter === state.chainStart) continue;
    candidates.push(i);
  }
  candidates.sort((a, b) => state.rack[a].value - state.rack[b].value);
  for (const index of candidates) {
    const letters = state.rack.map((t) => t.letter);
    letters[index] = vaultLetter;
    if (!rackHasAnswer(letters, state.required, state.chainStart, state.chainWaived)) continue;
    const oldLetter = state.rack[index].letter;
    state.rack[index] = { letter: vaultLetter, value: LETTER_VALUES[vaultLetter] ?? 1, picked: false };
    state.vaultUsed = true;
    state.vaultUsedRound = state.round;
    state.feedback = {
      kind: 'good',
      text: `Vault! Swapped ${oldLetter} for ${vaultLetter} — the vault is spent for this game.`,
    };
    return true;
  }
  state.feedback = { kind: 'bad', text: 'The vault cannot swap right now — every tile keeps the chain alive.' };
  return false;
}

// The vault, as the player reads it on screen.
export function vaultLabel(state) {
  if (!state.vault) return 'empty';
  if (state.vaultUsed) return `${state.vault.letter} · spent round ${state.vaultUsedRound}`;
  return `${state.vault.letter} · banked round ${state.vault.bankedRound}`;
}
