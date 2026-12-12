
import { useEffect, useState } from "react";
import { Building2, WifiOff } from "lucide-react";

import { getCenters } from "../../api/centers";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";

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

export default function Centers() {
  const [centers, setCenters] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getCenters()
      .then((data) => {
        if (!active) return;
        setCenters(data);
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

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
          Gestion des centres
        </h1>
        <p className="mt-2 text-ink-500">
          Consultez les centres de transfusion de BloodLink.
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
            {centers.map((center) => (
              <Card key={center.id} className="flex items-start gap-4">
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
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}