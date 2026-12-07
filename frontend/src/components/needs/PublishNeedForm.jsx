
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import { countEligibleDonors, createNeed } from "../../api/needs";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Select from "../ui/Select";

// Groupes sanguins
const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((group) => ({
  value: group,
  label: group.replace("-", "−"),
}));

// Délais de la demande
const URGENCY_OPTIONS = [
  { value: "24h", label: "Sous 24 h" },
  { value: "48h", label: "Sous 48 h" },
  { value: "72h", label: "Sous 72 h" },
];

const MAX_QUANTITY = 1000;
const MAX_CITY = 100;
const MAX_MESSAGE = 500;
const COUNT_DELAY_MS = 400;

const EMPTY_FORM = {
  blood_group: "",
  quantity: "",
  urgency: "24h",
  city: "",
  message: "",
};

/** Validation des champs avant l'envoi à Laravel. */
function validate(form) {
  const errors = {};

  if (!form.blood_group) {
    errors.blood_group = "Choisissez un groupe sanguin.";
  }

  const quantity = form.quantity.trim();

  if (!quantity) {
    errors.quantity = "La quantité est obligatoire.";
  } else if (!/^\d+$/.test(quantity) || Number(quantity) < 1) {
    errors.quantity = "Entrez un nombre entier d'au moins 1.";
  } else if (Number(quantity) > MAX_QUANTITY) {
    errors.quantity = `${MAX_QUANTITY} poches maximum.`;
  }

  if (!form.urgency) {
    errors.urgency = "Choisissez un délai.";
  }

  if (form.city.length > MAX_CITY) {
    errors.city = `${MAX_CITY} caractères maximum.`;
  }

  if (form.message.length > MAX_MESSAGE) {
    errors.message = `${MAX_MESSAGE} caractères maximum.`;
  }

  return errors;
}

/** Texte du toast après publication. */
function alertedText(count) {
  if (count === 0) return "aucun donneur alerté";
  if (count === 1) return "1 donneur alerté";
  return `${count} donneurs alertés`;
}

export default function PublishNeedForm({ onPublished, className = "" }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [eligible, setEligible] = useState({
    key: null,
    count: null,
    failed: false,
  });

  const clientErrors = validate(form);
  const canSubmit =
    Object.keys(clientErrors).length === 0 && !submitting;

  // Comptage des donneurs éligibles
  const city = form.city.trim();
  const canCount = Boolean(form.blood_group) && city !== "";
  const countKey = canCount
    ? `${form.blood_group}|${city}`
    : null;

  useEffect(() => {
    if (!countKey) return undefined;

    let active = true;

    const timer = setTimeout(() => {
      countEligibleDonors({
        blood_group: form.blood_group,
        city,
      })
        .then((data) => {
          // La fonction retourne directement le nombre.
          if (active) {
            setEligible({
              key: countKey,
              count: data,
              failed: false,
            });
          }
        })
        .catch(() => {
          if (active) {
            setEligible({
              key: countKey,
              count: null,
              failed: true,
            });
          }
        });
    }, COUNT_DELAY_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [countKey, form.blood_group, city]);

  // Mise à jour des champs
  const update = (field) => (event) => {
    setForm((previous) => ({
      ...previous,
      [field]: event.target.value,
    }));

    if (serverErrors[field]) {
      setServerErrors((previous) => ({
        ...previous,
        [field]: undefined,
      }));
    }
  };

  const errorFor = (field) =>
    serverErrors[field] ??
    (touched[field] ? clientErrors[field] : undefined);

  const fieldProps = (field) => ({
    value: form[field],
    onChange: update(field),
    onBlur: () =>
      setTouched((previous) => ({
        ...previous,
        [field]: true,
      })),
    error: errorFor(field),
  });

  // Publication de la demande
  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit) return;

    setSubmitting(true);
    setServerErrors({});

    try {
      const need = await createNeed({
        blood_group: form.blood_group,
        quantity: Number(form.quantity),
        urgency: form.urgency,
        ...(city ? { city } : {}),
        ...(form.message.trim()
          ? { message: form.message.trim() }
          : {}),
      });

      toast.success(
        `Demande publiée — ${alertedText(need.notified_count)}`
      );

      setForm({ ...EMPTY_FORM });
      setTouched({});
      setEligible({ key: null, count: null, failed: false });

      onPublished?.(need);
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

  // Texte du compteur
  let eligibleText =
    "Choisissez un groupe et une ville pour estimer les donneurs alertés.";

  if (canCount) {
    if (eligible.key !== countKey) {
      eligibleText = "Calcul des donneurs éligibles…";
    } else if (eligible.failed) {
      eligibleText = "Estimation indisponible pour le moment.";
    } else {
      const n = eligible.count;

      if (n === 0) {
        eligibleText =
          "Aucun donneur éligible ne sera alerté.";
      } else {
        eligibleText = `${n} donneur${n > 1 ? "s" : ""} éligible${n > 1 ? "s" : ""} ${n > 1 ? "seront alertés" : "sera alerté"}.`;
      }
    }
  }

  const messageError = errorFor("message");

  return (
    <Card
      as="form"
      onSubmit={handleSubmit}
      noValidate
      className={` space-y-5 ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink-900">
            Publier une demande
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Mobilisez les donneurs proches de votre centre.
          </p>
        </div>

        <Send
          aria-hidden="true"
          className="size-5 shrink-0 text-blood-600"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Groupe"
          placeholder="Choisir"
          options={BLOOD_GROUPS}
          {...fieldProps("blood_group")}
        />

        <Input
          label="Quantité (poches)"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_QUANTITY}
          step={1}
          {...fieldProps("quantity")}
        />
      </div>

      <Select
        label="Délai"
        options={URGENCY_OPTIONS}
        {...fieldProps("urgency")}
      />

      <Input
        label="Lieu"
        autoComplete="address-level2"
        {...fieldProps("city")}
      />

      {/* Champ message */}
      <div>
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <label
            htmlFor="need-message"
            className="text-sm font-semibold text-ink-900"
          >
            Message aux donneurs
          </label>

          <span className="text-xs text-ink-500">
            {form.message.length}/{MAX_MESSAGE}
          </span>
        </div>

        <textarea
          id="need-message"
          rows={4}
          maxLength={MAX_MESSAGE}
          value={form.message}
          onChange={update("message")}
          onBlur={() =>
            setTouched((previous) => ({
              ...previous,
              message: true,
            }))
          }
          aria-invalid={Boolean(messageError)}
          aria-describedby={
            messageError ? "need-message-error" : undefined
          }
          placeholder="Facultatif — ex. « Urgent : le centre recherche 5 poches O− sous 24 h. »"
          className={`w-full resize-y rounded-lg border bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-500 focus-visible:outline-2 focus-visible:outline-blood-600 ${
            messageError ? "border-blood-600" : "border-line"
          }`}
        />

        {messageError && (
          <p
            id="need-message-error"
            className="mt-1 text-sm text-blood-600"
          >
            {messageError}
          </p>
        )}
      </div>

      <p
        role="status"
        className="rounded-lg bg-blood-50 px-3 py-2 text-sm font-medium text-blood-800"
      >
        {eligibleText}
      </p>

      <Button
        type="submit"
        disabled={!canSubmit}
        className="w-full"
      >
        {submitting ? "Publication…" : "Publier"}
      </Button>
    </Card>
  );
}
