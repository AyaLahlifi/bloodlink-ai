
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";

/**
 * Page provisoire : elle prouve que la route et la protection par rôle fonctionnent.
 * À remplacer par la vraie page de la maquette.
 * Elle s'affiche dans les layouts (qui fournissent la navigation et la déconnexion)
 * ou seule (page introuvable) : d'où le lien « ← Accueil » et « Se connecter » pour les visiteurs.
 */
export default function Placeholder({ title }) {
  const { user } = useAuth();

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-6 py-12">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="text-ink-500">
        Page à réaliser d’après la maquette (docs/maquettes).
      </p>

      {!user && (
        <Link
          to="/login"
          className="self-start font-semibold text-blood-600 hover:underline"
        >
          Se connecter
        </Link>
      )}

      <Link to="/" className="self-start text-sm text-ink-500 hover:underline">
        ← Accueil
      </Link>
    </main>
  );
}
