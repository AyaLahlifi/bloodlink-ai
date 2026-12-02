
import CountUp from "../motion/CountUp";

export default function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  alert = false,
  className = "",
}) {
  const accent = alert ? "text-blood-600" : "text-ink-500";

  return (
    <div
      className={`flex flex-col gap-2 rounded-card border bg-white p-4 shadow-sm ${alert ? "border-blood-600/30" : "border-line"} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-500">{label}</p>
        {Icon && <Icon size={20} aria-hidden="true" className={accent} />}
      </div>

      <p className={`text-3xl font-extrabold ${alert ? "text-blood-600" : "text-ink-900"}`}>
        {typeof value === "number" ? <CountUp value={value} /> : value}
      </p>

      {caption && <p className={`text-sm ${accent}`}>{caption}</p>}
    </div>
  );
}

