// AssetPack configuration.
// Source assets live in `raw-assets/`. AssetPack writes optimized/processed
// output to `public/assets/`, which Vite then serves at /assets/.
// See https://pixijs.io/assetpack/ for the full plugin set.

export default {
  entry: "./raw-assets",
  output: "./public/assets",
  cache: true,
  pipes: [
    // Add pipes (e.g. compress, mipmap, spritesheet, audio) as the project grows.
    // For now AssetPack just copies + hashes file names through the cache.
  ],
};
