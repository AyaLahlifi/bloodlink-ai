import { useEffect, useState } from "react";
import { Inbox, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getNeeds } from "../../api/needs";
import { getMyEligibility } from "../../api/donor";
import { useAuth } from "../../context/auth";
import { ROLES } from "../../lib/roles";

import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import NeedCard from "../../components/ui/NeedCard";
import Skeleton from "../../components/ui/Skeleton";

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

export default function Needs() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isDonor = user?.role === ROLES.donor;

  const [needs, setNeeds] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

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

        setNeeds(needsList);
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
    setAttempt((value) => value + 1);
  };

  let onReserve;

  if (!user) {
    onReserve = () => navigate("/login");
  } else if (isDonor && canBook) {
    onReserve = (need) =>
      navigate(`/donneur/reserver?besoin=${need.id}`);
  }

  return (
    <main className="min-h-[60vh] px-5 py-10 lg:px-18">
      <div className="mb-7">
        <h1 className="text-3xl font-bold text-ink-900">
          Tous les besoins en sang
        </h1>

        <p className="mt-2 text-sm text-ink-500">
          Découvrez les besoins publiés par les centres de votre région.
        </p>

        {status === "success" && (
          <p className="mt-3 text-sm font-medium text-ink-600">
            {needs.length}{" "}
            {needs.length > 1
              ? "besoins disponibles"
              : "besoin disponible"}
          </p>
        )}
      </div>

      {status === "loading" && (
        <div
          role="status"
          className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          <span className="sr-only">
            Chargement des besoins...
          </span>

          {Array.from({ length: 6 }, (_, index) => (
            <NeedCardSkeleton key={index} />
          ))}
        </div>
      )}

      {status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les besoins"
          description="Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {status === "success" && needs.length === 0 && (
        <EmptyState
          icon={Inbox}
          title="Aucun besoin disponible"
          description="Les centres publieront ici leurs prochains besoins en sang."
        />
      )}

      {status === "success" && needs.length > 0 && (
        <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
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
    </main>
  );
}
