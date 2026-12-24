import axios from "axios";

// Client HTTP unique pour toute l'application : toutes les pages passent par lui.
// Il ajoute le jeton Sanctum et gère les erreurs communes (voir docs/API.md, « Formats communs »).

const TOKEN_KEY = "bloodlink_token";

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { Accept: "application/json" },
});

// Avant chaque requête : ajoute « Authorization: Bearer <jeton> » si l'utilisateur est connecté
client.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401 = jeton absent ou expiré. AuthProvider enregistre ici ce qu'il faut faire (vider la session).
let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

/**
 * Erreurs de validation Laravel (422) → { champ: 'premier message' }.
 * Exemple : { email: 'E-mail ou mot de passe incorrect.' }
 */
export function validationErrors(error) {
  const errors =
    error.response?.status === 422 ? (error.response.data.errors ?? {}) : {};
  return Object.fromEntries(
    Object.entries(errors).map(([field, messages]) => [field, messages[0]]),
  );
}

/** Message lisible pour un toast. */
export function errorMessage(error) {
  if (!error.response) {
    return "Serveur injoignable. Vérifiez que Laravel tourne (php artisan serve).";
  }
  return error.response.data?.message ?? "Une erreur est survenue.";
}

export default client;
