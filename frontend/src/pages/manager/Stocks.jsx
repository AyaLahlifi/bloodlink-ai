import { useEffect, useState } from "react";
import { Droplet, WifiOff } from "lucide-react";
import { getStocks } from "../../api/stocks";
import ManagerTabs from "../../components/manager/ManagerTabs";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import EditStockModal from "../../components/stocks/EditStockModal";
import StockAlert from "../../components/stocks/StockAlert";
import StockCard from "../../components/stocks/StockCard";
import StockTable from "../../components/stocks/StockTable";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useAuth } from "../../context/auth";

const SKELETON_ROWS = 6;

/** Squelettes pendant le chargement : tableau en desktop, cartes en mobile. */
function StocksSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Chargement des stocks…</span>

      <Card className="hidden space-y-5 lg:block">
        <div className="space-y-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-44" />
        </div>
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <div key={index} className="flex items-center gap-10">
            <Skeleton rounded="rounded-full" className="h-8 w-14" />
            <Skeleton className="h-6 w-10" />
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-4 w-12" />
            <Skeleton rounded="rounded-full" className="h-6 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </Card>

      <div className="space-y-4 lg:hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <Card key={index} className="space-y-4">
            <div className="flex justify-between">
              <Skeleton rounded="rounded-full" className="h-8 w-14" />
              <Skeleton rounded="rounded-full" className="h-7 w-24" />
            </div>
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-48" />
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Gestion des stocks du centre (US3, maquettes 5 et 6).
 * Les données et les statuts (level) viennent de GET /stocks et ne sont jamais recalculés.
 * Même modèle que UrgentNeeds : chargement → erreur (Réessayer) / vide / succès.
 * Hors périmètre (tâche 6, D26) : panneau « Publier une demande », bouton « Nouvelle demande ».
 */
export default function Stocks() {
  const { user } = useAuth();
  const [status, setStatus] = useState("loading");
  const [stocks, setStocks] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [editing, setEditing] = useState(null); // stock en cours de modification, ou null

  useEffect(() => {
    let active = true;

    getStocks()
      .then((data) => {
        if (!active) return;
        setStocks(data);
        setSyncedAt(new Date()); // D30 : heure du dernier chargement réussi
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // D32 : on remplace la ligne par le stock renvoyé par Laravel (statut recalculé par le serveur)
  const handleSaved = (updated) => {
    setStocks((previous) =>
      previous.map((stock) => (stock.id === updated.id ? updated : stock)),
    );
  };

  const loaded = status === "success";

  // Mobile : « Centre de Casablanca · 8 groupes suivis » (D29 : nom du centre renvoyé par /me)
  const mobileSubtitle = [user?.center?.name, loaded ? `${stocks.length} groupes suivis` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Gestion des stocks</h1>
        <p className="mt-2 text-ink-500">
          <span className="hidden lg:inline">
            Suivez les réserves et mobilisez les donneurs en temps utile.
          </span>
          <span className="lg:hidden">{mobileSubtitle}</span>
        </p>
      </header>

      <ManagerTabs stocksCount={loaded ? stocks.length : undefined} />

      {status === "loading" && <StocksSkeleton />}

      {status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les stocks"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {loaded && stocks.length === 0 && (
        <EmptyState
          icon={Droplet}
          title="Aucun stock pour ce centre"
          description="Les stocks de votre centre apparaîtront ici dès qu'ils seront enregistrés."
        />
      )}

      {loaded && stocks.length > 0 && (
        <>
          {/* Mobile (maquette 6) : bandeau court au-dessus, puis les cartes */}
          <div className="space-y-4 lg:hidden">
            <StockAlert stocks={stocks} compact />
            <Stagger className="space-y-4">
              {stocks.map((stock) => (
                <StaggerItem key={stock.id}>
                  <StockCard stock={stock} onEdit={setEditing} />
                </StaggerItem>
              ))}
            </Stagger>
          </div>

          {/* Desktop (maquette 5) : le tableau, puis le bandeau complet en dessous */}
          <div className="hidden space-y-6 lg:block">
            <StockTable stocks={stocks} syncedAt={syncedAt} onEdit={setEditing} />
            <StockAlert stocks={stocks} />
          </div>
        </>
      )}

      <EditStockModal stock={editing} onClose={() => setEditing(null)} onSaved={handleSaved} />
    </div>
  );
}