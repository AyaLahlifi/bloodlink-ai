import { NavLink } from "react-router-dom";

/**
 * Barre d'onglets fixée en bas de l'écran, sur mobile seulement (maquettes 4 et 6).
 * items : la même liste de liens que la Sidebar ; seuls ceux avec `mobile: true` sont affichés,
 *         avec leur texte court (`short`).
 * Le layout doit ajouter une marge en bas du contenu pour qu'il ne passe pas sous la barre.
 */
export default function MobileTabBar({ items }) {
  const tabs = items.filter((item) => item.mobile);

  return (
    <nav
      aria-label="Navigation de l'espace"
      className="fixed inset-x-0 bottom-0 z-40 h-19 border-t border-line bg-white px-2 pt-2 lg:hidden"
    >
      <ul className="flex">
        {tabs.map(({ to, short, icon: Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 rounded-lg text-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 ${
                  isActive ? "font-semibold text-blood-600" : "text-ink-500"
                }`
              }
            >
              <Icon size={22} aria-hidden="true" />
              {short}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}