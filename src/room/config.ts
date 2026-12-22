/** Tweak these. Keys are the GLB material names. */
export const PALETTE: Record<string, string> = {
  None: "#d9d0c4",
  aire: "#c5d4dc",
  anotador: "#efe6d6",
  "anotador.001": "#e7d3b4",
  "anotador.002": "#d9c4a4",
  "anotador.003": "#c9b79a",
  "anotador.004": "#f4efe6",
  bag: "#8d6b4a",
  barra: "#8e9296",
  base: "#6d645c",
  bedb: "#6b4e3d",
  botonl: "#2c3138",
  bottle: "#8fbfb2",
  bucket: "#c47a4a",
  "bucket.001": "#b5653a",
  "bucket.002": "#d08a55",
  "bucket.003": "#a85b34",
  canasto: "#c4a36a",
  car: "#c4524a",
  "car.001": "#3d6ea8",
  "car.002": "#d7a441",
  cd: "#efeae2",
  chancla: "#2f5e57",
  cloth: "#6f8f9a",
  "cloth.001": "#8a6a78",
  "cloth.002": "#9a7b55",
  "cloth.003": "#4e6270",
  couch: "#a68478",
  frazada: "#c46b5a",
  "frazada.001": "#7f8f72",
  furniture: "#c4a574",
  gold: "#d4b06a",
  guitarra: "#b5523a",
  habita: "#cbb89a",
  jacket: "#3e4c5a",
  light: "#fff1cf",
  metal: "#b7c0c8",
  monitor: "#1b2430",
  "Material.005": "#000000",
  "Material.006": "#e7e7e7",
  "Material.007": "#00c0ff",
  "Material.008": "#e7b454",
  "Material.009": "#50a720",
  "Material.010": "#2f6f9a",
  "Material_0.001": "#ffffff",
  Silver: "#c5ccd4",
  parlante: "#2a2e33",
  parlatext: "#ece7df",
  "pen.001": "#2f4f73",
  "pen.002": "#8d3d3d",
  persiana: "#f3ecdf",
  pesa: "#4a4e52",
  pillow: "#f6efe4",
  "pillow.001": "#e7d5c4",
  "pillow-2": "#f3e7da",
  rueda: "#2a2a2a",
  shoe_base: "#f2f0ec",
  "shoe_base.001": "#d7d2cb",
  "shoe base": "#f2f0ec",
  "shoe base.001": "#d7d2cb",
  taza: "#efe8dc",
  tv: "#161c28",
  tv2: "#221c2a",
  umbrella: "#c4493a",
  vaso: "#d5ebe8",
  "vaso.001": "#c5ddd8",
  vidrio: "#d7e7ea",
  wood: "#a56b43"
};

export const EMISSIVE: Record<string, { color: string; intensity: number }> = {
  monitor: { color: "#9fd4ff", intensity: 0.7 },
  tv: { color: "#ffd7a8", intensity: 0.42 },
  tv2: { color: "#e7b6ff", intensity: 0.38 },
  light: { color: "#ffd27a", intensity: 1.2 },
  "Material.010": { color: "#16324a", intensity: 0.18 }
};

const METAL = new Set(["gold", "metal", "Silver"]);
const CLEAR: Record<string, number> = {
  vidrio: 0.28,
  "Material.006": 0.1,
  "Material.007": 0.56
};

export function styleMaterial(name: string) {
  const glow = EMISSIVE[name];
  const opacity = CLEAR[name] ?? 1;
  return {
    color: PALETTE[name] ?? "#cfc6ba",
    roughness: name === "vidrio" || name === "Material.006" ? 0.08 : METAL.has(name) ? 0.38 : glow ? 0.45 : 0.72,
    metalness: METAL.has(name) ? (name === "gold" ? 0.9 : 0.75) : 0,
    transparent: opacity < 1,
    opacity,
    emissive: glow?.color ?? "#000000",
    emissiveIntensity: glow?.intensity ?? 0
  };
}

export interface Hotspot {
  id: string;
  label: string;
  meshNames: string[];
  /** Every mesh whose name starts with one of these is part of the hotspot. */
  meshPrefixes?: string[];
  /** Every mesh whose name starts with this is part of the hotspot. */
  meshPrefix?: string;
  url: string;
  description: string;
}

export const HOTSPOTS: Hotspot[] = [
  {
    id: "filerank",
    label: "FILERANK",
    meshNames: ["Plane006", "Plane006_1"],
    url: "https://penny-stock-tracker.vercel.app/",
    description: "Ranks small companies from SEC filings. Research ranking."
  },
  {
    id: "forest",
    label: "Forest Clearing & Permit Map",
    meshNames: [],
    meshPrefix: "monstera",
    url: "https://illegal-deforestation-detector.vercel.app/",
    description: "Satellite vegetation loss in southern Pará, checked against public mining permits."
  },
  {
    id: "ejscreen",
    label: "EJScreen Rebuilt in SQL",
    meshNames: ["Cube070", "Cube070_1"],
    url: "https://ejscreen-k0nyiyamz-p0rtsides-projects.vercel.app/",
    description:
      "Independent SQL rebuild of EPA EJScreen 2.3 indexes and indicators from archived public tables."
  },
  {
    id: "ripple",
    label: "Ripple",
    meshNames: ["Cube001", "Cube002", "Cube003"],
    meshPrefixes: ["Icosphere", "tree", "Mesh_"],
    url: "https://ripplefish.xyz/",
    description: "An interactive pond with fish and a built-in rhythm studio."
  },
  {
    id: "congress",
    label: "Congressional Stock-Legislation Timing",
    meshNames: ["Cube011", "Cube011_1", "Cube011_2"],
    url: "https://congressional-stock-purchase-tracke.vercel.app/",
    description: "Timing overlaps between stock disclosures and votes."
  },
  {
    id: "blindspot",
    label: "Blindspot Tracker",
    meshNames: ["Cube013", "Cube013_1", "Cube013_2"],
    url: "https://political-bias-analysis.vercel.app/analyze",
    description: "Per-article political bias, framing, sources, and coverage gaps."
  },
  {
    id: "globe",
    label: "Globe of Earthquakes",
    meshNames: ["Cylinder003", "Cylinder003_1"],
    url: "https://globe-of-earthquakes.vercel.app/",
    description: "USGS earthquakes on a 3D globe. Spike height is frequency, color is magnitude."
  },
  {
    id: "toes-down",
    label: "Toes Down",
    meshNames: ["Cube107", "Cube107_1", "Cube110", "Cube110_1"],
    url: "https://toes-down-deployed.vercel.app/",
    description: "A Heads Up style study tool built around active recall and custom packs."
  },
  {
    id: "throne",
    label: "THRONE",
    meshNames: ["chair"],
    url: "https://throne-delta.vercel.app/",
    description: "A biblically accurate angel ARG web game. Drag the text to move through it."
  },
  {
    id: "about",
    label: "About me",
    meshNames: ["matress"],
    url: "",
    description:
      "I build interactive web tools that turn complex data into something you can actually use, from disaster visualizations to media analysis. In my free time I like to box, listen to Bill Evans, and rollerblade. Avid enjoyer of Indie films and roguelike games."
  }
];

export const HOTSPOT_MESHES = new Set(HOTSPOTS.flatMap((hotspot) => hotspot.meshNames));

export function meshIsHotspot(name: string) {
  if (HOTSPOT_MESHES.has(name)) return true;
  return HOTSPOTS.some(
    (hotspot) =>
      hotspot.meshPrefixes?.some((prefix) => name.startsWith(prefix)) ||
      (hotspot.meshPrefix ? name.startsWith(hotspot.meshPrefix) : false)
  );
}
