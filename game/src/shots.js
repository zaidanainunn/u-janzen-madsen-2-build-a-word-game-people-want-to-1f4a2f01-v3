// shots.js — deterministic staged states for the 4 screenshots (?shot=title|play|draft|end).
// One job: build a fixed, readable game state per shot. No randomness here:
// every staged state is hand-set so the screenshots reproduce byte for byte.
import { STORMS } from './config.js';
import { newCampaign, startDuel } from './state.js';

export function stagedState(shot, seed) {
  const s = newCampaign(seed);
  if (shot === 'title') {
    s.nextStorm = STORMS[0]; // EMBER STORM — shows the storm legend line.
    return s;
  }
  if (shot === 'play') {
    s.relics = ['EMBER COAL'];
    s.mastery = { WATER: 1, EMBER: 2, STONE: 0 };
    s.masteryLv = { WATER: 0, EMBER: 1, STONE: 0 };
    s.stats.casts = 2;
    s.stats.damage = 34;
    s.stats.healed = 8;
    s.stats.wordsCast = ['QUARTZ — EMBER 21', 'OCEAN — WATER 8'];
    s.stats.bestWord = 'QUARTZ';
    s.stats.bestValue = 21;
    s.stats.surges = 1;
    s.stats.links = 1;
    s.stats.maxLink = 1;
    s.stats.burns = 1;
    startDuel(s, 1); // MIRA, 38 HP
    const d = s.duel;
    d.storm = STORMS[0]; // EMBER STORM
    d.rack = ['Z', 'I', 'N', 'C', 'E', 'A', '*'];
    d.wildsLeft = 1;
    d.rivalHp = 20;
    d.playerHp = 28;
    d.intentStep = 2; // NEXT: HIT 7 (MIRA's third pattern step)
    d.burnRival = { dmg: 2, turns: 1 };
    d.burning = new Set(['Q', 'U', 'A', 'R', 'T', 'Z']);
    d.surge = { element: 'EMBER', count: 1 };
    d.lastWord = 'QUARTZ';
    d.linkChain = 1;
    // Stage the cast: ZINC (Z is burning, links off QUARTZ, EMBER surge x2, storm x2).
    d.selected = [
      { rackIndex: 0, letter: 'Z', wild: false },
      { rackIndex: 1, letter: 'I', wild: false },
      { rackIndex: 2, letter: 'N', wild: false },
      { rackIndex: 3, letter: 'C', wild: false },
    ];
    d.log = [
      'Duel 2: MIRA — the Masked Adept.',
      'STORM: EMBER STORM.',
      'QUARTZ — EMBER DEALS 21 (SURGE x2).',
      'BURN ticks: MIRA takes 2 (1 left).',
      'MIRA HITS you for 7.',
      'OCEAN — WATER HEALS 8.',
    ];
    return s;
  }
  if (shot === 'draft') {
    s.rivalIndex = 1; // MIRA just fell
    s.relics = ['EMBER COAL'];
    s.draftOptions = ['CINDER CLOAK', 'DEEP WELL', 'LINK LENS'];
    s.screen = 'draft';
    return s;
  }
  // end: a won campaign receipt, grade S.
  s.rivalIndex = 4;
  s.relics = ['EMBER COAL', 'CINDER CLOAK', 'DEEP WELL', 'LINK LENS'];
  s.stats = {
    casts: 21, damage: 214, healed: 48, surges: 6, links: 5, maxLink: 3,
    burns: 7, wildsUsed: 3, duelsWon: 5, bestWord: 'QUARTZ', bestValue: 46,
    redraws: 1, turns: 24, wordsCast: [],
  };
  s.result = { win: true, grade: 'S' };
  s.screen = 'end';
  return s;
}
