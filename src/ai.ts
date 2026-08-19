import { GameState, Ball, Paddle } from './physics';

export class AIOpponent {
  private targetY: number = 360;
  private reactionDelay: number = 0;
  private aiControlEnabled: boolean = false;

  setEnabled(enabled: boolean) {
    this.aiControlEnabled = enabled;
  }

  isEnabled(): boolean {
    return this.aiControlEnabled;
  }

  update(state: GameState): { vy: number } {
    if (!this.aiControlEnabled || state.screen !== 'playing') {
      return { vy: 0 };
    }

    const ball = state.ball;
    const paddle = state.paddles.right;

    // If ball is moving toward AI (left), track it
    if (ball.vx < 0) {
      this.reactionDelay = 0.12; // 120 ticks at 120Hz

      // Predict where ball will be
      // Simple prediction: assume ball continues at current angle
      if (Math.abs(ball.vx) > 0) {
        const timeToReach = (1224 - ball.x) / Math.abs(ball.vx);
        let predictedY = ball.y + ball.vy * timeToReach;

        // Clamp to field
        predictedY = Math.max(BALL_RADIUS, Math.min(FIELD_HEIGHT - BALL_RADIUS, predictedY));

        // Account for spin by adding some uncertainty
        // (we deliberately don't perfectly predict spin)
        const spinEffect = ball.spin * 0.002 * timeToReach; // Don't fully account for spin
        predictedY += spinEffect * 0.3; // Weaker tracking of spin

        this.targetY = predictedY;
      }
    } else {
      // Ball moving away, ease back to center
      this.reactionDelay = Math.max(0, this.reactionDelay - 1 / 120);
      this.targetY += (360 - this.targetY) * 0.02;
    }

    // Move paddle toward target with reaction delay
    const AI_SPEED = 560; // Slower than player
    const deadzone = 10;
    const error = Math.abs(paddle.cy - this.targetY);

    let vy = 0;
    if (error > deadzone && this.reactionDelay <= 0) {
      if (paddle.cy < this.targetY) {
        vy = AI_SPEED;
      } else {
        vy = -AI_SPEED;
      }
    }

    return { vy };
  }
}

const FIELD_HEIGHT = 720;
const BALL_RADIUS = 11;
