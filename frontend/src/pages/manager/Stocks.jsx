
import { useEffect, useRef, useState } from "react";
import { Droplet, Plus, WifiOff } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useLocation, useNavigate } from "react-router-dom";
import { getStocks } from "../../api/stocks";
import ManagerTabs from "../../components/manager/ManagerTabs";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import PublishNeedForm from "../../components/needs/PublishNeedForm";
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
 * Gestion des stocks du centre (US3, maquettes 5 et 6) + publication d'une demande (US4).
 * Les données et les statuts (level) viennent de GET /stocks et ne sont jamais recalculés.
 * Même modèle que UrgentNeeds : chargement → erreur (Réessayer) / vide / succès.
 * Le formulaire « Publier une demande » est rendu une seule fois :
 * colonne de droite à partir de xl, sous les cartes avant (D34 : bouton « + » pour y aller).
 */
export default function Stocks() {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const publishRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  // N4 : récupérer la suggestion IA une seule fois, avant de nettoyer l'historique.
  const [initialNeed] = useState(
    () => location.state?.fromSuggestion ?? null,
  );

  // N4 : éviter de pré-remplir à nouveau le formulaire après un Refresh.
  useEffect(() => {
    if (!location.state?.fromSuggestion) return;

    navigate(`${location.pathname}${location.hash}`, {
      replace: true,
      state: null,
    });
  }, [location.pathname, location.hash, location.state, navigate]);

  const [status, setStatus] = useState("loading");
  const [stocks, setStocks] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    let active = true;

    getStocks()
      .then((data) => {
        if (!active) return;
        setStocks(data);
        setSyncedAt(new Date());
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

  const handleSaved = (updated) => {
    setStocks((previous) =>
      previous.map((stock) => (stock.id === updated.id ? updated : stock)),
    );
  };

  // D34 : bouton « + » → formulaire et focus sur « Groupe »
  const goToPublishForm = () => {
    const section = publishRef.current;
    if (!section) return;

    section.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    section.querySelector("select")?.focus({ preventScroll: true });
  };

  // D43 : attendre la fin du chargement avant le défilement vers le formulaire
  const hashHandled = useRef(false);

  useEffect(() => {
    if (
      hashHandled.current ||
      location.hash !== "#publier-demande" ||
      status === "loading"
    ) {
      return;
    }

    const section = publishRef.current;
    if (!section) return;

    hashHandled.current = true;

    section.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    section.querySelector("select")?.focus({ preventScroll: true });
  }, [location.hash, status, reduceMotion]);

  const loaded = status === "success";

  const mobileSubtitle = [
    user?.center?.name,
    loaded ? `${stocks.length} groupes suivis` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
          Gestion des stocks
        </h1>
        <p className="mt-2 text-ink-500">
          <span className="hidden lg:inline">
            Suivez les réserves et mobilisez les donneurs en temps utile.
          </span>
          <span className="lg:hidden">{mobileSubtitle}</span>
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start">
        <div className="min-w-0 space-y-6">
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

              <div className="hidden space-y-6 lg:block">
                <StockTable
                  stocks={stocks}
                  syncedAt={syncedAt}
                  onEdit={setEditing}
                />
                <StockAlert stocks={stocks} />
              </div>
            </>
          )}
        </div>

        <div
          ref={publishRef}
          id="publier-demande"
          className="scroll-mt-6"
        >
          <PublishNeedForm
            initialNeed={initialNeed}
            defaultCity={user?.center?.city ?? ""}
          />
        </div>
      </div>

      <EditStockModal
        stock={editing}
        onClose={() => setEditing(null)}
        onSaved={handleSaved}
      />

      <button
        type="button"
        onClick={goToPublishForm}
        aria-label="Publier une demande"
        className="fixed right-5 bottom-24 z-20 flex size-14 items-center justify-center rounded-full bg-blood-600 text-white shadow-lg shadow-blood-600/30 hover:bg-blood-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 lg:bottom-8 xl:hidden"
      >
        <Plus aria-hidden="true" className="size-6" />
      </button>
    </div>
  );
}
