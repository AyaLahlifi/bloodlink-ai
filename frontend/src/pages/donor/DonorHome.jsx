import { useEffect, useState } from "react";
import { Inbox, UserPen, WifiOff, Megaphone } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getMyEligibility } from "../../api/donor";
import { getNeeds } from "../../api/needs";

import EligibilityCard from "../../components/donor/EligibilityCard";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import NeedCard from "../../components/ui/NeedCard";
import Skeleton from "../../components/ui/Skeleton";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/auth";

function EligibilitySkeleton() {
  return (
    <Card className="space-y-4">
      <span className="sr-only">
        Chargement de votre éligibilité…
      </span>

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

function NeedsSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <span className="sr-only">
        Chargement des besoins…
      </span>

      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="flex flex-col gap-4">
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

function normalizeBloodGroup(group) {
  return String(group ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s/g, "")
    .replace("−", "-");
}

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
        if (active) {
          setEligibilityStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, [eligibilityAttempt]);

  useEffect(() => {
    if (!profileComplete) return undefined;

    let active = true;

    // Afficher tous les besoins ouverts dans la ville,
    // sans filtrer par groupe sanguin.
    getNeeds({ city })
      .then((data) => {
        if (!active) return;

        // Accepter une liste directe ou une réponse paginée.
        const needsList = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : [];

        setNeeds(needsList);
        setNeedsStatus("success");
      })
      .catch(() => {
        if (active) {
          setNeedsStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, [needsAttempt, profileComplete, city]);

  const retryEligibility = () => {
    setEligibilityStatus("loading");
    setEligibilityAttempt((n) => n + 1);
  };

  const retryNeeds = () => {
    setNeedsStatus("loading");
    setNeedsAttempt((n) => n + 1);
  };

  const handleReserve = (need) => {
    navigate(`/donneur/reserver?besoin=${need.id}`);
  };

  // Nouveau format API : reason = null signifie éligible.
  // Compatibilité avec l'ancien format : eligible = true.
  const canDonate =
    eligibilityStatus === "success" &&
    (eligibility?.reason !== undefined
      ? eligibility.reason === null
      : eligibility?.eligible === true);

  const firstName = user?.name?.split(" ")[0] ?? "";
  const groupLabel = bloodGroup.replace("-", "−");

  return (
    <main className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
          Bonjour{firstName ? `, ${firstName}` : ""}
        </h1>

        <p className="mt-2 text-ink-500">
          Votre espace donneur BloodLink.
        </p>
      </header>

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

      <section
        aria-labelledby="donor-needs-title"
        className="space-y-4"
      >
        <div>
          <h2
            id="donor-needs-title"
            className="text-2xl font-bold text-ink-900"
          >
            Besoins dans votre ville
          </h2>

          {profileComplete && (
            <p className="mt-1 text-sm text-ink-500">
              Toutes les demandes ouvertes à {city}.
              Vous pouvez les partager avec votre entourage.
            </p>
          )}
        </div>

        {!profileComplete && (
          <EmptyState
            icon={UserPen}
            title="Profil incomplet"
            description="Indiquez votre ville et votre groupe sanguin dans votre profil pour consulter les besoins."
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

        {profileComplete &&
          needsStatus === "success" &&
          needs.length === 0 && (
            <EmptyState
              icon={Inbox}
              title="Aucun besoin dans votre ville"
              description={`Aucune demande ouverte à ${city} pour le moment. Les prochains besoins apparaîtront ici.`}
            />
          )}

        {profileComplete &&
          needsStatus === "success" &&
          needs.length > 0 && (
            <Stagger className="grid gap-5 lg:grid-cols-3">
              {needs.map((need) => {
                const matchingBloodGroup =
                  normalizeBloodGroup(need.blood_group) ===
                  normalizeBloodGroup(bloodGroup);

                const canReserveThisNeed =
                  canDonate && matchingBloodGroup;

                return (
                  <StaggerItem key={need.id}>
                    <NeedCard
                      need={need}
                      canBook={canDonate}
                      onReserve={
                        canReserveThisNeed
                          ? handleReserve
                          : undefined
                      }
                    />
                  </StaggerItem>
                );
              })}
            </Stagger>
          )}
      </section>

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Megaphone className="mt-1 size-5 shrink-0 text-blood-600" />

          <div>
            <h2 className="font-semibold text-ink-900">
              Aidez à faire connaître les campagnes
            </h2>

            <p className="mt-1 text-sm text-ink-500">
              Consultez les campagnes et partagez-les avec votre entourage.
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          onClick={() => navigate("/campagnes")}
        >
          Voir les campagnes
        </Button>
      </Card>
    </main>
  );
}
