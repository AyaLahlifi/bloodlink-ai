import { useCallback, useEffect, useMemo, useState } from "react";
import * as authApi from "../api/auth";
import { setUnauthorizedHandler, tokenStorage } from "../api/client";
import { AuthContext } from "./auth";

/**
 * Garde l'utilisateur connecté pour toute l'application.
 * Au chargement, si un jeton est enregistré, on redemande l'utilisateur à l'API (/me).
 * - 401 : jeton invalide ou expiré → on vide la session (retour à /login).
 * - Erreur réseau ou serveur (Laravel arrêté, 500) : on GARDE le jeton et on signale
 *   serverDown ; ProtectedRoute affiche alors « Serveur injoignable » + Réessayer (retry).
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // On attend la réponse de /me seulement s'il y a un jeton à vérifier
  const [loading, setLoading] = useState(() => tokenStorage.get() !== null);
  // true quand /me n'a pas pu répondre pour une autre raison qu'un 401
  const [serverDown, setServerDown] = useState(false);

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  // Vérifie le jeton auprès de /me (au démarrage, puis à chaque « Réessayer »)
  const verifySession = useCallback(
    () =>
      authApi
        .fetchMe()
        .then((me) => {
          setUser(me);
          setServerDown(false);
        })
        .catch((error) => {
          if (error.response?.status === 401) {
            // Jeton refusé par Laravel : déconnexion, comme avant
            setServerDown(false);
            clearSession();
          } else {
            // Serveur injoignable ou en erreur : le jeton est peut-être valide, on le garde
            setServerDown(true);
          }
        })
        .finally(() => setLoading(false)),
    [clearSession],
  );

  useEffect(() => {
    // Un 401 n'importe où dans l'appli vide la session → ProtectedRoute renvoie vers /login
    setUnauthorizedHandler(clearSession);

    if (tokenStorage.get() === null) {
      return;
    }
    verifySession();
  }, [clearSession, verifySession]);

  // Bouton « Réessayer » de l'écran « Serveur injoignable »
  const retry = useCallback(() => {
    setLoading(true);
    verifySession();
  }, [verifySession]);

  const startSession = useCallback(({ token, user: loggedUser }) => {
    tokenStorage.set(token);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const login = useCallback(
    (email, password) => authApi.login(email, password).then(startSession),
    [startSession],
  );

  const register = useCallback(
    (data) => authApi.register(data).then(startSession),
    [startSession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, setUser, loading, serverDown, retry, login, register, logout }),
    [user, loading, serverDown, retry, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}