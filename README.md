# Titan Brawl — Two-Player Fighting Game

[![Best Two-Player Fighting Game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ehzugzvn/fighting-game-titanbrawl/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ehzugzvn/fighting-game-titanbrawl/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Titan Brawl** is a two-player fighting game in a sunset colosseum: two
archetypes with genuinely different move sets, a special meter each, and a
stone obelisk in the middle of the arena that can be smashed down onto your
opponent. Best of three rounds, KO slow-motion, winner screen.

## The fighters

- **VOLT — the lightning striker.** Fast jabs, a long cross, quick walk
  speed. Special: **Volt Rush**, a multi-hit dash attack.
- **BRUTE — the mountain grappler.** Slow, heavy swings with big damage and
  long recovery, armour through jabs while winding up, a long-reach grab.
  Special: **Titan Slam**, a ground pound whose shockwave hits anywhere
  nearby.

## The arena

A stone obelisk stands mid-arena. Hit it enough and it topples — stone
debris and area damage for anyone standing under it. It returns each round.

## Controls

| | Move | Attack | Special | Grab |
|---|---|---|---|---|
| **Player 1** | WASD | F | G | H |
| **Player 2** | Arrow keys | , | . | / |

Hold **away** from your opponent to block (chip damage only). Press
**Enter** on the title screen for two players, **C** to fight the CPU.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no libraries, no build step — vanilla JS on
canvas 2D. Screenshots are staged deterministically with `?shot=cover |
special | hazard | ko &seed=7` (see `shots.json`).

## Source layout

- `game/src/config.js` — tuning numbers, palette, archetypes, hazard
- `game/src/random.js` — seeded RNG for repeatable fights
- `game/src/input.js` — keyboard for both players
- `game/src/fighter.js` — fighter state, moves, hitboxes, movement
- `game/src/combat.js` — the match: hits, blocks, grabs, meter, hazard, rounds
- `game/src/ai.js` — CPU opponent
- `game/src/render.js` — arena, fighters, effects, HUD
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — game loop and mode select
- `main.ts` — hands the game, screenshots and dossier in (Node 22 stdlib)

Built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
"Make the best two-player fighting game".
