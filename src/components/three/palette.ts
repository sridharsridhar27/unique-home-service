/** Forest Green Luxury palette for the 3D scene */
export const C = {
  forest: "#173d32",
  forestSoft: "#2b5446",
  soil: "#244a3e",
  sage: "#8dbf9f",
  deepSage: "#3e7a5c",
  pale: "#c7d9cb",
  ivory: "#f5f2e9",
  wall: "#fbf9f4",
  glow: "#ffe7b3",
  lawn: "#74a684",
  concrete: "#dfe6df",
  water: "#5fa38a",
  waterLight: "#d4ece1",
  sludge: "#2f5a4b",
} as const;

export const DEG = Math.PI / 180;

/** Pie-slice cut-away in the island that reveals the sump & septic tank (model-space angles) */
export const CUT_START = 34 * DEG;
export const CUT_END = 118 * DEG;

/** Island dimensions */
export const ISLAND = {
  topRadius: 2.36,
  bottomRadius: 2.2,
  lawnRadius: 2.27,
  depth: 0.9,
} as const;

/** Position from a polar angle (0 = +z / front, increasing towards +x) */
export function polar(r: number, theta: number, y: number): [number, number, number] {
  return [r * Math.sin(theta), y, r * Math.cos(theta)];
}

/** Sump sits directly under the overhead tank so the pipe story reads clearly */
export const SUMP_POS = polar(1.6, 98 * DEG, 0);
export const SEPTIC_THETA = 56 * DEG;
