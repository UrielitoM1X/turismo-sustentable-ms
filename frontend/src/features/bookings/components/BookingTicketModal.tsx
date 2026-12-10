import React from "react";
import { useNavigate } from "react-router-dom";
import { Check, CheckCircle2, ChevronLeft, Clock, X, XCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { TouristBooking } from "../../../api/services/bookingService";
import { Experience } from "../../../api/services/catalogService";
import { useLanguage } from "../../../i18n/LanguageContext";
import { ROUTES } from "../../../router/routes";
import { formatBreakdownChips } from "./CheckoutModal";

interface BookingTicketModalProps {
  booking: TouristBooking | null;
  experience?: Experience;
  onClose: () => void;
}

export default function BookingTicketModal({
  booking,
  experience,
  onClose,
}: BookingTicketModalProps) {
  const { t, lang, formatStatus } = useLanguage();
  const navigate = useNavigate();

  if (!booking) return null;

  const statusUpper = String(booking.status || "").toUpperCase();
  const isConfirmed =
    statusUpper === "CONFIRMED" || statusUpper === "PAID" || statusUpper === "COMPLETED";
  const isCancelled = statusUpper === "CANCELLED" || statusUpper === "EXPIRED";

  const accessCode = booking.access_code || `TS-${booking.id}`;
  const title = experience ? experience.title : t("bookings.expTitle", { id: booking.experience_id });

  const formattedDate = (() => {
    const parsed = new Date(`${booking.activity_date}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return booking.activity_date;
    return parsed.toLocaleDateString(lang === "en" ? "en-US" : "es-MX", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  })();

  const petsText = experience?.pet_friendly ? t("ticket.petsAllowed") : t("ticket.petsNone");
  const accessibilityText = booking.accessibility_notes?.trim()
    ? booking.accessibility_notes.trim()
    : experience?.accessible
      ? t("ticket.accessibilityOk")
      : t("ticket.accessibilityNone");

  const breakdownChips = formatBreakdownChips(booking.guest_breakdown, t);
  const qrPayload = JSON.stringify({
    code: accessCode,
    booking_id: booking.id,
    experience_id: booking.experience_id,
    date: booking.activity_date,
    guests: booking.guests_count,
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[2rem] bg-[#F6F4EE] dark:bg-[#171E19] text-foreground shadow-2xl my-6 max-h-[92vh] overflow-y-auto border border-black/5 dark:border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 pt-5 pb-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 text-sm font-medium text-foreground/80 hover:text-foreground transition"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{t("ticket.header")}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-foreground/70 hover:text-foreground transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status header */}
        <div className="px-6 pt-2 pb-5 text-center">
          <div
            className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center mb-3 ${
              isConfirmed
                ? "bg-[#E2E6DC] dark:bg-[#2A372D] text-[#4E6B47] dark:text-[#9FC092]"
                : isCancelled
                  ? "bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                  : "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
            }`}
          >
            {isConfirmed ? (
              <Check className="w-6 h-6" />
            ) : isCancelled ? (
              <XCircle className="w-6 h-6" />
            ) : (
              <Clock className="w-6 h-6" />
            )}
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl">
            {isConfirmed
              ? t("ticket.successTitle")
              : isCancelled
                ? t("ticket.cancelledTitle")
                : t("ticket.pendingTitle")}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {isConfirmed
              ? t("ticket.successSubtitle")
              : isCancelled
                ? t("ticket.cancelledSubtitle")
                : t("ticket.pendingSubtitle")}
          </p>
        </div>

        {/* Main ticket card */}
        <div className="px-5 pb-6 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-[#232C25] overflow-hidden shadow-sm border border-black/5 dark:border-white/5">
            {/* Scenic mountain illustration */}
            <div className="relative h-24 w-full bg-[#C9D4BF] dark:bg-[#BAC5B0] overflow-hidden">
              <svg
                viewBox="0 0 400 100"
                preserveAspectRatio="none"
                className="w-full h-full"
              >
                <circle cx="310" cy="30" r="14" fill="#E6CFA8" opacity="0.85" />
                <path
                  d="M0 100 L65 38 L125 82 L195 30 L265 85 L340 42 L400 88 L400 100 Z"
                  fill="#92A686"
                />
                <path
                  d="M0 100 L95 45 L165 92 L245 48 L330 96 L400 62 L400 100 Z"
                  fill="#6E8563"
                />
                <path d="M168 100 L186 58 L200 58 L222 100 Z" fill="#DED7C8" opacity="0.9" />
                {/* Stylized pine trees */}
                <path d="M36 92 L36 62 M24 76 L36 60 L48 76 M27 84 L36 72 L45 84" stroke="#2D4230" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M342 94 L342 66 M331 80 L342 64 L353 80" stroke="#2D4230" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <span className="text-[10px] font-bold tracking-[0.16em] text-[#728C69] uppercase">
                  {t("ticket.badge")}
                </span>
                <h3 className="font-serif text-xl mt-1 leading-snug">{title}</h3>
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2EFE9] dark:bg-[#2F3A32] text-xs font-medium text-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#728C69]" />
                  <span>{formatStatus(booking.status)}</span>
                </div>
              </div>

              <div className="space-y-3 pt-1 text-xs border-b border-border pb-4">
                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    {t("ticket.dateLabel")}
                  </span>
                  <span className="font-medium capitalize">{formattedDate}</span>
                </div>

                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    {t("ticket.guestsLabel")}
                  </span>
                  <span className="font-medium">
                    {t(booking.guests_count === 1 ? "ticket.guestsOne" : "ticket.guestsMany", {
                      count: booking.guests_count,
                    })}
                  </span>
                  {breakdownChips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {breakdownChips.map((chip) => (
                        <span
                          key={chip}
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F2EFE9] dark:bg-[#18201C] text-[#3B523E] dark:text-[#A5B29A]"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    {t("ticket.petsLabel")}
                  </span>
                  <span className="font-medium">{petsText}</span>
                </div>

                <div>
                  <span className="text-[11px] text-muted-foreground block">
                    {t("ticket.accessibilityLabel")}
                  </span>
                  <span className="font-medium">{accessibilityText}</span>
                </div>
              </div>

              {/* QR Access Pass */}
              <div className="pt-1 text-center space-y-2.5">
                <p className="text-xs text-muted-foreground">{t("ticket.passLabel")}</p>
                <div className="inline-flex p-3.5 rounded-2xl bg-white shadow-sm border border-black/5">
                  <QRCodeSVG
                    value={qrPayload}
                    size={156}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#111814"
                  />
                </div>
                <p className="font-mono text-sm font-bold tracking-wider text-foreground">
                  {accessCode}
                </p>
                <p className="text-[11px] text-muted-foreground">{t("ticket.qrHint")}</p>
              </div>
            </div>
          </div>

          {/* Before your visit tip box */}
          <div className="rounded-2xl bg-[#EAE8E0] dark:bg-[#232C25] p-4 text-xs space-y-1">
            <p className="font-semibold text-foreground">{t("ticket.beforeTitle")}</p>
            <p className="text-muted-foreground leading-relaxed">{t("ticket.beforeBody")}</p>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-[#C81D77] hover:bg-[#A91864] text-white h-11 text-sm font-medium transition shadow-sm"
            >
              {t("ticket.close")}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(ROUTES.EXPLORE);
              }}
              className="w-full text-xs text-muted-foreground hover:text-foreground py-1.5 transition"
            >
              {t("ticket.exploreMore")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
