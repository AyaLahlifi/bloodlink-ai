import { useState } from "react";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import { updateStock } from "../../api/stocks";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Modal from "../ui/Modal";

// Mêmes limites que Laravel (StockController@update) : entier, min 0, max 100000
const MAX_VALUE = 100000;
const INTEGER_PATTERN = /^\d+$/;

const groupLabel = (group) => group.replace("-", "−"); // D24

function validateField(value, label) {
  if (value.trim() === "") return `${label} est obligatoire.`;
  if (!INTEGER_PATTERN.test(value.trim())) return "Entrez un nombre entier positif.";
  if (Number(value) > MAX_VALUE) return `${MAX_VALUE.toLocaleString("fr-FR")} maximum.`;
  return undefined;
}

/**
 * Le formulaire. Il n'existe que pendant que la fenêtre est ouverte (Modal n'affiche
 * son contenu que si open est vrai) : à chaque ouverture, les champs repartent des
 * valeurs actuelles du stock.
 */
function EditStockForm({ stock, onClose, onSaved }) {
  const [quantity, setQuantity] = useState(String(stock.quantity));
  const [threshold, setThreshold] = useState(String(stock.threshold));
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const errors = {
    quantity: serverErrors.quantity ?? validateField(quantity, "La quantité"),
    threshold: serverErrors.threshold ?? validateField(threshold, "Le seuil"),
  };
  const canSubmit = !errors.quantity && !errors.threshold && !submitting;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setServerErrors({});
    try {
      // Laravel renvoie le stock à jour, avec son statut (level) recalculé par le serveur
      const updated = await updateStock(stock.id, {
        quantity: Number(quantity),
        threshold: Number(threshold),
      });
      toast.success(`Stock ${groupLabel(updated.blood_group)} mis à jour`);
      onSaved(updated); // D32 : la page remplace la ligne par la réponse de Laravel
      onClose();
    } catch (error) {
      const fieldErrors = validationErrors(error);
      setServerErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        toast.error(errorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="space-y-4">
        <Input
          label="Quantité (poches)"
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_VALUE}
          step={1}
          value={quantity}
          onChange={(event) => {
            setQuantity(event.target.value);
            setServerErrors((previous) => ({ ...previous, quantity: undefined }));
          }}
          error={errors.quantity}
        />
        <Input
          label="Seuil d'alerte (poches)"
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_VALUE}
          step={1}
          value={threshold}
          onChange={(event) => {
            setThreshold(event.target.value);
            setServerErrors((previous) => ({ ...previous, threshold: undefined }));
          }}
          error={errors.threshold}
        />
      </div>

      {/* Mêmes classes que le footer de Modal, mais DANS le formulaire pour que
          « Enregistrer » (type="submit") l'envoie bien */}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" disabled={!canSubmit}>
          {submitting ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Fenêtre « Modifier le stock » (US3), ouverte depuis le tableau ou une carte.
 * - stock : le stock à modifier, ou null quand la fenêtre est fermée
 * - onClose : appelée pour toute fermeture (Échap, ✕, fond gris, Annuler, après succès)
 * - onSaved(updated) : reçoit le stock renvoyé par Laravel
 */
export default function EditStockModal({ stock, onClose, onSaved }) {
  return (
    <Modal
      open={stock !== null}
      onClose={onClose}
      title={stock ? `Modifier le stock ${groupLabel(stock.blood_group)}` : ""}
    >
      {stock && <EditStockForm key={stock.id} stock={stock} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}