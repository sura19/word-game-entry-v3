// input.js — every way a player drives the game: mouse clicks on tiles and
// buttons, and the keyboard (type letters, ENTER, BACKSPACE, Shift+S,
// Shift+V, ESC). One file, one job: translate input into game actions,
// then re-render. Shift+S and Shift+V are commands; a plain S or V is a
// letter and picks its tile, so the commands never steal a keystroke from
// a word being spelled.
import {
  pickTile,
  pickLetter,
  unpickLast,
  clearPick,
  shuffleRack,
  submitWord,
  advance,
  startRound,
} from './rules.js';
import { bankToVault, useVault } from './vault.js';

// A click anywhere in the app: buttons and tiles carry data-action.
export function bindClicks(state, rerender, restart) {
  document.getElementById('screen').addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'pick') {
      const index = Number(target.dataset.index);
      const tile = state.rack[index];
      if (!tile) return;
      if (tile.picked) {
        // Clicking a picked tile un-picks it.
        const at = state.picked.indexOf(index);
        if (at !== -1) {
          state.picked.splice(at, 1);
          tile.picked = false;
        }
      } else {
        pickTile(state, index);
      }
    } else if (action === 'submit') {
      submitWord(state);
    } else if (action === 'clear') {
      clearPick(state);
    } else if (action === 'shuffle') {
      shuffleRack(state);
    } else if (action === 'vault') {
      useVault(state);
    } else if (action === 'bank') {
      bankToVault(state);
    } else if (action === 'advance') {
      advance(state);
    } else if (action === 'start') {
      if (state.phase === 'howto') {
        if (state.history.length === 0 && state.round === 1 && state.score === 0) {
          startRound(state);
        } else {
          state.phase = 'play';
        }
      }
    } else if (action === 'howto') {
      state.phase = 'howto';
    } else if (action === 'restart') {
      restart();
    }
    rerender();
  });
}

// The keyboard: letters pick tiles, ENTER submits or advances, BACKSPACE
// undoes one tile, S shuffles the rack, V swaps the vault letter in,
// ESC clears the word.
export function bindKeys(state, rerender, restart) {
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (state.phase === 'howto' && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      if (state.history.length === 0 && state.round === 1 && state.score === 0) startRound(state);
      else state.phase = 'play';
      rerender();
      return;
    }
    if (state.phase === 'steal' && key === 'Enter') {
      event.preventDefault();
      advance(state);
      rerender();
      return;
    }
    if (state.phase === 'end' && key === 'Enter') {
      event.preventDefault();
      restart();
      rerender();
      return;
    }
    if (state.phase !== 'play') return;
    if ((key === 's' || key === 'S') && event.shiftKey) {
      // Shift+S shuffles the rack. A plain S is a letter and picks its tile,
      // so the shuffle never steals a keystroke from a word being spelled.
      shuffleRack(state);
      rerender();
    } else if ((key === 'v' || key === 'V') && event.shiftKey) {
      // Shift+V swaps the vault letter in. A plain V is a letter and picks
      // its tile, for the same reason.
      useVault(state);
      rerender();
    } else if (/^[a-zA-Z]$/.test(key)) {
      pickLetter(state, key);
      rerender();
    } else if (key === 'Enter') {
      event.preventDefault();
      submitWord(state);
      rerender();
    } else if (key === 'Backspace') {
      event.preventDefault();
      unpickLast(state);
      rerender();
    } else if (key === 'Escape') {
      clearPick(state);
      rerender();
    }
  });
}
