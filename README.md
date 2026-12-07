# Striker Valley

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/lebahclipper/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/lebahclipper/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A two-minute soccer match built for the [make.fun bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): **"Make the best soccer game"**.

The Red Falcons host the Blue Sharks at Striker Valley. You control the Falcon nearest the ball — dribble up the pitch, pick a pass, or smash a shot past the keeper before the clock runs out. The Sharks press, their keeper dives at shots, and the crowd bounces every time the net ripples.

## How to play

- **WASD / Arrow keys** — move your player (the one with the yellow ring).
- **Shift** — sprint. Sprinting drains stamina; ease off to win it back.
- **Space** — shoot at the Sharks' goal.
- **X** — pass to the teammate furthest upfield.
- **Click the pitch** — shoot toward where you clicked.
- **Click / Enter** — kick off, and play again after full time.

A match lasts 2 minutes. At full time the result screen shows the score and your shots and passes, with a Play Again button.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries: plain static files under `game/`, all art painted on canvas and all sounds synthesised with WebAudio.

## Layout

- `game/index.html` — the page shell.
- `game/src/config.js` — pitch geometry, teams, tuning.
- `game/src/state.js` — match state, formations, kickoff resets.
- `game/src/physics.js` — dribbling, kicking, ball flight, goals.
- `game/src/ai.js` — pressing, support runs, goalkeepers.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render.js` — pitch, crowd, kits, scoreboard, screens.
- `game/src/shots.js` — the `?shot=` poses used for the screenshots.
- `game/src/main.js` — the game loop and screen state machine.
- `main.ts` — the make.fun entry program (Node 22, standard library only).
