# LETTER THIEF v3 — make.fun entry

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sura19/word-game-entry-v3/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sura19/word-game-entry-v3/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Spell a word. Lose a letter. Steal it back — then chain it, bank it, and double it.**

LETTER THIEF v3 keeps everything that made v2 climb (reclaim the stolen
letter by beating its ransom, reclaim streak +6/+12/+18, round bounty +8,
final heist ×2) and adds three twists you can see on every screenshot:

- **⛓ CHAIN LINK.** From round 2, each word must START with the last
  letter of the word before it (CLAMP → PRICK). The chain is on the banner,
  the first tile is gold-outlined, and the history shows one unbroken chain.
- **🗝️ THE VAULT.** A letter you win back can be banked in the vault — and
  once per game you swap it in for a rack tile (button or V key). Save it
  for the round that needs it.
- **💰 HEIST METER.** Every reclaim fills one of three segments. A full
  meter means your NEXT word scores double — before the final heist even
  starts.

## How to play

1. Click tiles (or type letters) to spell a word of 3 or more letters.
2. Press ENTER to submit. Real words only — the dictionary decides.
3. The thief steals your best letter and sets its ransom.
4. Your next word MUST use the stolen letter AND start with the chain
   letter — beat the ransom to win it back. 7 rounds — outsmart him!

Long words score more: letter values plus a length bonus, plus the round
bounty. The rack is always built around real words, so a word is always
possible — even the one the thief and the chain demand together.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No install, no network, no build step. Keyboard: type letters, ENTER submits,
BACKSPACE undoes, S shuffles, V swaps the vault letter in, ESC clears.

Deterministic screenshot scenes: `?shot=howto|play|steal|end&seed=N`.

## Files

- `game/` — the game: `index.html`, `style.css`, `src/` (one file, one job:
  `rng.js`, `words.js`, `rules.js`, `chain.js`, `vault.js`, `meter.js`,
  `render.js`, `input.js`, `shots.js`, `main.js`)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  dossier library (`vendor/makefun-game.ts`, unchanged)
- `screenshots/` — 4 real renders of the game in a browser
