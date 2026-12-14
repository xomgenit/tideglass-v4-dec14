// TIDEGLASS BANNER renderer: bright readable board, huge flood banner,
// distinct unit silhouettes per class, move/range overlays that never hide
// the board, turn-order rail, forecast card, campaign map, boon draft,
// shop & forge, and the 3-phase boss arena. All canvas, no assets.

import { GRID_W, GRID_H, TERRAIN, CLASSES, ABILITIES, MISSIONS, MODES, BOONS, SHOP_ITEMS, BOSS, COUNTS } from './data.js';
import { tileAt, heightAt, isFlooded, weather, moveRange, attackRangeTiles, forecastDamage, turnOrder, unitAt } from './engine.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const BOARD = { x: 24, y: 112, tile: 62 };

const INK = '#17324f';
const PAPER = '#fdf6e3';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = 'bold') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px Verdana, Geneva, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color = INK, lh = null) {
  ctx.font = `${size}px Verdana, Geneva, sans-serif`; ctx.fillStyle = color;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh || size + 5; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// Distinct silhouette per class/enemy kind, drawn as bold white glyphs.
export function drawSilhouette(ctx, shape, cx, cy, s, color) {
  ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = s * 0.14;
  const p = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)); ctx.closePath(); ctx.fill(); };
  switch (shape) {
    case 'flag': ctx.fillRect(-0.08 * s, -0.9 * s, 0.16 * s, 1.8 * s); p([[0, -0.9], [0.95, -0.55], [0, -0.2]]); break;
    case 'spear': ctx.beginPath(); ctx.moveTo(-0.7 * s, 0.8 * s); ctx.lineTo(0.55 * s, -0.45 * s); ctx.stroke(); p([[0.35, -0.95], [0.95, -0.95], [0.55, -0.35]]); break;
    case 'wave': ctx.beginPath(); ctx.arc(0, 0.25 * s, 0.75 * s, Math.PI, 0); ctx.lineTo(0.75 * s, 0.6 * s); ctx.lineTo(-0.75 * s, 0.6 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0.45 * s, -0.45 * s, 0.32 * s, 0, 7); ctx.fill(); break;
    case 'shield': p([[0, -0.95], [0.8, -0.6], [0.8, 0.25], [0, 0.95], [-0.8, 0.25], [-0.8, -0.6]]); break;
    case 'bow': ctx.beginPath(); ctx.arc(-0.25 * s, 0, 0.85 * s, -1.25, 1.25); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.28 * s, -0.8 * s); ctx.lineTo(0.28 * s, 0.8 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.3 * s, 0); ctx.lineTo(0.95 * s, 0); ctx.stroke(); p([[0.65, -0.22], [1.0, 0], [0.65, 0.22]]); break;
    case 'bolt': p([[0.25, -1], [-0.55, 0.15], [-0.05, 0.15], [-0.3, 1], [0.6, -0.2], [0.05, -0.2]]); break;
    case 'hook': ctx.beginPath(); ctx.arc(0, -0.15 * s, 0.62 * s, -0.4, Math.PI * 1.35); ctx.stroke();
      ctx.fillRect(-0.08 * s, -1 * s, 0.16 * s, 0.5 * s); break;
    case 'cloak': p([[0, -1], [0.7, 0.85], [0.25, 0.55], [0, 0.9], [-0.25, 0.55], [-0.7, 0.85]]); break;
    case 'flame': p([[0, -1], [0.55, -0.15], [0.75, 0.45], [0.35, 0.95], [-0.35, 0.95], [-0.75, 0.45], [-0.4, -0.2], [-0.15, -0.55]]); break;
    case 'snow': for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(i * Math.PI / 3);
      ctx.beginPath(); ctx.moveTo(0, -0.95 * s); ctx.lineTo(0, 0.95 * s); ctx.stroke(); ctx.restore(); } break;
    case 'hat': p([[-0.95, 0.35], [0.95, 0.35], [0.6, -0.1], [-0.6, -0.1]]); p([[-0.5, -0.1], [0.5, -0.1], [0.35, -0.85], [-0.35, -0.85]]); break;
    case 'flask': p([[-0.2, -0.95], [0.2, -0.95], [0.2, -0.35], [0.7, 0.55], [0.45, 0.95], [-0.45, 0.95], [-0.7, 0.55], [-0.2, -0.35]]); break;
    case 'rat': ctx.beginPath(); ctx.ellipse(0, 0.25 * s, 0.85 * s, 0.5 * s, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-0.45 * s, -0.35 * s, 0.3 * s, 0, 7); ctx.fill(); break;
    case 'hound': p([[-0.9, 0.7], [-0.6, -0.2], [0.2, -0.35], [0.75, -0.85], [0.95, -0.3], [0.55, 0.1], [0.7, 0.7], [0.3, 0.7], [0.1, 0.25], [-0.4, 0.25], [-0.5, 0.7]]); break;
    case 'brute': p([[-0.85, 0.95], [-0.95, -0.3], [-0.4, -0.95], [0.4, -0.95], [0.95, -0.3], [0.85, 0.95], [0.3, 0.95], [0.3, 0.2], [-0.3, 0.2], [-0.3, 0.95]]); break;
    case 'eel': ctx.beginPath(); ctx.moveTo(-0.9 * s, 0.6 * s); ctx.quadraticCurveTo(-0.2 * s, -0.9 * s, 0.5 * s, -0.2 * s);
      ctx.quadraticCurveTo(0.9 * s, 0.3 * s, 0.75 * s, 0.75 * s); ctx.lineWidth = s * 0.34; ctx.stroke(); break;
    case 'gull': p([[0, -0.2], [-1, -0.85], [-0.55, 0.15], [-0.15, 0.1], [-0.2, 0.85], [0.2, 0.85], [0.15, 0.1], [0.55, 0.15], [1, -0.85]]); break;
    case 'knight': p([[0, -0.95], [0.65, -0.6], [0.65, 0.4], [0, 0.95], [-0.65, 0.4], [-0.65, -0.6]]);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-0.45 * s, -0.35 * s, 0.9 * s, 0.18 * s); break;
    case 'witch': p([[-0.9, 0.1], [0.9, 0.1], [0.15, -0.15], [0.45, -1], [-0.05, -0.35], [-0.35, -0.15]]);
      p([[-0.45, 0.95], [-0.25, 0.15], [0.25, 0.15], [0.45, 0.95]]); break;
    case 'tank': rr(ctx, -0.9 * s, -0.55 * s, 1.8 * s, 1.1 * s, 0.3 * s); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -0.55 * s, 0.45 * s, Math.PI, 0); ctx.fill(); break;
    case 'crab': ctx.beginPath(); ctx.ellipse(0, 0.2 * s, 0.7 * s, 0.5 * s, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-0.85 * s, -0.45 * s, 0.34 * s, 0, 7); ctx.arc(0.85 * s, -0.45 * s, 0.34 * s, 0, 7); ctx.fill(); break;
    case 'ghost': ctx.beginPath(); ctx.arc(0, -0.15 * s, 0.68 * s, Math.PI, 0);
      ctx.lineTo(0.68 * s, 0.9 * s); ctx.lineTo(0.34 * s, 0.55 * s); ctx.lineTo(0, 0.9 * s);
      ctx.lineTo(-0.34 * s, 0.55 * s); ctx.lineTo(-0.68 * s, 0.9 * s); ctx.closePath(); ctx.fill(); break;
    case 'raider': case 'cultist': case 'thief':
      p([[0, -0.95], [0.55, -0.3], [0.75, 0.95], [0.2, 0.95], [0, 0.3], [-0.2, 0.95], [-0.75, 0.95], [-0.55, -0.3]]); break;
    case 'whale': ctx.beginPath(); ctx.ellipse(-0.1 * s, 0.1 * s, 0.95 * s, 0.55 * s, -0.15, 0, 7); ctx.fill();
      p([[0.75, -0.15], [1.05, -0.8], [0.95, 0.35]]); break;
    case 'admiral': p([[-0.95, -0.45], [0.95, -0.45], [0.7, -0.05], [-0.7, -0.05]]);
      p([[-0.55, -0.45], [0.55, -0.45], [0.4, -1.05], [-0.4, -1.05]]);
      p([[-0.7, 1], [-0.55, 0.05], [0.55, 0.05], [0.7, 1], [0.15, 1], [0, 0.35], [-0.15, 1]]); break;
    default: ctx.beginPath(); ctx.arc(0, 0, 0.7 * s, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(ctx, u, cx, cy, tile, selected) {
  const r = tile * (u.boss ? 0.52 : 0.40);
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.82, r * 0.85, r * 0.26, 0, 0, 7);
  ctx.fillStyle = 'rgba(23,50,79,0.28)'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
  ctx.fillStyle = u.color; ctx.fill();
  ctx.lineWidth = selected ? 5 : 3.5;
  ctx.strokeStyle = selected ? '#ffd94d' : (u.side === 'hero' ? '#ffffff' : '#7b1e1e');
  ctx.stroke();
  if (u.acted && u.side === 'hero') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = 'rgba(40,50,70,0.45)'; ctx.fill(); }
  drawSilhouette(ctx, u.shape, cx, cy - 1, r * 0.62, '#ffffff');
  // HP bar
  const bw = tile * 0.86, bx = cx - bw / 2, by = cy + r + 3;
  ctx.fillStyle = 'rgba(23,50,79,0.75)'; rr(ctx, bx - 1, by - 1, bw + 2, 9, 3); ctx.fill();
  ctx.fillStyle = u.hp / u.maxHp > 0.45 ? '#37d67a' : u.hp / u.maxHp > 0.22 ? '#ffb020' : '#ff4d4d';
  rr(ctx, bx, by, bw * Math.max(0, u.hp / u.maxHp), 7, 3); ctx.fill();
  text(ctx, `${u.hp}`, cx, by + 3.5, 9, '#ffffff', 'center');
  // status dots
  const dots = { wet: '#2e9bff', burning: '#ff6b35', frozen: '#aee9ff', shocked: '#ffe600', marked: '#ff2e88', rooted: '#7a4a21', shielded: '#c0c8d0', hasted: '#37d67a' };
  Object.keys(u.statuses || {}).forEach((s, i) => {
    ctx.beginPath(); ctx.arc(cx - r + 4 + i * 11, cy - r - 2, 5, 0, 7);
    ctx.fillStyle = dots[s] || '#fff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#17324f'; ctx.stroke();
  });
  ctx.restore();
}

export function drawTopBanner(ctx, state, subtitle) {
  const grad = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  grad.addColorStop(0, '#0e5fa8'); grad.addColorStop(0.55, '#1293d6'); grad.addColorStop(1, '#0e5fa8');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, 98);
  // wave scallops along the banner bottom
  ctx.fillStyle = '#fdf6e3';
  for (let x = 0; x < VIEW_W; x += 44) { ctx.beginPath(); ctx.arc(x + 22, 98, 22, 0, Math.PI); ctx.fill(); }
  text(ctx, 'TIDEGLASS BANNER', 28, 34, 44, '#ffffff');
  text(ctx, 'KILLS RAISE THE FLOOD — LOW GROUND DROWNS', 30, 72, 24, '#ffe98a');
  if (state) {
    const fx = 712;
    text(ctx, `FLOOD ${state.flood}/4`, fx, 28, 25, '#ffffff');
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < state.flood ? '#54d1ff' : 'rgba(255,255,255,0.25)';
      rr(ctx, fx + i * 56, 46, 48, 20, 6); ctx.fill();
      text(ctx, `H${i}`, fx + i * 56 + 24, 56, 14, i < state.flood ? '#083a5e' : '#cfeaff', 'center');
    }
    text(ctx, `Round ${state.round} · ${weather(state).name}`, 952, 28, 19, '#eaf7ff');
    text(ctx, `${state.gold} gold · ${state.mission.objective}`, 952, 56, 16, '#ffe98a');
    if (subtitle) text(ctx, subtitle, 712, 84, 15, '#cfeaff');
  } else if (subtitle) text(ctx, subtitle, 1252, 48, 22, '#ffffff', 'right');
}

function drawBoard(ctx, state, ui) {
  const { x: ox, y: oy, tile } = BOARD;
  ctx.fillStyle = '#8a6b42'; rr(ctx, ox - 8, oy - 8, GRID_W * tile + 16, GRID_H * tile + 16, 14); ctx.fill();
  const selected = state.units.find((u) => u.id === ui.selectedId && u.alive);
  const moves = selected && selected.side === 'hero' && !selected.moved ? moveRange(state, selected) : [];
  const rangeTiles = selected && selected.side === 'hero' ? attackRangeTiles(state, selected) : [];
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    const t = tileAt(state, x, y), terr = TERRAIN[t.terrain];
    const px = ox + x * tile, py = oy + y * tile;
    ctx.fillStyle = t.ice ? '#dff4ff' : terr.color;
    ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
    // height shading: higher ground gets a bright rim
    if (terr.height >= 2) { ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6); }
    if (terr.height === 3) { ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.strokeRect(px + 7, py + 7, tile - 14, tile - 14); }
    // terrain glyphs
    ctx.fillStyle = 'rgba(23,50,79,0.35)';
    if (t.terrain === 'reed') for (let i = 0; i < 4; i++) ctx.fillRect(px + 10 + i * 12, py + 18 + (i % 2) * 8, 4, 30);
    if (t.terrain === 'grass') for (let i = 0; i < 5; i++) ctx.fillRect(px + 8 + i * 11, py + 34 + (i % 2) * 6, 3, 14);
    if (t.terrain === 'coral') { ctx.beginPath(); ctx.arc(px + 20, py + 38, 9, 0, 7); ctx.arc(px + 40, py + 28, 7, 0, 7); ctx.fill(); }
    if (t.terrain === 'spire') { ctx.beginPath(); ctx.moveTo(px + 31, py + 6); ctx.lineTo(px + 48, py + 52); ctx.lineTo(px + 14, py + 52); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill(); }
    if (t.terrain === 'beacon') { ctx.fillStyle = '#e23b3b'; ctx.fillRect(px + 28, py + 8, 5, 40);
      ctx.beginPath(); ctx.moveTo(px + 33, py + 8); ctx.lineTo(px + 56, py + 17); ctx.lineTo(px + 33, py + 26); ctx.closePath(); ctx.fill(); }
    if (t.terrain === 'wreck') { ctx.fillStyle = '#6e4a2f'; ctx.fillRect(px + 8, py + 34, 46, 12); ctx.fillRect(px + 28, py + 10, 5, 26); }
    if (t.fire > 0) { ctx.fillStyle = 'rgba(255,107,53,0.55)'; ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4); }
    // flood overlay: translucent water + wave, board stays readable
    if (isFlooded(state, x, y) && !t.ice) {
      ctx.fillStyle = 'rgba(18,110,220,0.48)'; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i <= 4; i++) { const wx = px + 6 + i * 12, wy = py + 16 + (i % 2) * 7; i ? ctx.lineTo(wx, wy) : ctx.moveTo(wx, wy); }
      ctx.stroke();
    }
    // height number, always legible
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; rr(ctx, px + 3, py + 3, 17, 17, 4); ctx.fill();
    text(ctx, `${terr.height}`, px + 11.5, py + 12, 13, INK, 'center');
    if (terr.cover > 0) text(ctx, `⛨${terr.cover}`, px + tile - 13, py + 12, 11, 'rgba(23,50,79,0.75)', 'center');
  }
  // move overlay: cyan corner brackets + dots (never a solid wash)
  for (const m of moves) {
    const px = ox + m.x * tile, py = oy + m.y * tile;
    ctx.strokeStyle = '#00b8d9'; ctx.lineWidth = 4;
    for (const [cx, cy, dx, dy] of [[px + 4, py + 4, 1, 1], [px + tile - 4, py + 4, -1, 1], [px + 4, py + tile - 4, 1, -1], [px + tile - 4, py + tile - 4, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * 13, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * 13); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, 5, 0, 7); ctx.fillStyle = 'rgba(0,184,217,0.85)'; ctx.fill();
  }
  // attack range: red dashed ring on foes in range only
  for (const rt of rangeTiles) {
    const u = unitAt(state, rt.x, rt.y);
    if (u && u.side === 'foe') {
      ctx.beginPath(); ctx.arc(ox + rt.x * tile + tile / 2, oy + rt.y * tile + tile / 2, tile * 0.47, 0, 7);
      ctx.strokeStyle = '#ff2e4d'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  if (state.banner) {
    const bx = ox + state.banner.x * tile + tile / 2, by = oy + state.banner.y * tile + tile / 2;
    ctx.beginPath(); ctx.arc(bx, by, tile * 2.1, 0, 7); ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd94d'; rr(ctx, bx - 96, by - tile * 2.1 - 24, 192, 24, 8); ctx.fill();
    text(ctx, 'BANNER: NO DROWNING', bx, by - tile * 2.1 - 11, 14, '#5a4300', 'center');
  }
  if (ui.hint) {
    const hx = ox + ui.hint.spot.x * tile + tile / 2, hy = oy + ui.hint.spot.y * tile + tile / 2;
    ctx.beginPath(); ctx.arc(hx, hy, 15, 0, 7); ctx.fillStyle = '#ffd94d'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, '!', hx, hy + 1, 20, INK, 'center');
  }
  for (const u of state.units.filter((u) => u.alive)) {
    drawUnit(ctx, u, ox + u.x * tile + tile / 2, oy + u.y * tile + tile / 2 - 3, tile, u.id === ui.selectedId);
  }
  if (ui.hover) {
    ctx.strokeStyle = '#17324f'; ctx.lineWidth = 3;
    ctx.strokeRect(ox + ui.hover.x * tile + 2, oy + ui.hover.y * tile + 2, tile - 4, tile - 4);
  }
}

function drawSidePanel(ctx, state, ui) {
  const px = 792, pw = 464;
  ctx.fillStyle = PAPER; rr(ctx, px, 112, pw, 558, 14); ctx.fill();
  ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 2; rr(ctx, px, 112, pw, 558, 14); ctx.stroke();
  // turn-order rail
  text(ctx, 'TURN ORDER', px + 18, 134, 17, '#0e5fa8');
  const order = turnOrder(state).slice(0, 12);
  order.forEach((o, i) => {
    const cx = px + 34 + i * 36, cy = 166;
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fillStyle = o.color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = o.side === 'hero' ? '#37d67a' : '#ff4d4d'; ctx.stroke();
    if (o.drowning) text(ctx, '~', cx, cy - 22, 18, '#1293d6', 'center');
    if (o.acted) { ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fillStyle = 'rgba(40,50,70,0.5)'; ctx.fill(); }
  });
  text(ctx, 'green = your squad · red = enemy · ~ = drowning', px + 18, 196, 13, '#5a6b7d', 'left', 'normal');

  const sel = state.units.find((u) => u.id === ui.selectedId && u.alive);
  let y = 224;
  if (sel) {
    ctx.beginPath(); ctx.arc(px + 44, y + 22, 26, 0, 7); ctx.fillStyle = sel.color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    drawSilhouette(ctx, sel.shape, px + 44, y + 21, 16, '#ffffff');
    text(ctx, sel.name.toUpperCase(), px + 84, y + 10, 24);
    const h = heightAt(state, sel.x, sel.y);
    text(ctx, `HP ${sel.hp}/${sel.maxHp} · MV ${sel.move} · RG ${sel.range} · DMG ${sel.dmg}`,
      px + 84, y + 38, 15, '#33506e');
    text(ctx, h < state.flood ? `Height ${h} DROWNING!` : h === state.flood ? `Height ${h}: next kill floods you` : `Height ${h}: safe`,
      px + pw - 18, y + 38, 14.5, h <= state.flood ? '#c0392b' : '#1e7d46', 'right');
    y += 62;
    if (sel.side === 'hero') {
      sel.abilities.forEach((id, i) => {
        const ab = ABILITIES[id], cd = sel.cooldowns[id] || 0;
        const bx = px + 18 + i * 148;
        ctx.fillStyle = cd ? '#e3ddcf' : '#e8f6ff'; rr(ctx, bx, y, 140, 74, 10); ctx.fill();
        ctx.strokeStyle = cd ? '#b8ad92' : '#1293d6'; ctx.lineWidth = 2; rr(ctx, bx, y, 140, 74, 10); ctx.stroke();
        text(ctx, `${i + 1} ${ab.name}`, bx + 8, y + 15, 14, cd ? '#8a7f63' : INK);
        wrap(ctx, cd ? `Cooldown ${cd}` : ab.desc, bx + 8, y + 36, 126, 12, '#33506e', 15);
      });
      y += 86;
    }
  }
  // forecast card
  const foe = ui.forecastTarget && state.units.find((u) => u.id === ui.forecastTarget && u.alive);
  if (sel && foe && sel.side === 'hero') {
    const f = forecastDamage(state, sel, foe);
    ctx.fillStyle = '#fff3d6'; rr(ctx, px + 18, y, pw - 36, 84, 10); ctx.fill();
    ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 2.5; rr(ctx, px + 18, y, pw - 36, 84, 10); ctx.stroke();
    text(ctx, `FORECAST: ${sel.name} → ${foe.name}`, px + 34, y + 18, 17, '#8a5a00');
    text(ctx, `${f.text} · crit ${f.crit}% · HP ${foe.hp}→${Math.max(0, foe.hp - f.dmg)}`, px + 34, y + 44, 15);
    text(ctx, f.lethal ? 'Kill = flood rises. Check who stands low!' : 'Click foe to attack · U undo · H hint', px + 34, y + 68, 14, '#5a6b7d', 'left', 'normal');
    y += 96;
  } else if (ui.hint) {
    ctx.fillStyle = '#fff3d6'; rr(ctx, px + 18, y, pw - 36, 58, 10); ctx.fill();
    ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 2.5; rr(ctx, px + 18, y, pw - 36, 58, 10); ctx.stroke();
    text(ctx, `HINT: ${ui.hint.text}`, px + 34, y + 29, 16, '#8a5a00');
    y += 70;
  }
  // buttons row
  const buttons = [['END TURN ⏎', '#37b24d'], ['HINT (H)', '#ffb020'], ['UNDO (U)', '#5bc0be'], ['MENU', '#95a5a6']];
  buttons.forEach(([label, color], i) => {
    const bx = px + 18 + i * 112;
    ctx.fillStyle = color; rr(ctx, bx, 560, 104, 42, 10); ctx.fill();
    text(ctx, label, bx + 52, 581, 15, '#ffffff', 'center');
  });
  // battle log
  text(ctx, 'BATTLE LOG', px + 18, y + 6, 15, '#0e5fa8');
  let logY = y + 28;
  for (const line of state.log.slice(-3)) { if (logY > 545) break; logY = wrap(ctx, line, px + 18, logY, pw - 36, 13.5, '#33506e', 17) + 21; }
  if (state.over) {
    ctx.fillStyle = state.won ? 'rgba(55,178,77,0.94)' : 'rgba(192,57,43,0.94)';
    rr(ctx, px + 40, 300, pw - 80, 120, 16); ctx.fill();
    text(ctx, state.won ? 'VICTORY!' : 'DEFEAT', px + pw / 2, 340, 42, '#fff', 'center');
    text(ctx, state.won ? `+${state.mission.reward} gold · pick a boon next` : 'The flood takes the banner. Press R to retry.', px + pw / 2, 384, 16, '#fff', 'center');
  }
}

export function drawBattle(ctx, state, ui) {
  ctx.fillStyle = '#cdeffd'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBanner(ctx, state, `Mission ${state.mission.id}: ${state.mission.name} — ${state.mission.objective}`);
  drawBoard(ctx, state, ui);
  drawSidePanel(ctx, state, ui);
  ctx.fillStyle = INK; ctx.fillRect(0, 684, VIEW_W, 116);
  text(ctx, 'Click hero → cyan corners = move · red dashed = foe in range · keys 1-3 abilities · H hint search · U undo · Enter end turn',
    28, 716, 19, '#ffffff');
  text(ctx, `12 classes · 36 abilities · 14 enemy kinds · 12 missions · 6 modes · 24 boons · status combos · recruit foes · shop & forge`,
    28, 750, 17, '#9fd8f5');
  text(ctx, `Height number on every tile. Flood ${state.flood} drowns height < ${state.flood}. ${weather(state).name}: ${weather(state).desc}`,
    28, 780, 16, '#ffe98a');
}

export function drawCampaign(ctx, ui) {
  ctx.fillStyle = '#cdeffd'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBanner(ctx, null, 'CAMPAIGN MAP — 12 missions');
  text(ctx, 'THE DROWNING ARCHIPELAGO', 640, 132, 30, INK, 'center');
  // sea + island chain
  ctx.fillStyle = '#7fd0f2'; rr(ctx, 30, 156, 1220, 330, 18); ctx.fill();
  const pts = MISSIONS.map((m, i) => ({ x: 110 + i * 96, y: 320 + Math.sin(i * 1.15) * 105, m }));
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); ctx.setLineDash([]);
  for (const p of pts) {
    const done = p.m.id < (ui.campaignAt || 4), current = p.m.id === (ui.campaignAt || 4);
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 46, 18, 0, 0, 7); ctx.fillStyle = '#f2d492'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, current ? 34 : 27, 0, 7);
    ctx.fillStyle = done ? '#37b24d' : current ? '#e23b3b' : '#ffffff'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, done ? '✓' : `${p.m.id}`, p.x, p.y + 1, 24, done || current ? '#fff' : INK, 'center');
    const above = p.y > 370;
    text(ctx, p.m.name, p.x, p.y + (above ? -52 : 52), 12.5, INK, 'center');
    text(ctx, p.m.objective, p.x, p.y + (above ? -36 : 69), 10.5, '#33506e', 'center', 'normal');
  }
  const cur = MISSIONS[(ui.campaignAt || 4) - 1];
  text(ctx, `Next: ${cur.name} — ${cur.desc} Reward ${cur.reward} gold · starting flood ${cur.floodStart}`, 640, 512, 19, '#0e5fa8', 'center');
  // squad roster: all 12 classes
  text(ctx, 'YOUR BANNER SQUAD — 12 CLASSES (click to swap in)', 30, 546, 18, INK);
  CLASSES.forEach((c, i) => {
    const x = 30 + (i % 6) * 206, y = 566 + Math.floor(i / 6) * 86;
    ctx.fillStyle = '#ffffff'; rr(ctx, x, y, 196, 76, 10); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 3; rr(ctx, x, y, 196, 76, 10); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 30, y + 34, 22, 0, 7); ctx.fillStyle = c.color; ctx.fill();
    drawSilhouette(ctx, c.shape, x + 30, y + 33, 14, '#ffffff');
    text(ctx, c.name, x + 60, y + 20, 15);
    text(ctx, `HP${c.hp} MV${c.move} RG${c.range}`, x + 60, y + 40, 12.5, '#33506e');
    wrap(ctx, c.blurb, x + 60, y + 58, 130, 10.5, '#5a6b7d', 13);
  });
  ctx.fillStyle = INK; ctx.fillRect(0, 744, VIEW_W, 56);
  text(ctx, MODES.map((m) => m.name).join('  ·  ') + '   —   6 modes, press M to cycle, Enter to sail', 640, 772, 18, '#ffffff', 'center');
}

export function drawDraft(ctx, ui) {
  ctx.fillStyle = '#fdf6e3'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBanner(ctx, null, `BOON DRAFT + SHOP & FORGE · ${ui.gold ?? 240} gold`);
  text(ctx, 'CHOOSE 1 OF 3 BOONS (24 in the pool)', 40, 136, 26, INK);
  const picks = ui.boonPicks || [BOONS[0], BOONS[7], BOONS[17]];
  picks.forEach((b, i) => {
    const x = 40 + i * 410;
    const grad = ctx.createLinearGradient(x, 160, x, 400);
    grad.addColorStop(0, ['#ffe3e3', '#e3f2ff', '#e6ffe9'][i]); grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad; rr(ctx, x, 160, 390, 240, 16); ctx.fill();
    ctx.strokeStyle = ['#e23b3b', '#1293d6', '#37b24d'][i]; ctx.lineWidth = 4; rr(ctx, x, 160, 390, 240, 16); ctx.stroke();
    text(ctx, `${i + 1}`, x + 195, 205, 44, ['#e23b3b', '#1293d6', '#37b24d'][i], 'center');
    wrap(ctx, b.name, x + 28, 252, 334, 26, INK, 32);
    wrap(ctx, b.desc, x + 28, 318, 334, 19, '#33506e', 25);
  });
  text(ctx, 'SHOP & FORGE — spend gold between missions', 40, 446, 24, INK);
  SHOP_ITEMS.forEach((item, i) => {
    const x = 40 + (i % 4) * 305, y = 472 + Math.floor(i / 4) * 118;
    ctx.fillStyle = '#ffffff'; rr(ctx, x, y, 290, 104, 12); ctx.fill();
    ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 2.5; rr(ctx, x, y, 290, 104, 12); ctx.stroke();
    text(ctx, item.name, x + 16, y + 24, 17);
    wrap(ctx, item.desc, x + 16, y + 52, 258, 14, '#33506e', 18);
    ctx.fillStyle = '#ffb020'; rr(ctx, x + 16, y + 72, 92, 24, 8); ctx.fill();
    text(ctx, `${item.cost} gold`, x + 62, y + 84, 14, '#5a3d00', 'center');
  });
  ctx.fillStyle = INK; ctx.fillRect(0, 724, VIEW_W, 76);
  text(ctx, 'Recruit surrendered foes with Parley · salvage wrecks for gold · forge crit & cover · then sail to the next mission (Enter)',
    640, 762, 18, '#ffffff', 'center');
}

export function drawBoss(ctx, state, ui) {
  drawBattle(ctx, state, ui);
  const boss = state.units.find((u) => u.boss && u.alive);
  if (!boss) return;
  const phase = BOSS.phases[boss.phase - 1];
  ctx.fillStyle = 'rgba(27,42,74,0.96)'; rr(ctx, 24, 620, 744, 58, 12); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; rr(ctx, 24, 620, 744, 58, 12); ctx.stroke();
  text(ctx, `☠ ${BOSS.name} — Phase ${boss.phase}/3`, 44, 638, 20, '#ffd94d');
  text(ctx, `${phase.name.split('— ')[1] || ''}: ${phase.desc}  HP ${boss.hp}/${boss.maxHp}`, 44, 662, 14.5, '#ffffff');
  // boss HP bar with phase notches, clear of the title
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, 586, 626, 164, 15, 6); ctx.fill();
  ctx.fillStyle = '#ff4d4d'; rr(ctx, 586, 626, 164 * boss.hp / boss.maxHp, 15, 6); ctx.fill();
  for (let i = 1; i < 3; i++) { ctx.fillStyle = '#ffd94d'; ctx.fillRect(586 + 164 * (1 - BOSS.phases[i].at), 624, 3, 19); }
}

export function drawMenu(ctx, ui) {
  ctx.fillStyle = '#cdeffd'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBanner(ctx, null, 'turn-based tactics');
  text(ctx, 'Every kill raises the flood. Hold the high ground,', 640, 170, 30, INK, 'center');
  text(ctx, 'shove foes into deep water, and plant your banner.', 640, 212, 30, INK, 'center');
  const lines = [
    `${COUNTS.classes} classes · ${COUNTS.abilities} abilities · ${COUNTS.enemies} enemy kinds`,
    `${COUNTS.missions} missions · ${COUNTS.modes} modes · ${COUNTS.boons} draft boons · 3-phase boss`,
    'Weather/tide phases · height + cover · status combos · recruit/capture',
    'Shop & forge · hint search · damage forecast · undo · replay log',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 280 + i * 44, 24, '#0e5fa8', 'center'));
  CLASSES.forEach((c, i) => {
    const cx = 140 + i * 92, cy = 520;
    ctx.beginPath(); ctx.arc(cx, cy, 38, 0, 7); ctx.fillStyle = c.color; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
    drawSilhouette(ctx, c.shape, cx, cy - 2, 24, '#ffffff');
    text(ctx, c.name.split(' ').pop(), cx, cy + 58, 13, INK, 'center');
  });
  ctx.fillStyle = '#37b24d'; rr(ctx, 440, 640, 400, 64, 14); ctx.fill();
  text(ctx, '▶  SET SAIL (Enter)', 640, 672, 28, '#ffffff', 'center');
  text(ctx, 'Mouse + keyboard · C campaign · D draft/shop · B boss', 640, 748, 17, '#33506e', 'center', 'normal');
  void ui;
}
