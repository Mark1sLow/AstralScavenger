import test from 'node:test';
import assert from 'node:assert/strict';
import { GameController } from './gameController';
import { GameLogic } from './gameLogic';
import { LevelLogic } from './levelLogic';
import { soundEngine } from './sound';
import { loadProgress, recordLevelResult, SavedProgress } from './storage';
import {
  BackgroundStyle,
  DEFAULT_KEY_BINDINGS,
  DebrisType,
  GameDifficulty,
  GameLevel,
  GameScreen,
  PlayerColor,
  ShipType,
  createDebris,
  createInitialGameState,
  formatKeyCode,
  isLevelUnlocked,
} from './types';

function makeProgress(overrides: Partial<SavedProgress> = {}): SavedProgress {
  return {
    completedLevels: [],
    bestScores: {},
    bestSurvivalTime: 0,
    selectedColor: PlayerColor.Blue,
    selectedShipType: ShipType.Cargo,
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
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
    ...overrides,
  };
}

test('tutorial briefing modals pause simulation until dismissed', () => {
  const ctrl = new GameController(1280, 720, makeProgress());
  ctrl.startLevel(GameLevel.Tutorial);
  const state = ctrl.getGameState();

  assert.equal(state.currentScreen, GameScreen.Playing);
  assert.equal(state.tutorialIntroStep, 'debris');
  const initialTime = state.timeLeft;

  // Escape must not open pause while briefing modal is active
  ctrl.handleEscape();
  assert.equal(state.currentScreen, GameScreen.Playing);

  // Simulation time must stay frozen during briefing modals
  for (let i = 0; i < 60; i++) {
    ctrl.updateWithDirection(1, 0);
  }
  assert.equal(state.timeLeft, initialTime);
  assert.equal(state.tutorialMoveProgress, 0);

  // Advance debris -> controls -> none
  ctrl.advanceTutorialIntro();
  assert.equal(state.tutorialIntroStep, 'controls');
  ctrl.advanceTutorialIntro();
  assert.equal(state.tutorialIntroStep, 'none');

  // Now simulation ticks
  ctrl.updateWithDirection(1, 0);
  assert.ok(state.timeLeft < initialTime);
  assert.ok(state.tutorialMoveProgress > 0);
});

test('tutorial progresses sequentially through all 4 stages to completion', () => {
  let runCompleted: boolean | null = null;
  const ctrl = new GameController(1280, 720, makeProgress(), (completed) => {
    runCompleted = completed;
  });
  ctrl.startLevel(GameLevel.Tutorial);
  ctrl.advanceTutorialIntro();
  ctrl.advanceTutorialIntro();
  const state = ctrl.getGameState();

  // Stage 1: move for >= 2 seconds (120 frames at 60Hz)
  assert.equal(state.tutorialStage, 1);
  for (let i = 0; i < 125; i++) {
    ctrl.updateWithDirection(1, 0);
  }
  assert.equal(state.tutorialStage, 2);

  // Stage 2: collect 4 Metal/Gold resources
  for (let i = 0; i < 4; i++) {
    state.debris.push(
      createDebris({
        position: { x: state.player.position.x, y: state.player.position.y },
        isCollectible: true,
        type: i % 2 === 0 ? DebrisType.Metal : DebrisType.Gold,
        size: 45,
      })
    );
    ctrl.updateWithDirection(0, 0);
  }
  assert.equal(state.tutorialStage, 3);
  assert.equal(state.score, 50); // 10 + 15 + 10 + 15

  // Stage 3: collect 1 Fuel and reach >= 60 points
  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: true,
      type: DebrisType.Fuel,
      size: 45,
    })
  );
  ctrl.updateWithDirection(0, 0);
  assert.equal(state.tutorialStage, 3); // score is still 50 < 60

  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: true,
      type: DebrisType.Metal,
      size: 45,
    })
  );
  ctrl.updateWithDirection(0, 0);
  assert.equal(state.score, 60);
  assert.equal(state.tutorialStage, 4);

  // Stage 4: collect 1 Diamond and reach >= 100 points
  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: true,
      type: DebrisType.Diamond,
      size: 45,
    })
  );
  ctrl.updateWithDirection(0, 0);
  assert.equal(state.score, 80);
  assert.equal(state.tutorialStage, 4);

  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: true,
      type: DebrisType.Diamond,
      size: 45,
    })
  );
  ctrl.updateWithDirection(0, 0);
  assert.equal(state.score, 100);
  assert.equal(state.tutorialStage, 5);
  assert.equal(state.isLevelComplete, true);
  assert.equal(state.currentScreen, GameScreen.LevelComplete);
  assert.equal(runCompleted, true);
});

test('resource goal level completes when exact resource quotas are met', () => {
  const levelLogic = new LevelLogic();
  const state = createInitialGameState(1280, 720);
  state.currentLevel = GameLevel.ResourceGoal1;
  levelLogic.setLevelRequirements(state);

  assert.equal(state.usesResourceGoals, true);
  assert.equal(state.requiredMetal, 5);
  assert.equal(state.requiredGold, 3);
  assert.equal(levelLogic.isLevelComplete(state), false);

  state.collectedMetal = 5;
  state.collectedGold = 2;
  assert.equal(levelLogic.isLevelComplete(state), false);

  state.collectedGold = 3;
  assert.equal(levelLogic.isLevelComplete(state), true);
});

test('meteor collision reduces hull with invulnerability frames until game over', () => {
  let runCompleted: boolean | null = null;
  const logic = new GameLogic(1280, 720, (completed) => {
    runCompleted = completed;
  });
  const state = createInitialGameState(1280, 720);
  state.currentScreen = GameScreen.Playing;
  state.currentLevel = GameLevel.ResourceHunt;
  state.player.health = 2;

  // Hit #1
  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: false,
      type: DebrisType.Standard,
      size: 45,
    })
  );
  logic.update(state);
  assert.equal(state.player.health, 1);
  assert.equal(state.isGameOver, false);
  assert.ok(state.invulnerableTimer > 0);

  // Hit during invulnerability should be ignored
  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: false,
      type: DebrisType.Standard,
      size: 45,
    })
  );
  logic.update(state);
  assert.equal(state.player.health, 1);

  // Expire invulnerability and take fatal hit
  state.invulnerableTimer = 0;
  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: false,
      type: DebrisType.Standard,
      size: 45,
    })
  );
  logic.update(state);
  assert.equal(state.player.health, 0);
  assert.equal(state.isGameOver, true);
  assert.equal(state.gameOverReason, 'hull');
  assert.equal(state.currentScreen, GameScreen.GameOverScreen);
  assert.equal(runCompleted, false);
});

test('audio config stores three independent channels and progress records best scores', () => {
  soundEngine.setConfig({ masterSound: true, uiSound: false, fxSound: true });
  assert.deepEqual(soundEngine.getConfig(), {
    masterSound: true,
    uiSound: false,
    fxSound: true,
  });

  const initial = makeProgress();
  const updated = recordLevelResult(initial, GameLevel.ResourceHunt, 145, true, 32);
  assert.deepEqual(updated.completedLevels, [GameLevel.ResourceHunt]);
  assert.equal(updated.bestScores[GameLevel.ResourceHunt], 145);

  // Lower score does not overwrite higher record
  const updated2 = recordLevelResult(updated, GameLevel.ResourceHunt, 90, true, 40);
  assert.equal(updated2.bestScores[GameLevel.ResourceHunt], 145);

  // Safe default fallback when localStorage is unavailable in Node
  const loaded = loadProgress();
  assert.equal(loaded.masterSound, true);
  assert.equal(loaded.uiSound, true);
  assert.equal(loaded.fxSound, true);
});

test('ship types use speeds 5 (Cargo), 7 (Transport), 9 (Interceptor), 4 (Harvester) and accept expanded colors', () => {
  const ctrl = new GameController(1280, 720, makeProgress());
  ctrl.setShipType(ShipType.Cargo);
  assert.equal(ctrl.getGameState().player.speed, 5);

  ctrl.setShipType(ShipType.Transport);
  assert.equal(ctrl.getGameState().player.speed, 7);

  ctrl.setShipType(ShipType.Interceptor);
  assert.equal(ctrl.getGameState().player.speed, 9);

  ctrl.setShipType(ShipType.Harvester);
  assert.equal(ctrl.getGameState().player.speed, 4);

  ctrl.startLevel(GameLevel.ResourceHunt);
  assert.equal(ctrl.getGameState().player.speed, 4);

  ctrl.setShipType(ShipType.Interceptor);
  ctrl.restartLevel();
  assert.equal(ctrl.getGameState().player.speed, 9);

  ctrl.setPlayerColor(PlayerColor.Purple);
  assert.equal(ctrl.getGameState().selectedColor, PlayerColor.Purple);
  ctrl.setPlayerColor(PlayerColor.Black);
  assert.equal(ctrl.getGameState().selectedColor, PlayerColor.Black);
});

test('malfunction levels show intro alert, pause simulation, and repair with resources', () => {
  const ctrl = new GameController(1280, 720, makeProgress());

  // Level 4: Inverted controls only
  ctrl.startLevel(GameLevel.InvertedControls);
  let state = ctrl.getGameState();
  assert.equal(state.introAlert, 'controls');
  assert.equal(state.controlsDamaged, true);
  assert.equal(state.lightingDamaged, false);
  const t0 = state.timeLeft;
  ctrl.handleEscape();
  assert.equal(state.currentScreen, GameScreen.Playing);
  for (let i = 0; i < 30; i++) ctrl.updateWithDirection(1, 0);
  assert.equal(state.timeLeft, t0);

  // Dismiss modal and collect 4 resources to repair controls
  ctrl.dismissIntroAlert();
  assert.equal(state.introAlert, 'none');
  const pxBefore = state.player.position.x;
  ctrl.updateWithDirection(1, 0);
  assert.ok(state.player.position.x < pxBefore); // inverted!

  for (let i = 0; i < 4; i++) {
    state.debris.push(
      createDebris({
        position: { x: state.player.position.x, y: state.player.position.y },
        isCollectible: true,
        type: DebrisType.Metal,
        size: 45,
      })
    );
    ctrl.updateWithDirection(0, 0);
  }
  assert.equal(state.controlsDamaged, false);
  assert.equal(state.moduleNoticeKind, 'repaired');
  const pxAfterRepair = state.player.position.x;
  ctrl.updateWithDirection(1, 0);
  assert.ok(state.player.position.x > pxAfterRepair); // restored!

  // Level 11: Both lighting and controls damaged
  ctrl.startLevel(GameLevel.DarkInverted);
  state = ctrl.getGameState();
  assert.equal(state.introAlert, 'both');
  assert.equal(state.lightingDamaged, true);
  assert.equal(state.controlsDamaged, true);
  assert.equal(state.lightingRepairRequired, 8);
  assert.equal(state.controlsRepairRequired, 12);
});

test('dark levels cap meteor count and spawn slower meteors', () => {
  const levelLogic = new LevelLogic();
  const state = createInitialGameState(1280, 720);
  state.currentLevel = GameLevel.DarkStatic;
  levelLogic.setLevelRequirements(state);

  for (let i = 0; i < 1200; i++) {
    levelLogic.generateDebrisForLevel(state, 1280, 720);
  }

  const movingMeteors = state.debris.filter((d) => !d.isCollectible && !d.isStatic);
  assert.ok(movingMeteors.length <= 6, `Expected <= 6 meteors, got ${movingMeteors.length}`);
  for (const m of movingMeteors) {
    const speed = Math.hypot(m.velocity.x, m.velocity.y);
    assert.ok(speed <= 3.0, `Expected slow dark meteor <= 3.0, got ${speed}`);
  }
});

test('level 15 starts healthy, breaks a module periodically without pausing, repairs, and refills fuel to 90s', () => {
  const ctrl = new GameController(1280, 720, makeProgress());
  ctrl.startLevel(GameLevel.Survival);
  const state = ctrl.getGameState();

  assert.equal(state.introAlert, 'none');
  assert.equal(state.controlsDamaged, false);
  assert.equal(state.lightingDamaged, false);
  assert.equal(state.timeLeft, 60);

  // Fuel pickup adds +25s capped at 90s
  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: true,
      type: DebrisType.Fuel,
      size: 45,
    })
  );
  ctrl.updateWithDirection(0, 0);
  assert.ok(state.timeLeft > 84 && state.timeLeft <= 90);

  // Advance past breakdown timer -> triggers non-blocking breakdown
  state.elapsedTime = state.survivalNextBreakdownTime;
  ctrl.updateWithDirection(0, 0);
  assert.equal(state.currentScreen, GameScreen.Playing); // non-blocking!
  assert.ok(state.controlsDamaged || state.lightingDamaged);
  assert.equal(state.moduleNoticeKind, 'warning');

  const required = state.lightingDamaged
    ? state.lightingRepairRequired
    : state.controlsRepairRequired;
  assert.equal(required, 8);
  for (let i = 0; i < required; i++) {
    state.debris.push(
      createDebris({
        position: { x: state.player.position.x, y: state.player.position.y },
        isCollectible: true,
        type: DebrisType.Gold,
        size: 45,
      })
    );
    ctrl.updateWithDirection(0, 0);
  }

  assert.equal(state.controlsDamaged, false);
  assert.equal(state.lightingDamaged, false);
  assert.equal(state.moduleNoticeKind, 'repaired');
  assert.ok(state.survivalNextBreakdownTime > state.elapsedTime + 15);
});

test('setLanguage updates active language on game state', () => {
  const ctrl = new GameController(1280, 720, makeProgress());
  assert.equal(ctrl.getGameState().language, 'ru');
  ctrl.setLanguage('en');
  assert.equal(ctrl.getGameState().language, 'en');
  ctrl.setLanguage('ru');
  assert.equal(ctrl.getGameState().language, 'ru');
});

test('balanced levels enforce strict active collectible caps even when meteor cap is reached', () => {
  const levelLogic = new LevelLogic();
  const state = createInitialGameState(1280, 720);
  state.currentLevel = GameLevel.ResourceHunt;
  levelLogic.setLevelRequirements(state);

  for (let i = 0; i < 2000; i++) {
    levelLogic.generateDebrisForLevel(state, 1280, 720);
  }
  const activeCollectibles = state.debris.filter((d) => d.isCollectible);
  assert.ok(
    activeCollectibles.length <= 4,
    `Expected <= 4 active collectibles on ResourceHunt, got ${activeCollectibles.length}`
  );

  // Survival caps regular spawns at 5 collectibles
  const survState = createInitialGameState(1280, 720);
  survState.currentLevel = GameLevel.Survival;
  levelLogic.setLevelRequirements(survState);
  survState.timeLeft = 60;
  for (let i = 0; i < 2000; i++) {
    levelLogic.generateDebrisForLevel(survState, 1280, 720);
  }
  const survCollectibles = survState.debris.filter((d) => d.isCollectible);
  assert.ok(
    survCollectibles.length <= 6,
    `Expected <= 6 active collectibles on Survival, got ${survCollectibles.length}`
  );
});

test('harvester collects slightly further resources without widening meteor collision hitbox', () => {
  const logic = new GameLogic(1280, 720);
  const state = createInitialGameState(1280, 720);
  state.currentScreen = GameScreen.Playing;
  state.currentLevel = GameLevel.ResourceHunt;
  state.selectedShipType = ShipType.Harvester;
  state.player.position = { x: 400, y: 300 };

  // Offset resource slightly outside base hitbox (35px) but inside Harvester +10px pickup reach
  state.debris.push(
    createDebris({
      position: { x: 444, y: 300 },
      isCollectible: true,
      type: DebrisType.Metal,
      size: 45,
    })
  );
  logic.update(state);
  assert.equal(state.score, 10);

  // Same offset with a meteor must NOT hurt the Harvester
  state.debris.push(
    createDebris({
      position: { x: 444, y: 300 },
      isCollectible: false,
      type: DebrisType.Standard,
      size: 45,
    })
  );
  logic.update(state);
  assert.equal(state.player.health, 3);
});

test('gameplay and interface toggles clear active effects and skip spawning when disabled', () => {
  const ctrl = new GameController(1280, 720, makeProgress());
  ctrl.startLevel(GameLevel.ResourceHunt);
  const state = ctrl.getGameState();

  // Seed active effects
  state.shakeTimer = 10;
  state.particles.push({
    x: 100,
    y: 100,
    vx: 1,
    vy: 1,
    size: 4,
    alpha: 1,
    color: '#fff',
    life: 10,
    maxLife: 10,
  });
  state.floatingTexts.push({
    x: 100,
    y: 100,
    text: '+10',
    color: '#3fb950',
    life: 20,
    maxLife: 20,
  });

  ctrl.setScreenShake(false);
  ctrl.setParticlesEnabled(false);
  ctrl.setFloatingTextEnabled(false);

  assert.equal(state.screenShake, false);
  assert.equal(state.shakeTimer, 0);
  assert.equal(state.particlesEnabled, false);
  assert.equal(state.particles.length, 0);
  assert.equal(state.floatingTextEnabled, false);
  assert.equal(state.floatingTexts.length, 0);

  // Moving and collecting should not spawn new particles or floating texts when disabled
  state.debris.push(
    createDebris({
      position: { x: state.player.position.x, y: state.player.position.y },
      isCollectible: true,
      type: DebrisType.Metal,
      size: 45,
    })
  );
  ctrl.updateWithDirection(1, 0);
  assert.equal(state.particles.length, 0);
  assert.equal(state.floatingTexts.length, 0);
});

test('formatKeyCode renders human-readable arcade key labels', () => {
  assert.equal(formatKeyCode('KeyW'), 'W');
  assert.equal(formatKeyCode('Escape'), 'ESC');
  assert.equal(formatKeyCode('ArrowUp'), '↑');
  assert.equal(formatKeyCode('ArrowDown'), '↓');
  assert.equal(formatKeyCode('ArrowLeft'), '←');
  assert.equal(formatKeyCode('ArrowRight'), '→');
  assert.equal(formatKeyCode('Space'), 'SPACE');
});

test('isLevelUnlocked unlocks levels sequentially while keeping Tutorial and Endless Level open', () => {
  assert.equal(isLevelUnlocked(GameLevel.Tutorial, []), true);
  assert.equal(isLevelUnlocked(GameLevel.Survival, []), true);
  assert.equal(isLevelUnlocked(GameLevel.ResourceHunt, []), false);
  assert.equal(isLevelUnlocked(GameLevel.ResourceGoal1, []), false);

  assert.equal(isLevelUnlocked(GameLevel.ResourceHunt, [GameLevel.Tutorial]), true);
  assert.equal(isLevelUnlocked(GameLevel.ResourceGoal1, [GameLevel.Tutorial]), false);
  assert.equal(
    isLevelUnlocked(GameLevel.ResourceGoal1, [GameLevel.Tutorial, GameLevel.ResourceHunt]),
    true
  );
  assert.equal(isLevelUnlocked(GameLevel.RichHuntPlusChaos, []), false);
  assert.equal(isLevelUnlocked(GameLevel.RichHuntPlusChaos, [GameLevel.RichHuntPlusDark]), true);
});

