import { useEffect, useState } from "react";
import {
  Building2,
  WifiOff,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { getCenters } from "../../api/centers";
import { getUsers } from "../../api/users";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import RoleBadge from "../../components/admin/RoleBadge";

function CentersSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Card key={index} className="space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-28" />
        </Card>
      ))}
    </div>
  );
}

async function getAllUsers() {
  const firstPage = await getUsers({ page: 1 });
  const lastPage = firstPage.meta?.last_page ?? 1;

  if (lastPage <= 1) return firstPage.data ?? [];

  const remainingPages = await Promise.all(
    Array.from({ length: lastPage - 1 }, (_, index) =>
      getUsers({ page: index + 2 }),
    ),
  );

  return [
    ...(firstPage.data ?? []),
    ...remainingPages.flatMap((page) => page.data ?? []),
  ];
}

function AccountSection({ title, accounts }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 rounded-lg bg-page px-3 py-3 text-left transition-colors hover:bg-page/70"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <Users size={16} className="text-ink-500" />
          {title}
          <span className="rounded-full bg-white px-2 py-0.5 text-xs text-ink-500">
            {accounts.length}
          </span>
        </span>

        {expanded ? (
          <ChevronUp size={17} className="shrink-0 text-ink-500" />
        ) : (
          <ChevronDown size={17} className="shrink-0 text-ink-500" />
        )}
      </button>

      {expanded && (
        <div className="mt-2 space-y-2 pl-2">
          {accounts.length === 0 ? (
            <p className="px-3 py-2 text-sm text-ink-400">
              Aucun compte associé.
            </p>
          ) : (
            accounts.map((user) => (
              <div
                key={user.id}
                className="rounded-lg border border-line p-3"
              >
                <p className="truncate text-sm font-semibold text-ink-900">
                  {user.name}
                </p>

                <p className="mt-1 break-all text-xs text-ink-500">
                  {user.email}
                </p>

                <div className="mt-2">
                  <RoleBadge role={user.role} />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function Centers() {
  const [centers, setCenters] = useState([]);
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.all([getCenters(), getAllUsers()])
      .then(([centersData, usersData]) => {
        if (!active) return;

        setCenters(centersData);
        setUsers(usersData);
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
    setStatus("loading");
    setAttempt((value) => value + 1);
  };

  const getCenterUsers = (centerId) =>
    users.filter(
      (user) =>
        Number(user.center_id ?? user.center?.id) === Number(centerId) &&
        ["responsable", "personnel_medical"].includes(user.role),
    );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
          Gestion des centres
        </h1>
        <p className="mt-2 text-ink-500">
          Consultez les centres de transfusion et leurs comptes associés.
        </p>
      </header>

      {status === "loading" && <CentersSkeleton />}

      {status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les centres"
          description="Vérifiez votre connexion puis réessayez."
          actionLabel="Réessayer"
          onAction={retry}
        />
      )}

      {status === "success" && centers.length === 0 && (
        <EmptyState
          icon={Building2}
          title="Aucun centre disponible"
          description="Aucun centre n'a été retourné par le service."
        />
      )}

      {status === "success" && centers.length > 0 && (
        <>
          <p className="text-sm text-ink-500">
            {centers.length} centre(s) enregistré(s)
          </p>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {centers.map((center) => {
              const centerUsers = getCenterUsers(center.id);

              const responsables = centerUsers.filter(
                (user) => user.role === "responsable",
              );

              const personnel = centerUsers.filter(
                (user) => user.role === "personnel_medical",
              );

              return (
                <Card key={center.id} className="space-y-5">
                  <div className="flex items-start gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blood-50 text-blood-600">
                      <Building2 size={22} />
                    </span>

                    <div className="min-w-0">
                      <h2 className="font-semibold text-ink-900">
                        {center.name}
                      </h2>
                      <p className="mt-1 text-sm text-ink-500">
                        {center.city}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-line pt-4">
                    <AccountSection
                      title="Responsables"
                      accounts={responsables}
                    />

                    <AccountSection
                      title="Personnel médical"
                      accounts={personnel}
                    />
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
