import unicodedata
from src.schemas.ai_schema import RecommendationRequest, ChatAssistantRequest
from src.utils.catalog_client import fetch_active_experiences

_MEXICO_STATE_ALIASES: dict[str, str] = {
    "aguascalientes": "Aguascalientes",
    "baja california": "Baja California",
    "bc": "Baja California",
    "baja california sur": "Baja California Sur",
    "bcs": "Baja California Sur",
    "campeche": "Campeche",
    "chiapas": "Chiapas",
    "chihuahua": "Chihuahua",
    "ciudad de mexico": "Ciudad de Mexico",
    "cdmx": "Ciudad de Mexico",
    "mexico city": "Ciudad de Mexico",
    "df": "Ciudad de Mexico",
    "coahuila": "Coahuila",
    "colima": "Colima",
    "durango": "Durango",
    "estado de mexico": "Estado de Mexico",
    "edomex": "Estado de Mexico",
    "guanajuato": "Guanajuato",
    "guerrero": "Guerrero",
    "hidalgo": "Hidalgo",
    "jalisco": "Jalisco",
    "michoacan": "Michoacan",
    "morelos": "Morelos",
    "nayarit": "Nayarit",
    "nuevo leon": "Nuevo Leon",
    "oaxaca": "Oaxaca",
    "puebla": "Puebla",
    "queretaro": "Queretaro",
    "quintana roo": "Quintana Roo",
    "qroo": "Quintana Roo",
    "san luis potosi": "San Luis Potosi",
    "slp": "San Luis Potosi",
    "sinaloa": "Sinaloa",
    "sonora": "Sonora",
    "tabasco": "Tabasco",
    "tamaulipas": "Tamaulipas",
    "tlaxcala": "Tlaxcala",
    "veracruz": "Veracruz",
    "yucatan": "Yucatan",
    "zacatecas": "Zacatecas",
}

_LEGACY_CDMX_BOROUGHS = {
    "alvaro obregon", "azcapotzalco", "benito juarez", "coyoacan",
    "cuajimalpa de morelos", "cuauhtemoc", "gustavo a. madero", "iztacalco",
    "iztapalapa", "la magdalena contreras", "miguel hidalgo", "milpa alta",
    "tlahuac", "tlalpan", "venustiano carranza", "xochimilco",
}


def _normalize(text: str) -> str:
    # Remover diacriticos y convertir a minusculas para comparaciones tolerantes a tildes
    if not text:
        return ""
    decomposed = unicodedata.normalize("NFKD", str(text))
    without_marks = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return without_marks.lower().strip()


def _canonical_state(location: str) -> str:
    norm = _normalize(location)
    if norm in _LEGACY_CDMX_BOROUGHS:
        return "ciudad de mexico"
    mapped = _MEXICO_STATE_ALIASES.get(norm)
    return _normalize(mapped) if mapped else norm


def _score_experience(exp: dict, prefs: RecommendationRequest) -> tuple[int, list[str]]:
    # Calcular puntaje de afinidad y generar razones explicables para la UI
    is_en = prefs.preferred_language == "en"
    score = 0
    reasons: list[str] = []

    normalized_interests = {_normalize(i) for i in prefs.travel_interests if _normalize(i)}
    if _normalize(exp.get("category", "")) in normalized_interests:
        score += 40
        reasons.append(
            f"Matches your interest in {exp.get('category')}"
            if is_en
            else f"Coincide con tu interes en {exp.get('category')}"
        )

    if prefs.preferred_borough and (
        _normalize(exp.get("borough_cdmx", "")) == _normalize(prefs.preferred_borough)
        or _canonical_state(exp.get("borough_cdmx", "")) == _canonical_state(prefs.preferred_borough)
    ):
        score += 25
        reasons.append(
            f"Located in your preferred destination ({prefs.preferred_borough})"
            if is_en
            else f"Ubicada en tu destino preferido ({prefs.preferred_borough})"
        )

    if prefs.requires_accessibility:
        if exp.get("accessible"):
            score += 20
            reasons.append(
                "Verified accessibility available"
                if is_en
                else "Cuenta con accesibilidad verificada"
            )
        else:
            score -= 50

    if prefs.with_pets:
        if exp.get("pet_friendly"):
            score += 20
            reasons.append(
                "Pet-friendly experience"
                if is_en
                else "Actividad apta para asistir con mascotas"
            )
        else:
            score -= 50

    if prefs.max_budget is not None and exp.get("price", 0) <= prefs.max_budget:
        score += 15
        reasons.append(
            "Within your estimated budget"
            if is_en
            else "Dentro de tu presupuesto estimado"
        )

    if not reasons:
        reasons.append(
            "Featured sustainable experience in Mexico"
            if is_en
            else "Experiencia sustentable destacada en Mexico"
        )

    return score, reasons


async def generate_recommendations(
    prefs: RecommendationRequest,
    experiences: list[dict] | None = None,
) -> dict:
    # Obtener catalogo vigente y ordenar experiencias por afinidad explicable
    if experiences is None:
        experiences = await fetch_active_experiences()

    has_explicit_criteria = bool(
        any(_normalize(i) for i in prefs.travel_interests)
        or (prefs.preferred_borough and _normalize(prefs.preferred_borough))
        or prefs.max_budget is not None
        or prefs.with_pets
        or prefs.requires_accessibility
    )
    scored_results = []

    for exp in experiences:
        score, reasons = _score_experience(exp, prefs)
        if (has_explicit_criteria and score > 0) or (not has_explicit_criteria and score >= 0):
            scored_results.append({
                "experience": exp,
                "affinity_score": score,
                "explanation": " | ".join(reasons)
            })

    scored_results.sort(key=lambda item: item["affinity_score"], reverse=True)
    return {
        "total_recommended": len(scored_results[:6]),
        "recommendations": scored_results[:6]
    }


async def process_conversational_query(query: ChatAssistantRequest) -> dict:
    # Interpretar intencion del mensaje (ES/EN) y sugerir experiencias concretas
    text = _normalize(query.message)
    is_en = query.preferred_language == "en"

    detected_categories: list[str] = []
    if any(
        word in text
        for word in [
            "naturaleza", "bosque", "chinampa", "aire libre", "senderismo", "ecoturismo",
            "nature", "forest", "hiking", "outdoors", "trail", "eco", "wildlife",
        ]
    ):
        detected_categories.append("Naturaleza")
    if any(
        word in text
        for word in [
            "comida", "gastronomia", "taller", "cocina", "cafe", "culinario",
            "food", "gastronomy", "cooking", "coffee", "culinary", "eat", "taste",
        ]
    ):
        detected_categories.append("Gastronomia")
    if any(
        word in text
        for word in [
            "cultura", "historia", "museo", "artesania", "barrio", "tradicion",
            "culture", "history", "museum", "craft", "heritage", "art", "tradition",
        ]
    ):
        detected_categories.append("Cultura")
    if any(
        word in text
        for word in [
            "tranquilo", "relajar", "descanso", "silencio", "relax", "paz",
            "quiet", "calm", "peaceful", "slow", "rest", "chill",
        ]
    ):
        detected_categories.append("Viajes Tranquilos")

    combined_interests: list[str] = []
    seen_interests: set[str] = set()
    for interest in [*query.travel_interests, *detected_categories]:
        norm = _normalize(interest)
        if norm and norm not in seen_interests:
            seen_interests.add(norm)
            combined_interests.append(interest)

    with_pets = any(
        word in text
        for word in ["perro", "mascota", "lomito", "dog", "pet", "pets", "puppy"]
    )
    accessible = any(
        word in text
        for word in ["accesible", "silla de ruedas", "movilidad", "accessible", "wheelchair", "mobility"]
    )

    experiences = await fetch_active_experiences()
    detected_location: str | None = None
    for exp in experiences:
        loc = str(exp.get("borough_cdmx") or "").strip()
        if loc and _normalize(loc) in text:
            detected_location = loc
            break
    if not detected_location:
        for alias, canonical in sorted(_MEXICO_STATE_ALIASES.items(), key=lambda kv: len(kv[0]), reverse=True):
            if len(alias) >= 4 and alias in text:
                detected_location = canonical
                break
        if not detected_location and any(tok in text.split() for tok in ("cdmx", "df", "slp", "bcs", "qroo")):
            for tok in ("cdmx", "df", "slp", "bcs", "qroo"):
                if tok in text.split():
                    detected_location = _MEXICO_STATE_ALIASES[tok]
                    break

    prefs = RecommendationRequest(
        travel_interests=combined_interests[:20],
        preferred_borough=detected_location,
        requires_accessibility=accessible,
        with_pets=with_pets,
        preferred_language=query.preferred_language,
    )
    rec_data = await generate_recommendations(prefs, experiences=experiences)
    suggestions = rec_data["recommendations"][:3]

    if not suggestions:
        reply = (
            "I couldn't find published experiences matching those exact criteria in Mexico yet. "
            "Try exploring categories such as Nature, Gastronomy, or Culture."
            if is_en
            else "Aun no encontre experiencias publicadas con esos criterios exactos en Mexico. "
            "Prueba explorar categorias como Naturaleza, Gastronomia o Cultura."
        )
    else:
        titles = ", ".join([item["experience"].get("title", "Experiencia") for item in suggestions])
        reply = (
            f"Based on what you're looking for, I recommend checking out these sustainable options in Mexico: {titles}. "
            "All of them have approved environmental review and ecological capacity control."
            if is_en
            else f"Basado en lo que buscas, te sugiero revisar estas opciones sustentables en Mexico: {titles}. "
            "Todas cuentan con revision ambiental aprobada y control de cupo ecologico."
        )

    return {
        "assistant_reply": reply,
        "suggested_experiences": suggestions
    }
