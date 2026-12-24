import { useId, useState } from "react";
import { Building2 } from "lucide-react";
import { useCities } from "../../hooks/useCities";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Modal from "../ui/Modal";
import Select from "../ui/Select";

// Règles de Laravel (CenterController::store)
const NAME_MIN = 3;
const NAME_MAX = 255;
const ADDRESS_MAX = 255;
const FIELDS = ["name", "city", "address"];

const EMPTY_FORM = { name: "", city: "", address: "" };

/** Même nettoyage que Laravel avant la validation : espaces retirés au début et à la fin, espaces multiples réduits. */
const clean = (value) => value.trim().replace(/\s+/gu, " ");

/** Vérifications avant l'envoi (Laravel reste la référence : ses erreurs 422 s'affichent sous les champs). */
function validate(form, cities) {
  const errors = {};

  const name = clean(form.name);
  if (!name) errors.name = "Le nom du centre est obligatoire.";
  else if (name.length < NAME_MIN) {
    errors.name = `Le nom du centre doit contenir au moins ${NAME_MIN} caractères.`;
  } else if (name.length > NAME_MAX) errors.name = `${NAME_MAX} caractères maximum.`;

  if (!form.city) errors.city = "La ville est obligatoire.";
  else if (!cities.includes(form.city)) errors.city = "Choisissez une ville de la liste.";

  if (clean(form.address).length > ADDRESS_MAX) {
    errors.address = `L'adresse ne doit pas dépasser ${ADDRESS_MAX} caractères.`;
  }

  return errors;
}

/**
 * Fenêtre « Ajouter un centre » (T8, espace admin).
 * Aucun appel API de création ici : la page envoie POST /centers et transmet les erreurs 422.
 * La ville est choisie dans GET /cities (useCities). Laravel crée aussi les 8 stocks du centre.
 * - open : fenêtre ouverte
 * - loading : envoi en cours → champs et boutons désactivés, fermeture bloquée
 * - serverErrors : { name?, city?, address? } (validationErrors de Laravel) ; chaque message reste
 *   affiché sous son champ jusqu'à ce que ce champ soit modifié (le doublon de nom dépend aussi
 *   de la ville : changer de ville efface aussi l'erreur du nom)
 * - onSubmit({ name, city, address? }) : données nettoyées, déjà vérifiées ; address seulement si remplie
 * - onClose() : toute fermeture (Annuler, Échap, ✕, fond gris)
 * La page la remonte avec une key à chaque ouverture : le formulaire repart vide.
 */
export default function AddCenterModal({ open, loading = false, serverErrors = {}, onSubmit, onClose }) {
  const formId = useId();
  const { status: citiesStatus, cities, retry } = useCities();

  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  // Champs modifiés depuis le dernier envoi : leur erreur Laravel n'est plus affichée
  const [changedSinceSubmit, setChangedSinceSubmit] = useState({});

  const citiesReady = citiesStatus === "success";
  const clientErrors = validate(form, cities);
  const valid = Object.keys(clientErrors).length === 0;
  const canSubmit = citiesReady && valid && !loading;

  const update = (field) => (event) => {
    const value = event.target.value;
    setForm((previous) => ({ ...previous, [field]: value }));
    setChangedSinceSubmit((previous) => ({
      ...previous,
      [field]: true,
      ...(field === "city" ? { name: true } : {}),
    }));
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
    if (!canSubmit) return;

    const address = clean(form.address);
    setChangedSinceSubmit({});
    onSubmit({
      name: clean(form.name),
      city: form.city,
      ...(address ? { address } : {}),
    });
  };

  let cityPlaceholder = "Choisir une ville";
  if (citiesStatus === "loading") cityPlaceholder = "Chargement des villes…";
  else if (citiesStatus === "error") cityPlaceholder = "Villes indisponibles";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajouter un centre"
      closeDisabled={loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            icon={Building2}
            disabled={!canSubmit}
            aria-busy={loading}
          >
            {loading ? "Ajout…" : "Ajouter le centre"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Nom du centre"
          maxLength={NAME_MAX}
          autoComplete="off"
          placeholder="Ex. Centre régional de transfusion"
          {...fieldProps("name")}
        />

        <div className="space-y-2">
          <Select
            label="Ville"
            placeholder={cityPlaceholder}
            options={cities}
            {...fieldProps("city")}
            disabled={loading || !citiesReady}
          />
          {citiesStatus === "error" && (
            <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-blood-600">
              La liste des villes n'a pas pu être chargée.
              <Button variant="ghost" size="sm" onClick={retry} disabled={loading}>
                Réessayer
              </Button>
            </p>
          )}
        </div>

        <Input
          label="Adresse (facultatif)"
          maxLength={ADDRESS_MAX}
          autoComplete="street-address"
          {...fieldProps("address")}
        />

        <p className="text-xs text-ink-500">
          Les 8 stocks du centre (un par groupe sanguin) sont créés automatiquement, à 0 poche.
        </p>
      </form>
    </Modal>
  );
}