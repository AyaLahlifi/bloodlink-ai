import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import logo from "../../assets/logo.png";
import Button from "../ui/Button";

// Contour visible au clavier (FRONTEND.md : focus-visible visible)
const FOCUS =
  "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600";

// « Besoins » mène à la section des besoins de l'accueil (décision D5, section créée à la tâche 3)
const NEEDS_LINK = { pathname: "/", hash: "#besoins" };

// Pages publiques « Campagnes » et « À propos » : rouge et gras quand la page est ouverte
const pageLinkClass = ({ isActive }) =>
  `${FOCUS} ${isActive ? "font-semibold text-blood-600" : ""}`;

/**
 * Barre de navigation des pages publiques (maquettes 1 et 2).
 * Desktop : logo, liens au centre, « Connexion » et « S'inscrire » à droite.
 * Mobile : logo et bouton menu ; le menu ouvert (non dessiné, décision D5) s'affiche sous la barre.
 */
export default function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const navigate = useNavigate();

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

  const closeMenu = () => setMenuOpen(false);
  const goToRegister = () => {
    setMenuOpen(false);
    navigate("/register");
  };

  return (
    <header className="border-b border-line bg-sky-50">
      <div className="flex h-19 items-center justify-between px-5 lg:h-22 lg:px-18">
        <Link to="/" onClick={closeMenu} className={FOCUS}>
          <img src={logo} alt="BloodLink AI — accueil" className="h-16 w-auto lg:h-17" />
        </Link>

        {/* Desktop : liens du centre */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-8 text-sm text-ink-900 lg:flex"
        >
          <Link to={NEEDS_LINK} className={FOCUS}>
            Besoins
          </Link>
          <NavLink to="/campagnes" className={pageLinkClass}>
            Campagnes
          </NavLink>
          <NavLink to="/a-propos" className={pageLinkClass}>
            À propos
          </NavLink>
        </nav>

        {/* Desktop : connexion et inscription */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link to="/login" className={`text-sm font-semibold text-ink-900 ${FOCUS}`}>
            Connexion
          </Link>
          <Button onClick={goToRegister}>S’inscrire</Button>
        </div>

        {/* Mobile : bouton qui ouvre / ferme le menu */}
        <button
          ref={menuButtonRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setMenuOpen(!menuOpen)}
          className={`-mr-2 p-2 text-ink-900 lg:hidden ${FOCUS}`}
        >
          {menuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile : menu ouvert */}
      {menuOpen && (
        <div id="menu-mobile" className="border-t border-line bg-white px-5 py-4 lg:hidden">
          <nav aria-label="Navigation principale" className="flex flex-col text-sm text-ink-900">
            <Link to={NEEDS_LINK} onClick={closeMenu} className={`py-3 ${FOCUS}`}>
              Besoins
            </Link>
            <NavLink
              to="/campagnes"
              onClick={closeMenu}
              className={(state) => `py-3 ${pageLinkClass(state)}`}
            >
              Campagnes
            </NavLink>
            <NavLink
              to="/a-propos"
              onClick={closeMenu}
              className={(state) => `py-3 ${pageLinkClass(state)}`}
            >
              À propos
            </NavLink>
          </nav>

          <div className="mt-3 flex flex-col gap-3 border-t border-line pt-4">
            <Link
              to="/login"
              onClick={closeMenu}
              className={`py-2 text-center text-sm font-semibold text-ink-900 ${FOCUS}`}
            >
              Connexion
            </Link>
            <Button onClick={goToRegister} className="w-full">
              S’inscrire
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}