import { CalendarClock, MapPin, Megaphone, X } from "lucide-react";
import { formatDayTime, formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";
import UrgencyBadge from "../ui/UrgencyBadge";

// « mardi 9 décembre » et la pastille de date « 9 / déc. »
const LONG_DATE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const DAY_NUMBER = new Intl.DateTimeFormat("fr-FR", { day: "numeric" });
const SHORT_MONTH = new Intl.DateTimeFormat("fr-FR", { month: "short" });

/**
 * Un rendez-vous du donneur (US6), tel que le renvoie GET /my/appointments.
 * - appointment : { id, status, reserved_at, can_cancel, slot, blood_request }
 * - onCancel(appointment) : facultatif ; le bouton n'apparaît que si Laravel renvoie can_cancel = true
 */
export default function AppointmentCard({ appointment, onCancel }) {
  const { status, reserved_at: reservedAt, can_cancel: canCancel, slot, blood_request: need } =
    appointment;
  const start = slot?.starts_at ? new Date(slot.starts_at) : null;
  const validStart = start && !Number.isNaN(start.getTime());

  return (
    <Card as="article" aria-label={validStart ? `Rendez-vous du ${LONG_DATE.format(start)}` : "Rendez-vous"}>
      <div className="flex items-start gap-4">
        {/* Pastille de date */}
        <div
          aria-hidden="true"
          className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-blood-50 py-2 text-blood-600"
        >
          <span className="text-xl leading-none font-bold">
            {validStart ? DAY_NUMBER.format(start) : "—"}
          </span>
          <span className="mt-1 text-xs font-semibold uppercase">
            {validStart ? SHORT_MONTH.format(start) : ""}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-ink-900 first-letter:uppercase">
                {validStart ? LONG_DATE.format(start) : "Date inconnue"}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-ink-500">
                <CalendarClock aria-hidden="true" className="size-4" />
                {formatTime(slot?.starts_at)} – {formatTime(slot?.ends_at)}
              </p>
            </div>
            <StatusChip status={status} />
          </div>

          {slot?.center && (
            <p className="flex items-start gap-1.5 text-sm text-ink-900">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-500" />
              <span>
                {slot.center.name}
                {slot.center.address && (
                  <span className="block text-ink-500">{slot.center.address}</span>
                )}
              </span>
            </p>
          )}

          {slot?.campaign && (
            <p className="flex items-start gap-1.5 text-sm text-ink-900">
              <Megaphone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-500" />
              <span>
                {slot.campaign.title}
                {slot.campaign.location && (
                  <span className="block text-ink-500">{slot.campaign.location}</span>
                )}
              </span>
            </p>
          )}

          {/* La demande à laquelle ce rendez-vous répond (si réservé depuis une alerte ou un besoin) */}
          {need && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-page px-3 py-2 text-sm">
              <span className="text-ink-500">Pour la demande</span>
              <BloodGroupPill group={need.blood_group} />
              <UrgencyBadge urgency={need.urgency} />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-xs text-ink-500">Réservé le {formatDayTime(reservedAt)}</p>
            {canCancel && onCancel && (
              <Button variant="ghost" size="sm" icon={X} onClick={() => onCancel(appointment)}>
                Annuler
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}