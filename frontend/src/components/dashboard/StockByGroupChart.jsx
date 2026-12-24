
import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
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
 */
export default function StockByGroupChart({ stocks, className = "" }) {
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);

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

        <div className="relative">
          <button
            type="button"
            aria-label="Options des stocks"
            aria-expanded={menuOpen}
            aria-controls="stock-chart-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex size-9 items-center justify-center rounded-lg text-ink-500 transition hover:bg-surface-muted hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blood-600"
          >
            <MoreHorizontal aria-hidden="true" className="size-5" />
          </button>

          {menuOpen && (
            <div
              id="stock-chart-menu"
              role="menu"
              className="absolute right-0 top-full z-20 mt-2 min-w-48 rounded-xl border border-line bg-white p-1.5 shadow-lg"
            >
              <Link
                to="/responsable/stocks"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition hover:bg-surface-muted hover:text-ink-900 focus-visible:bg-surface-muted focus-visible:outline-none"
              >
                Voir tous les stocks
              </Link>
            </div>
          )}
        </div>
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
            <CartesianGrid vertical={false} stroke={COLOR_GRID} />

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