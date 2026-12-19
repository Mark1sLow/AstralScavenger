import { GameAssets, isImageReady } from './assets';
import { GameController } from './gameController';
import { DebrisType, GameLevel, GameScreen, GameState } from './types';

export class Renderer {
  private readonly width: number;
  private readonly height: number;
  private readonly assets: GameAssets;

  constructor(width: number, height: number, assets: GameAssets) {
    this.width = width;
    this.height = height;
    this.assets = assets;
  }

  render(ctx: CanvasRenderingContext2D, controller: GameController): void {
    const state = controller.getGameState();

    ctx.save();

    // Apply decaying screen shake during impacts
    if (state.screenShake && state.shakeTimer > 0) {
      const mag = state.shakeIntensity * (state.shakeTimer / 0.35);
      const sx = (Math.random() - 0.5) * 2 * mag;
      const sy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(sx, sy);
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
      // Subtle atmospheric scrim so sprites & HUD always pop cleanly; darker on main menu so bright stars gleam
      ctx.fillStyle = isPlayingOrOverlay
        ? 'rgba(5, 8, 17, 0.34)'
        : isMainMenu
        ? 'rgba(9, 12, 16, 0.72)'
        : 'rgba(5, 8, 17, 0.55)';
      ctx.fillRect(-20, -20, this.width + 40, this.height + 40);
    }

    // Parallax starfield (brighter & crisper on the Main Menu)
    for (const star of state.stars) {
      const twinkle = isMainMenu
        ? 0.78 + 0.22 * Math.sin(state.visualTime * 3.0 + star.twinklePhase)
        : 0.72 + 0.28 * Math.sin(state.visualTime * 2.5 + star.twinklePhase);
      const alpha = isMainMenu
        ? Math.min(1, (0.55 + star.alpha * 0.65) * twinkle)
        : star.alpha * twinkle * (isDarkLevel ? 0.35 : 1);
      const radius = isMainMenu ? star.size * 0.72 : star.size * 0.5;

      if (isMainMenu && star.size >= 1.8) {
        const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, radius * 3.4);
        glow.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(star.x, star.y, radius * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isMainMenu
        ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
        : `rgba(226, 232, 240, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!isPlayingOrOverlay) {
      // Ambient idle ship floating subtly on menu screens
      this.drawMenuShowcaseShip(ctx, state);
      ctx.restore();
      return;
    }

    // Dark Zone spotlight around ship
    const lightRadius = Math.trunc(state.player.size * 4 * 1.25);
    const pCenterX = state.player.position.x + state.player.size / 2;
    const pCenterY = state.player.position.y + state.player.size / 2;

    if (isDarkLevel) {
      const grad = ctx.createRadialGradient(pCenterX, pCenterY, 8, pCenterX, pCenterY, lightRadius);
      grad.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
      grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pCenterX, pCenterY, lightRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles underneath ship & collectibles
    if (state.particlesEnabled) {
      for (const pt of state.particles) {
        const t = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = pt.alpha * t;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw debris & collectibles
    for (const d of state.debris) {
      if (!d.isActive) continue;

      const cx = d.position.x + d.size / 2;
      const cy = d.position.y + d.size / 2;
      let alpha = 1;

      if (isDarkLevel) {
        const dx = cx - pCenterX;
        const dy = cy - pCenterY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > lightRadius) continue;
        alpha = Math.max(0.12, 1.0 - distance / lightRadius);
      }

      ctx.save();
      ctx.globalAlpha = alpha;

      // Subtle aura ring on collectibles & lethal static hazards
      if (d.isCollectible) {
        const pulse = 0.5 + 0.5 * Math.sin(state.visualTime * 5 + d.pulsePhase);
        const auraColor = this.getCollectibleAura(d.type);
        ctx.strokeStyle = auraColor;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = alpha * (0.28 + 0.25 * pulse);
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * (0.56 + 0.06 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = alpha;
      } else if (d.isStatic) {
        const pulse = 0.5 + 0.5 * Math.sin(state.visualTime * 6 + d.pulsePhase);
        ctx.fillStyle = `rgba(239, 68, 68, ${(0.14 + 0.12 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * 0.62, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(248, 113, 113, ${(0.55 + 0.35 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * 0.56, 0, Math.PI * 2);
        ctx.stroke();
      } else if (d.isFreezing) {
        const pulse = 0.5 + 0.5 * Math.sin(state.visualTime * 10 + d.pulsePhase);
        ctx.fillStyle = `rgba(251, 191, 36, ${(0.12 + 0.1 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * 0.64, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 + 0.35 * pulse).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, d.size * (0.62 - 0.06 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const texture = d.isCollectible
        ? this.assets.debris[d.type]
        : this.assets.debris[DebrisType.Standard];

      ctx.translate(cx, cy);
      ctx.rotate(d.angle);
      if (isImageReady(texture)) {
        ctx.drawImage(texture, -d.size / 2, -d.size / 2, d.size, d.size);
      } else {
        ctx.fillStyle = this.getFallbackColor(d.isCollectible, d.type);
        ctx.beginPath();
        ctx.arc(0, 0, d.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw player ship
    const p = state.player;
    const isBlinking =
      state.invulnerableTimer > 0 && Math.floor(state.invulnerableTimer * 18) % 2 === 0;
    const playerImg = this.assets.ships[`${state.selectedShipType}_${state.selectedColor}`];

    ctx.save();
    if (isBlinking) ctx.globalAlpha = 0.45;
    ctx.translate(pCenterX, pCenterY);
    ctx.rotate(p.currentRotation);

    // Subtle engine glow under ship
    if (p.isMoving) {
      const glow = ctx.createRadialGradient(0, p.size * 0.35, 2, 0, p.size * 0.35, p.size * 0.55);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, p.size * 0.35, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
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

    // Floating score / pickup texts
    if (state.floatingTextEnabled) {
      for (const ft of state.floatingTexts) {
        const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }

    // Damage flash or low-fuel urgency vignette
    if (state.damageFlashTimer > 0) {
      const flashAlpha = (state.damageFlashTimer / 0.28) * 0.35;
      const dmgGrad = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        this.height * 0.25,
        this.width / 2,
        this.height / 2,
        this.width * 0.75
      );
      dmgGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
      dmgGrad.addColorStop(1, `rgba(239, 68, 68, ${flashAlpha.toFixed(3)})`);
      ctx.fillStyle = dmgGrad;
      ctx.fillRect(0, 0, this.width, this.height);
    } else if (
      state.currentScreen === GameScreen.Playing &&
      state.timeLeft > 0 &&
      state.timeLeft < 10
    ) {
      const pulse = 0.5 + 0.5 * Math.sin(state.visualTime * 6);
      const warnAlpha = 0.08 + 0.1 * pulse;
      const warnGrad = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        this.height * 0.3,
        this.width / 2,
        this.height / 2,
        this.width * 0.75
      );
      warnGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
      warnGrad.addColorStop(1, `rgba(239, 68, 68, ${warnAlpha.toFixed(3)})`);
      ctx.fillStyle = warnGrad;
      ctx.fillRect(0, 0, this.width, this.height);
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

    const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 95);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 95, 0, Math.PI * 2);
    ctx.fill();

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
