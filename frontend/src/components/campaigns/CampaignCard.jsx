import { Building2, CalendarDays, Heart, MapPin } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";

const DATE_PARAM = /^(\d{4})-(\d{2})-(\d{2})$/;

// « 15 décembre 2026 », « 15 décembre », « déc. » : formats à la française
const LONG_DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const DAY_MONTH = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });
const SHORT_MONTH = new Intl.DateTimeFormat("fr-FR", { month: "short" });

/**
 * « AAAA-MM-JJ » → Date locale à minuit, ou null si la date est impossible.
 * Jamais new Date("AAAA-MM-JJ") (lue en UTC). JavaScript « corrige » les dates impossibles
 * (mois 13, 31 février, jour 35…) : on vérifie que l'année, le mois et le jour obtenus
 * sont exactement ceux de la chaîne, sinon on refuse la date.
 */
function toLocalDate(value) {
  const match = DATE_PARAM.exec(value ?? "");
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  const exact =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return exact ? date : null;
}

/** « Le 15 décembre 2026 » ou « Du 15 décembre au 16 décembre 2026 ». */
function periodLabel(startsOn, endsOn) {
  const start = toLocalDate(startsOn);
  const end = toLocalDate(endsOn);
  if (!start && !end) return "Dates à confirmer";
  if (!start || !end || startsOn === endsOn) return `Le ${LONG_DATE.format(start ?? end)}`;
  const startText =
    start.getFullYear() === end.getFullYear() ? DAY_MONTH.format(start) : LONG_DATE.format(start);
  return `Du ${startText} au ${LONG_DATE.format(end)}`;
}

/**
 * Badge calculé à partir des dates. Seules des dates réelles sont comparées
 * (chaînes « AAAA-MM-JJ » validées : l'ordre des chaînes est alors l'ordre des dates).
 * « Terminée » (T6) n'apparaît que dans l'espace responsable : la route publique GET /campaigns
 * ne renvoie que les campagnes en cours ou à venir, donc la page /campagnes ne change pas.
 */
function statusOf(startsOn, endsOn, today) {
  if (!toLocalDate(startsOn) || !toLocalDate(endsOn) || !toLocalDate(today)) return null;
  if (startsOn > today) return { label: "À venir", className: "bg-blood-50 text-blood-600" };
  if (endsOn >= today) return { label: "En cours", className: "bg-ok-50 text-ok-700" };
  return { label: "Terminée", className: "bg-page text-ink-500 ring-1 ring-line" };
}

/**
 * Carte d'une campagne de collecte : page publique /campagnes et page Campagnes du responsable (T6).
 * - campaign : { id, title, location, starts_on, ends_on, center? }
 *   GET /campaigns (public) renvoie center : { id, name, city } ;
 *   GET /center/campaigns (responsable) n'a pas de center → la ligne du centre est masquée.
 * - today : date du jour « AAAA-MM-JJ » (heure locale), calculée une seule fois par la page
 * - onParticipate : bouton « Participer » ; absent → pas de bouton (ex. compte responsable)
 * - actions : contenu facultatif affiché en bas de la carte (T6 : Modifier, Supprimer…) ;
 *   absent → rien n'est affiché (rendu public inchangé)
 */
export default function CampaignCard({ campaign, today, onParticipate, actions = null }) {
  const start = toLocalDate(campaign.starts_on);
  const status = statusOf(campaign.starts_on, campaign.ends_on, today);
  const titleId = `campaign-${campaign.id}`;
  const centerText = [campaign.center?.name, campaign.center?.city].filter(Boolean).join(" · ");

  return (
    <Card
      as="article"
      aria-labelledby={titleId}
      className="flex h-full flex-col gap-4 transition-shadow duration-200 hover:shadow-md motion-reduce:transition-none"
    >
      <div className="flex items-start justify-between gap-3">
        {/* Bloc date (jour + mois du début) */}
        <div
          aria-hidden="true"
          className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-blood-50 text-blood-600"
        >
          <span className="text-xl leading-none font-bold">{start ? start.getDate() : "—"}</span>
          <span className="mt-0.5 text-[11px] font-semibold uppercase">
            {start ? SHORT_MONTH.format(start).replace(".", "") : ""}
          </span>
        </div>

        {status && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${status.className}`}
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {status.label}
          </span>
        )}
      </div>

      <h3 id={titleId} className="text-lg leading-snug font-semibold text-ink-900">
        {campaign.title}
      </h3>

      <ul className="space-y-2 text-sm">
        <li className="flex items-start gap-2 text-ink-900">
          <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-blood-600" />
          {periodLabel(campaign.starts_on, campaign.ends_on)}
        </li>
        {campaign.location && (
          <li className="flex items-start gap-2 text-ink-900">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-blood-600" />
            {campaign.location}
          </li>
        )}
        {centerText && (
          <li className="flex items-start gap-2 text-ink-500">
            <Building2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="sr-only">Centre organisateur : </span>
              {centerText}
            </span>
          </li>
        )}
      </ul>

      {onParticipate && (
        <div className="mt-auto pt-1">
          <Button
            icon={Heart}
            onClick={() => onParticipate(campaign)}
            className="w-full"
            aria-label={`Participer à la campagne ${campaign.title}`}
          >
            Participer
          </Button>
        </div>
      )}

      {/* T6 : actions du responsable (aucune sur la page publique) */}
      {actions && <div className="mt-auto border-t border-line pt-3">{actions}</div>}
    </Card>
  );
}