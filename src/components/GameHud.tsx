import React from 'react';
import { getTranslations, Language } from '../game/i18n';
import { GameDifficulty, GameLevel, getMaxHealthForDifficulty } from '../game/types';

export interface HudSnapshot {
  level: GameLevel;
  score: number;
  resourceScore: number;
  requiredScore: number;
  usesResourceGoals: boolean;
  collectedMetal: number;
  requiredMetal: number;
  collectedGold: number;
  requiredGold: number;
  collectedDiamond: number;
  requiredDiamond: number;
  health: number;
  difficulty: GameDifficulty;
  timeLeft: number;
  maxTime: number;
  elapsedTime: number;
  isInverted: boolean;
  isDark: boolean;
  tutorialIntroStep: 'none' | 'debris' | 'controls';
  tutorialStage: number;
  tutorialMoveProgress: number;
  tutorialStage2Resources: number;
  tutorialStage3Fuel: number;
  tutorialStage4Diamond: number;
  introAlert: 'none' | 'controls' | 'lighting' | 'both';
  controlsDamaged: boolean;
  lightingDamaged: boolean;
  controlsRepairProgress: number;
  controlsRepairRequired: number;
  lightingRepairProgress: number;
  lightingRepairRequired: number;
  moduleNoticeText: string;
  moduleNoticeKind: 'none' | 'warning' | 'repaired';
}

interface GameHudProps {
  hud: HudSnapshot;
  language: Language;
}

function formatSeconds(sec: number, lang: Language): string {
  const clamped = Math.max(0, sec);
  if (clamped >= 60) {
    const mins = Math.floor(clamped / 60);
    const rem = Math.floor(clamped % 60);
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  }
  return `${clamped.toFixed(1)}${lang === 'en' ? 's' : 'с'}`;
}

export const GameHud = React.memo(function GameHud({ hud, language }: GameHudProps) {
  if (
    (hud.level === GameLevel.Tutorial && hud.tutorialIntroStep !== 'none') ||
    hud.introAlert !== 'none'
  ) {
    return null;
  }

  const t = getTranslations(language);
  const maxHealth = getMaxHealthForDifficulty(hud.difficulty);
  const healthPct = Math.max(0, Math.min(100, (hud.health / maxHealth) * 100));
  const fuelPct =
    hud.level === GameLevel.Survival
      ? Math.max(0, Math.min(100, (hud.timeLeft / 90) * 100))
      : hud.maxTime === Number.POSITIVE_INFINITY
      ? 100
      : Math.max(0, Math.min(100, (hud.timeLeft / hud.maxTime) * 100));

  const lowFuel = hud.timeLeft < 10;
  const lowHull = hud.health <= 1;

  const isTutorial = hud.level === GameLevel.Tutorial;

  const tutorialQuest = (() => {
    if (hud.tutorialStage === 1) {
      const pct = Math.min(100, Math.round((hud.tutorialMoveProgress / 2.0) * 100));
      return {
        step: t.questStep(1),
        title: t.quest1Title,
        desc: t.quest1Desc,
        progressLabel: `${pct}%`,
        progressPct: pct,
      };
    }
    if (hud.tutorialStage === 2) {
      const count = Math.min(4, hud.tutorialStage2Resources);
      return {
        step: t.questStep(2),
        title: t.quest2Title,
        desc: t.quest2Desc,
        progressLabel: `${count} / 4`,
        progressPct: (count / 4) * 100,
      };
    }
    if (hud.tutorialStage === 3) {
      const hasFuel = Math.min(1, hud.tutorialStage3Fuel);
      const pts = Math.min(60, hud.score);
      const pct = (hasFuel * 0.5 + (pts / 60) * 0.5) * 100;
      return {
        step: t.questStep(3),
        title: t.quest3Title,
        desc: t.quest3Desc,
        progressLabel: t.quest3Progress(hasFuel, pts),
        progressPct: pct,
      };
    }
    const hasDiamond = Math.min(1, hud.tutorialStage4Diamond);
    const pts = Math.min(100, hud.score);
    const pct = (hasDiamond * 0.5 + (pts / 100) * 0.5) * 100;
    return {
      step: t.questStep(4),
      title: t.quest4Title,
      desc: t.quest4Desc,
      progressLabel: t.quest4Progress(hasDiamond, pts),
      progressPct: pct,
    };
  })();

  const hasModulePanel =
    !isTutorial &&
    (hud.controlsDamaged || hud.lightingDamaged || hud.moduleNoticeKind === 'repaired');
  const hasRightPanel = isTutorial || hasModulePanel;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3 sm:p-4">
      <div
        className={`flex flex-wrap items-start justify-between gap-3 ${
          hasRightPanel ? '' : 'mx-auto max-w-[1260px]'
        }`}
      >
        {/* Main HUD Bar (No Sound/Pause buttons; Level + Counter + Time on one crisp larger line) */}
        <div
          className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 rounded-[4px] border-2 border-[#30363d] bg-[#161b22]/90 px-4 py-2.5 shadow-[4px_4px_0px_#000] ${
            hasRightPanel ? 'flex-1 max-w-[820px]' : 'w-full'
          }`}
        >
          {/* Left: Hull & Fuel Bars */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="w-28 sm:w-36">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[#8b949e]">{t.hull}</span>
                <span
                  className={`font-mono-num font-bold ${
                    lowHull ? 'text-[#f43f5e]' : 'text-[#2dd4bf]'
                  }`}
                >
                  {hud.health}/{maxHealth}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden border border-[#30363d] bg-[#090c10]">
                <div
                  className={`h-full w-full origin-left transition-transform duration-150 ${
                    lowHull ? 'bg-[#f43f5e]' : 'bg-[#2dd4bf]'
                  }`}
                  style={{ transform: `scaleX(${healthPct / 100})` }}
                />
              </div>
            </div>

            <div className="w-28 sm:w-36">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[#8b949e]">{t.fuel}</span>
                <span
                  className={`font-mono-num font-bold ${
                    lowFuel ? 'text-[#f43f5e]' : 'text-[#fbbf24]'
                  }`}
                >
                  {formatSeconds(hud.timeLeft, language)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden border border-[#30363d] bg-[#090c10]">
                <div
                  className={`h-full w-full origin-left ${
                    lowFuel ? 'bg-[#f43f5e]' : 'bg-[#fbbf24]'
                  }`}
                  style={{ transform: `scaleX(${fuelPct / 100})` }}
                />
              </div>
            </div>
          </div>

          {/* Right/Main Single-Line Status: Level Number · Counter · Time */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-5 text-sm sm:text-base font-bold uppercase whitespace-nowrap">
            <span className="text-[#e6edf3]">
              {isTutorial
                ? t.tutorial
                : hud.level === GameLevel.Survival
                ? t.endlessLevel
                : t.levelShort(hud.level)}
            </span>

            <span aria-hidden="true" className="text-[#30363d]">
              ·
            </span>

            {isTutorial ? (
              <span className="text-[#8b949e]">
                {t.score}: <span className="font-mono-num text-[#fbbf24]">{hud.score}</span>
              </span>
            ) : hud.level === GameLevel.Survival ? (
              <span className="text-[#8b949e]">
                {t.score}:{' '}
                <span className="font-mono-num text-[#fbbf24]">{hud.resourceScore}</span>
              </span>
            ) : hud.usesResourceGoals ? (
              <span className="flex items-center gap-3.5">
                <span className="flex items-center gap-1.5">
                  <img
                    src="./assets/iron.png"
                    alt={t.resources}
                    className="pixel-sprite h-4 w-4 object-contain"
                  />
                  <span className="font-mono-num text-[#cbd5e1]">
                    {hud.collectedMetal}/{hud.requiredMetal}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <img
                    src="./assets/gold.png"
                    alt={t.resources}
                    className="pixel-sprite h-4 w-4 object-contain"
                  />
                  <span className="font-mono-num text-[#fbbf24]">
                    {hud.collectedGold}/{hud.requiredGold}
                  </span>
                </span>
                {hud.requiredDiamond > 0 && (
                  <span className="flex items-center gap-1.5">
                    <img
                      src="./assets/diamond.png"
                      alt={t.resources}
                      className="pixel-sprite h-4 w-4 object-contain"
                    />
                    <span className="font-mono-num text-[#38bdf8]">
                      {hud.collectedDiamond}/{hud.requiredDiamond}
                    </span>
                  </span>
                )}
              </span>
            ) : (
              <span className="text-[#8b949e]">
                <span className="font-mono-num text-[#38bdf8]">
                  {hud.score}/{hud.requiredScore}
                </span>
              </span>
            )}

            {hud.level === GameLevel.Survival && (
              <>
                <span aria-hidden="true" className="text-[#30363d]">
                  ·
                </span>
                <span className="font-mono-num text-[#2dd4bf]">
                  {t.time}: {formatSeconds(hud.elapsedTime, language)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Right Progressive Tutorial Task Box */}
        {isTutorial && (
          <div className="ml-auto w-72 sm:w-80 rounded-[4px] border-2 border-[#2dd4bf] bg-[#161b22]/95 p-3.5 shadow-[4px_4px_0px_#000]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[#2dd4bf]">
              <span>{tutorialQuest.step}</span>
              <span className="font-mono-num text-[#fbbf24]">{tutorialQuest.progressLabel}</span>
            </div>
            <div className="mt-1 font-display text-lg uppercase leading-tight text-white">
              {tutorialQuest.title}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#8b949e]">{tutorialQuest.desc}</p>
            <div className="mt-2.5 h-2 w-full overflow-hidden border border-[#30363d] bg-[#090c10]">
              <div
                className="h-full w-full origin-left bg-[#2dd4bf] transition-transform duration-150"
                style={{
                  transform: `scaleX(${Math.min(1, Math.max(0, tutorialQuest.progressPct / 100))})`,
                }}
              />
            </div>
          </div>
        )}

        {/* Top-Right Live Module Malfunction / Repair Notification */}
        {hasModulePanel && (
          <div
            role="status"
            aria-live="polite"
            className={`ml-auto w-72 sm:w-80 rounded-[4px] border-2 bg-[#161b22]/95 p-3.5 shadow-[4px_4px_0px_#000] ${
              hud.controlsDamaged || hud.lightingDamaged
                ? 'border-[#f43f5e]'
                : 'border-[#4ade80]'
            }`}
          >
            {hud.controlsDamaged || hud.lightingDamaged ? (
              <div className="flex flex-col gap-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#f43f5e]">
                  {t.systemFailure}
                </div>

                {hud.lightingDamaged && (
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase text-white">
                      <span>{t.lightingModule}</span>
                      <span className="font-mono-num text-[#fbbf24]">
                        {hud.lightingRepairProgress}/{hud.lightingRepairRequired}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8b949e]">{t.lightingHint}</div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden border border-[#30363d] bg-[#090c10]">
                      <div
                        className="h-full w-full origin-left bg-[#fbbf24] transition-transform duration-150"
                        style={{
                          transform: `scaleX(${Math.min(
                            1,
                            hud.lightingRepairProgress / Math.max(1, hud.lightingRepairRequired)
                          )})`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {hud.controlsDamaged && (
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase text-white">
                      <span>{t.controlsModule}</span>
                      <span className="font-mono-num text-[#fbbf24]">
                        {hud.controlsRepairProgress}/{hud.controlsRepairRequired}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8b949e]">{t.controlsHint}</div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden border border-[#30363d] bg-[#090c10]">
                      <div
                        className="h-full w-full origin-left bg-[#f43f5e] transition-transform duration-150"
                        style={{
                          transform: `scaleX(${Math.min(
                            1,
                            hud.controlsRepairProgress / Math.max(1, hud.controlsRepairRequired)
                          )})`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#4ade80]">
                  {t.repairDone}
                </div>
                <div className="mt-1 font-display text-lg uppercase leading-tight text-white">
                  {hud.moduleNoticeText}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
