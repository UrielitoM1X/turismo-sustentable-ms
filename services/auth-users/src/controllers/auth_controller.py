import json
import secrets
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from src.config.settings import settings
from src.models.user_model import User, TouristProfile, ProviderProfile
from src.schemas.user_schema import (
    UserRegisterRequest,
    UserLoginRequest,
    OAuthLoginRequest,
    OAuthConfigResponse,
    TouristPreferencesUpdate,
    TokenResponse
)
from src.utils.security import hash_password, verify_password, create_access_token

_OAUTH_PLACEHOLDERS = {
    "",
    "your_google_client_id",
    "your_facebook_app_id",
    "your_facebook_app_secret",
}


def _clean_credential(value: str | None) -> str:
    cleaned = (value or "").strip()
    return "" if cleaned in _OAUTH_PLACEHOLDERS else cleaned


def get_oauth_config() -> OAuthConfigResponse:
    google_id = _clean_credential(settings.google_client_id)
    fb_id = _clean_credential(settings.facebook_app_id)
    fb_secret = _clean_credential(settings.facebook_app_secret)
    return OAuthConfigResponse(
        google_enabled=bool(google_id),
        google_client_id=google_id or None,
        facebook_enabled=bool(fb_id and fb_secret),
        facebook_app_id=fb_id if (fb_id and fb_secret) else None,
    )


def _fetch_json(url: str, headers: dict[str, str] | None = None) -> dict:
    req = Request(url, headers=headers or {"Accept": "application/json"})
    try:
        with urlopen(req, timeout=8) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de proveedor social invalido o expirado",
        ) from exc
    except (URLError, TimeoutError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="No fue posible validar la sesion con el proveedor externo",
        ) from exc


def _verify_google_token(token: str) -> tuple[str, str]:
    google_client_id = _clean_credential(settings.google_client_id)
    if not google_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Inicio de sesion con Google no esta configurado en el servidor",
        )

    is_jwt = token.count(".") == 2
    if is_jwt:
        info = _fetch_json(
            f"https://oauth2.googleapis.com/tokeninfo?{urlencode({'id_token': token})}"
        )
        if info.get("aud") != google_client_id or info.get("iss") not in {
            "accounts.google.com",
            "https://accounts.google.com",
        }:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="El token de Google no corresponde a esta aplicacion",
            )
        email = (info.get("email") or "").strip().lower()
        email_verified = str(info.get("email_verified", "")).lower() in {"true", "1"}
        full_name = (info.get("name") or email.split("@")[0]).strip()
    else:
        token_info = _fetch_json(
            f"https://oauth2.googleapis.com/tokeninfo?{urlencode({'access_token': token})}"
        )
        aud = token_info.get("aud") or token_info.get("azp")
        if aud != google_client_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="El token de Google no corresponde a esta aplicacion",
            )
        profile = _fetch_json(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
        )
        email = (profile.get("email") or "").strip().lower()
        email_verified = bool(profile.get("email_verified"))
        full_name = (profile.get("name") or email.split("@")[0]).strip()

    if not email or not email_verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="La cuenta de Google no cuenta con un correo verificado",
        )

    return email, full_name[:150]


def _verify_facebook_token(token: str) -> tuple[str, str]:
    fb_app_id = _clean_credential(settings.facebook_app_id)
    fb_app_secret = _clean_credential(settings.facebook_app_secret)
    if not fb_app_id or not fb_app_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Inicio de sesion con Facebook no esta configurado en el servidor",
        )

    debug_url = "https://graph.facebook.com/debug_token?" + urlencode(
        {
            "input_token": token,
            "access_token": f"{fb_app_id}|{fb_app_secret}",
        }
    )
    debug_data = _fetch_json(debug_url).get("data", {})
    if not debug_data.get("is_valid") or str(debug_data.get("app_id")) != fb_app_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="El token de Facebook no es valido para esta aplicacion",
        )

    me_url = "https://graph.facebook.com/me?" + urlencode(
        {
            "fields": "id,name,email",
            "access_token": token,
        }
    )
    profile = _fetch_json(me_url)
    email = (profile.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Facebook no proporciono un correo electronico verificado para esta cuenta",
        )
    full_name = (profile.get("name") or email.split("@")[0]).strip()
    return email, full_name[:150]


def authenticate_oauth_user(db: Session, data: OAuthLoginRequest) -> TokenResponse:
    if data.provider == "google":
        email, full_name = _verify_google_token(data.token)
    else:
        email, full_name = _verify_facebook_token(data.token)

    user = db.query(User).filter(User.email == email).first()
    if user and user.role == "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Las cuentas de administrador deben iniciar sesion con correo y contrasena",
        )
    if not user:
        unusable_secret = secrets.token_urlsafe(36)
        user = User(
            email=email,
            password_hash=hash_password(unusable_secret),
            full_name=full_name or email.split("@")[0],
            role="TOURIST",
            preferred_language=data.preferred_language,
        )
        db.add(user)
        try:
            db.flush()
            db.add(TouristProfile(user_id=user.id))
            db.commit()
            db.refresh(user)
        except IntegrityError:
            db.rollback()
            user = db.query(User).filter(User.email == email).first()
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="No fue posible crear la cuenta social",
                )

    token = create_access_token(user.id, user.role)
    return TokenResponse(
        access_token=token,
        role=user.role,
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
    )


def register_user(db: Session, data: UserRegisterRequest) -> TokenResponse:
    normalized_email = data.email.strip().lower()

    # Verificar existencia previa del correo electronico
    if db.query(User).filter(User.email == normalized_email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El correo ya se encuentra registrado"
        )

    # Validar campos obligatorios y unicidad de RFC si el rol es proveedor
    clean_business_name = (data.business_name or "").strip()
    clean_rfc = (data.rfc or "").strip().upper()
    if data.role == "PROVIDER":
        if not clean_business_name or not clean_rfc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Razon social y RFC son obligatorios para proveedores"
            )
        if db.query(ProviderProfile).filter(ProviderProfile.rfc == clean_rfc).first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El RFC ya se encuentra registrado"
            )

    # Crear registro principal de usuario
    new_user = User(
        email=normalized_email,
        password_hash=hash_password(data.password),
        full_name=data.full_name.strip(),
        role=data.role,
        preferred_language=data.preferred_language
    )
    db.add(new_user)

    try:
        db.flush()

        # Crear perfil especializado segun rol asignado
        if data.role == "TOURIST":
            db.add(TouristProfile(user_id=new_user.id))
        elif data.role == "PROVIDER":
            db.add(ProviderProfile(
                user_id=new_user.id,
                business_name=clean_business_name,
                rfc=clean_rfc
            ))

        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="El correo o RFC ya se encuentra registrado"
        )

    db.refresh(new_user)

    # Generar token de sesion inmediato
    token = create_access_token(new_user.id, new_user.role)
    return TokenResponse(access_token=token, role=new_user.role, user_id=new_user.id)


def authenticate_user(db: Session, credentials: UserLoginRequest) -> TokenResponse:
    normalized_email = credentials.email.strip().lower()

    # Buscar usuario por correo y verificar contrasena
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales invalidas"
        )

    token = create_access_token(user.id, user.role)
    return TokenResponse(access_token=token, role=user.role, user_id=user.id)


def get_current_user_profile(db: Session, user_id: int) -> dict:
    # Obtener perfil completo del usuario autenticado segun su rol
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )

    profile: dict = {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "preferred_language": user.preferred_language,
        "travel_interests": [],
        "accessibility_needs": [],
        "business_name": None,
        "rfc": None,
    }

    if user.role == "TOURIST":
        tourist = db.query(TouristProfile).filter(TouristProfile.user_id == user.id).first()
        if tourist:
            profile["travel_interests"] = tourist.travel_interests or []
            profile["accessibility_needs"] = tourist.accessibility_needs or []
    elif user.role == "PROVIDER":
        provider = db.query(ProviderProfile).filter(ProviderProfile.user_id == user.id).first()
        if provider:
            profile["business_name"] = provider.business_name
            profile["rfc"] = provider.rfc
            profile["validation_status"] = provider.validation_status

    return profile


def update_tourist_preferences(db: Session, user_id: int, prefs: TouristPreferencesUpdate) -> dict:
    # Actualizar intereses y necesidades de accesibilidad del turista
    profile = db.query(TouristProfile).filter(TouristProfile.user_id == user_id).first()
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Perfil de turista no encontrado"
        )

    profile.travel_interests = prefs.travel_interests
    profile.accessibility_needs = prefs.accessibility_needs
    db.commit()
    return {"message": "Preferencias actualizadas correctamente"}