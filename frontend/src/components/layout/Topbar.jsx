
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronRight,
  LogOut,
  UserRound,
} from "lucide-react";
import { Link, matchPath, useLocation } from "react-router-dom";
import { getStocks } from "../../api/stocks";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import { SPACE_LABELS } from "../../lib/navigation";
import { ROLE_LABELS, ROLES } from "../../lib/roles";

const REFRESH_MS = 60_000;
const ALERT_LEVELS = ["faible", "critique"];
const STOCKS_URL = "/responsable/stocks";

const FOCUS =
  "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const todayLabel = () => {
  const text = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return text.charAt(0).toUpperCase() + text.slice(1);
};

const countStockAlerts = (stocks) =>
  Array.isArray(stocks)
    ? stocks.filter((stock) => ALERT_LEVELS.includes(stock?.level)).length
    : null;

function bellLabel(count) {
  if (count === null) return "Alertes de stock";
  if (count === 0) {
    return "Alertes de stock : aucun stock faible ou critique";
  }

  const plural = count > 1 ? "s" : "";
  return `Alertes de stock : ${count} stock${plural} faible${plural} ou critique${plural}`;
}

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

function AccountMenu({ user, logout, isManager }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label="Ouvrir le menu du compte"
        aria-expanded={open}
        aria-haspopup="true"
        className={`flex size-9 items-center justify-center rounded-full bg-blood-50 text-[11px] font-bold text-blood-600 transition-colors hover:bg-blood-100 ${FOCUS}`}
      >
        {initials(user.name)}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Menu du compte"
          className="absolute right-0 z-50 mt-3 w-72 overflow-hidden rounded-xl border border-line bg-white shadow-lg"
        >
          <div className="border-b border-line bg-sky-50/70 p-4">
            <p className="truncate text-sm font-semibold text-ink-900">
              {user.name}
            </p>

            <p className="mt-1 truncate text-xs text-ink-500">
              {user.email}
            </p>

            <span className="mt-3 inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-blood-600 ring-1 ring-line">
              {ROLE_LABELS[user.role] ?? user.role}
            </span>

            {isManager && user.center?.name && (
              <p className="mt-2 truncate text-xs text-ink-500">
                Centre : {user.center.name}
              </p>
            )}
          </div>

          <div className="p-2">
            {isManager && (
              <Link
                to="/responsable/parametres"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-700 transition-colors hover:bg-page"
              >
                <UserRound size={17} aria-hidden="true" />
                Mon profil
              </Link>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut size={17} aria-hidden="true" />
              Déconnexion
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Topbar({ items }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const isManager = user?.role === ROLES.manager;

  const showAccountMenu = [
    ROLES.manager,
    ROLES.staff,
  ].includes(user?.role);

  const [stockAlerts, setStockAlerts] = useState(null);
  const requestId = useRef(0);

  const refreshStockAlerts = useCallback(() => {
    requestId.current += 1;
    const id = requestId.current;

    getStocks()
      .then((stocks) => {
        if (id === requestId.current) {
          setStockAlerts(countStockAlerts(stocks));
        }
      })
      .catch(() => {
        // On conserve le dernier nombre connu.
      });
  }, []);

  useEffect(() => {
    const requests = requestId;

    return () => {
      requests.current += 1;
    };
  }, []);

  useEffect(() => {
    if (isManager) {
      refreshStockAlerts();
    }
  }, [isManager, pathname, refreshStockAlerts]);

  useEffect(() => {
    if (!isManager) return undefined;

    const timer = setInterval(() => {
      if (!document.hidden) {
        refreshStockAlerts();
      }
    }, REFRESH_MS);

    const handleVisibility = () => {
      if (!document.hidden) {
        refreshStockAlerts();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isManager, refreshStockAlerts]);

  if (!user) return null;

  const current = items.find(({ to, end }) =>
    matchPath({ path: to, end: Boolean(end) }, pathname),
  );

  return (
    <header className="border-b border-line">
      {/* Mobile */}
      <div className="flex h-19 items-center justify-between bg-sky-50 px-5 lg:hidden">
        <img src={logo} alt="BloodLink AI" className="h-16 w-auto" />

        <div className="flex items-center gap-3">
          {isManager && (
            <StockAlertsBell
              count={stockAlerts}
              size={24}
              iconClassName="text-ink-900"
            />
          )}

          {showAccountMenu && (
            <AccountMenu
              user={user}
              logout={logout}
              isManager={isManager}
            />
          )}
        </div>
      </div>

      {/* Desktop */}
      <div className="hidden h-19 items-center justify-between bg-white px-9 lg:flex">
        <nav aria-label="Fil d'Ariane">
          <ol className="flex items-center gap-1.5 text-[13px]">
            <li className="text-ink-500">
              {SPACE_LABELS[user.role]}
            </li>

            {current && (
              <>
                <li aria-hidden="true" className="text-ink-500">
                  <ChevronRight size={14} />
                </li>

                <li
                  aria-current="page"
                  className="font-medium text-ink-900"
                >
                  {current.label}
                </li>
              </>
            )}
          </ol>
        </nav>

        <div className="flex items-center gap-5">
          <p className="text-xs text-ink-500">
            {todayLabel()}
          </p>

          {isManager && (
            <StockAlertsBell
              count={stockAlerts}
              size={20}
              iconClassName="text-ink-500"
            />
          )}

          {showAccountMenu && (
            <AccountMenu
              user={user}
              logout={logout}
              isManager={isManager}
            />
          )}
        </div>
      </div>
    </header>
  );
}
