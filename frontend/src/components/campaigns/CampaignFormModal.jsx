import { useId, useState } from "react";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Modal from "../ui/Modal";

// Règles de Laravel (CenterCampaignController::validateCampaign)
const MAX_TITLE = 150;
const MAX_LOCATION = 200;
const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/;
const FIELDS = ["title", "location", "starts_on", "ends_on"];

/** Formulaire vide (création) ou prérempli avec la campagne (modification). */
function formFrom(campaign) {
  return {
    title: campaign?.title ?? "",
    location: campaign?.location ?? "",
    starts_on: campaign?.starts_on ?? "",
    ends_on: campaign?.ends_on ?? "",
  };
}

/**
 * Vérifications avant l'envoi (Laravel reste la référence).
 * Dates comparées en chaînes « AAAA-MM-JJ » : l'ordre des chaînes est alors l'ordre des dates.
 */
function validate(form, today) {
  const errors = {};
  const title = form.title.trim();
  const location = form.location.trim();

  if (!title) errors.title = "Le titre est obligatoire.";
  else if (title.length > MAX_TITLE) errors.title = `${MAX_TITLE} caractères maximum.`;

  if (!location) errors.location = "Le lieu est obligatoire.";
  else if (location.length > MAX_LOCATION) errors.location = `${MAX_LOCATION} caractères maximum.`;

  if (!DATE_PARAM.test(form.starts_on)) errors.starts_on = "Choisissez la date de début.";
  else if (form.starts_on < today) errors.starts_on = "La date de début ne peut pas être passée.";

  if (!DATE_PARAM.test(form.ends_on)) errors.ends_on = "Choisissez la date de fin.";
  else if (DATE_PARAM.test(form.starts_on) && form.ends_on < form.starts_on) {
    errors.ends_on = "La date de fin doit être le même jour que le début ou après.";
  }

  return errors;
}

/**
 * Fenêtre « Nouvelle campagne » / « Modifier la campagne » (T6).
 * Aucun appel API ici : la page envoie POST /campaigns ou PATCH /campaigns/{id} et transmet
 * les erreurs 422 de Laravel (serverErrors). Le centre n'est jamais envoyé.
 * - open : fenêtre ouverte
 * - campaign : null → création ; une campagne de GET /center/campaigns → modification (champs préremplis)
 * - today : date du jour « AAAA-MM-JJ » (heure locale)
 * - loading : envoi en cours → champs et boutons désactivés, fermeture bloquée
 * - serverErrors : { champ: "message" } (validationErrors de Laravel) ; chaque message reste affiché
 *   sous son champ jusqu'à ce que ce champ soit modifié
 * - onSubmit({ title, location, starts_on, ends_on }) : données nettoyées, déjà vérifiées
 * - onClose() : toute fermeture (Annuler, Échap, ✕, fond gris)
 * La page la remonte avec une key à chaque ouverture : le formulaire repart des bonnes valeurs.
 */
export default function CampaignFormModal({
  open,
  campaign = null,
  today,
  loading = false,
  serverErrors = {},
  onSubmit,
  onClose,
}) {
  const formId = useId();
  const editing = campaign !== null;

  const [form, setForm] = useState(() => formFrom(campaign));
  const [touched, setTouched] = useState({});
  // Champs modifiés depuis le dernier envoi : leur erreur Laravel n'est plus affichée
  const [changedSinceSubmit, setChangedSinceSubmit] = useState({});

  const clientErrors = validate(form, today);
  const valid = Object.keys(clientErrors).length === 0;

  const update = (field) => (event) => {
    const value = event.target.value;
    setForm((previous) => ({ ...previous, [field]: value }));
    setChangedSinceSubmit((previous) => ({ ...previous, [field]: true }));
  };

  const errorFor = (field) => {
    const serverError = changedSinceSubmit[field] ? undefined : serverErrors?.[field];
    return serverError ?? (touched[field] ? clientErrors[field] : undefined);
  };

  const fieldProps = (field) => ({
    value: form[field],
    onChange: update(field),
    onBlur: () => setTouched((previous) => ({ ...previous, [field]: true })),
    error: errorFor(field),
    disabled: loading,
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched(Object.fromEntries(FIELDS.map((field) => [field, true])));
    if (!valid || loading) return;

    setChangedSinceSubmit({});
    onSubmit({
      title: form.title.trim(),
      location: form.location.trim(),
      starts_on: form.starts_on,
      ends_on: form.ends_on,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Modifier la campagne" : "Nouvelle campagne"}
      closeDisabled={loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button type="submit" form={formId} disabled={loading} aria-busy={loading}>
            {loading ? "Enregistrement…" : editing ? "Enregistrer" : "Publier la campagne"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input label="Titre" maxLength={MAX_TITLE} autoComplete="off" {...fieldProps("title")} />

        <Input label="Lieu" maxLength={MAX_LOCATION} autoComplete="off" {...fieldProps("location")} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Date de début" type="date" min={today} {...fieldProps("starts_on")} />
          <Input
            label="Date de fin"
            type="date"
            min={DATE_PARAM.test(form.starts_on) ? form.starts_on : today}
            {...fieldProps("ends_on")}
          />
        </div>

        {editing && (
          <p className="text-xs text-ink-500">
            Les créneaux déjà ouverts pour cette campagne doivent rester entre les nouvelles dates.
          </p>
        )}
      </form>
    </Modal>
  );
}