import { useState } from "react";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import { updateUser } from "../../api/users";
import { ROLE_LABELS, ROLES } from "../../lib/roles";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import RoleBadge from "./RoleBadge";

// Les 4 rôles, dans l'ordre d'affichage.
// D56 (option C) : responsable et personnel médical exigent un center_id (Laravel),
// mais aucune route ne liste les centres → désactivés en attendant GET /centers.
const ROLE_CHOICES = [
  { value: ROLES.donor, needsCenter: false },
  { value: ROLES.admin, needsCenter: false },
  { value: ROLES.manager, needsCenter: true },
  { value: ROLES.staff, needsCenter: true },
];

/**
 * Fenêtre « Modifier le rôle » (page Admin, étape 7).
 * Envoie PATCH /users/{id} avec { role } uniquement : jamais de center_id inventé.
 * - user : le compte à modifier, ou null quand la fenêtre est fermée
 * - onClose : toute fermeture (Annuler, Échap, ✕, fond gris, après succès)
 * - onSaved(updated) : reçoit le compte renvoyé par Laravel ; la page recharge liste et statistiques
 * La page lui donne une key par compte : le choix repart du rôle actuel à chaque ouverture.
 */
export default function EditRoleModal({ user, onClose, onSaved }) {
  const [selected, setSelected] = useState(user?.role ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const choice = ROLE_CHOICES.find((item) => item.value === selected);
  const changed = user !== null && selected !== user.role;
  const canSave = changed && choice !== undefined && !choice.needsCenter && !submitting;

  async function handleSave() {
    if (!canSave) return;
    setSubmitting(true);
    setError(null);
    try {
      // Donneur ou admin : Laravel retire lui-même le rattachement au centre
      const updated = await updateUser(user.id, { role: selected });
      toast.success(`Rôle de ${updated.name} : ${ROLE_LABELS[updated.role] ?? updated.role}`);
      onSaved(updated);
      onClose();
    } catch (requestError) {
      const fieldErrors = validationErrors(requestError);
      const fieldMessage = fieldErrors.role ?? fieldErrors.center_id;
      if (fieldMessage) setError(fieldMessage); // 422 : sous le choix du rôle
      else toast.error(errorMessage(requestError)); // 403, réseau… : la fenêtre reste ouverte
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={user !== null}
      onClose={onClose}
      title="Modifier le rôle"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={!canSave}>
            {submitting ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </>
      }
    >
      {user && (
        <div className="space-y-5">
          {/* 1. Le compte et son rôle actuel */}
          <div className="space-y-1.5">
            <p className="font-semibold break-words text-ink-900">{user.name}</p>
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
              Rôle actuel : <RoleBadge role={user.role} />
              {user.center?.name && <span>· {user.center.name}</span>}
            </p>
          </div>

          {/* 2. Le choix du nouveau rôle */}
          <fieldset
            aria-describedby={`role-help${error ? " role-error" : ""}`}
            disabled={submitting}
            className="space-y-2"
          >
            <legend className="mb-2 text-sm font-semibold text-ink-900">Nouveau rôle</legend>
            {ROLE_CHOICES.map((item) => {
              const checked = selected === item.value;
              const unavailable = item.needsCenter;
              return (
                <label
                  key={item.value}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors motion-reduce:transition-none ${
                    checked ? "border-blood-600 bg-blood-50" : "border-line bg-white"
                  } ${unavailable ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-page"}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={item.value}
                    checked={checked}
                    disabled={unavailable}
                    onChange={() => {
                      setSelected(item.value);
                      setError(null);
                    }}
                    className="size-4 accent-blood-600"
                  />
                  <span className="font-medium text-ink-900">
                    {ROLE_LABELS[item.value] ?? item.value}
                  </span>
                  {unavailable && (
                    <span className="ml-auto text-xs text-ink-500">Centre requis</span>
                  )}
                </label>
              );
            })}
          </fieldset>

          <p id="role-help" className="text-sm text-ink-500">
            Les rôles Responsable et Personnel médical nécessitent le choix d'un centre. Ils
            seront disponibles dès que la liste des centres pourra être chargée.
          </p>

          {error && (
            <p id="role-error" className="text-sm text-blood-600">
              {error}
            </p>
          )}

          {/* Conséquences réelles du changement (règles de Laravel) */}
          {changed && user.center && (
            <p className="rounded-lg bg-warn-50 px-3 py-2 text-sm text-warn-700">
              Le rattachement au {user.center.name} sera retiré.
            </p>
          )}
          {changed && selected === ROLES.admin && (
            <p className="rounded-lg bg-warn-50 px-3 py-2 text-sm text-warn-700">
              Ce compte pourra gérer tous les comptes de BloodLink.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}