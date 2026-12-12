import { useEffect, useState } from "react";
import { Building2, CalendarPlus, Droplet, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getMyDonations } from "../../api/donations";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import BloodGroupPill from "../../components/ui/BloodGroupPill";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";

// « samedi 12 décembre 2026 »
const LONG_DATE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * « AAAA-MM-JJ » → date en français, lue en HEURE LOCALE (jamais new Date("AAAA-MM-JJ"), qui passe par l'UTC).
 * Une date absente ou mal formée est affichée telle quelle.
 */
function formatDonationDate(value) {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return value || "Date inconnue";

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return value;
  }

  const text = LONG_DATE.format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Squelettes pendant le chargement. */
function DonationsSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Chargement de vos dons…</span>
      {Array.from({ length: 2 }, (_, index) => (
        <Card key={index} className="flex items-start gap-4">
          <Skeleton className="size-12 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-6 w-16" />
        </Card>
      ))}
    </div>
  );
}

/**
 * Mes dons (US10) : /donneur/dons.
 * Données : GET /my/donations → [{ id, blood_group, volume_ml, status, donated_at: "AAAA-MM-JJ",
 *   appointment_id, center: { id, name, city } }], déjà trié par Laravel du plus récent au plus ancien
 *   (l'ordre reçu est gardé). Nombre de dons = longueur de la liste. Le statut (« valide ») n'est pas affiché (D3).
 */
export default function MyDonations() {
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading");
  const [donations, setDonations] = useState([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getMyDonations()
      .then((data) => {
        if (!active) return;
        setDonations(Array.isArray(data) ? data : []);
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

  const loaded = status === "success";
  const count = donations.length;

  return (
    <main className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Mes dons</h1>
        <p className="mt-2 text-ink-500">
          L'historique de vos dons de sang enregistrés par les centres.
        </p>
        {loaded && count > 0 && (
          <p className="mt-3 text-sm font-semibold text-blood-600" aria-live="polite">
            {count > 1 ? `${count} dons enregistrés` : "1 don enregistré"}
          </p>
        )}
      </header>

      {status === "loading" && <DonationsSkeleton />}

      {status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger vos dons"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {loaded && count === 0 && (
        <EmptyState
          icon={CalendarPlus}
          title="Vous n'avez pas encore de don enregistré"
          description="Vos dons apparaîtront ici après votre passage dans un centre."
          actionLabel="Réserver un créneau"
          onAction={() => navigate("/donneur/reserver")}
        />
      )}

      {loaded && count > 0 && (
        <section aria-label="Historique des dons">
          <Stagger className="space-y-4">
            {donations.map((donation) => (
              <StaggerItem key={donation.id}>
                <Card
                  as="article"
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-4">
                    <span
                      aria-hidden="true"
                      className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-blood-50 text-blood-600"
                    >
                      <Droplet className="size-5" />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <h2 className="font-semibold text-ink-900">
                        {formatDonationDate(donation.donated_at)}
                      </h2>
                      {donation.center && (
                        <p className="flex items-center gap-1.5 text-sm text-ink-500">
                          <Building2 size={14} aria-hidden="true" className="shrink-0" />
                          {donation.center.name}
                          {donation.center.city ? ` · ${donation.center.city}` : ""}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:shrink-0">
                    {donation.blood_group && <BloodGroupPill group={donation.blood_group} />}
                    {typeof donation.volume_ml === "number" && (
                      <span className="text-sm font-semibold text-ink-900">
                        {donation.volume_ml} ml
                      </span>
                    )}
                  </div>
                </Card>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}
    </main>
  );
}