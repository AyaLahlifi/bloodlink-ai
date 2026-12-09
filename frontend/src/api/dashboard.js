import client from "./client";

// Tableau de bord du responsable (US7).

/**
 * bloodGroup : "O+", "A-"... (facultatif : O+ par défaut).
 */
export const getDashboard = (bloodGroup) =>
  client
    .get("/dashboard", { params: bloodGroup ? { blood_group: bloodGroup } : {} })
    .then((response) => response.data);