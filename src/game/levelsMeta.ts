import { GameLevel } from './types';

export interface LevelInfo {
  level: GameLevel;
  title: string;
  subtitle: string;
  modifiers: string[];
}

export const LEVELS_META: Record<GameLevel, LevelInfo> = {
  [GameLevel.Tutorial]: {
    level: GameLevel.Tutorial,
    title: 'Первый вылет',
    subtitle: 'Соберите 100 очков за 90 секунд',
    modifiers: [],
  },
  [GameLevel.ResourceHunt]: {
    level: GameLevel.ResourceHunt,
    title: 'Охота за рудой',
    subtitle: 'Соберите 100 очков с золотом за 60 секунд',
    modifiers: [],
  },
  [GameLevel.ResourceGoal1]: {
    level: GameLevel.ResourceGoal1,
    title: 'Контракт снабжения',
    subtitle: '5 металла и 3 золота за 40 секунд',
    modifiers: ['План ресурсов'],
  },
  [GameLevel.InvertedControls]: {
    level: GameLevel.InvertedControls,
    title: 'Магнитная аномалия',
    subtitle: 'Соберите 100 очков за 40 секунд',
    modifiers: ['Инверсия'],
  },
  [GameLevel.StaticHazards]: {
    level: GameLevel.StaticHazards,
    title: 'Минное поле',
    subtitle: '150 очков · Не касайтесь статичных глыб',
    modifiers: ['Статичные угрозы'],
  },
  [GameLevel.ResourceGoal2]: {
    level: GameLevel.ResourceGoal2,
    title: 'Редкий заказ',
    subtitle: '8 металла, 4 золота и 3 алмаза за 60 секунд',
    modifiers: ['План ресурсов', 'Статичные угрозы'],
  },
  [GameLevel.RichHunt]: {
    level: GameLevel.RichHunt,
    title: 'Богатый сектор',
    subtitle: 'Наберите 350 очков за 40 секунд',
    modifiers: [],
  },
  [GameLevel.DarkZone]: {
    level: GameLevel.DarkZone,
    title: 'Тёмная туманность',
    subtitle: '250 очков · Ограниченная видимость',
    modifiers: ['Тёмная зона'],
  },
  [GameLevel.StaticInverted]: {
    level: GameLevel.StaticInverted,
    title: 'Зеркальный пояс',
    subtitle: '150 очков · Осторожно со статичными глыбами',
    modifiers: ['Инверсия', 'Статичные угрозы'],
  },
  [GameLevel.DarkStatic]: {
    level: GameLevel.DarkStatic,
    title: 'Слепой слалом',
    subtitle: '200 очков в темноте среди обломков',
    modifiers: ['Тёмная зона', 'Статичные угрозы'],
  },
  [GameLevel.DarkInverted]: {
    level: GameLevel.DarkInverted,
    title: 'Разлом навигации',
    subtitle: '150 очков · Тьма и обратное управление',
    modifiers: ['Тёмная зона', 'Инверсия'],
  },
  [GameLevel.RichHuntPlus]: {
    level: GameLevel.RichHuntPlus,
    title: 'Золотая жила',
    subtitle: 'Наберите 800 очков за 120 секунд',
    modifiers: [],
  },
  [GameLevel.RichHuntPlusDark]: {
    level: GameLevel.RichHuntPlusDark,
    title: 'Теневая добыча',
    subtitle: 'Соберите ресурсы в глубокой темноте',
    modifiers: ['Тёмная зона'],
  },
  [GameLevel.RichHuntPlusChaos]: {
    level: GameLevel.RichHuntPlusChaos,
    title: 'Астероидный шторм',
    subtitle: 'Наберите 1500 очков за 240 секунд',
    modifiers: ['Плотный поток'],
  },
  [GameLevel.Survival]: {
    level: GameLevel.Survival,
    title: 'Выживание',
    subtitle: 'Собирайте топливо, энергию и максимум очков',
    modifiers: ['Бесконечный режим'],
  },
};
