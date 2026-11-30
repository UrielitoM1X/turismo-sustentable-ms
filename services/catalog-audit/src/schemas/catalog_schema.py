import unicodedata
from typing import Annotated, Literal, Optional
from pydantic import BaseModel, BeforeValidator, Field

# Catalogo oficial de las 32 entidades federativas de la Republica Mexicana
MEXICO_STATES = {
    "Aguascalientes",
    "Baja California",
    "Baja California Sur",
    "Campeche",
    "Chiapas",
    "Chihuahua",
    "Ciudad de Mexico",
    "Coahuila",
    "Colima",
    "Durango",
    "Estado de Mexico",
    "Guanajuato",
    "Guerrero",
    "Hidalgo",
    "Jalisco",
    "Michoacan",
    "Morelos",
    "Nayarit",
    "Nuevo Leon",
    "Oaxaca",
    "Puebla",
    "Queretaro",
    "Quintana Roo",
    "San Luis Potosi",
    "Sinaloa",
    "Sonora",
    "Tabasco",
    "Tamaulipas",
    "Tlaxcala",
    "Veracruz",
    "Yucatan",
    "Zacatecas",
}

# Alcaldias historicas de CDMX conservadas para compatibilidad con registros existentes
CDMX_BOROUGHS = {
    "Alvaro Obregon", "Azcapotzalco", "Benito Juarez", "Coyoacan",
    "Cuajimalpa de Morelos", "Cuauhtemoc", "Gustavo A. Madero", "Iztacalco",
    "Iztapalapa", "La Magdalena Contreras", "Miguel Hidalgo", "Milpa Alta",
    "Tlahuac", "Tlalpan", "Venustiano Carranza", "Xochimilco",
}

VALID_LOCATIONS = MEXICO_STATES | CDMX_BOROUGHS

VALID_CATEGORIES = ("Naturaleza", "Gastronomia", "Cultura", "Viajes Tranquilos")
CategoryLiteral = Literal["Naturaleza", "Gastronomia", "Cultura", "Viajes Tranquilos"]


def strip_accents(value: str) -> str:
    # Normalizar texto Unicode y remover tildes para comparacion canonica
    normalized = unicodedata.normalize("NFKD", value.strip())
    return "".join(ch for ch in normalized if not unicodedata.combining(ch))


_CATEGORY_MAP = {strip_accents(cat).lower(): cat for cat in VALID_CATEGORIES}
_LOCATION_MAP = {strip_accents(loc).lower(): loc for loc in VALID_LOCATIONS}
_LOCATION_ALIASES = {
    "cdmx": "Ciudad de Mexico",
    "df": "Ciudad de Mexico",
    "distrito federal": "Ciudad de Mexico",
    "mexico city": "Ciudad de Mexico",
    "edomex": "Estado de Mexico",
    "edo mex": "Estado de Mexico",
    "edo. mex.": "Estado de Mexico",
    "slp": "San Luis Potosi",
    "bcs": "Baja California Sur",
    "bc": "Baja California",
    "qroo": "Quintana Roo",
    "q. roo": "Quintana Roo",
    "nl": "Nuevo Leon",
}


def normalize_category(value: object) -> object:
    # Convertir categoria con o sin tilde al valor canonico esperado
    if isinstance(value, str):
        key = strip_accents(value).lower()
        return _CATEGORY_MAP.get(key, value.strip())
    return value


def normalize_location(value: str) -> str:
    # Convertir estado o alcaldia con o sin tilde al nombre canonico
    key = strip_accents(value).lower()
    if key in _LOCATION_ALIASES:
        return _LOCATION_ALIASES[key]
    return _LOCATION_MAP.get(key, strip_accents(value))


# Alias retrocompatible
normalize_borough = normalize_location

NormalizedCategory = Annotated[CategoryLiteral, BeforeValidator(normalize_category)]


class AuditDecisionRequest(BaseModel):
    # Validar resolucion del administrador sobre evidencias ambientales
    decision: Literal["APPROVED", "REJECTED"]
    reviewer_notes: Optional[str] = Field(default=None, max_length=500)


class ExperienceCreateRequest(BaseModel):
    # Validar datos para publicar experiencia turistica en la Republica Mexicana
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=20)
    category: NormalizedCategory
    borough_cdmx: str
    latitude: float = Field(ge=14.5, le=32.72)
    longitude: float = Field(ge=-118.4, le=-86.7)
    duration_minutes: int = Field(gt=0)
    price: float = Field(ge=0)
    max_capacity: int = Field(gt=0, le=50)
    pet_friendly: bool = False
    accessible: bool = False
    sustainable_practices: str = Field(min_length=10)
