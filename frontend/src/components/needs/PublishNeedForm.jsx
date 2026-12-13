import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Sparkles, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import { createAiSuggestion, updateAiSuggestion } from "../../api/aiSuggestions";
import { errorMessage, validationErrors } from "../../api/client";
import { countEligibleDonors, createNeed } from "../../api/needs";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Input from "../ui/Input";
import Modal from "../ui/Modal";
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

/** Coupe un texte à `max` unités sans casser un émoji. */
function clampText(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const last = cut.charCodeAt(cut.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut;
}

/** Champs utilisés par l'IA : permet de signaler que le message ne correspond plus au formulaire. */
const draftKeyOf = (form) =>
  `${form.blood_group}|${form.quantity.trim()}|${form.urgency}|${form.city.trim()}`;

export default function PublishNeedForm({
  onPublished,
  className = "",
  initialNeed = null,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [eligible, setEligible] = useState({
    key: null,
    count: null,
    failed: false,
  });

  // US8 : suggestion de message IA affichée ({ id, actions, fallback, key }) ou null.
  const [draft, setDraft] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [ignoring, setIgnoring] = useState(false);
  const [aiError, setAiError] = useState("");
  const [confirmReplace, setConfirmReplace] = useState(false);

  // N4 : indique que le formulaire provient d'une suggestion de pénurie.
  const [isPrefilled, setIsPrefilled] = useState(false);
  const handledInitialNeedId = useRef(null);

  // Verrou commun à « Générer », « Ignorer » et « Publier ».
  const busyRef = useRef(false);

  const clientErrors = validate(form);
  const message = form.message.trim();
  const busy = submitting || generating || ignoring;

  // Suggestion affichée mais message vidé : choix explicite requis.
  const emptyDraftMessage = draft !== null && message === "";

  const canSubmit =
    Object.keys(clientErrors).length === 0 &&
    !busy &&
    !emptyDraftMessage &&
    !confirmReplace;

  // L'IA a besoin d'un groupe, d'une quantité et d'un délai valides.
  const aiFieldsValid =
    !clientErrors.blood_group &&
    !clientErrors.quantity &&
    !clientErrors.urgency &&
    !clientErrors.city;

  const canGenerate = aiFieldsValid && draft === null && !busy;
  const draftOutdated = draft !== null && draft.key !== draftKeyOf(form);

  // Comptage des donneurs éligibles
  const city = form.city.trim();
  const canCount = Boolean(form.blood_group) && city !== "";
  const countKey = canCount ? `${form.blood_group}|${city}` : null;

  useEffect(() => {
    if (!countKey) return undefined;

    let active = true;

    const timer = setTimeout(() => {
      countEligibleDonors({
        blood_group: form.blood_group,
        city,
      })
        .then((data) => {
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

  // US8 : génération du message par l'IA.
  // sourceForm permet aussi de générer à partir des valeurs N4 avant le rendu suivant.
  const generateMessage = useCallback(async (sourceForm = form) => {
    const sourceErrors = validate(sourceForm);
    const sourceFieldsValid =
      !sourceErrors.blood_group &&
      !sourceErrors.quantity &&
      !sourceErrors.urgency &&
      !sourceErrors.city;

    if (!sourceFieldsValid || draft !== null || busyRef.current) return;

    busyRef.current = true;
    setGenerating(true);
    setAiError("");

    const sourceCity = sourceForm.city.trim();
    const key = draftKeyOf(sourceForm);

    try {
      const suggestion = await createAiSuggestion({
        blood_group: sourceForm.blood_group,
        quantity: Number(sourceForm.quantity),
        urgency: sourceForm.urgency,
        ...(sourceCity ? { city: sourceCity } : {}),
      });

      setDraft({
        id: suggestion.id,
        actions: Array.isArray(suggestion.proposed_actions)
          ? suggestion.proposed_actions
          : [],
        fallback: suggestion.fallback === true,
        key,
      });

      setForm((previous) => ({
        ...previous,
        message: clampText(suggestion.alert_text ?? "", MAX_MESSAGE),
      }));

      setServerErrors((previous) => ({
        ...previous,
        message: undefined,
      }));
    } catch (error) {
      const code = error.response?.status;

      if (code === 429) {
        setAiError("Trop de demandes, réessayez dans une minute.");
      } else if (code === 422) {
        setServerErrors((previous) => ({
          ...previous,
          ...validationErrors(error),
        }));
        setAiError("Vérifiez les informations de la demande, puis réessayez.");
      } else {
        setAiError(errorMessage(error));
      }
    } finally {
      busyRef.current = false;
      setGenerating(false);
    }
  }, [form, draft]);

  // N4 : pré-remplir le formulaire et générer le message une seule fois par suggestion.
  useEffect(() => {
    if (
      !initialNeed ||
      initialNeed.id == null ||
      handledInitialNeedId.current === initialNeed.id
    ) {
      return;
    }

    handledInitialNeedId.current = initialNeed.id;

    const prefilledForm = {
      ...EMPTY_FORM,
      blood_group: initialNeed.blood_group,
      quantity: String(initialNeed.quantity),
      urgency: initialNeed.urgency,
    };

    setForm(prefilledForm);
    setTouched({});
    setServerErrors({});
    setEligible({ key: null, count: null, failed: false });
    setAiError("");
    setIsPrefilled(true);

    generateMessage(prefilledForm);
  }, [initialNeed, generateMessage]);

  // US8 : confirmation si un message est déjà écrit.
  function requestGenerate() {
    if (!canGenerate || confirmReplace || busyRef.current) return;

    if (message !== "") {
      setConfirmReplace(true);
      return;
    }

    generateMessage();
  }

  // Fenêtre de confirmation : « Remplacer »
  function confirmGenerate() {
    setConfirmReplace(false);
    generateMessage();
  }

  // N4 : annuler le pré-remplissage sans publier ni valider la suggestion.
  function cancelPrefill() {
    if (busyRef.current) return;

    setForm({ ...EMPTY_FORM });
    setTouched({});
    setServerErrors({});
    setEligible({ key: null, count: null, failed: false });
    setAiError("");
    setIsPrefilled(false);
  }

  // US8 : rejet explicite de la suggestion.
  async function handleIgnore() {
    if (draft === null || busy || busyRef.current) return;

    busyRef.current = true;
    setIgnoring(true);
    setAiError("");

    try {
      await updateAiSuggestion(draft.id, "rejetee");
      setDraft(null);
      setForm((previous) => ({ ...previous, message: "" }));
      toast.success("Suggestion ignorée.");
    } catch (error) {
      const code = error.response?.status;

      if (code === 422 || code === 404) {
        setDraft(null);
        setForm((previous) => ({ ...previous, message: "" }));
        toast.info("Cette suggestion avait déjà été traitée.");
      } else {
        toast.error(errorMessage(error));
      }
    } finally {
      busyRef.current = false;
      setIgnoring(false);
    }
  }

  // Publication : N4 lie la demande à la suggestion de pénurie.
  // US8 conserve son propre PATCH de validation après publication.
  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || busyRef.current) return;

    busyRef.current = true;
    setSubmitting(true);
    setServerErrors({});

    const draftId = draft?.id ?? null;
    const aiSuggestionId = isPrefilled ? initialNeed?.id : null;

    try {
      let need;

      try {
        need = await createNeed({
          blood_group: form.blood_group,
          quantity: Number(form.quantity),
          urgency: form.urgency,
          ...(city ? { city } : {}),
          ...(message ? { message } : {}),
          ...(aiSuggestionId != null
            ? { ai_suggestion_id: aiSuggestionId }
            : {}),
        });
      } catch (error) {
        const fieldErrors = validationErrors(error);
        setServerErrors(fieldErrors);

        if (Object.keys(fieldErrors).length === 0) {
          toast.error(errorMessage(error));
        }
        return;
      }

      // Demande publiée : vider le formulaire avant le PATCH pour éviter tout doublon.
      toast.success(
        `Demande publiée — ${alertedText(need.notified_count)}`,
      );

      setForm({ ...EMPTY_FORM });
      setTouched({});
      setEligible({ key: null, count: null, failed: false });
      setDraft(null);
      setAiError("");
      setIsPrefilled(false);

      // Une erreur du callback ne doit jamais bloquer la validation de la suggestion.
      try {
        const result = onPublished?.(need);

        if (result && typeof result.then === "function") {
          result.catch((callbackError) => {
            console.error("onPublished a échoué :", callbackError);
          });
        }
      } catch (callbackError) {
        console.error("onPublished a échoué :", callbackError);
      }

      // US8 : validation de la suggestion de message avec le texte publié.
      // Ne pas confondre draftId (US8) avec aiSuggestionId (N4).
      if (draftId !== null) {
        try {
          await updateAiSuggestion(draftId, "validee", message);
        } catch (error) {
          const code = error.response?.status;

          if (code !== 422 && code !== 404) {
            toast.warning(
              "La demande est publiée, mais la suggestion IA n'a pas pu être marquée comme validée.",
            );
          }
        }
      }
    } finally {
      busyRef.current = false;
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
        eligibleText = "Aucun donneur éligible ne sera alerté.";
      } else {
        eligibleText = `${n} donneur${n > 1 ? "s" : ""} éligible${n > 1 ? "s" : ""} ${n > 1 ? "seront alertés" : "sera alerté"}.`;
      }
    }
  }

  const messageError = errorFor("message");

  // Indication sous le bouton IA
  let aiHint = null;
  if (draft !== null) {
    aiHint = "Ignorez d'abord la suggestion actuelle pour en générer une nouvelle.";
  } else if (!aiFieldsValid) {
    aiHint = "Choisissez un groupe et une quantité valides pour utiliser l'assistant IA.";
  }

  return (
    <>
      <Card
        as="form"
        onSubmit={handleSubmit}
        noValidate
        className={`space-y-5 ${className}`}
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

        {/* N4 : indication du pré-remplissage depuis une suggestion IA */}
        {isPrefilled && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-blood-50 px-3 py-3">
            <p className="text-sm font-medium text-blood-800">
              Pré-rempli depuis la suggestion de l'IA : vérifiez avant de publier.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={cancelPrefill}
              disabled={busy}
            >
              Annuler
            </Button>
          </div>
        )}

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

        {/* US8 : assistant IA */}
        <div className="space-y-2">
          <Button
            type="button"
            variant="secondary"
            icon={Sparkles}
            onClick={requestGenerate}
            disabled={!canGenerate}
            aria-busy={generating}
            className="w-full"
          >
            {generating
              ? "Génération du message…"
              : "Générer un message avec l'IA"}
          </Button>

          {aiHint && <p className="text-xs text-ink-500">{aiHint}</p>}

          {aiError && (
            <p role="alert" className="text-sm text-blood-600">
              {aiError}
            </p>
          )}
        </div>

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

        {/* US8 : suggestion de l'IA affichée */}
        {draft && (
          <div className="space-y-3 rounded-lg border border-line bg-warn-50 px-3 py-3">
            <div className="flex items-start justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-warn-700">
                <Sparkles aria-hidden="true" className="size-4 shrink-0" />
                {draft.fallback
                  ? "Message type (assistant IA indisponible)"
                  : "Message proposé par l'IA : relisez-le et modifiez-le si besoin."}
              </p>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={X}
                onClick={handleIgnore}
                disabled={busy}
                aria-busy={ignoring}
              >
                {ignoring ? "Rejet…" : "Ignorer"}
              </Button>
            </div>

            {draftOutdated && (
              <p
                aria-live="polite"
                className="flex items-start gap-2 rounded-lg border border-warn-700 bg-white px-3 py-2 text-sm font-semibold text-warn-700"
              >
                <TriangleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                Ce message ne correspond plus aux informations actuelles de la demande (groupe,
                quantité, délai ou lieu). Corrigez-le, ou cliquez sur « Ignorer » puis générez un
                nouveau message.
              </p>
            )}

            {emptyDraftMessage && (
              <p className="text-sm font-semibold text-blood-600">
                Le message est vide : rédigez un message ou cliquez sur « Ignorer » pour publier
                sans message IA.
              </p>
            )}

            {draft.actions.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-ink-900">Actions proposées</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink-900">
                  {draft.actions.map((action, index) => (
                    <li key={`${index}-${action}`}>{action}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs text-ink-500">
              À la publication, le texte du champ « Message aux donneurs » est enregistré comme
              suggestion validée.
            </p>
          </div>
        )}

        <p
          role="status"
          className="rounded-lg bg-blood-50 px-3 py-2 text-sm font-medium text-blood-800"
        >
          {eligibleText}
        </p>

        <Button
          type="submit"
          disabled={!canSubmit}
          aria-busy={submitting}
          className="w-full"
        >
          {submitting ? "Publication…" : "Publier"}
        </Button>
      </Card>

      {/* D3 : confirmation avant de remplacer un message déjà écrit */}
      <Modal
        open={confirmReplace}
        onClose={() => setConfirmReplace(false)}
        title="Remplacer le message ?"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmReplace(false)}
            >
              Annuler
            </Button>
            <Button
              type="button"
              icon={Sparkles}
              onClick={confirmGenerate}
            >
              Remplacer
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-500">
          Le champ « Message aux donneurs » contient déjà un texte. Le message généré par l'IA le
          remplacera.
        </p>
      </Modal>
    </>
  );
}
