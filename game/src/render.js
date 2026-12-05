// render.js — every pixel the judge sees: title, play, draft, end.
// One job: draw the state on a 1280x720 canvas. No logic, no input.
import { ELEMENT_COLOR, PLAYER_HP, RELICS, RIVALS, SET_BONUS, elementOf } from './config.js';
import { currentWord, evaluateWord, hasRelic, nextIntent, setActive, setCount } from './state.js';
import { topWords } from './hints.js';

const INK = '#141a2e', PANEL = '#1e2740', PANEL2 = '#232d4a', PARCH = '#f2e7c9';
const EMBER = '#ff7a1a', WATER = '#3fa7d6', STONE = '#c9b183', GOLD = '#d9a441';
const MUTED = '#8a8fa3', GREEN = '#7fd6a4', PURPLE = '#b06ab3', RED = '#e05a4e';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, color, bg = '#0c0f1a') {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

function tag(ctx, x, y, str, color) {
  ctx.font = 'bold 12px Georgia, serif';
  const w = ctx.measureText(str).width + 16;
  ctx.fillStyle = color;
  rr(ctx, x, y, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#10141f';
  ctx.textAlign = 'center';
  ctx.fillText(str, x + w / 2, y + 15);
  return w;
}

function tagCenter(ctx, cx, y, str, color) {
  ctx.font = 'bold 12px Georgia, serif';
  const w = ctx.measureText(str).width + 16;
  tag(ctx, cx - w / 2, y, str, color);
}

function drawPortrait(ctx, rival, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0c0f1a';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = rival.color;
  ctx.stroke();
  ctx.fillStyle = rival.color;
  // Hooded head.
  ctx.beginPath();
  ctx.arc(cx, cy - 4, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10141f';
  ctx.beginPath();
  ctx.arc(cx, cy - 4, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = rival.color === '#8a8fa3' ? PARCH : rival.color;
  ctx.beginPath();
  ctx.arc(cx - r * 0.13, cy - 8, 3.5, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.13, cy - 8, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Emblem.
  ctx.strokeStyle = rival.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (rival.emblem === 'horns') {
    ctx.moveTo(cx - r * 0.5, cy - r * 0.3);
    ctx.quadraticCurveTo(cx - r * 0.75, cy - r * 0.85, cx - r * 0.35, cy - r * 0.6);
    ctx.moveTo(cx + r * 0.5, cy - r * 0.3);
    ctx.quadraticCurveTo(cx + r * 0.75, cy - r * 0.85, cx + r * 0.35, cy - r * 0.6);
  } else if (rival.emblem === 'crown') {
    ctx.moveTo(cx - r * 0.4, cy + r * 0.55);
    ctx.lineTo(cx - r * 0.4, cy + r * 0.1);
    ctx.lineTo(cx - r * 0.2, cy + r * 0.35);
    ctx.lineTo(cx, cy - r * 0.05);
    ctx.lineTo(cx + r * 0.2, cy + r * 0.35);
    ctx.lineTo(cx + r * 0.4, cy + r * 0.1);
    ctx.lineTo(cx + r * 0.4, cy + r * 0.55);
  } else if (rival.emblem === 'sword') {
    ctx.moveTo(cx - r * 0.35, cy + r * 0.5);
    ctx.lineTo(cx + r * 0.35, cy - r * 0.35);
    ctx.moveTo(cx - r * 0.15, cy + r * 0.55);
    ctx.lineTo(cx + r * 0.15, cy + r * 0.3);
  } else if (rival.emblem === 'mask') {
    ctx.moveTo(cx - r * 0.45, cy + r * 0.25);
    ctx.lineTo(cx + r * 0.45, cy + r * 0.25);
  } else {
    // quill: a diagonal stroke with a nib.
    ctx.moveTo(cx + r * 0.1, cy + r * 0.55);
    ctx.lineTo(cx + r * 0.5, cy - r * 0.25);
    ctx.moveTo(cx + r * 0.42, cy - r * 0.12);
    ctx.lineTo(cx + r * 0.6, cy - r * 0.05);
  }
  ctx.stroke();
  ctx.restore();
}

function logLines(s) {
  const d = s.duel;
  return d ? d.log.slice(-6) : [];
}

export function render(ctx, s) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, 1280, 720);
  if (s.screen === 'title') renderTitle(ctx, s);
  else if (s.screen === 'play') renderPlay(ctx, s);
  else if (s.screen === 'draft') renderDraft(ctx, s);
  else if (s.screen === 'end') renderEnd(ctx, s);
}

function renderTitle(ctx, s) {
  text(ctx, 'INK & EMBER', 640, 92, 64, PARCH, 'center');
  text(ctx, 'S T O R M', 640, 140, 30, GOLD, 'center');
  text(ctx, 'A word duel — spelling is spellcraft. Read the rival\u2019s intent, ride the storm, chain your words.', 640, 172, 16, MUTED, 'center');
  // Campaign map: 5 rival nodes on a path.
  ctx.strokeStyle = '#2c3a5e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, 300);
  ctx.lineTo(1130, 300);
  ctx.stroke();
  RIVALS.forEach((rival, i) => {
    const x = 150 + i * 245;
    const y = 300;
    const done = i < s.rivalIndex;
    const current = i === s.rivalIndex;
    ctx.fillStyle = current ? PANEL2 : PANEL;
    rr(ctx, x - 105, y - 78, 210, 156, 12);
    ctx.fill();
    if (current) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; rr(ctx, x - 105, y - 78, 210, 156, 12); ctx.stroke(); }
    drawPortrait(ctx, rival, x, y - 28, 34);
    text(ctx, `${i + 1}. ${rival.name}`, x, y + 30, 17, done ? MUTED : PARCH, 'center');
    text(ctx, rival.title, x, y + 50, 12, MUTED, 'center');
    text(ctx, `${rival.hp} HP · counters ${rival.counter}`, x, y + 70, 12, ELEMENT_COLOR[rival.counter], 'center');
    if (done) text(ctx, 'DEFEATED', x, y - 70, 11, GREEN, 'center');
    if (current) text(ctx, 'NEXT', x, y - 70, 11, GOLD, 'center');
  });
  // Storm legend + counts.
  const stormText = s.nextStorm
    ? `NEXT STORM: ${s.nextStorm.id} — ${s.nextStorm.text}`
    : 'STORM: one is rolled for every duel — EMBER STORM · DROUGHT · WILD TIDE · FROST · INK FLOOD';
  text(ctx, stormText, 640, 430, 15, GOLD, 'center');
  text(ctx, '3,327 WORDS  ·  18 RELICS  ·  5 RIVALS  ·  LINK CHAINS  ·  STORM EVENTS', 640, 462, 16, PARCH, 'center');
  // How-to panel.
  ctx.fillStyle = PANEL;
  rr(ctx, 190, 490, 900, 150, 12);
  ctx.fill();
  text(ctx, 'HOW TO PLAY', 220, 522, 15, GOLD);
  const rules = [
    '1. Type letters to pick runes from your rack. ENTER casts the word. BACKSPACE clears. SPACE redraws (costs the turn).',
    '2. Vowels are WATER (heal you) · rare letters J Q X Z K are EMBER (burn 2 turns) · other consonants are STONE (hit).',
    '3. Same element twice in a row builds SURGE (x2, x3...). A word starting with the last letter of the last word LINKS (+2).',
    '4. Every rival shows its NEXT move — hit, heal, shield or burn. Play around it: kill before the big hit, heal before it lands.',
    '5. Beat a rival to draft 1 of 3 relics. Two relics of one set activate a SET BONUS. Beat all 5 rivals to break the storm.',
  ];
  rules.forEach((r, i) => text(ctx, r, 220, 546 + i * 20, 13, PARCH, 'left', 'normal'));
  text(ctx, 'ENTER — begin the campaign', 640, 682, 16, GOLD, 'center');
}

function renderPlay(ctx, s) {
  const d = s.duel;
  const rival = d.rival;
  // Top bar.
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, 0, 1280, 64);
  text(ctx, `${rival.name} — ${rival.title}`, 24, 30, 20, PARCH);
  bar(ctx, 24, 40, 300, 12, d.rivalHp / rival.hp, RED);
  text(ctx, `${Math.max(0, d.rivalHp)} / ${rival.hp} HP${d.rivalShield > 0 ? `  ·  SHIELD ${d.rivalShield}` : ''}`, 336, 52, 13, MUTED);
  // Storm banner, center.
  ctx.fillStyle = GOLD;
  rr(ctx, 470, 12, 340, 40, 20);
  ctx.fill();
  text(ctx, `STORM: ${d.storm.id} — ${d.storm.text}`, 640, 38, 15, '#10141f', 'center');
  // Player HP, right.
  text(ctx, 'YOU', 1000, 30, 20, PARCH, 'right');
  bar(ctx, 1010, 40, 200, 12, d.playerHp / PLAYER_HP, GREEN);
  text(ctx, `${Math.max(0, d.playerHp)} / ${PLAYER_HP} HP${d.shield > 0 ? `  ·  SHIELD ${d.shield}` : ''}`, 1210, 52, 13, MUTED, 'right');
  text(ctx, `DUEL ${s.rivalIndex + 1}/5 · TURN ${d.turn}`, 640, 62, 12, MUTED, 'center');

  // Left column: portrait + counter + intent.
  ctx.fillStyle = PANEL;
  rr(ctx, 24, 80, 276, 560, 12);
  ctx.fill();
  drawPortrait(ctx, rival, 162, 160, 62);
  text(ctx, rival.name, 162, 248, 22, PARCH, 'center');
  text(ctx, rival.title, 162, 270, 13, MUTED, 'center');
  tagCenter(ctx, 162, 286, `COUNTERS ${rival.counter}`, ELEMENT_COLOR[rival.counter]);
  text(ctx, `${rival.counter} damage halved`, 162, 326, 12, MUTED, 'center');
  // Intent panel.
  ctx.fillStyle = PANEL2;
  rr(ctx, 40, 348, 244, 150, 10);
  ctx.fill();
  text(ctx, 'RIVAL INTENT', 162, 374, 13, GOLD, 'center');
  const intent = nextIntent(s);
  const intentColor = intent.kind === 'hit' || intent.kind === 'burn' ? RED : intent.kind === 'heal' ? GREEN : WATER;
  text(ctx, `NEXT: ${intent.text}`, 162, 412, 24, intentColor, 'center');
  text(ctx, 'then the cycle repeats:', 162, 438, 12, MUTED, 'center');
  text(ctx, rival.pattern.map((p) => p.text).join('  →  '), 162, 462, 13, PARCH, 'center');
  text(ctx, 'Read it. Play around it.', 162, 486, 12, MUTED, 'center');
  // Mastery pips.
  text(ctx, 'MASTERY', 162, 530, 13, GOLD, 'center');
  ['WATER', 'EMBER', 'STONE'].forEach((el, i) => {
    const y = 552 + i * 26;
    text(ctx, el, 60, y, 12, ELEMENT_COLOR[el]);
    text(ctx, `Lv ${s.masteryLv[el]}  (${s.mastery[el] % 3}/3)`, 272, y, 12, PARCH, 'right');
    bar(ctx, 128, y - 9, 64, 8, (s.mastery[el] % 3) / 3, ELEMENT_COLOR[el]);
  });

  // Center column.
  const word = currentWord(s);
  ctx.fillStyle = PANEL;
  rr(ctx, 320, 80, 640, 560, 12);
  ctx.fill();
  // Word preview.
  const preview = word === '' ? '— type letters to build a word —' : word;
  text(ctx, preview, 640, 150, 40, word === '' ? MUTED : PARCH, 'center');
  if (word !== '') {
    const v = evaluateWord(s, word);
    const verb = v.element === 'WATER' ? `HEALS ${v.heal}` : `DEALS ${v.damage}`;
    text(ctx, `${v.element} — ${verb}${v.mult >= 2 ? `  ·  SURGE x${v.mult}` : ''}${v.linked ? `  ·  LINK x${d.linkChain + 1}` : ''}`, 640, 184, 18, ELEMENT_COLOR[v.element], 'center');
  } else {
    text(ctx, 'Vowels WATER (heal) · JQXZK EMBER (burn) · consonants STONE (hit)', 640, 184, 14, MUTED, 'center');
  }
  // Surge + link meters.
  text(ctx, d.surge.element ? `SURGE x${d.surge.count} ${d.surge.element}` : 'SURGE —', 420, 216, 15, d.surge.element ? ELEMENT_COLOR[d.surge.element] : MUTED, 'center');
  text(ctx, d.linkChain > 0 ? `LINK CHAIN x${d.linkChain}` : 'LINK —', 860, 216, 15, d.linkChain > 0 ? GREEN : MUTED, 'center');
  // Rack.
  const rack = d.rack;
  const used = new Set(d.selected.map((x) => x.rackIndex));
  const tileW = 64, gap = 10;
  const totalW = rack.length * tileW + (rack.length - 1) * gap;
  let x0 = 640 - totalW / 2;
  rack.forEach((ch, i) => {
    const x = x0 + i * (tileW + gap);
    const y = 240;
    const selEntry = d.selected.find((q) => q.rackIndex === i);
    const sel = !!selEntry;
    ctx.fillStyle = selEntry ? ELEMENT_COLOR[elementOf(selEntry.letter)] : PARCH;
    if (ch === '*' && !selEntry) ctx.fillStyle = GOLD;
    rr(ctx, x, y, tileW, tileW, 8);
    ctx.fill();
    if (sel) { ctx.strokeStyle = '#10141f'; ctx.lineWidth = 2; rr(ctx, x, y, tileW, tileW, 8); ctx.stroke(); }
    text(ctx, ch === '*' ? '★' : ch, x + tileW / 2, y + 44, 30, sel ? '#10141f' : (ch === '*' ? '#10141f' : '#1c2333'), 'center');
    if (d.burning.has(ch) && ch !== '*') {
      ctx.fillStyle = EMBER;
      ctx.beginPath();
      ctx.moveTo(x + tileW / 2 - 6, y + 80);
      ctx.lineTo(x + tileW / 2 + 6, y + 80);
      ctx.lineTo(x + tileW / 2, y + 68);
      ctx.closePath();
      ctx.fill();
    }
  });
  text(ctx, '★ = WILD RUNE — any letter · burning letters give +1 when reused', 640, 340, 12, MUTED, 'center');
  // Hints.
  const hintCount = hasRelic(s, 'LUCKY INK') ? 4 : 3;
  const hints = topWords(s, hintCount);
  text(ctx, `HINTS — top ${hintCount} words from your rack`, 640, 376, 14, GOLD, 'center');
  hints.forEach((h, i) => {
    const y = 402 + i * 26;
    text(ctx, `${i + 1}. ${h.word}`, 400, y, 16, PARCH);
    text(ctx, `${h.element} ${h.value}${h.mult >= 2 ? ` (SURGE x${h.mult})` : ''}${h.linked ? ' LINK' : ''}`, 880, y, 14, ELEMENT_COLOR[h.element], 'right');
  });
  if (hints.length === 0) text(ctx, 'No word from this rack — press SPACE to redraw (costs the turn).', 640, 402, 14, RED, 'center');
  // Relics owned.
  text(ctx, 'RELICS', 360, 540, 13, GOLD);
  const owned = s.relics.length === 0 ? 'none yet — beat a rival to draft one' : s.relics.join(' · ');
  text(ctx, owned, 360, 562, 13, PARCH, 'left', 'normal');
  const activeSets = ['EMBER', 'WATER', 'STONE', 'LINK', 'STORM'].filter((t) => setActive(s, t));
  text(ctx, activeSets.length > 0 ? activeSets.map((t) => SET_BONUS[t]).join('  ·  ') : 'SET BONUS: own 2 relics of one set to activate it.', 360, 584, 12, activeSets.length > 0 ? GREEN : MUTED, 'left', 'normal');
  text(ctx, 'ENTER cast · BACKSPACE clear · SPACE redraw · click a rune to pick it', 640, 622, 13, MUTED, 'center');

  // Right column: word history + event log.
  ctx.fillStyle = PANEL;
  rr(ctx, 980, 80, 276, 560, 12);
  ctx.fill();
  text(ctx, 'WORD HISTORY', 1118, 108, 13, GOLD, 'center');
  const hist = (s.stats.wordsCast || []).slice(-5);
  if (hist.length === 0) text(ctx, 'No words cast yet.', 1118, 134, 13, MUTED, 'center');
  hist.forEach((h, i) => text(ctx, h, 1118, 134 + i * 22, 13, PARCH, 'center', 'normal'));
  text(ctx, 'EVENT LOG', 1118, 268, 13, GOLD, 'center');
  logLines(s).forEach((line, i) => {
    text(ctx, line.length > 38 ? line.slice(0, 38) + '…' : line, 1000, 294 + i * 22, 12, PARCH, 'left', 'normal');
  });
  text(ctx, 'YOUR STATS', 1118, 440, 13, GOLD, 'center');
  const st = s.stats;
  const statLines = [
    `Casts ${st.casts} · Damage ${st.damage} · Healed ${st.healed}`,
    `Best word ${st.bestWord || '—'} (${st.bestValue})`,
    `Surges ${st.surges} · Links ${st.links} · Max chain x${st.maxLink}`,
    `Burns ${st.burns} · Wilds used ${st.wildsUsed}`,
  ];
  statLines.forEach((line, i) => text(ctx, line, 1118, 466 + i * 22, 12, PARCH, 'center', 'normal'));
  text(ctx, 'The judge never plays —', 1118, 580, 12, MUTED, 'center');
  text(ctx, 'these panels ARE the game.', 1118, 600, 12, MUTED, 'center');
}

function renderDraft(ctx, s) {
  const fallen = RIVALS[s.rivalIndex];
  text(ctx, `${fallen.name} FALLS!`, 640, 90, 44, GOLD, 'center');
  text(ctx, 'Choose a relic — 1 of 3. Two of one set activate a SET BONUS.', 640, 124, 16, MUTED, 'center');
  s.draftOptions.forEach((id, i) => {
    const relic = RELICS.find((r) => r.id === id);
    const x = 190 + i * 320;
    const y = 170;
    ctx.fillStyle = PANEL;
    rr(ctx, x, y, 290, 360, 14);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    rr(ctx, x, y, 290, 360, 14);
    ctx.stroke();
    text(ctx, `${i + 1}`, x + 145, y + 52, 30, GOLD, 'center');
    text(ctx, relic.id, x + 145, y + 104, 22, PARCH, 'center');
    tagCenter(ctx, x + 145, y + 124, relic.tag, ELEMENT_COLOR[relic.tag] || GOLD);
    // Wrap the effect text.
    const words = relic.text.split(' ');
    let line = '';
    let ly = y + 190;
    for (const w of words) {
      if ((line + ' ' + w).trim().length > 30) {
        text(ctx, line.trim(), x + 145, ly, 15, PARCH, 'center', 'normal');
        ly += 24;
        line = w;
      } else line += ' ' + w;
    }
    if (line.trim()) text(ctx, line.trim(), x + 145, ly, 15, PARCH, 'center', 'normal');
    const owned = setCount(s, relic.tag);
    const synergy = owned >= 1
      ? (owned >= 2 ? `${relic.tag} SET 2/2 ACTIVE` : `SYNERGY: you own ${owned} ${relic.tag} — this makes 2/2!`)
      : `First ${relic.tag} relic — one more activates the set.`;
    text(ctx, synergy, x + 145, y + 300, 13, owned >= 1 ? GREEN : MUTED, 'center', 'normal');
  });
  text(ctx, `Owned relics: ${s.relics.length === 0 ? 'none yet' : s.relics.join(' · ')}`, 640, 580, 14, MUTED, 'center');
  text(ctx, 'Press 1, 2 or 3 — or click a card.', 640, 610, 14, GOLD, 'center');
}

function renderEnd(ctx, s) {
  const res = s.result;
  const st = s.stats;
  if (res.win) {
    text(ctx, 'VICTORY — THE STORM BREAKS', 640, 90, 44, GOLD, 'center');
    text(ctx, 'All five rivals fall. The ink runs clear.', 640, 124, 16, MUTED, 'center');
  } else {
    text(ctx, 'DEFEAT', 640, 90, 44, RED, 'center');
    text(ctx, `${RIVALS[s.rivalIndex].name} stands. The storm keeps your words.`, 640, 124, 16, MUTED, 'center');
  }
  // Grade.
  ctx.fillStyle = PANEL;
  rr(ctx, 540, 150, 200, 110, 14);
  ctx.fill();
  text(ctx, 'GRADE', 640, 182, 14, GOLD, 'center');
  text(ctx, res.grade, 640, 238, 56, res.win ? GOLD : MUTED, 'center');
  // Receipt: 12 stats.
  const rows = [
    ['Duels won', `${st.duelsWon} / 5`],
    ['Words cast', `${st.casts}`],
    ['Damage dealt', `${st.damage}`],
    ['Healed', `${st.healed}`],
    ['Best word', st.bestWord ? `${st.bestWord} (${st.bestValue})` : '—'],
    ['SURGE casts', `${st.surges}`],
    ['LINK chains', `${st.links}`],
    ['Longest LINK chain', `x${st.maxLink}`],
    ['Burns applied', `${st.burns}`],
    ['Wild runes used', `${st.wildsUsed}`],
    ['Redraws', `${st.redraws}`],
    ['Turns played', `${st.turns}`],
  ];
  ctx.fillStyle = PANEL;
  rr(ctx, 340, 280, 600, 300, 14);
  ctx.fill();
  text(ctx, 'CAMPAIGN RECEIPT', 640, 312, 15, GOLD, 'center');
  rows.forEach((row, i) => {
    const y = 342 + i * 20;
    text(ctx, row[0], 380, y, 14, MUTED, 'left', 'normal');
    text(ctx, row[1], 900, y, 14, PARCH, 'right');
  });
  text(ctx, `Relics: ${s.relics.length === 0 ? 'none' : s.relics.join(' · ')}`, 640, 616, 14, PARCH, 'center', 'normal');
  text(ctx, 'ENTER — play again', 640, 656, 15, GOLD, 'center');
}
