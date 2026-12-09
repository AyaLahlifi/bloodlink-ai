import client from "./client";

// Prévisions de la demande (US11) : centre du responsable connecté.

/**
 * bloodGroup : "O+", "A-"… (facultatif : O+ par défaut côté Laravel)
 * → { blood_group, generated_at (null si aucune prévision),
 *     history: [{ date: "AAAA-MM-JJ", quantity }] (30 derniers jours, jours sans demande à 0),
 *     forecast: [{ date: "AAAA-MM-JJ", predicted }] (3 prochains jours, [] tant que rien n'a été calculé),
 *     stock: { quantity, threshold, level: "suffisant" | "faible" | "critique" } | null }
 */
export const getForecasts = ({ bloodGroup } = {}) =>
  client
    .get("/forecasts", { params: bloodGroup ? { blood_group: bloodGroup } : {} })
    .then((response) => response.data);

/**
 * Recalcule les prévisions des 8 groupes du centre (bouton « Actualiser ») — écrit en base.
 * Peut prendre plusieurs secondes (service TimesFM, sinon repli sur une moyenne mobile).
 * → { source: "timesfm" | "moyenne_mobile", generated_at, risks: ["O+", …] (groupes à risque de pénurie) }
 */
export const refreshForecasts = () =>
  client.post("/forecasts/refresh").then((response) => response.data);