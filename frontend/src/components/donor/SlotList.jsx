import { Megaphone } from "lucide-react";
import { formatTime } from "../../lib/format";

// « Mercredi 10 décembre » (titre d'un jour)
const DAY_LABEL = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

// Morceaux de la date dans le fuseau LOCAL du donneur (année, mois, jour)
const DAY_PARTS = new Intl.DateTimeFormat("fr-FR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Clé « AAAA-MM-JJ » du jour local, assemblée explicitement avec formatToParts()
 * (sans dépendre de l'ordre ni des séparateurs d'une langue).
 */
function dayKey(date) {
  const parts = {};
  for (const { type, value } of DAY_PARTS.formatToParts(date)) {
    parts[type] = value;
  }
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * Regroupe les créneaux par jour local, en gardant l'ordre de Laravel (déjà trié par starts_at).
 * → [{ key, label, slots, campaigns }]
 */
function groupByDay(slots) {
  const days = [];
  const byKey = new Map();

  for (const slot of slots) {
    const start = new Date(slot.starts_at);
    if (Number.isNaN(start.getTime())) continue;

    const key = dayKey(start);
    if (!byKey.has(key)) {
      const day = { key, label: DAY_LABEL.format(start), slots: [], campaigns: new Set() };
      byKey.set(key, day);
      days.push(day);
    }
    const day = byKey.get(key);
    day.slots.push(slot);
    if (slot.campaign?.title) day.campaigns.add(slot.campaign.title);
  }

  return days;
}

/**
 * Créneaux d'UN centre, groupés par jour (US6, D75, D78).
 * - slots : créneaux de GET /slots pour ce centre
 * - onSelect(slot) : clic sur un horaire libre → la page ouvre la confirmation (D78)
 * - disabled : bloque tous les boutons (ex. pendant une réservation)
 * Un créneau complet (remaining = 0) reste visible, grisé et non cliquable (D75).
 */
export default function SlotList({ slots, onSelect, disabled = false }) {
  const days = groupByDay(slots);

  return (
    <div className="space-y-5">
      {days.map((day) => (
        <section key={day.key} aria-label={day.label} className="space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-ink-900 first-letter:uppercase">
              {day.label}
            </h3>
            {[...day.campaigns].map((title) => (
              <p key={title} className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-500">
                <Megaphone aria-hidden="true" className="size-3.5" />
                Collecte : {title}
              </p>
            ))}
          </div>

          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {day.slots.map((slot) => {
              const remaining = slot.remaining;
              const full = remaining === 0;
              const time = formatTime(slot.starts_at);
              const places =
                remaining === undefined
                  ? ""
                  : full
                    ? "Complet"
                    : `${remaining} ${remaining > 1 ? "places" : "place"}`;

              return (
                <li key={slot.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(slot)}
                    disabled={full || disabled}
                    aria-label={
                      full
                        ? `${day.label} à ${time} : complet`
                        : `Réserver le ${day.label} à ${time}${places ? `, ${places} restantes` : ""}`
                    }
                    className={`flex w-full flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 ${
                      full
                        ? "cursor-not-allowed border-line bg-page text-ink-500"
                        : "border-line bg-white text-ink-900 hover:border-blood-600 hover:bg-blood-50 disabled:cursor-not-allowed disabled:opacity-50"
                    }`}
                  >
                    <span className={`text-sm font-semibold ${full ? "line-through" : ""}`}>
                      {time}
                    </span>
                    {places && (
                      <span className={`text-xs ${full ? "font-medium" : "text-ink-500"}`}>
                        {places}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}