/** Forest Green Luxury palette for the 3D scene */
export const C = {
  forest: "#123329",
  forestSoft: "#264d40",
  soil: "#1e3f35",
  sage: "#93c5a5",
  deepSage: "#367054",
  pale: "#cadcd0",
  ivory: "#f6f2e8",
  wall: "#fcfaf5",
  glow: "#ffdfa0",
  lawn: "#75a886",
  concrete: "#e3eae3",
  water: "#58a288",
  waterLight: "#daf1e6",
  sludge: "#295244",
} as const;

export const DEG = Math.PI / 180;

/** Pie-slice cut-away in the island that reveals the sump & septic tank (model-space angles) */
export const CUT_START = 34 * DEG;
export const CUT_END = 118 * DEG;
export const CUT_SPAN = CUT_END - CUT_START;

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
export const SEPTIC_POS = polar(1.48, SEPTIC_THETA, 0);