import * as THREE from "three";

/*
 * "Unique Home Service" printed graphics for the 3D move: the truck's name band, door badges,
 * carton stamps, branded packing tape and luggage tags. Everything is drawn on canvases with the
 * site's own fonts (no downloads) and redrawn once the web fonts have finished loading.
 */

const FOREST = "#173d32";
const SAGE = "#3e7a5c";
const SAGE_LIGHT = "#8dbf9f";
const CREAM = "#f5f2e9";
const NAME = ["Unique", "Home", "Service"] as const;

type Draw = (g: CanvasRenderingContext2D, w: number, h: number, font: string) => void;
export type Brand = {
  band: THREE.CanvasTexture; // truck: wide name band (forest)
  wall: THREE.CanvasTexture; // truck: big name on a cream wall (transparent)
  roof: THREE.CanvasTexture; // truck: roof strip (forest)
  door: THREE.CanvasTexture; // truck: cab door badge
  stamp: THREE.CanvasTexture; // carton: printed stamp (transparent ink)
  tape: THREE.CanvasTexture; // packing tape with repeating name
  tag: THREE.CanvasTexture; // luggage tag
};

/** the site's brand font (Sora via next/font — its variable sits on <html>) */
function displayFont() {
  if (typeof document === "undefined") return "sans-serif";
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-sora").trim();
  return v ? `${v}, sans-serif` : "sans-serif";
}

/** simple house mark: roof + body + door */
function house(g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, door: string) {
  g.save();
  g.translate(x, y);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, s * 0.42);
  g.lineTo(s * 0.5, 0);
  g.lineTo(s, s * 0.42);
  g.lineTo(s * 0.88, s * 0.42);
  g.lineTo(s * 0.88, s);
  g.lineTo(s * 0.12, s);
  g.lineTo(s * 0.12, s * 0.42);
  g.closePath();
  g.fill();
  g.fillStyle = door;
  g.fillRect(s * 0.4, s * 0.62, s * 0.2, s * 0.38);
  g.restore();
}

/** "Unique Home Service" on one line, "Home" in the accent colour; returns its width */
function wordmark(g: CanvasRenderingContext2D, x: number, y: number, size: number, font: string, main: string, accent: string, measureOnly = false) {
  g.font = `800 ${size}px ${font}`;
  g.textBaseline = "middle";
  let cx = x;
  NAME.forEach((word, i) => {
    const text = i < 2 ? `${word} ` : word;
    if (!measureOnly) {
      g.fillStyle = i === 1 ? accent : main;
      g.fillText(text, cx, y);
    }
    cx += g.measureText(text).width;
  });
  return cx - x;
}

/** house mark + wordmark, centred — shrinks to fit so the full name always shows */
function lockup(g: CanvasRenderingContext2D, w: number, h: number, maxSize: number, font: string, main: string, accent: string, door: string) {
  let size = maxSize;
  const total = (sz: number) => sz * 1.45 + wordmark(g, 0, 0, sz, font, main, accent, true);
  if (total(size) > w * 0.9) size *= (w * 0.9) / total(size);
  const tw = wordmark(g, 0, 0, size, font, main, accent, true);
  const icon = size * 1.05;
  const gap = size * 0.4;
  const x0 = (w - (icon + gap + tw)) / 2;
  house(g, x0, h / 2 - icon * 0.55, icon, accent, door);
  wordmark(g, x0 + icon + gap, h / 2 + size * 0.04, size, font, main, accent);
}

/** set a bold font no larger than needed for `text` to fit `maxW` */
function fitFont(g: CanvasRenderingContext2D, text: string, size: number, maxW: number, font: string, weight = 800) {
  g.font = `${weight} ${size}px ${font}`;
  const w = g.measureText(text).width;
  if (w > maxW) g.font = `${weight} ${Math.floor((size * maxW) / w)}px ${font}`;
}

const DRAW: Record<keyof Brand, { size: [number, number]; draw: Draw }> = {
  band: {
    size: [1024, 224],
    draw: (g, w, h, f) => {
      g.fillStyle = FOREST;
      g.fillRect(0, 0, w, h);
      g.fillStyle = SAGE_LIGHT;
      g.fillRect(0, h - 14, w, 14);
      lockup(g, w, h - 14, 92, f, CREAM, SAGE_LIGHT, FOREST);
    },
  },
  wall: {
    size: [1024, 320],
    draw: (g, w, h, f) => {
      g.clearRect(0, 0, w, h);
      lockup(g, w, h * 0.8, 104, f, FOREST, SAGE, CREAM);
      g.fillStyle = SAGE_LIGHT;
      g.fillRect(w * 0.1, h * 0.86, w * 0.8, 12);
    },
  },
  roof: {
    size: [1024, 160],
    draw: (g, w, h, f) => {
      g.fillStyle = FOREST;
      g.fillRect(0, 0, w, h);
      lockup(g, w, h, 70, f, CREAM, SAGE_LIGHT, FOREST);
    },
  },
  door: {
    size: [512, 256],
    draw: (g, w, h, f) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = CREAM;
      g.beginPath();
      g.roundRect(8, 8, w - 16, h - 16, 40);
      g.fill();
      house(g, w / 2 - 40, 28, 80, SAGE, CREAM);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = FOREST;
      fitFont(g, "Unique Home", 50, w - 60, f);
      g.fillText("Unique Home", w / 2, 150);
      g.fillStyle = SAGE;
      fitFont(g, "Service", 40, w - 60, f, 700);
      g.fillText("Service", w / 2, 202);
      g.textAlign = "left";
    },
  },
  stamp: {
    size: [512, 288],
    draw: (g, w, h, f) => {
      g.clearRect(0, 0, w, h);
      const ink = "rgba(23,61,50,0.88)";
      g.strokeStyle = ink;
      g.lineWidth = 9;
      g.beginPath();
      g.roundRect(14, 14, w - 28, h - 28, 26);
      g.stroke();
      house(g, w / 2 - 46, 34, 92, ink, "rgba(202,162,113,1)");
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = ink;
      fitFont(g, "UNIQUE HOME", 50, w - 70, f);
      g.fillText("UNIQUE HOME", w / 2, 172);
      fitFont(g, "SERVICE", 40, w - 70, f);
      g.fillText("SERVICE", w / 2, 224);
      g.textAlign = "left";
    },
  },
  tape: {
    size: [1024, 96],
    draw: (g, w, h, f) => {
      g.fillStyle = "#ead7ac";
      g.fillRect(0, 0, w, h);
      g.fillStyle = FOREST;
      g.font = `800 46px ${f}`;
      g.textBaseline = "middle";
      const text = "UNIQUE HOME SERVICE  •  ";
      const tw = g.measureText(text).width;
      for (let x = 0; x < w + tw; x += tw) g.fillText(text, x, h / 2 + 2);
    },
  },
  tag: {
    size: [256, 160],
    draw: (g, w, h, f) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = CREAM;
      g.beginPath();
      g.roundRect(6, 6, w - 12, h - 12, 20);
      g.fill();
      g.fillStyle = FOREST;
      g.beginPath();
      g.arc(34, h / 2, 10, 0, Math.PI * 2);
      g.fill();
      g.textBaseline = "middle";
      fitFont(g, "Service", 34, w - 76, f);
      g.fillText("Unique", 62, 48);
      g.fillStyle = SAGE;
      g.fillText("Home", 62, 82);
      g.fillStyle = FOREST;
      g.fillText("Service", 62, 116);
    },
  },
};

let cache: Brand | null = null;

/** all brand textures (created once, redrawn when the web fonts are ready) */
export function getBrand(): Brand | null {
  if (typeof document === "undefined") return null;
  if (cache) return cache;
  const canvases: Partial<Record<keyof Brand, HTMLCanvasElement>> = {};
  const textures = {} as Brand;
  const paint = () => {
    const font = displayFont();
    (Object.keys(DRAW) as (keyof Brand)[]).forEach((k) => {
      const c = canvases[k]!;
      const g = c.getContext("2d")!;
      DRAW[k].draw(g, c.width, c.height, font);
      textures[k].needsUpdate = true;
    });
  };
  (Object.keys(DRAW) as (keyof Brand)[]).forEach((k) => {
    const c = document.createElement("canvas");
    [c.width, c.height] = DRAW[k].size;
    canvases[k] = c;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    textures[k] = t;
  });
  textures.tape.wrapS = THREE.RepeatWrapping;
  paint();
  document.fonts?.ready.then(paint).catch(() => {});
  cache = textures;
  return cache;
}
