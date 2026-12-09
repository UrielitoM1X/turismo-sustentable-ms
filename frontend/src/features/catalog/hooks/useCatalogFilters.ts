import { useMemo, useState } from "react";
import { Experience } from "../../../api/services/catalogService";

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

export function useCatalogFilters(experiences: Experience[]) {
  const [searchText, setSearchText] = useState("");
  const [stateFilter, setStateFilter] = useState("Todos");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [onlyPetFriendly, setOnlyPetFriendly] = useState(false);
  const [onlyAccessible, setOnlyAccessible] = useState(false);

  const filteredExperiences = useMemo(() => {
    const query = normalizeText(searchText);
    const normState = normalizeText(stateFilter);

    return experiences.filter((exp) => {
      const expLocation = normalizeText(exp.borough_cdmx || "");
      const matchesSearch =
        !query ||
        normalizeText(exp.title).includes(query) ||
        expLocation.includes(query) ||
        normalizeText(exp.sustainable_practices || "").includes(query);
      const matchesState =
        stateFilter === "Todos" ||
        expLocation === normState ||
        (normState === "ciudad de mexico" && LEGACY_CDMX_BOROUGHS.has(expLocation));
      const matchesCategory =
        categoryFilter === "Todas" ||
        exp.category.toLowerCase() === categoryFilter.toLowerCase();
      const matchesPet = !onlyPetFriendly || Boolean(exp.pet_friendly);
      const matchesAccess = !onlyAccessible || Boolean(exp.accessible);
      return matchesSearch && matchesState && matchesCategory && matchesPet && matchesAccess;
    });
  }, [experiences, searchText, stateFilter, categoryFilter, onlyPetFriendly, onlyAccessible]);

  return {
    searchText,
    setSearchText,
    stateFilter,
    setStateFilter,
    categoryFilter,
    setCategoryFilter,
    onlyPetFriendly,
    togglePetFriendly: () => setOnlyPetFriendly((prev) => !prev),
    onlyAccessible,
    toggleAccessible: () => setOnlyAccessible((prev) => !prev),
    filteredExperiences,
  };
}
