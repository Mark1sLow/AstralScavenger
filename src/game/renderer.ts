import { GameAssets, isImageReady } from './assets';
import { GameController } from './gameController';
import { LevelLogic } from './levelLogic';
import {
  BackgroundStyle,
  DebrisType,
  GameDifficulty,
  GameLevel,
  GameScreen,
  GameState,
  PlayerColor,
  Point,
  Rect,
  ShipType,
  getMaxHealthForDifficulty,
  rectContains,
} from './types';

export class Renderer {
  private readonly width: number;
  private readonly height: number;
  private readonly assets: GameAssets;
  private readonly levelLogic = new LevelLogic();

  constructor(width: number, height: number, assets: GameAssets) {
    this.width = width;
    this.height = height;
    this.assets = assets;
  }

  render(
    ctx: CanvasRenderingContext2D,
    controller: GameController,
    hoverPos: Point | null
  ): void {
    const state = controller.getGameState();

    switch (state.currentScreen) {
      case GameScreen.Menu:
        this.renderMenu(ctx, controller, state, hoverPos);
        break;
      case GameScreen.LevelSelection:
        this.renderLevelSelectionMenu(ctx, controller, state, hoverPos);
        break;
      case GameScreen.Playing:
        this.renderGame(ctx, state);
        break;
      case GameScreen.Pause:
        this.renderGame(ctx, state);
        this.renderPauseMenu(ctx, controller, hoverPos);
        break;
      case GameScreen.LevelComplete:
        this.renderGame(ctx, state);
        this.renderLevelCompleteMenu(ctx, controller, hoverPos);
        break;
      case GameScreen.GameOverScreen:
        this.renderGame(ctx, state);
        this.renderGameOverMenu(ctx, controller, state, hoverPos);
        break;
      case GameScreen.Customization:
        this.renderCustomizationMenu(ctx, controller, state, hoverPos);
        break;
    }
  }

  private renderMenu(
    ctx: CanvasRenderingContext2D,
    controller: GameController,
    state: GameState,
    hoverPos: Point | null
  ): void {
    this.drawBackground(ctx, state.selectedBackground);

    ctx.save();
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('ASTRAL SCAVENGER', this.width / 2, 130);
    ctx.restore();

    const { startButton, customButton, closeButton } = controller.getThreeButtonLayout();
    this.drawButton(ctx, startButton, 'НАЧАТЬ ИГРУ', hoverPos);
    this.drawButton(ctx, customButton, 'НАСТРОЙКИ', hoverPos);
    this.drawButton(ctx, closeButton, 'ВЫЙТИ', hoverPos);

    if (state.exitNoticeTimer > 0) {
      ctx.save();
      ctx.font = '16px Arial, sans-serif';
      ctx.fillStyle = '#FACC15';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        'Для выхода из игры закройте вкладку браузера',
        this.width / 2,
        closeButton.y + closeButton.height + 24
      );
      ctx.restore();
    }
  }

  private renderLevelSelectionMenu(
    ctx: CanvasRenderingContext2D,
    controller: GameController,
    state: GameState,
    hoverPos: Point | null
  ): void {
    this.drawBackground(ctx, state.selectedBackground);

    ctx.save();
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('ВЫБЕРИТЕ УРОВЕНЬ', this.width / 2, 60);
    ctx.restore();

    const { levelButtons, backButton } = controller.getLevelSelectionLayout();
    for (let i = 0; i < levelButtons.length; i++) {
      this.drawButton(ctx, levelButtons[i], `УРОВЕНЬ ${i + 1}`, hoverPos);
    }
    this.drawButton(ctx, backButton, 'НАЗАД', hoverPos);
  }

  private renderPauseMenu(
    ctx: CanvasRenderingContext2D,
    controller: GameController,
    hoverPos: Point | null
  ): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.font = 'bold 36px Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('ПАУЗА', this.width / 2, this.height / 2 - 200);
    ctx.restore();

    const { startButton, customButton, closeButton } = controller.getThreeButtonLayout();
    this.drawButton(ctx, startButton, 'ПРОДОЛЖИТЬ', hoverPos);
    this.drawButton(ctx, customButton, 'ГЛАВНОЕ МЕНЮ', hoverPos);
    this.drawButton(ctx, closeButton, 'ПЕРЕЗАПУСТИТЬ', hoverPos);
  }

  private renderLevelCompleteMenu(
    ctx: CanvasRenderingContext2D,
    controller: GameController,
    hoverPos: Point | null
  ): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.font = 'bold 36px Arial, sans-serif';
    ctx.fillStyle = '#FFFF00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('УРОВЕНЬ ПРОЙДЕН!', this.width / 2, this.height / 2 - 200);
    ctx.restore();

    const { startButton, customButton, closeButton } = controller.getThreeButtonLayout();
    this.drawButton(ctx, startButton, 'ГЛАВНОЕ МЕНЮ', hoverPos);
    this.drawButton(ctx, customButton, 'ПЕРЕЗАПУСТИТЬ', hoverPos);
    this.drawButton(ctx, closeButton, 'СЛЕДУЮЩИЙ УРОВЕНЬ', hoverPos);
  }

  private renderGameOverMenu(
    ctx: CanvasRenderingContext2D,
    controller: GameController,
    state: GameState,
    hoverPos: Point | null
  ): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, this.width, this.height);

    const text = state.timeLeft <= 0 ? 'ТОПЛИВО ЗАКОНЧИЛОСЬ!' : 'УРОВЕНЬ НЕ ПРОЙДЕН!';

    ctx.save();
    ctx.font = 'bold 36px Arial, sans-serif';
    ctx.fillStyle = '#FF0000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(text, this.width / 2, this.height / 2 - 200);
    ctx.restore();

    const { startButton, customButton, closeButton } = controller.getThreeButtonLayout();
    this.drawButton(ctx, startButton, 'ГЛАВНОЕ МЕНЮ', hoverPos);
    this.drawButton(ctx, customButton, 'НАСТРОЙКИ', hoverPos);
    this.drawButton(ctx, closeButton, 'ПЕРЕЗАПУСТИТЬ', hoverPos);
  }

  private renderGame(ctx: CanvasRenderingContext2D, state: GameState): void {
    let isDarkLevel = false;

    if (state.currentLevel === GameLevel.Survival) {
      if (state.elapsedTime >= 200) {
        isDarkLevel = true;
      }
    } else if (
      state.currentLevel === GameLevel.DarkZone ||
      state.currentLevel === GameLevel.DarkStatic ||
      state.currentLevel === GameLevel.DarkInverted ||
      state.currentLevel === GameLevel.RichHuntPlusDark
    ) {
      isDarkLevel = true;
    }

    if (isDarkLevel) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      this.drawBackground(ctx, state.selectedBackground);
    }

    if (isDarkLevel) {
      const lightRadius = Math.trunc(state.player.size * 4 * 1.25);
      const lightX = state.player.position.x + state.player.size / 2;
      const lightY = state.player.position.y + state.player.size / 2;

      const grad = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, lightRadius);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lightX, lightY, lightRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw player
    const p = state.player;
    const playerImg = this.assets.ships[`${state.selectedShipType}_${state.selectedColor}`];
    if (isImageReady(playerImg)) {
      ctx.save();
      ctx.translate(p.position.x + p.size / 2, p.position.y + p.size / 2);
      ctx.rotate(p.currentRotation);
      ctx.drawImage(playerImg, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(
        p.position.x + p.size / 2,
        p.position.y + p.size / 2,
        p.size / 2,
        p.size / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Draw debris
    for (const d of state.debris) {
      if (!d.isActive) continue;

      const texture = d.isCollectible
        ? this.assets.debris[d.type]
        : this.assets.debris[DebrisType.Standard];

      if (isDarkLevel) {
        const lightRadius = Math.trunc(state.player.size * 4 * 1.25);
        const dx = d.position.x + d.size / 2 - (state.player.position.x + state.player.size / 2);
        const dy = d.position.y + d.size / 2 - (state.player.position.y + state.player.size / 2);
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > lightRadius) {
          continue;
        }

        const alpha = Math.max(0.1, 1.0 - distance / lightRadius);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (isImageReady(texture)) {
          ctx.drawImage(texture, d.position.x, d.position.y, d.size, d.size);
        } else {
          ctx.fillStyle = this.getFallbackColor(d.isCollectible, d.type);
          ctx.beginPath();
          ctx.ellipse(
            d.position.x + d.size / 2,
            d.position.y + d.size / 2,
            d.size / 2,
            d.size / 2,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      if (isImageReady(texture)) {
        ctx.drawImage(texture, d.position.x, d.position.y, d.size, d.size);
      } else {
        ctx.fillStyle = this.getFallbackColor(d.isCollectible, d.type);
        ctx.beginPath();
        ctx.ellipse(
          d.position.x + d.size / 2,
          d.position.y + d.size / 2,
          d.size / 2,
          d.size / 2,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    // HUD
    const barWidth = 300;
    const barHeight = 15;
    const startX = 15;

    const maxHealth = getMaxHealthForDifficulty(state.levelDifficulties[state.currentLevel]);
    const healthPercent = Math.max(0, Math.min(1, state.player.health / maxHealth));
    this.drawProgressBar(
      ctx,
      { x: startX, y: 50, width: barWidth, height: barHeight },
      healthPercent,
      '#20B2AA',
      'ПРОЧНОСТЬ КОРАБЛЯ'
    );

    let timePercent = 0;
    const maxTimeForDisplay = 60;
    if (state.currentLevel === GameLevel.Survival) {
      timePercent = Math.max(0, Math.min(1, state.timeLeft / maxTimeForDisplay));
    } else {
      const maxTime = this.levelLogic.getTimeForLevel(state.currentLevel);
      timePercent =
        maxTime === Number.POSITIVE_INFINITY
          ? 1
          : Math.max(0, Math.min(1, state.timeLeft / maxTime));
    }

    this.drawProgressBar(
      ctx,
      { x: startX, y: 100, width: barWidth, height: barHeight },
      timePercent,
      '#FF0000',
      'ТОПЛИВО'
    );

    if (state.currentLevel === GameLevel.Survival) {
      ctx.save();
      ctx.font = '18px Arial, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`РЕСУРСЫ: ${state.resourceScore}`, startX, 145);
      ctx.restore();
    } else if (state.usesResourceGoals) {
      const metalPercent =
        state.requiredMetal === 0
          ? 1
          : Math.min(1, state.collectedMetal / state.requiredMetal);
      this.drawProgressBar(
        ctx,
        { x: startX, y: 150, width: barWidth, height: barHeight },
        metalPercent,
        '#D3D3D3',
        'МЕТАЛЛ'
      );

      const goldPercent =
        state.requiredGold === 0 ? 1 : Math.min(1, state.collectedGold / state.requiredGold);
      this.drawProgressBar(
        ctx,
        { x: startX, y: 200, width: barWidth, height: barHeight },
        goldPercent,
        '#FFD700',
        'ЗОЛОТО'
      );

      if (state.requiredDiamond > 0) {
        const diamondPercent = Math.min(1, state.collectedDiamond / state.requiredDiamond);
        this.drawProgressBar(
          ctx,
          { x: startX, y: 250, width: barWidth, height: barHeight },
          diamondPercent,
          '#00FFFF',
          'АЛМАЗЫ'
        );
      }
    } else {
      const required = this.levelLogic.getRequiredScoreForLevel(state.currentLevel);
      const scorePercent = required > 0 ? Math.min(1, state.score / required) : 0;
      this.drawProgressBar(
        ctx,
        { x: startX, y: 150, width: barWidth, height: barHeight },
        scorePercent,
        '#800080',
        'ОСТАЛОСЬ СОБРАТЬ'
      );
    }
  }

  private renderCustomizationMenu(
    ctx: CanvasRenderingContext2D,
    controller: GameController,
    state: GameState,
    hoverPos: Point | null
  ): void {
    this.drawBackground(ctx, state.selectedBackground);

    ctx.save();
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('НАСТРОЙКИ', this.width / 2, 60);
    ctx.restore();

    const { rows, backButton, labelX, valueX } = controller.getCustomizationLayout();

    const diffStr = (() => {
      switch (state.levelDifficulties[state.currentLevel]) {
        case GameDifficulty.Easy:
          return 'EASY';
        case GameDifficulty.Normal:
          return 'NORMAL';
        case GameDifficulty.Hard:
          return 'HARD';
        case GameDifficulty.Extreme:
          return 'EXTREME';
        default:
          return 'NORMAL';
      }
    })();

    const shipStr = state.selectedShipType === ShipType.Cargo ? 'ГРУЗОВОЙ' : 'ТРАНСПОРТНЫЙ';

    const colorStr = (() => {
      switch (state.selectedColor) {
        case PlayerColor.Blue:
          return 'СИНИЙ';
        case PlayerColor.Red:
          return 'КРАСНЫЙ';
        case PlayerColor.Green:
          return 'ЗЕЛЕНЫЙ';
        default:
          return 'ОРАНЖЕВЫЙ';
      }
    })();

    const bgStr = (() => {
      switch (state.selectedBackground) {
        case BackgroundStyle.Default:
          return 'ПО УМОЛЧАНИЮ';
        case BackgroundStyle.DarkSpace:
          return 'ТЕМНЫЙ КОСМОС';
        case BackgroundStyle.MultiSpace:
          return 'МУЛЬТИ КОСМОС';
        case BackgroundStyle.PixelSpace:
          return 'ПИКСЕЛЬ КОСМОС';
        default:
          return 'ТУМАННОСТЬ';
      }
    })();

    const items = [
      { label: 'СЛОЖНОСТЬ ИГРЫ:', value: diffStr },
      { label: 'ТИП КОРАБЛЯ:', value: shipStr },
      { label: 'ЦВЕТ КОРАБЛЯ:', value: colorStr },
      { label: 'ФОН ИГРЫ:', value: bgStr },
    ];

    ctx.save();
    ctx.font = '22px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    items.forEach((item, idx) => {
      const row = rows[idx];
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(item.label, labelX, row.y + 8);

      this.drawArrowButton(ctx, row.left, true, hoverPos);
      this.drawArrowButton(ctx, row.right, false, hoverPos);

      ctx.fillStyle = '#FFFF00';
      ctx.fillText(item.value, valueX, row.y + 8);
    });
    ctx.restore();

    this.drawButton(ctx, backButton, 'НАЗАД', hoverPos);
  }

  private drawProgressBar(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    percent: number,
    barColor: string,
    text: string
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(50, 50, 50, 0.4)';
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    const fillWidth = Math.trunc(rect.width * Math.max(0, Math.min(1, percent)));
    if (fillWidth > 0) {
      ctx.fillStyle = barColor;
      ctx.fillRect(rect.x, rect.y, fillWidth, rect.height);
    }

    ctx.font = '16px Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(text, rect.x + rect.width / 2, rect.y - 5);
    ctx.restore();
  }

  private drawArrowButton(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    isLeft: boolean,
    hoverPos: Point | null
  ): void {
    const hovered = hoverPos ? rectContains(rect, hoverPos) : false;
    ctx.save();
    ctx.fillStyle = hovered ? 'rgba(140, 140, 140, 0.7)' : 'rgba(100, 100, 100, 0.5)';
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(rect.x + 10, rect.y + rect.height / 2);
      ctx.lineTo(rect.x + rect.width - 10, rect.y + 10);
      ctx.lineTo(rect.x + rect.width - 10, rect.y + rect.height - 10);
    } else {
      ctx.moveTo(rect.x + rect.width - 10, rect.y + rect.height / 2);
      ctx.lineTo(rect.x + 10, rect.y + 10);
      ctx.lineTo(rect.x + 10, rect.y + rect.height - 10);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawButton(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    text: string,
    hoverPos: Point | null
  ): void {
    const hovered = hoverPos ? rectContains(rect, hoverPos) : false;
    ctx.save();
    ctx.fillStyle = hovered ? 'rgba(140, 140, 140, 0.7)' : 'rgba(100, 100, 100, 0.5)';
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rect.x + rect.width / 2, rect.y + rect.height / 2);
    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D, style: BackgroundStyle): void {
    const img = this.assets.backgrounds[style] ?? this.assets.backgrounds[BackgroundStyle.Default];
    if (isImageReady(img)) {
      ctx.drawImage(img, 0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  private getFallbackColor(isCollectible: boolean, type: DebrisType): string {
    if (!isCollectible) return '#FF0000';
    switch (type) {
      case DebrisType.Gold:
        return '#FFD700';
      case DebrisType.Diamond:
        return '#00FFFF';
      case DebrisType.Energy:
        return '#00FF00';
      case DebrisType.Fuel:
        return '#FFA500';
      default:
        return '#808080';
    }
  }
}
