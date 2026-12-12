
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getCenters } from "../../api/centers";
import { errorMessage, validationErrors } from "../../api/client";
import { updateUser } from "../../api/users";
import { ROLE_LABELS, ROLES } from "../../lib/roles";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import Select from "../ui/Select";
import RoleBadge from "./RoleBadge";

// Les 4 rôles, dans l'ordre d'affichage.
// Responsable et personnel médical exigent un center_id (UserController : required_if) → choix du centre (T2).
const ROLE_CHOICES = [
  { value: ROLES.donor, needsCenter: false },
  { value: ROLES.admin, needsCenter: false },
  { value: ROLES.manager, needsCenter: true },
  { value: ROLES.staff, needsCenter: true },
];

/** Identifiant du centre actuel du compte, en texte (valeur du Select), ou "". */
function currentCenterOf(user) {
  const id = user?.center?.id ?? user?.center_id;
  return id === undefined || id === null ? "" : String(id);
}

/**
 * Fenêtre « Modifier le rôle » (page Admin, étape 7 ; T2 : choix du centre).
 * Envoie PATCH /users/{id} :
 * - { role, center_id } pour responsable et personnel médical (centre choisi dans GET /centers) ;
 * - { role } pour donneur et admin (Laravel retire lui-même le rattachement au centre).
 * Aucun centre inventé : la liste vient de GET /centers, rechargée à chaque ouverture
 * (un centre ajouté par l'admin, T8, y apparaît aussitôt).
 * - user : le compte à modifier, ou null quand la fenêtre est fermée
 * - onClose : toute fermeture (Annuler, Échap, ✕, fond gris, après succès)
 * - onSaved(updated) : reçoit le compte renvoyé par Laravel ; la page recharge liste et statistiques
 * La page lui donne une key par compte : le choix repart du rôle et du centre actuels à chaque ouverture.
 */
export default function EditRoleModal({ user, onClose, onSaved }) {
  const open = user !== null;
  const currentCenter = currentCenterOf(user);

  const [selected, setSelected] = useState(user?.role ?? "");
  const [centerId, setCenterId] = useState(currentCenter);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null); // erreur sur le rôle (422)
  const [centerError, setCenterError] = useState(null); // erreur sur le centre (422)

  // Liste des centres (T1)
  const [centersStatus, setCentersStatus] = useState("loading");
  const [centers, setCenters] = useState([]);
  const [centersAttempt, setCentersAttempt] = useState(0);

  useEffect(() => {
    if (!open) return undefined;

    let active = true;

    getCenters()
      .then((data) => {
        if (!active) return;
        setCenters(Array.isArray(data) ? data : []);
        setCentersStatus("success");
      })
      .catch(() => {
        if (active) setCentersStatus("error");
      });

    return () => {
      active = false;
    };
  }, [open, centersAttempt]);

  const retryCenters = () => {
    setCentersStatus("loading");
    setCentersAttempt((n) => n + 1);
  };

  const choice = ROLE_CHOICES.find((item) => item.value === selected);
  const needsCenter = Boolean(choice?.needsCenter);

  // D3 : on peut aussi changer de centre sans changer de rôle (responsable de Rabat → Casablanca)
  const changed =
    open && (selected !== user.role || (needsCenter && centerId !== currentCenter));

  const canSave =
    changed &&
    choice !== undefined &&
    (!needsCenter || (centerId !== "" && centersStatus === "success")) &&
    !submitting;

  const centerOptions = centers.map((center) => ({
    value: String(center.id),
    label: [center.name, center.city].filter(Boolean).join(" · "),
  }));
  const chosenCenter = centers.find((center) => String(center.id) === centerId) ?? null;

  async function handleSave() {
    if (!canSave) return;
    setSubmitting(true);
    setError(null);
    setCenterError(null);
    try {
      const updated = await updateUser(
        user.id,
        needsCenter ? { role: selected, center_id: Number(centerId) } : { role: selected },
      );
      const centerText = updated.center?.name ? ` · ${updated.center.name}` : "";
      toast.success(
        `Rôle de ${updated.name} : ${ROLE_LABELS[updated.role] ?? updated.role}${centerText}`,
      );
      onSaved(updated);
      onClose();
    } catch (requestError) {
      const fieldErrors = validationErrors(requestError);
      if (fieldErrors.role || fieldErrors.center_id) {
        // 422 : chaque message sous son champ
        setError(fieldErrors.role ?? null);
        setCenterError(fieldErrors.center_id ?? null);
      } else {
        toast.error(errorMessage(requestError)); // 403, réseau… : la fenêtre reste ouverte
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Modifier le rôle"
      closeDisabled={submitting}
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
              return (
                <label
                  key={item.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors hover:bg-page motion-reduce:transition-none ${
                    checked ? "border-blood-600 bg-blood-50" : "border-line bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={item.value}
                    checked={checked}
                    onChange={() => {
                      setSelected(item.value);
                      setError(null);
                      setCenterError(null);
                    }}
                    className="size-4 accent-blood-600"
                  />
                  <span className="font-medium text-ink-900">
                    {ROLE_LABELS[item.value] ?? item.value}
                  </span>
                  {item.needsCenter && (
                    <span className="ml-auto text-xs text-ink-500">Centre requis</span>
                  )}
                </label>
              );
            })}
          </fieldset>

          <p id="role-help" className="text-sm text-ink-500">
            Les rôles Responsable et Personnel médical sont rattachés à un centre.
          </p>

          {error && (
            <p id="role-error" className="text-sm text-blood-600">
              {error}
            </p>
          )}

          {/* 3. T2 : choix du centre (responsable et personnel médical) */}
          {needsCenter && (
            <div className="space-y-2">
              <Select
                label="Centre"
                placeholder={
                  centersStatus === "loading" ? "Chargement des centres…" : "Choisir un centre"
                }
                options={centerOptions}
                value={centerId}
                onChange={(event) => {
                  setCenterId(event.target.value);
                  setCenterError(null);
                }}
                error={centerError ?? undefined}
                disabled={submitting || centersStatus !== "success"}
                required
              />

              {centersStatus === "error" && (
                <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-blood-600">
                  La liste des centres n'a pas pu être chargée.
                  <Button variant="ghost" size="sm" onClick={retryCenters}>
                    Réessayer
                  </Button>
                </p>
              )}

              {centersStatus === "success" && centers.length === 0 && (
                <p className="text-sm text-ink-500">
                  Aucun centre n'est encore enregistré. Ajoutez d'abord un centre.
                </p>
              )}
            </div>
          )}

          {/* Conséquences réelles du changement (règles de Laravel) */}
          {changed && user.center && !needsCenter && (
            <p className="rounded-lg bg-warn-50 px-3 py-2 text-sm text-warn-700">
              Le rattachement au {user.center.name} sera retiré.
            </p>
          )}
          {changed && user.center && needsCenter && chosenCenter && centerId !== currentCenter && (
            <p className="rounded-lg bg-warn-50 px-3 py-2 text-sm text-warn-700">
              Le compte passera du {user.center.name} au {chosenCenter.name}.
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