
import { useReducedMotion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "../ui/Card";

const COLOR_BAR = "var(--color-blood-600)";
const COLOR_GRID = "var(--color-line)";
const COLOR_TEXT = "var(--color-ink-500)";

const groupLabel = (group) =>
  group ? group.replace("-", "−") : "";

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
};

const DemandChart = ({ series }) => {
  const reduceMotion = useReducedMotion();

  const history = Array.isArray(series?.history)
    ? series.history
    : [];

  const data = history.map((item) => ({
    ...item,
    dateLabel: formatDate(item.date),
  }));

  const bloodGroup = groupLabel(series?.blood_group);

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-ink-900">
          Évolution de la demande
        </h2>

        <p className="mt-1 text-sm text-ink-500">
          Historique des demandes{" "}
          {bloodGroup && `pour le groupe ${bloodGroup}`}
        </p>
      </div>

      {data.length === 0 ? (
        <div className="flex min-h-52 items-center justify-center text-center text-sm text-ink-500">
          Aucune donnée disponible pour le moment.
        </div>
      ) : (
        <>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{
                  top: 8,
                  right: 8,
                  left: -20,
                  bottom: 4,
                }}
              >
                <CartesianGrid
                  stroke={COLOR_GRID}
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: COLOR_TEXT, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fill: COLOR_TEXT, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  cursor={{ fill: "var(--color-page)" }}
                  formatter={(value) => [
                    `${value} demande(s)`,
                    "Historique",
                  ]}
                  labelFormatter={(label) => `Date : ${label}`}
                />

                <Bar
                  dataKey="quantity"
                  name="Historique"
                  fill={COLOR_BAR}
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={!reduceMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div
            aria-hidden="true"
            className="mt-4 flex flex-wrap gap-5 text-sm text-ink-500"
          >
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-sm bg-blood-600" />
              Historique
            </span>
          </div>
        </>
      )}
    </Card>
  );
};

export default DemandChart;
