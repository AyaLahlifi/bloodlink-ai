import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "../../api/client";
import { deleteUser } from "../../api/users";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import RoleBadge from "./RoleBadge";
import UserAvatar from "./UserAvatar";

/**
 * Fenêtre « Supprimer le compte » (page Admin, étape 8).
 * DELETE /users/{id} — irréversible. Conséquences affichées = celles des clés étrangères
 * des migrations (cascadeOnDelete / nullOnDelete), vérifiées dans le code.
 * D62 : la case « Je comprends… » est obligatoire avant d'activer la suppression.
 * - user : le compte à supprimer, ou null quand la fenêtre est fermée
 * - onClose : toute fermeture (Annuler, Échap, ✕, fond gris, après succès)
 * - onDeleted(user) : 204 → la page recharge la liste et les statistiques
 * - onNotFound() : 404 (déjà supprimé ailleurs) → la page se resynchronise
 * La page lui donne une key par compte : la case est décochée à chaque ouverture.
 */
export default function DeleteUserModal({ user, onClose, onDeleted, onNotFound }) {
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canDelete = user !== null && confirmed && !submitting;

  async function handleDelete() {
    if (!canDelete) return;
    setSubmitting(true);
    try {
      await deleteUser(user.id);
      toast.success(`Compte de ${user.name} supprimé`);
      onDeleted(user);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error)); // 403, 404, réseau : message de Laravel ou de client.js
      if (error.response?.status === 404) {
        onNotFound();
        onClose();
      }
      // 403, réseau, 500 : la fenêtre reste ouverte, rien n'a été supprimé
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={user !== null}
      onClose={onClose}
      closeDisabled={submitting}
      title="Supprimer le compte"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button onClick={handleDelete} disabled={!canDelete}>
            {submitting ? "Suppression…" : "Supprimer définitivement"}
          </Button>
        </>
      }
    >
      {user && (
        <div className="space-y-5">
          {/* Le compte concerné, pour être sûr de supprimer le bon */}
          <div className="flex items-center gap-3">
            <UserAvatar name={user.name} />
            <div className="min-w-0 space-y-1">
              <p className="font-semibold break-words text-ink-900">{user.name}</p>
              <p className="text-sm break-words text-ink-500">{user.email}</p>
              <RoleBadge role={user.role} />
            </div>
          </div>

          {/* Conséquences confirmées par les migrations */}
          <div className="space-y-3 rounded-lg bg-blood-50 px-4 py-3 text-sm">
            <p className="font-semibold text-blood-600">Cette action est irréversible.</p>
            <div>
              <p className="text-ink-900">Seront supprimés avec le compte :</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink-900">
                <li>son profil donneur, s'il en a un ;</li>
                <li>ses rendez-vous ;</li>
                <li>ses dons ;</li>
                <li>ses notifications.</li>
              </ul>
            </div>
            <div>
              <p className="text-ink-900">Seront conservés, sans indication d'auteur :</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink-900">
                <li>les demandes qu'il a publiées ;</li>
                <li>les dons qu'il a validés ;</li>
                <li>les suggestions IA qu'il a examinées.</li>
              </ul>
            </div>
          </div>

          {/* D62 : confirmation obligatoire */}
          <label className="flex cursor-pointer items-start gap-3 text-sm text-ink-900">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={submitting}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-blood-600"
            />
            Je comprends que cette suppression est définitive.
          </label>
        </div>
      )}
    </Modal>
  );
}