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
 * Pages réservées : <Route element={<ProtectedRoute roles={['responsable']} />}> … </Route>
 * - serveur injoignable → écran « Serveur injoignable » (le jeton est gardé)
 * - pas connecté → /login (puis retour à la page demandée après connexion)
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
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeFor(user)} replace />;
  }
  return <Outlet />;
}

/** Pages pour visiteurs seulement (connexion, inscription) : un utilisateur connecté est renvoyé chez lui. */
export function GuestRoute() {
  const { user, loading, serverDown, retry } = useAuth();

  if (loading) {
    return <FullPageLoader />;
  }
  if (serverDown) {
    return <ServerDownScreen onRetry={retry} />;
  }
  if (user !== null) {
    return <Navigate to={homeFor(user)} replace />;
  }
  return <Outlet />;
}