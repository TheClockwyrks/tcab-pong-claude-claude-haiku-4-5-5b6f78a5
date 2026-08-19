// Seeded random number generator
export class SeededRandom {
  private seed: number;

  constructor(seed: number = 0) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  setSeed(seed: number) {
    this.seed = seed;
  }
}

const FIELD_WIDTH = 1280;
const FIELD_HEIGHT = 720;
const PADDLE_WIDTH = 16;
const PADDLE_HEIGHT = 110;
const PADDLE_SPEED = 720;
const BALL_RADIUS = 11;
const SERVE_SPEED = 520;
const SPEED_MULTIPLIER = 1.04;
const SPEED_CAP = 980;
const SPIN_DECAY = 0.5 ** (1 / 120 / 0.8); // half life of 0.8s at 120Hz
const SPIN_MAX = 900;
const OBSTACLE_WIDTH = 20;
const OBSTACLE_HEIGHT = 140;

export interface Paddle {
  cy: number; // center y
  vy: number; // vertical velocity
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  held: boolean; // true if waiting for serve
}

export interface GameState {
  paddles: {
    left: Paddle;
    right: Paddle;
  };
  ball: Ball;
  score: {
    p1: number;
    p2: number;
  };
  mode: 'solo' | 'versus';
  screen: 'title' | 'howto' | 'countdown' | 'playing' | 'paused' | 'matchover';
  winner: 'left' | 'right' | null;
  countdownTime: number; // in seconds
  muted: boolean;
  simTime: number; // accumulated time
}

export class Physics {
  private state: GameState;
  private rng: SeededRandom;
  private countdownEndTime: number = -1;
  private autoStep: boolean = true;
  private lastFrameTime: number = 0;
  private nextServeTowardRight: boolean = true;

  constructor() {
    this.rng = new SeededRandom();
    this.state = this.getInitialState();
  }

  private getInitialState(): GameState {
    return {
      paddles: {
        left: { cy: 360, vy: 0 },
        right: { cy: 360, vy: 0 },
      },
      ball: {
        x: 640,
        y: 360,
        vx: 0,
        vy: 0,
        spin: 0,
        held: true,
      },
      score: { p1: 0, p2: 0 },
      mode: 'versus',
      screen: 'title',
      winner: null,
      countdownTime: 0,
      muted: false,
      simTime: 0,
    };
  }

  getState(): GameState {
    return this.state;
  }

  private clampPaddleY(y: number): number {
    const minY = 55; // 360 - 110/2
    const maxY = 665; // 360 + 110/2
    return Math.max(minY, Math.min(maxY, y));
  }

  private getObstacles(): Array<{ x: number; y: number; hw: number; hh: number }> {
    return [
      { x: 490, y: 220, hw: 10, hh: 70 },
      { x: 790, y: 500, hw: 10, hh: 70 },
    ];
  }

  step(ticks: number = 1) {
    if (ticks < 0 || !Number.isInteger(ticks)) {
      throw new Error('ticks must be a non-negative integer');
    }

    const dt = 1 / 120;

    for (let i = 0; i < ticks; i++) {
      this.state.simTime += dt;

      // Update paddle positions from velocity
      this.state.paddles.left.cy = this.clampPaddleY(this.state.paddles.left.cy + this.state.paddles.left.vy * dt);
      this.state.paddles.right.cy = this.clampPaddleY(this.state.paddles.right.cy + this.state.paddles.right.vy * dt);

      if (this.state.screen === 'countdown' || this.state.screen === 'playing') {
        if (this.state.ball.held) {
          // Count down serve
          this.state.countdownTime -= dt;
          if (this.state.countdownTime <= 0) {
            this.launchBall();
          }
        } else {
          // Physics step
          this.physicsTick(dt);
        }
      }
    }
  }

  private physicsTick(dt: number) {
    const ball = this.state.ball;

    // Apply spin acceleration
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 0) {
      const angle = Math.atan2(ball.vy, ball.vx);
      const spinAccel = ball.spin; // magnitude in px/s^2
      const perpAngle = angle + Math.PI / 2;
      ball.vx += Math.cos(perpAngle) * spinAccel * dt;
      ball.vy += Math.sin(perpAngle) * spinAccel * dt;
    }

    // Decay spin
    ball.spin *= SPIN_DECAY;

    // Move ball
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Check score
    if (ball.x < 0) {
      this.scorePoint('right');
      return;
    }
    if (ball.x > FIELD_WIDTH) {
      this.scorePoint('left');
      return;
    }

    // Collide with walls
    if (ball.y - BALL_RADIUS < 0) {
      ball.y = BALL_RADIUS;
      ball.vy = -ball.vy;
    }
    if (ball.y + BALL_RADIUS > FIELD_HEIGHT) {
      ball.y = FIELD_HEIGHT - BALL_RADIUS;
      ball.vy = -ball.vy;
    }

    // Collide with obstacles
    for (const obs of this.getObstacles()) {
      this.checkObstacleCollision(ball, obs);
    }

    // Collide with paddles
    this.checkPaddleCollision(ball, this.state.paddles.left, 'left');
    this.checkPaddleCollision(ball, this.state.paddles.right, 'right');
  }

  private checkObstacleCollision(ball: Ball, obs: { x: number; y: number; hw: number; hh: number }) {
    const dx = Math.max(obs.x - obs.hw - ball.x, ball.x - (obs.x + obs.hw));
    const dy = Math.max(obs.y - obs.hh - ball.y, ball.y - (obs.y + obs.hh));
    const dist = Math.hypot(dx, dy);

    if (dist < BALL_RADIUS) {
      // Determine which face was hit
      const ballRelX = ball.x - obs.x;
      const ballRelY = ball.y - obs.y;

      if (Math.abs(ballRelX) > Math.abs(ballRelY)) {
        // Hit left or right face
        ball.vx = -ball.vx;
        if (ballRelX < 0) {
          ball.x = obs.x - obs.hw - BALL_RADIUS;
        } else {
          ball.x = obs.x + obs.hw + BALL_RADIUS;
        }
      } else {
        // Hit top or bottom face
        ball.vy = -ball.vy;
        if (ballRelY < 0) {
          ball.y = obs.y - obs.hh - BALL_RADIUS;
        } else {
          ball.y = obs.y + obs.hh + BALL_RADIUS;
        }
      }
    }
  }

  private checkPaddleCollision(ball: Ball, paddle: Paddle, side: 'left' | 'right') {
    const paddleX = side === 'left' ? 56 : 1224; // center x of paddle
    const paddleLeft = side === 'left' ? 48 : 1216;
    const paddleRight = side === 'left' ? 64 : 1232;
    const paddleTop = paddle.cy - PADDLE_HEIGHT / 2;
    const paddleBottom = paddle.cy + PADDLE_HEIGHT / 2;

    // Circle-rectangle collision detection
    // Find closest point on rectangle to circle center
    const closestX = Math.max(paddleLeft, Math.min(ball.x, paddleRight));
    const closestY = Math.max(paddleTop, Math.min(ball.y, paddleBottom));

    // Distance from circle center to closest point
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;
    const distSquared = dx * dx + dy * dy;

    // Check if there's a collision
    if (distSquared < BALL_RADIUS * BALL_RADIUS) {
      // Hit the paddle
      const offset = (ball.y - paddle.cy) / 55;
      const offsetClamped = Math.max(-1, Math.min(1, offset));
      const theta = (offsetClamped * 55 * Math.PI) / 180; // 55 degrees in radians

      const currentSpeed = Math.hypot(ball.vx, ball.vy);
      const newSpeed = Math.min(currentSpeed > 0 ? currentSpeed * SPEED_MULTIPLIER : SERVE_SPEED, SPEED_CAP);
      const sign = side === 'left' ? 1 : -1;

      ball.vx = sign * newSpeed * Math.cos(theta);
      ball.vy = newSpeed * Math.sin(theta);

      // Add spin
      ball.spin += paddle.vy * 0.85;
      ball.spin = Math.max(-SPIN_MAX, Math.min(SPIN_MAX, ball.spin));

      // Push ball out
      if (side === 'left') {
        ball.x = paddleRight + BALL_RADIUS;
      } else {
        ball.x = paddleLeft - BALL_RADIUS;
      }
    }
  }

  private launchBall() {
    const ball = this.state.ball;
    ball.held = false;

    // Random angle within +/- 30 degrees of horizontal
    const angleRad = (this.rng.next() - 0.5) * (60 * Math.PI / 180);
    const sign = this.nextServeTowardRight ? -1 : 1;

    ball.vx = sign * SERVE_SPEED * Math.cos(angleRad);
    ball.vy = SERVE_SPEED * Math.sin(angleRad);
    ball.spin = 0;
    this.nextServeTowardRight = !this.nextServeTowardRight;
  }

  private scorePoint(side: 'left' | 'right') {
    if (side === 'left') {
      this.state.score.p1++;
    } else {
      this.state.score.p2++;
    }

    // Check for winner
    if (this.checkWinner()) {
      this.state.screen = 'matchover';
    } else {
      this.beginCountdown(side === 'left' ? 'right' : 'left');
    }
  }

  private checkWinner(): boolean {
    const p1 = this.state.score.p1;
    const p2 = this.state.score.p2;

    if (p1 >= 11 && p1 - p2 >= 2) {
      this.state.winner = 'left';
      return true;
    }
    if (p2 >= 11 && p2 - p1 >= 2) {
      this.state.winner = 'right';
      return true;
    }
    return false;
  }

  private beginCountdown(serveTowardSide: 'left' | 'right') {
    this.state.screen = 'countdown';
    this.state.countdownTime = 1.0;
    this.state.ball.x = 640;
    this.state.ball.y = 360;
    this.state.ball.vx = 0;
    this.state.ball.vy = 0;
    this.state.ball.held = true;
    this.state.ball.spin = 0;
    this.nextServeTowardRight = serveTowardSide === 'left';
  }

  reset(options?: { seed?: number }) {
    if (options?.seed !== undefined) {
      this.rng.setSeed(options.seed);
    }
    this.state = this.getInitialState();
    this.autoStep = false;
  }

  startMatch(mode: 'solo' | 'versus') {
    this.state.mode = mode;
    this.state.screen = 'countdown';
    this.state.score = { p1: 0, p2: 0 };
    this.state.winner = null;
    this.state.countdownTime = 1.0;
    this.state.ball = {
      x: 640,
      y: 360,
      vx: 0,
      vy: 0,
      spin: 0,
      held: true,
    };
    this.nextServeTowardRight = false; // First serve to player one
    this.autoStep = false;
  }

  serve() {
    if (this.state.ball.held) {
      this.launchBall();
      this.state.screen = 'playing';
    }
  }

  setScore(p1: number, p2: number) {
    this.state.score.p1 = p1;
    this.state.score.p2 = p2;
  }

  setPaddle(side: 'left' | 'right', state: Partial<Paddle>) {
    const paddle = side === 'left' ? this.state.paddles.left : this.state.paddles.right;
    if (state.cy !== undefined) paddle.cy = this.clampPaddleY(state.cy);
    if (state.vy !== undefined) paddle.vy = state.vy;
  }

  setBall(index: number, state: Partial<Ball>) {
    if (index !== 0) throw new Error('Only ball 0 exists');
    const ball = this.state.ball;
    if (state.x !== undefined) ball.x = state.x;
    if (state.y !== undefined) ball.y = state.y;
    if (state.vx !== undefined) ball.vx = state.vx;
    if (state.vy !== undefined) ball.vy = state.vy;
    if (state.spin !== undefined) ball.spin = state.spin;
    if (state.held !== undefined) ball.held = state.held;
  }

  setAutoStep(enabled: boolean) {
    this.autoStep = enabled;
  }

  getAutoStep(): boolean {
    return this.autoStep;
  }

  getLastFrameTime(): number {
    return this.lastFrameTime;
  }

  setLastFrameTime(time: number) {
    this.lastFrameTime = time;
  }

  snapshot() {
    const ball = this.state.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    return {
      version: 1,
      screen: this.state.screen,
      mode: this.state.mode,
      score: this.state.score,
      winner: this.state.winner,
      muted: this.state.muted,
      paddles: {
        left: { cy: this.state.paddles.left.cy, vy: this.state.paddles.left.vy },
        right: { cy: this.state.paddles.right.cy, vy: this.state.paddles.right.vy },
      },
      ball: { ...ball, speed },
      simTime: this.state.simTime,
    };
  }

  toggleMute() {
    this.state.muted = !this.state.muted;
  }

  goToTitle() {
    this.state.screen = 'title';
  }

  goToHowTo() {
    this.state.screen = 'howto';
  }

  pause() {
    this.state.screen = 'paused';
  }

  resume() {
    this.state.screen = 'playing';
  }

  movePaddleUp(side: 'left' | 'right') {
    const paddle = side === 'left' ? this.state.paddles.left : this.state.paddles.right;
    paddle.vy = -PADDLE_SPEED;
  }

  movePaddleDown(side: 'left' | 'right') {
    const paddle = side === 'left' ? this.state.paddles.left : this.state.paddles.right;
    paddle.vy = PADDLE_SPEED;
  }

  stopPaddle(side: 'left' | 'right') {
    const paddle = side === 'left' ? this.state.paddles.left : this.state.paddles.right;
    paddle.vy = 0;
  }
}
