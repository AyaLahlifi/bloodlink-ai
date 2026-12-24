
import { CalendarDays, Clock3, X } from "lucide-react";
import { formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";

const CancelCenterAppointmentModal = ({
  appointment,
  loading,
  onClose,
  onConfirm,
}) => {
  if (!appointment) return null;

  const donor = appointment.donor;
  const startDate = new Date(appointment.starts_at);

  const dateLabel = Number.isNaN(startDate.getTime())
    ? ""
    : new Intl.DateTimeFormat("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(startDate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-appointment-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="cancel-appointment-title"
              className="text-lg font-semibold text-ink-900"
            >
              Annuler le rendez-vous ?
            </h2>

            <p className="mt-2 text-sm text-ink-500">
              Cette action notifiera le donneur.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fermer"
            className="rounded-lg p-2 text-ink-500 hover:bg-page disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <div className="my-5 space-y-3 rounded-xl bg-page p-4">
          <p className="font-semibold text-ink-900">
            {donor?.name || "Donneur inconnu"}
          </p>

          {donor?.blood_group && (
            <BloodGroupPill group={donor.blood_group} />
          )}

          {dateLabel && (
            <div className="flex items-center gap-2 text-sm text-ink-600">
              <CalendarDays size={16} />
              <span>{dateLabel}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-ink-600">
            <Clock3 size={16} />
            <span>
              {formatTime(appointment.starts_at)} –{" "}
              {formatTime(appointment.ends_at)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={onClose}
          >
            Garder le rendez-vous
          </Button>

          <Button
            type="button"
            disabled={loading}
            onClick={onConfirm}
          >
            {loading ? "Annulation…" : "Confirmer l’annulation"}
          </Button>
        </div>
      </section>
    </div>
  );
};

export default CancelCenterAppointmentModal;
