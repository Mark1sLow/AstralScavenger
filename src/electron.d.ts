export {};

declare global {
  interface Window {
    electronApp?: {
      quit: () => void;
      setFullscreen: (enabled: boolean) => void;
      isFullscreen: () => Promise<boolean>;
      onFullscreenChange: (callback: (isFullscreen: boolean) => void) => () => void;
    };
  }
}
