import { Physics } from './physics';
import { Game } from './game';

export class InputManager {
  private heldKeys: Set<string> = new Set();
  private game: Game;

  constructor(game: Game) {
    this.game = game;
    this.setupKeyHandlers();
  }

  private setupKeyHandlers() {
    window.addEventListener('keydown', (e) => {
      this.heldKeys.add(e.code);
      this.handleKeyDown(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.heldKeys.delete(e.code);
      this.handleKeyUp(e.code);
    });
  }

  private handleKeyDown(code: string) {
    const state = this.game.physics.getState();

    if (code === 'KeyM') {
      this.game.toggleMute();
      return;
    }

    if (code === 'Backquote') {
      this.game.renderer.toggleDebugOverlay();
      return;
    }

    if (state.screen === 'title') {
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.game.menuUp();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.game.menuDown();
      } else if (code === 'Enter' || code === 'Space') {
        this.game.menuSelect();
      }
    } else if (state.screen === 'howto') {
      if (code === 'Escape' || code === 'Enter' || code === 'Space') {
        this.game.goToTitle();
      }
    } else if (state.screen === 'countdown' || state.screen === 'playing') {
      if (state.mode === 'solo') {
        if (code === 'KeyW' || code === 'ArrowUp') {
          this.game.physics.movePaddleUp('left');
        } else if (code === 'KeyS' || code === 'ArrowDown') {
          this.game.physics.movePaddleDown('left');
        }
      } else if (state.mode === 'versus') {
        if (code === 'KeyW') {
          this.game.physics.movePaddleUp('left');
        } else if (code === 'KeyS') {
          this.game.physics.movePaddleDown('left');
        } else if (code === 'ArrowUp') {
          this.game.physics.movePaddleUp('right');
        } else if (code === 'ArrowDown') {
          this.game.physics.movePaddleDown('right');
        }
      }

      if (code === 'KeyP' || code === 'Escape') {
        this.game.pauseGame();
      }
    } else if (state.screen === 'paused') {
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.game.pauseMenuUp();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.game.pauseMenuDown();
      } else if (code === 'Enter' || code === 'Space') {
        this.game.pauseMenuSelect();
      } else if (code === 'Escape') {
        this.game.resumeGame();
      }
    } else if (state.screen === 'matchover') {
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.game.matchOverMenuUp();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.game.matchOverMenuDown();
      } else if (code === 'Enter' || code === 'Space') {
        this.game.matchOverMenuSelect();
      }
    }
  }

  private handleKeyUp(code: string) {
    const state = this.game.physics.getState();

    if (state.screen === 'countdown' || state.screen === 'playing') {
      if (state.mode === 'solo') {
        if (code === 'KeyW' || code === 'ArrowUp' || code === 'KeyS' || code === 'ArrowDown') {
          this.game.physics.stopPaddle('left');
        }
      } else if (state.mode === 'versus') {
        if (code === 'KeyW' || code === 'KeyS') {
          this.game.physics.stopPaddle('left');
        } else if (code === 'ArrowUp' || code === 'ArrowDown') {
          this.game.physics.stopPaddle('right');
        }
      }
    }
  }

  isKeyHeld(code: string): boolean {
    return this.heldKeys.has(code);
  }

  // Debug API methods
  keyDown(code: string) {
    this.heldKeys.add(code);
    this.handleKeyDown(code);
  }

  keyUp(code: string) {
    this.heldKeys.delete(code);
    this.handleKeyUp(code);
  }

  press(code: string) {
    this.keyDown(code);
    this.keyUp(code);
  }
}
