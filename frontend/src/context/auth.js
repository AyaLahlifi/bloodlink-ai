import { createContext, useContext } from "react";

export const AuthContext = createContext(null);

/**
 * Dans n'importe quelle page : const { user, loading, login, register, logout } = useAuth()
 * user vaut null tant que personne n'est connecté.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error(
      "useAuth() doit être utilisé à l’intérieur de <AuthProvider>.",
    );
  }
  return context;
}
