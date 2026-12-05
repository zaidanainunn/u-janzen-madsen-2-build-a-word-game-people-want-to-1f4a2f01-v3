// state.js — the game itself: state, cast resolution, rival turns, drafts, storms.
// Pure logic, no DOM: Node can import it for headless autoplay tests.
import { BAG, PLAYER_HP, RELICS, RIVALS, SET_BONUS, STORMS, elementOf, letterValue } from './config.js';
import { WORD_SET } from './words.js';

export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hasRelic(s, id) { return s.relics.includes(id); }
export function setCount(s, tag) {
  return s.relics.filter((id) => RELICS.find((r) => r.id === id).tag === tag).length;
}
export function setActive(s, tag) { return setCount(s, tag) >= 2; }
export function rackSize(s) { return hasRelic(s, 'IRON RACK') ? 8 : 7; }

export function newCampaign(seed) {
  const rng = makeRng(seed);
  return {
    screen: 'title',
    rng, seed,
    rivalIndex: 0,
    relics: [],
    relicPool: RELICS.map((r) => r.id),
    mastery: { WATER: 0, EMBER: 0, STONE: 0 },
    masteryLv: { WATER: 0, EMBER: 0, STONE: 0 },
    phoenixUsed: false,
    nextStorm: null,
    stats: {
      casts: 0, damage: 0, healed: 0, surges: 0, links: 0, maxLink: 0,
      burns: 0, wildsUsed: 0, duelsWon: 0, bestWord: '', bestValue: 0,
      redraws: 0, turns: 0, wordsCast: [],
    },
    duel: null,
    draftOptions: [],
    result: null,
  };
}

function drawRack(s, n) {
  const rack = [];
  for (let i = 0; i < n; i++) rack.push(BAG[Math.floor(s.rng() * BAG.length)]);
  return rack;
}

export function startDuel(s, rivalIndex) {
  s.rivalIndex = rivalIndex;
  const rival = RIVALS[rivalIndex];
  let storm = s.nextStorm;
  if (!storm) storm = STORMS[Math.floor(s.rng() * STORMS.length)];
  s.nextStorm = null;
  if (hasRelic(s, 'STORM LANTERN')) {
    s.nextStorm = STORMS[Math.floor(s.rng() * STORMS.length)];
  }
  const wilds = 1 + (hasRelic(s, 'WILD SEED') ? 1 : 0) + (setActive(s, 'STORM') ? 1 : 0)
    + (storm.id === 'WILD TIDE' ? 1 : 0);
  const rack = drawRack(s, rackSize(s));
  for (let i = 0; i < wilds; i++) rack[i] = '*';
  s.duel = {
    rival, rivalHp: rival.hp, playerHp: PLAYER_HP,
    shield: 0, rivalShield: 0,
    rack, wildsLeft: wilds,
    surge: { element: null, count: 0 },
    lastWord: '', linkChain: 0,
    burnRival: { dmg: 0, turns: 0 },
    burnPlayer: { dmg: 0, turns: 0 },
    burning: new Set(),
    turn: 1, intentStep: 0,
    storm, log: [],
    selected: [], // {rackIndex, letter}
  };
  s.duel.log.push(`Duel ${rivalIndex + 1}: ${rival.name} — ${rival.title}.`);
  s.duel.log.push(`STORM: ${storm.id}.`);
  s.duel.log.push(`${rival.name} counters ${rival.counter} (halved).`);
  s.screen = 'play';
}

export function currentWord(s) {
  return s.duel.selected.map((x) => x.letter).join('');
}

// Pure evaluation: what a word would do, without changing state.
export function evaluateWord(s, word) {
  const d = s.duel;
  const element = elementOf(word[0]);
  let raw = 0;
  for (const ch of word) raw += letterValue(ch);
  if (word.length >= 5) raw += 2;
  if (word.length >= 6) raw += 2;
  raw += s.masteryLv[element];
  if (element === 'STONE' && hasRelic(s, 'QUARRY HAMMER')) raw += 2;
  if (element === 'STONE' && setActive(s, 'STONE')) raw += 2;
  if (word.split('').some((ch) => 'JQXZK'.includes(ch)) && hasRelic(s, 'WORDSMITH')) raw += 1;
  if (word.length >= 6 && hasRelic(s, 'GOLDEN NIB')) raw += 1;
  if (d.storm.id === 'FROST' && element === 'STONE') raw += 2;
  // LINK: word starts with the last letter of the previous cast word.
  const linked = d.lastWord !== '' && word[0] === d.lastWord[d.lastWord.length - 1];
  let linkBonus = 0;
  if (linked) {
    linkBonus = 2 + (hasRelic(s, 'LINK LENS') ? 2 : 0) + (setActive(s, 'LINK') ? 2 : 0)
      + (d.linkChain >= 2 ? 2 : 0);
    raw += linkBonus;
  }
  // Ember-row: reusing a letter that is still burning from an earlier EMBER cast.
  let emberRow = 0;
  for (const ch of word) if (d.burning.has(ch)) emberRow += 1;
  raw += emberRow;
  // SURGE: same element twice in a row -> x2, three times -> x3...
  const surgeCount = element === d.surge.element ? d.surge.count + 1 : 1;
  let mult = surgeCount + (hasRelic(s, 'SURGE BATTERY') ? 1 : 0);
  if (mult > 5) mult = 5;
  let power = raw * mult;
  if (element === 'EMBER' && d.storm.id === 'EMBER STORM') power *= 2;
  let damage = 0;
  let heal = 0;
  if (element === 'WATER') {
    heal = power;
    if (d.storm.id === 'DROUGHT') heal = Math.floor(heal / 2);
    if (hasRelic(s, 'DEEP WELL')) heal += 2;
    if (setActive(s, 'WATER')) heal += 2;
    if (hasRelic(s, 'TIDAL CHARM')) damage = 2;
  } else {
    damage = power;
    if (element === d.rival.counter) damage = Math.floor(damage / 2);
  }
  if (d.storm.id === 'INK FLOOD') heal += 3;
  return { element, raw, mult, surgeCount, linked, linkBonus, emberRow, power, damage, heal };
}

export function castWord(s) {
  const d = s.duel;
  const word = currentWord(s);
  if (word.length < 3) return { ok: false, reason: 'Word too short — need 3+ letters.' };
  if (!WORD_SET.has(word)) return { ok: false, reason: `${word} is not in the lexicon.` };
  const v = evaluateWord(s, word);
  // Spend the runes.
  const used = new Set(d.selected.map((x) => x.rackIndex));
  d.rack = d.rack.filter((_, i) => !used.has(i));
  d.selected = [];
  s.stats.casts += 1;
  s.stats.turns += 1;
  if (v.power > s.stats.bestValue) { s.stats.bestValue = v.power; s.stats.bestWord = word; }
  if (v.mult >= 2) s.stats.surges += 1;
  if (v.linked) { s.stats.links += 1; if (d.linkChain + 1 > s.stats.maxLink) s.stats.maxLink = d.linkChain + 1; }
  // Apply the cast.
  let dealt = 0;
  if (v.damage > 0) {
    dealt = v.damage;
    if (d.rivalShield > 0) {
      const absorbed = Math.min(d.rivalShield, dealt);
      d.rivalShield -= absorbed;
      dealt -= absorbed;
    }
    d.rivalHp -= dealt;
    s.stats.damage += dealt;
    if (hasRelic(s, 'VAMPIRE QUILL') && dealt >= 10) {
      d.playerHp = Math.min(PLAYER_HP, d.playerHp + 1);
    }
  }
  if (v.heal > 0) {
    d.playerHp = Math.min(PLAYER_HP, d.playerHp + v.heal);
    s.stats.healed += v.heal;
  }
  if (v.element === 'EMBER') {
    const burnDmg = 2 + (hasRelic(s, 'EMBER COAL') ? 1 : 0) + (setActive(s, 'EMBER') ? 1 : 0);
    const burnTurns = hasRelic(s, 'CINDER CLOAK') ? 3 : 2;
    d.burnRival = { dmg: burnDmg, turns: burnTurns };
    s.stats.burns += 1;
    for (const ch of word) d.burning.add(ch);
  }
  if (v.element === 'STONE' && hasRelic(s, 'STONEHEART')) d.shield += 2;
  // Mastery: every 3rd cast of an element raises its power by 1.
  s.mastery[v.element] += 1;
  if (s.mastery[v.element] % 3 === 0) {
    s.masteryLv[v.element] += 1;
    d.log.push(`MASTERY ${v.element} up! +1 power (level ${s.masteryLv[v.element]}).`);
  }
  // Surge + link state.
  d.surge = { element: v.element, count: v.surgeCount };
  d.linkChain = v.linked ? d.linkChain + 1 : 0;
  d.lastWord = word;
  const countered = v.element === d.rival.counter && v.damage > 0;
  d.log.push(`${word} — ${v.element} ${v.element === 'WATER' ? 'HEALS ' + v.heal : 'DEALS ' + dealt}${v.mult >= 2 ? ` (SURGE x${v.mult})` : ''}${v.linked ? ` LINK x${d.linkChain}` : ''}${countered ? ' (COUNTERED!)' : ''}.`);
  s.stats.wordsCast.push(`${word} — ${v.element} ${v.element === 'WATER' ? v.heal : dealt}`);
  // Wilds spent: recount '*' runes left in the rack after refill.
  refillRack(s);
  d.wildsLeft = d.rack.filter((c) => c === '*').length;
  // Rival dead by the cast?
  if (d.rivalHp <= 0) return afterRivalTurn(s);
  // Rival's turn.
  rivalTurn(s);
  return afterRivalTurn(s);
}

// Shared end-of-turn check: rival dead (draft or victory) or player dead.
function afterRivalTurn(s) {
  const d = s.duel;
  if (d.rivalHp <= 0) {
    s.stats.duelsWon += 1;
    d.log.push(`${d.rival.name} falls!`);
    if (s.rivalIndex >= RIVALS.length - 1) return endCampaign(s, true);
    return openDraft(s);
  }
  if (d.playerHp <= 0) return endCampaign(s, false);
  return { ok: true };
}

function refillRack(s) {
  const d = s.duel;
  while (d.rack.length < rackSize(s)) {
    d.rack.push(BAG[Math.floor(s.rng() * BAG.length)]);
  }
}

function rivalTurn(s) {
  const d = s.duel;
  // Burn on the rival ticks first.
  if (d.burnRival.turns > 0) {
    d.rivalHp -= d.burnRival.dmg;
    d.burnRival.turns -= 1;
    d.log.push(`BURN ticks: ${d.rival.name} takes ${d.burnRival.dmg}${d.burnRival.turns > 0 ? ` (${d.burnRival.turns} left)` : ''}.`);
    if (d.rivalHp <= 0) return; // death is handled by the caller
  }
  const intent = d.rival.pattern[d.intentStep % d.rival.pattern.length];
  d.intentStep += 1;
  if (intent.kind === 'hit') {
    let dmg = intent.n;
    if (hasRelic(s, 'THICK SKIN')) dmg = Math.max(0, dmg - 3);
    if (hasRelic(s, 'ANCHOR STONE') && dmg > 12) dmg = 12;
    if (d.shield > 0) {
      const absorbed = Math.min(d.shield, dmg);
      d.shield -= absorbed;
      dmg -= absorbed;
    }
    if (dmg > 0) {
      d.playerHp -= dmg;
      d.log.push(`${d.rival.name} HITS you for ${dmg}.`);
      if (d.playerHp <= 0 && hasRelic(s, 'PHOENIX FEATHER') && !s.phoenixUsed) {
        s.phoenixUsed = true;
        d.playerHp = 1;
        d.log.push('PHOENIX FEATHER! You survive at 1 HP.');
      }
    } else {
      d.log.push(`${d.rival.name} hits — fully blocked.`);
    }
  } else if (intent.kind === 'heal') {
    d.rivalHp = Math.min(d.rival.hp, d.rivalHp + intent.n);
    d.log.push(`${d.rival.name} HEALS ${intent.n}.`);
  } else if (intent.kind === 'shield') {
    d.rivalShield += intent.n;
    d.log.push(`${d.rival.name} raises SHIELD ${intent.n}.`);
  } else if (intent.kind === 'burn') {
    d.burnPlayer = { dmg: intent.n, turns: intent.turns };
    d.log.push(`${d.rival.name} sets you BURNING ${intent.n} x${intent.turns}.`);
  }
  // Burn on the player ticks at the end of the rival's turn.
  if (d.burnPlayer.turns > 0) {
    d.playerHp -= d.burnPlayer.dmg;
    d.burnPlayer.turns -= 1;
    d.log.push(`BURN ticks: you take ${d.burnPlayer.dmg}${d.burnPlayer.turns > 0 ? ` (${d.burnPlayer.turns} left)` : ''}.`);
    if (d.playerHp <= 0 && hasRelic(s, 'PHOENIX FEATHER') && !s.phoenixUsed) {
      s.phoenixUsed = true;
      d.playerHp = 1;
      d.log.push('PHOENIX FEATHER! You survive at 1 HP.');
    }
  }
  d.turn += 1;
}

// Redraw the rack: costs the turn — the rival acts.
export function redrawRack(s) {
  const d = s.duel;
  d.rack = drawRack(s, rackSize(s));
  for (let i = 0; i < d.wildsLeft; i++) d.rack[i] = '*';
  d.selected = [];
  s.stats.redraws += 1;
  s.stats.turns += 1;
  d.log.push('You redraw your rack.');
  rivalTurn(s);
  return afterRivalTurn(s);
}

function openDraft(s) {
  const pool = s.relicPool.filter((id) => !s.relics.includes(id));
  const options = [];
  while (options.length < 3 && pool.length > 0) {
    const i = Math.floor(s.rng() * pool.length);
    options.push(pool.splice(i, 1)[0]);
  }
  s.draftOptions = options;
  s.screen = 'draft';
  return { ok: true, draft: true };
}

export function pickRelic(s, index) {
  const id = s.draftOptions[index];
  if (!id) return { ok: false, reason: 'No relic there.' };
  s.relics.push(id);
  s.relicPool = s.relicPool.filter((x) => x !== id);
  s.rivalIndex += 1;
  startDuel(s, s.rivalIndex);
  return { ok: true, relic: id };
}

export function nextIntent(s) {
  const d = s.duel;
  return d.rival.pattern[d.intentStep % d.rival.pattern.length];
}

function gradeFor(s) {
  const st = s.stats;
  const score = st.duelsWon * 100 + st.damage + st.links * 15 + st.surges * 10 - st.redraws * 5;
  if (s.result && s.result.win) {
    if (score >= 950) return 'S';
    if (score >= 800) return 'A';
    return 'B';
  }
  return '—';
}

function endCampaign(s, win) {
  s.result = { win, grade: null };
  s.result.grade = gradeFor(s);
  s.screen = 'end';
  return { ok: true, end: true, win };
}

// --- helpers for the UI / probes ---

// Letters of the rack not yet selected, as {rackIndex, letter}.
export function freeRunes(s) {
  const used = new Set(s.duel.selected.map((x) => x.rackIndex));
  return s.duel.rack.map((ch, i) => ({ rackIndex: i, letter: ch })).filter((r) => !used.has(r.rackIndex));
}

// Select the first free rune matching `ch`, or a wild rune standing in for it.
export function selectLetter(s, ch) {
  const d = s.duel;
  const free = freeRunes(s);
  let pick = free.find((r) => r.letter === ch);
  let usedWild = false;
  if (!pick) {
    pick = free.find((r) => r.letter === '*');
    usedWild = true;
  }
  if (!pick) return false;
  d.selected.push({ rackIndex: pick.rackIndex, letter: ch, wild: usedWild });
  if (usedWild) s.stats.wildsUsed += 1;
  return true;
}

export function clearSelection(s) { s.duel.selected = []; }
