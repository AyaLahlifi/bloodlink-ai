import { Bell, ChevronRight, LogOut } from "lucide-react";
import { matchPath, useLocation } from "react-router-dom";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import { SPACE_LABELS } from "../../lib/navigation";

// "Sofia Bennani" → "SB"
const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

// Date du jour en français, avec une majuscule : "Mardi 20 octobre 2026"
const todayLabel = () => {
  const text = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * Barre du haut des espaces connectés (maquettes 3 à 6).
 * Desktop : fil d'Ariane (espace › page actuelle), date du jour, cloche, initiales.
 * Mobile : logo et cloche (+ déconnexion, décision D9).
 * items : la même liste de liens que la Sidebar, pour trouver le nom de la page actuelle.
 */
export default function Topbar({ items }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  if (!user) return null;

  const current = items.find(({ to, end }) => matchPath({ path: to, end: Boolean(end) }, pathname));

  return (
    <header className="border-b border-line">
      {/* Mobile : logo + cloche */}
      <div className="flex h-19 items-center justify-between bg-sky-50 px-5 lg:hidden">
        <img src={logo} alt="BloodLink AI" className="h-16 w-auto" />
        <div className="flex items-center gap-2">
          <Bell size={24} aria-hidden="true" className="text-ink-900" />

          {/* Décision D9 : déconnexion sur mobile (absente de la maquette) */}
          <button
            type="button"
            onClick={logout}
            aria-label="Se déconnecter"
            className="-mr-2 rounded-lg p-2 text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600"
          >
            <LogOut size={22} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Desktop : fil d'Ariane + date, cloche, initiales */}
      <div className="hidden h-19 items-center justify-between bg-white px-9 lg:flex">
        <nav aria-label="Fil d'Ariane">
          <ol className="flex items-center gap-1.5 text-[13px]">
            <li className="text-ink-500">{SPACE_LABELS[user.role]}</li>
            {current && (
              <>
                <li aria-hidden="true" className="text-ink-500">
                  <ChevronRight size={14} />
                </li>
                <li aria-current="page" className="font-medium text-ink-900">
                  {current.label}
                </li>
              </>
            )}
          </ol>
        </nav>

        <div className="flex items-center gap-5">
          <p className="text-xs text-ink-500">{todayLabel()}</p>
          <Bell size={20} aria-hidden="true" className="text-ink-500" />
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full bg-blood-50 text-[11px] font-bold text-blood-600"
          >
            {initials(user.name)}
          </span>
        </div>
      </div>
    </header>
  );
}