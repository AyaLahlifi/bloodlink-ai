import { useEffect, useRef, useState } from "react";
import { Droplets, RefreshCw, Sparkles, TriangleAlert, WifiOff } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "../../api/client";
import { getForecasts, refreshForecasts } from "../../api/forecasts";
import DemandForecastChart from "../../components/charts/DemandForecastChart";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Select from "../../components/ui/Select";
import Skeleton from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import StatusChip from "../../components/ui/StatusChip";
import { useAuth } from "../../context/auth";
import { formatDayTime } from "../../lib/format";

// Les 8 groupes (même liste que Register.jsx et PublishNeedForm.jsx)
const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

// « 2,5 » : nombres à la française (les prévisions ont jusqu'à 2 décimales)
const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

const groupLabel = (group) => (group ? group.replace("-", "−") : ""); // D24

/** Date ISO → millisecondes (NaN si absente ou invalide). */
const toTime = (value) => (value ? new Date(value).getTime() : Number.NaN);

// Écart maximal entre l'enregistrement des prévisions et la réponse de « Actualiser » (même calcul)
const SAME_REFRESH_WINDOW_MS = 2 * 60 * 1000;

/** Squelettes pendant le chargement. */
function ForecastsSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Chargement des prévisions…</span>
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Card key={index} className="space-y-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-4 w-32" />
          </Card>
        ))}
      </div>
      <Card className="space-y-4">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-72 w-full" />
      </Card>
    </div>
  );
}

/**
 * Prévisions IA du responsable (US11) : /responsable/previsions.
 * Lecture : GET /forecasts?blood_group= → { blood_group, generated_at, history (30 j), forecast (3 j), stock }.
 * « Actualiser les prévisions » : POST /forecasts/refresh → { source, generated_at, risks } — écrit en base,
 * jamais appelé automatiquement. Un calcul couvre les 8 groupes du centre avec une seule source.
 * GET /forecasts ne renvoie pas « source » : la mention « Prévision simplifiée » vient du dernier calcul
 * lancé depuis cette page, et n'est affichée que si les prévisions lues viennent bien de ce calcul.
 */
export default function Forecasts() {
  const { user } = useAuth();
  const centerId = user?.center_id;

  const [group, setGroup] = useState("O+");
  const [status, setStatus] = useState("loading");
  const [data, setData] = useState(null);
  const [errorText, setErrorText] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null); // réponse du dernier « Actualiser » de cette page, ou null
  const refreshLock = useRef(false); // bloque un 2e clic avant le nouveau rendu

  // Chargement du groupe choisi (lecture seule)
  useEffect(() => {
    if (!centerId) return undefined;

    let active = true;

    getForecasts({ bloodGroup: group })
      .then((response) => {
        if (!active) return;
        setData(response);
        setStatus("success");
      })
      .catch((error) => {
        if (!active) return;
        setErrorText(errorMessage(error));
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [group, attempt, centerId]);

  const reload = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // Pas de changement de groupe pendant un calcul : le rechargement concerne le groupe affiché
  const handleGroupChange = (event) => {
    if (refreshing || event.target.value === group) return;
    setStatus("loading");
    setGroup(event.target.value);
  };

  // « Actualiser les prévisions » : recalcul pour tout le centre, puis relecture du groupe affiché
  const handleRefresh = async () => {
    if (refreshLock.current) return;
    refreshLock.current = true;
    setRefreshing(true);
    try {
      const result = await refreshForecasts();
      setLastRefresh(result);
      const risks = Array.isArray(result?.risks) ? result.risks : [];
      toast.success(
        risks.length > 0
          ? `Prévisions mises à jour. Risque de pénurie : ${risks.map(groupLabel).join(", ")}.`
          : "Prévisions mises à jour. Aucun risque de pénurie détecté.",
      );
      reload();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      refreshLock.current = false;
      setRefreshing(false);
    }
  };

  const loaded = status === "success" && data !== null;
  const history = Array.isArray(data?.history) ? data.history : [];
  const forecast = Array.isArray(data?.forecast) ? data.forecast : [];
  const stock = data?.stock ?? null;
  const shownGroup = groupLabel(data?.blood_group ?? group);
  const predictedTotal = forecast.reduce((sum, point) => sum + (Number(point.predicted) || 0), 0);

  // Affiché seulement si les prévisions lues viennent bien de ce calcul : dates valides, et enregistrées
  // juste avant la réponse de « Actualiser ». Sinon (null, plus récentes, trop anciennes) : rien n'est affirmé.
  const refreshTime = toTime(lastRefresh?.generated_at);
  const dataTime = toTime(data?.generated_at);
  const refreshIsCurrent =
    lastRefresh !== null &&
    Number.isFinite(dataTime) &&
    Number.isFinite(refreshTime) &&
    dataTime <= refreshTime &&
    refreshTime - dataTime <= SAME_REFRESH_WINDOW_MS;
  const showFallback = refreshIsCurrent && lastRefresh.source === "moyenne_mobile";
  const risks = refreshIsCurrent && Array.isArray(lastRefresh.risks) ? lastRefresh.risks : [];
  const refreshLabel = lastRefresh ? formatDayTime(lastRefresh.generated_at) : "";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Prévisions IA</h1>
          <p className="mt-2 text-ink-500">
            {user?.center?.name
              ? `${user.center.name} · Anticipez la demande des 3 prochains jours.`
              : "Anticipez la demande des 3 prochains jours."}
          </p>
        </div>

        {centerId && (
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <Button icon={RefreshCw} onClick={handleRefresh} disabled={refreshing}>
              {refreshing ? "Calcul en cours…" : "Actualiser les prévisions"}
            </Button>
            <p className="text-xs text-ink-500">
              Recalcule les 8 groupes du centre (jusqu'à 30 secondes).
            </p>
          </div>
        )}
      </header>

      {!centerId && (
        <EmptyState
          icon={WifiOff}
          title="Aucun centre rattaché"
          description="Votre compte n'est rattaché à aucun centre : les prévisions ne peuvent pas être affichées."
        />
      )}

      {centerId && (
        <>
          {/* Choix du groupe (bloqué pendant un calcul) */}
          <Select
            label="Groupe sanguin"
            options={BLOOD_GROUPS}
            value={group}
            onChange={handleGroupChange}
            disabled={refreshing}
            className="max-w-xs"
          />

          {/* Résultat du dernier calcul lancé depuis cette page : il concerne tous les groupes du centre */}
          {showFallback && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-card border border-line bg-warn-50 px-4 py-3 text-sm text-warn-700"
            >
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Calcul du {refreshLabel} (tous les groupes du centre) : prévision simplifiée (service IA
              indisponible), basée sur la moyenne des 7 derniers jours.
            </p>
          )}
          {risks.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 rounded-card border border-line bg-blood-50 px-4 py-3 text-sm text-blood-600">
              <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
              Calcul du {refreshLabel} : risque de pénurie pour {risks.map(groupLabel).join(", ")}.
              <Link
                to="/responsable/stocks#publier-demande"
                className="rounded font-semibold underline hover:text-blood-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600"
              >
                Publier une demande
              </Link>
            </p>
          )}

          {status === "loading" && <ForecastsSkeleton />}

          {status === "error" && (
            <EmptyState
              icon={WifiOff}
              title="Impossible de charger les prévisions"
              description={errorText || "Le service ne répond pas pour le moment. Réessayez dans quelques instants."}
              actionLabel="Réessayer"
              onAction={reload}
            />
          )}

          {loaded && (
            <>
              <section aria-label={`Indicateurs ${shownGroup}`} className="grid gap-4 sm:grid-cols-3">
                <StatCard
                  label={`Stock actuel ${shownGroup}`}
                  value={stock ? stock.quantity : "—"}
                  icon={Droplets}
                  alert={stock ? stock.level !== "suffisant" : false}
                  caption={
                    stock ? (
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <StatusChip status={stock.level} />
                        Seuil : {stock.threshold} {stock.threshold > 1 ? "poches" : "poche"}
                      </span>
                    ) : (
                      "Aucun stock enregistré pour ce groupe"
                    )
                  }
                />
                <StatCard
                  label="Demande prévue (3 jours)"
                  value={forecast.length > 0 ? NUMBER_FORMAT.format(predictedTotal) : "—"}
                  icon={Sparkles}
                  caption={forecast.length > 0 ? "poches au total" : "Aucune prévision calculée"}
                />
                <StatCard
                  label="Dernier calcul"
                  value={data.generated_at ? formatDayTime(data.generated_at) : "—"}
                  icon={RefreshCw}
                  caption={data.generated_at ? "prévisions enregistrées" : "Jamais calculé pour ce groupe"}
                />
              </section>

              <Card as="section" aria-labelledby="forecast-chart-title" className="space-y-5">
                <div>
                  <h2 id="forecast-chart-title" className="text-lg font-semibold text-ink-900">
                    Demande {shownGroup}
                  </h2>
                  <p className="mt-1 text-sm text-ink-500">
                    Poches demandées sur les 30 derniers jours
                    {forecast.length > 0 ? " et prévisions à 3 jours" : ""}.
                  </p>
                </div>

                {forecast.length === 0 && (
                  <p className="rounded-lg bg-page px-3 py-2 text-sm text-ink-500">
                    Aucune prévision n'a encore été calculée pour ce groupe. Cliquez sur « Actualiser les
                    prévisions » pour lancer le calcul.
                  </p>
                )}

                <DemandForecastChart
                  history={history}
                  forecast={forecast}
                  label={`Poches ${shownGroup} demandées`}
                  className="h-72"
                />
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}