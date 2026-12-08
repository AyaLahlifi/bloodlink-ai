
import { MoreHorizontal } from "lucide-react";
import { useReducedMotion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import Card from "../ui/Card";

// Couleurs du design system
const COLOR_AVAILABLE = "var(--color-chart-gray)";
const COLOR_BELOW = "var(--color-blood-600)";
const COLOR_GRID = "var(--color-line)";
const COLOR_TEXT = "var(--color-ink-500)";

const groupLabel = (group) => group.replace("-", "−");

/**
 * Graphique « Stocks par groupe sanguin ».
 *
 * stocks : tableau renvoyé par GET /stocks.
 * La couleur dépend uniquement du level fourni par Laravel.
 */
export default function StockByGroupChart({ stocks, className = "" }) {
  const reduceMotion = useReducedMotion();

  const data = stocks.map((stock) => ({
    group: groupLabel(stock.blood_group),
    quantity: stock.quantity,
    level: stock.level,
    below: stock.level !== "suffisant",
  }));

  const total = stocks.reduce(
    (sum, stock) => sum + stock.quantity,
    0
  );

  const groups = stocks.length;

  // Résumé accessible aux lecteurs d'écran
  const summary = data
    .map(
      (item) =>
        `${item.group} : ${item.quantity} poches (${item.level})`
    )
    .join(", ");

  return (
    <Card
      as="section"
      aria-labelledby="stock-chart-title"
      className={className ? ` ${className}` : ""}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2
            id="stock-chart-title"
            className="text-lg font-semibold text-ink-900"
          >
            Stocks par groupe sanguin
          </h2>

          <p className="mt-1 text-sm text-ink-500">
            {total} {total > 1 ? "poches réparties" : "poche répartie"}{" "}
            sur {groups} {groups > 1 ? "groupes" : "groupe"}
          </p>
        </div>

        {/* Icône décorative */}
        <MoreHorizontal
          aria-hidden="true"
          className="size-5 shrink-0 text-ink-500"
        />
      </div>

      <div
        role="img"
        aria-label={`Stocks par groupe sanguin : ${summary}.`}
        className="mt-5 h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 4, right: 0, bottom: 0, left: 0 }}
          >
            <CartesianGrid
              vertical={false}
              stroke={COLOR_GRID}
            />

            <XAxis
              dataKey="group"
              tickLine={false}
              axisLine={{ stroke: COLOR_GRID }}
              tick={{ fill: COLOR_TEXT, fontSize: 12 }}
            />

            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              width={32}
              tick={{ fill: COLOR_TEXT, fontSize: 12 }}
            />

            <Bar
              dataKey="quantity"
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
              isAnimationActive={!reduceMotion}
              animationDuration={600}
            >
              {data.map((item) => (
                <Cell
                  key={item.group}
                  fill={item.below ? COLOR_BELOW : COLOR_AVAILABLE}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Légende */}
      <div
        aria-hidden="true"
        className="mt-4 flex flex-wrap gap-5 text-sm text-ink-500"
      >
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm bg-chart-gray" />
          Stock disponible
        </span>

        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm bg-blood-600" />
          Sous le seuil
        </span>
      </div>
    </Card>
  );
}
