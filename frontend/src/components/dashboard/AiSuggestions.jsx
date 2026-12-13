import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { updateAiSuggestion, getAiSuggestions } from "../../api/aiSuggestions";
import { errorMessage, validationErrors } from "../../api/client";
import { formatDayTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";

// Types de suggestion envoyés par Laravel (AiSuggestionType)
const TYPE_TITLES = {
  risque_penurie: "Suggestion IA : risque de pénurie",
  message_alerte: "Suggestion IA : message d'alerte",
};

// Priorités envoyées par Laravel (« haute » ou « moyenne »)
const PRIORITIES = {
  haute: { label: "Priorité haute", className: "bg-blood-50 text-blood-600" },
  moyenne: { label: "Priorité moyenne", className: "bg-white text-warn-700 ring-1 ring-line" },
};

/**
 * Suggestions de l'IA en attente, sur le tableau de bord du responsable.
 * Le responsable garde la décision finale.
 * N4 : après validation d'une suggestion de pénurie, ouvrir le formulaire
 * de publication prérempli si Laravel retourne suggested_need.
 */
export default function AiSuggestions() {
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading");
  const [suggestions, setSuggestions] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(null);
  const actionLock = useRef(false);

  useEffect(() => {
    let active = true;

    getAiSuggestions({ type: "risque_penurie" })
      .then((data) => {
        if (!active) return;
        setSuggestions(Array.isArray(data) ? data : []);
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  // Recharge la liste sans masquer celle qui est affichée.
  const reloadList = () => setAttempt((n) => n + 1);

  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  const decide = async (suggestion, decision) => {
    if (actionLock.current) return;

    actionLock.current = true;
    setPending({ id: suggestion.id, status: decision });

    try {
      const result = await updateAiSuggestion(suggestion.id, decision);

      toast.success(
        decision === "validee"
          ? "Suggestion validée."
          : "Suggestion rejetée.",
      );

      // N4 : navigation uniquement après validation réussie
      // et si Laravel retourne une demande suggérée complète.
      const suggestedNeed = result?.suggested_need;

      if (
        decision === "validee" &&
        suggestedNeed &&
        suggestedNeed.blood_group &&
        suggestedNeed.quantity != null &&
        suggestedNeed.urgency
      ) {
        navigate("/responsable/stocks#publier-demande", {
          state: {
            fromSuggestion: {
              id: suggestion.id,
              ...suggestedNeed,
            },
          },
        });
      } else {
        reloadList();
      }
    } catch (error) {
      const code = error.response?.status;

      if (code === 422) {
        // Déjà traitée : message Laravel, puis liste à jour.
        toast.error(validationErrors(error).status ?? errorMessage(error));
        reloadList();
      } else if (code === 404) {
        toast.error("Cette suggestion n'est plus disponible.");
        reloadList();
      } else {
        // Erreur réseau : la suggestion reste affichée.
        toast.error(errorMessage(error));
      }
    } finally {
      actionLock.current = false;
      setPending(null);
    }
  };

  if (status === "error") {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
        Les suggestions de l'IA n'ont pas pu être chargées.
        <Button variant="ghost" size="sm" onClick={retry}>
          Réessayer
        </Button>
      </p>
    );
  }

  if (suggestions.length === 0) return null;

  const busy = pending !== null;

  return (
    <section aria-label="Suggestions de l'IA" className="space-y-4">
      {suggestions.map((suggestion) => {
        const priority = PRIORITIES[suggestion.priority];
        const actions = Array.isArray(suggestion.proposed_actions)
          ? suggestion.proposed_actions
          : [];
        const titleId = `ai-suggestion-${suggestion.id}`;
        const isPending = pending?.id === suggestion.id;

        return (
          <article
            key={suggestion.id}
            aria-labelledby={titleId}
            className="flex flex-col gap-4 rounded-card border border-line bg-warn-50 p-5 shadow-sm lg:flex-row lg:items-center"
          >
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-white text-warn-700"
            >
              <Sparkles className="size-5" />
            </span>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={titleId} className="font-bold text-ink-900">
                  {TYPE_TITLES[suggestion.type] ?? "Suggestion IA"}
                </h2>

                {suggestion.blood_group && (
                  <BloodGroupPill group={suggestion.blood_group} />
                )}

                {priority ? (
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${priority.className}`}
                  >
                    {priority.label}
                  </span>
                ) : (
                  suggestion.priority && (
                    <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-ink-500 ring-1 ring-line">
                      {suggestion.priority}
                    </span>
                  )
                )}
              </div>

              <p className="text-sm text-warn-700">
                {suggestion.alert_text}
              </p>

              {actions.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-ink-900">
                  {actions.map((action) => (
                    <li key={action}>{action}</li>
                  ))}
                </ul>
              )}

              <p className="text-xs text-ink-500">
                Proposée le {formatDayTime(suggestion.created_at)} · Vous gardez
                la décision : validez ou rejetez cette suggestion.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                icon={Check}
                onClick={() => decide(suggestion, "validee")}
                disabled={busy}
              >
                {isPending && pending.status === "validee"
                  ? "Validation…"
                  : "Valider"}
              </Button>

              <Button
                variant="secondary"
                icon={X}
                onClick={() => decide(suggestion, "rejetee")}
                disabled={busy}
              >
                {isPending && pending.status === "rejetee"
                  ? "Rejet…"
                  : "Rejeter"}
              </Button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
