import client from "./client";

// Suggestions de l'IA du centre du responsable connecté (US11 : risque de pénurie ; US8 : message d'alerte).
// Le responsable garde la décision finale : il valide ou rejette chaque suggestion.

/**
 * Suggestions « en_attente » (statut par défaut côté Laravel), les plus récentes d'abord.
 * → [{ id, type: "risque_penurie" | "message_alerte", blood_group (ou null), alert_text,
 *      proposed_actions: [texte], priority, status, reviewed_by, created_at, updated_at }]
 */
export const getAiSuggestions = () =>
  client.get("/ai/suggestions").then((response) => response.data);

/**
 * status : "validee" | "rejetee" ; alertText (facultatif) : texte corrigé par le responsable.
 * alert_text n'est envoyé que s'il n'est pas vide (Laravel refuse un texte vide).
 * → suggestion mise à jour (422 si déjà traitée, 404 si elle appartient à un autre centre)
 */
export const updateAiSuggestion = (id, status, alertText) =>
  client
    .patch(`/ai/suggestions/${id}`, {
      status,
      ...(typeof alertText === "string" && alertText.trim() !== "" ? { alert_text: alertText } : {}),
    })
    .then((response) => response.data);