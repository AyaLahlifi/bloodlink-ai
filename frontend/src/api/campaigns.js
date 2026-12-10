import client from "./client";

// Campagnes de collecte (US2) : route publique, sans connexion.

/**
 * Campagnes en cours ou à venir, triées par date de début (tableau direct, non paginé).
 * → [{ id, title, location, starts_on: "AAAA-MM-JJ", ends_on: "AAAA-MM-JJ",
 *      center: { id, name, city } }]
 */
export const getCampaigns = () =>
  client.get("/campaigns").then((response) => response.data);