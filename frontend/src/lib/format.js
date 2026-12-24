// Mise en forme des dates renvoyées par Laravel, à l'heure locale de l'utilisateur.
// Laravel envoie de l'UTC (ex. « 2026-12-01T21:33:48.000000Z ») : le navigateur convertit
// automatiquement en heure locale (Casablanca, Paris…) grâce à Intl.

const DAY_FORMAT = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit" });
const TIME_FORMAT = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });

// Accepte une date ISO (texte) ou un objet Date ; renvoie null si la valeur est absente ou invalide
function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** « 01/12 » : colonne « Mise à jour » du tableau des stocks (desktop). */
export function formatDay(value) {
  const date = toDate(value);
  return date ? DAY_FORMAT.format(date) : "—";
}

/** « 22:33 » : « Dernière synchronisation » sous le tableau. */
export function formatTime(value) {
  const date = toDate(value);
  return date ? TIME_FORMAT.format(date) : "—";
}

/** « 01/12 à 22:33 » : « Mis à jour le … » des cartes (mobile). */
export function formatDayTime(value) {
  const date = toDate(value);
  return date ? `${DAY_FORMAT.format(date)} à ${TIME_FORMAT.format(date)}` : "—";
}