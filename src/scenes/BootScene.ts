import Phaser from "phaser";

/**
 * BootScene loads any global assets needed before the game starts.
 * Right now there's nothing to load — it transitions straight to the
 * windowsill scene. Add `this.load.*` calls here once we have real art.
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
    this.scene.start("WindowsillScene");
  }
}
