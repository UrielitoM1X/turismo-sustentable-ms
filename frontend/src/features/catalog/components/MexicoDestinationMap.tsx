import React, { useMemo, useState } from "react";
import { MapPin, RotateCcw } from "lucide-react";
import { Experience } from "../../../api/services/catalogService";
import { useLanguage } from "../../../i18n/LanguageContext";
import { MEXICO_STATES } from "../../../shared/constants/catalog";
import { MEXICO_MAP_VIEWBOX, MEXICO_STATE_PATHS } from "../data/mexicoMapPaths";

interface MexicoDestinationMapProps {
  experiences: Experience[];
  selectedState: string;
  onSelectState: (state: string) => void;
}

const LEGACY_CDMX_BOROUGHS = new Set([
  "alvaro obregon",
  "azcapotzalco",
  "benito juarez",
  "coyoacan",
  "cuajimalpa de morelos",
  "cuauhtemoc",
  "gustavo a. madero",
  "iztacalco",
  "iztapalapa",
  "la magdalena contreras",
  "miguel hidalgo",
  "milpa alta",
  "tlahuac",
  "tlalpan",
  "venustiano carranza",
  "xochimilco",
]);

function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function MexicoDestinationMap({
  experiences,
  selectedState,
  onSelectState,
}: MexicoDestinationMapProps) {
  const { t } = useLanguage();
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const stateCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const state of MEXICO_STATES) {
      counts[state] = 0;
    }

    const normToState = new Map<string, string>();
    for (const state of MEXICO_STATES) {
      normToState.set(normalizeText(state), state);
    }

    for (const exp of experiences) {
      const loc = normalizeText(exp.borough_cdmx || "");
      const direct = normToState.get(loc);
      if (direct) {
        counts[direct] = (counts[direct] || 0) + 1;
      } else if (LEGACY_CDMX_BOROUGHS.has(loc)) {
        counts["Ciudad de Mexico"] = (counts["Ciudad de Mexico"] || 0) + 1;
      }
    }

    return counts;
  }, [experiences]);

  const activePreview = hoveredState || (selectedState !== "Todos" ? selectedState : null);
  const activeCount = activePreview ? stateCounts[activePreview] ?? 0 : experiences.length;

  return (
    <section
      aria-label={t("catalog.mapAria")}
      className="bg-white dark:bg-[#2A312C] rounded-3xl p-4 sm:p-6 shadow-sm mb-8 border border-[#728C69]/15"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#10D48E]/15 text-[#0CA86F] dark:text-[#10D48E] flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-lg sm:text-xl leading-tight">
              {activePreview ? activePreview : t("catalog.mapTitle")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {activePreview
                ? t(activeCount === 1 ? "catalog.mapExpOne" : "catalog.mapExpMany", {
                    count: activeCount,
                  })
                : t("catalog.mapSubtitle", { count: experiences.length })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10D48E]" />
            {t("catalog.mapLegendAvailable")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C81D77]" />
            {t("catalog.mapLegendSelected")}
          </span>
          {selectedState !== "Todos" && (
            <button
              type="button"
              onClick={() => onSelectState("Todos")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2EFE9] dark:bg-[#18201C] text-foreground hover:bg-[#E3E5D8] transition text-xs font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              {t("catalog.mapAll")}
            </button>
          )}
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-2xl bg-[#F5F3ED] dark:bg-[#18201C] border border-black/5 dark:border-white/5 p-2 sm:p-4">
        <svg
          viewBox={MEXICO_MAP_VIEWBOX}
          className="w-full h-auto max-h-[420px] select-none"
          role="img"
          aria-label={t("catalog.mapAria")}
        >
          {MEXICO_STATE_PATHS.map((stateItem) => {
            const count = stateCounts[stateItem.name] ?? 0;
            const isSelected = selectedState === stateItem.name;
            const isHovered = hoveredState === stateItem.name;
            const hasExperiences = count > 0;

            const fillClass = isSelected
              ? "fill-[#C81D77] drop-shadow-[0_0_8px_rgba(200,29,119,0.55)]"
              : isHovered
                ? "fill-[#10D48E] drop-shadow-[0_0_6px_rgba(16,212,142,0.5)]"
                : hasExperiences
                  ? "fill-[#10D48E]/65 dark:fill-[#10D48E]/55"
                  : "fill-[#DCE2D5] dark:fill-[#263229]";

            return (
              <path
                key={stateItem.id}
                d={stateItem.path}
                role="button"
                tabIndex={0}
                aria-label={`${stateItem.name} (${count})`}
                aria-pressed={isSelected}
                onClick={() => onSelectState(isSelected ? "Todos" : stateItem.name)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectState(isSelected ? "Todos" : stateItem.name);
                  }
                }}
                onMouseEnter={() => setHoveredState(stateItem.name)}
                onMouseLeave={() => setHoveredState(null)}
                className={`${fillClass} stroke-white dark:stroke-[#141A16] transition-all duration-150 cursor-pointer focus:outline-none`}
                strokeWidth={isSelected || isHovered ? 1.8 : 1}
                strokeLinejoin="round"
              >
                <title>{`${stateItem.name} (${count})`}</title>
              </path>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
