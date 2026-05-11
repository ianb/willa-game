import Phaser from "phaser";
import { GAME_CONFIG } from "./config.ts";
import { BootScene } from "./scenes/BootScene.ts";
import { WindowsillScene } from "./scenes/WindowsillScene.ts";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_CONFIG.width,
  height: GAME_CONFIG.height,
  backgroundColor: GAME_CONFIG.backgroundColor,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, WindowsillScene],
};

new Phaser.Game(config);
