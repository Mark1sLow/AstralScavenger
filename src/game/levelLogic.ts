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

export class LevelLogic {
  private spawnFromEdge(width: number, height: number, minSpd = 1, maxSpd = 6, crossRange = 4): { pos: Point; vel: Point } {
    const side = randInt(0, 4);
    switch (side) {
      case 0:
        return {
          pos: { x: randInt(0, width), y: -45 },
          vel: { x: randInt(-crossRange, crossRange + 1), y: randInt(minSpd, maxSpd) },
        };
      case 1:
        return {
          pos: { x: randInt(0, width), y: height + 45 },
          vel: { x: randInt(-crossRange, crossRange + 1), y: randInt(-maxSpd, -minSpd) },
        };
      case 2:
        return {
          pos: { x: -45, y: randInt(0, height) },
          vel: { x: randInt(minSpd, maxSpd), y: randInt(-crossRange, crossRange + 1) },
        };
      case 3:
        return {
          pos: { x: width + 45, y: randInt(0, height) },
          vel: { x: randInt(-maxSpd, -minSpd), y: randInt(-crossRange, crossRange + 1) },
        };
      default:
        return { pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 } };
    }
  }

  generateDebrisForLevel(state: GameState, width: number, height: number): void {
    switch (state.currentLevel) {
      case GameLevel.Tutorial:
        this.generateDebrisForLevel1(state, width, height);
        break;
      case GameLevel.ResourceHunt:
        this.generateDebrisForLevel2(state, width, height);
        break;
      case GameLevel.ResourceGoal1:
        this.generateDebrisForLevel3(state, width, height);
        break;
      case GameLevel.InvertedControls:
        this.generateDebrisForLevel4(state, width, height);
        break;
      case GameLevel.StaticHazards:
        this.generateDebrisForLevel5(state, width, height);
        break;
      case GameLevel.ResourceGoal2:
        this.generateDebrisForLevel6(state, width, height);
        break;
      case GameLevel.RichHunt:
        this.generateDebrisForLevel7(state, width, height);
        break;
      case GameLevel.DarkZone:
        this.generateDebrisForLevel8(state, width, height);
        break;
      case GameLevel.StaticInverted:
        this.generateDebrisForLevel9(state, width, height);
        break;
      case GameLevel.DarkStatic:
        this.generateDebrisForLevel10(state, width, height);
        break;
      case GameLevel.DarkInverted:
        this.generateDebrisForLevel11(state, width, height);
        break;
      case GameLevel.RichHuntPlus:
        this.generateDebrisForLevel12(state, width, height);
        break;
      case GameLevel.RichHuntPlusDark:
        this.generateDebrisForLevel13(state, width, height);
        break;
      case GameLevel.RichHuntPlusChaos:
        this.generateDebrisForLevel14(state, width, height);
        break;
      case GameLevel.Survival:
        this.generateDebrisForLevel15(state, width, height);
        break;
      default:
        this.generateDebrisForLevel1(state, width, height);
        break;
    }
  }

  private generateDebrisForLevel1(state: GameState, width: number, height: number): void {
    const spawnChance = 15;
    if (randInt(0, 100) < spawnChance) {
      const { pos, vel } = this.spawnFromEdge(width, height);
      const r = randInt(0, 100);
      let debrisType = DebrisType.Standard;
      let isCollectible = true;
      let size = 45;

      if (r < 20) {
        debrisType = DebrisType.Metal;
      } else {
        isCollectible = false;
        debrisType = DebrisType.Standard;
        size = randInt(45, 80);
      }

      state.debris.push(
        createDebris({
          position: pos,
          velocity: vel,
          isCollectible,
          type: debrisType,
          size: isCollectible ? 45 : size,
        })
      );
    }
  }

  private generateDebrisForLevel2(state: GameState, width: number, height: number): void {
    const spawnChance = 17;
    if (randInt(0, 100) < spawnChance) {
      const { pos, vel } = this.spawnFromEdge(width, height);
      const r = randInt(0, 100);
      let debrisType = DebrisType.Standard;
      let isCollectible = true;
      let size = 45;

      if (r < 10) {
        debrisType = DebrisType.Gold;
      } else if (r < 25) {
        debrisType = DebrisType.Metal;
      } else {
        isCollectible = false;
        debrisType = DebrisType.Standard;
        size = randInt(45, 80);
      }

      state.debris.push(
        createDebris({
          position: pos,
          velocity: vel,
          isCollectible,
          type: debrisType,
          size: isCollectible ? 45 : size,
        })
      );
    }
  }

  private generateDebrisForLevel3(state: GameState, width: number, height: number): void {
    const spawnChance = 10;
    if (randInt(0, 100) < spawnChance) {
      const resourceR = randInt(0, 100);
      const { pos, vel } = this.spawnFromEdge(width, height);
      if (resourceR < 50) {
        const r = randInt(0, 100);
        let debrisType = DebrisType.Standard;
        let isCollectible = true;
        let size = 45;

        if (r < 40) {
          debrisType = DebrisType.Metal;
        } else if (r < 55) {
          debrisType = DebrisType.Gold;
        } else {
          isCollectible = false;
          debrisType = DebrisType.Standard;
          size = randInt(45, 80);
        }

        state.debris.push(
          createDebris({
            position: pos,
            velocity: vel,
            isCollectible,
            type: debrisType,
            size: isCollectible ? 45 : size,
          })
        );
      } else {
        state.debris.push(
          createDebris({
            position: pos,
            velocity: vel,
            isCollectible: false,
            type: DebrisType.Standard,
            size: randInt(45, 80),
          })
        );
      }
    }
  }

  private generateDebrisForLevel4(state: GameState, width: number, height: number): void {
    const spawnChance = 10;
    if (randInt(0, 100) < spawnChance) {
      const { pos, vel } = this.spawnFromEdge(width, height);
      const r = randInt(0, 100);
      let debrisType = DebrisType.Standard;
      let isCollectible = true;
      let size = 45;

      if (r < 12) {
        debrisType = DebrisType.Gold;
      } else if (r < 30) {
        debrisType = DebrisType.Metal;
      } else {
        isCollectible = false;
        debrisType = DebrisType.Standard;
        size = randInt(45, 80);
      }

      state.debris.push(
        createDebris({
          position: pos,
          velocity: vel,
          isCollectible,
          type: debrisType,
          size: isCollectible ? 45 : size,
        })
      );
    }
  }

  private generateDebrisForLevel5(state: GameState, width: number, height: number): void {
    const spawnChance = 10;
    if (randInt(0, 100) < spawnChance) {
      const { pos, vel } = this.spawnFromEdge(width, height);
      const r = randInt(0, 100);
      let debrisType = DebrisType.Standard;
      let isCollectible = true;
      let size = 45;

      if (r < 10) {
        debrisType = DebrisType.Gold;
      } else if (r < 25) {
        debrisType = DebrisType.Metal;
      } else {
        isCollectible = false;
        debrisType = DebrisType.Standard;
        size = randInt(45, 80);
      }

      state.debris.push(
        createDebris({
          position: pos,
          velocity: vel,
          isCollectible,
          type: debrisType,
          size: isCollectible ? 45 : size,
        })
      );
    }

    if (state.debris.filter((d) => d.isStatic).length === 0) {
      this.addStaticHazards(state, width, height, randInt(12, 16));
    }
  }

  private generateDebrisForLevel6(state: GameState, width: number, height: number): void {
    const spawnChance = 10;
    if (randInt(0, 100) < spawnChance) {
      const resourceR = randInt(0, 100);
      const { pos, vel } = this.spawnFromEdge(width, height);
      if (resourceR < 50) {
        const r = randInt(0, 100);
        let debrisType = DebrisType.Standard;
        let isCollectible = true;
        let size = 45;

        if (r < 6) {
          debrisType = DebrisType.Diamond;
        } else if (r < 13) {
          debrisType = DebrisType.Gold;
        } else if (r < 35) {
          debrisType = DebrisType.Metal;
        } else {
          isCollectible = false;
          debrisType = DebrisType.Standard;
          size = randInt(45, 70);
        }

        state.debris.push(
          createDebris({
            position: pos,
            velocity: vel,
            isCollectible,
            type: debrisType,
            size: isCollectible ? 45 : size,
          })
        );
      } else {
        state.debris.push(
          createDebris({
            position: pos,
            velocity: vel,
            isCollectible: false,
            type: DebrisType.Standard,
            size: randInt(45, 70),
          })
        );
      }
    }

    if (state.debris.filter((d) => d.isStatic).length === 0) {
      this.addStaticHazards(state, width, height, randInt(12, 14));
    }
  }

  private generateDebrisForLevel7(state: GameState, width: number, height: number): void {
    this.spawnRichDebris(state, width, height, 20, 5, 10, 25);
  }

  private generateDebrisForLevel8(state: GameState, width: number, height: number): void {
    this.spawnRichDebris(state, width, height, 10, 6, 12, 28);
  }

  private generateDebrisForLevel9(state: GameState, width: number, height: number): void {
    const spawnChance = 10;
    if (randInt(0, 100) < spawnChance) {
      const { pos, vel } = this.spawnFromEdge(width, height);
      const r = randInt(0, 100);
      let debrisType = DebrisType.Standard;
      let isCollectible = true;
      let size = 45;

      if (r < 40) {
        debrisType = DebrisType.Metal;
      } else if (r < 55) {
        debrisType = DebrisType.Gold;
      } else if (r < 60) {
        debrisType = DebrisType.Diamond;
      } else {
        isCollectible = false;
        debrisType = DebrisType.Standard;
        size = randInt(45, 80);
      }

      state.debris.push(
        createDebris({
          position: pos,
          velocity: vel,
          isCollectible,
          type: debrisType,
          size: isCollectible ? 45 : size,
        })
      );
    }

    if (state.debris.filter((d) => d.isStatic).length === 0) {
      this.addStaticHazards(state, width, height, randInt(12, 16));
    }
  }

  private generateDebrisForLevel10(state: GameState, width: number, height: number): void {
    this.spawnRichDebris(state, width, height, 10, 6, 12, 28);
    if (state.debris.filter((d) => d.isStatic).length === 0) {
      this.addStaticHazards(state, width, height, randInt(12, 14));
    }
  }

  private generateDebrisForLevel11(state: GameState, width: number, height: number): void {
    this.spawnRichDebris(state, width, height, 10, 6, 12, 28);
  }

  private generateDebrisForLevel12(state: GameState, width: number, height: number): void {
    this.spawnRichDebris(state, width, height, 20, 5, 10, 25);
  }

  private generateDebrisForLevel13(state: GameState, width: number, height: number): void {
    this.spawnRichDebris(state, width, height, 15, 5, 10, 25);
  }

  private generateDebrisForLevel14(state: GameState, width: number, height: number): void {
    this.spawnRichDebris(state, width, height, 23, 5, 10, 25);
  }

  private spawnRichDebris(
    state: GameState,
    width: number,
    height: number,
    spawnChance: number,
    diamondThreshold: number,
    goldThreshold: number,
    metalThreshold: number
  ): void {
    if (randInt(0, 100) < spawnChance) {
      const { pos, vel } = this.spawnFromEdge(width, height);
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
        debrisType = DebrisType.Standard;
        size = randInt(45, 80);
      }

      state.debris.push(
        createDebris({
          position: pos,
          velocity: vel,
          isCollectible,
          type: debrisType,
          size: isCollectible ? 45 : size,
        })
      );
    }
  }

  private generateDebrisForLevel15(state: GameState, width: number, height: number): void {
    if (state.elapsedTime < 200) {
      const elapsedMinutes = state.elapsedTime / 10;
      const baseSpawnChance = Math.trunc(8 * (1.0 + elapsedMinutes * 0.1));
      this.spawnSurvivalWave(state, width, height, baseSpawnChance, 52, 54);
    } else if (state.elapsedTime < 300) {
      const elapsedMinutes = state.elapsedTime / 60;
      const baseSpawnChance = Math.trunc(8 * (1.0 + elapsedMinutes * 0.1));
      this.spawnSurvivalWave(state, width, height, baseSpawnChance, 53, 55);
    } else {
      const elapsedMinutes = state.elapsedTime / 60;
      const baseSpawnChance = Math.trunc(8 * (1.0 + elapsedMinutes * 0.1));
      this.spawnSurvivalWave(state, width, height, baseSpawnChance, 53, 55);

      if (
        state.elapsedTime - state.lastStaticSpawnTime >= 10 &&
        state.activeStaticHazards.length < 13
      ) {
        const safeZone: Rect = {
          x: state.player.position.x - 100,
          y: state.player.position.y - 100,
          width: 200,
          height: 200,
        };

        let attempts = 0;
        let placed = false;
        while (attempts < 10 && !placed) {
          const x = randInt(50, width - 50);
          const y = randInt(50, height - 50);
          const size = randInt(45, 90);
          const rect: Rect = { x, y, width: size, height: size };

          if (!rectsIntersect(safeZone, rect)) {
            let overlap = false;
            for (const d of state.debris) {
              if (
                d.isStatic &&
                rectsIntersect(
                  { x: d.position.x, y: d.position.y, width: d.size, height: d.size },
                  rect
                )
              ) {
                overlap = true;
                break;
              }
            }

            if (!overlap) {
              const staticDebris = createDebris({
                position: { x, y },
                isCollectible: false,
                isStatic: true,
                type: DebrisType.Standard,
                size,
              });
              state.debris.push(staticDebris);
              state.activeStaticHazards.push(staticDebris);
              state.lastStaticSpawnTime = state.elapsedTime;
              placed = true;
            }
          }
          attempts++;
        }
      }
    }
  }

  private spawnSurvivalWave(
    state: GameState,
    width: number,
    height: number,
    baseSpawnChance: number,
    fuelThreshold: number,
    energyThreshold: number
  ): void {
    if (randInt(0, 100) < baseSpawnChance) {
      const { pos, vel } = this.spawnFromEdge(width, height, 2, 7, 5);
      const r = randInt(0, 100);
      let type = DebrisType.Standard;
      let isCollectible = true;
      let size = 45;

      if (r < 35) {
        type = DebrisType.Metal;
      } else if (r < 47) {
        type = DebrisType.Gold;
      } else if (r < 50) {
        type = DebrisType.Diamond;
      } else if (r < fuelThreshold) {
        type = DebrisType.Fuel;
      } else if (r < energyThreshold) {
        type = DebrisType.Energy;
      } else {
        isCollectible = false;
        type = DebrisType.Standard;
        size = randInt(45, 80);
      }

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
  }

  private addStaticHazards(state: GameState, width: number, height: number, count: number): void {
    const safeZone: Rect = {
      x: width / 2 - 100,
      y: height / 2 - 100,
      width: 200,
      height: 200,
    };

    let guard = 0;
    for (let i = 0; i < count && guard < 500; i++, guard++) {
      const size = randInt(45, 90);
      const position: Point = {
        x: randInt(50, width - 50),
        y: randInt(100, height - 100),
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
            { x: d.position.x, y: d.position.y, width: d.size, height: d.size },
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

    switch (level) {
      case GameLevel.Tutorial:
        state.timeLeft = 90;
        break;
      case GameLevel.ResourceHunt:
        state.timeLeft = 60;
        break;
      case GameLevel.ResourceGoal1:
        state.timeLeft = 40;
        state.usesResourceGoals = true;
        state.requiredMetal = 5;
        state.requiredGold = 3;
        break;
      case GameLevel.InvertedControls:
        state.timeLeft = 40;
        break;
      case GameLevel.StaticHazards:
        state.timeLeft = 60;
        break;
      case GameLevel.ResourceGoal2:
        state.timeLeft = 60;
        state.usesResourceGoals = true;
        state.requiredMetal = 8;
        state.requiredGold = 4;
        state.requiredDiamond = 3;
        break;
      case GameLevel.RichHunt:
        state.timeLeft = 40;
        break;
      case GameLevel.DarkZone:
        state.timeLeft = 80;
        break;
      case GameLevel.StaticInverted:
        state.timeLeft = 120;
        break;
      case GameLevel.DarkStatic:
        state.timeLeft = 90;
        break;
      case GameLevel.DarkInverted:
        state.timeLeft = 120;
        break;
      case GameLevel.RichHuntPlus:
        state.timeLeft = 120;
        break;
      case GameLevel.RichHuntPlusDark:
        state.timeLeft = 120;
        break;
      case GameLevel.RichHuntPlusChaos:
        state.timeLeft = 240;
        break;
      case GameLevel.Survival:
        state.timeLeft = 60;
        state.usesResourceGoals = false;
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
        return 350;
      case GameLevel.DarkZone:
        return 250;
      case GameLevel.StaticInverted:
        return 150;
      case GameLevel.DarkStatic:
        return 200;
      case GameLevel.DarkInverted:
        return 150;
      case GameLevel.RichHuntPlus:
        return 800;
      case GameLevel.RichHuntPlusDark:
        return 80;
      case GameLevel.RichHuntPlusChaos:
        return 1500;
      default:
        return 100;
    }
  }

  isLevelComplete(state: GameState): boolean {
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
        return 90;
      case GameLevel.ResourceHunt:
        return 60;
      case GameLevel.ResourceGoal1:
        return 40;
      case GameLevel.InvertedControls:
        return 40;
      case GameLevel.StaticHazards:
        return 60;
      case GameLevel.ResourceGoal2:
        return 60;
      case GameLevel.RichHunt:
        return 40;
      case GameLevel.DarkZone:
        return 80;
      case GameLevel.StaticInverted:
        return 120;
      case GameLevel.DarkStatic:
        return 90;
      case GameLevel.DarkInverted:
        return 120;
      case GameLevel.RichHuntPlus:
        return 120;
      case GameLevel.RichHuntPlusDark:
        return 120;
      case GameLevel.RichHuntPlusChaos:
        return 240;
      case GameLevel.Survival:
        return Number.POSITIVE_INFINITY;
      default:
        return 90;
    }
  }
}
