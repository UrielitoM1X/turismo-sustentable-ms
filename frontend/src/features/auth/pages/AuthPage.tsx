import React from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useLanguage } from "../../../i18n/LanguageContext";
import { useAuthForm } from "../hooks/useAuthForm";

export default function AuthPage() {
  const { t } = useLanguage();
  const {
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
    toggleMode,
    handleSubmit,
    handleGoogleLogin,
    handleFacebookLogin,
  } = useAuthForm();

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-background transition-colors duration-300">
      <div className="w-full max-w-md bg-white dark:bg-[#2A312C] rounded-[2rem] p-8 sm:p-10 shadow-sm border border-transparent dark:border-white/5">
        {mode === "login" ? (
          <>
            <div className="w-14 h-14 rounded-full bg-[#80FFCC] p-2 flex items-center justify-center mb-6 shadow-sm">
              <img
                src="/logo-komuni.png"
                alt={t("header.brand")}
                className="w-full h-full object-contain"
              />
            </div>
            <h2 className="font-serif text-3xl lg:text-4xl text-[#1E201D] dark:text-white mb-2">
              {t("auth.loginTitle")}
            </h2>
            <p className="text-sm text-[#63665E] dark:text-[#9EA399] mb-8">
              {t("auth.loginSubtitle")}
            </p>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-[#EBE9E0] dark:bg-[#2A352F] flex items-center justify-center mb-6">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#3B523E"
                className="dark:stroke-[#A5B29A]"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
              </svg>
            </div>
            <h2 className="font-serif text-3xl lg:text-4xl text-[#1E201D] dark:text-white mb-2">
              {t("auth.registerTitle")}
            </h2>
            <p className="text-sm text-[#63665E] dark:text-[#9EA399] mb-8">
              {t("auth.registerSubtitle")}
            </p>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#232621] dark:text-[#D1D5CD]">
                  {t("auth.fullName")}
                </label>
                <input
                  required
                  disabled={loading}
                  placeholder={t("auth.fullNamePlaceholder")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#F2EFE9] dark:bg-[#18201C] text-[#232621] dark:text-white placeholder-[#8C9287] rounded-xl px-4 h-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#C81D77]/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#232621] dark:text-[#D1D5CD]">
                  {t("auth.profileType")}
                </label>
                <select
                  disabled={loading}
                  value={role}
                  onChange={(e) => setRole(e.target.value as "TOURIST" | "PROVIDER")}
                  className="w-full bg-[#F2EFE9] dark:bg-[#18201C] text-[#232621] dark:text-white rounded-xl px-4 h-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#C81D77]/50"
                >
                  <option value="TOURIST">{t("auth.roleTourist")}</option>
                  <option value="PROVIDER">{t("auth.roleProvider")}</option>
                </select>
              </div>

              {role === "PROVIDER" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#232621] dark:text-[#D1D5CD]">
                      {t("auth.businessName")}
                    </label>
                    <input
                      required
                      disabled={loading}
                      placeholder={t("auth.businessPlaceholder")}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full bg-[#F2EFE9] dark:bg-[#18201C] text-sm rounded-xl px-4 h-12"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#232621] dark:text-[#D1D5CD]">
                      {t("auth.rfc")}
                    </label>
                    <input
                      required
                      disabled={loading}
                      maxLength={13}
                      placeholder="CVI260101ABC"
                      value={rfc}
                      onChange={(e) => setRfc(e.target.value.toUpperCase())}
                      className="w-full bg-[#F2EFE9] dark:bg-[#18201C] text-sm rounded-xl px-4 h-12 uppercase"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#232621] dark:text-[#D1D5CD]">
              {t("auth.email")}
            </label>
            <input
              required
              disabled={loading}
              type="email"
              placeholder={t("auth.emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#F2EFE9] dark:bg-[#18201C] text-[#232621] dark:text-white placeholder-[#8C9287] rounded-xl px-4 h-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#C81D77]/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#232621] dark:text-[#D1D5CD]">
              {t("auth.password")} {mode === "register" && t("auth.passwordHint")}
            </label>
            <input
              required
              disabled={loading}
              type="password"
              minLength={mode === "register" ? 8 : 6}
              maxLength={72}
              placeholder={mode === "register" ? t("auth.passwordPlaceholder") : "••••••••"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#F2EFE9] dark:bg-[#18201C] text-[#232621] dark:text-white placeholder-[#8C9287] rounded-xl px-4 h-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#C81D77]/50"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 text-xs text-green-700 dark:text-green-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-[#C81D77] hover:bg-[#A91864] dark:bg-[#E24A96] dark:hover:bg-[#C81D77] text-white font-medium rounded-xl h-12 mt-2 transition-colors duration-300"
          >
            {loading
              ? t("common.processing")
              : mode === "login"
              ? t("auth.submitLogin")
              : t("auth.submitRegister")}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-[#63665E] dark:text-[#9EA399]">
            {t("auth.orContinueWith")}
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full h-11 px-4 rounded-xl border border-gray-200 dark:border-white/10 bg-[#F2EFE9] dark:bg-[#18201C] hover:border-[#728C69] text-[#1E201D] dark:text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.2-4.8 9.2-7.3 0-.5-.1-.9-.1-1.3H12z"
              />
            </svg>
            <span>{t("auth.continueGoogle")}</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleFacebookLogin}
            className="w-full h-11 px-4 rounded-xl border border-transparent bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
            </svg>
            <span>{t("auth.continueFacebook")}</span>
          </button>
        </div>

        <div className="mt-8 flex flex-col gap-6">
          <div className="flex justify-between items-center text-sm text-[#63665E] dark:text-[#9EA399]">
            <span>{mode === "login" ? t("auth.noAccount") : t("auth.hasAccount")}</span>
            <button
              type="button"
              onClick={toggleMode}
              className="text-[#C81D77] dark:text-[#E24A96] font-medium hover:underline"
            >
              {mode === "login" ? t("auth.switchToRegister") : t("auth.switchToLogin")}
            </button>
          </div>

          <p className="text-center text-xs text-[#63665E] dark:text-[#9EA399]">
            {t("auth.terms")}
          </p>
        </div>
      </div>
    </div>
  );
}
