// config.js — every number the game runs on: elements, rivals, relics, storms.
// One job: data. No logic, no DOM.
export const VOWELS = 'AEIOU';
export const RARE = 'JQXZK';

export function letterValue(ch) {
  if (VOWELS.includes(ch)) return 2;
  if (RARE.includes(ch)) return 5;
  return 3;
}

export function elementOf(ch) {
  if (VOWELS.includes(ch)) return 'WATER';
  if (RARE.includes(ch)) return 'EMBER';
  return 'STONE';
}

export const ELEMENT_COLOR = { WATER: '#3fa7d6', EMBER: '#ff7a1a', STONE: '#c9b183' };
export const ELEMENT_VERB = { WATER: 'HEALS', EMBER: 'BURNS', STONE: 'HITS' };

// Letter bag for the rack draw, weighted by English frequency.
export const BAG =
  'EEEEEEEEEEEE' + 'AAAAAAAAA' + 'IIIIIIIII' + 'OOOOOOOO' +
  'NNNNNN' + 'RRRRRR' + 'TTTTTT' + 'LLLL' + 'SSSS' + 'UUUU' + 'DDDD' +
  'GGG' + 'BB' + 'CC' + 'MM' + 'PP' + 'FF' + 'HH' + 'VV' + 'WW' + 'YY' +
  'KK' + 'JJ' + 'XX' + 'Q' + 'Z';

// Rivals: a 3-move intent cycle each, telegraphed one turn ahead.
// intent: {kind:'hit'|'heal'|'shield'|'burn', n, turns?}
export const RIVALS = [
  {
    id: 'PIP', name: 'PIP', title: 'the Ink Apprentice', hp: 30, counter: 'STONE',
    color: '#8a8fa3', emblem: 'quill',
    pattern: [
      { kind: 'hit', n: 5, text: 'HIT 5' },
      { kind: 'hit', n: 5, text: 'HIT 5' },
      { kind: 'heal', n: 4, text: 'HEAL 4' },
    ],
  },
  {
    id: 'MIRA', name: 'MIRA', title: 'the Masked Adept', hp: 38, counter: 'WATER',
    color: '#b06ab3', emblem: 'mask',
    pattern: [
      { kind: 'hit', n: 7, text: 'HIT 7' },
      { kind: 'shield', n: 4, text: 'SHIELD 4' },
      { kind: 'hit', n: 7, text: 'HIT 7' },
    ],
  },
  {
    id: 'VOSS', name: 'VOSS', title: 'the Horned Archmage', hp: 46, counter: 'EMBER',
    color: '#ff7a1a', emblem: 'horns',
    pattern: [
      { kind: 'burn', n: 6, turns: 2, text: 'BURN 6 x2' },
      { kind: 'hit', n: 9, text: 'HIT 9' },
      { kind: 'heal', n: 6, text: 'HEAL 6' },
    ],
  },
  {
    id: 'ASH', name: 'ASH', title: 'the Cinder Knight', hp: 54, counter: 'STONE',
    color: '#d9a441', emblem: 'sword',
    pattern: [
      { kind: 'hit', n: 10, text: 'HIT 10' },
      { kind: 'burn', n: 5, turns: 2, text: 'BURN 5 x2' },
      { kind: 'hit', n: 10, text: 'HIT 10' },
    ],
  },
  {
    id: 'NYX', name: 'NYX', title: 'the Pale Warden', hp: 62, counter: 'WATER',
    color: '#7fb3d5', emblem: 'crown',
    pattern: [
      { kind: 'hit', n: 12, text: 'HIT 12' },
      { kind: 'shield', n: 6, text: 'SHIELD 6' },
      { kind: 'burn', n: 8, turns: 2, text: 'BURN 8 x2' },
    ],
  },
];

export const PLAYER_HP = 40;

// Storms: one per duel, rolled at duel start, telegraphed on the map and in play.
export const STORMS = [
  {
    id: 'EMBER STORM', text: 'EMBER damage x2', color: '#ff7a1a',
    desc: 'Every EMBER cast deals double damage.',
  },
  {
    id: 'DROUGHT', text: 'WATER heals half', color: '#d9a441',
    desc: 'Every WATER heal is halved (rounded down).',
  },
  {
    id: 'WILD TIDE', text: '+1 WILD RUNE', color: '#7fd6a4',
    desc: 'You start this duel with an extra wild rune.',
  },
  {
    id: 'FROST', text: 'STONE +2', color: '#7fb3d5',
    desc: 'Every STONE cast deals +2 damage.',
  },
  {
    id: 'INK FLOOD', text: 'every cast heals +3', color: '#b06ab3',
    desc: 'Every cast you make also heals you for 3.',
  },
];

// Relics: drafted 1-of-3 after each rival falls. tag drives set synergies:
// 2 relics sharing a tag activate that set's bonus (shown on draft + play HUD).
export const RELICS = [
  { id: 'THICK SKIN', tag: 'STONE', text: 'Take 3 less damage from rival hits.' },
  { id: 'WILD SEED', tag: 'STORM', text: '+1 wild rune every duel.' },
  { id: 'EMBER COAL', tag: 'EMBER', text: 'Your burns tick +1 damage.' },
  { id: 'DEEP WELL', tag: 'WATER', text: 'WATER heals +2.' },
  { id: 'QUARRY HAMMER', tag: 'STONE', text: 'STONE casts deal +2 damage.' },
  { id: 'SURGE BATTERY', tag: 'EMBER', text: 'SURGE multiplier is +1 higher.' },
  { id: 'LINK LENS', tag: 'LINK', text: 'LINK bonus +2.' },
  { id: 'LUCKY INK', tag: 'LINK', text: 'Hints show the top 4 words, not 3.' },
  { id: 'IRON RACK', tag: 'STONE', text: 'Your rack holds 8 runes, not 7.' },
  { id: 'PHOENIX FEATHER', tag: 'STORM', text: 'Once per campaign, survive a lethal hit at 1 HP.' },
  { id: 'VAMPIRE QUILL', tag: 'EMBER', text: 'Heal 1 when one cast deals 10+ damage.' },
  { id: 'GOLDEN NIB', tag: 'LINK', text: '+1 power to words of 6+ letters.' },
  { id: 'CINDER CLOAK', tag: 'EMBER', text: 'Your burns last 3 turns, not 2.' },
  { id: 'TIDAL CHARM', tag: 'WATER', text: 'WATER casts also deal 2 damage.' },
  { id: 'STONEHEART', tag: 'STONE', text: 'STONE casts shield you for 2.' },
  { id: 'WORDSMITH', tag: 'WATER', text: '+1 power to words using a rare letter.' },
  { id: 'ANCHOR STONE', tag: 'STORM', text: 'No single rival hit can deal more than 12.' },
  { id: 'STORM LANTERN', tag: 'STORM', text: 'The campaign map shows the next duel\u2019s storm.' },
];

// Set bonus per tag when 2+ relics of that tag are owned.
export const SET_BONUS = {
  EMBER: 'EMBER SET 2/2: burns +1',
  WATER: 'WATER SET 2/2: heals +2',
  STONE: 'STONE SET 2/2: stone +2',
  LINK: 'LINK SET 2/2: link +2',
  STORM: 'STORM SET 2/2: +1 wild rune',
};
