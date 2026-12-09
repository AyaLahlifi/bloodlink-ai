
import { useEffect, useState } from "react";
import { Inbox, UserPen, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getMyEligibility } from "../../api/donor";
import { getNeeds } from "../../api/needs";
import EligibilityCard from "../../components/donor/EligibilityCard";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import NeedCard from "../../components/ui/NeedCard";
import Skeleton from "../../components/ui/Skeleton";
import { useAuth } from "../../context/auth";

/** Squelette de la carte d'éligibilité. */
function EligibilitySkeleton() {
  return (
    <Card className=" space-y-4">
      <span className="sr-only">Chargement de votre éligibilité…</span>
      <div className="flex items-center gap-4">
        <Skeleton rounded="rounded-full" className="size-12" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-6 w-56" />
        </div>
      </div>
      <Skeleton className="h-4 w-40" />
    </Card>
  );
}

/** Squelettes des cartes besoins. */
function NeedsSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <span className="sr-only">Chargement des besoins…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className=" flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <Skeleton rounded="rounded-full" className="size-14" />
            <Skeleton rounded="rounded-full" className="h-6 w-20" />
          </div>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-24" />
        </Card>
      ))}
    </div>
  );
}

/**
 * Accueil du donneur.
 * Éligibilité : GET /my/eligibility.
 * Besoins : GET /needs filtré par ville et groupe sanguin.
 * « Réserver » ouvre /donneur/reserver?besoin=ID (US6) : créneaux du centre de la demande,
 * jusqu'à sa date limite.
 */
export default function DonorHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const city = user?.city ?? "";
  const bloodGroup = user?.donor_profile?.blood_group ?? "";
  const profileComplete = Boolean(city) && Boolean(bloodGroup);

  const [eligibilityStatus, setEligibilityStatus] = useState("loading");
  const [eligibility, setEligibility] = useState(null);
  const [eligibilityAttempt, setEligibilityAttempt] = useState(0);

  const [needsStatus, setNeedsStatus] = useState("loading");
  const [needs, setNeeds] = useState([]);
  const [needsAttempt, setNeedsAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getMyEligibility()
      .then((data) => {
        if (!active) return;
        setEligibility(data);
        setEligibilityStatus("success");
      })
      .catch(() => {
        if (active) setEligibilityStatus("error");
      });

    return () => {
      active = false;
    };
  }, [eligibilityAttempt]);

  useEffect(() => {
    if (!profileComplete) return undefined;

    let active = true;

    getNeeds({ city, blood_group: bloodGroup })
      .then((data) => {
        if (!active) return;
        setNeeds(data);
        setNeedsStatus("success");
      })
      .catch(() => {
        if (active) setNeedsStatus("error");
      });

    return () => {
      active = false;
    };
  }, [needsAttempt, profileComplete, city, bloodGroup]);

  const retryEligibility = () => {
    setEligibilityStatus("loading");
    setEligibilityAttempt((n) => n + 1);
  };

  const retryNeeds = () => {
    setNeedsStatus("loading");
    setNeedsAttempt((n) => n + 1);
  };

  // Besoin compatible → réservation liée à cette demande (BookAppointment lit ?besoin=ID)
  const handleReserve = (need) => {
    navigate(`/donneur/reserver?besoin=${need.id}`);
  };

  const firstName = user?.name?.split(" ")[0] ?? "";
  const groupLabel = bloodGroup.replace("-", "−");

  return (
    <main className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
          Bonjour{firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="mt-2 text-ink-500">Votre espace donneur BloodLink.</p>
      </header>

      {/* 1. Éligibilité */}
      <section aria-label="Éligibilité" className="max-w-2xl">
        {eligibilityStatus === "loading" && (
          <div role="status">
            <EligibilitySkeleton />
          </div>
        )}

        {eligibilityStatus === "error" && (
          <EmptyState
            icon={WifiOff}
            title="Éligibilité indisponible"
            description="Impossible de récupérer votre éligibilité pour le moment. Réessayez dans quelques instants."
            actionLabel="Réessayer"
            onAction={retryEligibility}
          />
        )}

        {eligibilityStatus === "success" && (
          <EligibilityCard eligibility={eligibility} />
        )}
      </section>

      {/* 2. Besoins compatibles */}
      <section aria-labelledby="donor-needs-title" className="space-y-4">
        <div>
          <h2 id="donor-needs-title" className="text-2xl font-bold text-ink-900">
            Besoins dans votre ville
          </h2>

          {profileComplete && (
            <p className="mt-1 text-sm text-ink-500">
              Demandes ouvertes pour le groupe {groupLabel} à {city}.
            </p>
          )}
        </div>

        {!profileComplete && (
          <EmptyState
            icon={UserPen}
            title="Profil incomplet"
            description="Indiquez votre ville et votre groupe sanguin dans votre profil pour voir les besoins qui vous correspondent."
          />
        )}

        {profileComplete && needsStatus === "loading" && (
          <div role="status">
            <NeedsSkeleton />
          </div>
        )}

        {profileComplete && needsStatus === "error" && (
          <EmptyState
            icon={WifiOff}
            title="Impossible de charger les besoins"
            description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
            actionLabel="Réessayer"
            onAction={retryNeeds}
          />
        )}

        {profileComplete && needsStatus === "success" && needs.length === 0 && (
          <EmptyState
            icon={Inbox}
            title="Aucun besoin pour votre groupe en ce moment"
            description={`Aucune demande ouverte pour le groupe ${groupLabel} à ${city}. Les centres publieront ici leurs prochains besoins.`}
          />
        )}

        {profileComplete && needsStatus === "success" && needs.length > 0 && (
          <Stagger className="grid gap-5 lg:grid-cols-3">
            {needs.map((need) => (
              <StaggerItem key={need.id}>
                <NeedCard need={need} onReserve={handleReserve} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>
    </main>
  );
}
