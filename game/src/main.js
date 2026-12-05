// main.js — boot: build the state (staged for ?shot=, fresh otherwise),
// wire keyboard + mouse, render on every event.
import { newCampaign } from './state.js';
import { render } from './render.js';
import { handleClick, handleKey } from './input.js';
import { stagedState } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;
let s;
if (shot) s = stagedState(shot, seed);
else s = newCampaign((Date.now() % 2147483647) || 1);

function draw() { render(ctx, s); }

window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') return;
  e.preventDefault();
  handleKey(s, e.key);
  draw();
});

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  handleClick(s, x, y);
  draw();
});

draw();
// Exposed for headless probes (live playthrough + screenshots).
window.__game = { get state() { return s; }, draw };
