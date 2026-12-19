import { getTranslations } from './i18n';
import {
  LevelLogic,
  MAX_SURVIVAL_STATIC_HAZARDS,
  SURVIVAL_FREEZE_INTERVAL,
} from './levelLogic';
import { PlayerLogic } from './playerLogic';
import { soundEngine } from './sound';
import {
  DebrisType,
  GameLevel,
  GameScreen,
  GameState,
  ShipType,
  getMaxHealthForDifficulty,
  rectsIntersect,
  updateDebrisHitbox,
  updatePlayerHitbox,
} from './types';

function randInt(minInclusive: number, maxExclusive: number): number {
  return Math.floor(Math.random() * (maxExclusive - minInclusive)) + minInclusive;
}

const MAX_PARTICLES = 180;

function compactInPlace<T>(items: T[], keep: (item: T) => boolean): void {
  let write = 0;
  for (let read = 0; read < items.length; read++) {
    const item = items[read];
    if (keep(item)) {
      if (write !== read) {
        items[write] = item;
      }
      write++;
    }
  }
  items.length = write;
}

export class GameLogic {
  private readonly levelLogic = new LevelLogic();
  private readonly playerLogic = new PlayerLogic();
  private readonly width: number;
  private readonly height: number;
  private readonly pickupHitbox = { x: 0, y: 0, width: 0, height: 0 };
  private onRunEnd?: (completed: boolean) => void;

  constructor(width: number, height: number, onRunEnd?: (completed: boolean) => void) {
    this.width = width;
    this.height = height;
    this.onRunEnd = onRunEnd;
  }

  update(state: GameState): void {
    const dt = 1 / 60;
    state.visualTime += dt;

    // Drift starfield gently in all screens
    for (const s of state.stars) {
      s.y += s.speed * (state.currentScreen === GameScreen.Playing ? 1.2 : 0.45);
      if (s.y > this.height) {
        s.y = -2;
        s.x = Math.random() * this.width;
      }
    }

    // Update FX timers & particles
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.damageFlashTimer > 0) state.damageFlashTimer = Math.max(0, state.damageFlashTimer - dt);
    if (state.invulnerableTimer > 0)
      state.invulnerableTimer = Math.max(0, state.invulnerableTimer - dt);

    for (const p of state.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    compactInPlace(state.particles, (p) => p.life > 0);

    for (const ft of state.floatingTexts) {
      ft.y += ft.vy;
      ft.life -= dt;
    }
    compactInPlace(state.floatingTexts, (ft) => ft.life > 0);

    if (
      state.currentScreen !== GameScreen.Playing ||
      state.isGameOver ||
      state.isLevelComplete ||
      (state.currentLevel === GameLevel.Tutorial && state.tutorialIntroStep !== 'none') ||
      state.introAlert !== 'none'
    ) {
      return;
    }

    if (state.moduleNoticeTimer > 0) {
      state.moduleNoticeTimer = Math.max(0, state.moduleNoticeTimer - dt);
      if (state.moduleNoticeTimer === 0 && state.moduleNoticeKind === 'repaired') {
        state.moduleNoticeKind = 'none';
        state.moduleNoticeText = '';
      }
    }

    if (state.currentLevel !== GameLevel.Survival) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.isGameOver = true;
        state.gameOverReason = 'fuel';
        state.currentScreen = GameScreen.GameOverScreen;
        soundEngine.playGameOver();
        this.onRunEnd?.(false);
        return;
      }
    } else {
      state.elapsedTime += dt;
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.isGameOver = true;
        state.gameOverReason = 'fuel';
        state.currentScreen = GameScreen.GameOverScreen;
        soundEngine.playGameOver();
        this.onRunEnd?.(false);
        return;
      }
    }

    // Thruster exhaust particles when player is moving
    if (
      state.particlesEnabled &&
      state.player.isMoving &&
      state.particles.length < MAX_PARTICLES &&
      Math.random() < 0.75
    ) {
      const cx = state.player.position.x + state.player.size / 2;
      const cy = state.player.position.y + state.player.size / 2;
      const backAngle = state.player.currentRotation + Math.PI / 2;
      const spread = (Math.random() - 0.5) * 0.45;
      const dist = state.player.size * 0.44;
      const speed = 1.6 + Math.random() * 1.4;
      state.particles.push({
        x: cx + Math.cos(backAngle) * dist + (Math.random() - 0.5) * 4,
        y: cy + Math.sin(backAngle) * dist + (Math.random() - 0.5) * 4,
        vx: Math.cos(backAngle + spread) * speed,
        vy: Math.sin(backAngle + spread) * speed,
        life: 0.28 + Math.random() * 0.14,
        maxLife: 0.42,
        size: 2.5 + Math.random() * 2.5,
        color: Math.random() < 0.55 ? '#38BDF8' : '#F59E0B',
        alpha: 0.85,
      });
    }

    for (const d of state.debris) {
      if (!d.isActive) continue;
      d.angle += d.spinSpeed;
      if (d.isStatic) continue;

      if (d.isFreezing) {
        d.velocity.x *= 0.94;
        d.velocity.y *= 0.94;
        if (d.velocity.x * d.velocity.x + d.velocity.y * d.velocity.y < 0.0144) {
          d.velocity.x = 0;
          d.velocity.y = 0;
          d.isFreezing = false;
          d.isStatic = true;
          d.spinSpeed = (Math.random() - 0.5) * 0.008;
          if (state.currentLevel === GameLevel.Survival) {
            this.spawnBurst(
              state,
              d.position.x + d.size / 2,
              d.position.y + d.size / 2,
              '#F59E0B',
              10
            );
          }
        }
      }

      const nextX = d.position.x + d.velocity.x;
      const nextY = d.position.y + d.velocity.y;
      if (d.isFreezing) {
        d.position.x = Math.max(24, Math.min(this.width - 24 - d.size, nextX));
        d.position.y = Math.max(84, Math.min(this.height - 24 - d.size, nextY));
      } else {
        d.position.x = nextX;
        d.position.y = nextY;
      }
      if (
        d.position.x < -d.size ||
        d.position.x > this.width ||
        d.position.y < -d.size ||
        d.position.y > this.height
      ) {
        d.isActive = false;
      }
    }
    compactInPlace(state.debris, (d) => d.isActive);

    updatePlayerHitbox(state.player);
    for (const d of state.debris) {
      updateDebrisHitbox(d);
    }

    this.checkCollisions(state);
    if (state.isGameOver) return;

    this.updateTutorialProgress(state, dt);
    this.updateSurvivalBreakdowns(state);
    this.updateSurvivalFreezingMeteors(state);

    this.levelLogic.generateDebrisForLevel(state, this.width, this.height);

    if (this.levelLogic.isLevelComplete(state)) {
      state.isLevelComplete = true;
      state.currentScreen = GameScreen.LevelComplete;
      this.spawnBurst(
        state,
        state.player.position.x + state.player.size / 2,
        state.player.position.y + state.player.size / 2,
        '#FACC15',
        26
      );
      soundEngine.playLevelComplete();
      this.onRunEnd?.(true);
    }

    this.playerLogic.updatePlayerRotation(state.player);
  }

  private updateTutorialProgress(state: GameState, dt: number): void {
    if (state.currentLevel !== GameLevel.Tutorial) return;

    const px = state.player.position.x + state.player.size / 2;
    const py = state.player.position.y + state.player.size / 2;

    if (state.tutorialStage === 1) {
      if (state.player.isMoving) {
        state.tutorialMoveProgress = Math.min(2.0, state.tutorialMoveProgress + dt);
        if (state.tutorialMoveProgress >= 2.0) {
          state.tutorialStage = 2;
          soundEngine.playStepComplete();
          this.spawnBurst(state, px, py, '#2DD4BF', 18);
          this.spawnFloatingText(state, px, py - 24, getTranslations(state.language).ftTaskDone(1), '#2DD4BF');
        }
      }
    } else if (state.tutorialStage === 2) {
      if (state.tutorialStage2Resources >= 4) {
        state.tutorialStage = 3;
        soundEngine.playStepComplete();
        this.spawnBurst(state, px, py, '#2DD4BF', 18);
        this.spawnFloatingText(state, px, py - 24, getTranslations(state.language).ftTaskDone(2), '#2DD4BF');
      }
    } else if (state.tutorialStage === 3) {
      if (state.tutorialStage3Fuel >= 1 && state.score >= 60) {
        state.tutorialStage = 4;
        soundEngine.playStepComplete();
        this.spawnBurst(state, px, py, '#2DD4BF', 18);
        this.spawnFloatingText(state, px, py - 24, getTranslations(state.language).ftTaskDone(3), '#2DD4BF');
      }
    } else if (state.tutorialStage === 4) {
      if (state.tutorialStage4Diamond >= 1 && state.score >= 100) {
        state.tutorialStage = 5;
      }
    }
  }

  private updateSurvivalBreakdowns(state: GameState): void {
    if (state.currentLevel !== GameLevel.Survival) return;
    if (state.controlsDamaged || state.lightingDamaged) return;
    if (state.elapsedTime < state.survivalNextBreakdownTime) return;

    const t = getTranslations(state.language);
    const breakLighting = Math.random() < 0.5;
    const required = Math.min(12, 8 + Math.floor(state.elapsedTime / 90) * 2);

    if (breakLighting) {
      state.lightingDamaged = true;
      state.lightingRepairProgress = 0;
      state.lightingRepairRequired = required;
      state.moduleNoticeKind = 'warning';
      state.moduleNoticeText = t.alertLightingTitle;
      state.moduleNoticeTimer = 0;
      // Gently slow already-flying meteors so player gets immediate reaction time
      for (const d of state.debris) {
        if (d.isActive && !d.isCollectible && !d.isStatic) {
          d.velocity.x *= 0.55;
          d.velocity.y *= 0.55;
        }
      }
    } else {
      state.controlsDamaged = true;
      state.controlsRepairProgress = 0;
      state.controlsRepairRequired = required;
      state.moduleNoticeKind = 'warning';
      state.moduleNoticeText = t.alertControlsTitle;
      state.moduleNoticeTimer = 0;
    }

    soundEngine.playWarning();
    state.shakeTimer = Math.max(state.shakeTimer, 0.22);
    state.shakeIntensity = Math.max(state.shakeIntensity, 5);
  }

  private updateSurvivalFreezingMeteors(state: GameState): void {
    if (state.currentLevel !== GameLevel.Survival) return;
    if (state.elapsedTime < state.survivalNextFreezeTime) return;

    const hazardCount = state.debris.filter(
      (d) => d.isActive && !d.isCollectible && (d.isStatic || d.isFreezing)
    ).length;

    if (hazardCount >= MAX_SURVIVAL_STATIC_HAZARDS) {
      state.survivalNextFreezeTime = state.elapsedTime + SURVIVAL_FREEZE_INTERVAL;
      return;
    }

    const px = state.player.position.x + state.player.size / 2;
    const py = state.player.position.y + state.player.size / 2;

    const candidates = state.debris.filter((d) => {
      if (!d.isActive || d.isCollectible || d.isStatic || d.isFreezing) return false;
      const inSafeBounds =
        d.position.x >= 90 &&
        d.position.x <= this.width - 90 - d.size &&
        d.position.y >= 110 &&
        d.position.y <= this.height - 110 - d.size;
      if (!inSafeBounds) return false;
      const dcx = d.position.x + d.size / 2;
      const dcy = d.position.y + d.size / 2;
      return Math.hypot(dcx - px, dcy - py) >= 140;
    });

    if (candidates.length === 0) {
      // Wait briefly until a moving meteor enters safe inner space
      state.survivalNextFreezeTime = state.elapsedTime + 2;
      return;
    }

    const target = candidates[randInt(0, candidates.length)];
    target.isFreezing = true;
    state.survivalNextFreezeTime = state.elapsedTime + SURVIVAL_FREEZE_INTERVAL;
    soundEngine.playWarning();
  }

  private handleResourceCollectedForRepair(state: GameState, cx: number, cy: number): void {
    const t = getTranslations(state.language);
    const repairedLabels: string[] = [];

    if (state.lightingDamaged && state.lightingRepairRequired > 0) {
      state.lightingRepairProgress++;
      if (state.lightingRepairProgress >= state.lightingRepairRequired) {
        state.lightingDamaged = false;
        state.lightingRepairProgress = 0;
        repairedLabels.push(t.ftLightingRestored);
      }
    }

    if (state.controlsDamaged && state.controlsRepairRequired > 0) {
      state.controlsRepairProgress++;
      if (state.controlsRepairProgress >= state.controlsRepairRequired) {
        state.controlsDamaged = false;
        state.controlsRepairProgress = 0;
        repairedLabels.push(t.ftControlsRestored);
      }
    }

    if (repairedLabels.length > 0) {
      soundEngine.playStepComplete();
      this.spawnBurst(state, cx, cy, '#2DD4BF', 22);
      this.spawnFloatingText(state, cx, cy - 26, repairedLabels[0], '#2DD4BF');
      if (!state.lightingDamaged && !state.controlsDamaged) {
        state.moduleNoticeKind = 'repaired';
        state.moduleNoticeText =
          repairedLabels.length > 1
            ? t.allRestoredNotice
            : repairedLabels[0] === t.ftLightingRestored
            ? t.lightingRestoredNotice
            : t.controlsRestoredNotice;
        state.moduleNoticeTimer = 3.2;
        if (state.currentLevel === GameLevel.Survival) {
          state.survivalNextBreakdownTime = state.elapsedTime + 18 + Math.random() * 8;
        }
      }
    }
  }

  private spawnBurst(
    state: GameState,
    x: number,
    y: number,
    color: string,
    count = 14
  ): void {
    if (!state.particlesEnabled) return;
    const available = MAX_PARTICLES - state.particles.length;
    if (available <= 0) return;
    const spawnCount = Math.min(count, available);
    for (let i = 0; i < spawnCount; i++) {
      const angle = (Math.PI * 2 * i) / spawnCount + (Math.random() - 0.5) * 0.4;
      const speed = 1.4 + Math.random() * 3.8;
      const maxLife = 0.35 + Math.random() * 0.25;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: maxLife,
        maxLife,
        size: 2.2 + Math.random() * 3,
        color,
        alpha: 1,
      });
    }
  }

  private spawnFloatingText(
    state: GameState,
    x: number,
    y: number,
    text: string,
    color: string
  ): void {
    if (!state.floatingTextEnabled) return;
    state.floatingTexts.push({
      x,
      y,
      vy: -0.9,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  private checkCollisions(state: GameState): void {
    const playerHitbox = state.player.hitbox;
    let pickupHitbox = playerHitbox;
    if (state.selectedShipType === ShipType.Harvester) {
      this.pickupHitbox.x = playerHitbox.x - 10;
      this.pickupHitbox.y = playerHitbox.y - 10;
      this.pickupHitbox.width = playerHitbox.width + 20;
      this.pickupHitbox.height = playerHitbox.height + 20;
      pickupHitbox = this.pickupHitbox;
    }

    for (const d of state.debris) {
      if (!d.isActive) continue;
      const debrisHitbox = d.hitbox;
      const testBox = d.isCollectible ? pickupHitbox : playerHitbox;

      if (rectsIntersect(testBox, debrisHitbox)) {
        const cx = d.position.x + d.size / 2;
        const cy = d.position.y + d.size / 2;

        if (d.isCollectible) {
          soundEngine.playCollect(d.type);

          if (state.currentLevel === GameLevel.Survival) {
            switch (d.type) {
              case DebrisType.Metal:
                state.totalResourcesCollected++;
                state.resourceScore += 10;
                state.score += 10;
                this.spawnBurst(state, cx, cy, '#CBD5E1', 12);
                this.spawnFloatingText(state, cx, cy - 10, '+10', '#E2E8F0');
                this.handleResourceCollectedForRepair(state, cx, cy);
                break;
              case DebrisType.Gold:
                state.totalResourcesCollected++;
                state.resourceScore += 15;
                state.score += 15;
                this.spawnBurst(state, cx, cy, '#FBBF24', 16);
                this.spawnFloatingText(state, cx, cy - 10, '+15', '#FDE047');
                this.handleResourceCollectedForRepair(state, cx, cy);
                break;
              case DebrisType.Diamond:
                state.totalResourcesCollected++;
                state.resourceScore += 20;
                state.score += 20;
                this.spawnBurst(state, cx, cy, '#22D3EE', 20);
                this.spawnFloatingText(state, cx, cy - 10, '+20', '#67E8F9');
                this.handleResourceCollectedForRepair(state, cx, cy);
                break;
              case DebrisType.Fuel:
                state.timeLeft = Math.min(90, state.timeLeft + 25);
                this.spawnBurst(state, cx, cy, '#FB923C', 16);
                this.spawnFloatingText(state, cx, cy - 10, getTranslations(state.language).ftFuel(25), '#FDBA74');
                break;
              case DebrisType.Energy: {
                const maxHealth = getMaxHealthForDifficulty(state.globalDifficulty);
                if (state.player.health < maxHealth) {
                  state.player.health++;
                  this.spawnFloatingText(state, cx, cy - 10, '+1 HP', '#4ADE80');
                } else {
                  this.spawnFloatingText(state, cx, cy - 10, getTranslations(state.language).ftMaxHp, '#4ADE80');
                }
                this.spawnBurst(state, cx, cy, '#4ADE80', 16);
                break;
              }
            }
          } else {
            switch (d.type) {
              case DebrisType.Metal:
                state.score += 10;
                state.collectedMetal++;
                state.totalResourcesCollected++;
                if (state.currentLevel === GameLevel.Tutorial && state.tutorialStage === 2) {
                  state.tutorialStage2Resources++;
                }
                this.spawnBurst(state, cx, cy, '#CBD5E1', 12);
                this.spawnFloatingText(state, cx, cy - 10, '+10', '#E2E8F0');
                this.handleResourceCollectedForRepair(state, cx, cy);
                break;
              case DebrisType.Gold:
                state.score += 15;
                state.collectedGold++;
                state.totalResourcesCollected++;
                if (state.currentLevel === GameLevel.Tutorial && state.tutorialStage === 2) {
                  state.tutorialStage2Resources++;
                }
                this.spawnBurst(state, cx, cy, '#FBBF24', 16);
                this.spawnFloatingText(state, cx, cy - 10, '+15', '#FDE047');
                this.handleResourceCollectedForRepair(state, cx, cy);
                break;
              case DebrisType.Diamond:
                state.score += 20;
                state.collectedDiamond++;
                state.totalResourcesCollected++;
                if (state.currentLevel === GameLevel.Tutorial && state.tutorialStage === 4) {
                  state.tutorialStage4Diamond++;
                }
                this.spawnBurst(state, cx, cy, '#22D3EE', 20);
                this.spawnFloatingText(state, cx, cy - 10, '+20', '#67E8F9');
                this.handleResourceCollectedForRepair(state, cx, cy);
                break;
              case DebrisType.Energy: {
                const maxHealth = getMaxHealthForDifficulty(state.globalDifficulty);
                if (state.player.health < maxHealth) {
                  state.player.health++;
                  this.spawnFloatingText(state, cx, cy - 10, '+1 HP', '#4ADE80');
                }
                this.spawnBurst(state, cx, cy, '#4ADE80', 16);
                break;
              }
              case DebrisType.Fuel:
                state.timeLeft += 20;
                if (state.currentLevel === GameLevel.Tutorial && state.tutorialStage === 3) {
                  state.tutorialStage3Fuel++;
                }
                this.spawnBurst(state, cx, cy, '#FB923C', 16);
                this.spawnFloatingText(state, cx, cy - 10, getTranslations(state.language).ftFuel(20), '#FDBA74');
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
            state.shakeTimer = 0.4;
            state.shakeIntensity = 12;
            state.damageFlashTimer = 0.4;
            this.spawnBurst(state, cx, cy, '#EF4444', 28);
            soundEngine.playHit(true);
            state.isGameOver = true;
            state.gameOverReason = 'hazard';
            state.currentScreen = GameScreen.GameOverScreen;
            soundEngine.playGameOver();
            this.onRunEnd?.(false);
            return;
          } else {
            if (state.invulnerableTimer > 0) {
              continue;
            }
            state.player.health--;
            d.isActive = false;
            state.shakeTimer = 0.25;
            state.shakeIntensity = 8;
            state.damageFlashTimer = 0.28;
            state.invulnerableTimer = 0.65;
            this.spawnBurst(state, cx, cy, '#F87171', 20);
            this.spawnFloatingText(state, cx, cy - 10, '-1 HP', '#FCA5A5');

            if (state.player.health <= 0) {
              state.player.health = 0;
              soundEngine.playHit(true);
              state.isGameOver = true;
              state.gameOverReason = 'hull';
              state.currentScreen = GameScreen.GameOverScreen;
              soundEngine.playGameOver();
              this.onRunEnd?.(false);
              return;
            } else {
              soundEngine.playHit(false);
            }
          }
        }
      }
    }
  }

  setPlayerDirectionAndMove(state: GameState, dx: number, dy: number): void {
    state.player.isMoving = dx !== 0 || dy !== 0;

    // Normalize diagonal speed slightly so diagonal movement isn't 1.41x faster,
    // while keeping cardinal speeds exact (5 or 7).
    let moveDx = dx;
    let moveDy = dy;
    if (dx !== 0 && dy !== 0) {
      const invSqrt2 = 1 / Math.SQRT2;
      moveDx *= invSqrt2;
      moveDy *= invSqrt2;
    }

    const isInverted = state.controlsDamaged;

    if (isInverted) {
      if (dx !== 0 || dy !== 0) {
        state.player.targetRotation = Math.atan2(dy, dx) - Math.PI / 2;
      }
      const newX = state.player.position.x - moveDx * state.player.speed;
      const newY = state.player.position.y - moveDy * state.player.speed;

      if (newX >= 0 && newX <= this.width - state.player.size) {
        state.player.position.x = newX;
      }
      if (newY >= 0 && newY <= this.height - state.player.size) {
        state.player.position.y = newY;
      }
    } else {
      this.playerLogic.setPlayerDirectionAndMove(
        state.player,
        moveDx,
        moveDy,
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
          state.player.position.x = randInt(100, this.width - 100);
          state.player.position.y = randInt(100, this.height - 100);
          collision = true;
          break;
        }
      }
    } while (collision && guard < 100);
  }
}
