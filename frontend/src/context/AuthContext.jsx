import { useCallback, useEffect, useMemo, useState } from "react";
import * as authApi from "../api/auth";
import { setUnauthorizedHandler, tokenStorage } from "../api/client";
import { AuthContext } from "./auth";

/**
 * Garde l'utilisateur connecté pour toute l'application.
 * Au chargement, si un jeton est enregistré, on redemande l'utilisateur à l'API (/me).
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // On attend la réponse de /me seulement s'il y a un jeton à vérifier
  const [loading, setLoading] = useState(() => tokenStorage.get() !== null);

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    // Un 401 n'importe où dans l'appli vide la session → ProtectedRoute renvoie vers /login
    setUnauthorizedHandler(clearSession);

    if (tokenStorage.get() === null) {
      return;
    }
    authApi
      .fetchMe()
      .then(setUser)
      .catch(clearSession)
      .finally(() => setLoading(false));
  }, [clearSession]);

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
    () => ({ user, setUser, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
