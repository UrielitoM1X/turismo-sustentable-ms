import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  authService,
  OAuthConfigResponse,
  RegisterPayload,
} from "../../../api/services/authService";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage } from "../../../i18n/LanguageContext";
import { ROUTES } from "../../../router/routes";

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
            error_callback?: () => void;
          }) => { requestAccessToken: (overrideConfig?: { prompt?: string }) => void };
        };
      };
    };
    FB?: {
      init: (params: {
        appId: string;
        cookie: boolean;
        xfbml: boolean;
        version: string;
      }) => void;
      login: (
        callback: (response: { authResponse?: { accessToken?: string } }) => void,
        options?: { scope?: string }
      ) => void;
    };
  }
}

function loadExternalScript(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Script load failed")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error("Script load failed"));
    document.head.appendChild(script);
  });
}

export function useAuthForm() {
  const { lang, t } = useLanguage();
  const { authNotice, setAuthNotice, refreshSession } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"TOURIST" | "PROVIDER">("TOURIST");
  const [businessName, setBusinessName] = useState("");
  const [rfc, setRfc] = useState("");
  const [error, setError] = useState(authNotice);
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthConfig, setOauthConfig] = useState<OAuthConfigResponse>({
    google_enabled: false,
    google_client_id: null,
    facebook_enabled: false,
    facebook_app_id: null,
  });

  useEffect(() => {
    if (authNotice) {
      setError(authNotice);
    }
  }, [authNotice]);

  useEffect(() => {
    authService
      .getOAuthConfig()
      .then((cfg) => setOauthConfig(cfg))
      .catch(() => {
        // Keep defaults if config endpoint is unreachable
      });
  }, []);

  const toggleMode = () => {
    setError("");
    setSuccess("");
    setAuthNotice("");
    setMode((prev) => (prev === "login" ? "register" : "login"));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setSuccess("");
    setAuthNotice("");
    setLoading(true);

    try {
      if (mode === "register") {
        if (password.length < 8 || password.length > 72) {
          throw new Error(t("auth.passwordLengthError"));
        }

        const payload: RegisterPayload = {
          email: email.trim(),
          password,
          full_name: name.trim(),
          role,
          preferred_language: lang,
        };

        if (role === "PROVIDER") {
          payload.business_name = businessName.trim() || `${name.trim()} Ecoturismo`;
          payload.rfc = rfc.trim().toUpperCase();
        }

        await authService.register(payload);
        setSuccess(t("auth.registerSuccess"));
        setTimeout(() => {
          refreshSession();
          navigate(ROUTES.HOME, { replace: true });
        }, 500);
        return;
      }

      await authService.login(email.trim(), password);
      refreshSession();
      navigate(ROUTES.HOME, { replace: true });
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (loading) return;
    setError("");
    setSuccess("");
    setAuthNotice("");

    const clientId = oauthConfig.google_client_id || "";
    if (!oauthConfig.google_enabled || !clientId) {
      setError(t("auth.googleNotConfigured"));
      return;
    }

    setLoading(true);
    try {
      await loadExternalScript("https://accounts.google.com/gsi/client", "google-gsi-sdk");
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        throw new Error(t("auth.oauthLoadError"));
      }

      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (response) => {
          if (response.error || !response.access_token) {
            setError(t("auth.oauthCancelled"));
            setLoading(false);
            return;
          }
          try {
            await authService.oauthLogin("google", response.access_token, lang);
            refreshSession();
            navigate(ROUTES.HOME, { replace: true });
          } catch (err: any) {
            setError(err.message);
            setLoading(false);
          }
        },
        error_callback: () => {
          setError(t("auth.oauthCancelled"));
          setLoading(false);
        },
      });
      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch (err: any) {
      setError(err.message || t("auth.oauthLoadError"));
      setLoading(false);
    }
  };

  const handleFacebookLogin = async () => {
    if (loading) return;
    setError("");
    setSuccess("");
    setAuthNotice("");

    const appId = oauthConfig.facebook_app_id || "";
    if (!oauthConfig.facebook_enabled || !appId) {
      setError(t("auth.facebookNotConfigured"));
      return;
    }

    setLoading(true);
    try {
      await loadExternalScript("https://connect.facebook.net/en_US/sdk.js", "facebook-jssdk");
      if (!window.FB) {
        throw new Error(t("auth.oauthLoadError"));
      }

      window.FB.init({
        appId,
        cookie: false,
        xfbml: false,
        version: "v20.0",
      });

      window.FB.login(
        (response) => {
          const accessToken = response.authResponse?.accessToken;
          if (!accessToken) {
            setError(t("auth.oauthCancelled"));
            setLoading(false);
            return;
          }
          authService
            .oauthLogin("facebook", accessToken, lang)
            .then(() => {
              refreshSession();
              navigate(ROUTES.HOME, { replace: true });
            })
            .catch((err: any) => {
              setError(err.message);
              setLoading(false);
            });
        },
        { scope: "email,public_profile" }
      );
    } catch (err: any) {
      setError(err.message || t("auth.oauthLoadError"));
      setLoading(false);
    }
  };

  return {
    mode,
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    role,
    setRole,
    businessName,
    setBusinessName,
    rfc,
    setRfc,
    error,
    success,
    loading,
    oauthConfig,
    toggleMode,
    handleSubmit,
    handleGoogleLogin,
    handleFacebookLogin,
  };
}
