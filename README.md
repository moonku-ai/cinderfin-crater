# cinderfin-crater

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/moonku-ai/cinderfin-crater/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/moonku-ai/cinderfin-crater/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Cinderfin Crater** — fish a steaming volcano lake from a basalt dock. Four zones
(Waterfall Inflow, Obsidian Shelf, Steam Vents, Crater Deep), twenty original species,
bait blends that call two fish families at once, a dawn-to-night day with shifting
weather and feeding frenzies, and a fight built on reading the line: keep tension in
the green, counter sideways darts with A/D, ease off at snag warnings before strain
snaps the line. Land fish, fill crater contracts, sell the creel, upgrade six kinds of
gear, and complete the journal — glow fish rise at night, legends at dusk.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Static files only, no build step, no network requests. `main.ts` hands the game in:
it copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
the judge dossier with the vendored make.fun library.

## Controls

- `1`–`4` / mouse: pick a zone · `Q`/`E`: base bait · click an accent bait to blend (`B` toggles)
- Hold `Space` / mouse to charge, release to cast
- Press `Space` on the BITE flash; early in the window is a perfect hook and builds combo
- Hold `Space` to reel in the green; counter darts with `A` / `D`
- `S` sell · `M` gear stall · `J` journal · `H` help · `P` pause · `R` reset the line

## Layout

- `game/index.html` — page, HUD, overlays
- `game/src/data.js` — zones, baits, 20 species, upgrades, contracts, phases, weather
- `game/src/game.js` — state, cast/bite/fight loop, economy, input
- `game/src/render.js` — crater scene painter (sky, volcano, lake, line, effects)
- `game/src/fish-art.js` — procedural fish per body shape
- `game/src/audio.js` — synthesized WebAudio SFX and drone, no audio files

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
