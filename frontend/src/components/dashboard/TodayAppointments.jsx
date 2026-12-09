
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";

function GroupCell({ group }) {
  return group ? (
    <BloodGroupPill group={group} />
  ) : (
    <span className="text-ink-500">—</span>
  );
}

export default function TodayAppointments({
  appointments,
  className = "",
}) {
  const list = Array.isArray(appointments) ? appointments : [];

  return (
    <Card
      as="section"
      aria-labelledby="today-appointments-title"
      className={` space-y-4${className ? ` ${className}` : ""}`}
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id="today-appointments-title"
          className="text-lg font-semibold text-ink-900"
        >
          Rendez-vous du jour
        </h2>

        <Link
          to="/responsable/rendez-vous"
          className="inline-flex items-center gap-1 rounded text-sm font-semibold text-blood-600 hover:text-blood-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600"
        >
          Voir tout
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-ink-500">
          Aucun rendez-vous prévu aujourd'hui.
        </p>
      ) : (
        <>
          <table className="hidden w-full text-left text-sm sm:table">
            <thead>
              <tr className="border-b border-line text-xs font-semibold uppercase tracking-wide text-ink-500">
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Donneur
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Groupe
                </th>
                <th scope="col" className="py-3 pr-4 font-semibold">
                  Heure
                </th>
                <th scope="col" className="py-3 font-semibold">
                  Statut
                </th>
              </tr>
            </thead>

            <tbody>
              {list.map((appointment) => (
                <tr
                  key={appointment.id}
                  className="border-b border-line last:border-b-0"
                >
                  <td className="py-3 pr-4 font-medium text-ink-900">
                    {appointment.donor?.name || "Donneur"}
                  </td>
                  <td className="py-3 pr-4">
                    <GroupCell group={appointment.donor?.blood_group} />
                  </td>
                  <td className="py-3 pr-4 text-ink-900">
                    {formatTime(appointment.starts_at)}
                  </td>
                  <td className="py-3">
                    <StatusChip status={appointment.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-line sm:hidden">
            {list.map((appointment) => (
              <li
                key={appointment.id}
                className="flex items-center gap-3 py-3"
              >
                <span className="w-12 shrink-0 font-semibold text-ink-900">
                  {formatTime(appointment.starts_at)}
                </span>

                <span className="min-w-0 flex-1 truncate text-ink-900">
                  {appointment.donor?.name || "Donneur"}
                </span>

                <GroupCell group={appointment.donor?.blood_group} />
                <StatusChip status={appointment.status} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
