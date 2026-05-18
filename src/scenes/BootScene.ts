import Phaser from "phaser";

/**
 * BootScene loads any global assets needed before the game starts.
 * As we add real art, register more `this.load.image()` calls here.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload(): void {
    this.load.image("pot", "assets/sprites/pot-1.png");
  }

  create(): void {
    this.scene.start("WindowsillScene");
  }
}
