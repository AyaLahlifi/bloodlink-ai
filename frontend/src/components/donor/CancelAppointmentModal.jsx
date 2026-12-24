import { useState } from "react";
import { toast } from "sonner";
import { cancelAppointment } from "../../api/appointments";
import { errorMessage, validationErrors } from "../../api/client";
import { formatTime } from "../../lib/format";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

const LONG_DATE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * Confirmation avant d'annuler un rendez-vous (PATCH /appointments/{id}/cancel).
 * - appointment : le rendez-vous, ou null quand la fenêtre est fermée
 * - onClose : toute fermeture (Garder, Échap, ✕, fond gris, après succès)
 * - onCancelled(updated) : reçoit le rendez-vous renvoyé par Laravel (statut « annule »)
 * - onConflict() : 404 / 422 → la page recharge la liste depuis Laravel
 * La page lui donne une key par rendez-vous.
 */
export default function CancelAppointmentModal({ appointment, onClose, onCancelled, onConflict }) {
  const [submitting, setSubmitting] = useState(false);

  async function handleCancel() {
    setSubmitting(true);
    try {
      const updated = await cancelAppointment(appointment.id);
      toast.success("Rendez-vous annulé. La place est libérée pour un autre donneur.");
      onCancelled(updated);
      onClose();
    } catch (error) {
      const status = error.response?.status;
      if (status === 422 || status === 404) {
        // Ne peut plus être annulé, ou n'existe plus : message de Laravel, puis resynchronisation
        toast.error(validationErrors(error).status ?? errorMessage(error));
        onConflict();
        onClose();
      } else {
        toast.error(errorMessage(error)); // réseau… : la fenêtre reste ouverte
      }
    } finally {
      setSubmitting(false);
    }
  }

  const slot = appointment?.slot;
  const start = slot?.starts_at ? new Date(slot.starts_at) : null;
  const when =
    start && !Number.isNaN(start.getTime())
      ? `${LONG_DATE.format(start)} à ${formatTime(slot.starts_at)}`
      : "ce créneau";

  return (
    <Modal
      open={appointment !== null}
      onClose={onClose}
      title="Annuler le rendez-vous"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Garder le rendez-vous
          </Button>
          <Button onClick={handleCancel} disabled={submitting}>
            {submitting ? "Annulation…" : "Annuler le rendez-vous"}
          </Button>
        </>
      }
    >
      {appointment && (
        <div className="space-y-3 text-sm text-ink-900">
          <p>
            Voulez-vous annuler votre rendez-vous du <strong>{when}</strong>
            {slot?.center?.name ? ` au ${slot.center.name}` : ""} ?
          </p>
          <p className="text-ink-500">
            La place sera libérée pour un autre donneur. Vous pourrez réserver un autre créneau
            ensuite.
          </p>
        </div>
      )}
    </Modal>
  );
}