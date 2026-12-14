# Pasar Apung: Night Market Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/dimasaripamungkas23-max/pasar-apung-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/dimasaripamungkas23-max/pasar-apung-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Dawn on a Nusantara floating market: one wooden boat, one bamboo rod, a
four-minute day, and thirteen river species between you and the golden
Arwana of the Kapuas. Charge a cast into the near bank, mid-river or the
deep channel, strike the instant the bobber plunges, then fight each fish
by its own pattern — gabus dart sideways, lele sleep then surge, arwana
leap and punish a tight line. Sell the basket, upgrade rod, line, bait and
lantern at Bu Sari's stall, fill the river log, and earn 900 coins before
the market boats go home.

## How to play

- **Hold + release SPACE / mouse** — charge and cast. Farther water holds
  bigger, rarer fish. **←/→** nudges the aim.
- **Press on the bite** — the bobber plunges and a red **!** pops. Fast
  hands earn a PERFECT hook and build a combo bonus; striking at nibbles
  scares the fish off.
- **Hold to reel, release to ease** — watch the line-tension meter. Reel
  while it rests, ease while it surges, and never hold through a leap.
  Too much tension snaps the line; too much slack lets it throw the hook.
- **S** — Bu Sari's stall (rod / line / bait / lantern, 3 tiers each).
  **L** — river log of all 13 species. **P** pause, **M** mute, **F**
  fullscreen, **R** restart.

Thirteen species, each drawn procedurally and fighting differently: Sepat,
Tawes, Nila, Lele Dumbo, Gabus, Mas, Gurame, Patin, Baung, Belida, Arwana
Silver, Toman — and the legend, Arwana Emas Kapuas, which only circles a
lantern boat on a perfect-hook streak.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only, no build step, no network: `game/index.html` plays
offline in desktop Chrome, keyboard or mouse, with a live status line for
screen readers and a best-day score kept in `localStorage`. Sound is synthesised WebAudio (river ambience,
splashes, reel clicks, catch jingles) — no audio files. `?seed=N` fixes
the river; `?shot=cover|cast|catch|shop&seed=7` stages the screenshots in
`screenshots/`.

## Layout

- `game/src/config.js` — species, upgrades, tuning
- `game/src/world.js` — rules/state machine (cast → bite → fight → sell)
- `game/src/render.js` — the whole dawn market, drawn with canvas paths
- `game/src/audio.js` — synthesised sound
- `game/src/input.js`, `main.js`, `shots.js`, `random.js`
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in (dossier)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
