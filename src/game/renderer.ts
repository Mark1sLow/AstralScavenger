import { GameAssets, isImageReady } from './assets';
import { GameController } from './gameController';
import { DebrisType, GameScreen, GameState } from './types';

function createRadialSprite(
  size: number,
  stops: Array<[number, string]>
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return null;
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function createVignetteSprite(
  width: number,
  height: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  // Quarter-resolution cached vignette keeps fill bandwidth tiny and allocates zero gradients per frame
  const w = Math.max(64, Math.round(width / 4));
  const h = Math.max(36, Math.round(height / 4));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.75);
  grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
  grad.addColorStop(1, 'rgba(239, 68, 68, 1)');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  return c;
}

export class Renderer {
  private readonly width: number;
  private readonly height: number;
  private readonly assets: GameAssets;
  private readonly starGlowSprite: HTMLCanvasElement | null;
  private readonly thrusterGlowSprite: HTMLCanvasElement | null;
  private readonly menuAuraSprite: HTMLCanvasElement | null;
  private readonly darkSpotlightSprite: HTMLCanvasElement | null;
  private readonly vignetteSprite: HTMLCanvasElement | null;

  constructor(width: number, height: number, assets: GameAssets) {
    this.width = width;
    this.height = height;
    this.assets = assets;

    this.starGlowSprite = createRadialSprite(32, [
      [0, 'rgba(255, 255, 255, 0.7)'],
      [0.4, 'rgba(255, 255, 255, 0.22)'],
      [1, 'rgba(255, 255, 255, 0)'],
    ]);
    this.thrusterGlowSprite = createRadialSprite(64, [
      [0, 'rgba(56, 189, 248, 0.48)'],
      [1, 'rgba(56, 189, 248, 0)'],
    ]);
    this.menuAuraSprite = createRadialSprite(190, [
      [0, 'rgba(56, 189, 248, 0.22)'],
      [1, 'rgba(56, 189, 248, 0)'],
    ]);
    this.darkSpotlightSprite = createRadialSprite(256, [
      [0, 'rgba(186, 230, 253, 0.24)'],
      [0.55, 'rgba(56, 189, 248, 0.08)'],
      [1, 'rgba(0, 0, 0, 0)'],
    ]);
    this.vignetteSprite = createVignetteSprite(width, height);
  }

  render(ctx: CanvasRenderingContext2D, controller: GameController): void {
    const state = controller.getGameState();

    ctx.save();

    // Apply decaying screen shake during impacts
    if (state.screenShake && state.shakeTimer > 0) {
      const mag = state.shakeIntensity * (state.shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * 2 * mag, (Math.random() - 0.5) * 2 * mag);
    }

    const isPlayingOrOverlay =
      state.currentScreen === GameScreen.Playing ||
      state.currentScreen === GameScreen.Pause ||
      state.currentScreen === GameScreen.LevelComplete ||
      state.currentScreen === GameScreen.GameOverScreen;

    const isMainMenu = state.currentScreen === GameScreen.Menu;
    const isDarkLevel = isPlayingOrOverlay && state.lightingDamaged;

    // Background layer
    if (isDarkLevel) {
      ctx.fillStyle = '#030509';
      ctx.fillRect(-20, -20, this.width + 40, this.height + 40);
    } else {
      this.drawBackground(ctx, state);
      ctx.fillStyle = isPlayingOrOverlay
        ? 'rgba(5, 8, 17, 0.34)'
        : isMainMenu
        ? 'rgba(9, 12, 16, 0.72)'
        : 'rgba(5, 8, 17, 0.55)';
      ctx.fillRect(-20, -20, this.width + 40, this.height + 40);
    }

    // Parallax starfield (batched fillStyle + globalAlpha, zero per-star gradients or rgba strings)
    const stars = state.stars;
    const vt = state.visualTime;

    if (isMainMenu && this.starGlowSprite) {
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        if (star.size < 1.8) continue;
        const twinkle = 0.78 + 0.22 * Math.sin(vt * 3.0 + star.twinklePhase);
        const alpha = Math.min(1, (0.55 + star.alpha * 0.65) * twinkle);
        const glowRadius = star.size * 0.72 * 3.4;
        ctx.globalAlpha = alpha * 0.78;
        ctx.drawImage(
          this.starGlowSprite,
          star.x - glowRadius,
          star.y - glowRadius,
          glowRadius * 2,
          glowRadius * 2
        );
      }
    }

    ctx.fillStyle = isMainMenu ? '#FFFFFF' : '#E2E8F0';
    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      const twinkle = isMainMenu
        ? 0.78 + 0.22 * Math.sin(vt * 3.0 + star.twinklePhase)
        : 0.72 + 0.28 * Math.sin(vt * 2.5 + star.twinklePhase);
      const alpha = isMainMenu
        ? Math.min(1, (0.55 + star.alpha * 0.65) * twinkle)
        : star.alpha * twinkle * (isDarkLevel ? 0.35 : 1);
      const radius = isMainMenu ? star.size * 0.72 : star.size * 0.5;

      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(star.x, star.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!isPlayingOrOverlay) {
      this.drawMenuShowcaseShip(ctx, state);
      ctx.restore();
      return;
    }

    // Dark Zone spotlight around ship
    const lightRadius = Math.trunc(state.player.size * 4 * 1.25);
    const lightRadiusSq = lightRadius * lightRadius;
    const pCenterX = state.player.position.x + state.player.size / 2;
    const pCenterY = state.player.position.y + state.player.size / 2;

    if (isDarkLevel && this.darkSpotlightSprite) {
      ctx.drawImage(
        this.darkSpotlightSprite,
        pCenterX - lightRadius,
        pCenterY - lightRadius,
        lightRadius * 2,
        lightRadius * 2
      );
    }

    // Particles underneath ship & collectibles (no per-particle save/restore)
    if (state.particlesEnabled && state.particles.length > 0) {
      const particles = state.particles;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const t = pt.life > 0 ? pt.life / pt.maxLife : 0;
        ctx.globalAlpha = pt.alpha * t;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Draw debris & collectibles
    const debrisList = state.debris;
    for (let i = 0; i < debrisList.length; i++) {
      const d = debrisList[i];
      if (!d.isActive) continue;

      const half = d.size / 2;
      const cx = d.position.x + half;
      const cy = d.position.y + half;
      let alpha = 1;

      if (isDarkLevel) {
        const dx = cx - pCenterX;
        const dy = cy - pCenterY;
        const distSq = dx * dx + dy * dy;
        if (distSq > lightRadiusSq) continue;
        alpha = Math.max(0.12, 1.0 - Math.sqrt(distSq) / lightRadius);
      }

      // Subtle aura ring on collectibles, static hazards, and freezing meteors
      if (d.isCollectible) {
        const pulse = 0.5 + 0.5 * Math.sin(vt * 5 + d.pulsePhase);
        ctx.strokeStyle = this.getCollectibleAura(d.type);
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = alpha * (0.28 + 0.25 * pulse);
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * (0.56 + 0.06 * pulse), 0, Math.PI * 2);
        ctx.stroke();
      } else if (d.isStatic) {
        const pulse = 0.5 + 0.5 * Math.sin(vt * 6 + d.pulsePhase);
        ctx.fillStyle = '#EF4444';
        ctx.globalAlpha = alpha * (0.14 + 0.12 * pulse);
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * 0.62, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = alpha * (0.55 + 0.35 * pulse);
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * 0.56, 0, Math.PI * 2);
        ctx.stroke();
      } else if (d.isFreezing) {
        const pulse = 0.5 + 0.5 * Math.sin(vt * 10 + d.pulsePhase);
        ctx.fillStyle = '#FBBF24';
        ctx.globalAlpha = alpha * (0.12 + 0.1 * pulse);
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * 0.64, 0, Math.PI * 2);
        ctx.fill();

        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 2;
        ctx.globalAlpha = alpha * (0.55 + 0.35 * pulse);
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * (0.62 - 0.06 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const texture = d.isCollectible
        ? this.assets.debris[d.type]
        : this.assets.debris[DebrisType.Standard];

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.rotate(d.angle);
      if (isImageReady(texture)) {
        ctx.drawImage(texture, -half, -half, d.size, d.size);
      } else {
        ctx.fillStyle = this.getFallbackColor(d.isCollectible, d.type);
        ctx.beginPath();
        ctx.arc(0, 0, half, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Draw player ship
    const p = state.player;
    const isBlinking =
      state.invulnerableTimer > 0 && Math.floor(state.invulnerableTimer * 18) % 2 === 0;
    const playerImg = this.assets.ships[`${state.selectedShipType}_${state.selectedColor}`];

    ctx.save();
    if (isBlinking) ctx.globalAlpha = 0.45;
    ctx.translate(pCenterX, pCenterY);
    ctx.rotate(p.currentRotation);

    if (p.isMoving && this.thrusterGlowSprite) {
      const glowR = p.size * 0.55;
      ctx.drawImage(this.thrusterGlowSprite, -glowR, p.size * 0.35 - glowR, glowR * 2, glowR * 2);
    }

    if (isImageReady(playerImg)) {
      ctx.drawImage(playerImg, -p.size / 2, -p.size / 2, p.size, p.size);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Floating score / pickup texts (font state set once per frame)
    if (state.floatingTextEnabled && state.floatingTexts.length > 0) {
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const texts = state.floatingTexts;
      for (let i = 0; i < texts.length; i++) {
        const ft = texts[i];
        const alpha = ft.life > 0 ? Math.min(1, ft.life / ft.maxLife) : 0;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    // Damage flash or low-fuel urgency vignette (pre-baked offscreen canvas)
    if (this.vignetteSprite) {
      if (state.damageFlashTimer > 0) {
        ctx.globalAlpha = Math.min(1, (state.damageFlashTimer / 0.28) * 0.35);
        ctx.drawImage(this.vignetteSprite, 0, 0, this.width, this.height);
        ctx.globalAlpha = 1;
      } else if (
        state.currentScreen === GameScreen.Playing &&
        state.timeLeft > 0 &&
        state.timeLeft < 10
      ) {
        const pulse = 0.5 + 0.5 * Math.sin(vt * 6);
        ctx.globalAlpha = 0.08 + 0.1 * pulse;
        ctx.drawImage(this.vignetteSprite, 0, 0, this.width, this.height);
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  }

  private drawMenuShowcaseShip(ctx: CanvasRenderingContext2D, state: GameState): void {
    if (state.currentScreen !== GameScreen.Menu) return;
    const playerImg = this.assets.ships[`${state.selectedShipType}_${state.selectedColor}`];
    if (!isImageReady(playerImg)) return;

    const bobX = this.width * 0.76 + Math.sin(state.visualTime * 0.8) * 14;
    const bobY = this.height * 0.52 + Math.cos(state.visualTime * 1.1) * 12;
    const rot = -0.35 + Math.sin(state.visualTime * 0.6) * 0.08;

    ctx.save();
    ctx.translate(bobX, bobY);
    ctx.rotate(rot);

    if (this.menuAuraSprite) {
      ctx.drawImage(this.menuAuraSprite, -95, -95, 190, 190);
    }

    ctx.drawImage(playerImg, -46, -46, 92, 92);
    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D, state: GameState): void {
    const img = this.assets.backgrounds[state.selectedBackground];
    if (isImageReady(img)) {
      ctx.drawImage(img, -16, -16, this.width + 32, this.height + 32);
    } else {
      ctx.fillStyle = '#050811';
      ctx.fillRect(-16, -16, this.width + 32, this.height + 32);
    }
  }

  private getCollectibleAura(type: DebrisType): string {
    switch (type) {
      case DebrisType.Gold:
        return '#FACC15';
      case DebrisType.Diamond:
        return '#22D3EE';
      case DebrisType.Energy:
        return '#4ADE80';
      case DebrisType.Fuel:
        return '#FB923C';
      default:
        return '#94A3B8';
    }
  }

  private getFallbackColor(isCollectible: boolean, type: DebrisType): string {
    if (!isCollectible) return '#EF4444';
    switch (type) {
      case DebrisType.Gold:
        return '#FACC15';
      case DebrisType.Diamond:
        return '#22D3EE';
      case DebrisType.Energy:
        return '#4ADE80';
      case DebrisType.Fuel:
        return '#FB923C';
      default:
        return '#94A3B8';
    }
  }
}
