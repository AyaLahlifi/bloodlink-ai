import { NavLink } from "react-router-dom";

/**
 * Onglets « Stocks / Demandes » en haut des pages de gestion (maquettes 5 et 6).
 * Ce sont de vrais liens : chaque onglet ouvre sa page, et l'onglet actif
 * est celui de l'URL (NavLink ajoute aussi aria-current="page").
 * - stocksCount : nombre de groupes renvoyés par GET /stocks (D28), facultatif.
 * D27 : pas de compteur sur « Demandes » pour l'instant (ajouté à la tâche 6).
 */
export default function ManagerTabs({ stocksCount }) {
  const tabs = [
    { to: "/responsable/stocks", label: "Stocks", count: stocksCount },
    { to: "/responsable/demandes", label: "Demandes" },
  ];

  return (
    <nav aria-label="Stocks et demandes" className="flex gap-8 border-b border-line">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end
          className={({ isActive }) =>
            `-mb-px flex items-baseline gap-2 border-b-2 pb-3 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 motion-reduce:transition-none ${
              isActive
                ? "border-blood-600 text-blood-600"
                : "border-transparent text-ink-500 hover:text-ink-900"
            }`
          }
        >
          {tab.label}
          {tab.count !== undefined && <span className="text-sm font-medium">{tab.count}</span>}
        </NavLink>
      ))}
    </nav>
  );
}