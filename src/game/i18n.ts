import { BackgroundStyle, PlayerColor } from './types';

export type Language = 'ru' | 'en';

export interface Translations {
  // Common
  back: string;
  done: string;
  start: string;
  next: string;
  menu: string;
  mainMenu: string;
  hangar: string;
  settings: string;
  on: string;
  off: string;
  score: string;
  resources: string;
  time: string;
  timeLeft: string;
  hull: string;
  fuel: string;
  tutorial: string;
  levelShort: (n: number) => string;
  levelPadded: (n: number) => string;

  // Main menu
  menuDesc: string;
  startGame: string;
  exitGame: string;
  exitConfirmTitle: string;
  exitConfirmDesc: string;
  exitConfirmYes: string;
  cancel: string;

  // Level selection
  selectLevel: string;
  completedOf15: (n: number) => string;
  difficulty: string;
  cleared: string;
  completed: string;
  available: string;
  locked: string;
  endlessLevel: string;
  best: string;

  // Hangar
  cargoShip: string;
  transportShip: string;
  interceptorShip: string;
  harvesterShip: string;
  cargoShort: string;
  transportShort: string;
  interceptorShort: string;
  harvesterShort: string;
  cargoDesc: string;
  transportDesc: string;
  interceptorDesc: string;
  harvesterDesc: string;
  speedLabel: string;
  shipType: string;
  hullColor: string;
  totalResourcesLabel: (n: number) => string;
  shipUnlockProgress: (have: number, need: number) => string;
  colors: Record<PlayerColor, string>;

  // Settings
  gameDifficulty: string;
  sectorBackground: string;
  backgrounds: Record<BackgroundStyle, string>;
  audioSettings: string;
  soundMaster: string;
  soundUi: string;
  soundFx: string;
  languageLabel: string;
  screenModeLabel: string;
  windowedMode: string;
  fullscreenMode: string;
  settingsGameTab: string;
  settingsInterfaceTab: string;
  gameplayOptions: string;
  interfaceOptions: string;
  mouseControlLabel: string;
  screenShakeLabel: string;
  particlesLabel: string;
  scanlinesLabel: string;
  gridLabel: string;
  floatingTextLabel: string;
  keyBindingsTitle: string;
  keyPressPrompt: string;
  resetKeysLabel: string;
  keyUp: string;
  keyDown: string;
  keyLeft: string;
  keyRight: string;
  keyPause: string;
  keyRestart: string;

  // Tutorial modals
  tutBriefing1: string;
  tutTitle1: string;
  tutDesc1: string;
  metalTitle: string;
  metalDesc: string;
  goldTitle: string;
  goldDesc: string;
  diamondTitle: string;
  diamondDesc: string;
  fuelTitle: string;
  fuelDesc: string;
  energyTitle: string;
  energyDesc: string;
  meteorTitle: string;
  meteorDesc: string;
  tutBriefing2: string;
  tutTitle2: string;
  tutDesc2: string;
  keyboardLabel: string;
  keyboardDesc: string;
  mouseLabel: string;
  mouseDesc: string;
  systemLabel: string;
  systemDesc: string;

  // Tutorial quests
  questStep: (n: number) => string;
  quest1Title: string;
  quest1Desc: string;
  quest2Title: string;
  quest2Desc: string;
  quest3Title: string;
  quest3Desc: string;
  quest3Progress: (fuel: number, pts: number) => string;
  quest4Title: string;
  quest4Desc: string;
  quest4Progress: (diamond: number, pts: number) => string;

  // Malfunction modals & HUD
  alertKicker: string;
  alertBothTitle: string;
  alertLightingTitle: string;
  alertControlsTitle: string;
  alertBothDesc: string;
  alertLightingDesc: string;
  alertControlsDesc: string;
  repairLightingLabel: string;
  repairControlsLabel: string;
  resourcesCount: (n: number) => string;
  systemFailure: string;
  lightingModule: string;
  controlsModule: string;
  lightingHint: string;
  controlsHint: string;
  repairDone: string;
  lightingRestoredNotice: string;
  controlsRestoredNotice: string;
  allRestoredNotice: string;
  invertedTag: string;
  darkZoneTag: string;

  // Status modals
  paused: string;
  resume: string;
  restart: string;
  levelComplete: string;
  newRecord: string;
  nextLevel: string;
  playAgain: string;
  failFuel: string;
  failHazard: string;
  failHull: string;
  newSectorRecord: string;
  tryAgain: string;

  // Floating texts
  ftFuel: (sec: number) => string;
  ftMaxHp: string;
  ftTaskDone: (n: number) => string;
  ftLightingRestored: string;
  ftControlsRestored: string;
}

const RU: Translations = {
  back: 'Назад',
  done: 'Готово',
  start: 'Начать',
  next: 'Далее',
  menu: 'В меню',
  mainMenu: 'Главное меню',
  hangar: 'Ангар',
  settings: 'Настройки',
  on: 'Вкл',
  off: 'Выкл',
  score: 'Счёт',
  resources: 'Ресурсы',
  time: 'Время',
  timeLeft: 'Остаток',
  hull: 'Прочность',
  fuel: 'Топливо',
  tutorial: 'Обучение',
  levelShort: (n) => `Уровень ${n}`,
  levelPadded: (n) => `Уровень ${n.toString().padStart(2, '0')}`,

  menuDesc: 'Пилотируйте космический корабль в поясе астероидов и собирайте ресурсы',
  startGame: 'Начать игру',
  exitGame: 'Выход',
  exitConfirmTitle: 'Выйти из игры?',
  exitConfirmDesc: 'Вы точно хотите выйти из игры?',
  exitConfirmYes: 'Да, выйти',
  cancel: 'Отмена',

  selectLevel: 'Выбор уровня',
  completedOf15: (n) => `Пройдено ${n} из 15`,
  difficulty: 'Сложность',
  cleared: 'Пройден',
  completed: 'Завершён',
  available: 'Доступен',
  locked: 'Закрыт',
  endlessLevel: 'Бесконечный уровень',
  best: 'Рекорд',

  cargoShip: 'Грузовой корабль',
  transportShip: 'Транспортный корабль',
  interceptorShip: 'Перехватчик',
  harvesterShip: 'Тяжёлый сборщик',
  cargoShort: 'Грузовой',
  transportShort: 'Транспортный',
  interceptorShort: 'Перехватчик',
  harvesterShort: 'Сборщик',
  cargoDesc: 'Стабильный · скорость 5',
  transportDesc: 'Скоростной · скорость 7',
  interceptorDesc: 'Манёвренный · скорость 9',
  harvesterDesc: 'Широкий захват · скорость 4',
  speedLabel: 'СКОРОСТЬ',
  shipType: 'Тип корабля',
  hullColor: 'Цвет обшивки',
  totalResourcesLabel: (n) => `Собрано ресурсов: ${n}`,
  shipUnlockProgress: (have, need) => `Открытие: ${have} / ${need} рес.`,
  colors: {
    [PlayerColor.Blue]: 'Синий',
    [PlayerColor.Red]: 'Красный',
    [PlayerColor.Green]: 'Зелёный',
    [PlayerColor.Orange]: 'Оранжевый',
    [PlayerColor.Purple]: 'Фиолетовый',
    [PlayerColor.Cyan]: 'Бирюзовый',
    [PlayerColor.Yellow]: 'Жёлтый',
    [PlayerColor.Pink]: 'Розовый',
    [PlayerColor.Lime]: 'Лаймовый',
    [PlayerColor.Indigo]: 'Индиго',
    [PlayerColor.Crimson]: 'Бордовый',
    [PlayerColor.Black]: 'Графит',
  },

  gameDifficulty: 'Сложность игры',
  sectorBackground: 'Фон сектора',
  backgrounds: {
    [BackgroundStyle.Default]: 'Открытый космос',
    [BackgroundStyle.DarkSpace]: 'Глубокая пустота',
    [BackgroundStyle.MultiSpace]: 'Звёздное скопление',
    [BackgroundStyle.PixelSpace]: 'Пиксельный сектор',
    [BackgroundStyle.Nebula]: 'Туманность',
    [BackgroundStyle.EmeraldRift]: 'Изумрудный разлом',
    [BackgroundStyle.SolarAmber]: 'Янтарная пыль',
    [BackgroundStyle.CrimsonVeil]: 'Багровая вуаль',
    [BackgroundStyle.ArcticAurora]: 'Полярный поток',
    [BackgroundStyle.ObsidianRing]: 'Кольцо обсидиана',
  },
  audioSettings: 'Настройки звука',
  soundMaster: 'Звук',
  soundUi: 'Интерфейс',
  soundFx: 'Анимации',
  languageLabel: 'Язык',
  screenModeLabel: 'Режим экрана',
  windowedMode: 'Оконный',
  fullscreenMode: 'Полноэкранный',
  settingsGameTab: 'Игра',
  settingsInterfaceTab: 'Интерфейс',
  gameplayOptions: 'Параметры игры',
  interfaceOptions: 'Отображение',
  mouseControlLabel: 'Управление мышью',
  screenShakeLabel: 'Тряска экрана',
  particlesLabel: 'Частицы',
  scanlinesLabel: 'CRT-линии',
  gridLabel: 'Сетка в игре',
  floatingTextLabel: 'Всплывающие очки',
  keyBindingsTitle: 'Привязка клавиш',
  keyPressPrompt: 'Нажмите...',
  resetKeysLabel: 'Сбросить',
  keyUp: 'Вверх',
  keyDown: 'Вниз',
  keyLeft: 'Влево',
  keyRight: 'Вправо',
  keyPause: 'Пауза',
  keyRestart: 'Рестарт',

  tutBriefing1: 'Обучение · 1 / 2',
  tutTitle1: 'Метеориты и ресурсы',
  tutDesc1:
    'В поясе астероидов встречаются полезные грузы и опасные обломки. Изучите их перед вылетом:',
  metalTitle: 'Металл · +10 очков',
  metalDesc: 'Самый частый ресурс для набора счёта.',
  goldTitle: 'Золото · +15 очков',
  goldDesc: 'Редкая руда с повышенной наградой.',
  diamondTitle: 'Алмаз · +20 очков',
  diamondDesc: 'Самый ценный груз в дальних секторах.',
  fuelTitle: 'Топливо · +20с',
  fuelDesc: 'Продлевает время полёта корабля.',
  energyTitle: 'Энергия · +1 HP',
  energyDesc: 'Восстанавливает повреждённую обшивку.',
  meteorTitle: 'Метеорит · Опасность',
  meteorDesc: 'Снимает 1 прочность. Красные статичные глыбы смертельны.',
  tutBriefing2: 'Обучение · 2 / 2',
  tutTitle2: 'Управление кораблём',
  tutDesc2:
    'Корабль плавно разворачивается по направлению движения. Во время обучения задания будут появляться по очереди в правом верхнем углу.',
  keyboardLabel: 'Клавиатура',
  keyboardDesc: 'W A S D или Стрелки — полёт в 8 направлениях',
  mouseLabel: 'Мышь / Сенсор',
  mouseDesc: 'Удержание кнопки — следование за курсором',
  systemLabel: 'Система',
  systemDesc: 'Esc — пауза · R — быстрый рестарт',

  questStep: (n) => `Задание ${n} / 4`,
  quest1Title: 'Освойте управление',
  quest1Desc: 'Удерживайте WASD, стрелки или мышь, чтобы разогнать корабль.',
  quest2Title: 'Добыча ресурсов',
  quest2Desc: 'Соберите металл или золото, избегая медленных метеоритов.',
  quest3Title: 'Топливо и маневры',
  quest3Desc: 'Подберите канистру топлива и наберите 60 очков.',
  quest3Progress: (fuel, pts) => `Топливо: ${fuel}/1 · Очки: ${pts}/60`,
  quest4Title: 'Финальный сбор',
  quest4Desc: 'Найдите 1 алмаз в потоке метеоритов и наберите 100 очков.',
  quest4Progress: (diamond, pts) => `Алмаз: ${diamond}/1 · Очки: ${pts}/100`,

  alertKicker: 'Внимание · Повреждение систем',
  alertBothTitle: 'Повреждены модули управления и освещения',
  alertLightingTitle: 'Повреждён модуль освещения',
  alertControlsTitle: 'Повреждён модуль управления',
  alertBothDesc:
    'Управление кораблём инвертировано, а бортовые прожекторы отключены. Соберите ресурсы, чтобы восстановить работу обеих систем.',
  alertLightingDesc:
    'Бортовые прожекторы вышли из строя — видимость ограничена. Соберите ресурсы, чтобы починить освещение.',
  alertControlsDesc:
    'Система навигации сбита — управление кораблём временно инвертировано. Соберите ресурсы, чтобы починить управление.',
  repairLightingLabel: 'Ремонт освещения',
  repairControlsLabel: 'Ремонт управления',
  resourcesCount: (n) => `${n} ресурсов`,
  systemFailure: 'Сбой систем корабля',
  lightingModule: 'Модуль освещения',
  controlsModule: 'Модуль управления',
  lightingHint: 'Видимость ограничена — соберите ресурсы',
  controlsHint: 'Управление инвертировано — соберите ресурсы',
  repairDone: 'Ремонт завершён',
  lightingRestoredNotice: 'Модуль освещения восстановлен!',
  controlsRestoredNotice: 'Модуль управления восстановлен!',
  allRestoredNotice: 'Все модули восстановлены!',
  invertedTag: 'ИНВЕРСИЯ',
  darkZoneTag: 'ТЁМНАЯ ЗОНА',

  paused: 'Пауза',
  resume: 'Продолжить',
  restart: 'Перезапустить',
  levelComplete: 'Уровень пройден!',
  newRecord: 'Новый личный рекорд',
  nextLevel: 'Следующий уровень',
  playAgain: 'Пройти снова',
  failFuel: 'Топливо закончилось!',
  failHazard: 'Корпус поврежден!',
  failHull: 'Корпус разрушен!',
  newSectorRecord: 'Новый рекорд сектора',
  tryAgain: 'Попробовать снова',

  ftFuel: (sec) => `+${sec}с ТОПЛИВО`,
  ftMaxHp: 'МАКС. HP',
  ftTaskDone: (n) => `ЗАДАНИЕ ${n} ВЫПОЛНЕНО!`,
  ftLightingRestored: 'ОСВЕЩЕНИЕ ВОССТАНОВЛЕНО!',
  ftControlsRestored: 'УПРАВЛЕНИЕ ВОССТАНОВЛЕНО!',
};

const EN: Translations = {
  back: 'Back',
  done: 'Done',
  start: 'Start',
  next: 'Next',
  menu: 'Menu',
  mainMenu: 'Main Menu',
  hangar: 'Hangar',
  settings: 'Settings',
  on: 'On',
  off: 'Off',
  score: 'Score',
  resources: 'Resources',
  time: 'Time',
  timeLeft: 'Left',
  hull: 'Hull',
  fuel: 'Fuel',
  tutorial: 'Tutorial',
  levelShort: (n) => `Level ${n}`,
  levelPadded: (n) => `Level ${n.toString().padStart(2, '0')}`,

  menuDesc: 'Pilot a spaceship through the asteroid belt and collect resources',
  startGame: 'Start Game',
  exitGame: 'Exit',
  exitConfirmTitle: 'Exit Game?',
  exitConfirmDesc: 'Are you sure you want to exit the game?',
  exitConfirmYes: 'Yes, Exit',
  cancel: 'Cancel',

  selectLevel: 'Select Level',
  completedOf15: (n) => `Completed ${n} of 15`,
  difficulty: 'Difficulty',
  cleared: 'Cleared',
  completed: 'Completed',
  available: 'Available',
  locked: 'Locked',
  endlessLevel: 'Endless Level',
  best: 'Best',

  cargoShip: 'Cargo Ship',
  transportShip: 'Transport Ship',
  interceptorShip: 'Interceptor',
  harvesterShip: 'Heavy Harvester',
  cargoShort: 'Cargo',
  transportShort: 'Transport',
  interceptorShort: 'Interceptor',
  harvesterShort: 'Harvester',
  cargoDesc: 'Stable · speed 5',
  transportDesc: 'Fast · speed 7',
  interceptorDesc: 'Agile · speed 9',
  harvesterDesc: 'Wide collector · speed 4',
  speedLabel: 'SPEED',
  shipType: 'Ship Type',
  hullColor: 'Hull Color',
  totalResourcesLabel: (n) => `Resources collected: ${n}`,
  shipUnlockProgress: (have, need) => `Unlock: ${have} / ${need} res.`,
  colors: {
    [PlayerColor.Blue]: 'Blue',
    [PlayerColor.Red]: 'Red',
    [PlayerColor.Green]: 'Green',
    [PlayerColor.Orange]: 'Orange',
    [PlayerColor.Purple]: 'Purple',
    [PlayerColor.Cyan]: 'Cyan',
    [PlayerColor.Yellow]: 'Yellow',
    [PlayerColor.Pink]: 'Pink',
    [PlayerColor.Lime]: 'Lime',
    [PlayerColor.Indigo]: 'Indigo',
    [PlayerColor.Crimson]: 'Crimson',
    [PlayerColor.Black]: 'Graphite',
  },

  gameDifficulty: 'Difficulty',
  sectorBackground: 'Sector Background',
  backgrounds: {
    [BackgroundStyle.Default]: 'Open Space',
    [BackgroundStyle.DarkSpace]: 'Deep Void',
    [BackgroundStyle.MultiSpace]: 'Star Cluster',
    [BackgroundStyle.PixelSpace]: 'Pixel Sector',
    [BackgroundStyle.Nebula]: 'Nebula',
    [BackgroundStyle.EmeraldRift]: 'Emerald Rift',
    [BackgroundStyle.SolarAmber]: 'Solar Amber',
    [BackgroundStyle.CrimsonVeil]: 'Crimson Veil',
    [BackgroundStyle.ArcticAurora]: 'Arctic Aurora',
    [BackgroundStyle.ObsidianRing]: 'Obsidian Ring',
  },
  audioSettings: 'Audio Settings',
  soundMaster: 'Sound',
  soundUi: 'Interface',
  soundFx: 'Effects',
  languageLabel: 'Language',
  screenModeLabel: 'Screen Mode',
  windowedMode: 'Windowed',
  fullscreenMode: 'Fullscreen',
  settingsGameTab: 'Game',
  settingsInterfaceTab: 'Interface',
  gameplayOptions: 'Gameplay Options',
  interfaceOptions: 'Display',
  mouseControlLabel: 'Mouse Steering',
  screenShakeLabel: 'Screen Shake',
  particlesLabel: 'Particles',
  scanlinesLabel: 'CRT Scanlines',
  gridLabel: 'In-Game Grid',
  floatingTextLabel: 'Floating Score',
  keyBindingsTitle: 'Key Bindings',
  keyPressPrompt: 'Press key...',
  resetKeysLabel: 'Reset',
  keyUp: 'Up',
  keyDown: 'Down',
  keyLeft: 'Left',
  keyRight: 'Right',
  keyPause: 'Pause',
  keyRestart: 'Restart',

  tutBriefing1: 'Tutorial · 1 / 2',
  tutTitle1: 'Meteors & Resources',
  tutDesc1:
    'You will encounter valuable cargo and dangerous debris in the asteroid belt. Learn them before launch:',
  metalTitle: 'Metal · +10 pts',
  metalDesc: 'The most common resource for scoring points.',
  goldTitle: 'Gold · +15 pts',
  goldDesc: 'Rare ore with a higher reward.',
  diamondTitle: 'Diamond · +20 pts',
  diamondDesc: 'The most valuable cargo in deeper sectors.',
  fuelTitle: 'Fuel · +20s',
  fuelDesc: 'Extends your remaining flight time.',
  energyTitle: 'Energy · +1 HP',
  energyDesc: 'Repairs damaged ship hull.',
  meteorTitle: 'Meteor · Hazard',
  meteorDesc: 'Deals 1 hull damage. Red static asteroids are lethal.',
  tutBriefing2: 'Tutorial · 2 / 2',
  tutTitle2: 'Ship Controls',
  tutDesc2:
    'The ship rotates smoothly toward your movement direction. During training, tasks appear sequentially in the top-right corner.',
  keyboardLabel: 'Keyboard',
  keyboardDesc: 'W A S D or Arrows — fly in 8 directions',
  mouseLabel: 'Mouse / Touch',
  mouseDesc: 'Hold button — follow cursor',
  systemLabel: 'System',
  systemDesc: 'Esc — pause · R — quick restart',

  questStep: (n) => `Task ${n} / 4`,
  quest1Title: 'Master the Controls',
  quest1Desc: 'Hold WASD, arrow keys, or mouse to accelerate the ship.',
  quest2Title: 'Gather Resources',
  quest2Desc: 'Collect metal or gold while dodging slow meteors.',
  quest3Title: 'Fuel & Maneuvers',
  quest3Desc: 'Pick up a fuel canister and reach 60 points.',
  quest3Progress: (fuel, pts) => `Fuel: ${fuel}/1 · Score: ${pts}/60`,
  quest4Title: 'Final Haul',
  quest4Desc: 'Find 1 diamond in the meteor stream and reach 100 points.',
  quest4Progress: (diamond, pts) => `Diamond: ${diamond}/1 · Score: ${pts}/100`,

  alertKicker: 'Warning · System Damage',
  alertBothTitle: 'Controls & Lighting Modules Damaged',
  alertLightingTitle: 'Lighting Module Damaged',
  alertControlsTitle: 'Controls Module Damaged',
  alertBothDesc:
    'Ship controls are inverted and headlights are offline. Collect resources to restore both systems.',
  alertLightingDesc:
    'Headlights are offline — visibility is limited. Collect resources to repair the lighting.',
  alertControlsDesc:
    'Navigation is disrupted — ship controls are temporarily inverted. Collect resources to repair them.',
  repairLightingLabel: 'Lighting Repair',
  repairControlsLabel: 'Controls Repair',
  resourcesCount: (n) => `${n} resources`,
  systemFailure: 'Ship System Failure',
  lightingModule: 'Lighting Module',
  controlsModule: 'Controls Module',
  lightingHint: 'Limited visibility — collect resources',
  controlsHint: 'Controls inverted — collect resources',
  repairDone: 'Repair Complete',
  lightingRestoredNotice: 'Lighting module restored!',
  controlsRestoredNotice: 'Controls module restored!',
  allRestoredNotice: 'All modules restored!',
  invertedTag: 'INVERTED',
  darkZoneTag: 'DARK ZONE',

  paused: 'Paused',
  resume: 'Resume',
  restart: 'Restart',
  levelComplete: 'Level Complete!',
  newRecord: 'New Personal Best',
  nextLevel: 'Next Level',
  playAgain: 'Play Again',
  failFuel: 'Out of Fuel!',
  failHazard: 'Hull Damaged!',
  failHull: 'Hull Destroyed!',
  newSectorRecord: 'New Sector Record',
  tryAgain: 'Try Again',

  ftFuel: (sec) => `+${sec}s FUEL`,
  ftMaxHp: 'MAX HP',
  ftTaskDone: (n) => `TASK ${n} COMPLETE!`,
  ftLightingRestored: 'LIGHTING RESTORED!',
  ftControlsRestored: 'CONTROLS RESTORED!',
};

export function getTranslations(lang: Language): Translations {
  return lang === 'en' ? EN : RU;
}
