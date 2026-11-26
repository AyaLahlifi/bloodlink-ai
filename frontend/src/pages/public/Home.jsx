import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getNeeds } from "../../api/needs";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import { homeFor } from "../../lib/roles";

/**
 * Accueil provisoire. Il vérifie que le front parle bien à l'API publique (/needs).
 * Fati le remplacera par la page de la maquette 1-accueil.
 */
export default function Home() {
  const { user } = useAuth();
  const [needs, setNeeds] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getNeeds()
      .then(setNeeds)
      .catch(() => setFailed(true));
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <img src={logo} alt="BloodLink AI" className="w-32" />
      <h1 className="text-4xl font-extrabold text-ink-900">
        Un don, une vie.{" "}
        <span className="text-blood-600">Coordonnons-nous.</span>
      </h1>

      {needs !== null && (
        <p className="rounded-card bg-ok-50 px-4 py-2 text-sm font-semibold text-ok-700">
          API connectée : {needs.length} demande(s) de sang ouverte(s)
        </p>
      )}
      {failed && (
        <p className="rounded-card bg-blood-50 px-4 py-2 text-sm font-semibold text-blood-800">
          API injoignable : lancez « php artisan serve » dans backend/
        </p>
      )}

      <Link
        to={user ? homeFor(user) : "/login"}
        className="rounded-lg bg-blood-600 px-5 py-2.5 font-semibold text-white hover:bg-blood-800"
      >
        {user ? "Mon espace" : "Se connecter"}
      </Link>
    </main>
  );
}
