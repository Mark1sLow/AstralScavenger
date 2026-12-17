export enum PlayerColor {
  Blue = 0,
  Red = 1,
  Green = 2,
  Orange = 3,
}

export enum ShipType {
  Cargo = 0,
  Transport = 1,
}

export enum GameDifficulty {
  Easy = 0,
  Normal = 1,
  Hard = 2,
  Extreme = 3,
}

export enum GameScreen {
  Menu = 0,
  Playing = 1,
  Pause = 2,
  Customization = 3,
  LevelSelection = 4,
  LevelComplete = 5,
  GameOverScreen = 6,
}

export enum GameLevel {
  Tutorial = 1,
  ResourceHunt = 2,
  ResourceGoal1 = 3,
  InvertedControls = 4,
  StaticHazards = 5,
  ResourceGoal2 = 6,
  RichHunt = 7,
  DarkZone = 8,
  StaticInverted = 9,
  DarkStatic = 10,
  DarkInverted = 11,
  RichHuntPlus = 12,
  RichHuntPlusDark = 13,
  RichHuntPlusChaos = 14,
  Survival = 15,
}

export enum BackgroundStyle {
  Default = 0,
  DarkSpace = 1,
  MultiSpace = 2,
  PixelSpace = 3,
  Nebula = 4,
}

export enum DebrisType {
  Standard = 0,
  Metal = 1,
  Gold = 2,
  Diamond = 3,
  Energy = 4,
  Fuel = 5,
}

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Debris {
  position: Point;
  velocity: Point;
  size: number;
  isCollectible: boolean;
  isActive: boolean;
  isStatic: boolean;
  type: DebrisType;
  hitbox: Rect;
}

export interface Player {
  position: Point;
  speed: number;
  health: number;
  size: number;
  currentRotation: number;
  targetRotation: number;
  rotationSpeed: number;
  hitbox: Rect;
}

export interface GameState {
  debris: Debris[];
  player: Player;
  score: number;
  resourceScore: number;

  collectedMetal: number;
  collectedGold: number;
  collectedDiamond: number;

  requiredMetal: number;
  requiredGold: number;
  requiredDiamond: number;
  usesResourceGoals: boolean;

  currentLevel: GameLevel;
  timeLeft: number;
  isGameOver: boolean;
  isLevelComplete: boolean;

  currentScreen: GameScreen;

  selectedColor: PlayerColor;
  selectedShipType: ShipType;
  activeStaticHazards: Debris[];

  levelDifficulties: Record<GameLevel, GameDifficulty>;
  selectedBackground: BackgroundStyle;

  elapsedTime: number;
  lastStaticSpawnTime: number;
  totalResourcesCollected: number;
  exitNoticeTimer: number;
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function rectContains(r: Rect, p: Point): boolean {
  return (
    p.x >= r.x &&
    p.x < r.x + r.width &&
    p.y >= r.y &&
    p.y < r.y + r.height
  );
}

export function createPlayer(): Player {
  return {
    position: { x: 400, y: 300 },
    speed: 7,
    health: 3,
    size: 45,
    currentRotation: 0,
    targetRotation: 0,
    rotationSpeed: 0.2,
    hitbox: { x: 0, y: 0, width: 45, height: 45 },
  };
}

export function updatePlayerHitbox(player: Player): void {
  const hitboxSize = Math.trunc(player.size * 0.8);
  const offset = Math.trunc((player.size - hitboxSize) / 2);
  player.hitbox = {
    x: player.position.x + offset,
    y: player.position.y + offset,
    width: hitboxSize,
    height: hitboxSize,
  };
}

export function createDebris(partial: Partial<Debris> & { position: Point }): Debris {
  const size = partial.size ?? 30;
  const d: Debris = {
    position: partial.position,
    velocity: partial.velocity ?? { x: 0, y: 0 },
    size,
    isCollectible: partial.isCollectible ?? true,
    isActive: partial.isActive ?? true,
    isStatic: partial.isStatic ?? false,
    type: partial.type ?? DebrisType.Standard,
    hitbox: { x: 0, y: 0, width: size, height: size },
  };
  updateDebrisHitbox(d);
  return d;
}

export function updateDebrisHitbox(debris: Debris): void {
  const hitboxSize = Math.trunc(debris.size * 0.8);
  const offset = Math.trunc((debris.size - hitboxSize) / 2);
  debris.hitbox = {
    x: debris.position.x + offset,
    y: debris.position.y + offset,
    width: hitboxSize,
    height: hitboxSize,
  };
}

export function createInitialGameState(): GameState {
  return {
    debris: [],
    player: createPlayer(),
    score: 0,
    resourceScore: 0,
    collectedMetal: 0,
    collectedGold: 0,
    collectedDiamond: 0,
    requiredMetal: 0,
    requiredGold: 0,
    requiredDiamond: 0,
    usesResourceGoals: false,
    currentLevel: GameLevel.Tutorial,
    timeLeft: 90,
    isGameOver: false,
    isLevelComplete: false,
    currentScreen: GameScreen.Menu,
    selectedColor: PlayerColor.Blue,
    selectedShipType: ShipType.Cargo,
    activeStaticHazards: [],
    levelDifficulties: {
      [GameLevel.Tutorial]: GameDifficulty.Normal,
      [GameLevel.ResourceHunt]: GameDifficulty.Normal,
      [GameLevel.ResourceGoal1]: GameDifficulty.Normal,
      [GameLevel.InvertedControls]: GameDifficulty.Normal,
      [GameLevel.StaticHazards]: GameDifficulty.Normal,
      [GameLevel.ResourceGoal2]: GameDifficulty.Normal,
      [GameLevel.RichHunt]: GameDifficulty.Normal,
      [GameLevel.DarkZone]: GameDifficulty.Normal,
      [GameLevel.StaticInverted]: GameDifficulty.Normal,
      [GameLevel.DarkStatic]: GameDifficulty.Normal,
      [GameLevel.DarkInverted]: GameDifficulty.Normal,
      [GameLevel.RichHuntPlus]: GameDifficulty.Normal,
      [GameLevel.RichHuntPlusDark]: GameDifficulty.Normal,
      [GameLevel.RichHuntPlusChaos]: GameDifficulty.Normal,
      [GameLevel.Survival]: GameDifficulty.Normal,
    },
    selectedBackground: BackgroundStyle.Default,
    elapsedTime: 0,
    lastStaticSpawnTime: 0,
    totalResourcesCollected: 0,
    exitNoticeTimer: 0,
  };
}

export function getMaxHealthForDifficulty(difficulty: GameDifficulty): number {
  switch (difficulty) {
    case GameDifficulty.Easy:
      return 5;
    case GameDifficulty.Normal:
      return 3;
    case GameDifficulty.Hard:
      return 2;
    case GameDifficulty.Extreme:
      return 1;
    default:
      return 3;
  }
}
