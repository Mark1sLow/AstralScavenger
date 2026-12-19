import React, { useState } from 'react';
import { getTranslations, Language } from '../game/i18n';
import { SavedProgress } from '../game/storage';
import {
  BackgroundStyle,
  GameDifficulty,
  GameLevel,
  GameScreen,
  KeyBindings,
  PlayerColor,
  ShipType,
  formatKeyCode,
  getShipSpeed,
  getShipSpritePrefix,
  getShipUnlockRequirement,
  isLevelUnlocked,
  isShipUnlocked,
} from '../game/types';

export interface RunSummary {
  level: GameLevel;
  score: number;
  resourceScore: number;
  collectedMetal: number;
  collectedGold: number;
  collectedDiamond: number;
  totalResourcesCollected: number;
  timeLeft: number;
  elapsedTime: number;
  gameOverReason: 'fuel' | 'hull' | 'hazard' | null;
  isNewRecord: boolean;
}

export type CustomizationTab = 'hangar' | 'settings';

interface MenuOverlaysProps {
  screen: GameScreen;
  customTab: CustomizationTab;
  tutorialIntroStep: 'none' | 'debris' | 'controls';
  introAlert: 'none' | 'controls' | 'lighting' | 'both';
  controlsRepairRequired: number;
  lightingRepairRequired: number;
  progress: SavedProgress;
  language: Language;
  difficulty: GameDifficulty;
  shipType: ShipType;
  playerColor: PlayerColor;
  backgroundStyle: BackgroundStyle;
  rebindingAction: keyof KeyBindings | null;
  summary: RunSummary;
  onNavigate: (screen: GameScreen) => void;
  onOpenCustomization: (tab: CustomizationTab) => void;
  onChangeCustomTab: (tab: CustomizationTab) => void;
  onStartLevel: (level: GameLevel) => void;
  onAdvanceTutorialIntro: () => void;
  onDismissIntroAlert: () => void;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onChangeDifficulty: (d: GameDifficulty) => void;
  onChangeShipType: (s: ShipType) => void;
  onChangeColor: (c: PlayerColor) => void;
  onChangeBackground: (b: BackgroundStyle) => void;
  onChangeLanguage: (lang: Language) => void;
  isFullscreen: boolean;
  onChangeFullscreen: (fullscreen: boolean) => void;
  onToggleMasterSound: () => void;
  onToggleUiSound: () => void;
  onToggleFxSound: () => void;
  onToggleMouseControl: () => void;
  onToggleScreenShake: () => void;
  onToggleParticles: () => void;
  onStartRebind: (action: keyof KeyBindings) => void;
  onResetKeyBindings: () => void;
  showExitConfirm: boolean;
  onRequestExit: () => void;
  onConfirmExit: () => void;
  onCancelExit: () => void;
}

const COLOR_OPTIONS: Array<{ value: PlayerColor; key: string; hex: string }> = [
  { value: PlayerColor.Blue, key: 'blue', hex: '#38bdf8' },
  { value: PlayerColor.Red, key: 'red', hex: '#f43f5e' },
  { value: PlayerColor.Green, key: 'green', hex: '#4ade80' },
  { value: PlayerColor.Orange, key: 'orange', hex: '#fb923c' },
  { value: PlayerColor.Purple, key: 'purple', hex: '#a855f7' },
  { value: PlayerColor.Cyan, key: 'cyan', hex: '#2dd4bf' },
  { value: PlayerColor.Yellow, key: 'yellow', hex: '#facc15' },
  { value: PlayerColor.Pink, key: 'pink', hex: '#ec4899' },
  { value: PlayerColor.Lime, key: 'lime', hex: '#84cc16' },
  { value: PlayerColor.Indigo, key: 'indigo', hex: '#6366f1' },
  { value: PlayerColor.Crimson, key: 'crimson', hex: '#be123c' },
  { value: PlayerColor.Black, key: 'black', hex: '#475569' },
];

const BG_OPTIONS: Array<{ value: BackgroundStyle; file: string }> = [
  { value: BackgroundStyle.Default, file: 'background_0001.jpg' },
  { value: BackgroundStyle.DarkSpace, file: 'background_0002.jpg' },
  { value: BackgroundStyle.MultiSpace, file: 'background_0003.jpg' },
  { value: BackgroundStyle.PixelSpace, file: 'background_0004.jpg' },
  { value: BackgroundStyle.Nebula, file: 'background_0005.jpg' },
  { value: BackgroundStyle.EmeraldRift, file: 'background_0006.jpg' },
  { value: BackgroundStyle.SolarAmber, file: 'background_0007.jpg' },
  { value: BackgroundStyle.CrimsonVeil, file: 'background_0008.jpg' },
  { value: BackgroundStyle.ArcticAurora, file: 'background_0009.jpg' },
  { value: BackgroundStyle.ObsidianRing, file: 'background_0010.jpg' },
];

const DIFFICULTIES: Array<{ value: GameDifficulty; label: string; hp: number }> = [
  { value: GameDifficulty.Easy, label: 'Easy', hp: 5 },
  { value: GameDifficulty.Normal, label: 'Normal', hp: 3 },
  { value: GameDifficulty.Hard, label: 'Hard', hp: 2 },
  { value: GameDifficulty.Extreme, label: 'Extreme', hp: 1 },
];

const ALL_LEVEL_IDS: GameLevel[] = [
  GameLevel.Tutorial,
  GameLevel.ResourceHunt,
  GameLevel.ResourceGoal1,
  GameLevel.InvertedControls,
  GameLevel.StaticHazards,
  GameLevel.ResourceGoal2,
  GameLevel.RichHunt,
  GameLevel.DarkZone,
  GameLevel.StaticInverted,
  GameLevel.DarkStatic,
  GameLevel.DarkInverted,
  GameLevel.RichHuntPlus,
  GameLevel.RichHuntPlusDark,
  GameLevel.RichHuntPlusChaos,
  GameLevel.Survival,
];

function getShipSpritePath(type: ShipType, color: PlayerColor): string {
  const prefix = getShipSpritePrefix(type);
  const colorName = COLOR_OPTIONS.find((c) => c.value === color)?.key ?? 'blue';
  return `./assets/${prefix}_${colorName}.png`;
}

function formatRecordTime(sec: number, lang: Language): string {
  const clamped = Math.max(0, sec);
  if (clamped >= 60) {
    const mins = Math.floor(clamped / 60);
    const rem = Math.floor(clamped % 60);
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  }
  return `${clamped.toFixed(1)}${lang === 'en' ? 's' : 'с'}`;
}

export const MenuOverlays = React.memo(function MenuOverlays({
  screen,
  customTab,
  tutorialIntroStep,
  introAlert,
  controlsRepairRequired,
  lightingRepairRequired,
  progress,
  language,
  difficulty,
  shipType,
  playerColor,
  backgroundStyle,
  rebindingAction,
  summary,
  onNavigate,
  onOpenCustomization,
  onChangeCustomTab,
  onStartLevel,
  onAdvanceTutorialIntro,
  onDismissIntroAlert,
  onResume,
  onRestart,
  onNextLevel,
  onChangeDifficulty,
  onChangeShipType,
  onChangeColor,
  onChangeBackground,
  onChangeLanguage,
  isFullscreen,
  onChangeFullscreen,
  onToggleMasterSound,
  onToggleUiSound,
  onToggleFxSound,
  onToggleMouseControl,
  onToggleScreenShake,
  onToggleParticles,
  onStartRebind,
  onResetKeyBindings,
  showExitConfirm,
  onRequestExit,
  onConfirmExit,
  onCancelExit,
}: MenuOverlaysProps) {
  const [settingsCategory, setSettingsCategory] = useState<'game' | 'interface'>('game');
  const t = getTranslations(language);

  // Tutorial pre-level briefing modals
  if (screen === GameScreen.Playing && tutorialIntroStep !== 'none') {
    if (tutorialIntroStep === 'debris') {
      return (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl rounded-[4px] border-2 border-[#2dd4bf] bg-[#161b22] p-6 sm:p-7 shadow-[8px_8px_0px_#000]">
            <div className="text-xs font-bold uppercase tracking-wider text-[#2dd4bf]">
              {t.tutBriefing1}
            </div>
            <h2 className="mt-1 font-display text-3xl uppercase text-white">{t.tutTitle1}</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#8b949e]">{t.tutDesc1}</p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] p-3">
                <img
                  src="./assets/iron.png"
                  alt={t.metalTitle}
                  className="pixel-sprite h-9 w-9 shrink-0 object-contain"
                />
                <div className="text-xs font-bold uppercase text-[#cbd5e1]">{t.metalTitle}</div>
              </div>

              <div className="flex items-center gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] p-3">
                <img
                  src="./assets/gold.png"
                  alt={t.goldTitle}
                  className="pixel-sprite h-9 w-9 shrink-0 object-contain"
                />
                <div className="text-xs font-bold uppercase text-[#fbbf24]">{t.goldTitle}</div>
              </div>

              <div className="flex items-center gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] p-3">
                <img
                  src="./assets/diamond.png"
                  alt={t.diamondTitle}
                  className="pixel-sprite h-9 w-9 shrink-0 object-contain"
                />
                <div className="text-xs font-bold uppercase text-[#38bdf8]">{t.diamondTitle}</div>
              </div>

              <div className="flex items-center gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] p-3">
                <img
                  src="./assets/fuel.png"
                  alt={t.fuelTitle}
                  className="pixel-sprite h-9 w-9 shrink-0 object-contain"
                />
                <div className="text-xs font-bold uppercase text-[#fb923c]">{t.fuelTitle}</div>
              </div>

              <div className="flex items-center gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] p-3">
                <img
                  src="./assets/energy.png"
                  alt={t.energyTitle}
                  className="pixel-sprite h-9 w-9 shrink-0 object-contain"
                />
                <div className="text-xs font-bold uppercase text-[#4ade80]">{t.energyTitle}</div>
              </div>

              <div className="flex items-center gap-3 rounded-[4px] border-2 border-[#f43f5e]/60 bg-[#0d1117] p-3">
                <img
                  src="./assets/meteor.png"
                  alt={t.meteorTitle}
                  className="pixel-sprite h-9 w-9 shrink-0 object-contain"
                />
                <div className="text-xs font-bold uppercase text-[#f43f5e]">{t.meteorTitle}</div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate(GameScreen.Menu)}
                className="arcade-btn rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-5 py-3 text-xs font-bold uppercase text-[#8b949e] hover:text-white cursor-pointer"
              >
                {t.menu}
              </button>
              <button
                type="button"
                onClick={onAdvanceTutorialIntro}
                className="arcade-btn rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-8 py-3 text-xs font-bold uppercase text-black cursor-pointer"
              >
                {t.next}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-xl rounded-[4px] border-2 border-[#2dd4bf] bg-[#161b22] p-6 sm:p-7 shadow-[8px_8px_0px_#000]">
          <div className="text-xs font-bold uppercase tracking-wider text-[#2dd4bf]">
            {t.tutBriefing2}
          </div>
          <h2 className="mt-1 font-display text-3xl uppercase text-white">{t.tutTitle2}</h2>
          <p className="mt-2 text-xs leading-relaxed text-[#8b949e]">{t.tutDesc2}</p>

          <div className="mt-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4 py-3">
              <span className="text-xs font-bold uppercase text-[#e6edf3]">{t.keyboardLabel}</span>
              <span className="text-xs text-[#2dd4bf]">{t.keyboardDesc}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4 py-3">
              <span className="text-xs font-bold uppercase text-[#e6edf3]">{t.mouseLabel}</span>
              <span className="text-xs text-[#2dd4bf]">{t.mouseDesc}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4 py-3">
              <span className="text-xs font-bold uppercase text-[#e6edf3]">{t.systemLabel}</span>
              <span className="text-xs text-[#fbbf24]">{t.systemDesc}</span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate(GameScreen.Menu)}
              className="arcade-btn rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-5 py-3 text-xs font-bold uppercase text-[#8b949e] hover:text-white cursor-pointer"
            >
              {t.menu}
            </button>
            <button
              type="button"
              onClick={onAdvanceTutorialIntro}
              className="arcade-btn rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-8 py-3 text-xs font-bold uppercase text-black cursor-pointer"
            >
              {t.next}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pre-level module malfunction notification modal
  if (screen === GameScreen.Playing && introAlert !== 'none') {
    const title =
      introAlert === 'both'
        ? t.alertBothTitle
        : introAlert === 'lighting'
        ? t.alertLightingTitle
        : t.alertControlsTitle;

    const desc =
      introAlert === 'both'
        ? t.alertBothDesc
        : introAlert === 'lighting'
        ? t.alertLightingDesc
        : t.alertControlsDesc;

    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-lg rounded-[4px] border-2 border-[#f43f5e] bg-[#161b22] p-6 sm:p-7 shadow-[8px_8px_0px_#000]">
          <div className="text-xs font-bold uppercase tracking-wider text-[#f43f5e]">
            {t.alertKicker}
          </div>
          <h2 className="mt-1 font-display text-2xl uppercase leading-tight text-white sm:text-3xl">
            {title}
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-[#8b949e]">{desc}</p>

          <div className="mt-5 flex flex-col gap-2.5">
            {(introAlert === 'lighting' || introAlert === 'both') && (
              <div className="flex items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4 py-2.5 text-xs">
                <span className="font-bold uppercase text-[#e6edf3]">{t.repairLightingLabel}</span>
                <span className="font-mono-num font-bold text-[#fbbf24]">
                  {t.resourcesCount(lightingRepairRequired)}
                </span>
              </div>
            )}
            {(introAlert === 'controls' || introAlert === 'both') && (
              <div className="flex items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4 py-2.5 text-xs">
                <span className="font-bold uppercase text-[#e6edf3]">{t.repairControlsLabel}</span>
                <span className="font-mono-num font-bold text-[#fbbf24]">
                  {t.resourcesCount(controlsRepairRequired)}
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate(GameScreen.LevelSelection)}
              className="arcade-btn rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-5 py-3 text-xs font-bold uppercase text-[#8b949e] hover:text-white cursor-pointer"
            >
              {t.back}
            </button>
            <button
              type="button"
              onClick={onDismissIntroAlert}
              className="arcade-btn rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-8 py-3 text-xs font-bold uppercase text-black cursor-pointer"
            >
              {t.start}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === GameScreen.Playing) return null;

  const activeDiff = DIFFICULTIES.find((d) => d.value === difficulty) ?? DIFFICULTIES[1];

  if (screen === GameScreen.Menu) {
    return (
      <div className="relative z-30 flex h-full w-full flex-col items-center justify-center p-5 sm:p-10">
        {/* Center Hero Stage */}
        <div className="mx-auto flex w-full max-w-[920px] flex-col items-center justify-center text-center">
          <h1 className="font-display arcade-title-shadow mb-5 text-5xl uppercase leading-none tracking-tight text-white sm:text-7xl">
            Astral Scavenger
          </h1>
          <p className="mb-9 max-w-[680px] text-sm leading-relaxed text-[#8b949e] sm:text-base">
            {t.menuDesc}
          </p>

          <div className="flex w-full max-w-[280px] flex-col gap-3">
            <button
              type="button"
              onClick={() => onNavigate(GameScreen.LevelSelection)}
              className="arcade-btn w-full rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-8 py-3.5 text-sm font-bold uppercase text-black whitespace-nowrap cursor-pointer"
            >
              {t.startGame}
            </button>
            <button
              type="button"
              onClick={() => onOpenCustomization('hangar')}
              className="arcade-btn w-full rounded-[4px] border-2 border-[#30363d] bg-[#21262d] px-7 py-3.5 text-sm font-bold uppercase text-[#e6edf3] hover:border-[#2dd4bf] whitespace-nowrap cursor-pointer"
            >
              {t.hangar}
            </button>
            <button
              type="button"
              onClick={() => onOpenCustomization('settings')}
              className="arcade-btn w-full rounded-[4px] border-2 border-[#30363d] bg-[#161b22] px-7 py-3.5 text-sm font-bold uppercase text-[#e6edf3] hover:border-[#2dd4bf] whitespace-nowrap cursor-pointer"
            >
              {t.settings}
            </button>
            <button
              type="button"
              onClick={onRequestExit}
              className="arcade-btn w-full rounded-[4px] border-2 border-[#30363d] bg-[#161b22] px-7 py-3.5 text-sm font-bold uppercase text-[#f43f5e] hover:border-[#f43f5e] whitespace-nowrap cursor-pointer"
            >
              {t.exitGame}
            </button>
          </div>
        </div>

        {showExitConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-confirm-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <div className="flex w-full max-w-sm flex-col rounded-[4px] border-2 border-[#30363d] bg-[#161b22] p-6 text-center shadow-[8px_8px_0px_#000]">
              <h2
                id="exit-confirm-title"
                className="font-display text-3xl uppercase leading-tight text-white"
              >
                {t.exitConfirmTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#cbd5e1]">{t.exitConfirmDesc}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onCancelExit}
                  className="arcade-btn w-full rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-4 py-3 text-xs font-bold uppercase text-black whitespace-nowrap cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={onConfirmExit}
                  className="arcade-btn w-full rounded-[4px] border-2 border-[#f43f5e] bg-[#21262d] px-4 py-3 text-xs font-bold uppercase text-[#f43f5e] hover:bg-[#f43f5e] hover:text-white whitespace-nowrap cursor-pointer"
                >
                  {t.exitConfirmYes}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen === GameScreen.LevelSelection) {
    return (
      <div className="relative z-30 flex h-full w-full flex-col overflow-y-auto p-4 sm:p-8">
        <div className="mx-auto w-full max-w-5xl rounded-[4px] border-2 border-[#30363d] bg-[#161b22] p-5 sm:p-7 shadow-[8px_8px_0px_#000]">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#30363d] pb-4">
            <div>
              <h2 className="font-display text-3xl uppercase tracking-tight text-white">
                {t.selectLevel}
              </h2>
              <p className="mt-1 text-xs uppercase tracking-wider text-[#8b949e]">
                {t.completedOf15(progress.completedLevels.length)} · {t.difficulty}:{' '}
                <span className="font-bold text-[#fbbf24]">{activeDiff.label}</span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenCustomization('hangar')}
                className="arcade-btn rounded-[4px] border-2 border-[#30363d] bg-[#21262d] px-4 py-2 text-xs font-bold uppercase text-[#e6edf3] hover:border-[#2dd4bf] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hangar}
              </button>
              <button
                type="button"
                onClick={() => onNavigate(GameScreen.Menu)}
                className="arcade-btn rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-4 py-2 text-xs font-bold uppercase text-black whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.menu}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-3">
            {ALL_LEVEL_IDS.map((lvl) => {
              const isCompleted = progress.completedLevels.includes(lvl);
              const isEndless = lvl === GameLevel.Survival;
              const unlocked = isLevelUnlocked(lvl, progress.completedLevels);
              const bestTime = isEndless ? progress.bestSurvivalTime : progress.bestTimes[lvl] ?? 0;

              return (
                <button
                  key={lvl}
                  type="button"
                  disabled={!unlocked}
                  aria-disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) onStartLevel(lvl);
                  }}
                  className={`group flex flex-col justify-between rounded-[4px] border-2 p-4 text-left ${
                    unlocked
                      ? `arcade-btn bg-[#0d1117] cursor-pointer ${
                          isEndless
                            ? 'border-[#2dd4bf]/70 hover:border-[#2dd4bf]'
                            : 'border-[#30363d] hover:border-[#2dd4bf]'
                        }`
                      : 'border-[#21262d] bg-[#090c10] cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-display uppercase transition-colors ${
                        isEndless ? 'text-lg leading-tight' : 'text-xl'
                      } ${
                        unlocked
                          ? isEndless
                            ? 'text-[#2dd4bf] group-hover:text-white'
                            : 'text-white group-hover:text-[#fbbf24]'
                          : 'text-[#6e7681]'
                      }`}
                    >
                      {isEndless ? t.endlessLevel : t.levelPadded(lvl)}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#30363d] pt-2.5 text-[11px] uppercase">
                    <span
                      className={
                        !unlocked
                          ? 'font-bold text-[#f43f5e]'
                          : isCompleted
                          ? 'font-bold text-[#4ade80]'
                          : 'text-[#8b949e]'
                      }
                    >
                      {!unlocked ? t.locked : isCompleted ? t.cleared : t.available}
                    </span>
                    {bestTime > 0 && (
                      <span className="font-mono-num shrink-0 text-[#fbbf24]">
                        {t.best}: {formatRecordTime(bestTime, language)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (screen === GameScreen.Customization) {
    const activeBg = BG_OPTIONS.find((b) => b.value === backgroundStyle) ?? BG_OPTIONS[0];
    const shipSpeed = getShipSpeed(shipType);
    const shipOptions: Array<{
      value: ShipType;
      fullName: string;
      shortName: string;
      desc: string;
    }> = [
      {
        value: ShipType.Harvester,
        fullName: t.harvesterShip,
        shortName: t.harvesterShort,
        desc: t.harvesterDesc,
      },
      {
        value: ShipType.Cargo,
        fullName: t.cargoShip,
        shortName: t.cargoShort,
        desc: t.cargoDesc,
      },
      {
        value: ShipType.Transport,
        fullName: t.transportShip,
        shortName: t.transportShort,
        desc: t.transportDesc,
      },
      {
        value: ShipType.Interceptor,
        fullName: t.interceptorShip,
        shortName: t.interceptorShort,
        desc: t.interceptorDesc,
      },
    ];
    const activeShip = shipOptions.find((s) => s.value === shipType) ?? shipOptions[0];

    return (
      <div className="relative z-30 flex h-full w-full flex-col overflow-y-auto p-3 sm:p-4">
        <div className="mx-auto my-auto w-full max-w-5xl rounded-[4px] border-2 border-[#30363d] bg-[#161b22] p-4 shadow-[8px_8px_0px_#000]">
          {/* Header */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#30363d] pb-2.5">
            <h2 className="font-display text-3xl uppercase tracking-tight text-white">
              {customTab === 'settings' ? t.settings : t.hangar}
            </h2>

            <button
              type="button"
              onClick={() => onNavigate(GameScreen.Menu)}
              className="arcade-btn rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-5 py-2 text-xs font-bold uppercase text-black whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.done}
            </button>
          </div>

          {customTab === 'hangar' ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-stretch">
              {/* Live Ship Preview */}
              <div className="flex flex-col justify-between overflow-hidden rounded-[4px] border-2 border-[#30363d] bg-[#090c10] md:col-span-4">
                <div className="relative flex min-h-[220px] flex-1 items-center justify-center overflow-hidden p-6">
                  <img
                    src={`./assets/${activeBg.file}`}
                    alt={t.backgrounds[activeBg.value]}
                    className="absolute inset-0 h-full w-full object-cover opacity-70"
                  />
                  <div className="relative z-10 flex flex-col items-center">
                    <img
                      src={getShipSpritePath(shipType, playerColor)}
                      alt={activeShip.fullName}
                      className="pixel-sprite h-24 w-24 object-contain drop-shadow-[0_0_16px_rgba(45,212,191,0.45)]"
                    />
                  </div>
                </div>
                <div className="border-t-2 border-[#30363d] bg-[#0d1117] px-4 py-3">
                  <div className="text-sm font-bold uppercase text-white">
                    {activeShip.fullName}
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[#2dd4bf] font-mono-num">
                    <span>
                      {t.speedLabel}: {shipSpeed}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ship Configuration */}
              <div className="flex flex-col justify-center gap-5 md:col-span-8">
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-[#8b949e]">
                    <span>{t.shipType}</span>
                    <span className="font-mono-num text-[#fbbf24]">
                      {t.totalResourcesLabel(progress.totalResourcesCollected)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {shipOptions.map((s) => {
                      const req = getShipUnlockRequirement(s.value);
                      const unlocked = isShipUnlocked(s.value, progress.totalResourcesCollected);
                      const pct =
                        req > 0
                          ? Math.min(100, Math.round((progress.totalResourcesCollected / req) * 100))
                          : 100;

                      return (
                        <button
                          key={s.value}
                          type="button"
                          disabled={!unlocked}
                          aria-disabled={!unlocked}
                          onClick={() => {
                            if (unlocked) onChangeShipType(s.value);
                          }}
                          className={`flex items-center gap-3 rounded-[4px] border-2 px-3.5 py-2.5 text-left text-xs transition-colors ${
                            !unlocked
                              ? 'border-[#21262d] bg-[#090c10] text-[#6e7681] cursor-not-allowed'
                              : shipType === s.value
                              ? 'border-[#2dd4bf] bg-[#2dd4bf]/10 text-white cursor-pointer'
                              : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white cursor-pointer'
                          }`}
                        >
                          <img
                            src={getShipSpritePath(s.value, playerColor)}
                            alt={s.fullName}
                            className={`pixel-sprite h-10 w-10 shrink-0 object-contain ${
                              unlocked ? '' : 'opacity-40 grayscale'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold uppercase truncate">{s.shortName}</span>
                              {!unlocked && (
                                <span className="shrink-0 text-[10px] font-bold uppercase text-[#f43f5e]">
                                  {t.locked}
                                </span>
                              )}
                            </div>
                            {unlocked ? (
                              <div className="mt-0.5 text-[11px] opacity-80 whitespace-nowrap">
                                {s.desc}
                              </div>
                            ) : (
                              <div className="mt-1">
                                <div className="font-mono-num text-[10px] uppercase text-[#fbbf24]">
                                  {t.shipUnlockProgress(progress.totalResourcesCollected, req)}
                                </div>
                                <div className="mt-1 h-1 w-full overflow-hidden bg-[#161b22]">
                                  <div
                                    className="h-full bg-[#fbbf24]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8b949e]">
                    {t.hullColor}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {COLOR_OPTIONS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => onChangeColor(c.value)}
                        className={`flex items-center gap-2 rounded-[4px] border-2 px-3 py-2.5 text-xs font-bold uppercase transition-colors cursor-pointer ${
                          playerColor === c.value
                            ? 'border-[#e6edf3] bg-[#21262d] text-white'
                            : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                        }`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 border border-black/40"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="truncate">{t.colors[c.value]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Settings Category Tabs: Game / Interface */}
              <div
                role="tablist"
                aria-label={t.settings}
                className="grid grid-cols-2 gap-3 border-b border-[#30363d] pb-2.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={settingsCategory === 'game'}
                  onClick={() => setSettingsCategory('game')}
                  className={`w-full rounded-[4px] border-2 px-6 py-1.5 font-display text-xl uppercase tracking-wide transition-colors cursor-pointer ${
                    settingsCategory === 'game'
                      ? 'border-[#fbbf24] bg-[#fbbf24]/15 text-[#fbbf24]'
                      : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                  }`}
                >
                  {t.settingsGameTab}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={settingsCategory === 'interface'}
                  onClick={() => setSettingsCategory('interface')}
                  className={`w-full rounded-[4px] border-2 px-6 py-1.5 font-display text-xl uppercase tracking-wide transition-colors cursor-pointer ${
                    settingsCategory === 'interface'
                      ? 'border-[#fbbf24] bg-[#fbbf24]/15 text-[#fbbf24]'
                      : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                  }`}
                >
                  {t.settingsInterfaceTab}
                </button>
              </div>

              {settingsCategory === 'game' ? (
                <div className="flex flex-col gap-5">
                  <div>
                    <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8b949e]">
                      {t.gameDifficulty}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {DIFFICULTIES.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => onChangeDifficulty(d.value)}
                          className={`flex h-12 w-full items-center justify-center rounded-[4px] border-2 px-4 text-xs font-bold uppercase transition-colors cursor-pointer ${
                            difficulty === d.value
                              ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]'
                              : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#8b949e]">
                      <span>{t.sectorBackground}</span>
                      <span className="text-[#2dd4bf]">{t.backgrounds[activeBg.value]}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                      {BG_OPTIONS.map((bg) => (
                        <button
                          key={bg.value}
                          type="button"
                          onClick={() => onChangeBackground(bg.value)}
                          title={t.backgrounds[bg.value]}
                          aria-label={t.backgrounds[bg.value]}
                          aria-pressed={backgroundStyle === bg.value}
                          className={`overflow-hidden rounded-[4px] border-2 transition-all cursor-pointer ${
                            backgroundStyle === bg.value
                              ? 'border-[#2dd4bf]'
                              : 'border-[#30363d] opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={`./assets/${bg.file}`}
                            alt={t.backgrounds[bg.value]}
                            className="h-16 w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t-2 border-[#30363d] pt-3.5">
                    <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#8b949e]">
                      {t.gameplayOptions}
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex h-12 items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4">
                        <div className="text-xs font-bold uppercase text-[#e6edf3]">
                          {t.mouseControlLabel}
                        </div>
                        <button
                          type="button"
                          aria-pressed={progress.mouseControl}
                          onClick={onToggleMouseControl}
                          className={`arcade-btn flex h-8 min-w-[68px] items-center justify-center rounded-[4px] border-2 px-3 text-xs font-bold uppercase whitespace-nowrap cursor-pointer ${
                            progress.mouseControl
                              ? 'border-[#2dd4bf] bg-[#21262d] text-[#2dd4bf]'
                              : 'border-[#30363d] bg-[#161b22] text-[#8b949e]'
                          }`}
                        >
                          {progress.mouseControl ? t.on : t.off}
                        </button>
                      </div>

                      <div className="flex h-12 items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4">
                        <div className="text-xs font-bold uppercase text-[#e6edf3]">
                          {t.screenShakeLabel}
                        </div>
                        <button
                          type="button"
                          aria-pressed={progress.screenShake}
                          onClick={onToggleScreenShake}
                          className={`arcade-btn flex h-8 min-w-[68px] items-center justify-center rounded-[4px] border-2 px-3 text-xs font-bold uppercase whitespace-nowrap cursor-pointer ${
                            progress.screenShake
                              ? 'border-[#2dd4bf] bg-[#21262d] text-[#2dd4bf]'
                              : 'border-[#30363d] bg-[#161b22] text-[#8b949e]'
                          }`}
                        >
                          {progress.screenShake ? t.on : t.off}
                        </button>
                      </div>

                      <div className="flex h-12 items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4">
                        <div className="text-xs font-bold uppercase text-[#e6edf3]">
                          {t.particlesLabel}
                        </div>
                        <button
                          type="button"
                          aria-pressed={progress.particlesEnabled}
                          onClick={onToggleParticles}
                          className={`arcade-btn flex h-8 min-w-[68px] items-center justify-center rounded-[4px] border-2 px-3 text-xs font-bold uppercase whitespace-nowrap cursor-pointer ${
                            progress.particlesEnabled
                              ? 'border-[#2dd4bf] bg-[#21262d] text-[#2dd4bf]'
                              : 'border-[#30363d] bg-[#161b22] text-[#8b949e]'
                          }`}
                        >
                          {progress.particlesEnabled ? t.on : t.off}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {/* Language Selector */}
                  <div>
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#8b949e]">
                      {t.languageLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={language === 'ru'}
                        onClick={() => onChangeLanguage('ru')}
                        className={`flex h-8 w-full items-center justify-center rounded-[4px] border-2 px-4 text-xs font-bold uppercase whitespace-nowrap transition-colors cursor-pointer ${
                          language === 'ru'
                            ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]'
                            : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                        }`}
                      >
                        Русский
                      </button>
                      <button
                        type="button"
                        aria-pressed={language === 'en'}
                        onClick={() => onChangeLanguage('en')}
                        className={`flex h-8 w-full items-center justify-center rounded-[4px] border-2 px-4 text-xs font-bold uppercase whitespace-nowrap transition-colors cursor-pointer ${
                          language === 'en'
                            ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]'
                            : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  {/* Screen Mode Selector */}
                  <div>
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#8b949e]">
                      {t.screenModeLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={!isFullscreen}
                        onClick={() => onChangeFullscreen(false)}
                        className={`flex h-8 w-full items-center justify-center rounded-[4px] border-2 px-4 text-xs font-bold uppercase whitespace-nowrap transition-colors cursor-pointer ${
                          !isFullscreen
                            ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]'
                            : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                        }`}
                      >
                        {t.windowedMode}
                      </button>
                      <button
                        type="button"
                        aria-pressed={isFullscreen}
                        onClick={() => onChangeFullscreen(true)}
                        className={`flex h-8 w-full items-center justify-center rounded-[4px] border-2 px-4 text-xs font-bold uppercase whitespace-nowrap transition-colors cursor-pointer ${
                          isFullscreen
                            ? 'border-[#2dd4bf] bg-[#2dd4bf]/15 text-[#2dd4bf]'
                            : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-white'
                        }`}
                      >
                        {t.fullscreenMode}
                      </button>
                    </div>
                  </div>

                  {/* Audio Settings */}
                  <div className="border-t-2 border-[#30363d] pt-2">
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#8b949e]">
                      {t.audioSettings}
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex h-8 items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4">
                        <div className="text-xs font-bold uppercase text-[#e6edf3]">
                          {t.soundMaster}
                        </div>
                        <button
                          type="button"
                          aria-label={`${t.soundMaster}: ${progress.masterSound ? t.on : t.off}`}
                          aria-pressed={progress.masterSound}
                          onClick={onToggleMasterSound}
                          className={`arcade-btn flex h-5 min-w-[68px] items-center justify-center rounded-[4px] border-2 px-3 text-[11px] leading-none font-bold uppercase whitespace-nowrap cursor-pointer ${
                            progress.masterSound
                              ? 'border-[#2dd4bf] bg-[#21262d] text-[#2dd4bf]'
                              : 'border-[#30363d] bg-[#161b22] text-[#8b949e]'
                          }`}
                        >
                          {progress.masterSound ? t.on : t.off}
                        </button>
                      </div>

                      <div
                        className={`flex h-8 items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4 ${
                          progress.masterSound ? '' : 'opacity-55'
                        }`}
                      >
                        <div className="text-xs font-bold uppercase text-[#e6edf3]">{t.soundUi}</div>
                        <button
                          type="button"
                          aria-label={`${t.soundUi}: ${progress.uiSound ? t.on : t.off}`}
                          aria-pressed={progress.uiSound}
                          onClick={onToggleUiSound}
                          className={`arcade-btn flex h-5 min-w-[68px] items-center justify-center rounded-[4px] border-2 px-3 text-[11px] leading-none font-bold uppercase whitespace-nowrap cursor-pointer ${
                            progress.uiSound
                              ? 'border-[#2dd4bf] bg-[#21262d] text-[#2dd4bf]'
                              : 'border-[#30363d] bg-[#161b22] text-[#8b949e]'
                          }`}
                        >
                          {progress.uiSound ? t.on : t.off}
                        </button>
                      </div>

                      <div
                        className={`flex h-8 items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4 ${
                          progress.masterSound ? '' : 'opacity-55'
                        }`}
                      >
                        <div className="text-xs font-bold uppercase text-[#e6edf3]">{t.soundFx}</div>
                        <button
                          type="button"
                          aria-label={`${t.soundFx}: ${progress.fxSound ? t.on : t.off}`}
                          aria-pressed={progress.fxSound}
                          onClick={onToggleFxSound}
                          className={`arcade-btn flex h-5 min-w-[68px] items-center justify-center rounded-[4px] border-2 px-3 text-[11px] leading-none font-bold uppercase whitespace-nowrap cursor-pointer ${
                            progress.fxSound
                              ? 'border-[#2dd4bf] bg-[#21262d] text-[#2dd4bf]'
                              : 'border-[#30363d] bg-[#161b22] text-[#8b949e]'
                          }`}
                        >
                          {progress.fxSound ? t.on : t.off}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Key Bindings */}
                  <div className="border-t-2 border-[#30363d] pt-2">
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#8b949e]">
                        {t.keyBindingsTitle}
                      </span>
                      <button
                        type="button"
                        onClick={onResetKeyBindings}
                        className="rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-3 py-0.5 text-[11px] leading-none font-bold uppercase text-[#8b949e] hover:border-[#fbbf24] hover:text-white cursor-pointer"
                      >
                        {t.resetKeysLabel}
                      </button>
                    </div>
                    <div className="flex flex-col gap-1">
                      {(
                        [
                          ['up', t.keyUp],
                          ['down', t.keyDown],
                          ['left', t.keyLeft],
                          ['right', t.keyRight],
                          ['pause', t.keyPause],
                          ['restart', t.keyRestart],
                        ] as Array<[keyof KeyBindings, string]>
                      ).map(([action, label]) => {
                        const isListening = rebindingAction === action;
                        return (
                          <div
                            key={action}
                            className="flex h-[26px] items-center justify-between gap-3 rounded-[4px] border-2 border-[#30363d] bg-[#0d1117] px-4"
                          >
                            <span className="text-xs font-bold uppercase text-[#e6edf3]">
                              {label}
                            </span>
                            <button
                              type="button"
                              onClick={() => onStartRebind(action)}
                              className={`flex h-[18px] min-w-[68px] items-center justify-center rounded-[4px] border-2 px-3 font-mono-num text-[11px] leading-none font-bold uppercase whitespace-nowrap cursor-pointer ${
                                isListening
                                  ? 'border-[#fbbf24] bg-[#fbbf24]/20 text-[#fbbf24]'
                                  : 'border-[#30363d] bg-[#161b22] text-[#2dd4bf] hover:border-[#2dd4bf]'
                              }`}
                            >
                              {isListening
                                ? t.keyPressPrompt
                                : formatKeyCode(progress.keyBindings[action])}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Pause / LevelComplete / GameOver Modals
  const levelLabel =
    summary.level === GameLevel.Tutorial
      ? t.tutorial
      : summary.level === GameLevel.Survival
      ? t.endlessLevel
      : t.levelShort(summary.level);

  const primaryModalBtnClass =
    'arcade-btn w-full rounded-[4px] border-2 border-[#f59e0b] bg-[#fbbf24] px-4 py-3 text-xs font-bold uppercase text-black cursor-pointer';
  const secondaryModalBtnClass =
    'arcade-btn w-full rounded-[4px] border-2 border-[#30363d] bg-[#21262d] px-4 py-3 text-xs font-bold uppercase text-[#e6edf3] hover:border-[#2dd4bf] cursor-pointer';

  if (screen === GameScreen.Pause) {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
        <div className="flex min-h-[328px] w-full max-w-sm flex-col rounded-[4px] border-2 border-[#30363d] bg-[#161b22] p-6 text-center shadow-[8px_8px_0px_#000]">
          <div className="flex flex-1 flex-col items-center justify-center pb-4 text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-[#8b949e]">
              {levelLabel}
            </div>
            <h2 className="mt-1 font-display text-3xl uppercase leading-tight text-white">
              {t.paused}
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            <button type="button" onClick={onResume} className={primaryModalBtnClass}>
              {t.resume}
            </button>
            <button type="button" onClick={onRestart} className={secondaryModalBtnClass}>
              {t.restart}
            </button>
            <button
              type="button"
              onClick={() => onNavigate(GameScreen.Menu)}
              className={secondaryModalBtnClass}
            >
              {t.mainMenu}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === GameScreen.LevelComplete) {
    const hasNext = summary.level < GameLevel.Survival;
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
        <div className="flex min-h-[328px] w-full max-w-sm flex-col rounded-[4px] border-2 border-[#4ade80] bg-[#161b22] p-6 text-center shadow-[8px_8px_0px_#000]">
          <div className="flex flex-1 flex-col items-center justify-center pb-4 text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-[#4ade80]">
              {levelLabel}
            </div>
            <h2 className="mt-1 font-display text-3xl uppercase leading-tight text-white">
              {t.levelComplete}
            </h2>
            {summary.isNewRecord && (
              <div className="mt-1.5 text-xs font-bold uppercase text-[#fbbf24]">
                {t.newRecord}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {hasNext && (
              <button type="button" onClick={onNextLevel} className={primaryModalBtnClass}>
                {t.nextLevel}
              </button>
            )}
            <button type="button" onClick={onRestart} className={secondaryModalBtnClass}>
              {t.playAgain}
            </button>
            <button
              type="button"
              onClick={() => onNavigate(GameScreen.Menu)}
              className={secondaryModalBtnClass}
            >
              {t.mainMenu}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // GameOverScreen
  const failTitle =
    summary.gameOverReason === 'fuel'
      ? t.failFuel
      : summary.gameOverReason === 'hazard'
      ? t.failHazard
      : t.failHull;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
      <div className="flex min-h-[328px] w-full max-w-sm flex-col rounded-[4px] border-2 border-[#f43f5e] bg-[#161b22] p-6 text-center shadow-[8px_8px_0px_#000]">
        <div className="flex flex-1 flex-col items-center justify-center pb-4 text-center">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8b949e]">
            {levelLabel}
          </div>
          <h2 className="mt-1 font-display text-3xl uppercase leading-tight text-[#f43f5e]">
            {failTitle}
          </h2>
          {summary.isNewRecord && (
            <div className="mt-1.5 text-xs font-bold uppercase text-[#fbbf24]">
              {t.newSectorRecord}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <button type="button" onClick={onRestart} className={primaryModalBtnClass}>
            {t.tryAgain}
          </button>
          <button
            type="button"
            onClick={() => onOpenCustomization('settings')}
            className={secondaryModalBtnClass}
          >
            {t.settings}
          </button>
          <button
            type="button"
            onClick={() => onNavigate(GameScreen.Menu)}
            className={secondaryModalBtnClass}
          >
            {t.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
});
