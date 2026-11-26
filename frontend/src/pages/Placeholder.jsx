import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";
import { ROLE_LABELS } from "../lib/roles";

/**
 * Page provisoire : elle prouve que la route et la protection par rôle fonctionnent.
 * À remplacer par la vraie page de la maquette.
 */
export default function Placeholder({ title }) {
  const { user, logout } = useAuth();

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="text-ink-500">
        Page à réaliser d’après la maquette (docs/maquettes).
      </p>

      {user ? (
        <div className="rounded-card border border-line bg-white p-4">
          <p>
            Connecté : <strong>{user.name}</strong> ({ROLE_LABELS[user.role]})
            {user.center && <> · {user.center.name}</>}
          </p>
          <button
            type="button"
            onClick={logout}
            className="mt-3 rounded-lg border border-line px-4 py-2 font-semibold hover:bg-page"
          >
            Se déconnecter
          </button>
        </div>
      ) : (
        <Link
          to="/login"
          className="font-semibold text-blood-600 hover:underline"
        >
          Se connecter
        </Link>
      )}

      <Link to="/" className="text-sm text-ink-500 hover:underline">
        ← Accueil
      </Link>
    </main>
  );
}
