
import { Link } from "react-router-dom";
import DemandForecastChart from "../charts/DemandForecastChart";
import Card from "../ui/Card";

const groupLabel = (group) =>
  group ? group.replace("-", "−") : "";

/**
 * Graphique « Évolution de la demande » du tableau de bord.
 * Affiche l'historique et les prévisions IA si elles sont disponibles.
 */
const DemandChart = ({ series }) => {
  const history = Array.isArray(series?.history) ? series.history : [];
  const forecast = Array.isArray(series?.forecast) ? series.forecast : [];
  const bloodGroup = groupLabel(series?.blood_group);

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-900">
            Évolution de la demande
          </h2>

          <Link
            to="/responsable/previsions"
            className="shrink-0 text-sm font-medium text-blood-600 hover:underline"
          >
            Voir tous →
          </Link>
        </div>

        <p className="mt-1 text-sm text-ink-500">
          {forecast.length > 0
            ? "Historique et prévisions à 3 jours"
            : "Historique des demandes"}
          {bloodGroup && ` pour le groupe ${bloodGroup}`}
        </p>
      </div>

      <DemandForecastChart
        history={history}
        forecast={forecast}
        label={`Poches ${bloodGroup} demandées`}
      />
    </Card>
  );
};

export default DemandChart;
