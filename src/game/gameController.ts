import { GameLogic } from './gameLogic';
import { LevelLogic } from './levelLogic';
import {
  BackgroundStyle,
  GameDifficulty,
  GameLevel,
  GameScreen,
  GameState,
  PlayerColor,
  Point,
  Rect,
  ShipType,
  createInitialGameState,
  createPlayer,
  getMaxHealthForDifficulty,
  rectContains,
} from './types';

export class GameController {
  private readonly state: GameState = createInitialGameState();
  private readonly logic: GameLogic;
  private readonly levelLogic = new LevelLogic();
  private readonly width: number;
  private readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.logic = new GameLogic(width, height);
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

  getInteractiveRects(): Rect[] {
    const s = this.state.currentScreen;
    if (s === GameScreen.Menu) {
      const { startButton, customButton, closeButton } = this.getThreeButtonLayout();
      return [startButton, customButton, closeButton];
    }
    if (s === GameScreen.LevelSelection) {
      const { levelButtons, backButton } = this.getLevelSelectionLayout();
      return [...levelButtons, backButton];
    }
    if (s === GameScreen.Customization) {
      const { rows, backButton } = this.getCustomizationLayout();
      return [...rows.flatMap((r) => [r.left, r.right]), backButton];
    }
    if (s === GameScreen.Pause || s === GameScreen.LevelComplete || s === GameScreen.GameOverScreen) {
      const { startButton, customButton, closeButton } = this.getThreeButtonLayout();
      return [startButton, customButton, closeButton];
    }
    return [];
  }

  getThreeButtonLayout(): { startButton: Rect; customButton: Rect; closeButton: Rect } {
    const buttonWidth = 240;
    const buttonHeight = 60;
    const spacing = 20;
    const totalHeight = 3 * buttonHeight + 2 * spacing;
    const startY = Math.trunc(this.height / 2 - totalHeight / 2);
    const x = Math.trunc(this.width / 2 - buttonWidth / 2);

    return {
      startButton: { x, y: startY, width: buttonWidth, height: buttonHeight },
      customButton: { x, y: startY + buttonHeight + spacing, width: buttonWidth, height: buttonHeight },
      closeButton: { x, y: startY + 2 * (buttonHeight + spacing), width: buttonWidth, height: buttonHeight },
    };
  }

  getLevelSelectionLayout(): { levelButtons: Rect[]; backButton: Rect } {
    const buttonWidth = 240;
    const buttonHeight = 60;
    const spacing = 20;
    const cols = 3;
    const totalLevels = 15;
    const rows = Math.ceil(totalLevels / cols);

    const startX = Math.trunc(this.width / 2 - (cols * buttonWidth + (cols - 1) * spacing) / 2);
    const startY = 150;

    const levelButtons: Rect[] = [];
    for (let i = 0; i < totalLevels; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      levelButtons.push({
        x: startX + col * (buttonWidth + spacing),
        y: startY + row * (buttonHeight + spacing),
        width: buttonWidth,
        height: buttonHeight,
      });
    }

    const backButtonY = startY + rows * (buttonHeight + spacing) + 20;
    const backButton: Rect = {
      x: Math.trunc(this.width / 2 - 240 / 2),
      y: backButtonY,
      width: 240,
      height: 60,
    };

    return { levelButtons, backButton };
  }

  getCustomizationLayout(): {
    rows: Array<{ y: number; left: Rect; right: Rect }>;
    backButton: Rect;
    labelX: number;
    valueX: number;
  } {
    const labelX = Math.trunc(this.width / 2 - 450);
    const leftX = Math.trunc(this.width / 2 + 100);
    const rightX = Math.trunc(this.width / 2 + 400);
    const valueX = Math.trunc(this.width / 2 + 150);
    const btnSize = 40;

    const rows = [0, 1, 2, 3].map((idx) => {
      const y = 150 + idx * 60;
      return {
        y,
        left: { x: leftX, y, width: btnSize, height: btnSize },
        right: { x: rightX, y, width: btnSize, height: btnSize },
      };
    });

    const backButton: Rect = {
      x: Math.trunc(this.width / 2 - 240 / 2),
      y: this.height - 100,
      width: 240,
      height: 60,
    };

    return { rows, backButton, labelX, valueX };
  }

  handleMenuClick(mousePos: Point): void {
    const screen = this.state.currentScreen;

    if (screen === GameScreen.Menu) {
      this.handleMainMenuClick(mousePos);
    } else if (screen === GameScreen.LevelSelection) {
      this.handleLevelSelectionClick(mousePos);
    } else if (screen === GameScreen.Pause) {
      this.handlePauseMenuClick(mousePos);
    } else if (screen === GameScreen.LevelComplete) {
      this.handleLevelCompleteClick(mousePos);
    } else if (screen === GameScreen.GameOverScreen) {
      this.handleGameOverClick(mousePos);
    } else if (screen === GameScreen.Customization) {
      this.handleCustomizationClick(mousePos);
    }
  }

  private handleMainMenuClick(mousePos: Point): void {
    const { startButton, customButton, closeButton } = this.getThreeButtonLayout();

    if (rectContains(startButton, mousePos)) {
      this.state.currentScreen = GameScreen.LevelSelection;
    } else if (rectContains(customButton, mousePos)) {
      this.state.currentScreen = GameScreen.Customization;
    } else if (rectContains(closeButton, mousePos)) {
      this.state.exitNoticeTimer = 2.5;
    }
  }

  private handleLevelSelectionClick(mousePos: Point): void {
    const { levelButtons, backButton } = this.getLevelSelectionLayout();

    for (let i = 0; i < levelButtons.length; i++) {
      if (rectContains(levelButtons[i], mousePos)) {
        this.state.currentLevel = (i + 1) as GameLevel;
        this.state.currentScreen = GameScreen.Playing;
        this.resetGameState();
        return;
      }
    }

    if (rectContains(backButton, mousePos)) {
      this.state.currentScreen = GameScreen.Menu;
    }
  }

  private handleCustomizationClick(mousePos: Point): void {
    const { rows, backButton } = this.getCustomizationLayout();

    // Row 0: Difficulty
    if (rectContains(rows[0].left, mousePos)) {
      const currentDifficulty = this.state.levelDifficulties[this.state.currentLevel];
      const newDifficulty = ((currentDifficulty + 3) % 4) as GameDifficulty;
      this.state.levelDifficulties[this.state.currentLevel] = newDifficulty;
      this.state.player.health = getMaxHealthForDifficulty(newDifficulty);
    } else if (rectContains(rows[0].right, mousePos)) {
      const currentDifficulty = this.state.levelDifficulties[this.state.currentLevel];
      const newDifficulty = ((currentDifficulty + 1) % 4) as GameDifficulty;
      this.state.levelDifficulties[this.state.currentLevel] = newDifficulty;
      this.state.player.health = getMaxHealthForDifficulty(newDifficulty);
    }

    // Row 1: Ship Type
    if (rectContains(rows[1].left, mousePos) || rectContains(rows[1].right, mousePos)) {
      this.state.selectedShipType = ((this.state.selectedShipType + 1) % 2) as ShipType;
      this.state.player.speed = this.state.selectedShipType === ShipType.Transport ? 8 : 6;
    }

    // Row 2: Ship Color
    if (rectContains(rows[2].left, mousePos)) {
      this.state.selectedColor = ((this.state.selectedColor + 3) % 4) as PlayerColor;
    } else if (rectContains(rows[2].right, mousePos)) {
      this.state.selectedColor = ((this.state.selectedColor + 1) % 4) as PlayerColor;
    }

    // Row 3: Background Style
    if (rectContains(rows[3].left, mousePos)) {
      this.state.selectedBackground = ((this.state.selectedBackground + 4) % 5) as BackgroundStyle;
    } else if (rectContains(rows[3].right, mousePos)) {
      this.state.selectedBackground = ((this.state.selectedBackground + 1) % 5) as BackgroundStyle;
    }

    if (rectContains(backButton, mousePos)) {
      this.state.currentScreen = GameScreen.Menu;
    }
  }

  private handlePauseMenuClick(mousePos: Point): void {
    const { startButton: resume, customButton: menu, closeButton: restart } =
      this.getThreeButtonLayout();

    if (rectContains(resume, mousePos)) {
      this.state.currentScreen = GameScreen.Playing;
    } else if (rectContains(menu, mousePos)) {
      this.state.currentScreen = GameScreen.Menu;
    } else if (rectContains(restart, mousePos)) {
      this.state.currentScreen = GameScreen.Playing;
      this.resetGameState();
    }
  }

  private handleLevelCompleteClick(mousePos: Point): void {
    const { startButton: menu, customButton: restart, closeButton: next } =
      this.getThreeButtonLayout();

    if (rectContains(menu, mousePos)) {
      this.state.currentScreen = GameScreen.Menu;
    } else if (rectContains(restart, mousePos)) {
      this.state.currentScreen = GameScreen.Playing;
      this.resetGameState();
    } else if (rectContains(next, mousePos)) {
      if (this.state.currentLevel < GameLevel.Survival) {
        this.state.currentLevel = (this.state.currentLevel + 1) as GameLevel;
        this.state.currentScreen = GameScreen.Playing;
        this.resetGameState();
      } else {
        this.state.currentScreen = GameScreen.Menu;
      }
    }
  }

  private handleGameOverClick(mousePos: Point): void {
    const { startButton: menu, customButton: settings, closeButton: restart } =
      this.getThreeButtonLayout();

    if (rectContains(menu, mousePos)) {
      this.state.currentScreen = GameScreen.Menu;
    } else if (rectContains(settings, mousePos)) {
      this.state.currentScreen = GameScreen.Customization;
    } else if (rectContains(restart, mousePos)) {
      this.state.currentScreen = GameScreen.Playing;
      this.resetGameState();
    }
  }

  handleEscape(): void {
    if (this.state.currentScreen === GameScreen.Playing) {
      this.state.currentScreen = GameScreen.Pause;
    } else if (this.state.currentScreen === GameScreen.Pause) {
      this.state.currentScreen = GameScreen.Playing;
    }
  }

  private resetGameState(): void {
    this.state.player = createPlayer();
    this.state.debris = [];
    this.state.score = 0;
    this.state.collectedMetal = 0;
    this.state.collectedGold = 0;
    this.state.collectedDiamond = 0;
    this.state.totalResourcesCollected = 0;
    this.state.resourceScore = 0;
    this.state.isGameOver = false;
    this.state.isLevelComplete = false;

    const maxHealth = getMaxHealthForDifficulty(
      this.state.levelDifficulties[this.state.currentLevel]
    );

    this.state.player.health = maxHealth;
    this.state.player.speed = this.state.selectedShipType === ShipType.Transport ? 8 : 6;
    this.state.player.position = {
      x: Math.trunc(this.width / 2 - this.state.player.size / 2),
      y: Math.trunc(this.height / 2 - this.state.player.size / 2),
    };

    this.levelLogic.setLevelRequirements(this.state);
    this.logic.ensurePlayerSafePosition(this.state);
  }
}
