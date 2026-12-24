
import { Clock3, Droplet, Phone } from "lucide-react";
import { formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";
import UrgencyBadge from "../ui/UrgencyBadge";

const isUpcoming = (appointment, now) => {
  const start = new Date(appointment.starts_at);
  return !Number.isNaN(start.getTime()) && start > now;
};

const getInitials = (name) => {
  if (!name) return "?";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

/**
 * Un rendez-vous du centre (US7) + bouton « Enregistrer le don » (US10).
 * onRecordDonation(appointment) : facultatif ; le bouton n'apparaît que si Laravel
 * renvoie can_record_donation === true (jour du RDV ou après, ni annulé ni honoré).
 */
const CenterAppointmentItem = ({
  appointment,
  now,
  onConfirm,
  onCancel,
  onRecordDonation,
  pending,
  disabled = false,
}) => {
  const donor = appointment.donor;
  const request = appointment.blood_request;
  const upcoming = isUpcoming(appointment, now);

  const canConfirm =
    appointment.status === "en_attente" && upcoming;

  const canCancel =
    ["en_attente", "confirme"].includes(appointment.status) &&
    upcoming;

  // US10 : décision de Laravel, jamais recalculée ici
  const canRecord =
    appointment.can_record_donation === true &&
    typeof onRecordDonation === "function";

  const busy = Boolean(pending) || disabled;

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blood-50 text-sm font-semibold text-blood-700">
            {getInitials(donor?.name)}
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-ink-900">
              {donor?.name || "Donneur inconnu"}
            </p>

            {donor?.phone && (
              <a
                href={`tel:${donor.phone}`}
                className="mt-1 inline-flex items-center gap-1 text-sm text-ink-500 hover:text-blood-600"
              >
                <Phone size={14} />
                {donor.phone}
              </a>
            )}
          </div>
        </div>

        <StatusChip status={appointment.status} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {donor?.blood_group && (
          <BloodGroupPill group={donor.blood_group} />
        )}

        <div className="flex items-center gap-2 text-sm text-ink-600">
          <Clock3 size={16} />
          <span>
            {formatTime(appointment.starts_at)} –{" "}
            {formatTime(appointment.ends_at)}
          </span>
        </div>
      </div>

      {request && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-page p-3">
          <span className="text-sm text-ink-500">
            Demande associée :
          </span>

          <BloodGroupPill group={request.blood_group} />

          {request.urgency && (
            <UrgencyBadge urgency={request.urgency} />
          )}
        </div>
      )}

      {(canConfirm || canCancel || canRecord) && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
          {canCancel && (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => onCancel(appointment)}
            >
              Annuler
            </Button>
          )}

          {canConfirm && (
            <Button
              type="button"
              disabled={busy}
              onClick={() => onConfirm(appointment)}
            >
              {pending === "confirme"
                ? "Confirmation…"
                : "Confirmer"}
            </Button>
          )}

          {canRecord && (
            <Button
              type="button"
              icon={Droplet}
              disabled={busy}
              onClick={() => onRecordDonation(appointment)}
            >
              {pending === "don"
                ? "Enregistrement…"
                : "Enregistrer le don"}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
};

export default CenterAppointmentItem;