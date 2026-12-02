[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/hitomiinaraa/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/hitomiinaraa/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Bounty page: https://make.fun/bounty/best-racing-game-20261202-2000

# Kidney Grand Prix

A top-down canvas racer on one small, smug circuit. The whole track fits on a single screen: a bottom straight with the chequered finish line, a climb up the right side, an S-bend across the top, a tight hairpin on the left, and a pond in the infield that has seen things.

You race three laps against three rival cars. Each lap has three checkpoint gates, and the finish line only counts a lap once all three gates have been passed in order, so cutting across the grass buys you nothing but a slower car and a warning. The HUD shows your lap, position, race time, best lap, gate progress, and a big speed readout in km/h.

## How to play

- Start the race with the Start button, Space, or Enter. A 3-2-1 countdown with start lights puts you on the grid.
- Drive with the arrow keys or WASD. Up accelerates, Down brakes and then reverses, Left and Right steer.
- The mouse works too: click Start or Race Again, and hold the mouse down during a race to steer toward the pointer side of your car while accelerating.
- Pass gates 1, 2, and 3 in order every lap. The glowing gate is the one you need next, and the dots in the HUD fill in as you clear them.
- Grass is slow. Hard steering at speed leaves skid marks. P or Escape pauses.
- After three laps the results screen shows your final position, total time, best lap, and every lap time.

## Running it

Serve the `game/` folder over HTTP (ES modules need a real origin) and open `index.html`. The included `serve.ts` does this with no dependencies:

```sh
node serve.ts
```

Then open http://localhost:8080/ in a browser.

## Layout

- `game/index.html` — the page and the 768x480 canvas.
- `game/src/track.js` — circuit geometry, checkpoint gates, finish line, track drawing.
- `game/src/car.js` — player physics, skid marks, car drawing.
- `game/src/rivals.js` — the three AI cars and their racing line.
- `game/src/race.js` — laps, gates, timing, positions, race states.
- `game/src/render.js` — scenery, overlays, and the full scene draw.
- `game/src/hud.js` — lap counter, speed readout, gate dots, buttons.
- `game/src/input.js` — keyboard and mouse handling.
- `game/src/audio.js` — WebAudio beeps for countdown, gates, laps, and the finish.
- `game/src/shots.js` — deterministic screenshot presets (`?shot=cover|race|title|finish&seed=N`).
- `game/src/main.js` — the game loop and state machine glue.
- `main.ts` — builds the entry dossier from `game/` and `screenshots/`.
- `serve.ts` — a tiny static server for local play-testing.
