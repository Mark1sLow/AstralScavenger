export {};

declare global {
  interface Window {
    electronApp?: {
      quit: () => void;
    };
  }
}
