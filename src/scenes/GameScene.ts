import Phaser from "phaser";
import { GAME_CONFIG } from "../config.ts";
import { bounceVelocity } from "../physics/bounce.ts";

/**
 * Placeholder scene: a "ball" rectangle bouncing inside the play area.
 * Replace with real gameplay once art/design exist.
 */
export class GameScene extends Phaser.Scene {
  private ball?: Phaser.GameObjects.Rectangle;
  private velocity = { x: 220, y: 180 };

  constructor() {
    super({ key: "GameScene" });
  }

  create(): void {
    const { width, height } = GAME_CONFIG;

    this.add
      .text(width / 2, 40, "Willa Game", {
        fontFamily: "sans-serif",
        fontSize: "32px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    this.ball = this.add.rectangle(width / 2, height / 2, 40, 40, 0xffcc00);
  }

  update(_time: number, delta: number): void {
    if (!this.ball) {
      return;
    }
    const dt = delta / 1000;
    const next = bounceVelocity({
      x: this.ball.x,
      y: this.ball.y,
      vx: this.velocity.x,
      vy: this.velocity.y,
      dt,
      bounds: {
        width: GAME_CONFIG.width,
        height: GAME_CONFIG.height,
        margin: this.ball.width / 2,
      },
    });
    this.ball.x = next.x;
    this.ball.y = next.y;
    this.velocity.x = next.vx;
    this.velocity.y = next.vy;
  }
}
