import { useEffect, useState } from "react";
import { Inbox, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getNeeds } from "../../api/needs";
import ManagerTabs from "../../components/manager/ManagerTabs";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import CloseNeedModal from "../../components/needs/CloseNeedModal";
import NeedRequestCard from "../../components/needs/NeedRequestCard";
import NeedTable from "../../components/needs/NeedTable";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useAuth } from "../../context/auth";

/** Squelettes pendant le chargement : tableau en desktop, cartes en mobile. */
function RequestsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Chargement des demandes…</span>

      <Card className=" hidden space-y-5 lg:block">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-56" />
        </div>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="flex items-center gap-8">
            <Skeleton rounded="rounded-full" className="h-8 w-14" />
            <Skeleton className="h-6 w-8" />
            <Skeleton rounded="rounded-full" className="h-6 w-20" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-8" />
            <Skeleton rounded="rounded-full" className="h-6 w-20" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </Card>

      <div className="space-y-4 lg:hidden">
        {Array.from({ length: 2 }, (_, index) => (
          <Card key={index} className=" space-y-4">
            <div className="flex justify-between">
              <Skeleton rounded="rounded-full" className="h-8 w-14" />
              <Skeleton rounded="rounded-full" className="h-7 w-20" />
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
 * Demandes urgentes du centre (US4, D36 à D43). Pas de maquette : présentation alignée sur Stocks.
 * Affiche uniquement ce que renvoie GET /needs?center_id= (ouvertes et non expirées, triées par Laravel).
 * Pas de formulaire ici : la publication se fait depuis la page Stocks (D34).
 */
export default function Requests() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const centerId = user?.center_id;

  const [status, setStatus] = useState("loading");
  const [needs, setNeeds] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [closing, setClosing] = useState(null); // demande en cours de clôture, ou null

  useEffect(() => {
    // Sans centre, on n'appelle pas l'API : sinon GET /needs renverrait les demandes de tous les centres
    if (!centerId) return undefined;

    let active = true;

    getNeeds({ center_id: centerId })
      .then((data) => {
        if (!active) return;
        setNeeds(data);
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

  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // D42 : la demande clôturée n'est plus « ouverte » → on la retire, sans recharger
  const handleClosed = (updated) => {
    setNeeds((previous) =>
      updated.status === "ouverte"
        ? previous.map((need) => (need.id === updated.id ? updated : need))
        : previous.filter((need) => need.id !== updated.id),
    );
  };

  const loaded = status === "success";
  const countLabel =
    needs.length > 1 ? `${needs.length} demandes en cours` : `${needs.length} demande en cours`;
  const mobileSubtitle = [user?.center?.name, loaded ? countLabel : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Demandes urgentes</h1>
        <p className="mt-2 text-ink-500">
          <span className="hidden lg:inline">Suivez les demandes publiées par votre centre.</span>
          <span className="lg:hidden">{mobileSubtitle}</span>
        </p>
      </header>

      <ManagerTabs />

      {!centerId && (
        <EmptyState
          icon={WifiOff}
          title="Aucun centre rattaché"
          description="Votre compte n'est rattaché à aucun centre : les demandes ne peuvent pas être affichées."
        />
      )}

      {centerId && status === "loading" && <RequestsSkeleton />}

      {centerId && status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les demandes"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {centerId && loaded && needs.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="Aucune demande en cours"
          description="Publiez une demande depuis la page Stocks pour mobiliser les donneurs."
          actionLabel="Publier une demande"
          onAction={() => navigate("/responsable/stocks#publier-demande")}
        />
      )}

      {centerId && loaded && needs.length > 0 && (
        <>
          {/* Mobile : cartes empilées (D39) */}
          <Stagger className="space-y-4 lg:hidden">
            {needs.map((need) => (
              <StaggerItem key={need.id}>
                <NeedRequestCard need={need} onCloseNeed={setClosing} />
              </StaggerItem>
            ))}
          </Stagger>

          {/* Desktop : tableau dans une Card (D38) */}
          <div className="hidden lg:block">
            <NeedTable needs={needs} syncedAt={syncedAt} onCloseNeed={setClosing} />
          </div>
        </>
      )}

      <CloseNeedModal
        need={closing}
        onClose={() => setClosing(null)}
        onClosed={handleClosed}
        onConflict={retry}
      />
    </div>
  );
}