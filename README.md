# TIDEGLASS BANNER

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xomgenit/tideglass-v4-dec14/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xomgenit/tideglass-v4-dec14/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![owner](https://img.shields.io/badge/owner-xomgenit-orange)](https://github.com/xomgenit)

**Every kill raises the flood. Low ground drowns.**

A turn-based tactics game for the [make.fun best turn-based tactics game bounty](https://make.fun/c/best-turn-based-tactics-game-20261213-1600).
Built by **xomgenit** (referral `x90fkarn`).

## The flood is the clock

There is no turn limit — there is water. Every unit that falls raises the
flood level, and at round end any unit standing on ground below the flood
line drowns. Height is life: height numbers are printed on every tile,
high ground gets a bright rim, and flooded tiles show translucent water
with waves so the board stays readable. Plant the Banneret's banner and
allies within 2 cannot drown. Shove foes off shelves, harpoon them into
channels, freeze the flood into ice bridges, or call the ebb to save your
own low ground. Killing is powerful and dangerous at the same time.

## What's inside

- **12 hero classes** with distinct silhouettes: Banneret, Harpooner,
  Tidecaller, Reefwarden, Glassbow, Stormsinger, Dredger, Mistwalker,
  Pyrekeeper, Frostbinder, Salt Captain, Brine Alchemist
- **36 abilities**: harpoon drags, chain lightning through wet foes,
  pool-step teleports, parley/recruit, salvage, freeze-flood, broadside…
- **14 enemy kinds** with behaviour tags: swarm, flank, push, pull, snipe,
  flood-raising witch, mirror crab, banner thief, frost leviathan…
- **12 campaign missions** on a drowning archipelago map, **6 modes**
  (Campaign, Skirmish, Endless Flood, Drown Puzzles, Boon Draft, Boss Rush)
- **24 draft boons** (pick 1 of 3 between missions) plus a **shop & forge**
- **3-phase boss**: The Drowned Admiral — Rising, Maelstrom, Last Bell
- Weather/tide phases, terrain height + cover, status combos
  (wet+shocked = Conduct!, wet+frozen = Flash Freeze…), recruit/capture
  surrendered foes, hint search, damage forecast, undo, turn-order rail,
  battle/replay log, WebAudio sound effects, no assets, no network

## Play

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts        # http://localhost:8080
```

Mouse + keyboard: click a hero, cyan corners are moves, red dashed rings
are foes in range, keys 1–3 fire abilities, `H` hint search, `U` undo,
`Enter` end turn, `C` campaign map, `D` boon draft + shop, `B` boss arena.

## Hand-in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the kit's vendored `buildDossier`.

## License

MIT — see [LICENSE](LICENSE). Owner: xomgenit · referral: x90fkarn ·
bounty: https://make.fun/c/best-turn-based-tactics-game-20261213-1600
