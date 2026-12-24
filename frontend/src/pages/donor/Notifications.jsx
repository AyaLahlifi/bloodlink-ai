import { useEffect, useState } from "react";
import { BellOff, CheckCheck, WifiOff } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage } from "../../api/client";
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../api/donor";
import NotificationItem from "../../components/donor/NotificationItem";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";

/** Squelettes pendant le chargement. */
function NotificationsSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Chargement des notifications…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className=" flex items-start gap-4">
          <Skeleton rounded="rounded-full" className="size-10 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </Card>
      ))}
    </div>
  );
}

/**
 * Notifications du donneur (US5) : GET /my/notifications (20 par page, non lues d'abord).
 * Marquer une notification ou toutes comme lues (PATCH → 204), puis rechargement depuis Laravel :
 * l'ordre, les compteurs et le badge viennent toujours de l'API (meta.unread_count).
 * Le badge de la barre est mis à jour via le contexte de DonorLayout (setUnreadCount).
 */
export default function Notifications() {
  const setUnreadCount = useOutletContext()?.setUnreadCount;

  const [status, setStatus] = useState("loading");
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [busyId, setBusyId] = useState(null); // notification en cours de marquage
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    let active = true;

    getMyNotifications(page)
      .then((response) => {
        if (!active) return;
        setItems(response.data);
        setMeta(response.meta);
        setUnreadCount?.(response.meta.unread_count);
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [page, attempt, setUnreadCount]);

  // Rechargement depuis Laravel : avec skeleton (retry) ou sans (après un marquage)
  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };
  const refresh = () => setAttempt((n) => n + 1);

  const changePage = (nextPage) => {
    setStatus("loading");
    setPage(nextPage);
  };

  async function handleMarkRead(notification) {
    setBusyId(notification.id);
    try {
      await markNotificationRead(notification.id);
      refresh();
    } catch (error) {
      toast.error(errorMessage(error));
      if (error.response?.status === 404) refresh(); // n'existe plus / pas la sienne
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAll() {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      toast.success("Toutes vos notifications sont marquées comme lues");
      refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setMarkingAll(false);
    }
  }

  const loaded = status === "success";
  const unread = meta?.unread_count ?? 0;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  return (
    <main className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Notifications</h1>
          <p className="mt-2 text-ink-500">
            {loaded
              ? unread > 0
                ? `${unread} notification${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}`
                : "Vous êtes à jour."
              : "Alertes de besoins et suivi de vos rendez-vous."}
          </p>
        </div>
        {loaded && (
          <Button
            variant="secondary"
            icon={CheckCheck}
            onClick={handleMarkAll}
            disabled={unread === 0 || markingAll}
          >
            {markingAll ? "En cours…" : "Tout marquer comme lu"}
          </Button>
        )}
      </header>

      {status === "loading" && <NotificationsSkeleton />}

      {status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger vos notifications"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {loaded && items.length === 0 && (
        <EmptyState
          icon={BellOff}
          title="Aucune notification"
          description="Vous serez prévenu ici quand un centre recherchera votre groupe sanguin."
        />
      )}

      {loaded && items.length > 0 && (
        <>
          <Stagger className="space-y-4">
            {items.map((notification) => (
              <StaggerItem key={notification.id}>
                <NotificationItem
                  notification={notification}
                  onMarkRead={handleMarkRead}
                  busy={busyId === notification.id || markingAll}
                />
              </StaggerItem>
            ))}
          </Stagger>

          {lastPage > 1 && (
            <nav
              aria-label="Pagination"
              className="flex items-center justify-between gap-2 text-sm text-ink-500"
            >
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => changePage(currentPage - 1)}
              >
                Précédent
              </Button>
              <span>
                Page {currentPage} / {lastPage}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= lastPage}
                onClick={() => changePage(currentPage + 1)}
              >
                Suivant
              </Button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}