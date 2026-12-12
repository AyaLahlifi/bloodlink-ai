import client from "./client";

// Dons de sang (US10, docs/API.md).

/**
 * Donneur. Historique de ses dons, déjà trié par Laravel du plus récent au plus ancien.
 * → [{ id, blood_group, volume_ml, status: "valide", donated_at: "AAAA-MM-JJ", appointment_id,
 *      center: { id, name, city } }]. Le nombre de dons = la longueur de la liste.
 */
export const getMyDonations = () =>
  client.get("/my/donations").then((response) => response.data);

/**
 * Responsable ou personnel médical. Don fait pendant un rendez-vous.
 * volumeMl : entier de 100 à 500 (450 par défaut côté Laravel).
 * → 201 { donation, stock: { id, blood_group, quantity, threshold, level } }
 * Le RDV passe à « honore » et le stock du groupe du donneur gagne 1 poche.
 * 422 errors.appointment_id (annulé, déjà honoré, jour futur, donneur non éligible) ; 404 si autre centre.
 */
export const recordDonation = (appointmentId, volumeMl) =>
  client
    .post("/donations", { appointment_id: appointmentId, volume_ml: volumeMl })
    .then((response) => response.data);