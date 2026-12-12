import { WifiOff } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import EmptyState from "../components/ui/EmptyState";
import { useAuth } from "../context/auth";
import { homeFor } from "../lib/roles";

function FullPageLoader() {
  return (
    <div
      className="flex min-h-screen items-center justify-center text-ink-500"
      role="status"
    >
      Chargement…
    </div>
  );
}

/**
 * Laravel n'a pas pu vérifier la session (arrêté, réseau coupé, erreur 500).
 * Le jeton est conservé : « Réessayer » relance /me sans demander de nouvelle connexion.
 */
function ServerDownScreen({ onRetry }) {
  return (
    <div role="alert" className="flex min-h-screen items-center justify-center px-5">
      <EmptyState
        icon={WifiOff}
        title="Serveur injoignable"
        description="Impossible de vérifier votre session pour le moment. Votre session est conservée : réessayez dans quelques instants."
        actionLabel="Réessayer"
        onAction={onRetry}
        className="w-full max-w-md"
      />
    </div>
  );
}

/**
 * Page à rouvrir après la connexion (state.from), seulement si c'est un chemin INTERNE :
 * « /… » mais jamais « //… » ni « /\… » (que le navigateur pourrait lire comme un autre site).
 * Sinon null : on retombe sur l'accueil du rôle.
 */
function safeReturnPath(from) {
  if (typeof from !== "string") return null;
  if (!from.startsWith("/") || from.startsWith("//") || from.startsWith("/\\")) return null;
  return from;
}

/**
 * Pages réservées : <Route element={<ProtectedRoute roles={['responsable']} />}> … </Route>
 * - serveur injoignable → écran « Serveur injoignable » (le jeton est gardé)
 * - pas connecté → /login, avec la page demandée ET ses paramètres (ex. ?campagne=ID, ?besoin=ID)
 *   dans state.from, pour y revenir après la connexion
 * - mauvais rôle → page d'accueil de son propre rôle
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading, serverDown, retry } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
  }
  if (serverDown) {
    return <ServerDownScreen onRetry={retry} />;
  }
  if (user === null) {
    return (
      <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
    );
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeFor(user)} replace />;
  }
  return <Outlet />;
}

/**
 * Pages pour visiteurs seulement (connexion, inscription) : un utilisateur connecté est renvoyé
 * vers la page demandée avant la connexion (state.from, si c'est un chemin interne), sinon chez lui.
 * Même destination que Login.jsx : sans cela, ce renvoi écrasait la navigation de Login
 * (React Router applique le changement d'URL dans une transition, après la mise à jour de l'utilisateur).
 * Si la page demandée n'est pas autorisée pour son rôle, ProtectedRoute le renvoie ensuite chez lui.
 */
export function GuestRoute() {
  const { user, loading, serverDown, retry } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
  }
  if (serverDown) {
    return <ServerDownScreen onRetry={retry} />;
  }
  if (user !== null) {
    return <Navigate to={safeReturnPath(location.state?.from) ?? homeFor(user)} replace />;
  }
  return <Outlet />;
}