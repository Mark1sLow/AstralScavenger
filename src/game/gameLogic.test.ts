import test from 'node:test';
import assert from 'node:assert/strict';
import { GameController } from './gameController';
import { GameLogic } from './gameLogic';
import {
  BALANCED_LEVEL_ODDS,
  LevelLogic,
  MAX_SURVIVAL_STATIC_HAZARDS,
  SURVIVAL_FREEZE_INTERVAL,
  getEffectiveBalancedOdds,
  getSurvivalSpawnParams,
} from './levelLogic';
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
  getShipUnlockRequirement,
  isLevelUnlocked,
  isShipUnlocked,
} from './types';

function makeProgress(overrides: Partial<SavedProgress> = {}): SavedProgress {
  return {
    completedLevels: [],
    bestScores: {},
    bestTimes: {},
    bestSurvivalTime: 0,
    totalResourcesCollected: 0,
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
    fullscreen: false,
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
  assert.equal(state.lightingRepairRequired, 12);
  assert.equal(state.controlsRepairRequired, 6);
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

test('only Harvester starts unlocked and remaining ships unlock by cumulative resources', () => {
  assert.equal(getShipUnlockRequirement(ShipType.Harvester), 0);
  assert.equal(getShipUnlockRequirement(ShipType.Cargo), 50);
  assert.equal(getShipUnlockRequirement(ShipType.Transport), 150);
  assert.equal(getShipUnlockRequirement(ShipType.Interceptor), 300);

  assert.equal(isShipUnlocked(ShipType.Harvester, 0), true);
  assert.equal(isShipUnlocked(ShipType.Cargo, 49), false);
  assert.equal(isShipUnlocked(ShipType.Cargo, 50), true);
  assert.equal(isShipUnlocked(ShipType.Transport, 149), false);
  assert.equal(isShipUnlocked(ShipType.Transport, 150), true);
  assert.equal(isShipUnlocked(ShipType.Interceptor, 299), false);
  assert.equal(isShipUnlocked(ShipType.Interceptor, 300), true);

  const p0 = makeProgress({ totalResourcesCollected: 0 });
  const p1 = recordLevelResult(p0, GameLevel.Tutorial, 100, true, 40, 28);
  assert.equal(p1.totalResourcesCollected, 28);
  const p2 = recordLevelResult(p1, GameLevel.Survival, 140, false, 60, 25);
  assert.equal(p2.totalResourcesCollected, 53);
  assert.equal(isShipUnlocked(ShipType.Cargo, p2.totalResourcesCollected), true);
});

test('recordLevelResult keeps the fastest completion time per level', () => {
  const p0 = makeProgress();
  // Failed run does not set a completion time record
  const pFail = recordLevelResult(p0, GameLevel.ResourceHunt, 40, false, 12.5, 5);
  assert.equal(pFail.bestTimes[GameLevel.ResourceHunt], undefined);

  // First completion sets best time
  const p1 = recordLevelResult(pFail, GameLevel.ResourceHunt, 100, true, 34.2, 10);
  assert.equal(p1.bestTimes[GameLevel.ResourceHunt], 34.2);

  // Slower completion does not overwrite faster time
  const p2 = recordLevelResult(p1, GameLevel.ResourceHunt, 120, true, 41.0, 12);
  assert.equal(p2.bestTimes[GameLevel.ResourceHunt], 34.2);

  // Faster completion replaces best time
  const p3 = recordLevelResult(p2, GameLevel.ResourceHunt, 100, true, 26.7, 9);
  assert.equal(p3.bestTimes[GameLevel.ResourceHunt], 26.7);

  // Survival keeps longest time
  const p4 = recordLevelResult(p3, GameLevel.Survival, 90, false, 75.5, 15);
  assert.equal(p4.bestSurvivalTime, 75.5);
  const p5 = recordLevelResult(p4, GameLevel.Survival, 60, false, 45.0, 8);
  assert.equal(p5.bestSurvivalTime, 75.5);
});

test('resource probabilities strictly keep Metal > Gold > Diamond across balanced levels and Tutorial stage 4', () => {
  for (const [levelKey, odds] of Object.entries(BALANCED_LEVEL_ODDS)) {
    if (!odds) continue;
    const diamond = odds.diamondThreshold;
    const gold = odds.goldThreshold - odds.diamondThreshold;
    const metal = odds.metalThreshold - odds.goldThreshold;
    assert.ok(metal > gold, `Level ${levelKey}: expected metal (${metal}) > gold (${gold})`);
    assert.ok(gold > diamond, `Level ${levelKey}: expected gold (${gold}) > diamond (${diamond})`);
  }

  // Empirical check for Tutorial Stage 4 spawns (excluding forced diamond when 0 active)
  const levelLogic = new LevelLogic();
  const state = createInitialGameState(1280, 720);
  state.currentLevel = GameLevel.Tutorial;
  levelLogic.setLevelRequirements(state);
  state.tutorialStage = 4;

  let metalCount = 0;
  let goldCount = 0;
  let diamondCount = 0;
  for (let i = 0; i < 6000; i++) {
    // Keep one diamond active so forced tutorial diamond spawn does not skew distribution
    state.debris = [
      createDebris({
        position: { x: 20, y: 20 },
        isCollectible: true,
        type: DebrisType.Diamond,
        size: 45,
      }),
    ];
    levelLogic.generateDebrisForLevel(state, 1280, 720);
    for (let j = 1; j < state.debris.length; j++) {
      const d = state.debris[j];
      if (d.type === DebrisType.Metal) metalCount++;
      else if (d.type === DebrisType.Gold) goldCount++;
      else if (d.type === DebrisType.Diamond) diamondCount++;
    }
  }
  assert.ok(
    metalCount > goldCount && goldCount > diamondCount,
    `Tutorial stage 4 expected metal > gold > diamond, got M=${metalCount}, G=${goldCount}, D=${diamondCount}`
  );
});

test('endless level decays resource odds over time, raises max meteors after 5 minutes, and speeds meteors up gently', () => {
  const m0 = getSurvivalSpawnParams(0);
  const m3 = getSurvivalSpawnParams(180);
  const m5 = getSurvivalSpawnParams(300);
  const m8 = getSurvivalSpawnParams(480);

  // Strict rarity hierarchy at every stage
  for (const p of [m0, m3, m5, m8]) {
    assert.ok(p.metalChance > p.goldChance);
    assert.ok(p.goldChance > p.diamondChance);
    assert.ok(p.diamondChance > 0);
  }

  // Resource probabilities gradually decrease over time
  assert.ok(m3.metalChance < m0.metalChance);
  assert.ok(m5.metalChance < m3.metalChance);
  assert.ok(m8.metalChance < m5.metalChance);
  assert.ok(m8.goldChance < m0.goldChance);
  assert.ok(m8.diamondChance < m0.diamondChance);

  // Max meteors stay steady before 5 minutes, then increase after 5 minutes
  assert.equal(m0.maxMeteors, 8);
  assert.equal(m3.maxMeteors, 8);
  assert.ok(m5.maxMeteors > m3.maxMeteors);
  assert.ok(m8.maxMeteors > m5.maxMeteors);

  // Extra difficulty: meteor speed multiplier rises moderately and caps
  assert.equal(m0.meteorSpeedMultiplier, 1);
  assert.ok(m5.meteorSpeedMultiplier > m0.meteorSpeedMultiplier);
  assert.ok(getSurvivalSpawnParams(3600).meteorSpeedMultiplier <= 1.35);
});

test('endless level freezes one moving meteor every 2 minutes into a static hazard up to the cap', () => {
  const logic = new GameLogic(1280, 720);
  const levelLogic = new LevelLogic();
  const state = createInitialGameState(1280, 720);
  state.currentLevel = GameLevel.Survival;
  state.currentScreen = GameScreen.Playing;
  levelLogic.setLevelRequirements(state);
  state.timeLeft = 90;
  state.survivalNextBreakdownTime = 99999; // isolate freeze test
  state.player.position = { x: 100, y: 360 };

  assert.equal(state.survivalNextFreezeTime, SURVIVAL_FREEZE_INTERVAL);

  // Spawn 5 moving meteors well inside safe bounds and away from player
  for (let i = 0; i < 5; i++) {
    state.debris.push(
      createDebris({
        position: { x: 520 + i * 110, y: 300 },
        velocity: { x: 0.4, y: 0.2 },
        isCollectible: false,
        isStatic: false,
        type: DebrisType.Standard,
        size: 48,
      })
    );
  }

  // Trigger up to cap + 1 cycles of 2 minutes
  for (let cycle = 0; cycle < MAX_SURVIVAL_STATIC_HAZARDS + 1; cycle++) {
    state.elapsedTime = state.survivalNextFreezeTime;
    logic.update(state);

    // Let any freezing meteor decelerate completely to static
    for (let f = 0; f < 100; f++) {
      // keep fuel topped up
      state.timeLeft = 90;
      logic.update(state);
    }

    const staticCount = state.debris.filter((d) => !d.isCollectible && d.isStatic).length;
    assert.equal(staticCount, Math.min(cycle + 1, MAX_SURVIVAL_STATIC_HAZARDS));
  }

  // Every frozen meteor stops completely
  const statics = state.debris.filter((d) => !d.isCollectible && d.isStatic);
  assert.equal(statics.length, MAX_SURVIVAL_STATIC_HAZARDS);
  for (const s of statics) {
    assert.equal(s.velocity.x, 0);
    assert.equal(s.velocity.y, 0);
    assert.equal(s.isFreezing, false);
  }
});

test('levels 3, 7, 8, 9, 10, and 11 apply updated meteor density, repair thresholds, and score goals', () => {
  const levelLogic = new LevelLogic();
  const state = createInitialGameState(1280, 720);

  // Level 8: lighting repair = 10
  state.currentLevel = GameLevel.DarkZone;
  levelLogic.setLevelRequirements(state);
  assert.equal(state.lightingRepairRequired, 10);

  // Level 9: +10% more meteors after controls module is restored
  const l9Damaged = getEffectiveBalancedOdds(GameLevel.StaticInverted, true)!;
  const l9Restored = getEffectiveBalancedOdds(GameLevel.StaticInverted, false)!;
  assert.ok(100 - l9Restored.metalThreshold > 100 - l9Damaged.metalThreshold);
  assert.ok(l9Restored.maxMovingMeteors > l9Damaged.maxMovingMeteors);
  assert.ok(l9Restored.spawnChance > l9Damaged.spawnChance);
  // Keep strict Metal > Gold > Diamond after restoration
  const l9d = l9Restored.diamondThreshold;
  const l9g = l9Restored.goldThreshold - l9Restored.diamondThreshold;
  const l9m = l9Restored.metalThreshold - l9Restored.goldThreshold;
  assert.ok(l9m > l9g && l9g > l9d);

  // Level 10: lighting repair = 12, required score = 220
  state.currentLevel = GameLevel.DarkStatic;
  levelLogic.setLevelRequirements(state);
  assert.equal(state.lightingRepairRequired, 12);
  assert.equal(levelLogic.getRequiredScoreForLevel(GameLevel.DarkStatic), 220);

  // Level 11: lighting repair = 12, controls repair = 6
  state.currentLevel = GameLevel.DarkInverted;
  levelLogic.setLevelRequirements(state);
  assert.equal(state.lightingRepairRequired, 12);
  assert.equal(state.controlsRepairRequired, 6);

  // Updated meteor shares & caps on levels 3, 7, 8
  assert.equal(100 - BALANCED_LEVEL_ODDS[GameLevel.ResourceGoal1]!.metalThreshold, 74);
  assert.equal(BALANCED_LEVEL_ODDS[GameLevel.ResourceGoal1]!.maxMovingMeteors, 10);
  assert.equal(100 - BALANCED_LEVEL_ODDS[GameLevel.RichHunt]!.metalThreshold, 73);
  assert.equal(BALANCED_LEVEL_ODDS[GameLevel.RichHunt]!.maxMovingMeteors, 11);
  assert.equal(100 - BALANCED_LEVEL_ODDS[GameLevel.DarkZone]!.metalThreshold, 67);
  assert.equal(BALANCED_LEVEL_ODDS[GameLevel.DarkZone]!.maxMovingMeteors, 8);
});

