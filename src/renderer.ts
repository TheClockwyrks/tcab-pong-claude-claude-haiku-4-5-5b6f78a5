import { GameState, Ball } from './physics';

const COLORS = {
  bg: '#0b0e14',
  paddles: {
    left: '#3ae7c4',
    right: '#ff5c8a',
  },
  ball: '#f2f5f7',
  obstacles: '#ffb454',
  net: '#243044',
  text: '#e6edf3',
  textSecondary: '#8a94a6',
};

const FIELD_WIDTH = 1280;
const FIELD_HEIGHT = 720;

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private scale: number = 1;
  private offsetX: number = 0;
  private offsetY: number = 0;
  private ballTrail: Array<{ x: number; y: number; age: number }> = [];
  private debugOverlayEnabled: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.updateScale();
  }

  private updateScale() {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    const scaleX = windowWidth / FIELD_WIDTH;
    const scaleY = windowHeight / FIELD_HEIGHT;

    this.scale = Math.min(scaleX, scaleY);

    const scaledWidth = FIELD_WIDTH * this.scale;
    const scaledHeight = FIELD_HEIGHT * this.scale;

    this.offsetX = (windowWidth - scaledWidth) / 2;
    this.offsetY = (windowHeight - scaledHeight) / 2;

    this.canvas.width = windowWidth;
    this.canvas.height = windowHeight;
  }

  onWindowResize() {
    this.updateScale();
  }

  toggleDebugOverlay() {
    this.debugOverlayEnabled = !this.debugOverlayEnabled;
  }

  private menuSelection: number = 0;
  private pauseMenuSelection: number = 0;
  private matchOverMenuSelection: number = 0;

  setMenuSelection(idx: number) {
    this.menuSelection = idx;
  }

  setPauseMenuSelection(idx: number) {
    this.pauseMenuSelection = idx;
  }

  setMatchOverMenuSelection(idx: number) {
    this.matchOverMenuSelection = idx;
  }

  render(state: GameState, audioManager: any) {
    // Clear canvas
    this.ctx.fillStyle = COLORS.bg;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw field background
    this.ctx.fillStyle = COLORS.bg;
    this.ctx.fillRect(this.offsetX, this.offsetY, FIELD_WIDTH * this.scale, FIELD_HEIGHT * this.scale);

    if (state.screen === 'title') {
      this.renderTitle(state);
    } else if (state.screen === 'howto') {
      this.renderHowTo();
    } else if (state.screen === 'countdown' || state.screen === 'playing' || state.screen === 'paused') {
      this.renderField(state);
      if (state.screen === 'countdown') {
        this.renderCountdown(state);
      } else if (state.screen === 'paused') {
        this.renderPausedMenu();
      }
    } else if (state.screen === 'matchover') {
      this.renderField(state);
      this.renderMatchOver(state);
    }

    if (this.debugOverlayEnabled) {
      this.renderDebugOverlay(state);
    }
  }

  private renderTitle(state: GameState) {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    // Draw dimmed field behind
    this.renderField(state);
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.7)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Title
    this.ctx.font = `bold ${80 * this.scale}px monospace`;
    this.ctx.fillStyle = COLORS.text;
    this.ctx.textAlign = 'center';
    this.ctx.fillText('CAROM', centerX, centerY - 120 * this.scale);

    // Tagline
    this.ctx.font = `${24 * this.scale}px monospace`;
    this.ctx.fillStyle = COLORS.textSecondary;
    this.ctx.fillText('NEON PADDLE DUEL', centerX, centerY - 50 * this.scale);

    // Menu
    const menuItems = ['SOLO', 'VERSUS', 'HOW TO PLAY'];
    const itemHeight = 40 * this.scale;

    this.ctx.font = `${24 * this.scale}px monospace`;
    for (let i = 0; i < menuItems.length; i++) {
      const y = centerY + 20 * this.scale + i * itemHeight;
      if (i === this.menuSelection) {
        this.ctx.fillStyle = COLORS.text;
        this.ctx.fillText('▶ ' + menuItems[i], centerX, y);
      } else {
        this.ctx.fillStyle = COLORS.textSecondary;
        this.ctx.fillText('  ' + menuItems[i], centerX, y);
      }
    }
  }

  private renderHowTo() {
    this.ctx.fillStyle = COLORS.bg;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.ctx.font = `bold ${48 * this.scale}px monospace`;
    this.ctx.fillStyle = COLORS.text;
    this.ctx.textAlign = 'left';
    this.ctx.fillText('HOW TO PLAY', 40 * this.scale, 60 * this.scale);

    this.ctx.font = `${20 * this.scale}px monospace`;
    this.ctx.fillStyle = COLORS.textSecondary;
    const lines = [
      'CONTROLS:',
      'W/S or Arrow Keys - Move paddle',
      'P or Esc - Pause',
      'M - Mute sound',
      '',
      'SPIN MECHANIC:',
      'Move your paddle as it hits the ball to curve the shot.',
      'Fast paddle motion creates stronger spin.',
      '',
      'OBSTACLES:',
      'The field has two fixed obstacles. Use them for bank shots',
      'and to surprise your opponent.',
      '',
      'SCORING:',
      'First to 11 points wins. Must lead by at least 2.',
      '',
      'Press ENTER or SPACE to return to menu.',
    ];

    let y = 120 * this.scale;
    for (const line of lines) {
      this.ctx.fillText(line, 40 * this.scale, y);
      y += 28 * this.scale;
    }
  }

  private renderField(state: GameState) {
    const sx = this.scale;
    const ox = this.offsetX;
    const oy = this.offsetY;

    // Draw net
    this.ctx.strokeStyle = COLORS.net;
    this.ctx.setLineDash([5 * sx, 10 * sx]);
    this.ctx.lineWidth = 2 * sx;
    this.ctx.beginPath();
    this.ctx.moveTo(ox + 640 * sx, oy);
    this.ctx.lineTo(ox + 640 * sx, oy + FIELD_HEIGHT * sx);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    // Draw paddles with glow
    this.drawPaddleWithGlow(state.paddles.left, 'left', sx, ox, oy);
    this.drawPaddleWithGlow(state.paddles.right, 'right', sx, ox, oy);

    // Draw obstacles with glow
    this.drawObstacleWithGlow(490, 220, sx, ox, oy);
    this.drawObstacleWithGlow(790, 500, sx, ox, oy);

    // Update and draw ball trail
    if (!state.ball.held) {
      this.ballTrail.push({
        x: state.ball.x,
        y: state.ball.y,
        age: 0,
      });

      // Remove old trail points (keep last ~0.12s of motion)
      const maxTrailAge = 0.12;
      this.ballTrail = this.ballTrail.filter((p) => {
        p.age += 1 / 120;
        return p.age < maxTrailAge;
      });
    } else {
      this.ballTrail = [];
    }

    // Draw trail
    if (this.ballTrail.length > 1) {
      this.ctx.globalAlpha = 0.6;
      for (let i = 0; i < this.ballTrail.length - 1; i++) {
        const p1 = this.ballTrail[i];
        const p2 = this.ballTrail[i + 1];
        const progress = i / (this.ballTrail.length - 1);
        const alpha = progress;

        // Calculate trail width that tapers
        const width = 8 * sx * (1 - progress);

        this.ctx.strokeStyle = this.colorWithAlpha(COLORS.ball, alpha);
        this.ctx.lineWidth = width;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.beginPath();
        this.ctx.moveTo(ox + p1.x * sx, oy + p1.y * sx);
        this.ctx.lineTo(ox + p2.x * sx, oy + p2.y * sx);
        this.ctx.stroke();
      }
      this.ctx.globalAlpha = 1;
    }

    // Draw ball with glow
    this.drawBallWithGlow(state.ball, sx, ox, oy);

    // Draw scores
    this.ctx.font = `bold ${76 * sx}px monospace`;
    this.ctx.fillStyle = COLORS.text;
    this.ctx.textAlign = 'right';
    this.ctx.fillText(String(state.score.p1), ox + 520 * sx, oy + 90 * sx);
    this.ctx.textAlign = 'left';
    this.ctx.fillText(String(state.score.p2), ox + 760 * sx, oy + 90 * sx);

    // Draw mode label
    if (state.screen !== 'paused') {
      this.ctx.font = `${16 * sx}px monospace`;
      this.ctx.fillStyle = COLORS.textSecondary;
      this.ctx.textAlign = 'left';
      const modeText = state.mode === 'solo' ? 'SOLO' : 'VERSUS';
      this.ctx.fillText(modeText, ox + 16 * sx, oy + 32 * sx);
    }
  }

  private drawPaddleWithGlow(paddle: { cy: number; vy: number }, side: 'left' | 'right', sx: number, ox: number, oy: number) {
    const x = side === 'left' ? 56 : 1224;
    const color = side === 'left' ? COLORS.paddles.left : COLORS.paddles.right;

    // Glow
    this.ctx.fillStyle = this.colorWithAlpha(color, 0.3);
    this.ctx.fillRect(ox + (x - 16) * sx - 12 * sx, oy + (paddle.cy - 55) * sx - 12 * sx, 32 * sx + 24 * sx, 110 * sx + 24 * sx);

    // Paddle body with rounded corners
    this.ctx.fillStyle = color;
    this.roundRect(ox + (x - 8) * sx, oy + (paddle.cy - 55) * sx, 16 * sx, 110 * sx, 4 * sx);
    this.ctx.fill();
  }

  private drawObstacleWithGlow(x: number, y: number, sx: number, ox: number, oy: number) {
    // Glow
    this.ctx.fillStyle = this.colorWithAlpha(COLORS.obstacles, 0.2);
    this.ctx.fillRect(ox + (x - 20) * sx - 8 * sx, oy + (y - 70) * sx - 8 * sx, 40 * sx + 16 * sx, 140 * sx + 16 * sx);

    // Obstacle body with rounded corners
    this.ctx.fillStyle = COLORS.obstacles;
    this.roundRect(ox + (x - 10) * sx, oy + (y - 70) * sx, 20 * sx, 140 * sx, 4 * sx);
    this.ctx.fill();
  }

  private drawBallWithGlow(ball: Ball, sx: number, ox: number, oy: number) {
    const r = 11;

    // Glow
    this.ctx.fillStyle = this.colorWithAlpha(COLORS.ball, 0.3);
    this.ctx.beginPath();
    this.ctx.arc(ox + ball.x * sx, oy + ball.y * sx, (r + 8) * sx, 0, Math.PI * 2);
    this.ctx.fill();

    // Ball
    this.ctx.fillStyle = COLORS.ball;
    this.ctx.beginPath();
    this.ctx.arc(ox + ball.x * sx, oy + ball.y * sx, r * sx, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private drawCountdown(state: GameState, sx: number, ox: number, oy: number) {
    const countdownSec = Math.ceil(state.countdownTime);
    this.ctx.font = `bold ${120 * sx}px monospace`;
    this.ctx.fillStyle = this.colorWithAlpha(COLORS.text, 0.5);
    this.ctx.textAlign = 'center';
    this.ctx.fillText(String(countdownSec), this.canvas.width / 2, oy + 360 * sx);
  }

  private renderCountdown(state: GameState) {
    const sx = this.scale;
    const ox = this.offsetX;
    const oy = this.offsetY;
    this.drawCountdown(state, sx, ox, oy);
  }

  private renderPausedMenu() {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.7)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    this.ctx.font = `bold ${48 * this.scale}px monospace`;
    this.ctx.fillStyle = COLORS.text;
    this.ctx.textAlign = 'center';
    this.ctx.fillText('PAUSED', centerX, centerY - 80 * this.scale);

    const menuItems = ['RESUME', 'RESTART', 'QUIT TO MENU'];
    const itemHeight = 40 * this.scale;

    this.ctx.font = `${24 * this.scale}px monospace`;
    for (let i = 0; i < menuItems.length; i++) {
      const y = centerY + 20 * this.scale + i * itemHeight;
      if (i === this.pauseMenuSelection) {
        this.ctx.fillStyle = COLORS.text;
        this.ctx.fillText('▶ ' + menuItems[i], centerX, y);
      } else {
        this.ctx.fillStyle = COLORS.textSecondary;
        this.ctx.fillText('  ' + menuItems[i], centerX, y);
      }
    }
  }

  private renderMatchOver(state: GameState) {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.7)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;

    const winnerText = state.winner === 'left' ? 'PLAYER 1 WINS' : 'PLAYER 2 WINS';

    this.ctx.font = `bold ${56 * this.scale}px monospace`;
    this.ctx.fillStyle = state.winner === 'left' ? COLORS.paddles.left : COLORS.paddles.right;
    this.ctx.textAlign = 'center';
    this.ctx.fillText(winnerText, centerX, centerY - 80 * this.scale);

    const scoreText = `${state.score.p1} - ${state.score.p2}`;
    this.ctx.font = `${32 * this.scale}px monospace`;
    this.ctx.fillStyle = COLORS.textSecondary;
    this.ctx.fillText(scoreText, centerX, centerY);

    const menuItems = ['PLAY AGAIN', 'MENU'];
    const itemHeight = 40 * this.scale;

    this.ctx.font = `${24 * this.scale}px monospace`;
    for (let i = 0; i < menuItems.length; i++) {
      const y = centerY + 80 * this.scale + i * itemHeight;
      if (i === this.matchOverMenuSelection) {
        this.ctx.fillStyle = COLORS.text;
        this.ctx.fillText('▶ ' + menuItems[i], centerX, y);
      } else {
        this.ctx.fillStyle = COLORS.textSecondary;
        this.ctx.fillText('  ' + menuItems[i], centerX, y);
      }
    }
  }

  private renderDebugOverlay(state: GameState) {
    const fontSize = 12 * this.scale;
    this.ctx.font = `${fontSize}px monospace`;
    this.ctx.fillStyle = this.colorWithAlpha(COLORS.text, 0.7);
    this.ctx.textAlign = 'left';

    let y = 20;
    const lines = [
      `Screen: ${state.screen}`,
      `Mode: ${state.mode}`,
      `Score: ${state.score.p1} - ${state.score.p2}`,
      `Ball: (${state.ball.x.toFixed(1)}, ${state.ball.y.toFixed(1)})`,
      `Ball V: (${state.ball.vx.toFixed(1)}, ${state.ball.vy.toFixed(1)})`,
      `Ball Speed: ${Math.hypot(state.ball.vx, state.ball.vy).toFixed(1)}`,
      `Ball Spin: ${state.ball.spin.toFixed(1)}`,
      `Pad L: y=${state.paddles.left.cy.toFixed(1)}, vy=${state.paddles.left.vy.toFixed(1)}`,
      `Pad R: y=${state.paddles.right.cy.toFixed(1)}, vy=${state.paddles.right.vy.toFixed(1)}`,
      `SimTime: ${state.simTime.toFixed(2)}s`,
    ];

    for (const line of lines) {
      this.ctx.fillText(line, 10, y);
      y += fontSize + 4;
    }
  }

  private colorWithAlpha(color: string, alpha: number): string {
    // Parse hex color and add alpha
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  private roundRect(x: number, y: number, width: number, height: number, radius: number) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius, y);
    this.ctx.lineTo(x + width - radius, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    this.ctx.lineTo(x + width, y + height - radius);
    this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    this.ctx.lineTo(x + radius, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    this.ctx.lineTo(x, y + radius);
    this.ctx.quadraticCurveTo(x, y, x + radius, y);
    this.ctx.closePath();
  }
}
