import { GameLogic } from './gameLogic';
import { LevelLogic } from './levelLogic';
import { soundEngine } from './sound';
import {
  BackgroundStyle,
  GameDifficulty,
  GameLevel,
  GameScreen,
  GameState,
  PlayerColor,
  ShipType,
  createInitialGameState,
  createPlayer,
  getMaxHealthForDifficulty,
  getShipSpeed,
} from './types';
import { SavedProgress } from './storage';

export class GameController {
  private readonly state: GameState;
  private readonly logic: GameLogic;
  private readonly levelLogic = new LevelLogic();
  private readonly width: number;
  private readonly height: number;

  constructor(
    width: number,
    height: number,
    initialProgress: SavedProgress,
    onRunEnd?: (completed: boolean) => void
  ) {
    this.width = width;
    this.height = height;
    this.state = createInitialGameState(width, height);
    this.state.selectedColor = initialProgress.selectedColor;
    this.state.selectedShipType = initialProgress.selectedShipType;
    this.state.selectedBackground = initialProgress.selectedBackground;
    this.state.globalDifficulty = initialProgress.difficulty;
    this.state.language = initialProgress.language;
    this.state.screenShake = initialProgress.screenShake;
    this.state.particlesEnabled = initialProgress.particlesEnabled;
    this.state.floatingTextEnabled = initialProgress.floatingTextEnabled;
    this.logic = new GameLogic(width, height, onRunEnd);
  }

  update(): void {
    this.logic.update(this.state);
  }

  updateWithDirection(dx: number, dy: number): void {
    if (this.state.currentScreen === GameScreen.Playing) {
      this.logic.setPlayerDirectionAndMove(this.state, dx, dy);
    }
    this.logic.update(this.state);
  }

  getGameState(): GameState {
    return this.state;
  }

  getLevelLogic(): LevelLogic {
    return this.levelLogic;
  }

  setScreen(screen: GameScreen): void {
    soundEngine.playClick();
    this.state.currentScreen = screen;
  }

  startLevel(level: GameLevel): void {
    soundEngine.playClick();
    this.state.currentLevel = level;
    this.state.currentScreen = GameScreen.Playing;
    this.resetGameState();
  }

  restartLevel(): void {
    soundEngine.playClick();
    this.state.currentScreen = GameScreen.Playing;
    this.resetGameState();
  }

  nextLevel(): void {
    soundEngine.playClick();
    if (this.state.currentLevel < GameLevel.Survival) {
      this.state.currentLevel = (this.state.currentLevel + 1) as GameLevel;
      this.state.currentScreen = GameScreen.Playing;
      this.resetGameState();
    } else {
      this.state.currentScreen = GameScreen.LevelSelection;
    }
  }

  resumeGame(): void {
    soundEngine.playClick();
    if (this.state.currentScreen === GameScreen.Pause) {
      this.state.currentScreen = GameScreen.Playing;
    }
  }

  pauseGame(): void {
    soundEngine.playClick();
    if (this.state.currentScreen === GameScreen.Playing) {
      this.state.currentScreen = GameScreen.Pause;
    }
  }

  setDifficulty(difficulty: GameDifficulty): void {
    soundEngine.playClick();
    this.state.globalDifficulty = difficulty;
    this.state.levelDifficulties[this.state.currentLevel] = difficulty;
    this.state.player.health = getMaxHealthForDifficulty(difficulty);
  }

  setShipType(type: ShipType): void {
    soundEngine.playClick();
    this.state.selectedShipType = type;
    this.state.player.speed = getShipSpeed(type);
  }

  setPlayerColor(color: PlayerColor): void {
    soundEngine.playClick();
    this.state.selectedColor = color;
  }

  setBackgroundStyle(style: BackgroundStyle): void {
    soundEngine.playClick();
    this.state.selectedBackground = style;
  }

  setLanguage(lang: 'ru' | 'en'): void {
    soundEngine.playClick();
    this.state.language = lang;
  }

  setScreenShake(enabled: boolean): void {
    soundEngine.playClick();
    this.state.screenShake = enabled;
    if (!enabled) this.state.shakeTimer = 0;
  }

  setParticlesEnabled(enabled: boolean): void {
    soundEngine.playClick();
    this.state.particlesEnabled = enabled;
    if (!enabled) this.state.particles = [];
  }

  setFloatingTextEnabled(enabled: boolean): void {
    soundEngine.playClick();
    this.state.floatingTextEnabled = enabled;
    if (!enabled) this.state.floatingTexts = [];
  }

  advanceTutorialIntro(): void {
    soundEngine.playClick();
    if (this.state.tutorialIntroStep === 'debris') {
      this.state.tutorialIntroStep = 'controls';
    } else if (this.state.tutorialIntroStep === 'controls') {
      this.state.tutorialIntroStep = 'none';
    }
  }

  dismissIntroAlert(): void {
    soundEngine.playClick();
    this.state.introAlert = 'none';
  }

  handleEscape(): void {
    if (this.state.currentScreen === GameScreen.Playing) {
      if (
        (this.state.currentLevel === GameLevel.Tutorial && this.state.tutorialIntroStep !== 'none') ||
        this.state.introAlert !== 'none'
      ) {
        return;
      }
      this.pauseGame();
    } else if (this.state.currentScreen === GameScreen.Pause) {
      this.resumeGame();
    }
  }

  private resetGameState(): void {
    this.state.player = createPlayer();
    this.state.debris = [];
    this.state.particles = [];
    this.state.floatingTexts = [];
    this.state.shakeTimer = 0;
    this.state.damageFlashTimer = 0;
    this.state.invulnerableTimer = 0;
    this.state.score = 0;
    this.state.collectedMetal = 0;
    this.state.collectedGold = 0;
    this.state.collectedDiamond = 0;
    this.state.totalResourcesCollected = 0;
    this.state.resourceScore = 0;
    this.state.isGameOver = false;
    this.state.isLevelComplete = false;
    this.state.gameOverReason = null;

    this.state.tutorialIntroStep =
      this.state.currentLevel === GameLevel.Tutorial ? 'debris' : 'none';
    this.state.tutorialStage = 1;
    this.state.tutorialMoveProgress = 0;
    this.state.tutorialStage2Resources = 0;
    this.state.tutorialStage3Fuel = 0;
    this.state.tutorialStage4Diamond = 0;

    const maxHealth = getMaxHealthForDifficulty(this.state.globalDifficulty);
    this.state.player.health = maxHealth;
    this.state.player.speed = getShipSpeed(this.state.selectedShipType);
    this.state.player.position = {
      x: Math.trunc(this.width / 2 - this.state.player.size / 2),
      y: Math.trunc(this.height / 2 - this.state.player.size / 2),
    };

    this.levelLogic.setLevelRequirements(this.state);
    this.logic.ensurePlayerSafePosition(this.state);
  }
}
