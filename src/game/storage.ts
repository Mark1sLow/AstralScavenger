import {
  BackgroundStyle,
  DEFAULT_KEY_BINDINGS,
  GameDifficulty,
  GameLevel,
  KeyBindings,
  PlayerColor,
  ShipType,
  isShipUnlocked,
} from './types';

export interface AudioSettings {
  masterSound: boolean;
  uiSound: boolean;
  fxSound: boolean;
}

export interface SavedProgress {
  completedLevels: number[];
  bestScores: Record<number, number>;
  bestTimes: Record<number, number>;
  bestSurvivalTime: number;
  totalResourcesCollected: number;
  selectedColor: PlayerColor;
  selectedShipType: ShipType;
  selectedBackground: BackgroundStyle;
  difficulty: GameDifficulty;
  masterSound: boolean;
  uiSound: boolean;
  fxSound: boolean;
  language: 'ru' | 'en';
  mouseControl: boolean;
  screenShake: boolean;
  particlesEnabled: boolean;
  scanlinesEnabled: boolean;
  gridEnabled: boolean;
  floatingTextEnabled: boolean;
  fullscreen: boolean;
  keyBindings: KeyBindings;
}

const LEGACY_STORAGE_KEY = 'astral_scavenger_progress_v1';
const STORAGE_KEY = 'astral_scavenger_progress_v2';

const DEFAULT_PROGRESS: SavedProgress = {
  completedLevels: [],
  bestScores: {},
  bestTimes: {},
  bestSurvivalTime: 0,
  totalResourcesCollected: 0,
  selectedColor: PlayerColor.Blue,
  selectedShipType: ShipType.Harvester,
  selectedBackground: BackgroundStyle.Default,
  difficulty: GameDifficulty.Normal,
  masterSound: true,
  uiSound: true,
  fxSound: true,
  language: 'ru',
  mouseControl: true,
  screenShake: true,
  particlesEnabled: true,
  scanlinesEnabled: true,
  gridEnabled: true,
  floatingTextEnabled: true,
  fullscreen: false,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
};

function sanitizeKeyBindings(raw: unknown): KeyBindings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_KEY_BINDINGS };
  const r = raw as Partial<Record<keyof KeyBindings, unknown>>;
  return {
    up: typeof r.up === 'string' && r.up.length > 0 ? r.up : DEFAULT_KEY_BINDINGS.up,
    down: typeof r.down === 'string' && r.down.length > 0 ? r.down : DEFAULT_KEY_BINDINGS.down,
    left: typeof r.left === 'string' && r.left.length > 0 ? r.left : DEFAULT_KEY_BINDINGS.left,
    right: typeof r.right === 'string' && r.right.length > 0 ? r.right : DEFAULT_KEY_BINDINGS.right,
    pause: typeof r.pause === 'string' && r.pause.length > 0 ? r.pause : DEFAULT_KEY_BINDINGS.pause,
    restart:
      typeof r.restart === 'string' && r.restart.length > 0
        ? r.restart
        : DEFAULT_KEY_BINDINGS.restart,
  };
}

function parsePreferences(parsed: Partial<SavedProgress> & { muted?: boolean }) {
  const legacyMaster = typeof parsed.muted === 'boolean' ? !parsed.muted : true;
  return {
    selectedColor:
      typeof parsed.selectedColor === 'number' ? parsed.selectedColor : PlayerColor.Blue,
    selectedBackground:
      typeof parsed.selectedBackground === 'number'
        ? parsed.selectedBackground
        : BackgroundStyle.Default,
    difficulty:
      typeof parsed.difficulty === 'number' ? parsed.difficulty : GameDifficulty.Normal,
    masterSound:
      typeof parsed.masterSound === 'boolean' ? parsed.masterSound : legacyMaster,
    uiSound: typeof parsed.uiSound === 'boolean' ? parsed.uiSound : true,
    fxSound: typeof parsed.fxSound === 'boolean' ? parsed.fxSound : true,
    language: parsed.language === 'en' ? ('en' as const) : ('ru' as const),
    mouseControl: typeof parsed.mouseControl === 'boolean' ? parsed.mouseControl : true,
    screenShake: typeof parsed.screenShake === 'boolean' ? parsed.screenShake : true,
    particlesEnabled:
      typeof parsed.particlesEnabled === 'boolean' ? parsed.particlesEnabled : true,
    scanlinesEnabled:
      typeof parsed.scanlinesEnabled === 'boolean' ? parsed.scanlinesEnabled : true,
    gridEnabled: typeof parsed.gridEnabled === 'boolean' ? parsed.gridEnabled : true,
    floatingTextEnabled:
      typeof parsed.floatingTextEnabled === 'boolean' ? parsed.floatingTextEnabled : true,
    fullscreen: typeof parsed.fullscreen === 'boolean' ? parsed.fullscreen : false,
    keyBindings: sanitizeKeyBindings(parsed.keyBindings),
  };
}

export function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // One-time migration from v1: preserve settings, reset completed levels & ship unlocks
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw) as Partial<SavedProgress> & { muted?: boolean };
        const migrated: SavedProgress = {
          ...DEFAULT_PROGRESS,
          ...parsePreferences(legacyParsed),
          completedLevels: [],
          bestScores: {},
          bestTimes: {},
          bestSurvivalTime: 0,
          totalResourcesCollected: 0,
          selectedShipType: ShipType.Harvester,
        };
        saveProgress(migrated);
        return migrated;
      }
      return {
        ...DEFAULT_PROGRESS,
        bestScores: {},
        bestTimes: {},
        keyBindings: { ...DEFAULT_KEY_BINDINGS },
      };
    }

    const parsed = JSON.parse(raw) as Partial<SavedProgress> & { muted?: boolean };
    const totalResources =
      typeof parsed.totalResourcesCollected === 'number' && parsed.totalResourcesCollected >= 0
        ? Math.floor(parsed.totalResourcesCollected)
        : 0;
    const rawShip =
      typeof parsed.selectedShipType === 'number'
        ? (parsed.selectedShipType as ShipType)
        : ShipType.Harvester;
    const safeShip = isShipUnlocked(rawShip, totalResources) ? rawShip : ShipType.Harvester;

    return {
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      bestSurvivalTime: typeof parsed.bestSurvivalTime === 'number' ? parsed.bestSurvivalTime : 0,
      totalResourcesCollected: totalResources,
      selectedShipType: safeShip,
      ...parsePreferences(parsed),
    };
  } catch {
    return {
      ...DEFAULT_PROGRESS,
      bestScores: {},
      bestTimes: {},
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordLevelResult(
  current: SavedProgress,
  level: GameLevel,
  score: number,
  completed: boolean,
  elapsedTime: number,
  runResourcesCollected = 0
): SavedProgress {
  const nextCompleted =
    completed && !current.completedLevels.includes(level)
      ? [...current.completedLevels, level]
      : current.completedLevels;

  const prevBest = current.bestScores[level] ?? 0;
  const nextBestScores =
    score > prevBest ? { ...current.bestScores, [level]: score } : current.bestScores;

  const prevBestTime = current.bestTimes[level];
  const nextBestTimes =
    completed &&
    level !== GameLevel.Survival &&
    elapsedTime > 0 &&
    (prevBestTime === undefined || elapsedTime < prevBestTime)
      ? { ...current.bestTimes, [level]: elapsedTime }
      : current.bestTimes;

  const nextSurvivalTime =
    level === GameLevel.Survival && elapsedTime > current.bestSurvivalTime
      ? elapsedTime
      : current.bestSurvivalTime;

  const addedResources = Math.max(0, Math.floor(runResourcesCollected));

  const updated: SavedProgress = {
    ...current,
    completedLevels: nextCompleted,
    bestScores: nextBestScores,
    bestTimes: nextBestTimes,
    bestSurvivalTime: nextSurvivalTime,
    totalResourcesCollected: current.totalResourcesCollected + addedResources,
  };
  saveProgress(updated);
  return updated;
}
