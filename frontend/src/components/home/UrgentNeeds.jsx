
import { useEffect, useState } from "react";
import { ArrowRight, Inbox, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getNeeds } from "../../api/needs";
import { useAuth } from "../../context/auth";
import { ROLES } from "../../lib/roles";
import Stagger, { StaggerItem } from "../motion/Stagger";
import Card from "../ui/Card";
import EmptyState from "../ui/EmptyState";
import NeedCard from "../ui/NeedCard";
import Skeleton from "../ui/Skeleton";

const MAX_NEEDS = 3;

function NeedCardSkeleton() {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <Skeleton rounded="rounded-full" className="size-14" />
        <Skeleton rounded="rounded-full" className="h-6 w-20" />
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-9 w-24" />
      </div>
    </Card>
  );
}

export default function UrgentNeeds() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [needs, setNeeds] = useState([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getNeeds()
      .then((data) => {
        if (!active) return;
        setNeeds(data.slice(0, MAX_NEEDS));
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

  // « Réserver » : visiteur → connexion ; donneur → réservation liée à ce besoin (US6, D73) ;
  // autres rôles → pas de bouton (onReserve non défini, comportement inchangé).
  let onReserve;
  if (!user) onReserve = () => navigate("/login");
  else if (user.role === ROLES.donor) {
    onReserve = (need) => navigate(`/donneur/reserver?besoin=${need.id}`);
  }

  return (
    <section
      id="besoins"
      aria-labelledby="besoins-titre"
      className="scroll-mt-6 px-5 pb-9 lg:px-18"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2
            id="besoins-titre"
            className="text-[26px] leading-tight font-bold text-ink-900"
          >
            Ils ont besoin de vous, maintenant.
          </h2>
          <p className="mt-2 text-[13px] text-ink-500">
            <span className="lg:hidden">
              Des besoins vérifiés, près de chez vous.
            </span>
            <span className="hidden lg:inline">
              Des besoins vérifiés, publiés par les centres de votre région.
            </span>
          </p>
        </div>

        <span className="hidden shrink-0 items-center gap-2 text-[13px] font-semibold text-blood-600 lg:inline-flex">
          Tous les besoins
          <ArrowRight size={16} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-4">
        {status === "loading" && (
          <div role="status" className="grid gap-5 lg:grid-cols-3">
            <span className="sr-only">Chargement des besoins…</span>
            {Array.from({ length: MAX_NEEDS }, (_, index) => (
              <NeedCardSkeleton key={index} />
            ))}
          </div>
        )}

        {status === "error" && (
          <EmptyState
            icon={WifiOff}
            title="Impossible de charger les besoins"
            description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
            actionLabel="Réessayer"
            onAction={retry}
          />
        )}

        {status === "success" && needs.length === 0 && (
          <EmptyState
            icon={Inbox}
            title="Aucun besoin urgent pour le moment"
            description="Les centres publieront ici leurs prochains besoins en sang."
          />
        )}

        {status === "success" && needs.length > 0 && (
          <Stagger className="grid gap-5 lg:grid-cols-3">
            {needs.map((need) => (
              <StaggerItem key={need.id}>
                <NeedCard need={need} onReserve={onReserve} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </div>
    </section>
  );
}
