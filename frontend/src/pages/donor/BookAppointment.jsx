import { useEffect, useState } from "react";
import { CalendarSearch, CalendarX, Megaphone, MapPin, SearchX, WifiOff } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { getMyAppointments, getSlots } from "../../api/appointments";
import { getCampaigns } from "../../api/campaigns";
import { getNeeds } from "../../api/needs";
import AppointmentCard from "../../components/donor/AppointmentCard";
import ConfirmBookingModal from "../../components/donor/ConfirmBookingModal";
import SlotList from "../../components/donor/SlotList";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import BloodGroupPill from "../../components/ui/BloodGroupPill";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import UrgencyBadge from "../../components/ui/UrgencyBadge";
import { useAuth } from "../../context/auth";
import { isUpcomingAppointment } from "../../lib/appointments";
import { formatDayTime, formatTime } from "../../lib/format";

// « mercredi 10 décembre » (toast de confirmation)
const LONG_DATE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

// « 18 décembre 2026 » (dates d'une campagne)
const CAMPAIGN_DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/** ?besoin=ID ou ?campagne=ID : seulement un entier positif ; sinon null (rien d'invalide n'est envoyé à Laravel). */
function parseId(raw) {
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id > 0 ? id : null;
}

/** « AAAA-MM-JJ » → « 18 décembre 2026 », lu en heure locale ; la valeur brute si elle est mal formée. */
function campaignDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return value ?? "";
  return CAMPAIGN_DATE.format(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

/** « Le 18 décembre 2026 » ou « Du 18 décembre 2026 au 20 décembre 2026 ». */
function campaignPeriod(campaign) {
  if (campaign.starts_on === campaign.ends_on) return `Le ${campaignDate(campaign.starts_on)}`;
  return `Du ${campaignDate(campaign.starts_on)} au ${campaignDate(campaign.ends_on)}`;
}

/**
 * Centres présents dans les créneaux (aucun centre inventé), dans l'ordre de première apparition,
 * puis ceux de la ville du donneur en premier (D71 : tri d'affichage, rien n'est caché).
 */
function groupByCenter(slots, donorCity) {
  const groups = [];
  const byId = new Map();

  for (const slot of slots) {
    const center = slot.center;
    if (!center) continue;
    if (!byId.has(center.id)) {
      const group = { center, slots: [], available: 0 };
      byId.set(center.id, group);
      groups.push(group);
    }
    const group = byId.get(center.id);
    group.slots.push(slot);
    if (slot.remaining !== 0) group.available += 1;
  }

  const city = (donorCity ?? "").trim().toLocaleLowerCase("fr");
  const isLocal = (group) => city !== "" && group.center.city?.trim().toLocaleLowerCase("fr") === city;
  return [...groups.filter(isLocal), ...groups.filter((group) => !isLocal(group))];
}

/** Squelettes pendant le chargement. */
function BookingSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Chargement des créneaux…</span>
      {Array.from({ length: 2 }, (_, index) => (
        <Card key={index} className=" space-y-4">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-4 w-40" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, slot) => (
              <Skeleton key={slot} className="h-14" />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

/**
 * Réserver un créneau (US6) : /donneur/reserver, /donneur/reserver?besoin=ID et /donneur/reserver?campagne=ID (T7).
 * - D74 : un rendez-vous à venir actif → affiché à la place des créneaux.
 * - D76 : la demande liée est cherchée dans getNeeds() (toutes les demandes ouvertes, sans pagination).
 * - T7 : la campagne est cherchée dans getCampaigns() (route publique : campagnes en cours ou à venir),
 *   puis GET /slots?campaign_id=ID ne renvoie que ses créneaux. D5 : si l'URL contient aussi ?besoin=,
 *   c'est la demande qui l'emporte (comportement existant conservé).
 * - D71 : créneaux groupés par centre, ceux de la ville du donneur (user.city) en premier, filtre par centre.
 * - D75 / D78 : créneaux complets grisés ; un clic sur un horaire libre ouvre la confirmation.
 * Aucun centre ni créneau inventé : tout vient de GET /slots.
 */
export default function BookAppointment() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawNeed = searchParams.get("besoin");
  const needId = parseId(rawNeed);
  const needRequested = rawNeed !== null;
  // D5 : ?campagne= n'est lu que sans ?besoin=
  const rawCampaign = needRequested ? null : searchParams.get("campagne");
  const campaignId = parseId(rawCampaign);
  const campaignRequested = rawCampaign !== null;

  const [status, setStatus] = useState("loading");
  const [slots, setSlots] = useState([]);
  const [upcoming, setUpcoming] = useState(null); // rendez-vous à venir actif (D74), ou null
  const [need, setNeed] = useState(null);
  const [needMissing, setNeedMissing] = useState(false);
  const [campaign, setCampaign] = useState(null);
  const [campaignMissing, setCampaignMissing] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(null); // créneau choisi, ou null
  const [centerFilter, setCenterFilter] = useState("all");

  useEffect(() => {
    let active = true;

    async function load() {
      // 1. Ses rendez-vous (D74) et, si besoin, les demandes ouvertes (D76) ou les campagnes (T7)
      const [appointments, openNeeds, openCampaigns] = await Promise.all([
        getMyAppointments(),
        needId !== null ? getNeeds() : Promise.resolve(null),
        campaignId !== null ? getCampaigns() : Promise.resolve(null),
      ]);
      const foundNeed = openNeeds?.find((item) => item.id === needId) ?? null;
      const missing = needRequested && foundNeed === null;
      const foundCampaign = openCampaigns?.find((item) => item.id === campaignId) ?? null;
      const missingCampaign = campaignRequested && foundCampaign === null;

      // 2. Les créneaux : pas d'appel si la demande ou la campagne n'est plus disponible
      let filters = {};
      if (foundNeed) filters = { blood_request_id: foundNeed.id };
      else if (foundCampaign) filters = { campaign_id: foundCampaign.id };
      const slotList = missing || missingCampaign ? [] : await getSlots(filters);

      if (!active) return;
      setUpcoming(appointments.find((appointment) => isUpcomingAppointment(appointment)) ?? null);
      setNeed(foundNeed);
      setNeedMissing(missing);
      setCampaign(foundCampaign);
      setCampaignMissing(missingCampaign);
      setSlots(Array.isArray(slotList) ? slotList : []);
      setStatus("success");
    }

    load().catch(() => {
      if (active) setStatus("error");
    });

    return () => {
      active = false;
    };
  }, [attempt, needId, needRequested, campaignId, campaignRequested]);

  // Rechargement depuis Laravel ; ?besoin= / ?campagne= restent dans l'URL : le contexte est conservé
  const reload = () => {
    setStatus("loading");
    setCenterFilter("all");
    setAttempt((n) => n + 1);
  };

  const showAllSlots = () => {
    setStatus("loading");
    setCenterFilter("all");
    navigate("/donneur/reserver");
  };

  const handleBooked = (appointment) => {
    const start = new Date(appointment.slot?.starts_at);
    const when = Number.isNaN(start.getTime())
      ? ""
      : ` le ${LONG_DATE.format(start)} à ${formatTime(appointment.slot.starts_at)}`;
    toast.success(`Rendez-vous réservé${when}. Il est en attente de confirmation par le centre.`);
    navigate("/donneur/rendez-vous");
  };

  const groups = groupByCenter(slots, user?.city);
  const visibleGroups =
    centerFilter === "all" ? groups : groups.filter((group) => group.center.id === centerFilter);
  const loaded = status === "success";

  return (
    <main className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Réserver un créneau</h1>
        <p className="mt-2 text-ink-500">
          Choisissez un centre et un horaire pour votre don de sang.
        </p>
      </header>

      {status === "loading" && <BookingSkeleton />}

      {status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les créneaux"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={reload}
        />
      )}

      {/* D74 : un rendez-vous à venir existe déjà */}
      {loaded && upcoming && (
        <section aria-labelledby="already-booked-title" className="space-y-4">
          <div>
            <h2 id="already-booked-title" className="text-xl font-bold text-ink-900">
              Vous avez déjà un rendez-vous à venir
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Un seul rendez-vous à venir est possible. Annulez-le depuis « Mes rendez-vous » pour
              en réserver un autre.
            </p>
          </div>
          <AppointmentCard appointment={upcoming} />
          <Button onClick={() => navigate("/donneur/rendez-vous")}>Voir mes rendez-vous</Button>
        </section>
      )}

      {/* La demande demandée n'est plus disponible (close, expirée, inexistante ou lien invalide) */}
      {loaded && !upcoming && needMissing && (
        <EmptyState
          icon={SearchX}
          title="Cette demande n'est plus disponible"
          description="Elle a peut-être été satisfaite, annulée ou a expiré. Vous pouvez réserver un créneau dans un centre."
          actionLabel="Voir tous les créneaux"
          onAction={showAllSlots}
        />
      )}

      {/* T7 : la campagne demandée n'est plus disponible (terminée, supprimée ou lien invalide) */}
      {loaded && !upcoming && !needMissing && campaignMissing && (
        <EmptyState
          icon={SearchX}
          title="Cette campagne n'est plus disponible"
          description="Elle est peut-être terminée ou a été supprimée. Vous pouvez réserver un créneau dans un centre."
          actionLabel="Voir tous les créneaux"
          onAction={showAllSlots}
        />
      )}

      {loaded && !upcoming && !needMissing && !campaignMissing && (
        <>
          {/* Résumé de la demande liée */}
          {need && (
            <Card as="section" aria-label="Demande liée" className=" space-y-2">
              <p className="text-sm font-medium text-ink-500">Vous réservez pour la demande</p>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <BloodGroupPill group={need.blood_group} />
                <span className="font-semibold text-ink-900">
                  {need.quantity} {need.quantity > 1 ? "poches" : "poche"}
                </span>
                <UrgencyBadge urgency={need.urgency} />
                {need.center?.name && (
                  <span className="inline-flex items-center gap-1 text-ink-500">
                    <MapPin aria-hidden="true" className="size-4" />
                    {need.center.name}
                  </span>
                )}
              </div>
              <p className="text-sm text-ink-500">
                Créneaux proposés jusqu'à la date limite : {formatDayTime(need.deadline_at)}.
              </p>
            </Card>
          )}

          {/* T7 : résumé de la campagne choisie */}
          {campaign && (
            <Card as="section" aria-labelledby="campaign-title" className=" space-y-2">
              <p className="text-sm font-medium text-ink-500">Vous participez à la campagne</p>
              <h2
                id="campaign-title"
                className="flex items-start gap-2 text-lg font-semibold text-ink-900"
              >
                <Megaphone aria-hidden="true" className="mt-1 size-4 shrink-0 text-blood-600" />
                {campaign.title}
              </h2>
              <p className="text-sm text-ink-500">
                {campaignPeriod(campaign)}
                {campaign.location ? ` · ${campaign.location}` : ""}
                {campaign.center?.name ? ` · ${campaign.center.name}` : ""}
              </p>
            </Card>
          )}

          {groups.length === 0 ? (
            need ? (
              <EmptyState
                icon={CalendarX}
                title="Aucun créneau avant la date limite de cette demande"
                description="Le centre n'a pas de créneau disponible d'ici là. Vous pouvez consulter les créneaux de tous les centres."
                actionLabel="Voir tous les créneaux"
                onAction={showAllSlots}
              />
            ) : campaign ? (
              <EmptyState
                icon={CalendarX}
                title="Pas encore de créneau pour cette campagne"
                description="Le centre n'a pas encore ouvert de créneau pour cette collecte. Vous pouvez consulter les créneaux de tous les centres."
                actionLabel="Voir tous les créneaux"
                onAction={showAllSlots}
              />
            ) : (
              <EmptyState
                icon={CalendarSearch}
                title="Aucun créneau disponible pour le moment"
                description="Les centres publieront bientôt de nouveaux créneaux. Revenez un peu plus tard."
              />
            )
          ) : (
            <>
              {/* Choix du centre : uniquement les centres présents dans les créneaux */}
              {groups.length > 1 && (
                <div role="group" aria-label="Filtrer par centre" className="flex gap-2 overflow-x-auto pb-1">
                  {[{ id: "all", name: "Tous les centres", count: null }, ...groups.map((group) => ({
                    id: group.center.id,
                    name: group.center.name,
                    count: group.available,
                  }))].map((option) => {
                    const activeOption = centerFilter === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={activeOption}
                        onClick={() => setCenterFilter(option.id)}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 motion-reduce:transition-none ${
                          activeOption
                            ? "border-blood-600 bg-blood-600 text-white"
                            : "border-line bg-white text-ink-900 hover:bg-page"
                        }`}
                      >
                        {option.name}
                        {option.count !== null && (
                          <span className={`text-xs font-medium ${activeOption ? "text-white" : "text-ink-500"}`}>
                            {option.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <Stagger className="space-y-6">
                {visibleGroups.map((group) => (
                  <StaggerItem key={group.center.id}>
                    <Card as="section" aria-labelledby={`center-${group.center.id}`} className=" space-y-4">
                      <div>
                        <h2 id={`center-${group.center.id}`} className="text-lg font-semibold text-ink-900">
                          {group.center.name}
                        </h2>
                        <p className="mt-0.5 flex items-start gap-1.5 text-sm text-ink-500">
                          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                          {[group.center.address, group.center.city].filter(Boolean).join(" · ")}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {group.available > 0
                            ? `${group.available} créneau${group.available > 1 ? "x" : ""} disponible${group.available > 1 ? "s" : ""}`
                            : "Tous les créneaux sont complets"}
                        </p>
                      </div>
                      <SlotList slots={group.slots} onSelect={setSelected} />
                    </Card>
                  </StaggerItem>
                ))}
              </Stagger>
            </>
          )}
        </>
      )}

      <ConfirmBookingModal
        key={selected?.id ?? "none"}
        slot={selected}
        need={need}
        onClose={() => setSelected(null)}
        onBooked={handleBooked}
        onRefreshSlots={reload}
      />
    </main>
  );
}