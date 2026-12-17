import { Player } from './types';

export class PlayerLogic {
  setPlayerDirectionAndMove(
    player: Player,
    dx: number,
    dy: number,
    width: number,
    height: number,
    playerSize: number
  ): void {
    const totalDx = dx;
    const totalDy = dy;

    if (totalDx !== 0 || totalDy !== 0) {
      player.targetRotation = Math.atan2(-totalDy, -totalDx) - Math.PI / 2;
    }

    const newX = player.position.x + totalDx * player.speed;
    const newY = player.position.y + totalDy * player.speed;

    if (newX >= 0 && newX <= width - playerSize) {
      player.position = { x: Math.trunc(newX), y: player.position.y };
    }

    if (newY >= 0 && newY <= height - playerSize) {
      player.position = { x: player.position.x, y: Math.trunc(newY) };
    }
  }

  updatePlayerRotation(player: Player): void {
    if (player.currentRotation !== player.targetRotation) {
      let diff = player.targetRotation - player.currentRotation;
      if (diff > Math.PI) diff -= 2 * Math.PI;
      if (diff < -Math.PI) diff += 2 * Math.PI;
      player.currentRotation += diff * player.rotationSpeed;
      if (Math.abs(diff) < 0.01) {
        player.currentRotation = player.targetRotation;
      }
    }
  }
}
