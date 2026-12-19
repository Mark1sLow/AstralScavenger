import { BackgroundStyle, DebrisType, PlayerColor, ShipType, getShipSpritePrefix } from './types';

export interface GameAssets {
  backgrounds: Record<BackgroundStyle, HTMLImageElement>;
  ships: Record<string, HTMLImageElement>;
  debris: Record<DebrisType, HTMLImageElement>;
}

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img;
}

export function createGameAssets(): GameAssets {
  const backgrounds: Record<BackgroundStyle, HTMLImageElement> = {
    [BackgroundStyle.Default]: loadImage('./assets/background_0001.jpg'),
    [BackgroundStyle.DarkSpace]: loadImage('./assets/background_0002.jpg'),
    [BackgroundStyle.MultiSpace]: loadImage('./assets/background_0003.jpg'),
    [BackgroundStyle.PixelSpace]: loadImage('./assets/background_0004.jpg'),
    [BackgroundStyle.Nebula]: loadImage('./assets/background_0005.jpg'),
    [BackgroundStyle.EmeraldRift]: loadImage('./assets/background_0006.jpg'),
    [BackgroundStyle.SolarAmber]: loadImage('./assets/background_0007.jpg'),
    [BackgroundStyle.CrimsonVeil]: loadImage('./assets/background_0008.jpg'),
    [BackgroundStyle.ArcticAurora]: loadImage('./assets/background_0009.jpg'),
    [BackgroundStyle.ObsidianRing]: loadImage('./assets/background_0010.jpg'),
  };

  const ships: Record<string, HTMLImageElement> = {};
  const shipTypes = [
    ShipType.Cargo,
    ShipType.Transport,
    ShipType.Interceptor,
    ShipType.Harvester,
  ];
  const colors: Array<[PlayerColor, string]> = [
    [PlayerColor.Blue, 'blue'],
    [PlayerColor.Red, 'red'],
    [PlayerColor.Green, 'green'],
    [PlayerColor.Orange, 'orange'],
    [PlayerColor.Purple, 'purple'],
    [PlayerColor.Cyan, 'cyan'],
    [PlayerColor.Yellow, 'yellow'],
    [PlayerColor.Pink, 'pink'],
    [PlayerColor.Lime, 'lime'],
    [PlayerColor.Indigo, 'indigo'],
    [PlayerColor.Crimson, 'crimson'],
    [PlayerColor.Black, 'black'],
  ];

  for (const type of shipTypes) {
    const prefix = getShipSpritePrefix(type);
    for (const [colorEnum, colorName] of colors) {
      ships[`${type}_${colorEnum}`] = loadImage(`./assets/${prefix}_${colorName}.png`);
    }
  }

  const debris: Record<DebrisType, HTMLImageElement> = {
    [DebrisType.Standard]: loadImage('./assets/meteor.png'),
    [DebrisType.Metal]: loadImage('./assets/iron.png'),
    [DebrisType.Gold]: loadImage('./assets/gold.png'),
    [DebrisType.Diamond]: loadImage('./assets/diamond.png'),
    [DebrisType.Energy]: loadImage('./assets/energy.png'),
    [DebrisType.Fuel]: loadImage('./assets/fuel.png'),
  };

  return { backgrounds, ships, debris };
}

export function isImageReady(img: HTMLImageElement | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}
