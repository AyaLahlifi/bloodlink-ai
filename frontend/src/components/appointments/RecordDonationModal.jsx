import { useId, useState } from "react";
import { Clock3, Droplet } from "lucide-react";
import { formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Modal from "../ui/Modal";

// Règles de Laravel (DonationController) : entier de 100 à 500 ml, 450 par défaut
const DEFAULT_VOLUME_ML = 450;
const MIN_VOLUME_ML = 100;
const MAX_VOLUME_ML = 500;

/** Message d'erreur du volume, ou null s'il est valide. */
function volumeError(value) {
  const text = String(value).trim();
  if (text === "") return "Le volume est obligatoire.";
  if (!/^\d+$/.test(text)) return "Entrez un nombre entier de millilitres.";
  const volume = Number(text);
  if (volume < MIN_VOLUME_ML || volume > MAX_VOLUME_ML) {
    return `Le volume doit être compris entre ${MIN_VOLUME_ML} et ${MAX_VOLUME_ML} ml.`;
  }
  return null;
}

/**
 * Fenêtre « Enregistrer le don » (US10), sur le modèle de CancelCenterAppointmentModal.
 * appointment : rendez-vous du centre (format GET /appointments) ou null (fenêtre fermée)
 * loading : envoi en cours (boutons désactivés, fermeture bloquée)
 * serverError : erreur 422 de Laravel sur volume_ml (affichée sous le champ tant que la valeur n'a pas changé)
 * onConfirm(appointment, volumeMl) : envoi ; onClose() : fermeture
 * Le parent la remonte avec key={appointment.id} : le volume repart de 450 ml à chaque ouverture.
 */
export default function RecordDonationModal({
  appointment,
  loading = false,
  serverError = null,
  onClose,
  onConfirm,
}) {
  const formId = useId();
  const [volume, setVolume] = useState(String(DEFAULT_VOLUME_ML));
  const [touched, setTouched] = useState(false);
  const [submittedVolume, setSubmittedVolume] = useState(null);

  const open = appointment !== null;
  const clientError = volumeError(volume);
  // L'erreur de Laravel reste affichée tant que la valeur envoyée n'a pas été modifiée
  const error =
    serverError && volume === submittedVolume
      ? serverError
      : touched
        ? clientError
        : null;
  const canSubmit = open && !loading && clientError === null;

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched(true);
    if (!canSubmit) return;
    setSubmittedVolume(volume);
    onConfirm(appointment, Number(volume));
  };

  const donor = appointment?.donor;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enregistrer le don"
      closeDisabled={loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Retour
          </Button>
          <Button
            type="submit"
            form={formId}
            icon={Droplet}
            disabled={!canSubmit}
            aria-busy={loading}
          >
            {loading ? "Enregistrement…" : "Enregistrer le don"}
          </Button>
        </>
      }
    >
      {appointment && (
        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-ink-900">
              {donor?.name || "Donneur inconnu"}
            </span>
            {donor?.blood_group && <BloodGroupPill group={donor.blood_group} />}
            <span className="inline-flex items-center gap-1.5 text-sm text-ink-500">
              <Clock3 size={16} aria-hidden="true" />
              {formatTime(appointment.starts_at)} – {formatTime(appointment.ends_at)}
            </span>
          </div>

          <Input
            label="Volume prélevé (ml)"
            type="number"
            inputMode="numeric"
            min={MIN_VOLUME_ML}
            max={MAX_VOLUME_ML}
            step={1}
            value={volume}
            onChange={(event) => setVolume(event.target.value)}
            onBlur={() => setTouched(true)}
            error={error ?? undefined}
            disabled={loading}
          />

          <p className="text-sm text-ink-500">
            Le rendez-vous passera à « Don effectué » et le stock du groupe sanguin du donneur
            gagnera une poche.
          </p>
        </form>
      )}
    </Modal>
  );
}