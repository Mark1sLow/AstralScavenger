import { LevelLogic } from './levelLogic';
import { PlayerLogic } from './playerLogic';
import {
  DebrisType,
  GameLevel,
  GameScreen,
  GameState,
  Rect,
  getMaxHealthForDifficulty,
  rectsIntersect,
  updateDebrisHitbox,
  updatePlayerHitbox,
} from './types';

function randInt(minInclusive: number, maxExclusive: number): number {
  return Math.floor(Math.random() * (maxExclusive - minInclusive)) + minInclusive;
}

export class GameLogic {
  private readonly levelLogic = new LevelLogic();
  private readonly playerLogic = new PlayerLogic();
  private readonly width: number;
  private readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  update(state: GameState): void {
    if (state.exitNoticeTimer > 0) {
      state.exitNoticeTimer = Math.max(0, state.exitNoticeTimer - 1 / 60);
    }

    if (
      state.currentScreen !== GameScreen.Playing ||
      state.isGameOver ||
      state.isLevelComplete
    ) {
      return;
    }

    if (state.currentLevel !== GameLevel.Survival) {
      state.timeLeft -= 1 / 60;
      if (state.timeLeft <= 0) {
        state.isGameOver = true;
        state.currentScreen = GameScreen.GameOverScreen;
        return;
      }
    } else {
      state.elapsedTime += 1 / 60;
      state.timeLeft -= 1 / 60;
      if (state.timeLeft <= 0) {
        state.isGameOver = true;
        state.currentScreen = GameScreen.GameOverScreen;
        return;
      }
    }

    for (const d of state.debris) {
      if (!d.isActive || d.isStatic) continue;
      d.position = {
        x: d.position.x + d.velocity.x,
        y: d.position.y + d.velocity.y,
      };
      if (
        d.position.x < -d.size ||
        d.position.x > this.width ||
        d.position.y < -d.size ||
        d.position.y > this.height
      ) {
        d.isActive = false;
      }
    }
    state.debris = state.debris.filter((d) => d.isActive);

    updatePlayerHitbox(state.player);
    for (const d of state.debris) {
      updateDebrisHitbox(d);
    }

    this.checkCollisions(state);
    this.levelLogic.generateDebrisForLevel(state, this.width, this.height);

    if (this.levelLogic.isLevelComplete(state)) {
      state.isLevelComplete = true;
      state.currentScreen = GameScreen.LevelComplete;
    }

    this.playerLogic.updatePlayerRotation(state.player);
  }

  private checkCollisions(state: GameState): void {
    const playerRect: Rect = {
      x: state.player.position.x,
      y: state.player.position.y,
      width: state.player.size,
      height: state.player.size,
    };

    for (const d of state.debris) {
      if (!d.isActive) continue;
      const debrisRect: Rect = {
        x: d.position.x,
        y: d.position.y,
        width: d.size,
        height: d.size,
      };

      if (rectsIntersect(playerRect, debrisRect)) {
        if (d.isCollectible) {
          if (state.currentLevel === GameLevel.Survival) {
            switch (d.type) {
              case DebrisType.Metal:
                state.totalResourcesCollected++;
                state.resourceScore += 10;
                state.score += 10;
                break;
              case DebrisType.Gold:
                state.totalResourcesCollected++;
                state.resourceScore += 15;
                state.score += 15;
                break;
              case DebrisType.Diamond:
                state.totalResourcesCollected++;
                state.resourceScore += 20;
                state.score += 20;
                break;
              case DebrisType.Fuel:
                state.timeLeft = Math.min(60, state.timeLeft + 30);
                break;
              case DebrisType.Energy: {
                const maxHealth = getMaxHealthForDifficulty(
                  state.levelDifficulties[state.currentLevel]
                );
                if (state.player.health < maxHealth) {
                  state.player.health++;
                }
                break;
              }
            }
          } else {
            switch (d.type) {
              case DebrisType.Metal:
                state.score += 10;
                state.collectedMetal++;
                state.totalResourcesCollected++;
                break;
              case DebrisType.Gold:
                state.score += 15;
                state.collectedGold++;
                state.totalResourcesCollected++;
                break;
              case DebrisType.Diamond:
                state.score += 20;
                state.collectedDiamond++;
                state.totalResourcesCollected++;
                break;
              case DebrisType.Energy: {
                const maxHealth = getMaxHealthForDifficulty(
                  state.levelDifficulties[state.currentLevel]
                );
                if (state.player.health < maxHealth) {
                  state.player.health++;
                }
                break;
              }
              case DebrisType.Fuel:
                state.timeLeft += 20;
                break;
            }
          }
          d.isActive = false;
        } else {
          if (
            d.isStatic &&
            (state.currentLevel === GameLevel.StaticHazards ||
              state.currentLevel === GameLevel.ResourceGoal2 ||
              state.currentLevel === GameLevel.StaticInverted ||
              state.currentLevel === GameLevel.DarkStatic ||
              state.currentLevel === GameLevel.DarkInverted ||
              state.currentLevel === GameLevel.Survival)
          ) {
            state.isGameOver = true;
            state.currentScreen = GameScreen.GameOverScreen;
            return;
          } else {
            state.player.health--;
            d.isActive = false;
            if (state.player.health <= 0) {
              state.isGameOver = true;
              state.currentScreen = GameScreen.GameOverScreen;
            }
          }
        }
      }
    }
  }

  setPlayerDirectionAndMove(state: GameState, dx: number, dy: number): void {
    const isInverted =
      state.currentLevel === GameLevel.InvertedControls ||
      state.currentLevel === GameLevel.StaticInverted ||
      state.currentLevel === GameLevel.DarkInverted ||
      (state.currentLevel === GameLevel.Survival && state.elapsedTime >= 300);

    if (isInverted) {
      if (dx !== 0 || dy !== 0) {
        state.player.targetRotation = Math.atan2(dy, dx) - Math.PI / 2;
      }
      const newX = state.player.position.x - dx * state.player.speed;
      const newY = state.player.position.y - dy * state.player.speed;

      if (newX >= 0 && newX <= this.width - state.player.size) {
        state.player.position = { x: newX, y: state.player.position.y };
      }
      if (newY >= 0 && newY <= this.height - state.player.size) {
        state.player.position = { x: state.player.position.x, y: newY };
      }
    } else {
      this.playerLogic.setPlayerDirectionAndMove(
        state.player,
        dx,
        dy,
        this.width,
        this.height,
        state.player.size
      );
    }
  }

  ensurePlayerSafePosition(state: GameState): void {
    let collision: boolean;
    let guard = 0;
    do {
      collision = false;
      guard++;
      for (const d of state.debris) {
        if (
          d.isStatic &&
          rectsIntersect(
            { x: d.position.x, y: d.position.y, width: d.size, height: d.size },
            {
              x: state.player.position.x,
              y: state.player.position.y,
              width: state.player.size,
              height: state.player.size,
            }
          )
        ) {
          state.player.position = {
            x: randInt(100, this.width - 100),
            y: randInt(100, this.height - 100),
          };
          collision = true;
          break;
        }
      }
    } while (collision && guard < 100);
  }
}
