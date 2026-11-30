[![Ember Clash](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mattchen1029/fighting-game-20261129/rank.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mattchen1029/fighting-game-20261129/reward.svg)](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

An original two-player fighting game that runs in a desktop browser from
static files — no network, no build step. Open `game/index.html` (or serve
`game/` with any static server, e.g. `node serve.ts`) and fight.

**[Enter the bounty on make.fun](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200)**

## The fighters

- **Kaze, the Swift Gale** (blue) — quick on his feet, fast punches, a
  scarf that never sits still.
- **Rook, the Ember Brawler** (orange) — slower, heavier, longer reach,
  harder hits.

## How a match works

Best of 3 rounds, 60 seconds per round. First to 2 round wins takes the
match. A round ends by KO or, when the timer runs out, by whoever has more
health left.

## Moves (each with its own reach, damage and recovery)

| Move | Reach | Damage | Notes |
| --- | --- | --- | --- |
| Punch | short | 5 | Fast, safe — your pressure tool |
| Kick | medium | 9 | Lunges forward, hits harder |
| Ember special | full screen | 13 | A projectile (Gale Slash / Ember Blast); costs 50 meter |
| Block | — | — | Hold to block; a blocked hit only chips 1 HP |
| Jump | — | — | Jump in, or jump over a projectile |

Meter builds as you deal and take hits. A full meter lights up
"SPECIAL READY". Hits freeze the action for a few frames (hit-stop), throw
sparks and damage numbers, and shake the screen.

## Controls

- **Player 1 (Kaze):** A/D move · W jump · S block · F punch · G kick · H ember slash
- **Player 2 (Rook):** ←/→ move · ↑ jump · ↓ block · J punch · K kick · L ember blast
- **Enter:** start · **R:** rematch · **M:** mute

Click **START FIGHT** with the mouse, or press Enter.

## Files

- `game/` — the game itself: `index.html` plus ES modules under `src/`
  (`config.js` tuning, `input.js` keyboard/mouse, `fighter.js` state
  machine, `combat.js` hits/projectiles/AI, `render.js` all the drawing,
  `audio.js` synthesized sound effects, `main.js` screens and the loop).
  No images, no libraries, no network requests — every sound is a
  WebAudio oscillator burst and every sprite is drawn in code.
- `screenshots/` — three screenshots taken from the running game: a
  special mid-flight, a close exchange, and a K.O. round end.
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play-testing.

## Demo mode (for screenshots)

Open `game/index.html?demo=fight` and both fighters play themselves;
`?demo=special` starts both meters half full so a special flies early, and
`?demo=ko` starts Player 2 at 6 HP so the round ends in a KO within
seconds. These are only for taking screenshots — normal play starts on
the title screen.

## License

MIT — see [LICENSE](LICENSE).
