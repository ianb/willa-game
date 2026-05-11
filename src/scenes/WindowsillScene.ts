/**
 * Slice 1 of the game: one pot, one seed, a watering can.
 *
 * Drag the watering can over the pot to water the seed; the plant grows
 * through a handful of stages and the flower blooms once it's full. No
 * economy, no day cycle, no cat — just the tend-and-grow feel.
 *
 * Visuals are drawn procedurally from Phaser primitives (see draw.ts).
 * The plant's state lives in a pure module (../plant/plant.ts) that is
 * unit-tested without Phaser.
 */

import Phaser from "phaser";
import { initialPlant, tickPlant, type PlantState } from "../plant/plant.ts";
import {
  COLORS,
  drawPlant,
  drawPot,
  drawSill,
  drawSky,
  drawSun,
  drawWindowFrame,
  makeWateringCan,
  POT,
  spoutTip,
} from "./draw.ts";

const CAN_HOME = { x: 670, y: 455 };
const POUR_DISTANCE = 110;

export class WindowsillScene extends Phaser.Scene {
  private plant: PlantState = initialPlant();
  private plantGraphics?: Phaser.GameObjects.Graphics;
  private can?: Phaser.GameObjects.Container;
  private droplets?: Phaser.GameObjects.Particles.ParticleEmitter;
  private hint?: Phaser.GameObjects.Text;
  private isDragging = false;

  constructor() {
    super({ key: "WindowsillScene" });
  }

  create(): void {
    this.drawBackground();
    this.drawForeground();
    this.createPlant();
    this.createWateringCan();
    this.createDroplets();
    this.createHint();
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    const wasStage = this.plant.stage;
    const watering = this.isPouringOnPlant();
    this.plant = tickPlant({ state: this.plant, dt, isWatering: watering });
    if (this.plant.stage !== wasStage && this.plantGraphics) {
      drawPlant(this.plantGraphics, this.plant.stage);
    }
    this.updateDroplets(watering);
    this.updateHint();
  }

  // ---- setup helpers --------------------------------------------------

  private drawBackground(): void {
    const sky = this.add.graphics();
    drawSky(sky);
    const sun = this.add.graphics();
    drawSun(sun);
  }

  private drawForeground(): void {
    const frame = this.add.graphics();
    drawWindowFrame(frame);
    const sill = this.add.graphics();
    drawSill(sill);
    const pot = this.add.graphics();
    drawPot(pot);
  }

  private createPlant(): void {
    this.plantGraphics = this.add.graphics();
    drawPlant(this.plantGraphics, this.plant.stage);
  }

  private createWateringCan(): void {
    const can = makeWateringCan(this, CAN_HOME.x, CAN_HOME.y);
    can.setInteractive(
      new Phaser.Geom.Rectangle(-45, -25, 90, 50),
      Phaser.Geom.Rectangle.Contains,
    );
    this.input.setDraggable(can);

    can.on("dragstart", () => {
      this.isDragging = true;
    });
    can.on("drag", (_p: Phaser.Input.Pointer, dx: number, dy: number) => {
      can.x = dx;
      can.y = dy;
    });
    can.on("dragend", () => {
      this.isDragging = false;
      this.tweens.add({
        targets: can,
        x: CAN_HOME.x,
        y: CAN_HOME.y,
        duration: 350,
        ease: "Sine.easeOut",
      });
    });

    this.can = can;
  }

  private createDroplets(): void {
    // A tiny particle emitter for water droplets. Off by default; we
    // toggle it on while the can is over the pot.
    const texture = this.makeDropletTexture();
    this.droplets = this.add.particles(0, 0, texture, {
      lifespan: 450,
      speed: { min: 40, max: 90 },
      angle: { min: 80, max: 100 },
      scale: { start: 1, end: 0.4 },
      gravityY: 320,
      frequency: 35,
      quantity: 1,
      emitting: false,
    });
  }

  private makeDropletTexture(): string {
    const key = "droplet";
    if (this.textures.exists(key)) {
      return key;
    }
    const g = this.add.graphics();
    g.fillStyle(COLORS.water, 1);
    g.fillCircle(3, 4, 3);
    g.generateTexture(key, 6, 8);
    g.destroy();
    return key;
  }

  private createHint(): void {
    this.hint = this.add
      .text(400, 555, "drag the watering can over the seed", {
        fontFamily: "Georgia, serif",
        fontSize: "18px",
        color: "#fff5e2",
      })
      .setOrigin(0.5)
      .setAlpha(0.85);
  }

  // ---- per-frame helpers ----------------------------------------------

  private isPouringOnPlant(): boolean {
    if (!this.isDragging || !this.can) {
      return false;
    }
    const tip = spoutTip(this.can.x, this.can.y);
    const dx = tip.x - POT.centerX;
    const dy = tip.y - POT.soilY;
    return Math.hypot(dx, dy) < POUR_DISTANCE;
  }

  private updateDroplets(watering: boolean): void {
    if (!this.droplets || !this.can) {
      return;
    }
    if (watering) {
      const tip = spoutTip(this.can.x, this.can.y);
      this.droplets.setPosition(tip.x, tip.y);
      if (!this.droplets.emitting) {
        this.droplets.start();
      }
    } else if (this.droplets.emitting) {
      this.droplets.stop();
    }
  }

  private updateHint(): void {
    if (!this.hint) {
      return;
    }
    if (this.plant.growth >= 1) {
      this.hint.setText("it bloomed");
    } else if (this.plant.growth > 0) {
      this.hint.setText("");
    }
  }
}
