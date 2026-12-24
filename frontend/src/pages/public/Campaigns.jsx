import { useEffect, useState } from "react";
import { CalendarX, HeartHandshake, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getCampaigns } from "../../api/campaigns";
import CampaignCard from "../../components/campaigns/CampaignCard";
import FadeIn from "../../components/motion/FadeIn";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useAuth } from "../../context/auth";
import { ROLES } from "../../lib/roles";

/** « AAAA-MM-JJ » en heure locale (jamais toISOString(), qui passerait en UTC). */
function todayParam(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** T7 : page de réservation filtrée sur une campagne. */
const bookingUrl = (campaign) => `/donneur/reserver?campagne=${campaign.id}`;

/** Squelettes pendant le chargement. */
function CampaignsSkeleton() {
  return (
    <div role="status" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Chargement des campagnes…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="size-14" />
            <Skeleton rounded="rounded-full" className="h-6 w-20" />
          </div>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-full" />
        </Card>
      ))}
    </div>
  );
}

/**
 * Campagnes de collecte (page publique) : /campagnes.
 * Données : GET /campaigns (route publique, campagnes en cours ou à venir). Aucune donnée inventée :
 * si l'API ne répond pas, la page affiche l'état d'erreur.
 * « Participer » (T7) :
 * - visiteur → connexion, avec retour prévu vers les créneaux de la campagne (state.from, lu par Login) ;
 *   si le compte connecté n'est pas un donneur, ProtectedRoute le renvoie vers son propre espace ;
 * - donneur → réservation d'un créneau de la campagne (/donneur/reserver?campagne=ID) ;
 * - autres rôles → pas de bouton.
 */
export default function Campaigns() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading");
  const [campaigns, setCampaigns] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [today] = useState(() => todayParam(new Date())); // une seule fois : badge « En cours » / « À venir »

  // Arrivée depuis le pied de page : on commence en haut de la page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let active = true;

    getCampaigns()
      .then((data) => {
        if (!active) return;
        setCampaigns(Array.isArray(data) ? data : []);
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

  let onParticipate;
  if (!user) {
    onParticipate = (campaign) => navigate("/login", { state: { from: bookingUrl(campaign) } });
  } else if (user.role === ROLES.donor) {
    onParticipate = (campaign) => navigate(bookingUrl(campaign));
  }

  return (
    <main>
      {/* Hero */}
      <section aria-labelledby="campaigns-title" className="px-5 pt-7 pb-10 lg:px-18 lg:pt-10">
        <FadeIn className="max-w-2xl">
          <p className="flex items-center gap-2 text-[11px] font-bold text-blood-600 uppercase">
            <HeartHandshake size={16} aria-hidden="true" className="hidden lg:block" />
            Campagnes de don
          </p>
          <h1
            id="campaigns-title"
            className="mt-5 text-[32px] leading-[1.125] font-bold text-ink-900 lg:text-5xl"
          >
            Les collectes de sang organisées par les centres.
          </h1>
          <p className="mt-6 text-base text-ink-500">
            Retrouvez les campagnes en cours et à venir : leur lieu, leurs dates et le centre qui les
            organise. Connectez-vous avec un compte donneur pour réserver un créneau.
          </p>
        </FadeIn>
      </section>

      {/* Liste */}
      <section aria-label="Liste des campagnes" className="px-5 pb-16 lg:px-18">
        {status === "loading" && <CampaignsSkeleton />}

        {status === "error" && (
          <EmptyState
            icon={WifiOff}
            title="Impossible de charger les campagnes"
            description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
            actionLabel="Réessayer"
            onAction={retry}
          />
        )}

        {status === "success" && campaigns.length === 0 && (
          <EmptyState
            icon={CalendarX}
            title="Aucune campagne programmée pour le moment"
            description="Les centres publieront ici leurs prochaines collectes."
          />
        )}

        {status === "success" && campaigns.length > 0 && (
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((campaign) => (
              <StaggerItem key={campaign.id} className="h-full">
                <CampaignCard campaign={campaign} today={today} onParticipate={onParticipate} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>
    </main>
  );
}