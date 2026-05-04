export const GAME_CONFIG = {
  width: 800,
  height: 600,
  backgroundColor: "#1d1d28",
} as const;

export type GameDimensions = {
  width: number;
  height: number;
};
