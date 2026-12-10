import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, ChevronRight, LogOut } from "lucide-react";
import { Link, matchPath, useLocation } from "react-router-dom";
import { getStocks } from "../../api/stocks";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import { SPACE_LABELS } from "../../lib/navigation";
import { ROLES } from "../../lib/roles";

// Rafraîchissement du badge de la cloche quand l'onglet est visible (même rythme que DonorLayout)
const REFRESH_MS = 60_000;

// Niveaux d'alerte calculés par Laravel (Stock::level) : on ne recalcule rien ici
const ALERT_LEVELS = ["faible", "critique"];

const STOCKS_URL = "/responsable/stocks";

// Contour visible au clavier (FRONTEND.md : focus-visible visible)
const FOCUS =
  "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600";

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

/** Nombre de stocks « faible » ou « critique » renvoyés par GET /stocks, ou null si la réponse est inattendue. */
const countStockAlerts = (stocks) =>
  Array.isArray(stocks)
    ? stocks.filter((stock) => ALERT_LEVELS.includes(stock?.level)).length
    : null;

/** Libellé accessible de la cloche selon le nombre d'alertes (null = inconnu). */
function bellLabel(count) {
  if (count === null) return "Alertes de stock";
  if (count === 0) return "Alertes de stock : aucun stock faible ou critique";
  const plural = count > 1 ? "s" : "";
  return `Alertes de stock : ${count} stock${plural} faible${plural} ou critique${plural}`;
}

/**
 * Cloche du responsable : lien vers la page Stocks, avec une pastille du nombre de stocks
 * faibles ou critiques. Pas de pastille si 0 ou inconnu ; « 99+ » au-delà de 99.
 */
function StockAlertsBell({ count, size, iconClassName }) {
  return (
    <Link
      to={STOCKS_URL}
      aria-label={bellLabel(count)}
      title="Alertes de stock"
      className={`relative inline-flex p-1 ${FOCUS}`}
    >
      <Bell size={size} aria-hidden="true" className={iconClassName} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-blood-600 px-1.5 py-0.5 text-xs leading-none font-semibold text-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

/**
 * Barre du haut des espaces connectés (maquettes 3 à 6).
 * Desktop : fil d'Ariane (espace › page actuelle), date du jour, cloche, initiales.
 * Mobile : logo, cloche (+ déconnexion, décision D9).
 * items : la même liste de liens que la Sidebar, pour trouver le nom de la page actuelle.
 * Cloche : seulement pour le responsable (lien vers Stocks, pastille = stocks « faible » ou « critique »
 *   de GET /stocks). Le personnel médical et l'admin n'ont pas de notifications : pas de cloche.
 * Badge rechargé à chaque changement de page, toutes les 60 s (onglet visible) et au retour sur l'onglet.
 * En cas d'échec : on garde le dernier nombre connu (aucune pastille si aucun chargement n'a réussi).
 */
export default function Topbar({ items }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const isManager = user?.role === ROLES.manager;

  const [stockAlerts, setStockAlerts] = useState(null);
  // Numéro de la dernière demande : seule la plus récente peut modifier la pastille
  const requestId = useRef(0);

  const refreshStockAlerts = useCallback(() => {
    requestId.current += 1;
    const id = requestId.current;

    getStocks()
      .then((stocks) => {
        if (id === requestId.current) setStockAlerts(countStockAlerts(stocks));
      })
      .catch(() => {
        // Pastille inchangée : la page Stocks affiche sa propre erreur
      });
  }, []);

  // Démontage : les réponses encore en cours sont ignorées
  useEffect(() => {
    const requests = requestId;
    return () => {
      requests.current += 1;
    };
  }, []);

  // 1. À l'ouverture de l'espace et à chaque changement de page (responsable seulement)
  useEffect(() => {
    if (isManager) refreshStockAlerts();
  }, [isManager, pathname, refreshStockAlerts]);

  // 2. Toutes les 60 s si l'onglet est visible, et 3. au retour sur l'onglet
  useEffect(() => {
    if (!isManager) return undefined;

    const timer = setInterval(() => {
      if (!document.hidden) refreshStockAlerts();
    }, REFRESH_MS);

    const handleVisibility = () => {
      if (!document.hidden) refreshStockAlerts();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isManager, refreshStockAlerts]);

  if (!user) return null;

  const current = items.find(({ to, end }) => matchPath({ path: to, end: Boolean(end) }, pathname));

  return (
    <header className="border-b border-line">
      {/* Mobile : logo + cloche (responsable) */}
      <div className="flex h-19 items-center justify-between bg-sky-50 px-5 lg:hidden">
        <img src={logo} alt="BloodLink AI" className="h-16 w-auto" />
        <div className="flex items-center gap-2">
          {isManager && (
            <StockAlertsBell count={stockAlerts} size={24} iconClassName="text-ink-900" />
          )}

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

      {/* Desktop : fil d'Ariane + date, cloche (responsable), initiales */}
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
          {isManager && (
            <StockAlertsBell count={stockAlerts} size={20} iconClassName="text-ink-500" />
          )}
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