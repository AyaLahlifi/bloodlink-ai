import { useId } from "react";
import { useReducedMotion } from "motion/react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Couleurs du design system (variables de index.css, comme StockByGroupChart)
const COLOR_BAR = "var(--color-blood-600)";
const COLOR_GRID = "var(--color-line)";
const COLOR_TEXT = "var(--color-ink-500)";

// « 2,5 » : nombres à la française (les prévisions ont jusqu'à 2 décimales)
const NUMBER_FORMAT = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

/** « 2026-12-05 » (date simple renvoyée par Laravel) → « 05/12 », sans passer par un fuseau horaire. */
function dayLabel(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  return match ? `${match[3]}/${match[2]}` : "—";
}

/** Nombre ou 0 (protège contre une valeur absente). */
function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** « 1 poche », « 2,5 poches » (infobulle). */
function bagsLabel(value) {
  const number = toNumber(value);
  return `${NUMBER_FORMAT.format(number)} ${number > 1 ? "poches" : "poche"}`;
}

/**
 * Graphique « historique + prévision IA » (US7 Dashboard, US11 page Prévisions).
 * Ne contient ni carte ni titre : c'est le composant parent qui les affiche.
 * - history : [{ date: "AAAA-MM-JJ", quantity }] → barres pleines
 * - forecast : [{ date: "AAAA-MM-JJ", predicted }] → barres hachurées (« Prévision IA »)
 * - label : ce qui est mesuré, pour les lecteurs d'écran (ex. « Poches O+ demandées »)
 * - className : hauteur du graphique (par défaut « h-64 »)
 * Au survol, l'infobulle indique le jour et le nombre de poches (historique ou prévision).
 * Les deux listes viennent telles quelles de Laravel (GET /dashboard ou GET /forecasts).
 */
export default function DemandForecastChart({
  history = [],
  forecast = [],
  label = "Poches demandées",
  className = "h-64",
}) {
  const reduceMotion = useReducedMotion();
  // Identifiant unique du motif hachuré (sans « : », qui casserait url(#…))
  const patternId = `forecast-hatch-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const pastDays = Array.isArray(history) ? history : [];
  const nextDays = Array.isArray(forecast) ? forecast : [];

  // Une ligne par jour : soit « history », soit « forecast » (l'autre vaut null)
  const data = [
    ...pastDays.map((point) => ({
      day: dayLabel(point.date),
      history: toNumber(point.quantity),
      forecast: null,
    })),
    ...nextDays.map((point) => ({
      day: dayLabel(point.date),
      history: null,
      forecast: toNumber(point.predicted),
    })),
  ];

  if (data.length === 0) {
    return <p className="text-sm text-ink-500">Aucune donnée disponible pour le moment.</p>;
  }

  // Résumé lisible par les lecteurs d'écran
  const summary = [
    pastDays.length > 0 &&
      `historique : ${pastDays.map((point) => `${dayLabel(point.date)} ${toNumber(point.quantity)}`).join(", ")}`,
    nextDays.length > 0 &&
      `prévision IA : ${nextDays.map((point) => `${dayLabel(point.date)} ${toNumber(point.predicted)}`).join(", ")}`,
  ]
    .filter(Boolean)
    .join(" ; ");

  return (
    <div>
      <div role="img" aria-label={`${label} — ${summary}.`} className={className}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            {/* Motif hachuré des barres de prévision */}
            <defs>
              <pattern
                id={patternId}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line x1="0" y1="0" x2="0" y2="6" stroke={COLOR_BAR} strokeWidth="3" />
              </pattern>
            </defs>

            <CartesianGrid vertical={false} stroke={COLOR_GRID} />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={{ stroke: COLOR_GRID }}
              tick={{ fill: COLOR_TEXT, fontSize: 12 }}
              interval="preserveStartEnd"
              minTickGap={8}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              width={32}
              tick={{ fill: COLOR_TEXT, fontSize: 12 }}
            />

            {/* Infobulle : une seule ligne par jour (la valeur null de l'autre série est ignorée) */}
            <Tooltip
              cursor={{ fill: "var(--color-page)" }}
              formatter={(value, name) => [bagsLabel(value), name]}
              labelFormatter={(day) => `Date : ${day}`}
              contentStyle={{
                borderRadius: 8,
                borderColor: "var(--color-line)",
                color: "var(--color-ink-900)",
                fontSize: 13,
              }}
            />

            {/* Même stackId : une seule barre par jour, pleine ou hachurée */}
            <Bar
              dataKey="history"
              name="Historique"
              stackId="demand"
              fill={COLOR_BAR}
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
              isAnimationActive={!reduceMotion}
              animationDuration={600}
            />
            <Bar
              dataKey="forecast"
              name="Prévision IA"
              stackId="demand"
              fill={`url(#${patternId})`}
              stroke={COLOR_BAR}
              strokeWidth={1}
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
              isAnimationActive={!reduceMotion}
              animationDuration={600}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Légende (décorative : le résumé ci-dessus est lu par les lecteurs d'écran) */}
      <div aria-hidden="true" className="mt-4 flex flex-wrap gap-5 text-sm text-ink-500">
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm bg-blood-600" />
          Historique
        </span>
        {nextDays.length > 0 && (
          <span className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-sm border border-blood-600"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, var(--color-blood-600) 0 2px, transparent 2px 4px)",
              }}
            />
            Prévision IA
          </span>
        )}
      </div>
    </div>
  );
}