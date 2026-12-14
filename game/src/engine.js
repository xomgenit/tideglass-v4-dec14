// TIDEGLASS BANNER engine: flood clock, height & cover, movement ranges,
// damage forecast, undo, hint search, status combos, recruit/capture,
// enemy AI behaviours, weather/tide phases and the 3-phase boss.
// Pure logic, no DOM: the headless bot test drives this same code.

import { GRID_W, GRID_H, TERRAIN, CLASSES, ABILITIES, ENEMIES, BOSS, MISSIONS, WEATHER_PHASES, STATUS_COMBOS } from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 123456789;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const TERRAIN_KEYS = Object.keys(TERRAIN);

export function generateMap(rng, missionId) {
  const tiles = [];
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const r = rng();
      let key = 'sand';
      if (r < 0.10) key = 'deep'; else if (r < 0.16) key = 'pool';
      else if (r < 0.34) key = 'grass'; else if (r < 0.44) key = 'reed';
      else if (r < 0.62) key = 'stone'; else if (r < 0.70) key = 'coral';
      else if (r < 0.76) key = 'spire'; else if (r < 0.81) key = 'wreck';
      tiles.push({ x, y, terrain: key, ice: false, fire: 0 });
    }
  }
  // Guaranteed readable structure: beacon centre, hero shelf left, foe shelf right.
  const at = (x, y) => tiles[y * GRID_W + x];
  at(5, 4).terrain = 'beacon'; at(6, 4).terrain = 'stone';
  for (let y = 2; y <= 6; y++) { at(1, y).terrain = y % 2 ? 'stone' : 'grass'; at(10, y).terrain = y % 2 ? 'grass' : 'stone'; }
  at(3, 1).terrain = 'spire'; at(8, 7).terrain = 'spire'; at(4, 7).terrain = 'pool'; at(7, 1).terrain = 'pool';
  at(5, 2).terrain = 'coral'; at(6, 6).terrain = 'coral'; at(2, 4).terrain = 'wreck'; at(9, 4).terrain = 'wreck';
  if (missionId >= 11) { at(6, 2).terrain = 'deep'; at(5, 6).terrain = 'deep'; }
  return tiles;
}

let nextUnitId = 1;
export function makeHero(classId, x, y, bonus = {}) {
  const c = CLASSES.find((k) => k.id === classId) || CLASSES[0];
  return {
    id: nextUnitId++, side: 'hero', kind: c.id, name: c.name, shape: c.shape, color: c.color,
    x, y, hp: c.hp + (bonus.hp || 0), maxHp: c.hp + (bonus.hp || 0),
    move: c.move + (bonus.move || 0), range: c.range, dmg: c.dmg + (bonus.dmg || 0),
    abilities: c.abilities.slice(), cooldowns: {}, statuses: {}, acted: false, moved: false, alive: true,
  };
}
export function makeEnemy(enemyId, x, y, scale = 1) {
  const e = ENEMIES.find((k) => k.id === enemyId) || ENEMIES[0];
  return {
    id: nextUnitId++, side: 'foe', kind: e.id, name: e.name, shape: e.shape, color: e.color,
    x, y, hp: Math.round(e.hp * scale), maxHp: Math.round(e.hp * scale),
    move: e.move, range: e.range, dmg: e.dmg, ai: e.ai,
    abilities: [], cooldowns: {}, statuses: {}, acted: false, moved: false, alive: true,
  };
}
export function makeBoss(x, y) {
  return {
    id: nextUnitId++, side: 'foe', kind: 'admiral', name: BOSS.name, shape: 'admiral', color: '#1b2a4a',
    x, y, hp: BOSS.hp, maxHp: BOSS.hp, move: BOSS.move, range: BOSS.range, dmg: BOSS.dmg,
    ai: 'boss', boss: true, phase: 1, abilities: [], cooldowns: {}, statuses: {},
    acted: false, moved: false, alive: true,
  };
}

export function newBattle({ missionId = 1, mode = 'campaign', seed = 7, squad = null, bonus = {} } = {}) {
  const rng = makeRng(seed * 7919 + missionId * 131);
  const mission = MISSIONS.find((m) => m.id === missionId) || MISSIONS[0];
  const tiles = generateMap(rng, missionId);
  const squadIds = squad || ['banneret', 'harpooner', 'tidecaller', 'glassbow', 'stormsinger'];
  const heroes = squadIds.slice(0, 6).map((id, i) => makeHero(id, 1, 2 + i, bonus));
  const foes = [];
  const pool = ENEMIES.slice(0, Math.min(ENEMIES.length, 4 + missionId));
  for (let i = 0; i < mission.foes; i++) {
    const e = pool[Math.floor(rng() * pool.length)];
    foes.push(makeEnemy(e.id, 9 + (i % 2), 1 + (i % 7), 1 + missionId * 0.04));
  }
  if (missionId === 12 || mode === 'bossrush') foes.push(makeBoss(10, 4));
  if (missionId === 11) foes.push(makeEnemy('frost-leviathan', 10, 4, 1.2));
  if (missionId === 6) foes.push(makeEnemy('tide-witch', 10, 4, 1.3));
  return {
    mission, mode, seed, tiles, units: [...heroes, ...foes],
    flood: mission.floodStart, kills: 0, round: 1, phase: 'hero',
    weatherIndex: 0, gold: 0, log: [`${mission.name}: ${mission.objective}. Every kill raises the flood!`],
    banner: null, over: false, won: false, undoStack: [], selectedId: heroes[0]?.id ?? null,
    beaconHeld: 0, salvaged: 0, rngState: seed,
  };
}

export const tileAt = (state, x, y) =>
  (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) ? null : state.tiles[y * GRID_W + x];
export const unitAt = (state, x, y) => state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const heightAt = (state, x, y) => { const t = tileAt(state, x, y); return t ? TERRAIN[t.terrain].height : 0; };
export const isFlooded = (state, x, y) => heightAt(state, x, y) < state.flood;
export const weather = (state) => WEATHER_PHASES[state.weatherIndex % WEATHER_PHASES.length];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Dijkstra movement range honouring terrain move costs and occupied tiles.
export function moveRange(state, unit) {
  const budget = unit.move + (unit.statuses.hasted ? 2 : 0);
  const best = new Map([[`${unit.x},${unit.y}`, 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const t = tileAt(state, nx, ny);
      if (!t) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.id !== unit.id) continue;
      const cost = cur.cost + (t.ice ? 1 : TERRAIN[t.terrain].move);
      if (cost > budget) continue;
      const key = `${nx},${ny}`;
      if (best.has(key) && best.get(key) <= cost) continue;
      best.set(key, cost);
      queue.push({ x: nx, y: ny, cost });
    }
  }
  best.delete(`${unit.x},${unit.y}`);
  return [...best.keys()].map((k) => { const [x, y] = k.split(',').map(Number); return { x, y }; });
}

export function attackRangeTiles(state, unit, range = unit.range) {
  const out = [];
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= 1 && d <= range) out.push({ x, y });
  }
  return out;
}

// Damage forecast shown before committing: height, cover, weather, statuses.
export function forecastDamage(state, attacker, defender, power = attacker.dmg, abilityId = null) {
  const ah = heightAt(state, attacker.x, attacker.y);
  const dh = heightAt(state, defender.x, defender.y);
  const tile = tileAt(state, defender.x, defender.y);
  let cover = tile ? TERRAIN[tile.terrain].cover : 0;
  if (weather(state).id === 'mist') cover *= 2;
  if (abilityId === 'glass-arrow' || abilityId === 'broadside') cover = 0;
  let dmg = power + Math.max(0, ah - dh) * (abilityId === 'spire-shot' ? 2 : 1);
  if (defender.statuses.marked) dmg += 2;
  if (abilityId === 'drown-song' && defender.statuses.wet) dmg *= 2;
  dmg = Math.max(1, dmg - cover);
  if (defender.statuses.shielded) dmg = Math.max(1, dmg - 3);
  if (defender.kind === 'barnacle-tank' && dist(attacker, defender) > 1) dmg = Math.ceil(dmg / 2);
  const crit = weather(state).id === 'glass' ? 30 : 10;
  const drownRisk = dh < state.flood + 1;
  return { dmg, cover, heightBonus: Math.max(0, ah - dh), crit, lethal: dmg >= defender.hp, drownRisk,
    text: `${dmg} dmg${cover ? ` (cover -${cover})` : ''}${ah > dh ? ' high ground!' : ''}${dmg >= defender.hp ? ' LETHAL — kill raises flood!' : ''}` };
}

function snapshot(state) {
  return JSON.stringify({ units: state.units, flood: state.flood, kills: state.kills, round: state.round,
    gold: state.gold, banner: state.banner, tiles: state.tiles, log: state.log.slice(-6) });
}
export function pushUndo(state) { state.undoStack.push(snapshot(state)); if (state.undoStack.length > 20) state.undoStack.shift(); }
export function undo(state) {
  const s = state.undoStack.pop();
  if (!s) return false;
  const d = JSON.parse(s);
  Object.assign(state, d, { over: false, won: false });
  state.log.push('Undone. The tide rewinds.');
  return true;
}

export function applyStatus(state, unit, status, events) {
  if (!status || !unit.alive) return;
  for (const combo of STATUS_COMBOS) {
    if ((combo.a === status && unit.statuses[combo.b]) || (combo.b === status && unit.statuses[combo.a])) {
      events.push(`${combo.name} on ${unit.name}! ${combo.desc}`);
      dealDamage(state, unit, 4, events, combo.name);
      delete unit.statuses[combo.a]; delete unit.statuses[combo.b];
      return;
    }
  }
  unit.statuses[status] = 2;
}

export function dealDamage(state, unit, amount, events, source = '') {
  if (!unit.alive) return;
  unit.hp -= amount;
  events.push(`${unit.name} takes ${amount}${source ? ` (${source})` : ''} — ${Math.max(0, unit.hp)}/${unit.maxHp} HP`);
  if (unit.hp <= 0) killUnit(state, unit, events);
}

export function killUnit(state, unit, events) {
  unit.alive = false; unit.hp = 0;
  if (unit.side === 'foe') {
    state.kills++;
    state.gold += 12;
    // The core rule: every kill raises the flood (one step per two kills,
    // so a squad that climbs between kills can outrun the water).
    if (state.kills % 2 === 0 && state.flood < 4) {
      state.flood++;
      events.push(`${unit.name} falls! THE FLOOD RISES to ${state.flood} — height below ${state.flood} is drowning!`);
    } else {
      events.push(`${unit.name} falls! One more kill raises the flood to ${Math.min(4, state.flood + 1)}.`);
    }
  } else {
    events.push(`${unit.name} falls to the water...`);
  }
  checkBattleEnd(state, events);
}

export function moveUnit(state, unit, x, y, events) {
  unit.x = x; unit.y = y; unit.moved = true;
  const t = tileAt(state, x, y);
  if (t && (t.terrain === 'deep' || t.terrain === 'pool')) applyStatus(state, unit, 'wet', events);
  if (t && t.fire > 0) applyStatus(state, unit, 'burning', events);
  events.push(`${unit.name} moves to ${TERRAIN[t.terrain].name} (height ${TERRAIN[t.terrain].height})`);
}

export function basicAttack(state, attacker, defender, events) {
  const f = forecastDamage(state, attacker, defender);
  events.push(`${attacker.name} attacks ${defender.name}: ${f.text}`);
  dealDamage(state, defender, f.dmg, events, 'attack');
  if (defender.kind === 'mirror-crab' && dist(attacker, defender) > 1 && attacker.alive) {
    events.push('Mirror Crab reflects the shot!');
    dealDamage(state, attacker, Math.ceil(f.dmg / 2), events, 'reflect');
  }
  attacker.acted = true;
}

export function useAbility(state, unit, abilityId, target, events) {
  const ab = ABILITIES[abilityId];
  if (!ab || (unit.cooldowns[abilityId] || 0) > 0) return false;
  unit.cooldowns[abilityId] = ab.cd;
  unit.acted = true;
  events.push(`${unit.name} uses ${ab.name}!`);
  const foe = target && target.side !== unit.side ? target : null;
  switch (ab.kind) {
    case 'damage': if (foe) { const f = forecastDamage(state, unit, foe, ab.power, abilityId);
      dealDamage(state, foe, f.dmg, events, ab.name); if (ab.status) applyStatus(state, foe, ab.status, events);
      if (abilityId === 'ricochet') { const other = state.units.find((u) => u.alive && u.side !== unit.side && u.id !== foe.id && dist(u, foe) <= 2);
        if (other) dealDamage(state, other, 3, events, 'ricochet'); } } break;
    case 'push': if (foe) { dealDamage(state, foe, ab.power, events, ab.name);
      shove(state, foe, Math.sign(foe.x - unit.x), Math.sign(foe.y - unit.y), weather(state).id === 'gale' ? 3 : 2, events); }
      else if (abilityId === 'tempest') for (const u of state.units.filter((u) => u.alive && u.side !== unit.side && dist(u, unit) <= 3))
        shove(state, u, Math.sign(u.x - unit.x) || 1, Math.sign(u.y - unit.y), 2, events);
      break;
    case 'pull': if (foe) { dealDamage(state, foe, ab.power, events, ab.name);
      shove(state, foe, Math.sign(unit.x - foe.x), Math.sign(unit.y - foe.y), 2, events); } break;
    case 'heal': if (target) { target.hp = Math.min(target.maxHp, target.hp + ab.power);
      events.push(`${target.name} healed to ${target.hp} HP`); } break;
    case 'shield': case 'buff': {
      const targets = ab.range === 0 ? state.units.filter((u) => u.alive && u.side === unit.side && dist(u, unit) <= 1)
        : [target || unit];
      for (const t of targets) { if (ab.status) applyStatus(state, t, ab.status, events);
        if (abilityId === 'rally-cry') t.moved = false; if (abilityId === 'full-sail') { t.moved = false; t.acted = false; } }
      break; }
    case 'banner': state.banner = { x: unit.x, y: unit.y, rounds: 2 };
      events.push('The banner is planted: allies within 2 cannot drown!'); break;
    case 'flood': state.flood = Math.min(4, state.flood + 1);
      events.push(`Tidecaller raises the flood to ${state.flood}!`); break;
    case 'ebb': state.flood = Math.max(0, state.flood - 1);
      events.push(`Ebb Pulse: flood falls to ${state.flood}.`); break;
    case 'status': case 'root': if (foe) { if (ab.power) dealDamage(state, foe, ab.power, events, ab.name);
      applyStatus(state, foe, ab.status, events); }
      if (abilityId === 'soak') for (const u of state.units.filter((u) => u.alive && dist(u, unit) <= 3)) applyStatus(state, u, 'wet', events);
      break;
    case 'teleport': { const pools = state.tiles.filter((t) => (t.terrain === 'pool' || t.terrain === 'deep') && !unitAt(state, t.x, t.y));
      if (pools.length) { const p = pools[0]; unit.x = p.x; unit.y = p.y; events.push(`${unit.name} steps through the tide pool!`); } break; }
    case 'freeze': for (const t of state.tiles) if (isFlooded(state, t.x, t.y) && dist(t, unit) <= 3) t.ice = true;
      events.push('Floodwater freezes into ice bridges!'); break;
    case 'wall': if (target) { const t = tileAt(state, target.x, target.y); if (t) t.fire = 2; }
      events.push('A pyre wall rises!'); break;
    case 'gold': state.gold += ab.power; state.salvaged++;
      events.push(`Salvaged ${ab.power} gold (total ${state.gold}).`); break;
    case 'recruit': if (foe && foe.hp <= foe.maxHp * 0.3) { foe.side = 'hero'; foe.acted = true;
        events.push(`${foe.name} surrenders and JOINS your banner! (recruit/capture)`); }
      else events.push('Parley refused — weaken them below 30% HP first.'); break;
    default: break;
  }
  checkBattleEnd(state, events);
  return true;
}

export function shove(state, unit, dx, dy, steps, events) {
  if (unit.statuses.rooted && steps > 0) { events.push(`${unit.name} is anchored and cannot be shoved.`); return; }
  for (let i = 0; i < steps; i++) {
    const nx = unit.x + dx, ny = unit.y + dy;
    if (!tileAt(state, nx, ny) || unitAt(state, nx, ny)) break;
    unit.x = nx; unit.y = ny;
  }
  const h = heightAt(state, unit.x, unit.y);
  events.push(`${unit.name} shoved to height ${h}${h < state.flood ? ' — UNDER WATER!' : ''}`);
  if (h < state.flood) applyStatus(state, unit, 'wet', events);
}

// Round end: flood drowns low ground, weather bends the rules, statuses tick.
export function endRound(state, events) {
  const w = weather(state);
  if (w.id === 'surge') { state.flood = Math.min(4, state.flood + 1); events.push('Storm Surge: flood +1!'); }
  if (w.id === 'ebb') { state.flood = Math.max(0, state.flood - 1); events.push('Ebb: flood -1.'); }
  for (const u of [...state.units]) {
    if (!u.alive) continue;
    const h = heightAt(state, u.x, u.y);
    const t = tileAt(state, u.x, u.y);
    const bannerSafe = state.banner && Math.abs(u.x - state.banner.x) + Math.abs(u.y - state.banner.y) <= 2;
    if (h < state.flood && !(t && t.ice) && !bannerSafe && u.kind !== 'drowned-knight') {
      events.push(`${u.name} is drowning on height ${h} (flood ${state.flood})!`);
      dealDamage(state, u, 6, events, 'drowning');
    }
    if (u.statuses.burning) dealDamage(state, u, 3, events, 'burning');
    for (const k of Object.keys(u.statuses)) { u.statuses[k]--; if (u.statuses[k] <= 0) delete u.statuses[k]; }
    for (const k of Object.keys(u.cooldowns)) if (u.cooldowns[k] > 0) u.cooldowns[k]--;
    u.acted = false; u.moved = false;
  }
  if (state.banner) { state.banner.rounds--; if (state.banner.rounds <= 0) state.banner = null; }
  const heroOnBeacon = state.units.some((u) => u.alive && u.side === 'hero' && tileAt(state, u.x, u.y)?.terrain === 'beacon');
  if (heroOnBeacon) { state.beaconHeld++; events.push(`Beacon held ${state.beaconHeld}/4 rounds.`); }
  state.round++;
  if (state.round % 2 === 1) state.weatherIndex++;
  events.push(`— Round ${state.round}: ${weather(state).name}. ${weather(state).desc} Flood level ${state.flood}.`);
  checkBattleEnd(state, events);
}

export function checkBattleEnd(state, events) {
  if (state.over) return;
  const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
  const foes = state.units.filter((u) => u.alive && u.side === 'foe');
  if (state.mission.id === 3 && state.beaconHeld >= 4) { state.over = true; state.won = true; }
  else if (foes.length === 0) { state.over = true; state.won = true; }
  else if (heroes.length === 0) { state.over = true; state.won = false; }
  if (state.over) events.push(state.won ? 'VICTORY! The banner stands above the water.' : 'DEFEAT — the flood takes the banner.');
}

// Enemy AI: each kind follows its behaviour tag; all fear the flood.
export function enemyTurn(state, events) {
  for (const foe of state.units.filter((u) => u.alive && u.side === 'foe')) {
    if (state.over) break;
    if (foe.statuses.frozen) { events.push(`${foe.name} is frozen solid.`); continue; }
    const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
    if (!heroes.length) break;
    if (foe.boss) bossAct(state, foe, heroes, events);
    let target = heroes.slice().sort((a, b) => dist(foe, a) - dist(foe, b))[0];
    if (foe.ai === 'snipe' || foe.ai === 'teleport' || foe.ai === 'steal')
      target = heroes.slice().sort((a, b) => a.hp - b.hp)[0];
    if (foe.ai === 'flood' && state.round % 2 === 0) {
      state.flood = Math.min(4, state.flood + 1);
      events.push(`Tide Witch raises the flood to ${state.flood}!`);
    }
    if (dist(foe, target) > foe.range) {
      const options = moveRange(state, foe);
      options.sort((a, b) => {
        const score = (p) => Math.abs(p.x - target.x) + Math.abs(p.y - target.y)
          - heightAt(state, p.x, p.y) * 1.5 + (heightAt(state, p.x, p.y) < state.flood ? 8 : 0);
        return score(a) - score(b);
      });
      if (options.length) { foe.x = options[0].x; foe.y = options[0].y; foe.moved = true; }
    }
    if (dist(foe, target) <= foe.range && target.alive) {
      const f = forecastDamage(state, foe, target);
      events.push(`${foe.name} hits ${target.name}: ${f.text}`);
      dealDamage(state, target, f.dmg, events, foe.name);
      if (foe.ai === 'push' && target.alive) shove(state, target, Math.sign(target.x - foe.x) || -1, Math.sign(target.y - foe.y), 2, events);
      if (foe.ai === 'pull' && target.alive) shove(state, target, Math.sign(foe.x - target.x), Math.sign(foe.y - target.y), 2, events);
      if (foe.ai === 'shock') applyStatus(state, target, 'shocked', events);
      if (foe.ai === 'burn') applyStatus(state, target, 'burning', events);
      if (foe.ai === 'freeze') applyStatus(state, target, 'frozen', events);
    }
    foe.acted = true;
  }
}

export function bossAct(state, boss, heroes, events) {
  const frac = boss.hp / boss.maxHp;
  const phase = frac <= 0.33 ? 3 : frac <= 0.66 ? 2 : 1;
  if (phase !== boss.phase) {
    boss.phase = phase;
    events.push(`${BOSS.phases[phase - 1].name}: ${BOSS.phases[phase - 1].desc}`);
    if (phase === 3) state.flood = Math.min(4, state.flood + 2);
  }
  if (phase === 1 && state.round % 2 === 0) {
    const spot = state.tiles.find((t) => t.x >= 9 && !unitAt(state, t.x, t.y));
    if (spot) { state.units.push(makeEnemy('brine-rat', spot.x, spot.y)); events.push('The Admiral summons a Brine Rat!'); }
    state.flood = Math.min(4, state.flood + 0); // kills already raise it; phase 1 pressure is summons
  }
  if (phase === 2) for (const h of heroes) shove(state, h, 0, Math.sign(4 - h.y) || 1, 1, events);
}

// Hint search: score every hero move+attack and return the best line.
export function hintSearch(state) {
  let best = null;
  for (const hero of state.units.filter((u) => u.alive && u.side === 'hero' && !u.acted)) {
    const spots = [{ x: hero.x, y: hero.y }, ...moveRange(state, hero)];
    for (const spot of spots) {
      const h = heightAt(state, spot.x, spot.y);
      let score = h * 3 - (h < state.flood ? 25 : 0) - (h === state.flood ? 6 : 0);
      let target = null;
      for (const foe of state.units.filter((u) => u.alive && u.side === 'foe')) {
        const d = Math.abs(spot.x - foe.x) + Math.abs(spot.y - foe.y);
        if (d <= hero.range) {
          const ghost = { ...hero, x: spot.x, y: spot.y };
          const f = forecastDamage(state, ghost, foe);
          const s = f.dmg * 2 + (f.lethal ? 15 - (heightAt(state, hero.x, hero.y) < state.flood + 1 ? 10 : 0) : 0);
          if (s > score) { score = s; target = foe; }
        }
      }
      if (!best || score > best.score) best = { hero, spot, target, score,
        text: target ? `${hero.name}: move to height ${h}, hit ${target.name}` : `${hero.name}: climb to height ${h} before the flood` };
    }
  }
  return best;
}

// Turn-order rail data: heroes then foes, fastest first, with flood warning.
export function turnOrder(state) {
  return state.units.filter((u) => u.alive)
    .slice().sort((a, b) => (b.move - a.move) || (a.side === b.side ? 0 : a.side === 'hero' ? -1 : 1))
    .map((u) => ({ name: u.name, side: u.side, color: u.color, hp: u.hp, maxHp: u.maxHp,
      drowning: heightAt(state, u.x, u.y) < state.flood, acted: u.acted }));
}

// Headless bot: plays a whole battle with hint-search greed; used by tests.
export function botPlayBattle(state, maxRounds = 40) {
  const events = [];
  let guard = 0;
  while (!state.over && state.round <= maxRounds && guard++ < 500) {
    for (const hero of state.units.filter((u) => u.alive && u.side === 'hero')) {
      if (state.over) break;
      const hint = hintSearch({ ...state, units: state.units });
      const me = state.units.find((u) => u.id === hero.id);
      if (!me || !me.alive || me.acted) continue;
      const foes = state.units.filter((u) => u.alive && u.side === 'foe')
        .sort((a, b) => dist(me, a) - dist(me, b));
      if (foes.length && dist(me, foes[0]) > me.range) {
        const options = moveRange(state, me).sort((a, b) =>
          (Math.abs(a.x - foes[0].x) + Math.abs(a.y - foes[0].y) - heightAt(state, a.x, a.y))
          - (Math.abs(b.x - foes[0].x) + Math.abs(b.y - foes[0].y) - heightAt(state, b.x, b.y)));
        if (options.length) moveUnit(state, me, options[0].x, options[0].y, events);
      }
      const inRange = state.units.filter((u) => u.alive && u.side === 'foe' && dist(me, u) <= me.range)
        .sort((a, b) => a.hp - b.hp)[0];
      const readyAbility = me.abilities.find((id) => (me.cooldowns[id] || 0) === 0
        && ABILITIES[id].kind === 'damage' && inRange && dist(me, inRange) <= ABILITIES[id].range);
      if (readyAbility) useAbility(state, me, readyAbility, inRange, events);
      else if (inRange) basicAttack(state, me, inRange, events);
      else me.acted = true;
      void hint;
    }
    if (state.over) break;
    enemyTurn(state, events);
    if (!state.over) endRound(state, events);
  }
  return { over: state.over, won: state.won, rounds: state.round, flood: state.flood, kills: state.kills, events: events.length };
}
