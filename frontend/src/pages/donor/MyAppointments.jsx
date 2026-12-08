
import { useEffect, useState } from "react";
import { CalendarPlus, CalendarX, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getMyAppointments } from "../../api/appointments";
import AppointmentCard from "../../components/donor/AppointmentCard";
import CancelAppointmentModal from "../../components/donor/CancelAppointmentModal";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { isUpcomingAppointment } from "../../lib/appointments";

/** Squelettes pendant le chargement. */
function AppointmentsSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Chargement de vos rendez-vous…</span>

      {Array.from({ length: 2 }, (_, index) => (
        <Card key={index} className=" flex items-start gap-4">
          <Skeleton className="h-14 w-14 shrink-0" />

          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-56" />
          </div>
        </Card>
      ))}
    </div>
  );
}

/**
 * Mes rendez-vous (US6) :
 * GET /my/appointments (tous, sans pagination).
 *
 * « À venir » : le plus proche en premier.
 * « Historique » : rendez-vous passés ou annulés.
 */
export default function MyAppointments() {
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading");
  const [appointments, setAppointments] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [cancelling, setCancelling] = useState(null);
  const [now, setNow] = useState(null);

  useEffect(() => {
    let active = true;

    getMyAppointments()
      .then((data) => {
        if (!active) return;

        setAppointments(data);
        setNow(new Date());
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = () => {
    setNow(null);
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // Le rendez-vous annulé renvoyé par Laravel remplace l'ancien.
  const handleCancelled = (updated) => {
    setAppointments((previous) =>
      previous.map((appointment) =>
        appointment.id === updated.id ? updated : appointment,
      ),
    );

    setNow(new Date());
  };

  const goToBooking = () => navigate("/donneur/reserver");

  // Un seul « maintenant » est utilisé pour les deux listes.
  const upcoming = now
    ? appointments
        .filter((appointment) =>
          isUpcomingAppointment(appointment, now),
        )
        .sort(
          (a, b) =>
            new Date(a.slot.starts_at) - new Date(b.slot.starts_at),
        )
    : [];

  const history = now
    ? appointments.filter(
        (appointment) =>
          !isUpcomingAppointment(appointment, now),
      )
    : [];

  const loaded = status === "success";

  return (
    <main className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
            Mes rendez-vous
          </h1>

          <p className="mt-2 text-ink-500">
            Vos créneaux de don réservés, à venir et passés.
          </p>
        </div>

        {loaded && now && upcoming.length === 0 && (
          <Button icon={CalendarPlus} onClick={goToBooking}>
            Réserver un créneau
          </Button>
        )}
      </header>

      {status === "loading" && <AppointmentsSkeleton />}

      {status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger vos rendez-vous"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {loaded && appointments.length === 0 && (
        <EmptyState
          icon={CalendarX}
          title="Vous n'avez pas encore de rendez-vous"
          description="Réservez un créneau dans un centre pour donner votre sang."
          actionLabel="Réserver un créneau"
          onAction={goToBooking}
        />
      )}

      {loaded && now && appointments.length > 0 && (
        <>
          <section aria-labelledby="upcoming-title" className="space-y-4">
            <h2
              id="upcoming-title"
              className="text-xl font-bold text-ink-900"
            >
              À venir
            </h2>

            {upcoming.length === 0 ? (
              <p className="text-sm text-ink-500">
                Aucun rendez-vous à venir.
              </p>
            ) : (
              <Stagger className="space-y-4">
                {upcoming.map((appointment) => (
                  <StaggerItem key={appointment.id}>
                    <AppointmentCard
                      appointment={appointment}
                      onCancel={setCancelling}
                    />
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>

          {history.length > 0 && (
            <section
              aria-labelledby="history-title"
              className="space-y-4"
            >
              <h2
                id="history-title"
                className="text-xl font-bold text-ink-900"
              >
                Historique
              </h2>

              <Stagger className="space-y-4">
                {history.map((appointment) => (
                  <StaggerItem key={appointment.id}>
                    <AppointmentCard appointment={appointment} />
                  </StaggerItem>
                ))}
              </Stagger>
            </section>
          )}
        </>
      )}

      <CancelAppointmentModal
        key={cancelling?.id ?? "none"}
        appointment={cancelling}
        onClose={() => setCancelling(null)}
        onCancelled={handleCancelled}
        onConflict={retry}
      />
    </main>
  );
}
