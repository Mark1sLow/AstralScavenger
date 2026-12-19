import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud, HudSnapshot } from './components/GameHud';
import { CustomizationTab, MenuOverlays, RunSummary } from './components/MenuOverlays';
import { createGameAssets } from './game/assets';
import { GameController } from './game/gameController';
import { Renderer } from './game/renderer';
import { Language } from './game/i18n';
import { soundEngine } from './game/sound';
import { loadProgress, recordLevelResult, saveProgress, SavedProgress } from './game/storage';
import {
  BackgroundStyle,
  DEFAULT_KEY_BINDINGS,
  GameDifficulty,
  GameLevel,
  GameScreen,
  KeyBindings,
  PlayerColor,
  Point,
  ShipType,
} from './game/types';

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const FIXED_STEP_MS = 1000 / 60;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<GameController | null>(null);

  const [progress, setProgress] = useState<SavedProgress>(() => {
    const loaded = loadProgress();
    soundEngine.setConfig({
      masterSound: loaded.masterSound,
      uiSound: loaded.uiSound,
      fxSound: loaded.fxSound,
    });
    return loaded;
  });
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [screen, setScreen] = useState<GameScreen>(GameScreen.Menu);
  const [customTab, setCustomTab] = useState<CustomizationTab>('hangar');
  const [language, setLanguage] = useState<Language>(progress.language);
  const [difficulty, setDifficulty] = useState<GameDifficulty>(progress.difficulty);
  const [shipType, setShipType] = useState<ShipType>(progress.selectedShipType);
  const [playerColor, setPlayerColor] = useState<PlayerColor>(progress.selectedColor);
  const [backgroundStyle, setBackgroundStyle] = useState<BackgroundStyle>(
    progress.selectedBackground
  );
  const [rebindingAction, setRebindingAction] = useState<keyof KeyBindings | null>(null);
  const rebindingRef = useRef<keyof KeyBindings | null>(null);
  rebindingRef.current = rebindingAction;
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    level: GameLevel.Tutorial,
    score: 0,
    resourceScore: 0,
    requiredScore: 100,
    usesResourceGoals: false,
    collectedMetal: 0,
    requiredMetal: 0,
    collectedGold: 0,
    requiredGold: 0,
    collectedDiamond: 0,
    requiredDiamond: 0,
    health: 3,
    difficulty: progress.difficulty,
    timeLeft: 120,
    maxTime: 120,
    elapsedTime: 0,
    isInverted: false,
    isDark: false,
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
    moduleNoticeText: '',
    moduleNoticeKind: 'none',
  });

  const [summary, setSummary] = useState<RunSummary>({
    level: GameLevel.Tutorial,
    score: 0,
    resourceScore: 0,
    collectedMetal: 0,
    collectedGold: 0,
    collectedDiamond: 0,
    totalResourcesCollected: 0,
    timeLeft: 0,
    elapsedTime: 0,
    gameOverReason: null,
    isNewRecord: false,
  });

  const formatTimeBucket = (sec: number) =>
    sec >= 60 ? Math.floor(sec) : Math.round(Math.max(0, sec) * 10);

  const syncStateToReact = useCallback((force = false) => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    const s = ctrl.getGameState();
    const lvlLogic = ctrl.getLevelLogic();

    setScreen((prev) => (prev === s.currentScreen ? prev : s.currentScreen));

    const isInverted = s.controlsDamaged;
    const isDark = s.lightingDamaged;
    const requiredScore = lvlLogic.getRequiredScoreForLevel(s.currentLevel);
    const maxTime = lvlLogic.getTimeForLevel(s.currentLevel);

    setHud((prev) => {
      if (
        !force &&
        prev.level === s.currentLevel &&
        prev.score === s.score &&
        prev.resourceScore === s.resourceScore &&
        prev.requiredScore === requiredScore &&
        prev.usesResourceGoals === s.usesResourceGoals &&
        prev.collectedMetal === s.collectedMetal &&
        prev.requiredMetal === s.requiredMetal &&
        prev.collectedGold === s.collectedGold &&
        prev.requiredGold === s.requiredGold &&
        prev.collectedDiamond === s.collectedDiamond &&
        prev.requiredDiamond === s.requiredDiamond &&
        prev.health === s.player.health &&
        prev.difficulty === s.globalDifficulty &&
        formatTimeBucket(prev.timeLeft) === formatTimeBucket(s.timeLeft) &&
        prev.maxTime === maxTime &&
        formatTimeBucket(prev.elapsedTime) === formatTimeBucket(s.elapsedTime) &&
        prev.isInverted === isInverted &&
        prev.isDark === isDark &&
        prev.tutorialIntroStep === s.tutorialIntroStep &&
        prev.tutorialStage === s.tutorialStage &&
        Math.round(prev.tutorialMoveProgress * 20) === Math.round(s.tutorialMoveProgress * 20) &&
        prev.tutorialStage2Resources === s.tutorialStage2Resources &&
        prev.tutorialStage3Fuel === s.tutorialStage3Fuel &&
        prev.tutorialStage4Diamond === s.tutorialStage4Diamond &&
        prev.introAlert === s.introAlert &&
        prev.controlsDamaged === s.controlsDamaged &&
        prev.lightingDamaged === s.lightingDamaged &&
        prev.controlsRepairProgress === s.controlsRepairProgress &&
        prev.controlsRepairRequired === s.controlsRepairRequired &&
        prev.lightingRepairProgress === s.lightingRepairProgress &&
        prev.lightingRepairRequired === s.lightingRepairRequired &&
        prev.moduleNoticeText === s.moduleNoticeText &&
        prev.moduleNoticeKind === s.moduleNoticeKind
      ) {
        return prev;
      }
      return {
        level: s.currentLevel,
        score: s.score,
        resourceScore: s.resourceScore,
        requiredScore,
        usesResourceGoals: s.usesResourceGoals,
        collectedMetal: s.collectedMetal,
        requiredMetal: s.requiredMetal,
        collectedGold: s.collectedGold,
        requiredGold: s.requiredGold,
        collectedDiamond: s.collectedDiamond,
        requiredDiamond: s.requiredDiamond,
        health: s.player.health,
        difficulty: s.globalDifficulty,
        timeLeft: s.timeLeft,
        maxTime,
        elapsedTime: s.elapsedTime,
        isInverted,
        isDark,
        tutorialIntroStep: s.tutorialIntroStep,
        tutorialStage: s.tutorialStage,
        tutorialMoveProgress: s.tutorialMoveProgress,
        tutorialStage2Resources: s.tutorialStage2Resources,
        tutorialStage3Fuel: s.tutorialStage3Fuel,
        tutorialStage4Diamond: s.tutorialStage4Diamond,
        introAlert: s.introAlert,
        controlsDamaged: s.controlsDamaged,
        lightingDamaged: s.lightingDamaged,
        controlsRepairProgress: s.controlsRepairProgress,
        controlsRepairRequired: s.controlsRepairRequired,
        lightingRepairProgress: s.lightingRepairProgress,
        lightingRepairRequired: s.lightingRepairRequired,
        moduleNoticeText: s.moduleNoticeText,
        moduleNoticeKind: s.moduleNoticeKind,
      };
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const assets = createGameAssets();
    const handleRunEnd = (completed: boolean) => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      const s = ctrl.getGameState();
      const effectiveScore =
        s.currentLevel === GameLevel.Survival ? s.resourceScore : s.score;
      const prevBestTime = progressRef.current.bestTimes[s.currentLevel];
      const isNewRecord =
        s.currentLevel === GameLevel.Survival
          ? s.elapsedTime > progressRef.current.bestSurvivalTime && s.elapsedTime > 0
          : completed &&
            s.elapsedTime > 0 &&
            (prevBestTime === undefined || s.elapsedTime < prevBestTime);

      const updated = recordLevelResult(
        progressRef.current,
        s.currentLevel,
        effectiveScore,
        completed,
        s.elapsedTime,
        s.totalResourcesCollected
      );
      setProgress(updated);
      setSummary({
        level: s.currentLevel,
        score: s.score,
        resourceScore: s.resourceScore,
        collectedMetal: s.collectedMetal,
        collectedGold: s.collectedGold,
        collectedDiamond: s.collectedDiamond,
        totalResourcesCollected: s.totalResourcesCollected,
        timeLeft: s.timeLeft,
        elapsedTime: s.elapsedTime,
        gameOverReason: s.gameOverReason,
        isNewRecord,
      });
      syncStateToReact();
    };

    const controller = new GameController(
      LOGICAL_WIDTH,
      LOGICAL_HEIGHT,
      progressRef.current,
      handleRunEnd
    );
    controllerRef.current = controller;
    const renderer = new Renderer(LOGICAL_WIDTH, LOGICAL_HEIGHT, assets);

    const keys = {
      up: false,
      down: false,
      left: false,
      right: false,
    };

    let pointerActive = false;
    const pointerLogical: Point = { x: LOGICAL_WIDTH / 2, y: LOGICAL_HEIGHT / 2 };
    let cachedRect: DOMRect | null = canvas.getBoundingClientRect();

    const updateCachedRect = () => {
      cachedRect = canvas.getBoundingClientRect();
    };

    const updatePointerLogical = (clientX: number, clientY: number): void => {
      const rect = cachedRect ?? canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerLogical.x = ((clientX - rect.left) * LOGICAL_WIDTH) / rect.width;
      pointerLogical.y = ((clientY - rect.top) * LOGICAL_HEIGHT) / rect.height;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (rebindingRef.current) {
        return;
      }
      const binds = progressRef.current.keyBindings;
      if (e.code === binds.pause || (binds.pause !== 'Escape' && e.key === 'Escape')) {
        e.preventDefault();
        if (controller.getGameState().currentScreen === GameScreen.Menu) {
          soundEngine.playClick();
          setShowExitConfirm((prev) => !prev);
          return;
        }
        controller.handleEscape();
        syncStateToReact();
        return;
      }

      if (e.code === binds.restart) {
        const s = controller.getGameState();
        if (
          (s.currentScreen === GameScreen.Playing &&
            s.tutorialIntroStep === 'none' &&
            s.introAlert === 'none') ||
          s.currentScreen === GameScreen.Pause ||
          s.currentScreen === GameScreen.GameOverScreen
        ) {
          controller.restartLevel();
          syncStateToReact();
          return;
        }
      }

      if (e.code === binds.up || e.code === 'ArrowUp') {
        keys.up = true;
      } else if (e.code === binds.down || e.code === 'ArrowDown') {
        keys.down = true;
      } else if (e.code === binds.left || e.code === 'ArrowLeft') {
        keys.left = true;
      } else if (e.code === binds.right || e.code === 'ArrowRight') {
        keys.right = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const binds = progressRef.current.keyBindings;
      if (e.code === binds.up || e.code === 'ArrowUp') {
        keys.up = false;
      } else if (e.code === binds.down || e.code === 'ArrowDown') {
        keys.down = false;
      } else if (e.code === binds.left || e.code === 'ArrowLeft') {
        keys.left = false;
      } else if (e.code === binds.right || e.code === 'ArrowRight') {
        keys.right = false;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!progressRef.current.mouseControl) return;
      const s = controller.getGameState();
      if (
        s.currentScreen !== GameScreen.Playing ||
        s.tutorialIntroStep !== 'none' ||
        s.introAlert !== 'none'
      ) {
        return;
      }
      pointerActive = true;
      updateCachedRect();
      updatePointerLogical(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive) return;
      updatePointerLogical(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      pointerActive = false;
    };

    const onBlur = () => {
      keys.up = false;
      keys.down = false;
      keys.left = false;
      keys.right = false;
      pointerActive = false;
    };

    let animationFrameId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let hudSyncCounter = 0;

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTime = performance.now();
        accumulator = 0;
      } else {
        onBlur();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', updateCachedRect, { passive: true });
    window.addEventListener('scroll', updateCachedRect, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const loop = (now: number) => {
      animationFrameId = requestAnimationFrame(loop);

      if (document.hidden) {
        lastTime = now;
        return;
      }

      const delta = Math.min(now - lastTime, 100);
      lastTime = now;
      accumulator += delta;

      while (accumulator >= FIXED_STEP_MS) {
        const s = controller.getGameState();
        if (
          s.currentScreen === GameScreen.Playing &&
          s.tutorialIntroStep === 'none' &&
          s.introAlert === 'none'
        ) {
          let dx = 0;
          let dy = 0;
          if (keys.left) dx -= 1;
          if (keys.right) dx += 1;
          if (keys.up) dy -= 1;
          if (keys.down) dy += 1;

          if (dx === 0 && dy === 0 && pointerActive) {
            const pCenterX = s.player.position.x + s.player.size / 2;
            const pCenterY = s.player.position.y + s.player.size / 2;
            const diffX = pointerLogical.x - pCenterX;
            const diffY = pointerLogical.y - pCenterY;
            const distSq = diffX * diffX + diffY * diffY;
            if (distSq > 196) {
              const invDist = 1 / Math.sqrt(distSq);
              dx = diffX * invDist;
              dy = diffY * invDist;
            }
          }

          controller.updateWithDirection(dx, dy);
        } else {
          controller.update();
        }
        accumulator -= FIXED_STEP_MS;
      }

      renderer.render(ctx, controller);

      hudSyncCounter++;
      if (hudSyncCounter >= 4) {
        hudSyncCounter = 0;
        const s = controller.getGameState();
        if (
          s.currentScreen === GameScreen.Playing &&
          s.tutorialIntroStep === 'none' &&
          s.introAlert === 'none'
        ) {
          syncStateToReact();
        }
      }
    };

    animationFrameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', updateCachedRect);
      window.removeEventListener('scroll', updateCachedRect);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [syncStateToReact]);

  const handleNavigate = (nextScreen: GameScreen) => {
    setShowExitConfirm(false);
    controllerRef.current?.setScreen(nextScreen);
    syncStateToReact();
  };

  const handleOpenCustomization = (tab: CustomizationTab) => {
    setShowExitConfirm(false);
    setCustomTab(tab);
    controllerRef.current?.setScreen(GameScreen.Customization);
    syncStateToReact();
  };

  const handleRequestExit = useCallback(() => {
    soundEngine.playClick();
    setShowExitConfirm(true);
  }, []);

  const handleCancelExit = useCallback(() => {
    soundEngine.playClick();
    setShowExitConfirm(false);
  }, []);

  const handleConfirmExit = useCallback(() => {
    soundEngine.playClick();
    if (window.electronApp?.quit) {
      window.electronApp.quit();
      return;
    }
    setShowExitConfirm(false);
    window.close();
  }, []);

  const handleChangeCustomTab = useCallback((tab: CustomizationTab) => {
    setRebindingAction(null);
    soundEngine.playClick();
    setCustomTab(tab);
  }, []);

  const handleStartLevel = (level: GameLevel) => {
    controllerRef.current?.startLevel(level);
    setSummary((prev) => ({ ...prev, level }));
    syncStateToReact();
  };

  const handleAdvanceTutorialIntro = () => {
    controllerRef.current?.advanceTutorialIntro();
    syncStateToReact();
  };

  const handleDismissIntroAlert = () => {
    controllerRef.current?.dismissIntroAlert();
    syncStateToReact();
  };

  const handleResume = () => {
    controllerRef.current?.resumeGame();
    syncStateToReact();
  };

  const handlePause = () => {
    controllerRef.current?.pauseGame();
    syncStateToReact();
  };

  const handleRestart = () => {
    controllerRef.current?.restartLevel();
    syncStateToReact();
  };

  const handleNextLevel = () => {
    controllerRef.current?.nextLevel();
    const nextLvl = controllerRef.current?.getGameState().currentLevel;
    if (nextLvl !== undefined) {
      setSummary((prev) => ({ ...prev, level: nextLvl }));
    }
    syncStateToReact();
  };

  const updateSavedSettings = useCallback((patch: Partial<SavedProgress>) => {
    const next = { ...progressRef.current, ...patch };
    saveProgress(next);
    setProgress(next);
    soundEngine.setConfig({
      masterSound: next.masterSound,
      uiSound: next.uiSound,
      fxSound: next.fxSound,
    });
  }, []);

  useEffect(() => {
    const electronApp = window.electronApp;
    if (electronApp?.isFullscreen && electronApp?.onFullscreenChange) {
      let active = true;
      const shouldRestoreFullscreen = progressRef.current.fullscreen;
      if (shouldRestoreFullscreen) {
        electronApp.setFullscreen(true);
        setIsFullscreen(true);
      } else {
        electronApp.isFullscreen().then((fs) => {
          if (active) setIsFullscreen(Boolean(fs));
        });
      }
      const unsubscribe = electronApp.onFullscreenChange((fs) => {
        if (!active) return;
        setIsFullscreen(fs);
        if (progressRef.current.fullscreen !== fs) {
          updateSavedSettings({ fullscreen: fs });
        }
      });
      return () => {
        active = false;
        unsubscribe();
      };
    }

    const syncBrowserFullscreen = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
    };
    syncBrowserFullscreen();
    document.addEventListener('fullscreenchange', syncBrowserFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncBrowserFullscreen);
    };
  }, [updateSavedSettings]);

  const handleChangeFullscreen = useCallback(
    (enabled: boolean) => {
      soundEngine.playClick();
      updateSavedSettings({ fullscreen: enabled });
      setIsFullscreen(enabled);

      if (window.electronApp?.setFullscreen) {
        window.electronApp.setFullscreen(enabled);
        return;
      }

      if (enabled) {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        }
      } else if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    },
    [updateSavedSettings]
  );

  const handleChangeDifficulty = (d: GameDifficulty) => {
    setDifficulty(d);
    controllerRef.current?.setDifficulty(d);
    updateSavedSettings({ difficulty: d });
    syncStateToReact();
  };

  const handleChangeShipType = (s: ShipType) => {
    setShipType(s);
    controllerRef.current?.setShipType(s);
    updateSavedSettings({ selectedShipType: s });
  };

  const handleChangeColor = (c: PlayerColor) => {
    setPlayerColor(c);
    controllerRef.current?.setPlayerColor(c);
    updateSavedSettings({ selectedColor: c });
  };

  const handleChangeBackground = (b: BackgroundStyle) => {
    setBackgroundStyle(b);
    controllerRef.current?.setBackgroundStyle(b);
    updateSavedSettings({ selectedBackground: b });
  };

  const handleChangeLanguage = (lang: Language) => {
    setLanguage(lang);
    controllerRef.current?.setLanguage(lang);
    updateSavedSettings({ language: lang });
  };

  const handleToggleMasterSound = () => {
    const nextVal = !progressRef.current.masterSound;
    updateSavedSettings({ masterSound: nextVal });
    if (nextVal) soundEngine.playClick();
  };

  const handleToggleUiSound = () => {
    const nextVal = !progressRef.current.uiSound;
    updateSavedSettings({ uiSound: nextVal });
    if (nextVal) soundEngine.playClick();
  };

  const handleToggleFxSound = () => {
    const nextVal = !progressRef.current.fxSound;
    updateSavedSettings({ fxSound: nextVal });
    soundEngine.playClick();
  };

  const handleToggleMouseControl = () => {
    const nextVal = !progressRef.current.mouseControl;
    updateSavedSettings({ mouseControl: nextVal });
    soundEngine.playClick();
  };

  const handleToggleScreenShake = () => {
    const nextVal = !progressRef.current.screenShake;
    controllerRef.current?.setScreenShake(nextVal);
    updateSavedSettings({ screenShake: nextVal });
  };

  const handleToggleParticles = () => {
    const nextVal = !progressRef.current.particlesEnabled;
    controllerRef.current?.setParticlesEnabled(nextVal);
    updateSavedSettings({ particlesEnabled: nextVal });
  };

  const handleStartRebind = (action: keyof KeyBindings) => {
    soundEngine.playClick();
    setRebindingAction((prev) => (prev === action ? null : action));
  };

  const handleResetKeyBindings = () => {
    soundEngine.playClick();
    setRebindingAction(null);
    updateSavedSettings({ keyBindings: { ...DEFAULT_KEY_BINDINGS } });
  };

  useEffect(() => {
    if (!rebindingAction) return;
    const onCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape' && rebindingAction !== 'pause') {
        setRebindingAction(null);
        return;
      }
      const nextBindings: KeyBindings = {
        ...progressRef.current.keyBindings,
        [rebindingAction]: e.code,
      };
      updateSavedSettings({ keyBindings: nextBindings });
      soundEngine.playClick();
      setRebindingAction(null);
    };
    window.addEventListener('keydown', onCaptureKey, true);
    return () => window.removeEventListener('keydown', onCaptureKey, true);
  }, [rebindingAction]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const stateMap: Record<GameScreen, string> = {
      [GameScreen.Menu]: 'title',
      [GameScreen.LevelSelection]: 'title',
      [GameScreen.Customization]: 'title',
      [GameScreen.Playing]: 'playing',
      [GameScreen.Pause]: 'paused',
      [GameScreen.LevelComplete]: 'gameover',
      [GameScreen.GameOverScreen]: 'gameover',
    };
    document.body.dataset.state = stateMap[screen] ?? 'title';
  }, [screen]);

  const isMenuScreen =
    screen === GameScreen.Menu ||
    screen === GameScreen.LevelSelection ||
    screen === GameScreen.Customization;

  return (
    <main className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#090c10]">
      {screen !== GameScreen.Menu && progress.gridEnabled && (
        <div className="retro-grid pointer-events-none absolute inset-0 z-1" />
      )}
      {progress.scanlinesEnabled && (
        <div
          className={`scanlines pointer-events-none absolute inset-0 z-40 ${
            isMenuScreen ? 'opacity-45' : 'opacity-20'
          }`}
        />
      )}

      <div className="relative z-10 flex h-full w-full items-center justify-center">
        <canvas
          ref={canvasRef}
          width={LOGICAL_WIDTH}
          height={LOGICAL_HEIGHT}
          className={`absolute inset-0 block h-full w-full touch-none transition-opacity duration-200 ${
            screen === GameScreen.Menu
              ? 'pointer-events-none object-cover opacity-95'
              : isMenuScreen
              ? 'pointer-events-none object-cover opacity-20'
              : 'opacity-100'
          }`}
        />

        {screen === GameScreen.Playing && <GameHud hud={hud} language={language} />}

        <MenuOverlays
          screen={screen}
          customTab={customTab}
          tutorialIntroStep={hud.tutorialIntroStep}
          introAlert={hud.introAlert}
          controlsRepairRequired={hud.controlsRepairRequired}
          lightingRepairRequired={hud.lightingRepairRequired}
          progress={progress}
          language={language}
          difficulty={difficulty}
          shipType={shipType}
          playerColor={playerColor}
          backgroundStyle={backgroundStyle}
          rebindingAction={rebindingAction}
          summary={summary}
          onNavigate={handleNavigate}
          onOpenCustomization={handleOpenCustomization}
          onChangeCustomTab={handleChangeCustomTab}
          onStartLevel={handleStartLevel}
          onAdvanceTutorialIntro={handleAdvanceTutorialIntro}
          onDismissIntroAlert={handleDismissIntroAlert}
          onResume={handleResume}
          onRestart={handleRestart}
          onNextLevel={handleNextLevel}
          onChangeDifficulty={handleChangeDifficulty}
          onChangeShipType={handleChangeShipType}
          onChangeColor={handleChangeColor}
          onChangeBackground={handleChangeBackground}
          onChangeLanguage={handleChangeLanguage}
          isFullscreen={isFullscreen}
          onChangeFullscreen={handleChangeFullscreen}
          onToggleMasterSound={handleToggleMasterSound}
          onToggleUiSound={handleToggleUiSound}
          onToggleFxSound={handleToggleFxSound}
          onToggleMouseControl={handleToggleMouseControl}
          onToggleScreenShake={handleToggleScreenShake}
          onToggleParticles={handleToggleParticles}
          onStartRebind={handleStartRebind}
          onResetKeyBindings={handleResetKeyBindings}
          showExitConfirm={showExitConfirm}
          onRequestExit={handleRequestExit}
          onConfirmExit={handleConfirmExit}
          onCancelExit={handleCancelExit}
        />
      </div>
    </main>
  );
}

export default App;
