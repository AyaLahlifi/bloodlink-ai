import { Navigate, Outlet, useLocation } from "react-router-dom";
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
 * Pages réservées : <Route element={<ProtectedRoute roles={['responsable']} />}> … </Route>
 * - pas connecté → /login (puis retour à la page demandée après connexion)
 * - mauvais rôle → page d'accueil de son propre rôle
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader />;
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
  const { user, loading } = useAuth();

  if (loading) {
    return <FullPageLoader />;
  }
  if (user !== null) {
    return <Navigate to={homeFor(user)} replace />;
  }
  return <Outlet />;
}
