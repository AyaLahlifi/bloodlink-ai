import { Link } from "react-router-dom";

// Contour visible au clavier, lisible sur le fond rouge foncé
const FOCUS =
  "rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

// « Besoins » mène à la section des besoins de l'accueil (comme la barre de navigation)
const NEEDS_LINK = { pathname: "/", hash: "#besoins" };

/**
 * Pied de page des pages publiques (maquette 1, bas de page).
 * Desktop : nom et mention à gauche, liens et slogan à droite.
 * Mobile (non dessiné) : les textes et les liens empilés.
 */
export default function Footer() {
  return (
    <footer className="bg-blood-800 px-5 py-5 lg:px-18">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[17px] font-bold text-white">BloodLink AI</p>
          <p className="mt-1 text-[11px] text-blood-50">
            BloodLink AI · Prototype de démonstration · Données fictives
          </p>
        </div>

        <div className="flex flex-col gap-2 lg:items-end">
          <nav aria-label="Liens du pied de page" className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
            <Link to={NEEDS_LINK} className={`text-white hover:underline ${FOCUS}`}>
              Besoins
            </Link>
            <Link to="/campagnes" className={`text-white hover:underline ${FOCUS}`}>
              Campagnes
            </Link>
            <Link to="/a-propos" className={`text-white hover:underline ${FOCUS}`}>
              À propos
            </Link>
          </nav>
          <p className="text-xs text-blood-50">Le lien qui sauve des vies.</p>
        </div>
      </div>
    </footer>
  );
}