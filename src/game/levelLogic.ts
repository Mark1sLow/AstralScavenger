import {
  DebrisType,
  GameLevel,
  GameState,
  Point,
  Rect,
  createDebris,
  rectsIntersect,
} from './types';

function randInt(minInclusive: number, maxExclusive: number): number {
  return Math.floor(Math.random() * (maxExclusive - minInclusive)) + minInclusive;
}

function randFloat(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export const SURVIVAL_FREEZE_INTERVAL = 120;
export const MAX_SURVIVAL_STATIC_HAZARDS = 4;

export interface SurvivalSpawnParams {
  spawnChance: number;
  maxMeteors: number;
  metalChance: number;
  goldChance: number;
  diamondChance: number;
  fuelChance: number;
  energyChance: number;
  meteorSpeedMultiplier: number;
}

export function getSurvivalSpawnParams(elapsedTime: number): SurvivalSpawnParams {
  const safeElapsed = Math.max(0, elapsedTime);
  const minutes = safeElapsed / 60;
  const decay = Math.min(8, Math.floor(minutes));

  // Resource probabilities gradually decrease over time down to fair playable floors
  const metalChance = Math.max(10, 21 - decay * 1.375);
  const goldChance = Math.max(5, 11 - decay * 0.75);
  const diamondChance = Math.max(2, 5 - decay * 0.375);
  const fuelChance = Math.max(4, 7 - decay * 0.35);
  const energyChance = Math.max(1.5, 3 - decay * 0.18);

  // Moving meteor cap stays steady for the first 5 minutes, then rises gradually
  const maxMeteors =
    safeElapsed < 300 ? 8 : 8 + Math.min(6, 1 + Math.floor((safeElapsed - 300) / 60));

  const spawnChance = Math.min(12, Math.round(7 + Math.min(10, minutes) * 0.5));
  const meteorSpeedMultiplier = 1 + Math.min(0.35, minutes * 0.05);

  return {
    spawnChance,
    maxMeteors,
    metalChance,
    goldChance,
    diamondChance,
    fuelChance,
    energyChance,
    meteorSpeedMultiplier,
  };
}

export interface BalancedLevelOdds {
  spawnChance: number;
  diamondThreshold: number;
  goldThreshold: number;
  metalThreshold: number;
  maxMovingMeteors: number;
  maxCollectibles: number;
}

export const BALANCED_LEVEL_ODDS: Partial<Record<GameLevel, BalancedLevelOdds>> = {
  [GameLevel.ResourceHunt]: {
    spawnChance: 10,
    diamondThreshold: 0,
    goldThreshold: 10,
    metalThreshold: 32,
    maxMovingMeteors: 10,
    maxCollectibles: 4,
  },
  [GameLevel.ResourceGoal1]: {
    spawnChance: 8,
    diamondThreshold: 0,
    goldThreshold: 8,
    metalThreshold: 26,
    maxMovingMeteors: 10,
    maxCollectibles: 4,
  },
  [GameLevel.InvertedControls]: {
    spawnChance: 8,
    diamondThreshold: 0,
    goldThreshold: 11,
    metalThreshold: 34,
    maxMovingMeteors: 8,
    maxCollectibles: 4,
  },
  [GameLevel.StaticHazards]: {
    spawnChance: 8,
    diamondThreshold: 0,
    goldThreshold: 10,
    metalThreshold: 33,
    maxMovingMeteors: 7,
    maxCollectibles: 4,
  },
  [GameLevel.ResourceGoal2]: {
    spawnChance: 8,
    diamondThreshold: 5,
    goldThreshold: 16,
    metalThreshold: 40,
    maxMovingMeteors: 8,
    maxCollectibles: 5,
  },
  [GameLevel.RichHunt]: {
    spawnChance: 12,
    diamondThreshold: 3,
    goldThreshold: 11,
    metalThreshold: 27,
    maxMovingMeteors: 11,
    maxCollectibles: 5,
  },
  [GameLevel.DarkZone]: {
    spawnChance: 8,
    diamondThreshold: 4,
    goldThreshold: 13,
    metalThreshold: 33,
    maxMovingMeteors: 8,
    maxCollectibles: 4,
  },
  [GameLevel.StaticInverted]: {
    spawnChance: 8,
    diamondThreshold: 4,
    goldThreshold: 14,
    metalThreshold: 37,
    maxMovingMeteors: 7,
    maxCollectibles: 4,
  },
  [GameLevel.DarkStatic]: {
    spawnChance: 8,
    diamondThreshold: 4,
    goldThreshold: 14,
    metalThreshold: 36,
    maxMovingMeteors: 6,
    maxCollectibles: 4,
  },
  [GameLevel.DarkInverted]: {
    spawnChance: 8,
    diamondThreshold: 4,
    goldThreshold: 14,
    metalThreshold: 37,
    maxMovingMeteors: 6,
    maxCollectibles: 4,
  },
  [GameLevel.RichHuntPlus]: {
    spawnChance: 12,
    diamondThreshold: 4,
    goldThreshold: 14,
    metalThreshold: 35,
    maxMovingMeteors: 10,
    maxCollectibles: 5,
  },
  [GameLevel.RichHuntPlusDark]: {
    spawnChance: 9,
    diamondThreshold: 4,
    goldThreshold: 14,
    metalThreshold: 35,
    maxMovingMeteors: 7,
    maxCollectibles: 5,
  },
  [GameLevel.RichHuntPlusChaos]: {
    spawnChance: 14,
    diamondThreshold: 4,
    goldThreshold: 13,
    metalThreshold: 33,
    maxMovingMeteors: 12,
    maxCollectibles: 6,
  },
};

export function getEffectiveBalancedOdds(
  level: GameLevel,
  controlsDamaged: boolean
): BalancedLevelOdds | undefined {
  const base = BALANCED_LEVEL_ODDS[level];
  if (!base) return undefined;

  // Level 9 spawns +10% more meteors once the controls module is restored
  if (level === GameLevel.StaticInverted && !controlsDamaged) {
    return {
      ...base,
      spawnChance: Math.round(base.spawnChance * 1.1),
      diamondThreshold: 3,
      goldThreshold: 12,
      metalThreshold: 31,
      maxMovingMeteors: Math.round(base.maxMovingMeteors * 1.1),
    };
  }

  return base;
}

export class LevelLogic {
  private spawnFromEdge(
    width: number,
    height: number,
    minSpd = 1.1,
    maxSpd = 4.2,
    crossRange = 2.4
  ): { pos: Point; vel: Point } {
    const side = randInt(0, 4);
    switch (side) {
      case 0:
        return {
          pos: { x: randInt(0, width), y: -45 },
          vel: { x: randFloat(-crossRange, crossRange), y: randFloat(minSpd, maxSpd) },
        };
      case 1:
        return {
          pos: { x: randInt(0, width), y: height + 45 },
          vel: { x: randFloat(-crossRange, crossRange), y: -randFloat(minSpd, maxSpd) },
        };
      case 2:
        return {
          pos: { x: -45, y: randInt(0, height) },
          vel: { x: randFloat(minSpd, maxSpd), y: randFloat(-crossRange, crossRange) },
        };
      case 3:
        return {
          pos: { x: width + 45, y: randInt(0, height) },
          vel: { x: -randFloat(minSpd, maxSpd), y: randFloat(-crossRange, crossRange) },
        };
      default:
        return { pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 } };
    }
  }

  private countActiveMovingMeteors(state: GameState): number {
    let count = 0;
    for (const d of state.debris) {
      if (d.isActive && !d.isCollectible && !d.isStatic) count++;
    }
    return count;
  }

  private countActiveCollectibles(state: GameState, type?: DebrisType): number {
    let count = 0;
    for (const d of state.debris) {
      if (!d.isActive || !d.isCollectible) continue;
      if (type === undefined || d.type === type) count++;
    }
    return count;
  }

  private getSpeedProfile(state: GameState, isMeteor: boolean): { minSpd: number; maxSpd: number; crossRange: number } {
    if (state.lightingDamaged && isMeteor) {
      // Slower meteors when lighting is damaged so player can react in spotlight
      return { minSpd: 0.9, maxSpd: 2.3, crossRange: 1.3 };
    }
    if (state.lightingDamaged) {
      return { minSpd: 1.0, maxSpd: 2.7, crossRange: 1.5 };
    }
    if (state.currentLevel === GameLevel.Survival && isMeteor) {
      const { meteorSpeedMultiplier } = getSurvivalSpawnParams(state.elapsedTime);
      return {
        minSpd: 1.1 * meteorSpeedMultiplier,
        maxSpd: 4.1 * meteorSpeedMultiplier,
        crossRange: 2.3 * meteorSpeedMultiplier,
      };
    }
    return { minSpd: 1.1, maxSpd: 4.1, crossRange: 2.3 };
  }

  private pushSpawnedDebris(
    state: GameState,
    width: number,
    height: number,
    isCollectible: boolean,
    type: DebrisType,
    size: number,
    maxMovingMeteors: number,
    customSpeed?: { minSpd: number; maxSpd: number; crossRange: number },
    maxCollectibles = 5
  ): void {
    if (!isCollectible && this.countActiveMovingMeteors(state) >= maxMovingMeteors) {
      return;
    }
    if (isCollectible && this.countActiveCollectibles(state) >= maxCollectibles) {
      return;
    }

    const spd = customSpeed ?? this.getSpeedProfile(state, !isCollectible);
    const { pos, vel } = this.spawnFromEdge(width, height, spd.minSpd, spd.maxSpd, spd.crossRange);
    state.debris.push(
      createDebris({
        position: pos,
        velocity: vel,
        isCollectible,
        type,
        size: isCollectible ? 45 : size,
      })
    );
  }

  generateDebrisForLevel(state: GameState, width: number, height: number): void {
    if (state.currentLevel === GameLevel.Tutorial) {
      this.generateDebrisForLevel1(state, width, height);
      return;
    }
    if (state.currentLevel === GameLevel.Survival) {
      this.generateDebrisForLevel15(state, width, height);
      return;
    }

    const odds = getEffectiveBalancedOdds(state.currentLevel, state.controlsDamaged);
    if (!odds) {
      this.generateDebrisForLevel1(state, width, height);
      return;
    }

    this.spawnBalancedLevel(
      state,
      width,
      height,
      odds.spawnChance,
      odds.diamondThreshold,
      odds.goldThreshold,
      odds.metalThreshold,
      odds.maxMovingMeteors,
      odds.maxCollectibles
    );

    if (state.currentLevel === GameLevel.StaticHazards) {
      this.ensureStaticHazards(state, width, height, 10, 13);
    } else if (
      state.currentLevel === GameLevel.ResourceGoal2 ||
      state.currentLevel === GameLevel.StaticInverted
    ) {
      this.ensureStaticHazards(state, width, height, 9, 12);
    } else if (state.currentLevel === GameLevel.DarkStatic) {
      this.ensureStaticHazards(state, width, height, 8, 11);
    }
  }

  private ensureStaticHazards(
    state: GameState,
    width: number,
    height: number,
    minCount: number,
    maxCount: number
  ): void {
    if (state.debris.filter((d) => d.isStatic).length === 0) {
      this.addStaticHazards(state, width, height, randInt(minCount, maxCount + 1));
    }
  }

  private spawnBalancedLevel(
    state: GameState,
    width: number,
    height: number,
    spawnChance: number,
    diamondThreshold: number,
    goldThreshold: number,
    metalThreshold: number,
    maxMovingMeteors: number,
    maxCollectibles = 4
  ): void {
    if (
      this.countActiveCollectibles(state) >= maxCollectibles &&
      this.countActiveMovingMeteors(state) >= maxMovingMeteors
    ) {
      return;
    }

    if (randInt(0, 100) < spawnChance) {
      const r = randInt(0, 100);
      let debrisType = DebrisType.Standard;
      let isCollectible = true;
      let size = 45;

      if (r < diamondThreshold) {
        debrisType = DebrisType.Diamond;
      } else if (r < goldThreshold) {
        debrisType = DebrisType.Gold;
      } else if (r < metalThreshold) {
        debrisType = DebrisType.Metal;
      } else {
        isCollectible = false;
        size = randInt(44, 72);
      }

      this.pushSpawnedDebris(
        state,
        width,
        height,
        isCollectible,
        debrisType,
        size,
        maxMovingMeteors,
        undefined,
        maxCollectibles
      );
    }
  }

  private generateDebrisForLevel1(state: GameState, width: number, height: number): void {
    const stage = state.tutorialStage;

    if (stage === 1) {
      if (state.debris.length < 4 && randInt(0, 100) < 5) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Metal, 45, 0, {
          minSpd: 1,
          maxSpd: 2.5,
          crossRange: 1.5,
        });
      }
      return;
    }

    if (stage === 2) {
      if (randInt(0, 100) < 8) {
        const r = randInt(0, 100);
        if (r < 42) {
          this.pushSpawnedDebris(state, width, height, true, DebrisType.Metal, 45, 4, {
            minSpd: 1,
            maxSpd: 2.8,
            crossRange: 1.6,
          });
        } else if (r < 70) {
          this.pushSpawnedDebris(state, width, height, true, DebrisType.Gold, 45, 4, {
            minSpd: 1,
            maxSpd: 2.8,
            crossRange: 1.6,
          });
        } else {
          this.pushSpawnedDebris(state, width, height, false, DebrisType.Standard, randInt(44, 62), 4, {
            minSpd: 0.9,
            maxSpd: 2.3,
            crossRange: 1.4,
          });
        }
      }
      return;
    }

    if (stage === 3) {
      if (this.countActiveCollectibles(state, DebrisType.Fuel) === 0 && randInt(0, 100) < 8) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Fuel, 45, 5, {
          minSpd: 1,
          maxSpd: 2.8,
          crossRange: 1.5,
        });
        return;
      }

      if (randInt(0, 100) < 9) {
        const r = randInt(0, 100);
        if (r < 28) {
          this.pushSpawnedDebris(state, width, height, true, DebrisType.Metal, 45, 5);
        } else if (r < 46) {
          this.pushSpawnedDebris(state, width, height, true, DebrisType.Gold, 45, 5);
        } else if (r < 60) {
          this.pushSpawnedDebris(state, width, height, true, DebrisType.Fuel, 45, 5);
        } else {
          this.pushSpawnedDebris(state, width, height, false, DebrisType.Standard, randInt(44, 68), 5, {
            minSpd: 1,
            maxSpd: 3.0,
            crossRange: 1.8,
          });
        }
      }
      return;
    }

    if (this.countActiveCollectibles(state, DebrisType.Diamond) === 0 && randInt(0, 100) < 7) {
      this.pushSpawnedDebris(state, width, height, true, DebrisType.Diamond, 45, 7);
      return;
    }

    if (randInt(0, 100) < 10) {
      const r = randInt(0, 100);
      if (r < 8) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Diamond, 45, 7);
      } else if (r < 23) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Gold, 45, 7);
      } else if (r < 48) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Metal, 45, 7);
      } else if (r < 54) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Energy, 45, 7);
      } else {
        this.pushSpawnedDebris(state, width, height, false, DebrisType.Standard, randInt(44, 72), 7);
      }
    }
  }

  private generateDebrisForLevel15(state: GameState, width: number, height: number): void {
    const {
      spawnChance,
      maxMeteors,
      metalChance,
      goldChance,
      diamondChance,
      fuelChance,
      energyChance,
    } = getSurvivalSpawnParams(state.elapsedTime);

    // Guarantee periodic fuel supply so infinite mode stays playable
    if (
      state.timeLeft < 24 &&
      this.countActiveCollectibles(state, DebrisType.Fuel) === 0 &&
      randInt(0, 100) < 8
    ) {
      this.pushSpawnedDebris(state, width, height, true, DebrisType.Fuel, 45, maxMeteors, undefined, 6);
      return;
    }

    // Occasional energy spawn when hull is not full
    if (
      state.player.health < 3 &&
      this.countActiveCollectibles(state, DebrisType.Energy) === 0 &&
      randInt(0, 100) < 3
    ) {
      this.pushSpawnedDebris(state, width, height, true, DebrisType.Energy, 45, maxMeteors, undefined, 6);
      return;
    }

    if (randInt(0, 100) < spawnChance) {
      const r = Math.random() * 100;
      const diamondEnd = diamondChance;
      const goldEnd = diamondEnd + goldChance;
      const metalEnd = goldEnd + metalChance;
      const fuelEnd = metalEnd + fuelChance;
      const energyEnd = fuelEnd + energyChance;

      if (r < diamondEnd) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Diamond, 45, maxMeteors, undefined, 5);
      } else if (r < goldEnd) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Gold, 45, maxMeteors, undefined, 5);
      } else if (r < metalEnd) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Metal, 45, maxMeteors, undefined, 5);
      } else if (r < fuelEnd) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Fuel, 45, maxMeteors, undefined, 5);
      } else if (r < energyEnd) {
        this.pushSpawnedDebris(state, width, height, true, DebrisType.Energy, 45, maxMeteors, undefined, 5);
      } else {
        this.pushSpawnedDebris(
          state,
          width,
          height,
          false,
          DebrisType.Standard,
          randInt(44, 72),
          maxMeteors
        );
      }
    }
  }

  private addStaticHazards(state: GameState, width: number, height: number, count: number): void {
    const safeZone: Rect = {
      x: width / 2 - 120,
      y: height / 2 - 120,
      width: 240,
      height: 240,
    };

    let guard = 0;
    for (let i = 0; i < count && guard < 500; i++, guard++) {
      const size = randInt(44, 78);
      const position: Point = {
        x: randInt(60, width - 120),
        y: randInt(100, height - 130),
      };
      const debrisRect: Rect = { x: position.x, y: position.y, width: size, height: size };

      if (rectsIntersect(safeZone, debrisRect)) {
        i--;
        continue;
      }

      let overlap = false;
      for (const d of state.debris) {
        if (
          d.isStatic &&
          rectsIntersect(
            { x: d.position.x - 18, y: d.position.y - 18, width: d.size + 36, height: d.size + 36 },
            debrisRect
          )
        ) {
          overlap = true;
          break;
        }
      }
      if (overlap) {
        i--;
        continue;
      }

      state.debris.push(
        createDebris({
          position,
          isCollectible: false,
          isStatic: true,
          type: DebrisType.Standard,
          size,
        })
      );
    }
  }

  setLevelRequirements(state: GameState): void {
    const level = state.currentLevel;

    state.score = 0;
    state.collectedMetal = 0;
    state.collectedGold = 0;
    state.collectedDiamond = 0;
    state.totalResourcesCollected = 0;
    state.usesResourceGoals = false;
    state.requiredMetal = 0;
    state.requiredGold = 0;
    state.requiredDiamond = 0;
    state.elapsedTime = 0;
    state.lastStaticSpawnTime = 0;
    state.activeStaticHazards = [];

    // Reset malfunction & repair state
    state.introAlert = 'none';
    state.controlsDamaged = false;
    state.lightingDamaged = false;
    state.controlsRepairProgress = 0;
    state.controlsRepairRequired = 0;
    state.lightingRepairProgress = 0;
    state.lightingRepairRequired = 0;
    state.survivalNextBreakdownTime = 20;
    state.survivalNextFreezeTime = SURVIVAL_FREEZE_INTERVAL;
    state.moduleNoticeText = '';
    state.moduleNoticeKind = 'none';
    state.moduleNoticeTimer = 0;

    switch (level) {
      case GameLevel.Tutorial:
        state.timeLeft = 120;
        break;
      case GameLevel.ResourceHunt:
        state.timeLeft = 65;
        break;
      case GameLevel.ResourceGoal1:
        state.timeLeft = 50;
        state.usesResourceGoals = true;
        state.requiredMetal = 5;
        state.requiredGold = 3;
        break;
      case GameLevel.InvertedControls:
        state.timeLeft = 60;
        state.introAlert = 'controls';
        state.controlsDamaged = true;
        state.controlsRepairRequired = 4;
        break;
      case GameLevel.StaticHazards:
        state.timeLeft = 65;
        break;
      case GameLevel.ResourceGoal2:
        state.timeLeft = 75;
        state.usesResourceGoals = true;
        state.requiredMetal = 8;
        state.requiredGold = 4;
        state.requiredDiamond = 3;
        break;
      case GameLevel.RichHunt:
        state.timeLeft = 55;
        break;
      case GameLevel.DarkZone:
        state.timeLeft = 80;
        state.introAlert = 'lighting';
        state.lightingDamaged = true;
        state.lightingRepairRequired = 10;
        break;
      case GameLevel.StaticInverted:
        state.timeLeft = 110;
        state.introAlert = 'controls';
        state.controlsDamaged = true;
        state.controlsRepairRequired = 4;
        break;
      case GameLevel.DarkStatic:
        state.timeLeft = 95;
        state.introAlert = 'lighting';
        state.lightingDamaged = true;
        state.lightingRepairRequired = 12;
        break;
      case GameLevel.DarkInverted:
        state.timeLeft = 120;
        state.introAlert = 'both';
        state.lightingDamaged = true;
        state.lightingRepairRequired = 12;
        state.controlsDamaged = true;
        state.controlsRepairRequired = 6;
        break;
      case GameLevel.RichHuntPlus:
        state.timeLeft = 120;
        break;
      case GameLevel.RichHuntPlusDark:
        state.timeLeft = 120;
        state.introAlert = 'lighting';
        state.lightingDamaged = true;
        state.lightingRepairRequired = 5;
        break;
      case GameLevel.RichHuntPlusChaos:
        state.timeLeft = 200;
        break;
      case GameLevel.Survival:
        state.timeLeft = 60;
        state.usesResourceGoals = false;
        state.survivalNextBreakdownTime = 20;
        state.survivalNextFreezeTime = SURVIVAL_FREEZE_INTERVAL;
        break;
      default:
        state.timeLeft = 90;
        break;
    }
  }

  getRequiredScoreForLevel(level: GameLevel): number {
    switch (level) {
      case GameLevel.Tutorial:
        return 100;
      case GameLevel.ResourceHunt:
        return 100;
      case GameLevel.InvertedControls:
        return 100;
      case GameLevel.StaticHazards:
        return 150;
      case GameLevel.RichHunt:
        return 300;
      case GameLevel.DarkZone:
        return 220;
      case GameLevel.StaticInverted:
        return 150;
      case GameLevel.DarkStatic:
        return 220;
      case GameLevel.DarkInverted:
        return 160;
      case GameLevel.RichHuntPlus:
        return 600;
      case GameLevel.RichHuntPlusDark:
        return 180;
      case GameLevel.RichHuntPlusChaos:
        return 900;
      default:
        return 100;
    }
  }

  isLevelComplete(state: GameState): boolean {
    if (state.currentLevel === GameLevel.Tutorial) {
      return state.tutorialStage > 4;
    }

    if (state.currentLevel === GameLevel.Survival) {
      return false;
    }

    if (state.usesResourceGoals) {
      return (
        state.collectedMetal >= state.requiredMetal &&
        state.collectedGold >= state.requiredGold &&
        state.collectedDiamond >= state.requiredDiamond
      );
    }

    return state.score >= this.getRequiredScoreForLevel(state.currentLevel);
  }

  getTimeForLevel(level: GameLevel): number {
    switch (level) {
      case GameLevel.Tutorial:
        return 120;
      case GameLevel.ResourceHunt:
        return 65;
      case GameLevel.ResourceGoal1:
        return 50;
      case GameLevel.InvertedControls:
        return 60;
      case GameLevel.StaticHazards:
        return 65;
      case GameLevel.ResourceGoal2:
        return 75;
      case GameLevel.RichHunt:
        return 55;
      case GameLevel.DarkZone:
        return 80;
      case GameLevel.StaticInverted:
        return 110;
      case GameLevel.DarkStatic:
        return 95;
      case GameLevel.DarkInverted:
        return 120;
      case GameLevel.RichHuntPlus:
        return 120;
      case GameLevel.RichHuntPlusDark:
        return 120;
      case GameLevel.RichHuntPlusChaos:
        return 200;
      case GameLevel.Survival:
        return 90;
      default:
        return 90;
    }
  }
}
