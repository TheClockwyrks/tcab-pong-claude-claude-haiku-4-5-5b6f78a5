# Carom — Neon Paddle Duel

A fast-paced neon paddle duel for the browser, featuring a unique spin mechanic, AI opponent, and local two-player mode.

## What is Carom?

Carom is a neon-on-charcoal arcade-style game where two paddles face each other across a dark field. A ball ricochets between them, off the walls, and around two fixed obstacles in the middle of the field. The defining mechanic is **spin**: move your paddle as it strikes the ball to curve the ball's flight, turning the open field into a puzzle of bank shots and angles.

- Score by passing the ball behind your opponent's paddle.
- First to 11 points wins (must lead by at least 2).
- Play against an AI opponent in **Solo** mode or against a friend in **Versus** mode.
- Features synthesized sound effects, a motion trail that shows the ball's speed and curve, and a debug API for automation.

## Install dependencies

```bash
npm install
```

## Development

Run the dev server:

```bash
npm run dev
```

Then open `http://localhost:8080` in your browser. The game will hot-reload as you edit the source files.

## Build for production

```bash
npm run build
```

This produces a static site in the `dist/` directory, ready to deploy to any static hosting service. To run it locally:

```bash
npx http-server dist
```

Then open `http://localhost:8080` in your browser.

## Controls

**On menus:**
- `Up`/`Down` or `W`/`S` — Navigate menu
- `Enter` or `Space` — Confirm selection
- `Esc` — Go back

**During play:**
- **Solo mode:**
  - `W`/`S` or `Up`/`Down` — Move your paddle (left side)
  - `Esc` or `P` — Pause
  - `M` — Mute sound

- **Versus mode:**
  - Player 1: `W`/`S` — Move paddle
  - Player 2: `Up`/`Down` — Move paddle
  - `Esc` or `P` — Pause
  - `M` — Mute sound

**Debug:**
- `` ` `` (backtick) — Toggle debug overlay (shows game state)
- Access the `window.__carom` API for automation and testing

## The Spin Mechanic

The ball's flight can be curved by moving your paddle at the moment of contact. The faster your paddle moves, the stronger the curve. This is the key to skillful play:

- Hit the ball while moving your paddle **down** to curve it down and away from your opponent.
- Hit it while moving **up** to curve it up.
- A **stationary paddle** sends the ball straight.

Use the two fixed obstacles in the middle of the field to bank shots around your opponent or set up tricky angles.

## Debug API

The game exposes a `window.__carom` API for automation and testing:

```javascript
// Reset the game to the title screen
window.__carom.reset({ seed: 12345 });

// Start a match
window.__carom.startMatch('solo');    // or 'versus'

// Serve the ball
window.__carom.serve();

// Step the physics by N ticks (1/120th of a second each)
window.__carom.step(120);  // Step 1 second

// Get current game state
const state = window.__carom.snapshot();

// Control paddles
window.__carom.setPaddle('left', { cy: 360, vy: 0 });
window.__carom.setPaddle('right', { cy: 360, vy: 720 });

// Position the ball
window.__carom.setBall(0, { x: 640, y: 360, vx: 500, vy: 0, spin: 0 });

// Keyboard input
window.__carom.press('Enter');        // Tap a key
window.__carom.keyDown('ArrowUp');    // Hold a key
window.__carom.keyUp('ArrowUp');      // Release a key

// Control AI in solo mode
window.__carom.setAiControl(true);    // AI takes over right paddle
window.__carom.setAiControl(false);   // You control both paddles

// Mute/unmute
window.__carom.snapshot().muted;      // Check mute state
```

## Project Structure

- `src/physics.ts` — Core physics simulation (deterministic, steppable, 120 Hz fixed timestep)
- `src/renderer.ts` — Canvas 2D rendering with neon glow effects and motion trails
- `src/game.ts` — Main game loop and state management
- `src/input.ts` — Keyboard input handling
- `src/audio.ts` — Web Audio API synthesis for sound effects
- `src/ai.ts` — AI opponent behavior
- `webpack.config.js` — Build configuration
- `public/index.html` — HTML entry point

## Technology

- **Language:** TypeScript
- **Rendering:** Canvas 2D
- **Audio:** Web Audio API (synthesized, no files)
- **Build:** Webpack + ts-loader
- **Runtime:** 100% browser, no backend or external dependencies

## License

Made for fun. Enjoy!
