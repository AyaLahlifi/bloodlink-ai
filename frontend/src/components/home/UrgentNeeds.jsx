import { useEffect, useState } from "react";
import { ArrowRight, Inbox, WifiOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { getNeeds } from "../../api/needs";
import { getMyEligibility } from "../../api/donor";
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

  const isDonor = user?.role === ROLES.donor;

  const [status, setStatus] = useState("loading");
  const [needs, setNeeds] = useState([]);
  const [attempt, setAttempt] = useState(0);

  // Pour un donneur, le bouton reste masqué jusqu'à confirmation
  // de son éligibilité. Pour les visiteurs, le comportement reste inchangé.
  const [canBook, setCanBook] = useState(!isDonor);

  useEffect(() => {
    let active = true;

    getNeeds()
      .then((data) => {
        if (!active) return;

        const needsList = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : [];

        setNeeds(needsList.slice(0, MAX_NEEDS));
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (!isDonor) {
      setCanBook(true);
      return undefined;
    }

    let active = true;

    // Bloquer la réservation pendant la vérification.
    setCanBook(false);

    getMyEligibility()
      .then((data) => {
        if (!active) return;

        const eligible =
          data?.reason !== undefined
            ? data.reason === null
            : data?.eligible === true;

        setCanBook(eligible);
      })
      .catch(() => {
        // En cas d'erreur, ne pas autoriser la réservation.
        if (active) setCanBook(false);
      });

    return () => {
      active = false;
    };
  }, [isDonor]);

  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // Visiteur : redirection vers la connexion.
  // Donneur : réservation uniquement s'il est éligible.
  // Autres rôles : aucun bouton de réservation.
  let onReserve;

  if (!user) {
    onReserve = () => navigate("/login");
  } else if (isDonor && canBook) {
    onReserve = (need) =>
      navigate(`/donneur/reserver?besoin=${need.id}`);
  }

  return (
    <section
      id="besoins"
      aria-labelledby="besoins-titre"
      className="scroll-mt-6 px-5 pb-9 lg:px-18"
    >
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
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

        <Link
          to="/besoins"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg text-[13px] font-semibold text-blood-600 hover:text-blood-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600"
        >
          Tous les besoins
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4">
        {status === "loading" && (
          <div role="status" className="grid gap-5 lg:grid-cols-3">
            <span className="sr-only">
              Chargement des besoins…
            </span>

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
                <NeedCard
                  need={need}
                  canBook={!isDonor || canBook}
                  onReserve={onReserve}
                />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </div>
    </section>
  );
}
