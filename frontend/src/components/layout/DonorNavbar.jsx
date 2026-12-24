
import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { LogOut, Menu, UserRound, X } from "lucide-react";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import { DONOR_NAV } from "../../lib/navigation";
import { homeFor } from "../../lib/roles";
import Button from "../ui/Button";

// Contour visible au clavier
const FOCUS =
  "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600";

const PROFILE_URL = "/donneur/profil";

// Lien actif : texte rouge semi-gras, sans fond
const linkClass = ({ isActive }) =>
  `${FOCUS} ${isActive ? "font-semibold text-blood-600" : "text-ink-900"}`;

/** Pastille rouge avec un nombre. Rien si 0 ou inconnu. */
function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-blood-600 px-1.5 py-0.5 text-xs leading-none font-semibold text-white">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> non lues</span>
    </span>
  );
}

/** Barre du haut de l'espace donneur. */
export default function DonorNavbar({ badges = {} }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  // Échap ferme le menu et remet le focus sur le bouton ☰
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  if (!user) return null;

  const firstName = (user.name ?? "").split(" ")[0];
  const closeMenu = () => setMenuOpen(false);
  const hasBadge = Object.values(badges).some((count) => count > 0);

  return (
    <header className="border-b border-line bg-sky-50">
      <div className="flex h-19 items-center justify-between px-5 lg:h-22 lg:px-18">
        <Link to={homeFor(user)} onClick={closeMenu} className={FOCUS}>
          <img
            src={logo}
            alt="BloodLink AI — mon espace"
            className="h-16 w-auto lg:h-17"
          />
        </Link>

        {/* Desktop : liens de l'espace donneur */}
        <nav
          aria-label="Navigation de l'espace donneur"
          className="hidden items-center gap-8 text-sm lg:flex"
        >
          {DONOR_NAV.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              {label}
              <CountBadge count={badges[to]} />
            </NavLink>
          ))}
        </nav>

        {/* Desktop : prénom cliquable et déconnexion */}
        <div className="hidden items-center gap-3 lg:flex">
          <NavLink
            to={PROFILE_URL}
            aria-label={`Mon profil (${firstName})`}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 text-sm ${linkClass({ isActive })}`
            }
          >
            <UserRound size={18} aria-hidden="true" />
            {firstName}
          </NavLink>

          <Button variant="ghost" size="sm" icon={LogOut} onClick={logout}>
            Se déconnecter
          </Button>
        </div>

        {/* Mobile : bouton qui ouvre / ferme le menu */}
        <button
          ref={menuButtonRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="menu-donneur"
          aria-label={`${menuOpen ? "Fermer le menu" : "Ouvrir le menu"}${hasBadge ? " (notifications non lues)" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          className={`relative -mr-2 p-2 text-ink-900 lg:hidden ${FOCUS}`}
        >
          {menuOpen ? (
            <X size={24} aria-hidden="true" />
          ) : (
            <Menu size={24} aria-hidden="true" />
          )}
          {hasBadge && !menuOpen && (
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 size-2 rounded-full bg-blood-600"
            />
          )}
        </button>
      </div>

      {/* Mobile : menu ouvert */}
      {menuOpen && (
        <div
          id="menu-donneur"
          className="border-t border-line bg-white px-5 py-4 lg:hidden"
        >
          <nav
            aria-label="Navigation de l'espace donneur"
            className="flex flex-col text-sm"
          >
            {DONOR_NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeMenu}
                className={(state) => `py-3 ${linkClass(state)}`}
              >
                {label}
                <CountBadge count={badges[to]} />
              </NavLink>
            ))}
          </nav>

          <div className="mt-3 flex flex-col gap-3 border-t border-line pt-4">
            <NavLink
              to={PROFILE_URL}
              onClick={closeMenu}
              aria-label={`Mon profil (${firstName})`}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 py-2 text-sm ${linkClass({ isActive })}`
              }
            >
              <UserRound size={18} aria-hidden="true" />
              {firstName}
            </NavLink>

            <Button
              variant="ghost"
              size="sm"
              icon={LogOut}
              onClick={logout}
              className="self-start"
            >
              Se déconnecter
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
