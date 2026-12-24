
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import logo from "../../assets/logo.png";
import Button from "../ui/Button";

const FOCUS =
  "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600";

const pageLinkClass = ({ isActive }) =>
  `${FOCUS} ${isActive ? "font-semibold text-blood-600" : ""}`;

export default function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const navigate = useNavigate();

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
          <img
            src={logo}
            alt="BloodLink AI — accueil"
            className="h-16 w-auto lg:h-17"
          />
        </Link>

        {/* Desktop */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-8 text-sm text-ink-900 lg:flex"
        >
          <NavLink to="/a-propos" className={pageLinkClass}>
            À propos
          </NavLink>
          <NavLink to="/campagnes" className={pageLinkClass}>
            Campagnes
          </NavLink>
          <NavLink to="/besoins" className={pageLinkClass}>
            Besoins
          </NavLink>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/login"
            className={`text-sm font-semibold text-ink-900 ${FOCUS}`}
          >
            Connexion
          </Link>
          <Button onClick={goToRegister}>S'inscrire</Button>
        </div>

        {/* Mobile */}
        <button
          ref={menuButtonRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setMenuOpen(!menuOpen)}
          className={`-mr-2 p-2 text-ink-900 lg:hidden ${FOCUS}`}
        >
          {menuOpen ? (
            <X size={24} aria-hidden="true" />
          ) : (
            <Menu size={24} aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen && (
        <div
          id="menu-mobile"
          className="border-t border-line bg-white px-5 py-4 lg:hidden"
        >
          <nav
            aria-label="Navigation principale"
            className="flex flex-col text-sm text-ink-900"
          >
            <NavLink
              to="/a-propos"
              onClick={closeMenu}
              className={(state) => `py-3 ${pageLinkClass(state)}`}
            >
              À propos
            </NavLink>
            <NavLink
              to="/campagnes"
              onClick={closeMenu}
              className={(state) => `py-3 ${pageLinkClass(state)}`}
            >
              Campagnes
            </NavLink>
            <NavLink
              to="/besoins"
              onClick={closeMenu}
              className={(state) => `py-3 ${pageLinkClass(state)}`}
            >
              Besoins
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
              S'inscrire
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
