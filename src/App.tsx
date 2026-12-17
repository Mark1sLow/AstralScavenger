import React, { useEffect, useRef, useState } from 'react';
import { createGameAssets } from './game/assets';
import { GameController } from './game/gameController';
import { Renderer } from './game/renderer';
import { GameScreen, Point, rectContains } from './game/types';

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const FIXED_STEP_MS = 1000 / 60;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const assets = createGameAssets();
    const controller = new GameController(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const renderer = new Renderer(LOGICAL_WIDTH, LOGICAL_HEIGHT, assets);

    const keys = {
      up: false,
      down: false,
      left: false,
      right: false,
    };
    let hoverPos: Point | null = null;

    const toLogicalPoint = (clientX: number, clientY: number): Point => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = LOGICAL_WIDTH / rect.width;
      const scaleY = LOGICAL_HEIGHT / rect.height;
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY,
      };
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        controller.handleEscape();
        return;
      }

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keys.up = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keys.down = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keys.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keys.right = true;
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keys.up = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keys.down = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keys.right = false;
          break;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const pt = toLogicalPoint(e.clientX, e.clientY);
      hoverPos = pt;
      const interactive = controller.getInteractiveRects();
      setIsHoveringInteractive(interactive.some((r) => rectContains(r, pt)));
    };

    const onMouseLeave = () => {
      hoverPos = null;
      setIsHoveringInteractive(false);
    };

    const onMouseClick = (e: MouseEvent) => {
      const pt = toLogicalPoint(e.clientX, e.clientY);
      const state = controller.getGameState();
      if (
        state.currentScreen === GameScreen.Menu ||
        state.currentScreen === GameScreen.LevelSelection ||
        state.currentScreen === GameScreen.Pause ||
        state.currentScreen === GameScreen.LevelComplete ||
        state.currentScreen === GameScreen.GameOverScreen ||
        state.currentScreen === GameScreen.Customization
      ) {
        controller.handleMenuClick(pt);
        const interactive = controller.getInteractiveRects();
        setIsHoveringInteractive(interactive.some((r) => rectContains(r, pt)));
      }
    };

    const onBlur = () => {
      keys.up = false;
      keys.down = false;
      keys.left = false;
      keys.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseleave', onMouseLeave);
    canvas.addEventListener('click', onMouseClick);

    let animationFrameId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const loop = (now: number) => {
      const delta = Math.min(now - lastTime, 100);
      lastTime = now;
      accumulator += delta;

      while (accumulator >= FIXED_STEP_MS) {
        if (controller.getGameState().currentScreen === GameScreen.Playing) {
          let dx = 0;
          let dy = 0;
          if (keys.left) dx -= 1;
          if (keys.right) dx += 1;
          if (keys.up) dy -= 1;
          if (keys.down) dy += 1;
          controller.updateWithDirection(dx, dy);
        } else {
          controller.update();
        }
        accumulator -= FIXED_STEP_MS;
      }

      renderer.render(ctx, controller, hoverPos);
      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseleave', onMouseLeave);
      canvas.removeEventListener('click', onMouseClick);
    };
  }, []);

  return (
    <main className="w-screen h-screen bg-black flex items-center justify-center overflow-hidden">
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        className={`max-w-full max-h-full aspect-video block ${
          isHoveringInteractive ? 'cursor-pointer' : 'cursor-default'
        }`}
      />
    </main>
  );
}

export default App;
