
import { useEffect, useState } from "react";
import {
  ClipboardList,
  Droplets,
  MapPin,
  RefreshCw,
  TriangleAlert,
  WifiOff,
} from "lucide-react";

import { getNeeds } from "../../api/needs";
import { getStocks } from "../../api/stocks";
import StockByGroupChart from "../../components/dashboard/StockByGroupChart";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import { useAuth } from "../../context/auth";
import { formatTime } from "../../lib/format";

const DAY_MONTH_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
});

const CARDS_ROW =
  "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-blood-600 lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0";

const CARD_SLOT = "w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-auto";

/** Squelettes pendant le chargement. */
function DashboardSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">
        Chargement du tableau de bord…
      </span>

      <div className={CARDS_ROW}>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className={CARD_SLOT}>
            <Card className=" space-y-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-4 w-32" />
            </Card>
          </div>
        ))}
      </div>

      <Card className=" space-y-4">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-64 w-full" />
      </Card>
    </div>
  );
}

/**
 * Tableau de bord du responsable.
 * Données réelles : GET /stocks et GET /needs?center_id=.
 */
export default function Dashboard() {
  const { user } = useAuth();
  const centerId = user?.center_id;

  const [status, setStatus] = useState("loading");
  const [stocks, setStocks] = useState([]);
  const [needs, setNeeds] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);

  // Date initialisée une seule fois.
  const [today] = useState(() => new Date());

  useEffect(() => {
    if (!centerId) return undefined;

    let active = true;

    Promise.all([
      getStocks(),
      getNeeds({ center_id: centerId }),
    ])
      .then(([stocksData, needsData]) => {
        if (!active) return;

        setStocks(stocksData);
        setNeeds(needsData);
        setSyncedAt(new Date());
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt, centerId]);

  // Réessayer le chargement.
  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  const loaded = status === "success";

  // Calcul des indicateurs à partir des données de l'API.
  const totalStock = stocks.reduce(
    (sum, stock) => sum + stock.quantity,
    0
  );

  const openRequests = needs.length;

  const alerts = stocks.filter(
    (stock) =>
      stock.level === "faible" ||
      stock.level === "critique"
  ).length;

  const mobileSubtitle = [
    user?.center?.name,
    DAY_MONTH_FORMAT.format(today),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
            Tableau de bord
          </h1>

          <p className="mt-2 text-ink-500">
            <span className="hidden lg:inline">
              Une vue claire pour coordonner les dons, au bon moment.
            </span>

            <span className="flex items-center gap-1.5 lg:hidden">
              <MapPin
                aria-hidden="true"
                className="size-4 shrink-0"
              />
              {mobileSubtitle}
            </span>
          </p>
        </div>

        {loaded && (
          <p className="hidden items-center gap-2 text-sm text-ink-500 lg:flex">
            <RefreshCw
              aria-hidden="true"
              className="size-4"
            />
            Mis à jour à {formatTime(syncedAt)}
          </p>
        )}
      </header>

      {/* Aucun centre associé */}
      {!centerId && (
        <EmptyState
          icon={WifiOff}
          title="Aucun centre rattaché"
          description="Votre compte n'est rattaché à aucun centre : le tableau de bord ne peut pas être affiché."
        />
      )}

      {/* Chargement */}
      {centerId && status === "loading" && (
        <DashboardSkeleton />
      )}

      {/* Erreur */}
      {centerId && status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger le tableau de bord"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {/* Données chargées */}
      {centerId && loaded && (
        <>
          <section
            aria-label="Indicateurs du centre"
            tabIndex={0}
            className={CARDS_ROW}
          >
            <div className={CARD_SLOT}>
              <StatCard
                label="Stock total"
                value={totalStock}
                caption={
                  totalStock > 1
                    ? "poches disponibles"
                    : "poche disponible"
                }
                icon={Droplets}
              />
            </div>

            <div className={CARD_SLOT}>
              <StatCard
                label="Demandes"
                value={openRequests}
                caption={
                  openRequests > 1
                    ? "demandes en cours"
                    : "demande en cours"
                }
                icon={ClipboardList}
              />
            </div>

            <div className={CARD_SLOT}>
              <StatCard
                label="Alertes"
                value={alerts}
                caption={
                  alerts > 1
                    ? "stocks à surveiller"
                    : "stock à surveiller"
                }
                icon={TriangleAlert}
                alert={alerts > 0}
              />
            </div>
          </section>

          {/* Graphique des stocks */}
          {stocks.length > 0 ? (
            <StockByGroupChart stocks={stocks} />
          ) : (
            <EmptyState
              icon={Droplets}
              title="Aucun stock pour ce centre"
              description="Les stocks de votre centre apparaîtront ici dès qu'ils seront enregistrés."
            />
          )}
        </>
      )}
    </div>
  );
}
