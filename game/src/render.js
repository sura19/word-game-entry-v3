// render.js — what the player sees: the how-to-play screen, the board, the
// steal card, and the results. One file, one job: turn the state into HTML.
//
// Every screen is built to fill a 1280×720 frame edge to edge and to stay
// readable at a glance when shrunk: big type, high contrast, no text near
// an edge, nothing empty, and the thief's business — the demand, the ransom,
// the chain, the vault, the heist meter — always on screen, never hidden
// behind a dimmed overlay.
import { TOTAL_ROUNDS, BOUNTY_POINTS, currentWord, rankFor, scoreWord } from './rules.js';
import { WORD_COUNT, isWord } from './words.js';
import { chainLabel } from './chain.js';
import { vaultLabel } from './vault.js';
import { meterSegments, meterLabel } from './meter.js';

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function streakBadge(state) {
  if (state.streak > 0) return `<span class="hud-streak hot">🔥 STREAK ×${state.streak}</span>`;
  return '<span class="hud-streak">STREAK —</span>';
}

function meterBadge(state) {
  const segs = meterSegments(state)
    .map((filled) => `<span class="meter-seg${filled ? ' filled' : ''}"></span>`)
    .join('');
  const label = meterLabel(state);
  return `<span class="hud-meter${state.meterReady ? ' ready' : ''}">💰 ${segs} ${label}</span>`;
}

function header(state) {
  const best = state.bestWord ? `${esc(state.bestWord.word)} +${state.bestWord.points}` : '—';
  return `
  <header class="hud">
    <div class="hud-brand">🕵️ LETTER&nbsp;THIEF</div>
    <div class="hud-mid">ROUND ${state.round} / ${TOTAL_ROUNDS}</div>
    <div class="hud-right">
      <span class="hud-score">SCORE <b>${state.score}</b></span>
      <span class="hud-best">BEST <b>${best}</b></span>
      ${streakBadge(state)}
      ${meterBadge(state)}
    </div>
  </header>`;
}

function demandBanner(state) {
  if (state.round === 1 || !state.required) {
    return `<div class="demand demand-free">ROUND 1 IS FREE — SPELL ANY WORD · BOUNTY ${state.bounty}+ = +${BOUNTY_POINTS} · ⛓ CHAIN STARTS NEXT ROUND</div>`;
  }
  const finalNote = state.round === TOTAL_ROUNDS ? ' · FINAL HEIST ×2' : '';
  const meterNote = state.meterReady ? ' · 💰 HEIST READY ×2' : '';
  const chainBit = state.chainWaived
    ? `<span class="chain-bit waived">⛓ CHAIN WAIVED — NO WORD LINKS ${esc(state.prevWord)} → ${esc(state.chainStart)}</span>`
    : `<span class="chain-bit">⛓ CHAIN: ${esc(chainLabel(state.prevWord, state.chainStart))}___</span>`;
  return `<div class="demand">${chainBit} · DEMANDS <span class="demand-letter">${esc(state.required)}</span> — BEAT RANSOM ${state.ransom} · BOUNTY ${state.bounty}+ = +${BOUNTY_POINTS}${finalNote}${meterNote}</div>`;
}

function pouchPanel(state) {
  const letters = state.pouch.length
    ? state.pouch.map((p) => `<span class="pouch-tile" title="stolen round ${p.round}, ransom ${p.ransom}">${esc(p.letter)}</span>`).join('')
    : '<span class="pouch-empty">empty… for now</span>';
  const won = state.wonBack.length
    ? state.wonBack.map((p) => `<span class="won-tile">${esc(p.letter)}</span>`).join('')
    : '<span class="pouch-empty">none yet — win one back!</span>';
  return `
  <div class="pouch">
    <div class="pouch-title">👁️ THE THIEF'S POUCH <span class="pouch-count">${state.pouch.length} STOLEN</span></div>
    <div class="pouch-letters">${letters}</div>
    <div class="pouch-title won-title">✅ WON BACK <span class="pouch-count">${state.wonBack.length} RECLAIMED</span></div>
    <div class="pouch-letters">${won}</div>
  </div>`;
}

function vaultPanel(state) {
  const body = state.vault
    ? `<span class="vault-tile">${esc(state.vault.letter)}</span><span class="vault-note">${state.vaultUsed ? `spent round ${state.vaultUsedRound}` : `banked round ${state.vault.bankedRound} — swap it in once`}</span>`
    : '<span class="pouch-empty">empty — win a letter back to bank it</span>';
  return `
  <div class="vault">
    <div class="pouch-title">🗝️ THE VAULT <span class="pouch-count">${state.vaultUsed ? 'SPENT' : state.vault ? '1 LETTER BANKED' : '0 BANKED'}</span></div>
    <div class="vault-body">${body}</div>
  </div>`;
}

function historyList(state) {
  if (!state.history.length) return '<div class="history-empty">No words yet — the thief is waiting.</div>';
  return state.history
    .map(
      (h) =>
        `<div class="history-row"><span>R${h.round}</span><b>${esc(h.word)}</b><span class="chain-link">${h.chainFrom ? `⛓ ${esc(h.chainFrom)}→` : ''}</span><span>${h.reclaimed ? '✅ ' : ''}+${h.points}</span></div>`,
    )
    .join('');
}

function rackTiles(state) {
  return state.rack
    .map(
      (tile, i) => `<button class="tile${tile.picked ? ' picked' : ''}${state.required && tile.letter === state.required ? ' demanded' : ''}${state.chainStart && !state.chainWaived && tile.letter === state.chainStart ? ' chainstart' : ''}" data-action="pick" data-index="${i}" ${state.phase !== 'play' ? 'disabled' : ''}>
        <span class="tile-letter">${esc(tile.letter)}</span><span class="tile-value">${tile.value}</span>
      </button>`,
    )
    .join('');
}

// Live score preview: the maths of the word as it is being built, so every
// tile click answers "what is this worth, and does it win the letter back?"
function scorePreview(state) {
  const word = currentWord(state);
  if (word.length < 3) {
    return `<div class="preview">Pick ${3 - word.length} more letter${3 - word.length === 1 ? '' : 's'} to see what this word scores.</div>`;
  }
  if (state.chainStart && !state.chainWaived && word[0] !== state.chainStart) {
    return `<div class="preview preview-bad">"${esc(word)}" breaks the chain — it must start with ${esc(state.chainStart)} (${esc(state.prevWord)} → ${esc(state.chainStart)}…).</div>`;
  }
  if (!isWord(word)) {
    return `<div class="preview preview-bad">"${esc(word)}" is not in the dictionary — it scores nothing.</div>`;
  }
  const p = scoreWord(state, word);
  const bits = [`letters ${p.letters}`, `length +${p.length}`];
  if (p.bountyHit) bits.push(`bounty +${p.bounty}`);
  let verdict;
  if (state.required) {
    verdict = p.reclaimed
      ? `— beats the ransom ${state.ransom}, wins ${esc(state.required)} back +${p.reclaim}!`
      : `— ransom ${state.ransom} not beaten, ${esc(state.required)} stays stolen.`;
  } else {
    verdict = '— round 1 is free, nothing to win back.';
  }
  const meterBit = p.meterDoubled ? ' ×2 heist meter' : p.doubled ? ' ×2 final heist' : '';
  return `<div class="preview">${esc(word)} — ${bits.join(' + ')} = ${p.ransomScore}${meterBit} ${verdict}</div>`;
}

function playScreen(state) {
  const word = currentWord(state);
  const wordBoxes = word
    ? word.split('').map((ch, i) => `<span class="word-box${state.required && ch === state.required ? ' demanded' : ''}${i === 0 && state.chainStart && !state.chainWaived ? ' chainfirst' : ''}">${esc(ch)}</span>`).join('')
    : '<span class="word-placeholder">SPELL A WORD</span>';
  const vaultBtn = state.vault && !state.vaultUsed
    ? `<button class="btn btn-vault" data-action="vault">🗝️ VAULT ${esc(state.vault.letter)} (⇧V)</button>`
    : '';
  return `
  <div class="screen-play">
  ${header(state)}
  ${demandBanner(state)}
  <div class="board">
    <div class="board-left">
      ${pouchPanel(state)}
      ${vaultPanel(state)}
      <div class="history">
        <div class="history-title">WORDS SO FAR</div>
        ${historyList(state)}
      </div>
      <div class="scoring">
        <div class="history-title">HOW POINTS WORK</div>
        <div class="score-row"><span>Length bonus</span><b>+3 / letter past 3</b></div>
        <div class="score-row"><span>Bounty (${state.bounty}+ letters)</span><b>+${BOUNTY_POINTS}</b></div>
        <div class="score-row"><span>Reclaim streak</span><b>+6 · +12 · +18</b></div>
        <div class="score-row"><span>Heist meter (3 reclaims)</span><b>next word ×2</b></div>
        <div class="score-row"><span>Final heist (round 7)</span><b>points ×2</b></div>
      </div>
    </div>
    <div class="board-main">
      <div class="word-display">${wordBoxes}</div>
      ${scorePreview(state)}
      <div class="feedback ${state.feedback.kind}">${esc(state.feedback.text)}</div>
      <div class="rack">${rackTiles(state)}</div>
      <div class="actions">
        <button class="btn btn-primary" data-action="submit">SUBMIT&nbsp;(ENTER)</button>
        <button class="btn" data-action="clear">CLEAR</button>
        <button class="btn" data-action="shuffle">SHUFFLE&nbsp;(⇧S)</button>
        ${vaultBtn}
        <button class="btn btn-ghost" data-action="howto">HOW TO PLAY</button>
      </div>
    </div>
  </div>
  <footer class="foot">Click tiles or type letters · ENTER submits · BACKSPACE undoes · ⇧S shuffles · ⇧V vault · Purple tile = demanded letter, gold tile = chain start</footer>
  </div>`;
}

function breakdownRows(parts) {
  const rows = [
    ['Letters', `+${parts.letters}`],
    ['Length bonus', `+${parts.length}`],
  ];
  if (parts.bountyHit) rows.push([`Bounty (${parts.bountyHit ? 'word long enough' : ''})`, `+${parts.bounty}`]);
  if (parts.reclaim) rows.push(['Reclaim bonus', `+${parts.reclaim}`]);
  if (parts.meterDoubled) rows.push(['Heist meter', '×2']);
  else if (parts.doubled) rows.push(['Final heist', '×2']);
  rows.push(['TOTAL', `+${parts.total}`]);
  return rows
    .map(
      ([label, value], i) =>
        `<div class="break-row${i === rows.length - 1 ? ' break-total' : ''}"><span>${label}</span><b>${value}</b></div>`,
    )
    .join('');
}

function stealScreen(state) {
  const steal = state.steal;
  const p = steal.parts;
  const verdict =
    state.round === 1
      ? `<div class="steal-verdict">Round 1 was free — nothing to win back yet. The thief took your ${esc(steal.letter)} and holds it for a ransom of ${steal.points}.</div>`
      : steal.reclaimed
        ? `<div class="steal-verdict good">🎉 "${esc(steal.word)}" beat the ransom of ${steal.ransomAtStake} — the letter ${esc(steal.wonBackLetter)} is YOURS again! (+${steal.reclaimBonus} reclaim bonus)</div>`
        : `<div class="steal-verdict bad">😤 "${esc(steal.word)}" scored ${p.ransomScore} — short of the ransom ${steal.ransomAtStake}. The letter stays in the pouch… and the streak is broken.</div>`;
  const meterLine = steal.meterReadyNow
    ? `<div class="steal-meter ready">💰 HEIST METER FULL — YOUR NEXT WORD SCORES ×2!</div>`
    : steal.reclaimed
      ? `<div class="steal-meter">💰 Heist meter ${steal.meterNow}/3 — ${3 - steal.meterNow} more reclaim${3 - steal.meterNow === 1 ? '' : 's'} and the next word scores ×2.</div>`
      : `<div class="steal-meter">💰 Heist meter ${steal.meterNow}/3 — reclaim a letter to fill it.</div>`;
  const bankBtn = steal.vaultBankable
    ? `<button class="btn btn-vault btn-big" data-action="bank">🗝️ BANK ${esc(steal.wonBackLetter)} IN THE VAULT</button>`
    : '';
  return `
  <div class="screen-steal">
  ${header(state)}
  ${demandBanner(state)}
  <div class="steal-wrap">
    <div class="steal-card">
      <div class="steal-eyes">👁️&nbsp;👁️</div>
      <div class="steal-title">${steal.reclaimed ? `${esc(steal.wonBackLetter)} WON BACK — AND HE STOLE YOUR ${esc(steal.letter)}!` : `THE THIEF STOLE YOUR ${esc(steal.letter)}!`}</div>
      <div class="steal-sub">"${esc(steal.word)}" — the word that fed him this round. Next word must start with ${esc(steal.chainNext)}.</div>
      <div class="breakdown">${breakdownRows(p)}</div>
      ${verdict}
      ${meterLine}
      <div class="steal-pouch">
        <span>POUCH ${state.pouch.map((x) => esc(x.letter)).join(' · ') || '—'}</span>
        <span>WON BACK ${state.wonBack.map((x) => esc(x.letter)).join(' · ') || '—'}</span>
      </div>
      <div class="steal-actions">
        ${bankBtn}
        <button class="btn btn-primary btn-big" data-action="advance">${state.round >= TOTAL_ROUNDS ? 'SEE RESULTS' : 'NEXT ROUND →'}</button>
      </div>
    </div>
  </div>
  <footer class="foot">Next round the thief demands <b>${esc(steal.letter)}</b> — beat the ransom of ${steal.points} to win it back · chain: ${esc(steal.word)} → <b>${esc(steal.chainNext)}</b></footer>
  </div>`;
}

function howtoScreen(state, inProgress) {
  return `
  <div class="screen-howto">
    <div class="howto-kicker">A WORD GAME WITH A THIEF IN IT</div>
    <h1 class="howto-title">LETTER THIEF</h1>
    <p class="howto-tag">Spell a word. Lose a letter. <b>Steal it back.</b></p>
    <div class="howto-twist">THE TWIST — every word you spell feeds the thief. He steals your
      best letter and holds it for a <b>ransom</b>: beat the ransom with your next word and the
      letter is <b>yours again</b> — plus a reclaim bonus that grows with your streak. And now
      every word must <b>link</b> to the last one: it starts with the last letter of the word
      before it.</div>
    <div class="howto-rules">
      <div class="rule"><span class="rule-num">1</span><span><b>Spell a word.</b> Click tiles or type letters — words need 3 or more letters.</span></div>
      <div class="rule"><span class="rule-num">2</span><span><b>Press ENTER to submit.</b> Real words only — the dictionary of ${WORD_COUNT.toLocaleString('en-US')} words decides.</span></div>
      <div class="rule"><span class="rule-num">3</span><span><b>The thief steals your best letter.</b> Highest value goes in his pouch — for a ransom.</span></div>
      <div class="rule"><span class="rule-num">4</span><span><b>Win it back!</b> Your next word MUST use the stolen letter — beat its ransom to reclaim it (+6, then +12, then +18 in a row).</span></div>
      <div class="rule"><span class="rule-num">5</span><span><b>⛓ Follow the chain.</b> From round 2, your word must START with the last letter of the word before it: CLAMP → PRICK.</span></div>
      <div class="rule"><span class="rule-num">6</span><span><b>🗝️ Bank it. 💰 Fill it.</b> A letter won back can be banked in the vault and swapped in once. Every reclaim fills the heist meter — full at 3, and your next word scores ×2.</span></div>
    </div>
    <div class="howto-example"><span class="example-tag">WORKED EXAMPLE</span> <b>CLAMP → PRICK</b> — letters 13 + length 6 + bounty 8 = <b>27</b>. Ransom was 25, so <b>C is won back +6 = 33</b>… meter 2/3 — one more reclaim and the next word scores ×2. Then the thief steals your K.</div>
    <div class="howto-extra">🎯 <b>BOUNTY</b> +8 &nbsp;·&nbsp; 🔥 <b>STREAK</b> +6/+12/+18 &nbsp;·&nbsp; ⛓ <b>CHAIN</b> link every word &nbsp;·&nbsp; 🗝️ <b>VAULT</b> one swap a game &nbsp;·&nbsp; 💰 <b>HEIST METER</b> 3 reclaims = next word ×2 &nbsp;·&nbsp; 💰 <b>FINAL HEIST</b> round 7 ×2</div>
    <div class="howto-controls">CONTROLS — Mouse: click tiles · Keyboard: type letters, ENTER submit, BACKSPACE undo, ⇧S shuffle, ⇧V vault</div>
    <div class="howto-stats">7 ROUNDS &nbsp;·&nbsp; 9 TILES &nbsp;·&nbsp; 1 THIEF &nbsp;·&nbsp; ${WORD_COUNT.toLocaleString('en-US')} WORDS</div>
    <button class="btn btn-primary btn-big" data-action="start">${inProgress ? 'RESUME THE HEIST' : 'START THE HEIST'}</button>
  </div>`;
}

function endScreen(state) {
  const rank = rankFor(state.score);
  const rows = state.history
    .map(
      (h) => `<div class="history-row"><span>ROUND ${h.round}</span><b>${esc(h.word)}</b><span class="chain-link">${h.chainFrom ? `⛓ ${esc(h.chainFrom)}→` : 'start'}</span><span>${h.reclaimed ? '✅ ' : ''}+${h.points}</span></div>`,
    )
    .join('');
  const haul = state.pouch.length
    ? state.pouch.map((p) => `<span class="pouch-tile">${esc(p.letter)}</span>`).join('')
    : '<span class="pouch-empty">nothing — you took it all back!</span>';
  const won = state.wonBack.length
    ? state.wonBack.map((p) => `<span class="won-tile">${esc(p.letter)}</span>`).join('')
    : '<span class="pouch-empty">none — the thief kept them all.</span>';
  const vaultNote = state.vault
    ? state.vaultUsed
      ? `Vault: ${esc(state.vault.letter)} banked round ${state.vault.bankedRound}, swapped in round ${state.vaultUsedRound}.`
      : `Vault: ${esc(state.vault.letter)} banked round ${state.vault.bankedRound}, never spent.`
    : 'Vault: never used — no letter was banked.';
  return `
  <div class="screen-end">
    <div class="end-kicker">THE HEIST IS OVER</div>
    <h1 class="end-title">${esc(rank.title)}</h1>
    <p class="end-note">${esc(rank.note)}</p>
    <div class="end-score">FINAL SCORE <b>${state.score}</b></div>
    <div class="end-stats">
      <span>BEST WORD <b>${esc(state.bestWord.word)} +${state.bestWord.points}</b></span>
      <span>BEST STREAK <b>×${state.bestStreak}</b></span>
      <span>LETTERS WON BACK <b>${state.wonBack.length} / ${TOTAL_ROUNDS}</b></span>
      <span>HEIST METER FIRED <b>×${state.meterTriggers}</b></span>
    </div>
    <div class="end-grid">
      <div class="end-panel">
        <div class="history-title">YOUR 7 WORDS — ONE CHAIN</div>
        ${rows}
        <div class="history-row history-total"><span>BEST WORD</span><b>${esc(state.bestWord.word)}</b><span>+${state.bestWord.points}</span></div>
      </div>
      <div class="end-panel">
        <div class="history-title">THE THIEF'S HAUL — STILL HIS</div>
        <div class="pouch-letters">${haul}</div>
        <div class="history-title won-title">WON BACK BY YOU</div>
        <div class="pouch-letters">${won}</div>
        <p class="end-haul-note">Seven letters stolen, one per word you spelled — ${state.wonBack.length} of them you stole right back. ${vaultNote}</p>
        <button class="btn btn-primary btn-big" data-action="restart">PLAY AGAIN</button>
      </div>
    </div>
  </div>`;
}

// Render the whole screen from the state, then announce it for screen readers.
export function render(state) {
  const screen = document.getElementById('screen');
  let html;
  if (state.phase === 'howto') html = howtoScreen(state, state.history.length > 0 || state.round > 1);
  else if (state.phase === 'play') html = playScreen(state);
  else if (state.phase === 'steal') html = stealScreen(state);
  else html = endScreen(state);
  screen.innerHTML = html;
  const status = document.getElementById('status');
  if (status) {
    status.textContent =
      state.phase === 'howto'
        ? 'Letter Thief: how to play.'
        : state.phase === 'end'
          ? `Game over. Final score ${state.score}. ${rankFor(state.score).title}.`
          : `Round ${state.round} of ${TOTAL_ROUNDS}. Score ${state.score}. ${state.feedback.text}`;
  }
}
