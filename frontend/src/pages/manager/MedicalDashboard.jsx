
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Droplet,
  RefreshCw,
  WifiOff,
} from "lucide-react";

import { getCenterAppointments } from "../../api/appointments";
import { useAuth } from "../../context/auth";
import { formatTime } from "../../lib/format";
import Card from "../../components/ui/Card";
import StatusChip from "../../components/ui/StatusChip";
import BloodGroupPill from "../../components/ui/BloodGroupPill";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";

function getDateParam(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normalizeAppointments(response) {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  return [];
}

function getAppointmentDate(appointment) {
  const date = new Date(appointment.starts_at);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

export default function MedicalDashboard() {
  const { user } = useAuth();
  const centerId = user?.center_id;

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!centerId) {
      setAppointments([]);
      setLoading(false);
      return undefined;
    }

    let active = true;

    async function loadAppointments() {
      setLoading(true);
      setError(false);

      try {
        // Charger les rendez-vous d'aujourd'hui et des 7 prochains jours.
        const dates = Array.from({ length: 8 }, (_, index) =>
          getDateParam(index),
        );

        const responses = await Promise.all(
          dates.map((date) => getCenterAppointments(date)),
        );

        const allAppointments = responses.flatMap(normalizeAppointments);

        // Éviter les doublons au cas où une réponse en contient.
        const uniqueAppointments = Array.from(
          new Map(
            allAppointments.map((appointment) => [
              appointment.id,
              appointment,
            ]),
          ).values(),
        );

        if (!active) return;

        setAppointments(uniqueAppointments);
      } catch {
        if (!active) return;

        setError(true);
        setAppointments([]);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAppointments();

    return () => {
      active = false;
    };
  }, [centerId, attempt]);

  const todayAppointments = useMemo(() => {
    const today = getDateParam();

    return appointments.filter((appointment) => {
      const start = getAppointmentDate(appointment);

      return start && getDateParamFromDate(start) === today;
    });
  }, [appointments]);

  const counts = useMemo(() => {
    const result = {
      total: todayAppointments.length,
      en_attente: 0,
      confirme: 0,
      honore: 0,
    };

    todayAppointments.forEach((appointment) => {
      if (Object.hasOwn(result, appointment.status)) {
        result[appointment.status] += 1;
      }
    });

    return result;
  }, [todayAppointments]);

  const upcoming = useMemo(() => {
    const now = new Date();

    return appointments
      .filter((appointment) => {
        const start = getAppointmentDate(appointment);

        return (
          start &&
          start > now &&
          ["en_attente", "confirme"].includes(appointment.status)
        );
      })
      .sort(
        (a, b) =>
          getAppointmentDate(a).getTime() -
          getAppointmentDate(b).getTime(),
      )
      .slice(0, 4);
  }, [appointments]);

  const stats = [
    {
      label: "Rendez-vous aujourd'hui",
      value: counts.total,
      icon: CalendarDays,
      description: "Tous les statuts compris",
    },
    {
      label: "En attente",
      value: counts.en_attente,
      icon: Clock3,
      description: "À traiter",
    },
    {
      label: "Confirmés",
      value: counts.confirme,
      icon: CheckCircle2,
      description: "Rendez-vous confirmés",
    },
    {
      label: "Dons effectués",
      value: counts.honore,
      icon: Droplet,
      description: "Dons enregistrés aujourd'hui",
    },
  ];

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold text-blood-600">
          Espace personnel médical
        </p>

        <h1 className="mt-2 text-3xl font-bold text-ink-900 lg:text-4xl">
          Accueil
        </h1>

        <p className="mt-2 text-ink-500">
          Bienvenue
          {user?.center?.name ? ` au centre ${user.center.name}` : ""}.
          Voici le résumé de l'activité de votre centre.
        </p>
      </header>

      {!centerId && (
        <EmptyState
          icon={WifiOff}
          title="Aucun centre associé"
          description="Votre compte n'est pas encore associé à un centre."
        />
      )}

      {centerId && error && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les données"
          description="Vérifiez votre connexion puis réessayez."
          actionLabel="Réessayer"
          onAction={() => setAttempt((value) => value + 1)}
        />
      )}

      {centerId && !error && (
        <>
          <section aria-label="Résumé des rendez-vous">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ink-900">
                  Activité du jour
                </h2>

                <p className="mt-1 text-sm text-ink-500">
                  {new Intl.DateTimeFormat("fr-FR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  }).format(new Date())}
                </p>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={RefreshCw}
                disabled={loading}
                onClick={() => setAttempt((value) => value + 1)}
              >
                Actualiser
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <Card key={stat.label} className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-ink-500">
                        {stat.label}
                      </p>

                      <div className="flex size-10 items-center justify-center rounded-xl bg-blood-50 text-blood-600">
                        <Icon size={20} />
                      </div>
                    </div>

                    <p className="text-3xl font-bold tabular-nums text-ink-900">
                      {loading ? "—" : stat.value}
                    </p>

                    <p className="text-xs text-ink-500">
                      {stat.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </section>

          {!loading && (
            <Card as="section" className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-ink-900">
                  Prochains rendez-vous
                </h2>

                <p className="mt-1 text-sm text-ink-500">
                  Les prochains donneurs attendus au centre.
                </p>
              </div>

              {upcoming.length === 0 ? (
                <p className="rounded-xl bg-page p-5 text-center text-sm text-ink-500">
                  Aucun rendez-vous à venir pour les 7 prochains jours.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {upcoming.map((appointment) => {
                    const start = getAppointmentDate(appointment);

                    return (
                      <div
                        key={appointment.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-ink-900">
                            {appointment.donor?.name || "Donneur inconnu"}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-3">
                            {appointment.donor?.blood_group && (
                              <BloodGroupPill
                                group={appointment.donor.blood_group}
                              />
                            )}

                            <span className="inline-flex items-center gap-1 text-sm text-ink-500">
                              <CalendarDays size={15} />
                              {new Intl.DateTimeFormat("fr-FR", {
                                day: "numeric",
                                month: "short",
                              }).format(start)}
                            </span>

                            <span className="inline-flex items-center gap-1 text-sm text-ink-500">
                              <Clock3 size={15} />
                              {formatTime(appointment.starts_at)}
                              {" – "}
                              {formatTime(appointment.ends_at)}
                            </span>
                          </div>
                        </div>

                        <StatusChip status={appointment.status} />
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

          <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-ink-900">
                Gestion des rendez-vous
              </h2>

              <p className="mt-1 text-sm text-ink-500">
                Consultez les réservations, confirmez les créneaux et
                enregistrez les dons.
              </p>
            </div>

            <Link
              to="/personnel/rendez-vous"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blood-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blood-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600"
            >
              <CalendarDays size={18} />
              Accéder aux rendez-vous
            </Link>
          </Card>
        </>
      )}
    </div>
  );
}

function getDateParamFromDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
