export enum PlayerColor {
  Blue = 0,
  Red = 1,
  Green = 2,
  Orange = 3,
  Purple = 4,
  Cyan = 5,
  Yellow = 6,
  Pink = 7,
  Lime = 8,
  Indigo = 9,
  Crimson = 10,
  Black = 11,
}

export enum ShipType {
  Cargo = 0,
  Transport = 1,
  Interceptor = 2,
  Harvester = 3,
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
  EmeraldRift = 5,
  SolarAmber = 6,
  CrimsonVeil = 7,
  ArcticAurora = 8,
  ObsidianRing = 9,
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
  isFreezing?: boolean;
  type: DebrisType;
  hitbox: Rect;
  angle: number;
  spinSpeed: number;
  pulsePhase: number;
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
  isMoving: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  twinklePhase: number;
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
  gameOverReason: 'fuel' | 'hull' | 'hazard' | null;

  currentScreen: GameScreen;

  selectedColor: PlayerColor;
  selectedShipType: ShipType;
  activeStaticHazards: Debris[];

  levelDifficulties: Record<GameLevel, GameDifficulty>;
  globalDifficulty: GameDifficulty;
  selectedBackground: BackgroundStyle;

  elapsedTime: number;
  lastStaticSpawnTime: number;
  totalResourcesCollected: number;

  // Juice & FX
  particles: Particle[];
  floatingTexts: FloatingText[];
  stars: Star[];
  shakeTimer: number;
  shakeIntensity: number;
  damageFlashTimer: number;
  invulnerableTimer: number;
  visualTime: number;

  // Tutorial state
  tutorialIntroStep: 'none' | 'debris' | 'controls';
  tutorialStage: number;
  tutorialMoveProgress: number;
  tutorialStage2Resources: number;
  tutorialStage3Fuel: number;
  tutorialStage4Diamond: number;

  // Ship module malfunctions & repairs
  introAlert: 'none' | 'controls' | 'lighting' | 'both';
  controlsDamaged: boolean;
  lightingDamaged: boolean;
  controlsRepairProgress: number;
  controlsRepairRequired: number;
  lightingRepairProgress: number;
  lightingRepairRequired: number;
  survivalNextBreakdownTime: number;
  survivalNextFreezeTime: number;
  moduleNoticeText: string;
  moduleNoticeKind: 'none' | 'warning' | 'repaired';
  moduleNoticeTimer: number;
  language: 'ru' | 'en';

  // Game & Interface toggles
  screenShake: boolean;
  particlesEnabled: boolean;
  floatingTextEnabled: boolean;
}

export interface KeyBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  pause: string;
  restart: string;
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  pause: 'Escape',
  restart: 'KeyR',
};

export function isLevelUnlocked(level: GameLevel, completedLevels: GameLevel[]): boolean {
  if (level === GameLevel.Tutorial || level === GameLevel.Survival) {
    return true;
  }
  const previousLevel = (level - 1) as GameLevel;
  return completedLevels.includes(previousLevel);
}

export const SHIP_UNLOCK_REQUIREMENTS: Record<ShipType, number> = {
  [ShipType.Harvester]: 0,
  [ShipType.Cargo]: 50,
  [ShipType.Transport]: 150,
  [ShipType.Interceptor]: 300,
};

export function getShipUnlockRequirement(shipType: ShipType): number {
  return SHIP_UNLOCK_REQUIREMENTS[shipType] ?? 0;
}

export function isShipUnlocked(shipType: ShipType, totalResourcesCollected: number): boolean {
  return totalResourcesCollected >= getShipUnlockRequirement(shipType);
}

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  switch (code) {
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Escape':
      return 'ESC';
    case 'Space':
      return 'SPACE';
    case 'Enter':
      return 'ENTER';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'SHIFT';
    case 'ControlLeft':
    case 'ControlRight':
      return 'CTRL';
    case 'AltLeft':
    case 'AltRight':
      return 'ALT';
    case 'Tab':
      return 'TAB';
    case 'Backspace':
      return 'BKSP';
    default:
      return code.toUpperCase();
  }
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function createPlayer(): Player {
  return {
    position: { x: 400, y: 300 },
    speed: 5,
    health: 3,
    size: 45,
    currentRotation: 0,
    targetRotation: 0,
    rotationSpeed: 0.2,
    hitbox: { x: 0, y: 0, width: 45, height: 45 },
    isMoving: false,
  };
}

export function updatePlayerHitbox(player: Player): void {
  const hitboxSize = Math.trunc(player.size * 0.78);
  const offset = Math.trunc((player.size - hitboxSize) / 2);
  player.hitbox.x = player.position.x + offset;
  player.hitbox.y = player.position.y + offset;
  player.hitbox.width = hitboxSize;
  player.hitbox.height = hitboxSize;
}

export function createDebris(partial: Partial<Debris> & { position: Point }): Debris {
  const size = partial.size ?? 30;
  const isCollectible = partial.isCollectible ?? true;
  const isStatic = partial.isStatic ?? false;
  const d: Debris = {
    position: partial.position,
    velocity: partial.velocity ?? { x: 0, y: 0 },
    size,
    isCollectible,
    isActive: partial.isActive ?? true,
    isStatic,
    isFreezing: partial.isFreezing ?? false,
    type: partial.type ?? DebrisType.Standard,
    hitbox: { x: 0, y: 0, width: size, height: size },
    angle: Math.random() * Math.PI * 2,
    spinSpeed: isStatic
      ? (Math.random() - 0.5) * 0.008
      : isCollectible
      ? (Math.random() - 0.5) * 0.04
      : (Math.random() - 0.5) * 0.06,
    pulsePhase: Math.random() * Math.PI * 2,
  };
  updateDebrisHitbox(d);
  return d;
}

export function updateDebrisHitbox(debris: Debris): void {
  const hitboxSize = Math.trunc(debris.size * 0.78);
  const offset = Math.trunc((debris.size - hitboxSize) / 2);
  debris.hitbox.x = debris.position.x + offset;
  debris.hitbox.y = debris.position.y + offset;
  debris.hitbox.width = hitboxSize;
  debris.hitbox.height = hitboxSize;
}

export function createStarfield(width: number, height: number, count = 90): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    const layer = Math.random();
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: layer < 0.7 ? 1.2 : layer < 0.92 ? 2.0 : 2.8,
      speed: layer < 0.7 ? 0.25 : layer < 0.92 ? 0.6 : 1.15,
      alpha: 0.25 + layer * 0.65,
      twinklePhase: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

export function createInitialGameState(width = 1280, height = 720): GameState {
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
    gameOverReason: null,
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
    globalDifficulty: GameDifficulty.Normal,
    selectedBackground: BackgroundStyle.Default,
    elapsedTime: 0,
    lastStaticSpawnTime: 0,
    totalResourcesCollected: 0,
    particles: [],
    floatingTexts: [],
    stars: createStarfield(width, height, 95),
    shakeTimer: 0,
    shakeIntensity: 0,
    damageFlashTimer: 0,
    invulnerableTimer: 0,
    visualTime: 0,
    tutorialIntroStep: 'none',
    tutorialStage: 1,
    tutorialMoveProgress: 0,
    tutorialStage2Resources: 0,
    tutorialStage3Fuel: 0,
    tutorialStage4Diamond: 0,
    introAlert: 'none',
    controlsDamaged: false,
    lightingDamaged: false,
    controlsRepairProgress: 0,
    controlsRepairRequired: 0,
    lightingRepairProgress: 0,
    lightingRepairRequired: 0,
    survivalNextBreakdownTime: 20,
    survivalNextFreezeTime: 120,
    moduleNoticeText: '',
    moduleNoticeKind: 'none',
    moduleNoticeTimer: 0,
    language: 'ru',
    screenShake: true,
    particlesEnabled: true,
    floatingTextEnabled: true,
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

export function getShipSpeed(type: ShipType): number {
  switch (type) {
    case ShipType.Cargo:
      return 5;
    case ShipType.Transport:
      return 7;
    case ShipType.Interceptor:
      return 9;
    case ShipType.Harvester:
      return 4;
    default:
      return 5;
  }
}

export function getShipSpritePrefix(type: ShipType): string {
  switch (type) {
    case ShipType.Cargo:
      return 'playerShip1';
    case ShipType.Transport:
      return 'playerShip2';
    case ShipType.Interceptor:
      return 'playerShip3';
    case ShipType.Harvester:
      return 'playerShip4';
    default:
      return 'playerShip1';
  }
}

