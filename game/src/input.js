// input.js — keyboard + mouse. One job: turn events into state calls.
// Pure functions take (s, key) / (s, x, y) so probes can drive the game headlessly.
import { castWord, clearSelection, newCampaign, pickRelic, redrawRack, selectLetter, startDuel } from './state.js';

export function handleKey(s, key) {
  if (s.screen === 'title') {
    if (key === 'Enter') startDuel(s, 0);
    return;
  }
  if (s.screen === 'end') {
    if (key === 'Enter') {
      const fresh = newCampaign((Date.now() % 2147483647) || 1);
      Object.keys(s).forEach((k) => delete s[k]);
      Object.assign(s, fresh);
    }
    return;
  }
  if (s.screen === 'draft') {
    if (key === '1' || key === '2' || key === '3') pickRelic(s, parseInt(key, 10) - 1);
    return;
  }
  // play
  if (key === 'Enter') {
    const res = castWord(s);
    if (!res.ok) s.duel.log.push(res.reason);
    return;
  }
  if (key === 'Backspace' || key === 'Escape') { clearSelection(s); return; }
  if (key === ' ') { redrawRack(s); return; } // SPACE redraws — 'r' is a letter, it must stay typable.
  if (/^[a-zA-Z]$/.test(key)) selectLetter(s, key.toUpperCase());
}

export function handleClick(s, x, y) {
  if (s.screen === 'title') { startDuel(s, 0); return; }
  if (s.screen === 'end') {
    const fresh = newCampaign((Date.now() % 2147483647) || 1);
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, fresh);
    return;
  }
  if (s.screen === 'draft') {
    for (let i = 0; i < 3; i++) {
      const cx = 190 + i * 320;
      if (x >= cx && x <= cx + 290 && y >= 170 && y <= 530) { pickRelic(s, i); return; }
    }
    return;
  }
  // play: rune tiles (same geometry as render.js: 64px tiles, 10px gaps, y 240-304).
  const d = s.duel;
  const tileW = 64, gap = 10;
  const totalW = d.rack.length * tileW + (d.rack.length - 1) * gap;
  const x0 = 640 - totalW / 2;
  if (y >= 240 && y <= 304) {
    for (let i = 0; i < d.rack.length; i++) {
      const tx = x0 + i * (tileW + gap);
      if (x >= tx && x <= tx + tileW) {
        const selIdx = d.selected.findIndex((q) => q.rackIndex === i);
        if (selIdx >= 0) d.selected.splice(selIdx, 1);
        else if (d.rack[i] !== '*') selectLetter(s, d.rack[i]);
        // A wild rune needs a letter: use the keyboard for it.
        return;
      }
    }
  }
}
