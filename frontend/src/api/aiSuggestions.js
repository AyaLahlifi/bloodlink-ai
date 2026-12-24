import client from "./client";

// Suggestions de l'IA du centre du responsable connecté (US11 : risque de pénurie ; US8 : message d'alerte).
// Le responsable garde la décision finale : il valide ou rejette chaque suggestion.

/**
 * filters : { status?: "en_attente" | "validee" | "rejetee", type?: "risque_penurie" | "message_alerte" }
 * Sans status : « en_attente » (défaut côté Laravel). Les plus récentes d'abord.
 * → [{ id, type, blood_group (ou null), alert_text, proposed_actions: [texte], priority, status,
 *      reviewed_by, created_at, updated_at }]
 */
export const getAiSuggestions = (filters = {}) =>
  client.get("/ai/suggestions", { params: filters }).then((response) => response.data);

/**
 * US8 : brouillon de message d'alerte. data : { blood_group, quantity, urgency, city? }
 * (sans city : ville du centre). → 201 { id, type: "message_alerte", blood_group, alert_text (≤ 500),
 * proposed_actions, priority, status: "en_attente", …, fallback } — fallback : true si texte modèle.
 * 429 au-delà de 10 appels par minute.
 */
export const createAiSuggestion = (data) =>
  client.post("/ai/suggestions", data).then((response) => response.data);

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