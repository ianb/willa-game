import Phaser from "phaser";

/**
 * BootScene loads any global assets needed before the game starts.
 * Right now it's a placeholder that immediately transitions to GameScene.
 * Add `this.load.*` calls here once AssetPack outputs are wired up.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload(): void {
    // Example (uncomment once raw-assets/ has files):
    // this.load.image("logo", "assets/logo.png");
  }

  create(): void {
    this.scene.start("GameScene");
  }
}
