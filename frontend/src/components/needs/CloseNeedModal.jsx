import { useState } from "react";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import { closeNeed } from "../../api/needs";
import { formatDayTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import UrgencyBadge from "../ui/UrgencyBadge";

const groupLabel = (group) => group.replace("-", "−"); // D24

/**
 * Fenêtre « Clôturer la demande » (D41).
 * - need : la demande à clôturer, ou null quand la fenêtre est fermée
 * - onClose : toute fermeture (Retour, Échap, ✕, fond gris, après succès)
 * - onClosed(updated) : reçoit la demande renvoyée par Laravel (statut satisfaite / annulee)
 * - onConflict : 422 « déjà clôturée » → la page recharge sa liste
 * Pas de formulaire : les boutons vont dans le footer de Modal.
 */
export default function CloseNeedModal({ need, onClose, onClosed, onConflict }) {
  const [pending, setPending] = useState(null); // statut en cours d'envoi, ou null

  async function handleClose(status) {
    setPending(status);
    try {
      const updated = await closeNeed(need.id, status);
      const label = groupLabel(updated.blood_group);
      toast.success(
        status === "satisfaite"
          ? `Demande ${label} marquée comme satisfaite`
          : `Demande ${label} annulée`,
      );
      onClosed(updated); // D42 : la page retire la demande de la liste
      onClose();
    } catch (error) {
      if (error.response?.status === 422) {
        // Déjà clôturée (ex. depuis un autre onglet) : message de Laravel, puis resynchronisation
        toast.error(validationErrors(error).status ?? errorMessage(error));
        onConflict();
        onClose();
      } else {
        toast.error(errorMessage(error)); // 403, réseau… : la fenêtre reste ouverte
      }
    } finally {
      setPending(null);
    }
  }

  const busy = pending !== null;

  return (
    <Modal
      open={need !== null}
      onClose={onClose}
      title={need ? `Clôturer la demande ${groupLabel(need.blood_group)}` : ""}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Retour
          </Button>
          <Button variant="secondary" onClick={() => handleClose("annulee")} disabled={busy}>
            {pending === "annulee" ? "Clôture…" : "Annuler la demande"}
          </Button>
          <Button onClick={() => handleClose("satisfaite")} disabled={busy}>
            {pending === "satisfaite" ? "Clôture…" : "Marquer comme satisfaite"}
          </Button>
        </>
      }
    >
      {need && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <BloodGroupPill group={need.blood_group} />
            <span className="font-semibold text-ink-900">
              {need.quantity} {need.quantity > 1 ? "poches" : "poche"}
            </span>
            <UrgencyBadge urgency={need.urgency} />
          </div>
          <dl className="space-y-1 text-sm">
            <div className="flex gap-2">
              <dt className="text-ink-500">Échéance :</dt>
              <dd>{formatDayTime(need.deadline_at)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-ink-500">Donneurs alertés :</dt>
              <dd>{need.notified_count}</dd>
            </div>
          </dl>
          <p className="text-sm text-ink-500">
            Une fois clôturée, la demande n'apparaîtra plus dans les demandes en cours.
          </p>
        </div>
      )}
    </Modal>
  );
}