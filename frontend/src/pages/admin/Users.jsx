
import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Droplet,
  SearchX,
  ShieldCheck,
  Stethoscope,
  Users as UsersIcon,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";

import { createCenter } from "../../api/centers";
import { errorMessage, validationErrors } from "../../api/client";
import { getUsers } from "../../api/users";
import AddCenterModal from "../../components/admin/AddCenterModal";
import DeleteUserModal from "../../components/admin/DeleteUserModal";
import EditRoleModal from "../../components/admin/EditRoleModal";
import RoleFilter from "../../components/admin/RoleFilter";
import UserCard from "../../components/admin/UserCard";
import UserDetailsModal from "../../components/admin/UserDetailsModal";
import UserTable from "../../components/admin/UserTable";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Input from "../../components/ui/Input";
import Skeleton from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import { useAuth } from "../../context/auth";
import { ROLES } from "../../lib/roles";

const STATS = [
  {
    key: "all",
    role: undefined,
    label: "Comptes",
    icon: UsersIcon,
    one: "compte",
    many: "comptes",
  },
  {
    key: ROLES.donor,
    role: ROLES.donor,
    label: "Donneurs",
    icon: Droplet,
    one: "donneur",
    many: "donneurs",
  },
  {
    key: ROLES.manager,
    role: ROLES.manager,
    label: "Responsables",
    icon: Building2,
    one: "responsable",
    many: "responsables",
  },
  {
    key: ROLES.staff,
    role: ROLES.staff,
    label: "Personnel médical",
    icon: Stethoscope,
    one: "membre du personnel",
    many: "membres du personnel",
  },
  {
    key: ROLES.admin,
    role: ROLES.admin,
    label: "Admins",
    icon: ShieldCheck,
    one: "administrateur",
    many: "administrateurs",
  },
];

const CARDS_ROW =
  "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-blood-600 xl:grid xl:grid-cols-5 xl:overflow-visible xl:pb-0";

const CARD_SLOT =
  "w-[70%] shrink-0 snap-start sm:w-[40%] lg:w-[30%] xl:w-auto";

function StatsSkeleton() {
  return (
    <div role="status" className={CARDS_ROW}>
      <span className="sr-only">Chargement des statistiques…</span>

      {STATS.map((stat) => (
        <div key={stat.key} className={CARD_SLOT}>
          <Card className="space-y-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-4 w-28" />
          </Card>
        </div>
      ))}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Chargement des comptes…</span>

      <Card className="hidden space-y-5 lg:block">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-6">
            <Skeleton rounded="rounded-full" className="size-10" />

            <div className="w-48 space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-44" />
            </div>

            <Skeleton rounded="rounded-full" className="h-6 w-24" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-12" />
          </div>
        ))}
      </Card>

      <div className="space-y-4 lg:hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <Card key={index} className="space-y-4">
            <div className="flex items-center gap-3">
              <Skeleton rounded="rounded-full" className="size-10" />

              <div className="space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-44" />
              </div>
            </div>

            <Skeleton rounded="rounded-full" className="h-6 w-24" />
            <Skeleton className="h-4 w-40" />
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Gestion des comptes (US9) — page Admin.
 */
export default function Users() {
  const { user: currentUser } = useAuth();

  // Statistiques
  const [statsStatus, setStatsStatus] = useState("loading");
  const [counts, setCounts] = useState(null);
  const [statsAttempt, setStatsAttempt] = useState(0);

  // Liste
  const [listStatus, setListStatus] = useState("loading");
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [listAttempt, setListAttempt] = useState(0);

  // Recherche
  const [query, setQuery] = useState("");

  // Fenêtres existantes
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  // T8 : ajout d'un centre
  const [addingCenter, setAddingCenter] = useState(false);
  const [centerFormKey, setCenterFormKey] = useState(0);
  const [centerErrors, setCenterErrors] = useState({});
  const [savingCenter, setSavingCenter] = useState(false);
  const centerLock = useRef(false);

  // Chargement des statistiques
  useEffect(() => {
    let active = true;

    Promise.all(STATS.map((stat) => getUsers({ role: stat.role })))
      .then((responses) => {
        if (!active) return;

        const totals = {};

        STATS.forEach((stat, index) => {
          totals[stat.key] = responses[index].meta.total;
        });

        setCounts(totals);
        setStatsStatus("success");
      })
      .catch(() => {
        if (active) setStatsStatus("error");
      });

    return () => {
      active = false;
    };
  }, [statsAttempt]);

  // Chargement de la liste
  useEffect(() => {
    let active = true;

    getUsers({ role: role || undefined, page })
      .then((response) => {
        if (!active) return;

        setUsers(response.data);
        setMeta(response.meta);
        setListStatus("success");
      })
      .catch(() => {
        if (active) setListStatus("error");
      });

    return () => {
      active = false;
    };
  }, [role, page, listAttempt]);

  const retryStats = () => {
    setStatsStatus("loading");
    setStatsAttempt((n) => n + 1);
  };

  const retryList = () => {
    setListStatus("loading");
    setListAttempt((n) => n + 1);
  };

  // Après modification du rôle
  const handleRoleSaved = () => {
    retryList();
    retryStats();
  };

  // Après suppression confirmée par l'API
  const handleDeleted = () => {
    setDeleting(null);
    setQuery("");
    retryStats();

    if (users.length === 1 && page > 1) {
      setListStatus("loading");
      setPage((current) => current - 1);
    } else {
      retryList();
    }
  };

  // Si le compte a déjà été supprimé ailleurs
  const handleNotFound = () => {
    setDeleting(null);
    retryList();
    retryStats();
  };

  // T8 : ouverture et fermeture de la fenêtre
  const openAddCenter = () => {
    setCenterFormKey((n) => n + 1);
    setCenterErrors({});
    setAddingCenter(true);
  };

  const closeAddCenter = () => {
    setCenterErrors({});
    setAddingCenter(false);
  };

  // T8 : création d'un centre
  async function handleCreateCenter(data) {
    if (centerLock.current) return;

    centerLock.current = true;
    setSavingCenter(true);
    setCenterErrors({});

    try {
      const center = await createCenter(data);

      toast.success(`Centre ajouté : ${center.name} (${center.city})`);
      setAddingCenter(false);
    } catch (error) {
      const fieldErrors = validationErrors(error);

      if (Object.keys(fieldErrors).length > 0) {
        setCenterErrors(fieldErrors);
      } else {
        toast.error(errorMessage(error));
      }
    } finally {
      centerLock.current = false;
      setSavingCenter(false);
    }
  }

  const changeRole = (nextRole) => {
    if (nextRole === role) return;

    setListStatus("loading");
    setQuery("");
    setRole(nextRole);
    setPage(1);
  };

  const changePage = (nextPage) => {
    setListStatus("loading");
    setQuery("");
    setPage(nextPage);
  };

  const search = query.trim().toLowerCase();

  const visibleUsers = search
    ? users.filter(
        (user) =>
          user.name.toLowerCase().includes(search) ||
          user.email.toLowerCase().includes(search),
      )
    : users;

  const severalPages = (meta?.last_page ?? 1) > 1;
  const loaded = listStatus === "success";
  const page_ = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
            Gestion des comptes
          </h1>

          <p className="mt-2 text-ink-500">
            Attribuez les rôles et gérez les accès à BloodLink.
          </p>
        </div>

        {/* T8 : ajout d'un centre */}
        <Button icon={Building2} onClick={openAddCenter} disabled={savingCenter}>
          Ajouter un centre
        </Button>
      </header>

      {/* Statistiques */}
      {statsStatus === "loading" && <StatsSkeleton />}

      {statsStatus === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Statistiques indisponibles"
          description="Impossible de calculer les totaux pour le moment. Aucun chiffre partiel n'est affiché."
          actionLabel="Réessayer"
          onAction={retryStats}
        />
      )}

      {statsStatus === "success" && (
        <section
          aria-label="Statistiques des comptes"
          tabIndex={0}
          className={CARDS_ROW}
        >
          {STATS.map((stat) => {
            const value = counts[stat.key];

            return (
              <div key={stat.key} className={CARD_SLOT}>
                <StatCard
                  label={stat.label}
                  value={value}
                  caption={value > 1 ? stat.many : stat.one}
                  icon={stat.icon}
                />
              </div>
            );
          })}
        </section>
      )}

      {/* Filtres et recherche */}
      <div className="space-y-4 lg:flex lg:items-end lg:justify-between lg:gap-6 lg:space-y-0">
        <RoleFilter
          value={role}
          onChange={changeRole}
          counts={statsStatus === "success" ? counts : undefined}
        />

        <div className="lg:w-80 lg:shrink-0">
          <Input
            label="Rechercher"
            type="search"
            placeholder="Nom ou e-mail"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            disabled={!loaded}
          />

          {severalPages && (
            <p className="mt-1 text-xs text-ink-500">
              La recherche porte sur la page affichée.
            </p>
          )}
        </div>
      </div>

      {/* Liste */}
      {listStatus === "loading" && <ListSkeleton />}

      {listStatus === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les comptes"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={retryList}
        />
      )}

      {loaded && users.length === 0 && (
        <EmptyState
          icon={UsersIcon}
          title="Aucun compte pour ce rôle"
          description="Choisissez un autre rôle pour afficher d'autres comptes."
        />
      )}

      {loaded && users.length > 0 && visibleUsers.length === 0 && (
        <EmptyState
          icon={SearchX}
          title={`Aucun résultat pour « ${query.trim()} »`}
          description={
            severalPages
              ? "La recherche porte uniquement sur la page affichée."
              : "Vérifiez l'orthographe du nom ou de l'e-mail."
          }
          actionLabel="Effacer la recherche"
          onAction={() => setQuery("")}
        />
      )}

      {loaded && visibleUsers.length > 0 && (
        <>
          {/* Mobile */}
          <div className="space-y-4 lg:hidden">
            <Stagger className="space-y-4">
              {visibleUsers.map((user) => (
                <StaggerItem key={user.id}>
                  <UserCard
                    user={user}
                    currentUserId={currentUser?.id}
                    onView={setViewing}
                    onEditRole={setEditing}
                    onDelete={setDeleting}
                  />
                </StaggerItem>
              ))}
            </Stagger>

            <nav
              aria-label="Pagination"
              className="flex items-center justify-between gap-2 text-sm text-ink-500"
            >
              <Button
                variant="secondary"
                size="sm"
                disabled={page_ <= 1}
                onClick={() => changePage(page_ - 1)}
              >
                Précédent
              </Button>

              <span>
                Page {page_} / {lastPage}
              </span>

              <Button
                variant="secondary"
                size="sm"
                disabled={page_ >= lastPage}
                onClick={() => changePage(page_ + 1)}
              >
                Suivant
              </Button>
            </nav>
          </div>

          {/* Desktop */}
          <div className="hidden lg:block">
            <UserTable
              users={visibleUsers}
              currentUserId={currentUser?.id}
              meta={meta}
              onPageChange={changePage}
              onView={setViewing}
              onEditRole={setEditing}
              onDelete={setDeleting}
            />
          </div>
        </>
      )}

      {/* Aperçu du compte */}
      <UserDetailsModal
        user={viewing}
        currentUserId={currentUser?.id}
        onClose={() => setViewing(null)}
      />

      {/* Modification du rôle */}
      <EditRoleModal
        key={editing?.id ?? "none"}
        user={editing}
        onClose={() => setEditing(null)}
        onSaved={handleRoleSaved}
      />

      {/* Suppression du compte */}
      <DeleteUserModal
        key={deleting?.id ?? "none"}
        user={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={handleDeleted}
        onNotFound={handleNotFound}
      />

      {/* T8 : ajout d'un centre */}
      <AddCenterModal
        key={centerFormKey}
        open={addingCenter}
        loading={savingCenter}
        serverErrors={centerErrors}
        onSubmit={handleCreateCenter}
        onClose={closeAddCenter}
      />
    </div>
  );
}
