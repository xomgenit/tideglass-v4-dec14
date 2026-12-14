// TIDEGLASS BANNER entry: screens (menu, campaign map, battle, boon draft,
// shop & forge, boss arena), mouse + keyboard play, deterministic screenshot
// scenes (?shot=cover|campaign|draft|boss), and a headless bot hook for tests.
// Rule of the game: every kill raises the flood; low ground drowns.

import { CLASSES, ABILITIES, BOONS, COUNTS } from './data.js';
import {
  newBattle, moveRange, unitAt, dist, moveUnit, basicAttack, useAbility,
  enemyTurn, endRound, hintSearch, pushUndo, undo, botPlayBattle, applyStatus,
} from './engine.js';
import { drawBattle, drawCampaign, drawDraft, drawBoss, drawMenu, BOARD, VIEW_W, VIEW_H } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const ui = {
  screen: 'menu', selectedId: null, hover: null, forecastTarget: null, hint: null,
  campaignAt: 4, gold: 240, boonPicks: [BOONS[0], BOONS[7], BOONS[17]],
  squad: ['banneret', 'harpooner', 'tidecaller', 'glassbow', 'stormsinger', 'reefwarden'],
  bonus: {}, replay: [],
};
let state = null;

function startBattle(missionId, seed = 7) {
  state = newBattle({ missionId, seed, squad: ui.squad, bonus: ui.bonus });
  ui.selectedId = state.units.find((u) => u.side === 'hero')?.id ?? null;
  ui.hint = null; ui.forecastTarget = null; ui.replay = [];
  ui.screen = missionId === 12 ? 'boss' : 'battle';
  announce(state.log[0]);
}
function announce(s) {
  const el = document.getElementById('status');
  if (el) el.textContent = s;
}
function logEvents(events) {
  for (const e of events) { state.log.push(e); ui.replay.push(e); }
  if (events.some((e) => e.includes('FLOOD RISES'))) sfx.splash();
  if (events.some((e) => e.includes('VICTORY'))) sfx.victory();
  if (events.some((e) => e.includes('DEFEAT'))) sfx.defeat();
  announce(events[events.length - 1] || '');
}

// Screenshot scenes: real game states, arranged to show each system clearly.
function setupShot(name) {
  if (name === 'campaign') { ui.screen = 'campaign'; ui.campaignAt = 4; return; }
  if (name === 'draft') { ui.screen = 'draft'; ui.gold = 240; ui.boonPicks = [BOONS[0], BOONS[7], BOONS[17]]; return; }
  if (name === 'boss') {
    startBattle(12, 42);
    state.flood = 2; state.round = 6; state.weatherIndex = 1; state.gold = 180;
    const boss = state.units.find((u) => u.boss);
    if (boss) { boss.hp = 54; boss.phase = 2; boss.x = 9; boss.y = 4; }
    const heroes = state.units.filter((u) => u.side === 'hero');
    const spots = [[4, 4], [6, 3], [5, 6], [3, 1], [5, 2], [4, 6]];
    const ground = ['beacon', 'stone', 'stone', 'spire', 'coral', 'stone'];
    heroes.forEach((h, i) => { h.x = spots[i][0]; h.y = spots[i][1];
      state.tiles[spots[i][1] * 12 + spots[i][0]].terrain = ground[i]; });
    state.tiles[4 * 12 + 9].terrain = 'stone';
    state.banner = { x: 4, y: 4, rounds: 2 };
    ui.selectedId = heroes[1].id; // Harpooner, foe in range
    const foe = state.units.filter((u) => u.side === 'foe' && !u.boss)
      .sort((a, b) => dist(heroes[1], a) - dist(heroes[1], b))[0];
    ui.forecastTarget = foe?.id ?? null;
    const ev = []; applyStatus(state, heroes[0], 'shielded', ev); applyStatus(state, foe, 'wet', ev);
    state.log.push('Phase 2 — The Maelstrom: the Admiral pulls everyone toward deep water!');
    state.log.push('Banner planted: allies within 2 cannot drown.');
    ui.screen = 'boss';
    return;
  }
  // cover battle
  startBattle(5, 14);
  state.flood = 2; state.round = 4; state.weatherIndex = 4; state.gold = 130;
  const heroes = state.units.filter((u) => u.side === 'hero');
  const spots = [[5, 4], [6, 3], [4, 6], [3, 1], [5, 2], [6, 5]];
  const ground = ['beacon', 'stone', 'stone', 'spire', 'coral', 'stone'];
  heroes.forEach((h, i) => { h.x = spots[i][0]; h.y = spots[i][1];
    state.tiles[spots[i][1] * 12 + spots[i][0]].terrain = ground[i]; });
  const foes = state.units.filter((u) => u.side === 'foe');
  const foeSpots = [[8, 3], [9, 5], [8, 6], [10, 2], [9, 1], [10, 6], [7, 5], [10, 4], [8, 1]];
  foes.forEach((f, i) => { if (foeSpots[i]) { f.x = foeSpots[i][0]; f.y = foeSpots[i][1]; } });
  state.banner = { x: 5, y: 4, rounds: 2 };
  ui.selectedId = heroes[1].id; // Harpooner: move corners + red range rings
  ui.forecastTarget = foes[0]?.id ?? null;
  const ev = [];
  applyStatus(state, foes[0], 'wet', ev); applyStatus(state, heroes[4], 'hasted', ev);
  applyStatus(state, foes[2], 'marked', ev);
  state.log.push('Kill! THE FLOOD RISES to 2 — height 1 ground is drowning!');
  state.log.push('Sea Mist: cover counts double. Hint search shines.');
  ui.hint = hintSearch(state);
  ui.screen = 'battle';
}

function draw() {
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  if (ui.screen === 'menu') drawMenu(ctx, ui);
  else if (ui.screen === 'campaign') drawCampaign(ctx, ui);
  else if (ui.screen === 'draft') drawDraft(ctx, ui);
  else if (ui.screen === 'boss' && state) drawBoss(ctx, state, ui);
  else if (state) drawBattle(ctx, state, ui);
  else drawMenu(ctx, ui);
}

function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * VIEW_W / r.width;
  const y = (e.clientY - r.top) * VIEW_H / r.height;
  const tx = Math.floor((x - BOARD.x) / BOARD.tile);
  const ty = Math.floor((y - BOARD.y) / BOARD.tile);
  return { x, y, tx, ty };
}

function endTurn() {
  if (!state || state.over) return;
  pushUndo(state);
  const events = [];
  enemyTurn(state, events);
  if (!state.over) endRound(state, events);
  logEvents(events);
  const next = state.units.find((u) => u.alive && u.side === 'hero' && !u.acted);
  if (next) ui.selectedId = next.id;
  if (state.won) { ui.gold += state.mission.reward; }
}

canvas.addEventListener('mousemove', (e) => {
  const { tx, ty } = tileFromEvent(e);
  ui.hover = tx >= 0 && ty >= 0 && tx < 12 && ty < 9 ? { x: tx, y: ty } : null;
  if (state && ui.hover) {
    const u = unitAt(state, tx, ty);
    if (u && u.side === 'foe') ui.forecastTarget = u.id;
  }
  draw();
});

canvas.addEventListener('click', (e) => {
  const { x, y, tx, ty } = tileFromEvent(e);
  if (ui.screen === 'menu') { ui.screen = 'campaign'; draw(); return; }
  if (ui.screen === 'campaign') { startBattle(ui.campaignAt); draw(); return; }
  if (ui.screen === 'draft') {
    if (y > 160 && y < 400) { const i = Math.min(2, Math.floor((x - 40) / 410)); pickBoon(i); }
    draw(); return;
  }
  if (!state) return;
  // side-panel buttons
  if (x > 792 && y > 560 && y < 602) {
    const i = Math.floor((x - 810) / 112);
    if (i === 0) endTurn();
    else if (i === 1) { ui.hint = hintSearch(state); if (ui.hint) { ui.selectedId = ui.hint.hero.id; announce(ui.hint.text); } }
    else if (i === 2) { if (undo(state)) sfx.splash(); }
    else ui.screen = 'menu';
    draw(); return;
  }
  if (tx < 0 || ty < 0 || tx >= 12 || ty >= 9 || state.over) { draw(); return; }
  const clicked = unitAt(state, tx, ty);
  const sel = state.units.find((u) => u.id === ui.selectedId && u.alive);
  if (clicked && clicked.side === 'hero') { ui.selectedId = clicked.id; sfx.select(); draw(); return; }
  if (!sel || sel.side !== 'hero') { draw(); return; }
  if (clicked && clicked.side === 'foe' && !sel.acted && dist(sel, clicked) <= sel.range) {
    pushUndo(state);
    const events = []; basicAttack(state, sel, clicked, events); logEvents(events); sfx.hit();
    draw(); return;
  }
  if (!sel.moved && moveRange(state, sel).some((m) => m.x === tx && m.y === ty)) {
    pushUndo(state);
    const events = []; moveUnit(state, sel, tx, ty, events); logEvents(events); sfx.move();
  }
  draw();
});

function pickBoon(i) {
  const b = ui.boonPicks[i];
  if (b) announce(`Boon taken: ${b.name} — ${b.desc}`);
  ui.campaignAt = Math.min(12, ui.campaignAt + 1);
  ui.screen = 'campaign';
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'enter') {
    if (ui.screen === 'menu') ui.screen = 'campaign';
    else if (ui.screen === 'campaign') startBattle(ui.campaignAt);
    else if (ui.screen === 'draft') { ui.screen = 'campaign'; }
    else if (state && state.over && state.won) { ui.screen = 'draft'; ui.boonPicks = [BOONS[3], BOONS[10], BOONS[20]]; }
    else endTurn();
  } else if (k === 'c') ui.screen = 'campaign';
  else if (k === 'd') ui.screen = 'draft';
  else if (k === 'b') startBattle(12, 42);
  else if (k === 'm') ui.screen = 'menu';
  else if (k === 'r' && state) startBattle(state.mission.id, state.seed + 1);
  else if (k === 'h' && state) { ui.hint = hintSearch(state); if (ui.hint) ui.selectedId = ui.hint.hero.id; }
  else if (k === 'u' && state) { if (undo(state)) sfx.splash(); }
  else if (['1', '2', '3'].includes(k)) {
    if (ui.screen === 'draft') pickBoon(Number(k) - 1);
    else if (state) {
      const sel = state.units.find((u) => u.id === ui.selectedId && u.alive && u.side === 'hero');
      const abilityId = sel?.abilities[Number(k) - 1];
      if (sel && abilityId && !sel.acted) {
        const ab = ABILITIES[abilityId];
        const target = state.units.filter((u) => u.alive && u.side !== sel.side && dist(sel, u) <= ab.range)
          .sort((a, b) => a.hp - b.hp)[0]
          || state.units.filter((u) => u.alive && u.side === 'hero').sort((a, b) => a.hp - b.hp)[0];
        pushUndo(state);
        const events = [];
        if (useAbility(state, sel, abilityId, target, events)) { logEvents(events); sfx.ability(); }
      }
    }
  } else if (k === 'tab') {
    e.preventDefault();
    if (state) {
      const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
      const idx = heroes.findIndex((u) => u.id === ui.selectedId);
      ui.selectedId = heroes[(idx + 1) % heroes.length]?.id ?? ui.selectedId;
    }
  }
  draw();
});

function resize() {
  canvas.width = Math.min(1600, window.innerWidth);
  canvas.height = Math.min(1000, window.innerHeight);
  draw();
}
window.addEventListener('resize', resize);

// Headless test hook: bot plays full missions through the real engine.
window.__tideglass = {
  counts: COUNTS,
  botMission: (missionId, seed = 7) => botPlayBattle(newBattle({ missionId, seed, squad: ui.squad })),
  classes: CLASSES.map((c) => c.name),
};

if (shot) setupShot(shot);
canvas.width = VIEW_W; canvas.height = VIEW_H;
draw();
