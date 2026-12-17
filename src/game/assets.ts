import { BackgroundStyle, DebrisType, PlayerColor, ShipType } from './types';

export interface GameAssets {
  backgrounds: Record<BackgroundStyle, HTMLImageElement>;
  ships: Record<string, HTMLImageElement>;
  debris: Record<DebrisType, HTMLImageElement>;
}

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export function createGameAssets(): GameAssets {
  const backgrounds: Record<BackgroundStyle, HTMLImageElement> = {
    [BackgroundStyle.Default]: loadImage('/assets/background_0001.jpg'),
    [BackgroundStyle.DarkSpace]: loadImage('/assets/background_0002.jpg'),
    [BackgroundStyle.MultiSpace]: loadImage('/assets/background_0003.jpg'),
    [BackgroundStyle.PixelSpace]: loadImage('/assets/background_0004.jpg'),
    [BackgroundStyle.Nebula]: loadImage('/assets/background_0005.jpg'),
  };

  const ships: Record<string, HTMLImageElement> = {};
  const shipTypes = [ShipType.Cargo, ShipType.Transport];
  const colors: Array<[PlayerColor, string]> = [
    [PlayerColor.Blue, 'blue'],
    [PlayerColor.Red, 'red'],
    [PlayerColor.Green, 'green'],
    [PlayerColor.Orange, 'orange'],
  ];

  for (const type of shipTypes) {
    const prefix = type === ShipType.Cargo ? 'playerShip1' : 'playerShip2';
    for (const [colorEnum, colorName] of colors) {
      ships[`${type}_${colorEnum}`] = loadImage(`/assets/${prefix}_${colorName}.png`);
    }
  }

  const debris: Record<DebrisType, HTMLImageElement> = {
    [DebrisType.Standard]: loadImage('/assets/meteor.png'),
    [DebrisType.Metal]: loadImage('/assets/iron.png'),
    [DebrisType.Gold]: loadImage('/assets/gold.png'),
    [DebrisType.Diamond]: loadImage('/assets/diamond.png'),
    [DebrisType.Energy]: loadImage('/assets/energy.png'),
    [DebrisType.Fuel]: loadImage('/assets/fuel.png'),
  };

  return { backgrounds, ships, debris };
}

export function isImageReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}
