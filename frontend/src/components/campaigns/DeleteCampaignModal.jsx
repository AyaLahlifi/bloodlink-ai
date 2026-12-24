import { Trash2 } from "lucide-react";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

/**
 * Fenêtre de confirmation « Supprimer la campagne » (T6).
 * Aucun appel API ici : la page envoie DELETE /campaigns/{id} et gère les erreurs.
 * Laravel conserve les créneaux de la campagne (ils deviennent des créneaux sans campagne).
 * - open : fenêtre ouverte
 * - campaign : campagne de GET /center/campaigns ({ id, title, location, starts_on, ends_on, slots_count })
 * - loading : suppression en cours → boutons désactivés et fermeture bloquée (Échap, ✕, fond gris)
 * - onConfirm(campaign) : clic sur « Supprimer »
 * - onClose() : toute fermeture (Annuler, Échap, ✕, fond gris)
 */
export default function DeleteCampaignModal({ open, campaign, loading = false, onConfirm, onClose }) {
  const slotsCount = typeof campaign?.slots_count === "number" ? campaign.slots_count : null;

  return (
    <Modal
      open={open && Boolean(campaign)}
      onClose={onClose}
      title="Supprimer la campagne"
      closeDisabled={loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button
            icon={Trash2}
            onClick={() => onConfirm(campaign)}
            disabled={loading || !campaign}
            aria-busy={loading}
          >
            {loading ? "Suppression…" : "Supprimer"}
          </Button>
        </>
      }
    >
      {campaign && (
        <div className="space-y-3 text-sm">
          <p className="text-ink-900">
            Voulez-vous vraiment supprimer la campagne{" "}
            <span className="font-semibold break-words">« {campaign.title} »</span> ?
          </p>

          <p className="rounded-lg bg-warn-50 px-3 py-2 text-warn-700">
            Les créneaux seront conservés et ne seront plus associés à cette campagne.
            {slotsCount !== null && slotsCount > 0 && (
              <>
                {" "}
                {slotsCount > 1
                  ? `${slotsCount} créneaux sont concernés.`
                  : "1 créneau est concerné."}
              </>
            )}
          </p>

          <p className="text-ink-500">Cette action est définitive.</p>
        </div>
      )}
    </Modal>
  );
}