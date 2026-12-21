// The `.txt` grids compiled by the pixel-grids plugin (vite.ts).

declare module "*.txt?pixel" {
  const def: import("./components/icons/grid").PixelIconDef;
  export default def;
}

declare module "*.txt?pixel-cursor" {
  const def: import("./components/icons/grid").PixelCursorDef;
  export default def;
}
