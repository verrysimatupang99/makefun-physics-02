# Cinderfall Sluice

A wrecking-yard physics foundry: 23 working parts, 6 contract-driven proving grounds, fracture propagation, ropes/chains/springs/pistons, motors, magnets, rockets, buoyant water, granular sand, oil and spreading fire.

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/verrysimatupang99/makefun-physics-02/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/verrysimatupang99/makefun-physics-02/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

## Run

Serve `game/` with any static file server and open `game/index.html` in desktop Chrome. For the competition package:

```bash
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The game itself is plain static JavaScript, CSS and HTML under `game/`; it makes no network requests.
