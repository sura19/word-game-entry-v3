// main.js — the entry point: build the game, wire input, render.
// URL scenes for screenshots: ?shot=howto|play|steal|end&seed=N renders a
// deterministic scene; without them, a fresh game starts on the how-to screen.
import { mulberry32 } from './rng.js';
import { newGame } from './rules.js';
import { render } from './render.js';
import { bindClicks, bindKeys } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

let state = shot ? applyShot(shot, seed) : newGame(mulberry32((Math.random() * 1e9) | 0));
if (!shot) state.phase = 'howto'; // a fresh game opens on the how-to screen

// A fresh game keeps the same state object, so the listeners keep working.
function restart() {
  const fresh = newGame(mulberry32((Math.random() * 1e9) | 0));
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
  state.phase = 'howto';
}

function rerender() {
  render(state);
}

bindClicks(state, rerender, restart);
bindKeys(state, rerender, restart);
rerender();

// Exposed for automated testing only: the live state and its rules.
window.__letterThief = { get state() { return state; }, restart };
