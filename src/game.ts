import { Physics, GameState } from './physics';
import { Renderer } from './renderer';
import { InputManager } from './input';
import { AudioManager } from './audio';
import { AIOpponent } from './ai';

export class Game {
  physics: Physics;
  renderer: Renderer;
  input: InputManager;
  audio: AudioManager;
  ai: AIOpponent;

  private menuSelection: number = 0;
  private pauseMenuSelection: number = 0;
  private matchOverMenuSelection: number = 0;
  private animationFrameId: number | null = null;
  private lastFrameTime: number = 0;

  // API for driving AI paddle collisions
  private aiControlled: boolean = false;

  constructor() {
    const canvas = document.createElement('canvas');
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
    document.body.style.backgroundColor = '#0b0e14';
    document.body.appendChild(canvas);

    this.physics = new Physics();
    this.renderer = new Renderer(canvas);
    this.audio = new AudioManager();
    this.input = new InputManager(this);
    this.ai = new AIOpponent();

    window.addEventListener('resize', () => {
      this.renderer.onWindowResize();
    });

    // Initialize the render loop
    this.init();
  }

  private init() {
    this.startRenderLoop();
  }

  private startRenderLoop() {
    const step = (currentTime: number) => {
      if (this.lastFrameTime === 0) {
        this.lastFrameTime = currentTime;
      }

      const deltaTime = (currentTime - this.lastFrameTime) / 1000;
      this.lastFrameTime = currentTime;

      const state = this.physics.getState();

      // Auto-step the physics if enabled
      if (this.physics.getAutoStep()) {
        const ticksPerFrame = Math.round(deltaTime * 120);
        if (ticksPerFrame > 0) {
          for (let i = 0; i < ticksPerFrame; i++) {
            this.updatePhysics();
          }
        }
      }

      // Render
      this.renderer.render(state, this.audio);

      this.animationFrameId = requestAnimationFrame(step);
    };

    this.animationFrameId = requestAnimationFrame(step);
  }

  private updatePhysics() {
    const state = this.physics.getState();

    // Update AI paddle if in solo mode and AI is enabled
    if (state.mode === 'solo' && this.aiControlled) {
      const aiMove = this.ai.update(state);
      this.physics.setPaddle('right', { vy: aiMove.vy });
    }

    // Step the physics simulation
    this.physics.step(1);
  }

  menuUp() {
    this.menuSelection = Math.max(0, this.menuSelection - 1);
    this.renderer.setMenuSelection(this.menuSelection);
  }

  menuDown() {
    this.menuSelection = Math.min(2, this.menuSelection + 1);
    this.renderer.setMenuSelection(this.menuSelection);
  }

  menuSelect() {
    if (this.menuSelection === 0) {
      this.startSoloMatch();
    } else if (this.menuSelection === 1) {
      this.startVersusMatch();
    } else if (this.menuSelection === 2) {
      this.goToHowTo();
    }
  }

  pauseMenuUp() {
    this.pauseMenuSelection = Math.max(0, this.pauseMenuSelection - 1);
    this.renderer.setPauseMenuSelection(this.pauseMenuSelection);
  }

  pauseMenuDown() {
    this.pauseMenuSelection = Math.min(2, this.pauseMenuSelection + 1);
    this.renderer.setPauseMenuSelection(this.pauseMenuSelection);
  }

  pauseMenuSelect() {
    if (this.pauseMenuSelection === 0) {
      this.resumeGame();
    } else if (this.pauseMenuSelection === 1) {
      this.restartMatch();
    } else if (this.pauseMenuSelection === 2) {
      this.goToTitle();
    }
  }

  matchOverMenuUp() {
    this.matchOverMenuSelection = Math.max(0, this.matchOverMenuSelection - 1);
    this.renderer.setMatchOverMenuSelection(this.matchOverMenuSelection);
  }

  matchOverMenuDown() {
    this.matchOverMenuSelection = Math.min(1, this.matchOverMenuSelection + 1);
    this.renderer.setMatchOverMenuSelection(this.matchOverMenuSelection);
  }

  matchOverMenuSelect() {
    if (this.matchOverMenuSelection === 0) {
      this.restartMatch();
    } else {
      this.goToTitle();
    }
  }

  startSoloMatch() {
    this.menuSelection = 0;
    this.aiControlled = true;
    this.ai.setEnabled(true);
    this.physics.startMatch('solo');
    this.physics.setAutoStep(true);
  }

  startVersusMatch() {
    this.menuSelection = 0;
    this.aiControlled = false;
    this.ai.setEnabled(false);
    this.physics.startMatch('versus');
    this.physics.setAutoStep(true);
  }

  goToTitle() {
    this.menuSelection = 0;
    this.pauseMenuSelection = 0;
    this.matchOverMenuSelection = 0;
    this.renderer.setMenuSelection(0);
    this.physics.goToTitle();
    this.physics.setAutoStep(false);
  }

  goToHowTo() {
    this.physics.goToHowTo();
  }

  pauseGame() {
    this.pauseMenuSelection = 0;
    this.physics.pause();
  }

  resumeGame() {
    this.physics.resume();
  }

  restartMatch() {
    const state = this.physics.getState();
    this.physics.startMatch(state.mode);
    this.pauseMenuSelection = 0;
    this.matchOverMenuSelection = 0;
  }

  toggleMute() {
    this.physics.toggleMute();
    this.audio.setMuted(this.physics.getState().muted);
  }

  // Debug API
  getDebugAPI() {
    return {
      version: 1 as const,
      reset: (options?: { seed?: number }) => {
        this.physics.reset(options);
        this.aiControlled = false;
        this.ai.setEnabled(false);
      },
      step: (ticks: number) => {
        this.physics.step(ticks);
      },
      setAutoStep: (enabled: boolean) => {
        this.physics.setAutoStep(enabled);
      },
      snapshot: () => this.physics.snapshot(),
      startMatch: (mode: 'solo' | 'versus') => {
        this.physics.startMatch(mode);
        this.aiControlled = mode === 'solo';
        this.ai.setEnabled(mode === 'solo');
      },
      serve: () => {
        this.physics.serve();
      },
      setScore: (p1: number, p2: number) => {
        this.physics.setScore(p1, p2);
      },
      setPaddle: (side: 'left' | 'right', state: any) => {
        this.physics.setPaddle(side, state);
      },
      setBall: (index: number, state: any) => {
        this.physics.setBall(index, state);
      },
      setAiControl: (enabled: boolean) => {
        this.aiControlled = enabled;
        this.ai.setEnabled(enabled);
      },
      keyDown: (code: string) => this.input.keyDown(code),
      keyUp: (code: string) => this.input.keyUp(code),
      press: (code: string) => this.input.press(code),
    };
  }
}

// Create and attach the game to window
const game = new Game();
(window as any).__carom = game.getDebugAPI();
