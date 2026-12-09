import { Experience } from "../../../api/services/catalogService";

export type RecommendationCategorySlug = "naturaleza" | "relax" | "cultura" | "mascotas";

export interface RecommendationCategoryConfig {
  slug: RecommendationCategorySlug;
  titleKey: string;
  matchesExperience: (exp: Experience) => boolean;
}

export interface CuratedDestination {
  slug: string;
  name: string;
  boroughKeywords: string[];
  size: string;
  top: string;
  left: string;
  bg: string;
  icon: boolean;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export const RECOMMENDATION_CATEGORIES: RecommendationCategoryConfig[] = [
  {
    slug: "naturaleza",
    titleKey: "recs.catNature",
    matchesExperience: (exp) => exp.category.toLowerCase() === "naturaleza",
  },
  {
    slug: "relax",
    titleKey: "recs.catRelax",
    matchesExperience: (exp) => exp.category.toLowerCase() === "viajes tranquilos",
  },
  {
    slug: "cultura",
    titleKey: "recs.catCulture",
    matchesExperience: (exp) =>
      exp.category.toLowerCase() === "cultura" || exp.category.toLowerCase() === "gastronomia",
  },
  {
    slug: "mascotas",
    titleKey: "recs.catPets",
    matchesExperience: (exp) => Boolean(exp.pet_friendly),
  },
];

export const CURATED_DESTINATIONS: CuratedDestination[] = [
  {
    slug: "baja-california-sur",
    name: "Baja California Sur",
    boroughKeywords: ["baja california sur", "la paz", "loreto", "cabo pulmo", "espiritu santo"],
    size: "w-28 h-28 lg:w-36 lg:h-36",
    top: "14%",
    left: "14%",
    bg: "bg-[#F2EFE9] dark:bg-[#18201C]",
    icon: false,
  },
  {
    slug: "oaxaca",
    name: "Oaxaca",
    boroughKeywords: ["oaxaca", "sierra norte", "huatulco", "hierve el agua"],
    size: "w-40 h-40 lg:w-56 lg:h-56",
    top: "54%",
    left: "13%",
    bg: "bg-white dark:bg-[#252D28]",
    icon: true,
  },
  {
    slug: "jalisco",
    name: "Jalisco",
    boroughKeywords: ["jalisco", "vallarta", "tequila", "tapalpa", "mazamitla"],
    size: "w-32 h-32 lg:w-44 lg:h-44",
    top: "22%",
    left: "31%",
    bg: "bg-[#E3E5D8] dark:bg-[#2A352F]",
    icon: true,
  },
  {
    slug: "michoacan",
    name: "Michoacán",
    boroughKeywords: ["michoacan", "monarca", "patzcuaro", "janitzio"],
    size: "w-28 h-28 lg:w-36 lg:h-36",
    top: "68%",
    left: "34%",
    bg: "bg-[#C3CEB9] dark:bg-[#3B523E]",
    icon: true,
  },
  {
    slug: "veracruz",
    name: "Veracruz",
    boroughKeywords: ["veracruz", "tuxtlas", "jalcomulco", "coatepec", "xalapa"],
    size: "w-24 h-24 lg:w-32 lg:h-32",
    top: "11%",
    left: "49%",
    bg: "bg-[#B0C49F] dark:bg-[#4B6846]",
    icon: false,
  },
  {
    slug: "ciudad-de-mexico",
    name: "Ciudad de México",
    boroughKeywords: [
      "ciudad de mexico",
      "cdmx",
      "xochimilco",
      "tlalpan",
      "ajusco",
      "chapultepec",
      "milpa alta",
      "dinamos",
      "cuemanco",
      "coyoacan",
    ],
    size: "w-44 h-44 lg:w-60 lg:h-60",
    top: "43%",
    left: "51%",
    bg: "bg-white dark:bg-[#252D28]",
    icon: true,
  },
  {
    slug: "chiapas",
    name: "Chiapas",
    boroughKeywords: ["chiapas", "lacandona", "palenque", "san cristobal"],
    size: "w-32 h-32 lg:w-44 lg:h-44",
    top: "65%",
    left: "71%",
    bg: "bg-[#B0C49F] dark:bg-[#4B6846]",
    icon: true,
  },
  {
    slug: "quintana-roo",
    name: "Quintana Roo",
    boroughKeywords: ["quintana roo", "sian ka", "bacalar", "tulum", "cozumel"],
    size: "w-36 h-36 lg:w-48 lg:h-48",
    top: "18%",
    left: "73%",
    bg: "bg-[#E3E5D8] dark:bg-[#2A352F]",
    icon: true,
  },
  {
    slug: "yucatan",
    name: "Yucatán",
    boroughKeywords: ["yucatan", "celestun", "cenote", "merida", "rio lagartos"],
    size: "w-28 h-28 lg:w-36 lg:h-36",
    top: "47%",
    left: "87%",
    bg: "bg-[#F2EFE9] dark:bg-[#18201C]",
    icon: false,
  },
];

export function findRecommendationCategory(
  slug?: string
): RecommendationCategoryConfig {
  return (
    RECOMMENDATION_CATEGORIES.find((c) => c.slug === slug) ||
    RECOMMENDATION_CATEGORIES[0]
  );
}

export function findCuratedDestination(slug?: string): CuratedDestination | null {
  if (!slug) return null;
  const normalized = normalizeText(decodeURIComponent(slug));
  return CURATED_DESTINATIONS.find((d) => d.slug === normalized) || null;
}

export function matchesDestination(
  exp: Experience,
  destination: CuratedDestination
): boolean {
  const haystack = normalizeText(
    `${exp.borough_cdmx} ${exp.title} ${exp.sustainable_practices || ""}`
  );
  return destination.boroughKeywords.some((kw) => haystack.includes(normalizeText(kw)));
}
