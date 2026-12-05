
import { Outlet } from "react-router-dom";
import MobileTabBar from "../components/layout/MobileTabBar";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import PageTransition from "../components/motion/PageTransition";
import { MANAGER_NAV } from "../lib/navigation";

/**
 * Cadre des espaces de gestion (maquettes 3 à 6).
 * Desktop : Sidebar à gauche (fixe), Topbar et page à droite.
 * Mobile : en-tête (Topbar), page, barre d'onglets fixée en bas.
 * items / sectionTitle : liens et titre de section (par défaut ceux du responsable, D1 ;
 *   réutilisable pour le personnel (D3) et l'admin, sans titre de section (D12)).
 * D10 : la barre d'onglets mobile n'est affichée que s'il y a au moins 2 onglets.
 * Pas de <main> ici : chaque page a déjà le sien.
 */
export default function ManagerLayout({
  items = MANAGER_NAV,
  sectionTitle = "Coordination",
}) {
  const hasTabBar = items.filter((item) => item.mobile).length >= 2;

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop : la Sidebar reste en place quand la page défile */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0 lg:overflow-y-auto">
        <Sidebar items={items} sectionTitle={sectionTitle} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar items={items} />

        {/* Sur mobile, avec barre d'onglets : pb-24 pour que la page ne passe jamais dessous */}
        <div
          className={`flex-1 px-5 pt-6 lg:px-9 lg:pt-7 lg:pb-7 ${
            hasTabBar ? "pb-24" : "pb-6"
          }`}
        >
          <PageTransition>
            <Outlet />
          </PageTransition>
        </div>
      </div>

      {hasTabBar && <MobileTabBar items={items} />}
    </div>
  );
}


