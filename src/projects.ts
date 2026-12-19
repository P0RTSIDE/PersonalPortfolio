export type PreviewId =
  | "globe"
  | "blindspot"
  | "toes-down"
  | "deforestation"
  | "filerrank"
  | "ripple"
  | "ejscreen"
  | "congress"
  | "throne";

export interface Project {
  title: string;
  subtitle: string;
  description: string;
  url: string;
  preview: PreviewId;
  image?: string;
  /** When true, open in the same tab (portfolio case study pages). */
  internal?: boolean;
  /** Optional live app URL when the main url is a case study. */
  liveUrl?: string;
  /** Public GitHub repository, used when no live website exists. */
  githubUrl: string;
}

export function projectHref(project: Project): string {
  if (project.liveUrl) return project.liveUrl;
  if (project.url.startsWith("http")) return project.url;
  return project.githubUrl;
}

export function projectHrefIsExternal(project: Project): boolean {
  return projectHref(project).startsWith("http");
}

export const projects: Project[] = [
  {
    title: "EJScreen Rebuilt in SQL",
    subtitle: "Environmental justice data reconstruction",
    description:
      "Independent SQL rebuild of EPA EJScreen 2.3 indexes, percentiles, and indicators from archived public tables. Matches Tier 1 indexes, ACS demographics, lead paint, ozone, NO2, PM2.5, toxic air, and UST. Remaining vintage gaps are disclosed on the case study.",
    url: "/ejscreen",
    preview: "ejscreen",
    internal: true,
    githubUrl: "https://github.com/P0RTSIDE/ejscreen-sql"
  },
  {
    title: "Forest Clearing & Permit Map",
    subtitle: "Environmental geospatial analysis",
    description:
      "Detects vegetation loss in southern Pará via Sentinel-2 change detection (2019 vs 2023), then cross-references cleared patches against ANM SIGMINE mining permits. NDVI baseline live on the map; Siamese U-Net planned. A public-data flagging tool.",
    url: "https://illegal-deforestation-detector.vercel.app/",
    preview: "deforestation",
    image: "/projects/deforestation.png",
    githubUrl: "https://github.com/P0RTSIDE/Illegal-Deforestation-Detector"
  },
  {
    title: "FILERANK",
    subtitle: "SEC fundamentals research",
    description:
      "Ranks small and micro-cap companies by verifiable fundamentals from SEC filings. Revenue, cash runway, and commercial evidence drive the score. Informational research ranking.",
    url: "https://penny-stock-tracker.vercel.app/",
    preview: "filerrank",
    image: "/projects/filerrank.png",
    githubUrl: "https://github.com/P0RTSIDE/penny-stock-tracker"
  },
  {
    title: "Ripple",
    subtitle: "Interactive pond & music studio",
    description:
      "Interactive pond with fish, food, tools, and procedural sound tied to water ripples. Switch to rain-on-glass mode for a built-in rhythm studio with saveable loops that play quietly under the pond.",
    url: "https://ripplefish.xyz/",
    preview: "ripple",
    image: "/projects/ripple.png",
    githubUrl: "https://github.com/P0RTSIDE/Ripple"
  },
  {
    title: "Congressional Stock-Legislation Timing",
    subtitle: "Government transparency tool",
    description:
      "Maps congressional stock disclosures to legislation votes. Surfaces timing signals when members trade tickers linked to a bill before the roll call, with party-split stats and bill-to-sector mapping. The dashboard reports timing overlaps.",
    url: "https://congressional-stock-purchase-tracke.vercel.app/",
    preview: "congress",
    image: "/projects/congress.png",
    githubUrl: "https://github.com/P0RTSIDE/congressional-stock-purchase-tracker"
  },
  {
    title: "Globe of Earthquakes",
    subtitle: "Interactive data visualization",
    description:
      "USGS earthquake data on a 3D globe. Spike height shows frequency; color shows average magnitude.",
    url: "https://globe-of-earthquakes.vercel.app/",
    preview: "globe",
    image: "/projects/globe.png",
    githubUrl: "https://github.com/P0RTSIDE/Globe-of-Earthquakes"
  },
  {
    title: "Blindspot Tracker",
    subtitle: "Media analysis tool",
    description:
      "Per-article political bias analysis from the text itself, framing, sources, and coverage gaps over time.",
    url: "https://political-bias-analysis.vercel.app/analyze",
    preview: "blindspot",
    image: "/projects/blindspot.png",
    githubUrl: "https://github.com/P0RTSIDE/PoliticalBiasAnalysis"
  },
  {
    title: "Toes Down",
    subtitle: "Study tool",
    description: "Web version of Heads Up focused on active recall, custom study packs, and a minimalist UI built for studying.",
    url: "https://toes-down-deployed.vercel.app/",
    preview: "toes-down",
    image: "/projects/toes-down.png",
    githubUrl: "https://github.com/P0RTSIDE/toes-down-deployed"
  },
  {
    title: "THRONE",
    subtitle: "Angel ARG",
    description:
      "A biblically accurate angel ARG web game. Drag the text to move through it.",
    url: "https://throne-delta.vercel.app/",
    preview: "throne",
    image: "/projects/throne.png",
    githubUrl: "https://github.com/P0RTSIDE/THRONE"
  }
];

export const skills = [
  "JavaScript",
  "TypeScript",
  "Python",
  "SQL",
  "PyTorch",
  "React",
  "Next.js",
  "Node.js",
  "Three.js",
  "Canvas",
  "Leaflet",
  "Earth Engine",
  "Data Viz",
  "Vercel",
  "Git"
];
