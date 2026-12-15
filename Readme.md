# Star Hop

A points-only arcade board game for keyboard, mouse, and touch. Roll a die, hop clockwise around 16 tiles, and try to beat your best score in 10 rolls. The fifth tile awards 500 points and three extra double-point rolls. A bonus cannot trigger another bonus.

Press Space or use the Roll dice button. The question mark opens the rules. Sound preference and best score stay in browser storage when available. Refreshing starts a new run.

## Run locally

Use Node 22.13 or newer. Install with `npm ci`, then start Vite with `npm run dev`. Run `npm test` for the movement and scoring tests and `npm run build` for the production bundle in `dist`.

## Structure

- `src/game.ts` defines the path, rewards and turn rules.
- `src/main.ts` connects the UI, movement, audio and score.
- `src/dice.ts` animates the 3D die with GSAP.
- `src/astro.svg` has separate limbs for jumping. The painted sky in `src/night-sky.webp`, SVG illustrations and fonts are bundled locally.

The game is standalone. It requires no API or player account. Vite excludes the original art archive in `public` from the build.
