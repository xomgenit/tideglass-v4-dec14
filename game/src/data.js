// TIDEGLASS BANNER data tables: every class, ability, enemy kind, mission,
// mode, draft boon, terrain type, weather phase and status combo in one place.
// The flood is the clock: every kill raises the water one step, and any unit
// standing on ground below the flood line at round end drowns. Height is life.

export const GRID_W = 12;
export const GRID_H = 9;

// Terrain: height 0..3 decides who drowns first; cover cuts incoming damage.
export const TERRAIN = {
  deep:   { name: 'Deep Channel', height: 0, cover: 0, move: 2, color: '#2e7fd9', glyph: '~' },
  sand:   { name: 'Wet Sand',     height: 1, cover: 0, move: 1, color: '#f2d492', glyph: '.' },
  grass:  { name: 'Salt Grass',   height: 1, cover: 1, move: 1, color: '#7ec850', glyph: '"' },
  reed:   { name: 'Reed Bed',     height: 1, cover: 2, move: 2, color: '#4fae62', glyph: '|' },
  stone:  { name: 'Stone Shelf',  height: 2, cover: 1, move: 1, color: '#c9c2b4', glyph: '=' },
  coral:  { name: 'Coral Wall',   height: 2, cover: 3, move: 2, color: '#ff9d8a', glyph: '#' },
  spire:  { name: 'Glass Spire',  height: 3, cover: 1, move: 2, color: '#bfe9ff', glyph: '^' },
  beacon: { name: 'Banner Beacon',height: 2, cover: 0, move: 1, color: '#ffd94d', glyph: 'B' },
  wreck:  { name: 'Ship Wreck',   height: 2, cover: 2, move: 2, color: '#a9744f', glyph: 'W' },
  pool:   { name: 'Tide Pool',    height: 0, cover: 0, move: 1, color: '#57c4e5', glyph: 'o' },
};

// Weather / tide phases rotate every two rounds and bend the flood rules.
export const WEATHER_PHASES = [
  { id: 'calm',   name: 'Calm Tide',    desc: 'Flood rises only on kills.' },
  { id: 'surge',  name: 'Storm Surge',  desc: 'Flood +1 extra at round end. Ranged -1 range.' },
  { id: 'ebb',    name: 'Ebb',          desc: 'Flood falls 1 at round end. Waders move +1.' },
  { id: 'gale',   name: 'Gale',         desc: 'Pushes shove +1 tile. Flying units take 2.' },
  { id: 'mist',   name: 'Sea Mist',     desc: 'Cover counts double. Hint search shines.' },
  { id: 'glass',  name: 'Glass Calm',   desc: 'Crits +20%. The water mirrors every banner.' },
];

// Status effects; pairs listed in STATUS_COMBOS detonate for bonus effects.
export const STATUSES = ['wet', 'burning', 'frozen', 'shocked', 'marked', 'rooted', 'shielded', 'hasted'];
export const STATUS_COMBOS = [
  { a: 'wet', b: 'shocked', name: 'Conduct!', desc: 'Chain lightning to neighbours, +4 dmg.' },
  { a: 'wet', b: 'frozen', name: 'Flash Freeze', desc: 'Target rooted and takes +3.' },
  { a: 'burning', b: 'wet', name: 'Steam Burst', desc: 'Blinds in a cross, clears both.' },
  { a: 'marked', b: 'burning', name: 'Signal Fire', desc: 'All allies +2 dmg vs target.' },
  { a: 'rooted', b: 'shocked', name: 'Grounding Rod', desc: 'Shock spreads to adjacent foes.' },
  { a: 'shielded', b: 'hasted', name: 'Tide Runner', desc: 'Next move is free and cannot drown.' },
];

// 12 hero classes. Each has a distinct silhouette (shape), colour and kit.
export const CLASSES = [
  { id: 'banneret', name: 'Banneret', shape: 'flag', color: '#e23b3b', hp: 22, move: 4, range: 1, dmg: 6,
    blurb: 'Plants the banner: allies near it cannot drown.',
    abilities: ['plant-banner', 'rally-cry', 'spear-thrust'] },
  { id: 'harpooner', name: 'Harpooner', shape: 'spear', color: '#f28c28', hp: 16, move: 4, range: 4, dmg: 5,
    blurb: 'Drags foes off high ground into the flood.',
    abilities: ['harpoon-drag', 'barbed-shot', 'line-anchor'] },
  { id: 'tidecaller', name: 'Tidecaller', shape: 'wave', color: '#2470c9', hp: 14, move: 3, range: 3, dmg: 4,
    blurb: 'Raises or lowers the flood around a tile.',
    abilities: ['raise-tide', 'ebb-pulse', 'drown-song'] },
  { id: 'reefwarden', name: 'Reefwarden', shape: 'shield', color: '#2fa36b', hp: 26, move: 3, range: 1, dmg: 5,
    blurb: 'Living seawall. Cover for everyone behind.',
    abilities: ['seawall', 'coral-slam', 'guard-stance'] },
  { id: 'glassbow', name: 'Glassbow', shape: 'bow', color: '#9b5de5', hp: 13, move: 4, range: 5, dmg: 6,
    blurb: 'Snipes from spires; height adds damage.',
    abilities: ['spire-shot', 'glass-arrow', 'ricochet'] },
  { id: 'stormsinger', name: 'Stormsinger', shape: 'bolt', color: '#f1c40f', hp: 14, move: 4, range: 3, dmg: 4,
    blurb: 'Wet foes conduct her lightning.',
    abilities: ['chain-lightning', 'soak', 'tempest'] },
  { id: 'dredger', name: 'Dredger', shape: 'hook', color: '#8a5a2b', hp: 20, move: 3, range: 2, dmg: 6,
    blurb: 'Pulls treasure and enemies out of deep water.',
    abilities: ['dredge-hook', 'salvage', 'mud-bomb'] },
  { id: 'mistwalker', name: 'Mistwalker', shape: 'cloak', color: '#5bc0be', hp: 15, move: 6, range: 1, dmg: 5,
    blurb: 'Teleports between tide pools, strikes unseen.',
    abilities: ['pool-step', 'mist-strike', 'vanish'] },
  { id: 'pyrekeeper', name: 'Pyrekeeper', shape: 'flame', color: '#d64550', hp: 15, move: 4, range: 3, dmg: 5,
    blurb: 'Burns wet foes into steam bursts.',
    abilities: ['ignite', 'steam-burst', 'pyre-wall'] },
  { id: 'frostbinder', name: 'Frostbinder', shape: 'snow', color: '#7fd4f7', hp: 14, move: 3, range: 3, dmg: 4,
    blurb: 'Freezes floodwater into walkable ice.',
    abilities: ['freeze-flood', 'ice-lance', 'glacier-ward'] },
  { id: 'captain', name: 'Salt Captain', shape: 'hat', color: '#34495e', hp: 19, move: 4, range: 2, dmg: 6,
    blurb: 'Orders extra moves; recruits surrendered foes.',
    abilities: ['full-sail', 'broadside', 'parley'] },
  { id: 'alchemist', name: 'Brine Alchemist', shape: 'flask', color: '#00a896', hp: 14, move: 4, range: 3, dmg: 3,
    blurb: 'Throws status flasks that set up combos.',
    abilities: ['brine-flask', 'transmute', 'healing-draught'] },
];

// 34 abilities: kind drives engine resolution (damage/heal/push/pull/flood/etc).
export const ABILITIES = {
  'plant-banner':    { name: 'Plant Banner', kind: 'banner', range: 0, power: 2, cd: 3, desc: 'Allies within 2 cannot drown this round.' },
  'rally-cry':       { name: 'Rally Cry', kind: 'buff', range: 0, power: 2, cd: 3, desc: 'Allies +2 move, hasted.' },
  'spear-thrust':    { name: 'Spear Thrust', kind: 'damage', range: 1, power: 7, cd: 0, desc: 'Heavy melee strike.' },
  'harpoon-drag':    { name: 'Harpoon Drag', kind: 'pull', range: 4, power: 4, cd: 2, desc: 'Pull target 2 tiles toward you.' },
  'barbed-shot':     { name: 'Barbed Shot', kind: 'damage', range: 4, power: 5, cd: 1, desc: 'Roots the target.' , status: 'rooted' },
  'line-anchor':     { name: 'Line Anchor', kind: 'root', range: 3, power: 0, cd: 2, desc: 'Anchor foe: cannot move or be pushed.', status: 'rooted' },
  'raise-tide':      { name: 'Raise Tide', kind: 'flood', range: 3, power: 1, cd: 3, desc: 'Local flood +1 in a cross.' },
  'ebb-pulse':       { name: 'Ebb Pulse', kind: 'ebb', range: 0, power: 1, cd: 3, desc: 'Global flood -1. Save the low ground.' },
  'drown-song':      { name: 'Drown Song', kind: 'damage', range: 3, power: 8, cd: 3, desc: 'Double damage to wet targets.', status: 'wet' },
  'seawall':         { name: 'Seawall', kind: 'shield', range: 0, power: 6, cd: 3, desc: 'Shield self and adjacent allies.', status: 'shielded' },
  'coral-slam':      { name: 'Coral Slam', kind: 'push', range: 1, power: 6, cd: 2, desc: 'Slam and push 2 tiles.' },
  'guard-stance':    { name: 'Guard Stance', kind: 'buff', range: 0, power: 3, cd: 2, desc: 'Cover +3 until next round.', status: 'shielded' },
  'spire-shot':      { name: 'Spire Shot', kind: 'damage', range: 5, power: 6, cd: 1, desc: '+2 dmg per height above target.' },
  'glass-arrow':     { name: 'Glass Arrow', kind: 'damage', range: 5, power: 5, cd: 2, desc: 'Ignores cover, marks target.', status: 'marked' },
  'ricochet':        { name: 'Ricochet', kind: 'damage', range: 4, power: 4, cd: 2, desc: 'Bounces to a second foe.' },
  'chain-lightning': { name: 'Chain Lightning', kind: 'damage', range: 3, power: 5, cd: 2, desc: 'Shocks; wet foes conduct.', status: 'shocked' },
  'soak':            { name: 'Soak', kind: 'status', range: 3, power: 0, cd: 1, desc: 'Drench a 2x2 area: wet.', status: 'wet' },
  'tempest':         { name: 'Tempest', kind: 'push', range: 3, power: 3, cd: 3, desc: 'Push all foes in area outward.' },
  'dredge-hook':     { name: 'Dredge Hook', kind: 'pull', range: 3, power: 5, cd: 2, desc: 'Hook a foe or treasure from deep.' },
  'salvage':         { name: 'Salvage', kind: 'gold', range: 1, power: 30, cd: 2, desc: 'Dredge 30 gold from a wreck or pool.' },
  'mud-bomb':        { name: 'Mud Bomb', kind: 'damage', range: 3, power: 3, cd: 2, desc: 'Blinds and slows in a cross.', status: 'rooted' },
  'pool-step':       { name: 'Pool Step', kind: 'teleport', range: 6, power: 0, cd: 2, desc: 'Teleport to any tide pool or deep tile.' },
  'mist-strike':     { name: 'Mist Strike', kind: 'damage', range: 1, power: 8, cd: 2, desc: 'Strike from mist: crits if unseen.' },
  'vanish':          { name: 'Vanish', kind: 'buff', range: 0, power: 0, cd: 3, desc: 'Untargetable until you attack.', status: 'hasted' },
  'ignite':          { name: 'Ignite', kind: 'damage', range: 3, power: 4, cd: 1, desc: 'Set foe burning.', status: 'burning' },
  'steam-burst':     { name: 'Steam Burst', kind: 'damage', range: 3, power: 6, cd: 2, desc: 'Detonate wet+burning in a cross.' },
  'pyre-wall':       { name: 'Pyre Wall', kind: 'wall', range: 3, power: 4, cd: 3, desc: 'Fire wall: foes crossing burn.', status: 'burning' },
  'freeze-flood':    { name: 'Freeze Flood', kind: 'freeze', range: 3, power: 0, cd: 2, desc: 'Flooded tiles become ice bridges.' },
  'ice-lance':       { name: 'Ice Lance', kind: 'damage', range: 4, power: 5, cd: 1, desc: 'Freezes wet targets solid.', status: 'frozen' },
  'glacier-ward':    { name: 'Glacier Ward', kind: 'shield', range: 2, power: 5, cd: 3, desc: 'Ice shield on an ally.', status: 'shielded' },
  'full-sail':       { name: 'Full Sail', kind: 'buff', range: 2, power: 3, cd: 3, desc: 'Ally moves again.', status: 'hasted' },
  'broadside':       { name: 'Broadside', kind: 'damage', range: 4, power: 6, cd: 3, desc: 'Cannon line through cover.' },
  'parley':          { name: 'Parley', kind: 'recruit', range: 2, power: 0, cd: 4, desc: 'Recruit a foe below 30% HP.' },
  'brine-flask':     { name: 'Brine Flask', kind: 'status', range: 3, power: 2, cd: 1, desc: 'Random status splash.', status: 'wet' },
  'transmute':       { name: 'Transmute', kind: 'gold', range: 2, power: 45, cd: 3, desc: 'Turn coral or wreck into 45 gold.' },
  'healing-draught': { name: 'Healing Draught', kind: 'heal', range: 2, power: 8, cd: 2, desc: 'Heal an ally 8.' },
};

// 14 enemy kinds, each with a behaviour tag the AI follows.
export const ENEMIES = [
  { id: 'brine-rat', name: 'Brine Rat', shape: 'rat', color: '#95a5a6', hp: 8, move: 5, range: 1, dmg: 3, ai: 'swarm', desc: 'Fast, fragile, comes in packs.' },
  { id: 'silt-hound', name: 'Silt Hound', shape: 'hound', color: '#b9770e', hp: 12, move: 5, range: 1, dmg: 4, ai: 'flank', desc: 'Circles to strike your back rank.' },
  { id: 'coral-brute', name: 'Coral Brute', shape: 'brute', color: '#e67e22', hp: 30, move: 2, range: 1, dmg: 8, ai: 'push', desc: 'Shoves heroes toward deep water.' },
  { id: 'eel-lancer', name: 'Eel Lancer', shape: 'eel', color: '#16a085', hp: 14, move: 4, range: 2, dmg: 5, ai: 'shock', desc: 'Shocks wet heroes; conducts.' },
  { id: 'gull-sniper', name: 'Gull Sniper', shape: 'gull', color: '#ecf0f1', hp: 10, move: 4, range: 5, dmg: 5, ai: 'snipe', desc: 'Perches on spires, shoots down.' },
  { id: 'drowned-knight', name: 'Drowned Knight', shape: 'knight', color: '#2c3e70', hp: 24, move: 3, range: 1, dmg: 7, ai: 'guard', desc: 'Guards beacons; immune to drowning.' },
  { id: 'tide-witch', name: 'Tide Witch', shape: 'witch', color: '#6c3483', hp: 13, move: 3, range: 3, dmg: 4, ai: 'flood', desc: 'Raises the flood on her turn.' },
  { id: 'barnacle-tank', name: 'Barnacle Tank', shape: 'tank', color: '#707b7c', hp: 36, move: 2, range: 2, dmg: 6, ai: 'advance', desc: 'Armour halves damage from the front.' },
  { id: 'mirror-crab', name: 'Mirror Crab', shape: 'crab', color: '#f39c12', hp: 16, move: 3, range: 1, dmg: 5, ai: 'reflect', desc: 'Reflects ranged damage.' },
  { id: 'fog-phantom', name: 'Fog Phantom', shape: 'ghost', color: '#aeb6bf', hp: 11, move: 6, range: 1, dmg: 6, ai: 'teleport', desc: 'Appears from mist beside your healer.' },
  { id: 'harpoon-raider', name: 'Harpoon Raider', shape: 'raider', color: '#c0392b', hp: 15, move: 4, range: 4, dmg: 4, ai: 'pull', desc: 'Drags heroes off the high ground.' },
  { id: 'pyre-cultist', name: 'Pyre Cultist', shape: 'cultist', color: '#922b21', hp: 12, move: 3, range: 3, dmg: 4, ai: 'burn', desc: 'Ignites; steam bursts hurt everyone.' },
  { id: 'frost-leviathan', name: 'Frost Leviathan', shape: 'whale', color: '#5dade2', hp: 40, move: 2, range: 3, dmg: 7, ai: 'freeze', desc: 'Freezes heroes into the flood.' },
  { id: 'banner-thief', name: 'Banner Thief', shape: 'thief', color: '#1abc9c', hp: 13, move: 6, range: 1, dmg: 4, ai: 'steal', desc: 'Steals your banner, then runs for deep water.' },
];

// The 3-phase final boss.
export const BOSS = {
  name: 'THE DROWNED ADMIRAL', hp: 90, move: 3, range: 3, dmg: 9,
  phases: [
    { name: 'Phase 1 — The Rising', desc: 'Summons brine rats; flood +1 every round.', at: 1.0 },
    { name: 'Phase 2 — The Maelstrom', desc: 'Pulls all heroes 1 tile toward deep water; harpoon volleys.', at: 0.66 },
    { name: 'Phase 3 — The Last Bell', desc: 'Flood jumps +2; only banner ground is safe. Enraged.', at: 0.33 },
  ],
};

// 12 campaign missions across the drowning archipelago.
export const MISSIONS = [
  { id: 1, name: 'First Water', objective: 'Defeat all foes', foes: 5, floodStart: 0, reward: 60, desc: 'Learn the flood: kills raise it.' },
  { id: 2, name: 'Reed Ambush', objective: 'Defeat all foes', foes: 7, floodStart: 0, reward: 70, desc: 'Cover in the reed beds.' },
  { id: 3, name: 'Hold the Beacon', objective: 'Hold beacon 4 rounds', foes: 8, floodStart: 1, reward: 80, desc: 'The banner must not fall.' },
  { id: 4, name: 'Wreck Salvage', objective: 'Salvage 3 wrecks', foes: 8, floodStart: 0, reward: 90, desc: 'Gold before it sinks.' },
  { id: 5, name: 'Gull Heights', objective: 'Defeat all foes', foes: 9, floodStart: 1, reward: 100, desc: 'Snipers own the spires.' },
  { id: 6, name: 'The Witch\'s Tide', objective: 'Slay the Tide Witch', foes: 9, floodStart: 1, reward: 110, desc: 'She raises the water herself.' },
  { id: 7, name: 'Escape the Channel', objective: 'Reach the far beacon', foes: 10, floodStart: 1, reward: 120, desc: 'Run before the channel fills.' },
  { id: 8, name: 'Mirror Reef', objective: 'Defeat all foes', foes: 10, floodStart: 1, reward: 130, desc: 'Ranged fire reflects. Push instead.' },
  { id: 9, name: 'Fog Convoy', objective: 'Protect the convoy', foes: 11, floodStart: 2, reward: 140, desc: 'Phantoms in the mist.' },
  { id: 10, name: 'Banner Thief', objective: 'Recover the banner', foes: 11, floodStart: 1, reward: 150, desc: 'Catch him before deep water.' },
  { id: 11, name: 'Leviathan Ice', objective: 'Defeat the Leviathan', foes: 12, floodStart: 2, reward: 170, desc: 'Freeze or drown.' },
  { id: 12, name: 'The Drowned Admiral', objective: 'Slay the Admiral (3 phases)', foes: 12, floodStart: 1, reward: 250, desc: 'The final bell tolls under water.' },
];

// 6 game modes.
export const MODES = [
  { id: 'campaign', name: 'Campaign', desc: '12 missions, draft boons, shop & forge between battles.' },
  { id: 'skirmish', name: 'Skirmish', desc: 'One random map, pick your squad of 5.' },
  { id: 'endless', name: 'Endless Flood', desc: 'Waves until the water takes you. Score = rounds survived.' },
  { id: 'puzzle', name: 'Drown Puzzles', desc: 'Win in exactly N rounds by raising the flood.' },
  { id: 'draft', name: 'Boon Draft', desc: 'Draft 24-boon builds, then a gauntlet of 5 maps.' },
  { id: 'bossrush', name: 'Boss Rush', desc: 'Leviathan, Witch and Admiral back to back.' },
];

// 24 draft boons offered between missions (pick 1 of 3).
export const BOONS = [
  { name: 'High Ground Boots', desc: 'Squad ignores drowning on height 1.' },
  { name: 'Glass Lungs', desc: 'First drown each mission becomes 1 HP instead.' },
  { name: 'Banner of Ebb', desc: 'Flood falls 1 every 3rd round.' },
  { name: 'Harpoon Oil', desc: 'Pulls drag 1 extra tile.' },
  { name: 'Storm Jar', desc: 'Chain lightning +2 damage.' },
  { name: 'Coral Plating', desc: 'Squad +3 max HP.' },
  { name: 'Reed Camouflage', desc: 'Cover counts +1 everywhere.' },
  { name: 'Tide Pearl', desc: 'Start each mission with flood -1.' },
  { name: 'Salvage Nets', desc: '+50% gold from salvage.' },
  { name: 'Mist Cloaks', desc: 'First hit each round misses.' },
  { name: 'Pyre Oil', desc: 'Burning lasts 2 rounds.' },
  { name: 'Frost Sigil', desc: 'Ice bridges never melt.' },
  { name: 'Captain\'s Map', desc: 'Hint search shows 2 best moves.' },
  { name: 'Brine Vials', desc: 'Abilities cooldown -1 (min 0).' },
  { name: 'Gull Feathers', desc: 'Squad +1 move.' },
  { name: 'Anchor Charms', desc: 'Squad cannot be pushed.' },
  { name: 'Beacon Lens', desc: 'Ranged +1 range from height 2+.' },
  { name: 'Drowned Bell', desc: 'Kills raise flood only every 2nd kill.' },
  { name: 'Second Banner', desc: 'Plant Banner protects radius 3.' },
  { name: 'Eel Skin', desc: 'Squad immune to shock.' },
  { name: 'Wreck Charts', desc: 'Wrecks and pools marked with gold.' },
  { name: 'Recruiting Song', desc: 'Parley works below 50% HP.' },
  { name: 'Forge Blessing', desc: 'Forge upgrades cost half.' },
  { name: 'Last Light', desc: 'At flood 3, squad damage +3.' },
];

// Shop / forge catalogue between missions.
export const SHOP_ITEMS = [
  { name: 'Sharpen Weapons', cost: 60, desc: 'Squad +1 damage.' },
  { name: 'Reinforce Hull', cost: 50, desc: 'Squad +4 max HP.' },
  { name: 'Tide Boots', cost: 70, desc: 'Squad +1 move in water.' },
  { name: 'Heal Squad', cost: 40, desc: 'Restore all HP.' },
  { name: 'Recruit Hero', cost: 120, desc: 'Add a random class to the roster.' },
  { name: 'Forge: Glass Edge', cost: 90, desc: 'Crits +15%.' },
  { name: 'Forge: Anchor Plate', cost: 90, desc: 'Cover +1 for the squad.' },
  { name: 'Reroll Boons', cost: 25, desc: 'New draft of 3 boons.' },
];

export const COUNTS = {
  classes: CLASSES.length,
  abilities: Object.keys(ABILITIES).length,
  enemies: ENEMIES.length,
  missions: MISSIONS.length,
  modes: MODES.length,
  boons: BOONS.length,
  bossPhases: BOSS.phases.length,
  terrain: Object.keys(TERRAIN).length,
  weather: WEATHER_PHASES.length,
  combos: STATUS_COMBOS.length,
};
