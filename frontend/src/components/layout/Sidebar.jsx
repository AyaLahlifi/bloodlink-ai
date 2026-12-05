import { motion, useReducedMotion } from "motion/react";
import { HeartHandshake, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import { SPACE_LABELS } from "../../lib/navigation";
import { ROLE_LABELS } from "../../lib/roles";
import Button from "../ui/Button";

// "Sofia Bennani" → "SB"
const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

/**
 * Colonne de navigation des espaces connectés (maquettes 3 et 5), version desktop.
 * items : la liste des liens (MANAGER_NAV, STAFF_NAV ou ADMIN_NAV de lib/navigation.js)
 * sectionTitle : titre au-dessus des liens (ex. "Coordination"), facultatif
 * Le lien actif a un fond rose qui glisse d'un lien à l'autre (FRONTEND.md : layoutId).
 */
export default function Sidebar({ items, sectionTitle }) {
  const { user, logout } = useAuth();
  const reduceMotion = useReducedMotion();

  if (!user) return null;

  return (
    <aside className="flex h-full w-59 flex-col border-r border-line bg-sky-50 px-5 py-6">
      <img src={logo} alt="BloodLink AI" className="h-24 w-auto self-start" />

      {/* Carte du centre (ou du rôle, pour un compte sans centre) */}
      <div className="mt-8 rounded-lg border border-line bg-page p-3">
        <p className="text-xs font-semibold text-ink-900">
          {user.center?.name ?? ROLE_LABELS[user.role]}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-500">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-ok-700" />
          {SPACE_LABELS[user.role]}
        </p>
      </div>

      {/* Liens */}
      <nav aria-label="Navigation de l'espace" className="mt-8">
        {sectionTitle && (
          <p className="mb-2 text-[10px] font-semibold uppercase text-ink-500">{sectionTitle}</p>
        )}
        <ul className="flex flex-col gap-2">
          {items.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex h-11 items-center gap-3 rounded-lg bg-white px-3 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 ${
                    isActive ? "font-semibold text-blood-600" : "text-ink-500"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active"
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg bg-blood-50"
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 500, damping: 40 }
                        }
                      />
                    )}
                    <Icon size={20} aria-hidden="true" className="relative" />
                    <span className="relative">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Bas de colonne : carte, utilisateur, déconnexion (D4) */}
      <div className="mt-auto pt-8">
        <div className="rounded-lg border border-line bg-page p-3">
          <HeartHandshake size={20} aria-hidden="true" className="text-blood-600" />
          <p className="mt-2 text-xs font-semibold text-ink-900">Ensemble, pour la vie.</p>
          <p className="mt-1 text-[11px] text-ink-500">
            Une équipe à vos côtés pour coordonner chaque don.
          </p>
        </div>

        <div className="mt-10 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blood-50 text-xs font-bold text-blood-600"
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink-900">{user.name}</p>
            <p className="truncate text-[11px] text-ink-500">{ROLE_LABELS[user.role]}</p>
          </div>
        </div>

        <Button variant="ghost" size="sm" icon={LogOut} onClick={logout} className="mt-2">
          Se déconnecter
        </Button>
      </div>
    </aside>
  );
}