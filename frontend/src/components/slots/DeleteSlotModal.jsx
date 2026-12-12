
import { Trash2 } from "lucide-react";
import { formatTime } from "../../lib/format";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

const DAY = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function dayLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : DAY.format(date);
}

/**
 * Confirmation de suppression d'un créneau.
 * Le parent gère l'appel API et les erreurs.
 */
export default function DeleteSlotModal({
  slot,
  loading = false,
  onClose,
  onConfirm,
}) {
  const taken =
    slot &&
    typeof slot.remaining === "number" &&
    typeof slot.capacity === "number"
      ? Math.max(0, slot.capacity - slot.remaining)
      : null;

  return (
    <Modal
      open={slot !== null}
      onClose={onClose}
      title="Supprimer le créneau"
      closeDisabled={loading}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            Retour
          </Button>

          <Button
            icon={Trash2}
            onClick={() => onConfirm(slot)}
            disabled={loading || slot === null}
            aria-busy={loading}
          >
            {loading ? "Suppression…" : "Supprimer"}
          </Button>
        </>
      }
    >
      {slot && (
        <div className="space-y-3 text-sm">
          <p className="text-ink-900">
            Voulez-vous vraiment supprimer le créneau du{" "}
            <span className="font-semibold">
              {dayLabel(slot.starts_at)}, de{" "}
              {formatTime(slot.starts_at)} à {formatTime(slot.ends_at)}
            </span>{" "}
            ?
          </p>

          {slot.campaign?.title && (
            <p className="text-ink-500">
              Campagne : {slot.campaign.title}
            </p>
          )}

          {taken !== null && taken > 0 ? (
            <p className="rounded-lg bg-warn-50 px-3 py-2 text-warn-700">
              {taken > 1
                ? `Ce créneau a ${taken} rendez-vous : le centre refusera la suppression tant qu'ils ne sont pas annulés.`
                : "Ce créneau a 1 rendez-vous : le centre refusera la suppression tant qu'il n'est pas annulé."}
            </p>
          ) : (
            <p className="text-ink-500">
              Il ne sera plus proposé aux donneurs. Cette action est définitive.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
