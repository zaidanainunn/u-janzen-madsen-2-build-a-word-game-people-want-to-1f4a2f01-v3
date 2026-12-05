// hints.js — top words formable from the rack, ranked by cast value.
// One job: enumerate + rank. No DOM, no mutation of game state.
import { WORDS } from './words.js';
import { evaluateWord } from './state.js';

// Can `word` be spelled from the rack's letters, using '*' wild runes as jokers?
export function formable(rack, word) {
  const counts = {};
  let wilds = 0;
  for (const ch of rack) {
    if (ch === '*') wilds += 1;
    else counts[ch] = (counts[ch] || 0) + 1;
  }
  for (const ch of word) {
    if (counts[ch] > 0) counts[ch] -= 1;
    else if (wilds > 0) wilds -= 1;
    else return false;
  }
  return true;
}

export function topWords(s, n) {
  const d = s.duel;
  const out = [];
  for (const w of WORDS) {
    if (!formable(d.rack, w)) continue;
    const v = evaluateWord(s, w);
    const score = v.element === 'WATER' ? v.heal + v.damage : v.damage + v.heal;
    out.push({ word: w, element: v.element, value: score, mult: v.mult, linked: v.linked });
  }
  out.sort((a, b) => b.value - a.value || b.word.length - a.word.length);
  return out.slice(0, n);
}
